const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const files = new Map();
class File {
  constructor(dir, name) {
    this.uri = name ? dir.path + '/' + name : dir;
    this.name = name;
  }
  get exists() { return files.has(this.uri); }
  async text() { return files.get(this.uri); }
  async write(data) { files.set(this.uri, data); }
  async copy(to) { if (!this.exists) throw Error('missing'); files.set(to.uri, await this.text()); }
  async delete() { files.delete(this.uri); }
}
class Directory {
  constructor(root, name) { this.path = root + name; this.exists = true; }
  async create() {}
  list() { return [...files.keys()].filter(k => k.startsWith(this.path + '/')).map(k => new File(this, k.split('/').pop())); }
}
const journal = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/journal.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText,
  { exports: journal, require: name => name === 'expo-file-system' ? { File, Directory, Paths: { document: '/' } } : { pageSize: 5 } });
test('journal persists independent copies, paginates newest first and deletes both files', async () => {
  files.set('camera', 'image');
  for (let time = 10; time < 17; time++) await journal.savePhoto('one', { time, uri: 'camera', place: 'Antwerp' });
  files.delete('camera');
  assert.equal((await journal.readPhotos('two', 100)).length, 0);
  const items = await journal.readPhotos('one', 100);
  assert.equal(items.length, 5);
  assert.equal(items[0].time, 16);
  assert.equal(files.get(items[0].uri), 'image');
  assert.equal((await journal.readPhotos('one', 12)).length, 2);
  await journal.deletePhoto('one', 16);
  assert.equal(files.size, 12);
  await assert.rejects(journal.savePhoto('one', { time: 17, uri: 'missing' }));
  assert.equal(files.size, 12);
});
