#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const sourcePath = path.join(root, 'plugins', 'notes', 'frontend', 'src', 'index.js');
const source = fs.readFileSync(sourcePath, 'utf8');

if (/\bPROJECT_SCOPE_KEY\b|\bprojectId\b/.test(source)) {
  throw new Error('Notes must not retain Project-scoped runtime state');
}

if (!source.includes('.notes-sort{width:8rem;appearance:none;')) {
  throw new Error('notes sort select must use the shared custom dropdown style');
}

class FakeNode {
  constructor(tagName) {
    this.tagName = String(tagName || '').toUpperCase();
    this.children = [];
    this.attributes = {};
    this.listeners = {};
    this.style = {};
    this.className = '';
    this.id = '';
    this.value = '';
    this._innerHTML = '';
    this._textContent = '';
  }

  appendChild(node) {
    if (!(node instanceof FakeNode)) throw new TypeError('appendChild expects FakeNode');
    this.children.push(node);
    node.parentNode = this;
    return node;
  }

  remove() {
    if (!this.parentNode) return;
    this.parentNode.children = this.parentNode.children.filter((child) => child !== this);
    this.parentNode = null;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
    if (name === 'id') this.id = String(value);
  }

  getAttribute(name) {
    return this.attributes[name];
  }

  addEventListener(type, handler) {
    this.listeners[type] = this.listeners[type] || [];
    this.listeners[type].push(handler);
  }

  dispatchEvent(type, event = {}) {
    const handlers = this.listeners[type] || [];
    handlers.forEach((handler) => handler({ stopPropagation() {}, ...event }));
  }

  click() {
    this.dispatchEvent('click');
  }

  focus() {}
  select() {}

  set innerHTML(value) {
    this._innerHTML = String(value || '');
    this.children = [];
  }

  get innerHTML() {
    return this._innerHTML;
  }

  set textContent(value) {
    this._textContent = String(value || '');
    this.children = [];
  }

  get textContent() {
    if (this.tagName === '#TEXT') return this._textContent;
    return this._textContent + this.children.map((child) => child.textContent).join('');
  }
}

function walk(node, fn) {
  if (fn(node)) return node;
  for (const child of node.children) {
    const found = walk(child, fn);
    if (found) return found;
  }
  return null;
}

function makeDocument() {
  const body = new FakeNode('body');
  return {
    body,
    head: new FakeNode('head'),
    createElement(tagName) {
      return new FakeNode(tagName);
    },
    createTextNode(text) {
      const node = new FakeNode('#text');
      node.textContent = text;
      return node;
    },
    getElementById() {
      return null;
    },
  };
}

function loadNotesComponent(document) {
  const registry = {};
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    document,
    window: {
      VerstakPluginRegister(pluginId, bundle) {
        registry[pluginId] = bundle.components || {};
      },
    },
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = document;
  vm.runInNewContext(source, sandbox, { filename: sourcePath });
  const component = registry['verstak.notes'] && registry['verstak.notes'].NotesView;
  if (!component) throw new Error('NotesView was not registered');
  return component;
}

