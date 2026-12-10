// Run with PGLITE_PATH pointing to a temporary @electric-sql/pglite install.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require(process.env.PGLITE_PATH || '@electric-sql/pglite');
const first = '00000000-0000-4000-8000-000000000001';
const second = '00000000-0000-4000-8000-000000000002';
const event = (id, kind, day = '2026-0-3') => ({ id: `00000000-0000-4000-8000-${String(id).padStart(12, '0')}`, kind, day, occurredAt: '2026-01-03T19:00:00Z', offsetMinutes: 0 });

test('Supabase progress migration and security rules in PostgreSQL', async t => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth, public to anon, authenticated;
      grant execute on function auth.uid() to anon, authenticated;
      insert into auth.users values ('${first}'), ('${second}');`);
    await db.exec(fs.readFileSync('supabase/migrations/202612100001_sunny_progress.sql', 'utf8'));
    const login = async (id, role = 'authenticated') => {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
      await db.exec(`set role ${role}`);
    };
    const sync = async (id, events = [], legacy = null) => (await db.query('select public.sync_my_progress($1, $2::jsonb, $3::jsonb) as progress', [id, JSON.stringify(events), legacy && JSON.stringify(legacy)])).rows[0].progress;
    await login(first);
    await t.test('preserves old XP and imports it only once', async () => {
      const legacy = { version: 2, xp: 120, photoDay: '2026-0-2', quizDay: null, eveningDay: null };
      assert.equal((await sync(first, [], legacy)).xp, 120);
      assert.equal((await sync(first, [], { ...legacy, xp: 900 })).xp, 120);
      assert.equal((await sync(first, [event(1, 'photo', '2026-0-2')]).catch(() => null)), null); // mismatched date is rejected
    });
    await t.test('same event and same daily reward from two devices award XP only once', async () => {
      assert.equal((await sync(first, [event(2, 'photo'), event(3, 'quiz')])).xp, 180);
      assert.equal((await sync(first, [event(2, 'photo'), event(3, 'quiz')])).xp, 180);
      assert.equal((await sync(first, [event(4, 'photo')])).xp, 180);
      const rows = await db.query('select xp, level from public.outside_progress');
      assert.equal(Number(rows.rows[0].level), 3);
    });
    await t.test('distinct breaks both count and replay stays safe', async () => {
      assert.equal((await sync(first, [event(5, 'break'), event(6, 'break')])).xp, 240);
      assert.equal((await sync(first, [event(5, 'break')])).xp, 240);
    });
    await t.test('invalid batch rolls back all rewards and evening requires local evening', async () => {
      await assert.rejects(sync(first, [event(7, 'break'), { ...event(8, 'evening'), occurredAt: '2026-01-03T10:00:00Z' }]));
      assert.equal((await sync(first)).xp, 240);
      await assert.rejects(sync(first, [event(9, 'unknown')]));
      await assert.rejects(sync(first, Array.from({ length: 101 }, (_, i) => event(i + 100, 'break'))));
    });
    await t.test('RLS isolates users and direct XP writes are denied', async () => {
      await assert.rejects(db.exec(`update public.outside_progress set xp = 9999`));
      await assert.rejects(db.exec(`select * from public.outside_progress_events`));
      await assert.rejects(sync(second));
      await login(second);
      assert.equal((await sync(second)).xp, 0);
      const rows = await db.query('select user_id from public.outside_progress');
      assert.deepEqual(rows.rows.map(row => row.user_id), [second]);
      await assert.rejects(sync(first));
    });
    await t.test('anonymous callers cannot read or award progress', async () => {
      await login('', 'anon');
      await assert.rejects(sync(first));
      await assert.rejects(db.query('select * from public.outside_progress'));
    });
  } finally { await db.close(); }
});
