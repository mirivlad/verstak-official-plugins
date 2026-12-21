import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readCatalog, matchesTitle } from '../src/catalog.js';

test('nested notes are available to links and duplicate titles stay distinct', async () => {
  const root = 'Идеи/Notes';
  const api = { files: {
    list: async dir => dir === root
      ? [{ type: 'folder', name: 'Для книг' }, { type: 'file', name: 'Глава.md' }]
      : [{ type: 'file', name: 'Глава.markdown' }],
    readText: async () => '# Глава',
  } };
  const catalog = await readCatalog(api, root);
  assert.deepEqual(matchesTitle(catalog.notes, 'Глава').map(n => n.path).sort(),
    [root + '/Глава.md', root + '/Для книг/Глава.markdown']);
});