function makeApi(options = {}) {
  const entries = new Map();
  const opened = [];
  const contributionCalls = [];
  const eventHandlers = {};
  return {
    entries,
    opened,
    contributionCalls,
    emitFileChanged(payload) {
      (eventHandlers['file.changed'] || []).forEach((handler) => handler({
        name: 'file.changed',
        payload,
        timestamp: new Date().toISOString(),
      }));
    },
    files: {
      list: async (relativeDir) => {
        const prefix = relativeDir ? `${relativeDir}/` : '';
        if (!entries.has(relativeDir)) throw new Error(`not-found: ${relativeDir}`);
        return Array.from(entries.entries())
          .filter(([entryPath]) => entryPath.startsWith(prefix) && entryPath !== relativeDir && !entryPath.slice(prefix.length).includes('/'))
          .map(([entryPath, entry]) => ({
            name: path.basename(entryPath),
            relativePath: entryPath,
            type: entry.type,
          }));
      },
      readText: async (relativePath) => {
        const entry = entries.get(relativePath);
        if (!entry) throw new Error(`not-found: ${relativePath}`);
        return entry.content || '';
      },
      metadata: async (relativePath) => {
        if (options.metadataAlwaysExists) return { relativePath, type: 'file' };
        const entry = entries.get(relativePath);
        if (!entry) throw new Error(`not-found: ${relativePath}`);
        return { relativePath, type: entry.type };
      },
      createFolder: async (relativePath) => {
        if (entries.has(relativePath)) throw new Error(`conflict: ${relativePath}`);
        entries.set(relativePath, { type: 'folder' });
      },
      writeText: async (relativePath, content, writeOptions = {}) => {
        if (entries.has(relativePath) && !writeOptions.overwrite) throw new Error(`conflict: ${relativePath}`);
        const parent = relativePath.split('/').slice(0, -1).join('/');
        if (parent && !entries.has(parent)) throw new Error(`parent-not-found: ${parent}`);
        entries.set(relativePath, { type: 'file', content });
      },
      move: async (fromRelativePath, toRelativePath) => {
        const entry = entries.get(fromRelativePath);
        if (!entry) throw new Error(`not-found: ${fromRelativePath}`);
        if (entries.has(toRelativePath)) throw new Error(`conflict: ${toRelativePath}`);
        entries.set(toRelativePath, entry);
        entries.delete(fromRelativePath);
      },
      trash: async (relativePath) => {
        if (!entries.has(relativePath)) throw new Error(`not-found: ${relativePath}`);
        entries.delete(relativePath);
        return {
          originalPath: relativePath,
          trashPath: `.verstak/trash/files/mock/${path.basename(relativePath)}`,
          trashId: 'mock',
          deletedAt: new Date().toISOString(),
        };
      },
    },
    workbench: {
      openResource: async (request) => {
        opened.push(request);
        return { status: 'opened' };
      },
    },
    contributions: {
      list: async (point) => {
        if (point === 'noteActions') {
          return [{
            pluginId: 'provider.plugin',
            id: 'provider.note.action',
            label: 'Provider Note Action',
            handler: 'provider.noteCommand',
          }];
        }
        return [];
      },
    },
    commands: {
      executeFor: async (pluginId, commandId, args) => {
        contributionCalls.push({ pluginId, commandId, args });
        return { status: 'handled' };
      },
    },
    events: {
      subscribe: async (eventName, handler) => {
        eventHandlers[eventName] = eventHandlers[eventName] || [];
        eventHandlers[eventName].push(handler);
        return () => {
          eventHandlers[eventName] = (eventHandlers[eventName] || []).filter((candidate) => candidate !== handler);
        };
      },
    },
  };
}

async function flush() {
  for (let i = 0; i < 20; i++) {
    await Promise.resolve();
  }
}

async function mountNotes(api, props = {}) {
  const document = makeDocument();
  const component = loadNotesComponent(document);
  const container = new FakeNode('div');
  component.mount(container, { workspaceNode: { name: 'Project' }, ...props }, api);
  await flush();
  return { container, document, component };
}

