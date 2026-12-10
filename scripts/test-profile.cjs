const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
function harness(result) {
 const calls = [], exports = {};
 const query = { select: value => { calls.push(['select', value]); return query; }, eq: (key,value) => { calls.push(['eq',key,value]); return query; }, abortSignal: () => query, maybeSingle: async () => result, then: resolve => Promise.resolve(result).then(resolve) };
 vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/profile.ts','utf8'), {compilerOptions: { module: ts.ModuleKind.CommonJS }}).outputText, { exports, require: () => ({ supabase: { from: table => {calls.push(['from',table]);return query;}, rpc: (name,args) => {calls.push(['rpc',name,args]);return query;} } }) });
 return { ...exports, calls };
}
test('loads only the current user’s display name and allows a missing profile', async () => {
 const h=harness({data:null,error:null});
 assert.equal(await h.loadDisplayName('user-1',new AbortController().signal),null);
 assert.deepEqual(h.calls[2],['eq','user_id','user-1']);
});
test('saves a trimmed name through the authenticated RPC without a caller-supplied user ID', async () => {
 const h=harness({data:{display_name:'Tibo'},error:null});
 assert.equal(await h.saveDisplayName('  Tibo  ',new AbortController().signal),'Tibo');
 assert.equal(h.calls[0][1],'save_my_profile');
 assert.equal(JSON.stringify(h.calls[0][2]),JSON.stringify({p_display_name:'Tibo'}));
});
test('rejects empty and oversized names before writing', async () => {
 const h=harness({data:null,error:null});
 await assert.rejects(h.saveDisplayName('   ',new AbortController().signal),/1–60/);
 await assert.rejects(h.saveDisplayName('a'.repeat(61),new AbortController().signal),/1–60/);
 assert.equal(h.calls.length,0);
});
test('does not report success for missing confirmation or database failures', async () => {
 const h=harness({data:null,error:null});
 await assert.rejects(h.saveDisplayName('Tibo',new AbortController().signal),/did not confirm/);
 const failure=harness({data:null,error:{code:'42501',message:'denied'}});
 await assert.rejects(failure.saveDisplayName('Tibo',new AbortController().signal));
 assert.match(failure.profileErrorMessage({code:'PGRST202'}),/temporarily unavailable/);
});