(async () => {
  const requestedApi = makeApi();
  requestedApi.entries.set('Project/Notes', { type: 'folder' });
  requestedApi.entries.set('Project/Notes/Requested.md', { type: 'file', content: '# Requested\n' });
  const requested = await mountNotes(requestedApi, { toolRequest: { openNotePath: 'Project/Notes/Requested.md' } });
  if (requestedApi.opened.length !== 1 || requestedApi.opened[0].path !== 'Project/Notes/Requested.md') {
    throw new Error('Overview request must open its exact note once');
  }
  requested.component.unmount(requested.container);

  const missing = await mountNotes(requestedApi, { toolRequest: { openNotePath: 'Project/Notes/Missing.md' } });
  if (requestedApi.opened.length !== 1 || !missing.container.textContent.includes('Could not open the note')) {
    throw new Error('a removed Overview note must leave the Notes list with a useful error');
  }
  missing.component.unmount(missing.container);

  const outside = await mountNotes(requestedApi, { toolRequest: { openNotePath: 'Another/Notes/Other.md' } });
  if (requestedApi.opened.length !== 1 || !outside.container.textContent.includes('Could not open the note')) {
    throw new Error('Overview request must not open a note outside the selected Deal');
  }
  outside.component.unmount(outside.container);

  const books = 'Project/Notes/Для книг';
  requestedApi.entries.set(books, { type: 'folder' });
  requestedApi.entries.set(books + '/Роман.md', { type: 'file', content: '# Роман' });
  const nested = await mountNotes(requestedApi, { toolRequest: { openNotePath: books + '/Роман.md' } });
  if (requestedApi.opened[1]?.path !== books + '/Роман.md') throw new Error('nested Overview note did not open');
  const folder = walk(nested.container, node => node.getAttribute?.('data-notes-folder') === books);
  folder.click();
  const shown = () => walk(nested.container, node => node.getAttribute?.('data-note-path') === books + '/Роман.md');
  if (!shown() || walk(nested.container, node => node.getAttribute?.('data-note-path') === 'Project/Notes/Requested.md')) {
    throw new Error('selected folder must show only direct children');
  }
  requestedApi.entries.delete(books + '/Роман.md');
  requestedApi.emitFileChanged({ operation: 'sync' });
  await flush();
  if (shown()) throw new Error('nested list stale after sync');
  nested.component.unmount(nested.container);

  const emptyApi = makeApi();
  const emptyMounted = await mountNotes(emptyApi);
  if (walk(emptyMounted.container, (node) => node.getAttribute && node.getAttribute('data-action') === 'overview')) {
    throw new Error('NotesView must not render a persistent Overview button');
  }
  if (emptyMounted.container.textContent.includes('<svg')) {
    throw new Error('NotesView empty state renders raw SVG text');
  }

  const createApi = makeApi({ metadataAlwaysExists: true });
  createApi.entries.set('Project/Notes', { type: 'folder' });
  createApi.entries.set('Project/Notes/Second_Note.md', { type: 'file', content: '# Second Note\n' });
  const { container, document } = await mountNotes(createApi);
  const createButton = walk(container, (node) => node.getAttribute && node.getAttribute('data-action') === 'create');
  if (!createButton) throw new Error('create button not found');
  createButton.click();
  const createModal = walk(document.body, (node) => node.getAttribute && node.getAttribute('data-notes-create-modal') !== undefined);
  if (!createModal) throw new Error('create modal not found');
  const input = walk(createModal, (node) => node.getAttribute && node.getAttribute('data-notes-create-input') !== undefined);
  if (!input) throw new Error('create input not found');
  const confirm = walk(createModal, (node) => node.tagName === 'BUTTON' && node.textContent === 'Create');
  if (!confirm) throw new Error('create confirm button not found');
  confirm.click();
  const createError = walk(createModal, (node) => node.getAttribute && node.getAttribute('data-notes-create-error') !== undefined);
  if (!createError || !createError.textContent.includes('Enter a note title') || input.getAttribute('aria-invalid') !== 'true') {
    throw new Error('create modal does not show a validation error for an empty title');
  }
  input.value = 'First Note';
  input.dispatchEvent('keydown', { key: 'Enter' });
  await flush();

  const created = createApi.entries.get('Project/Notes/First_Note.md');
  if (!created || created.content !== '# First Note\n') {
    throw new Error('create note did not write the markdown file');
  }
  if (document.body.children.some((node) => node.className === 'notes-modal-overlay')) {
    throw new Error('create note showed a conflict modal for a new file');
  }
  if (!createApi.opened.some((request) => request.path === 'Project/Notes/First_Note.md')) {
    throw new Error('create note did not open the newly created file');
  }

  const filterInput = walk(container, (node) => node.getAttribute && node.getAttribute('data-notes-filter') !== undefined);
  if (!filterInput) throw new Error('notes filter input not found');
  filterInput.value = 'second';
  filterInput.dispatchEvent('input');
  if (!container.textContent.includes('Second Note') || container.textContent.includes('First Note')) {
    throw new Error(`notes filter did not narrow the rendered list: ${container.textContent}`);
  }
  filterInput.value = 'missing';
  filterInput.dispatchEvent('input');
  if (!container.textContent.includes('No matching notes')) {
    throw new Error('notes filter empty state not shown');
  }
  filterInput.value = '';
  filterInput.dispatchEvent('input');

  const sortSelect = walk(container, (node) => node.getAttribute && node.getAttribute('data-notes-sort') !== undefined);
  if (!sortSelect) throw new Error('notes sort select not found');
  sortSelect.value = 'title-desc';
  sortSelect.dispatchEvent('change');
  const renderedText = container.textContent;
  if (renderedText.indexOf('Second Note') === -1 || renderedText.indexOf('First Note') === -1 || renderedText.indexOf('Second Note') > renderedText.indexOf('First Note')) {
    throw new Error(`notes descending sort order is wrong: ${renderedText}`);
  }
  sortSelect.value = 'title-asc';
  sortSelect.dispatchEvent('change');

  createApi.entries.set('Project/Notes/Third_Note.md', { type: 'file', content: '# Third Note\n' });
  createApi.emitFileChanged({ path: 'Project/Notes/Third_Note.md', operation: 'external.create', type: 'file' });
  await flush();
  if (!container.textContent.includes('Third Note')) {
    throw new Error(`notes list did not refresh after file.changed: ${container.textContent}`);
  }

  const renameButton = walk(container, (node) => node.getAttribute && node.getAttribute('data-note-action') === 'rename');
  if (!renameButton) throw new Error('rename note button not found');
  renameButton.click();
  const renameModal = walk(document.body, (node) => node.getAttribute && node.getAttribute('data-notes-rename-modal') !== undefined);
  if (!renameModal) throw new Error('rename modal not found');
  const renameInput = walk(renameModal, (node) => node.getAttribute && node.getAttribute('data-notes-rename-input') !== undefined);
  if (!renameInput) throw new Error('rename input not found');
  renameInput.value = 'Second Note';
  renameInput.dispatchEvent('keydown', { key: 'Enter' });
  await flush();
  const renameError = walk(renameModal, (node) => node.getAttribute && node.getAttribute('data-notes-rename-error') !== undefined);
  if (!renameError || !renameError.textContent.includes('Project/Notes/Second_Note.md')) {
    throw new Error(`rename conflict should stay in the form modal, got ${renameError && renameError.textContent}`);
  }
  if (walk(document.body, (node) => node.className === 'notes-modal-msg')) {
    throw new Error('rename conflict opened a second modal instead of reporting in the form');
  }
  renameInput.dispatchEvent('keydown', { key: 'Escape' });
  await flush();
  if (walk(document.body, (node) => node.getAttribute && node.getAttribute('data-notes-rename-modal') !== undefined)) {
    throw new Error('Escape did not close the rename modal');
  }

  const thirdRow = walk(container, (node) => node.getAttribute && node.getAttribute('data-note-path') === 'Project/Notes/Third_Note.md');
  const successfulRenameButton = walk(thirdRow, (node) => node.getAttribute && node.getAttribute('data-note-action') === 'rename');
  if (!successfulRenameButton) throw new Error('unique note rename button not found');
  successfulRenameButton.click();
  const successfulRenameModal = walk(document.body, (node) => node.getAttribute && node.getAttribute('data-notes-rename-modal') !== undefined);
  const successfulRenameInput = walk(successfulRenameModal, (node) => node.getAttribute && node.getAttribute('data-notes-rename-input') !== undefined);
  successfulRenameInput.value = 'Renamed Note';
  successfulRenameInput.dispatchEvent('keydown', { key: 'Enter' });
  await flush();
  if (!createApi.entries.has('Project/Notes/Renamed_Note.md') || createApi.entries.has('Project/Notes/Third_Note.md')) {
    throw new Error('unique note rename was incorrectly reported as a conflict');
  }
  const renamedContent = createApi.entries.get('Project/Notes/Renamed_Note.md').content;
  if (!renamedContent.includes('"Third Note"') || !renamedContent.includes('# Third Note')) {
    throw new Error('rename did not retain the old title as an alias while preserving the note body');
  }
  await flush();
  const renamedRow = walk(container, (node) => node.getAttribute && node.getAttribute('data-note-path') === 'Project/Notes/Renamed_Note.md');
  if (!renamedRow) throw new Error('renamed note did not appear in the refreshed list');
  walk(renamedRow, (node) => node.getAttribute && node.getAttribute('data-note-action') === 'rename').click();
  const againModal = walk(document.body, (node) => node.getAttribute && node.getAttribute('data-notes-rename-modal') !== undefined);
  const againInput = walk(againModal, (node) => node.getAttribute && node.getAttribute('data-notes-rename-input') !== undefined);
  againInput.value = 'Final Note';
  againInput.dispatchEvent('keydown', { key: 'Enter' });
  await flush();
  const finalContent = createApi.entries.get('Project/Notes/Final_Note.md')?.content || '';
  if (!finalContent.includes('"Third Note"') || !finalContent.includes('"Renamed Note"')) {
    throw new Error('second rename did not retain both earlier titles');
  }
  createButton.click();
  const aliasCreateModal = walk(document.body, (node) => node.getAttribute && node.getAttribute('data-notes-create-modal') !== undefined);
  const aliasCreateInput = walk(aliasCreateModal, (node) => node.getAttribute && node.getAttribute('data-notes-create-input') !== undefined);
  aliasCreateInput.value = 'Third Note';
  aliasCreateInput.dispatchEvent('keydown', { key: 'Enter' });
  await flush();
  if (createApi.entries.has('Project/Notes/Third_Note.md') || !aliasCreateModal.textContent.includes('already exists')) {
    throw new Error('creating a note with an existing alias should be rejected');
  }
  aliasCreateInput.dispatchEvent('keydown', { key: 'Escape' });
  await flush();

  const firstRow = walk(container, (node) => node.getAttribute && node.getAttribute('data-note-path') === 'Project/Notes/First_Note.md');
  walk(firstRow, (node) => node.getAttribute && node.getAttribute('data-note-action') === 'rename').click();
  const aliasRenameModal = walk(document.body, (node) => node.getAttribute && node.getAttribute('data-notes-rename-modal') !== undefined);
  const aliasRenameInput = walk(aliasRenameModal, (node) => node.getAttribute && node.getAttribute('data-notes-rename-input') !== undefined);
  aliasRenameInput.value = 'Third Note';
  aliasRenameInput.dispatchEvent('keydown', { key: 'Enter' });
  await flush();
  if (!createApi.entries.has('Project/Notes/First_Note.md') || !aliasRenameModal.textContent.includes('already exists')) {
    throw new Error('renaming a note to an existing alias should be rejected');
  }
  aliasRenameInput.dispatchEvent('keydown', { key: 'Escape' });
  await flush();

  const providerAction = firstRow && walk(firstRow, (node) => node.getAttribute && node.getAttribute('data-note-contribution-action') === 'provider.note.action');
  if (!providerAction) throw new Error('provider note action button not found');
  providerAction.click();
  await flush();
  if (!createApi.contributionCalls.some((call) => call.pluginId === 'provider.plugin' && call.commandId === 'provider.noteCommand' && call.args.path === 'Project/Notes/First_Note.md')) {
    throw new Error(`expected provider note action call, got ${JSON.stringify(createApi.contributionCalls)}`);
  }

  const trashButton = firstRow && walk(firstRow, (node) => node.getAttribute && node.getAttribute('data-note-action') === 'trash');
  if (!trashButton) throw new Error('trash note button not found');
  trashButton.click();
  await flush();
  const trashConfirm = walk(document.body, (node) => node.getAttribute && node.getAttribute('data-notes-confirm-trash') !== undefined);
  if (!trashConfirm) throw new Error('trash confirmation button not found');
  trashConfirm.click();
  await flush();
  if (createApi.entries.has('Project/Notes/First_Note.md')) {
    throw new Error('trash note did not remove the markdown file from active entries');
  }

  // ── Merging several notes into one ────────────────────────────────────
  const mergeApi = makeApi({ metadataAlwaysExists: true });
  mergeApi.entries.set('Project/Notes', { type: 'folder' });
  mergeApi.entries.set('Project/Notes/Alpha.md', { type: 'file', content: '# Alpha\n\nalpha body\n' });
  mergeApi.entries.set('Project/Notes/Beta.md', { type: 'file', content: '<!-- verstak-note-aliases-v1: ["Old Beta"] -->\n# Beta\n\nbeta body\n' });
  mergeApi.entries.set('Project/Notes/Gamma.md', { type: 'file', content: '' });
  const merge = await mountNotes(mergeApi);

  const mergeButton = walk(merge.container, (node) => node.getAttribute && node.getAttribute('data-action') === 'merge');
  if (!mergeButton) throw new Error('merge button not rendered');
  if (mergeButton.style.display !== 'none') throw new Error('merge offered with nothing selected');

  const noteRow = (title) => walk(merge.container, (node) => node.getAttribute && node.getAttribute('data-note-title') === title);
  noteRow('Alpha').dispatchEvent('click', {});
  await flush();
  if (mergeButton.style.display !== 'none') throw new Error('merge offered for a single note');

  noteRow('Beta').dispatchEvent('click', { ctrlKey: true });
  await flush();
  if (mergeButton.style.display === 'none') throw new Error('merge not offered for two selected notes');
  if (!noteRow('Alpha') || noteRow('Alpha').getAttribute('data-note-selected') !== 'true') {
    throw new Error('ctrl-click replaced the selection instead of adding to it');
  }

  // Shift takes the run from the anchor and replaces what was selected, the
  // way a file list behaves: Beta is the anchor, so Alpha drops out.
  noteRow('Gamma').dispatchEvent('click', { shiftKey: true });
  await flush();
  if (noteRow('Beta').getAttribute('data-note-selected') !== 'true'
    || noteRow('Gamma').getAttribute('data-note-selected') !== 'true') {
    throw new Error('shift-click did not select the run from the anchor');
  }
  if (noteRow('Alpha').getAttribute('data-note-selected') === 'true') {
    throw new Error('shift-click added to the selection instead of replacing it');
  }

  // Ctrl with shift extends without discarding what was already chosen.
  noteRow('Alpha').dispatchEvent('click', { ctrlKey: true });
  await flush();
  ['Alpha', 'Beta', 'Gamma'].forEach((title) => {
    if (noteRow(title).getAttribute('data-note-selected') !== 'true') {
      throw new Error(`ctrl-click did not add ${title} to the selection`);
    }
  });

  walk(merge.container, (node) => node.getAttribute && node.getAttribute('data-action') === 'merge').click();
  await flush();
  const mergeModal = walk(merge.document.body, (node) => node.getAttribute && node.getAttribute('data-notes-merge-modal') !== undefined);
  if (!mergeModal) throw new Error('merge modal did not open');
  const mergeHint = walk(mergeModal, (node) => node.getAttribute && node.getAttribute('data-notes-merge-hint') !== undefined);
  if (!mergeHint || !mergeHint.textContent.includes('3')) {
    throw new Error(`the merge modal should say how many notes are being combined: ${mergeHint && mergeHint.textContent}`);
  }
  const mergeInput = walk(mergeModal, (node) => node.getAttribute && node.getAttribute('data-notes-merge-input') !== undefined);
  const mergeConfirm = walk(mergeModal, (node) => node.tagName === 'BUTTON' && node.textContent === 'Merge');

  // A blank title is rejected before anything is written.
  mergeInput.value = '   ';
  mergeConfirm.click();
  await flush();
  const mergeError = walk(mergeModal, (node) => node.getAttribute && node.getAttribute('data-notes-merge-error') !== undefined);
  if (!mergeError || !mergeError.textContent) throw new Error('an empty merge title was accepted');

  // So is a title that would overwrite one of the sources.
  mergeInput.value = 'Alpha';
  mergeConfirm.click();
  await flush();
  // Refused for the right reason: not "that name is taken", which is what a
  // failed write would report, but "that is one of the notes you are merging".
  if (mergeError.textContent !== 'Choose a title that is not one of the notes being merged.') {
    throw new Error(`merging into one of the sources was not refused up front: ${mergeError.textContent}`);
  }
  if (mergeApi.entries.get('Project/Notes/Alpha.md').content !== '# Alpha\n\nalpha body\n') {
    throw new Error('a refused merge still rewrote a source note');
  }

  mergeInput.value = 'Combined';
  mergeConfirm.click();
  await flush();

  const merged = mergeApi.entries.get('Project/Notes/Combined.md');
  if (!merged) throw new Error('the merged note was not created');
  ['## Alpha', 'alpha body', '## Beta', 'beta body', '## Gamma'].forEach((fragment) => {
    if (!merged.content.includes(fragment)) {
      throw new Error(`merged note is missing ${fragment}: ${JSON.stringify(merged.content)}`);
    }
  });
  if (merged.content.indexOf('## Alpha') > merged.content.indexOf('## Beta')) {
    throw new Error('merged sections are not in list order');
  }
  if (merged.content.includes('verstak-note-aliases-v1')) throw new Error('merge copied alias metadata into note content');
  // The originals stay: a merge the user cannot check against its sources is
  // a merge they cannot trust.
  ['Alpha', 'Beta', 'Gamma'].forEach((title) => {
    if (!mergeApi.entries.has(`Project/Notes/${title}.md`)) {
      throw new Error(`merging deleted the source note ${title}`);
    }
  });
  if (!mergeApi.opened.some((request) => request.path === 'Project/Notes/Combined.md')) {
    throw new Error('the merged note was not opened for review');
  }
  if (walk(merge.document.body, (node) => node.getAttribute && node.getAttribute('data-notes-merge-modal') !== undefined)) {
    throw new Error('the merge modal stayed open after a successful merge');
  }

  console.log('notes plugin smoke passed');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
