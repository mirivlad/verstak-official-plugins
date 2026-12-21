/* ===========================================================
   Notes Plugin — Verstak v2 Frontend Bundle
   Contract: window.VerstakPluginRegister(id, { components })
   =========================================================== */

(function () {
  'use strict';

  var PLUGIN_ID = 'verstak.notes';
  var OVERVIEW_COMMAND_ID = 'verstak.notes.provideOverview';
  var LIST_COMMAND_ID = 'verstak.notes.list';
  var CREATE_COMMAND_ID = 'verstak.notes.create';
  var OPEN_COMMAND_ID = 'verstak.notes.open';

  function injectStyles() {
    if (document.getElementById('notes-style-injected')) return;
    var style = document.createElement('style');
    style.id = 'notes-style-injected';
    style.textContent = STYLES;
    document.head.appendChild(style);
  }

  var STYLES = [
    '.notes-root{display:flex;flex-direction:column;height:100%;min-height:0;container-type:inline-size;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:var(--vt-color-text-primary,#f4f7fb);background:var(--vt-color-background,#101020);outline:none}',
    '.notes-toolbar{display:flex;align-items:center;gap:.5rem;min-height:2.75rem;padding:.5rem .75rem;border-bottom:1px solid var(--vt-color-border,#202b46);flex-shrink:0;background:var(--vt-color-surface-muted,#111629);flex-wrap:wrap}',
    '.notes-btn{font-size:.78rem;padding:.36rem .7rem;border:1px solid var(--vt-color-border-strong,#2c456a);border-radius:var(--vt-radius-md,6px);background:var(--vt-color-surface-hover,#1b2440);color:var(--vt-color-text-secondary,#b7c0d4);cursor:pointer;display:inline-flex;align-items:center;gap:.35rem;white-space:nowrap}',
    '.notes-btn>svg{width:16px;height:16px;flex-shrink:0;display:block}',
    '.notes-btn:hover{background:var(--vt-color-surface-hover,#1b2440);border-color:var(--vt-color-accent,#4ecca3);color:var(--vt-color-text-primary,#f4f7fb)}',
    '.notes-btn:focus-visible{outline:0;box-shadow:var(--vt-focus-ring,0 0 0 2px rgba(78,204,163,.34))}',
    '.notes-btn:disabled{opacity:.45;cursor:default}',
    '.notes-btn.primary{background:var(--vt-color-action, #6254d9);border-color:var(--vt-color-action, #6254d9);color:var(--vt-color-on-action, #ffffff)}',
    '.notes-btn.primary:hover{background:var(--vt-color-action-hover, #5347b8);color:var(--vt-color-on-action, #ffffff)}',
    '.notes-filter-group{display:flex;align-items:center;gap:.5rem;min-width:0;flex-wrap:nowrap}',
    '.notes-filter,.notes-sort{font-size:.78rem;padding:.32rem .5rem;border:1px solid var(--vt-color-border-strong,#2c456a);border-radius:var(--vt-radius-sm,4px);background:var(--vt-color-input, #0f1424);color:var(--vt-color-text-primary,#f4f7fb);outline:none}',
    '.notes-filter{width:11rem}',
    '.notes-sort{width:8rem;appearance:none;background-color:var(--vt-color-input, #0f1424);background-image:linear-gradient(45deg,transparent 50%,#8b8ba8 50%),linear-gradient(135deg,#8b8ba8 50%,transparent 50%);background-position:calc(100% - 14px) 50%,calc(100% - 9px) 50%;background-size:5px 5px,5px 5px;background-repeat:no-repeat;padding-right:1.6rem}.notes-sort option{background:var(--vt-color-input, #0f1424);color:var(--vt-color-text-primary,#f4f7fb)}',
    '.notes-filter:focus,.notes-sort:focus{border-color:var(--vt-color-accent,#4ecca3);box-shadow:var(--vt-focus-ring,0 0 0 2px rgba(78,204,163,.34))}',
    '.notes-layout{display:flex;flex:1;min-height:0}.notes-nav{flex:0 0 25%;min-width:9rem;max-width:18rem;overflow:auto;padding:.45rem;border-right:1px solid var(--vt-color-border);background:var(--vt-color-surface-muted)}',
    '.notes-branch{display:flex;align-items:center;min-width:7rem}.notes-branch button{display:flex;align-items:center;justify-content:flex-start;text-align:left;gap:.45rem;background:none;color:var(--vt-color-text-secondary);border:0;border-radius:5px;cursor:pointer;font:inherit;font-size:.82rem;padding:.45rem .35rem;min-width:0}.notes-branch button:last-child{flex:1}.notes-branch span,.notes-location{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.notes-branch i{display:flex;flex:none}.notes-branch svg{flex:none;width:16px;height:16px;color:var(--vt-color-warning)}',
    '.notes-branch button:hover{background:var(--vt-color-surface-hover)}.notes-branch button[aria-current=true]{background:var(--vt-color-surface-selected);color:var(--vt-color-accent)}.notes-branch .notes-toggle{width:1.45rem;justify-content:center;flex:none}.notes-location{font-size:.75rem;color:var(--vt-color-text-muted);max-width:30%}',
    '@container (max-width:540px){.notes-layout{flex-direction:column}.notes-nav{flex:0 1 auto;max-width:none;max-height:35%;border-bottom:1px solid var(--vt-color-border)}}',
    '.notes-list{flex:1;overflow:auto;min-height:0}',
    '.notes-item{display:flex;align-items:center;gap:.5rem;padding:.5rem .75rem;border-bottom:1px solid var(--vt-color-border,#30313b);cursor:pointer;font-size:.85rem}',
    '.notes-item:hover{background:var(--vt-color-surface-hover,#1b2440)}',
    '.notes-modal-hint{font-size:.78rem;line-height:1.4;color:var(--vt-color-text-secondary,#b7c0d4);margin-bottom:.5rem}',
    '.notes-item.selected{background:var(--vt-color-surface-selected,rgba(78,204,163,.14));box-shadow:inset 2px 0 0 var(--vt-color-accent,#4ecca3)}',
    '.notes-item-icon{width:1.25rem;height:1.25rem;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:var(--vt-color-text-muted,#7f8aa3)}',
    '.notes-item-icon svg{width:16px;height:16px;display:block;fill:currentColor}',
    '.notes-item-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.notes-item-actions{display:flex;gap:.25rem;opacity:.78;transition:opacity .15s}',
    '.notes-item:hover .notes-item-actions{opacity:1}',
    '.notes-item-btn{width:1.65rem;height:1.65rem;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--vt-color-border,#202b46);border-radius:var(--vt-radius-sm,4px);background:transparent;color:var(--vt-color-text-muted,#7f8aa3);cursor:pointer;padding:0;font-size:.7rem}',
    '.notes-item-btn:hover{background:var(--vt-color-surface-hover,#1b2440);border-color:var(--vt-color-accent,#4ecca3);color:var(--vt-color-accent,#4ecca3)}',
    '.notes-item-btn:focus-visible{outline:0;box-shadow:var(--vt-focus-ring,0 0 0 2px rgba(78,204,163,.34))}',
    '.notes-item-btn svg{width:14px;height:14px;display:block;fill:currentColor}',
    '.notes-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--vt-color-text-muted,#7f8aa3);font-size:.85rem;padding:2rem;gap:.5rem;text-align:center}',
    '.notes-empty-hint{font-size:.75rem;color:var(--vt-color-text-muted,#7f8aa3)}',
    '.notes-error{flex:1;display:flex;align-items:center;justify-content:center;color:var(--vt-color-danger,#e94560);padding:1rem;font-size:.85rem}',
    '.notes-title-bar{padding:.4rem .75rem;font-size:.72rem;color:var(--vt-color-text-muted,#7f8aa3);background:var(--vt-color-surface-muted,#111629);border-bottom:1px solid var(--vt-color-border,#202b46);text-transform:uppercase;letter-spacing:.04em}',
    '.notes-modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:10000;display:flex;align-items:center;justify-content:center}',
    '.notes-modal{width:380px;max-width:90vw;padding:20px;background:var(--vt-color-surface, #1a1a2e);border:1px solid var(--vt-color-border-strong, #333);border-radius:10px;color:var(--vt-color-text-primary, #e0e0e0);font-family:inherit;box-shadow:0 12px 40px rgba(0,0,0,.5)}',
    '.notes-modal-title{font-size:.9rem;font-weight:600;margin-bottom:12px}',
    '.notes-modal-msg{font-size:.82rem;color:var(--vt-color-text-muted, #aaa);margin-bottom:16px;word-wrap:break-word}',
    '.notes-modal-form{display:grid;gap:.55rem}',
    '.notes-modal-input{width:100%;font:inherit;font-size:.84rem;padding:.5rem .6rem;border:1px solid var(--vt-color-border-strong,#2c456a);border-radius:var(--vt-radius-sm,4px);background:var(--vt-color-input, #0f1424);color:var(--vt-color-text-primary,#f4f7fb);outline:none}',
    '.notes-modal-input:focus{border-color:var(--vt-color-accent,#4ecca3);box-shadow:var(--vt-focus-ring,0 0 0 2px rgba(78,204,163,.34))}',
    '.notes-modal-input[aria-invalid="true"]{border-color:var(--vt-color-danger,#e94560)}',
    '.notes-modal-error{display:none;font-size:.78rem;line-height:1.35;color:var(--vt-color-danger-foreground, #ffc6ce)}',
    '.notes-modal-actions{display:flex;justify-content:flex-end;gap:8px}',
    '.notes-modal-btn{font-size:.8rem;padding:.35rem .9rem;border:1px solid var(--vt-color-border-strong, #333);border-radius:5px;cursor:pointer;font-family:inherit}',
    '.notes-modal-btn.cancel{background:var(--vt-color-control, #2a2a4e);color:var(--vt-color-text-secondary, #ccc)}',
    '.notes-modal-btn.cancel:hover{background:var(--vt-color-control-hover, #3a3a5e)}',
    '.notes-modal-btn.confirm{background:var(--vt-color-action, #6254d9);color:var(--vt-color-on-action, #ffffff);border-color:var(--vt-color-action, #6254d9)}',
    '.notes-modal-btn.confirm:hover{background:var(--vt-color-action-hover, #3dbb92)}',
    '.notes-modal-btn.danger{background:#7a2a35;color:#fff;border-color:#b84a5a}',
    '.notes-modal-btn.danger:hover{background:#963545}',
    '.notes-status{font-size:.72rem;color:var(--vt-color-text-muted, #8b8ba8);padding:.15rem .5rem;white-space:nowrap}',
    '.notes-status.success{color:var(--vt-color-success, #4ecca3)}',
    '.notes-status.error{color:var(--vt-color-danger, #e74c3c)}',
    '.notes-status.loading{color:#79c0ff}',
    '@container(max-width:620px){.notes-filter-group{order:10;flex:1 0 100%;width:100%}.notes-filter-group .notes-filter{flex:1;min-width:0;width:auto}}'
  ].join('\n');

  function el(tag, attrs, children) {
    var elem = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'className') elem.className = attrs[k];
        else if (k === 'style' && typeof attrs[k] === 'object') Object.assign(elem.style, attrs[k]);
        else if (k.slice(0, 2) === 'on') elem.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        else if (k === 'innerHTML') elem.innerHTML = attrs[k];
        else if (k === 'textContent') elem.textContent = attrs[k];
        else elem.setAttribute(k, attrs[k]);
      });
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(function (c) {
        if (c == null) return;
        elem.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    }
    return elem;
  }

  function svgIcon(path) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '" fill="currentColor"/></svg>';
  }

  var ICONS = {
    folder: 'M2 5h8l2 2h10v13H2z',
    note: 'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm-1 9h-1v1c0 .83-.67 1.5-1.5 1.5S9 12.83 9 12V9.5c0-.83.67-1.5 1.5-1.5S12 8.67 12 9.5v1h1v-1c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5v2.5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5v-1z',
    overview: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9h-4v4h-2v-4H9V9h4V5h2v4h4v2z',
    add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    merge: 'M17 20.41L18.41 19 15 15.59 13.59 17 17 20.41zM7.5 8H11v5.59L5.59 19 7 20.41l6-6V8h3.5L12 3.5 7.5 8z',
    rename: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
    open: 'M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7zM5 5h6V3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-6h-2v6H5V5z',
    search: 'M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    trash: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM8 9h8v10H8V9zm7.5-5-1-1h-5l-1 1H5v2h14V4z'
  };

  function iconSvg(name) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (ICONS[name] || ICONS.note) + '" fill="currentColor"/></svg>';
  }

  function fileName(path) {
    var parts = String(path || '').split('/');
    return parts[parts.length - 1] || '';
  }

  function cleanPath(path) {
    return String(path || '').split('/').filter(Boolean).join('/');
  }

  function parentPath(path) {
    path = cleanPath(path);
    var idx = path.lastIndexOf('/');
    return idx === -1 ? '' : path.slice(0, idx);
  }

  function notesFolderPath(parent) {
    parent = cleanPath(parent);
    return parent ? parent + '/Notes' : 'Notes';
  }

  // Only follow direct child directories reported by the vault Files API.
  async function noteEntries(api, root) {
    var queue = [root], result = [];
    for (var i = 0; i < queue.length; i++) {
      var dir = queue[i], entries;
      try { entries = await api.files.list(dir); }
      catch (err) {
        if (isNotFoundError(err)) continue;
        throw err;
      }
      (entries || []).forEach(function (entry) {
        var path = cleanPath(entry.relativePath || dir + '/' + entry.name);
        if (parentPath(path) !== dir || /^\.{1,2}$/.test(fileName(path))) return;
        if (entry.type === 'folder') queue.push(path);
        if (entry.type === 'folder' || (entry.type === 'file' && /\.(md|markdown)$/i.test(path))) {
          result.push(Object.assign({}, entry, { relativePath: path }));
        }
      });
    }
    return result;
  }

  function titleFromFilename(filename) {
    filename = String(filename || '').trim();
    if (/\.markdown$/i.test(filename)) filename = filename.slice(0, -9);
    else if (/\.md$/i.test(filename)) filename = filename.slice(0, -3);
    return filename.replace(/_/g, ' ').trim();
  }

  var ALIAS_PREFIX = '<!-- verstak-note-aliases-v1: ';
  function noteTitleKey(value) { return String(value || '').replace(/_/g, ' ').trim().toLocaleLowerCase(); }
  function parseNoteAliases(content) {
    content = String(content || '');
    if (content.indexOf(ALIAS_PREFIX) !== 0) return { aliases: [], body: content, newline: '\n' };
    var match = /^<!-- verstak-note-aliases-v1: (\[[^\r\n]*\]) -->(\r?\n)/.exec(content);
    if (!match) throw new Error('invalid-note-aliases');
    var aliases;
    try { aliases = JSON.parse(match[1]); } catch (_) { throw new Error('invalid-note-aliases'); }
    if (!Array.isArray(aliases) || aliases.some(function (alias) { return typeof alias !== 'string' || !alias.trim(); })) {
      throw new Error('invalid-note-aliases');
    }
    return { aliases: aliases, body: content.slice(match[0].length), newline: match[2] };
  }
  function withNoteAlias(content, title) {
    var parsed = parseNoteAliases(content);
    var aliases = parsed.aliases.slice();
    if (!aliases.some(function (alias) { return noteTitleKey(alias) === noteTitleKey(title); })) aliases.push(title);
    return ALIAS_PREFIX + JSON.stringify(aliases) + ' -->' + parsed.newline + parsed.body;
  }
  async function readNoteCatalog(api, folder) {
    var entries;
    try { entries = await api.files.list(folder); }
    catch (error) { if (isNotFoundError(error)) return []; throw error; }
    var notes = (entries || []).filter(function (entry) {
      return entry && entry.type === 'file' && /\.(md|markdown)$/i.test(entry.name || '');
    }).map(function (entry) {
      return { path: cleanPath(entry.relativePath || folder + '/' + entry.name), title: titleFromFilename(entry.name) };
    });
    var next = 0;
    async function worker() {
      while (next < notes.length) {
        var note = notes[next++];
        note.content = String(await api.files.readText(note.path));
        note.aliases = parseNoteAliases(note.content).aliases;
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, notes.length) }, worker));
    return notes;
  }
  function titleConflict(catalog, title, exceptPath) {
    var key = noteTitleKey(title);
    return catalog.find(function (note) {
      return note.path !== exceptPath && (noteTitleKey(note.title) === key || note.aliases.some(function (alias) { return noteTitleKey(alias) === key; }));
    });
  }

  function normalizeNoteFilename(title) {
    var original = String(title == null ? '' : title);
    var value = original.trim();
    if (/\.markdown$/i.test(value) && value.length > 9) value = value.slice(0, -9);
    else if (/\.md$/i.test(value) && value.length > 3) value = value.slice(0, -3);
    if (!value) throw new Error('note title must not be empty');
    value = value.replace(/\s+/g, '_');
    value = value.replace(/[\u2012\u2013\u2014\u2015\u2212]/g, '-');
    value = value.replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g, '');
    var out = '';
    for (var i = 0; i < value.length; i++) {
      var ch = value.charAt(i);
      if (/[A-Za-z0-9._-]/.test(ch) || /[\p{L}\p{N}]/u.test(ch)) out += ch;
      else if (/\S/.test(ch)) out += '_';
    }
    out = out.replace(/[_.-]+/g, '_').replace(/^[._\-\s]+|[._\-\s]+$/g, '');
    if (!out) throw new Error('note title normalizes to an empty filename');
    return out + '.md';
  }

  function isConflictError(err) {
    var msg = (err && err.message) ? err.message : String(err || '');
    return /conflict|already exists|exists/i.test(msg);
  }

  function isNotFoundError(err) {
    var msg = (err && err.message) ? err.message : String(err || '');
    return /not.?found|does not exist|no such/i.test(msg);
  }

  // Only keep list state in memory for the return from an editor.
  var lastList = null;
  var NotesView = {
    mount: function (containerEl, props, api) {
      injectStyles();
      containerEl.innerHTML = '';
      containerEl.className = 'notes-root';
      containerEl.setAttribute('data-plugin-id', 'verstak.notes');

      var workspaceNode = props && props.workspaceNode;
      var workspaceRoot = (workspaceNode && (workspaceNode.rootPath || workspaceNode.name || workspaceNode.id)) || '';
      var workspaceName = workspaceRoot || (workspaceNode && (workspaceNode.name || workspaceNode.title)) || '';

      var notes = [];
      var root = notesFolderPath(workspaceRoot);
      var folder = '', folders = [], collapsed = new Set(), loadId = 0;
      function destination() { return folder || root; }
      var selectedPath = '';
      // Multi-select exists for merging. selectedPath stays the anchor for the
      // single-note actions and for shift-range selection.
      var selectedPaths = {};
      var mergeModal = null;
      var mergeInput = null;
      var mergeError = null;
      var merging = false;
      var statusText = '';
      var statusClass = '';
      var disposed = false;
      var noteActions = [];
      var filterText = '';
      var sortMode = 'title-asc';
      var dealKey = workspaceNode && workspaceNode.id;
      var restore = dealKey && lastList && lastList.dealKey === dealKey && lastList.root === root ? lastList : null;
      if (restore) {
        folder = restore.folder;
        filterText = restore.filter;
        sortMode = restore.sort;
        selectedPath = restore.selected;
        collapsed = new Set(restore.collapsed);
      }
      var renameTarget = null;

      function tr(key, params, fallback) {
        if (api && api.i18n && typeof api.i18n.t === 'function') return api.i18n.t(key, params, fallback);
        return fallback || key;
      }

      function notesParent() {
        return workspaceRoot || '';
      }

      function noteFromEntry(parent, entry) {
        return {
          title: titleFromFilename(entry.name),
          filename: entry.name,
          path: entry.relativePath,
          parentPath: cleanPath(parent),
          modifiedAt: entry.modifiedAt || ''
        };
      }

      function sortNotes(list, mode) {
        return list.sort(function (a, b) {
          var byTitle = String(a.title || '').toLowerCase().localeCompare(String(b.title || '').toLowerCase());
          if (mode === 'title-desc') return -byTitle;
          return byTitle;
        });
      }

      function ensureNotesFolder(parent) {
        return api.files.createFolder(notesFolderPath(parent)).catch(function (err) {
          if (!isConflictError(err)) throw err;
        });
      }

      function createNote(parent, title) {
        var trimmedTitle = String(title || '').trim();
        if (!trimmedTitle) return Promise.reject(new Error('note title must not be empty'));
        var folder = destination();
        var path = folder + '/' + normalizeNoteFilename(trimmedTitle);
        return ensureNotesFolder(parent).then(function () {
          return readNoteCatalog(api, folder);
        }).then(function (catalog) {
          var conflict = titleConflict(catalog, trimmedTitle, '');
          if (conflict) return { path: path, existingPath: conflict.path, conflict: true };
          return api.files.writeText(path, '# ' + trimmedTitle + '\n', {
            createIfMissing: true,
            overwrite: false
          }).then(function () {
            return { path: path };
          }).catch(function (writeErr) {
            if (isConflictError(writeErr)) return { path: path, conflict: true };
            throw writeErr;
          });
        });
      }

      function renameNote(notePath, newTitle) {
        var trimmedTitle = String(newTitle || '').trim();
        if (!trimmedTitle) return Promise.reject(new Error('note title must not be empty'));
        var newPath = parentPath(notePath) + '/' + normalizeNoteFilename(trimmedTitle);
        if (newPath === notePath) return Promise.resolve({ path: notePath });
        return readNoteCatalog(api, parentPath(notePath)).then(function (catalog) {
          var source = catalog.find(function (note) { return note.path === notePath; });
          if (!source) throw new Error('note-not-found');
          var conflict = titleConflict(catalog, trimmedTitle, notePath);
          if (conflict) return { path: newPath, existingPath: conflict.path, conflict: true };
          return api.files.readText(notePath).then(function (latest) {
            if (latest !== source.content) throw new Error('note-changed-during-rename');
            return api.files.writeText(notePath, withNoteAlias(latest, source.title), { createIfMissing: false, overwrite: true });
          }).then(function () {
            return api.files.move(notePath, newPath, { overwrite: false });
          }).then(function () {
            return { path: newPath };
          });
        }).catch(function (moveErr) {
          if (isConflictError(moveErr)) return { path: newPath, existingPath: newPath, conflict: true };
          throw moveErr;
        });
      }

      // ─── UI Elements ────────────────────────────────────────

      var toolbar = el('div', { className: 'notes-toolbar' });
      var createBtn = el('button', { className: 'notes-btn primary', 'data-action': 'create', innerHTML: iconSvg('add') + ' ' + tr('ui.newNote', null, 'New Note') });
      var filterInput = el('input', { className: 'notes-filter', 'data-notes-filter': '', placeholder: tr('ui.filter', null, 'Filter notes') });
      var sortSelect = el('select', { className: 'notes-sort', 'data-notes-sort': '' }, [
        el('option', { value: 'title-asc' }, ['A-Z']),
        el('option', { value: 'title-desc' }, ['Z-A'])
      ]);
      var statusEl = el('span', { className: 'notes-status' });
      var mergeBtn = el('button', {
        className: 'notes-btn',
        'data-action': 'merge',
        innerHTML: iconSvg('merge') + ' ' + tr('ui.merge', null, 'Merge'),
        onClick: function () { showMerge(); }
      });
      mergeBtn.style.display = 'none';
      toolbar.appendChild(createBtn);
      var folderBtn = el('button', { className: 'notes-btn', 'data-action': 'folder',
        onClick: function () { hideCreate(); createModal = showNoteFormModal('folder'); }
      });
      function labelFolder() {
        folderBtn.innerHTML = iconSvg('folder');
        folderBtn.appendChild(document.createTextNode(tr('ui.newFolder', null, 'New folder')));
      }
      labelFolder();
      toolbar.appendChild(folderBtn);
      toolbar.appendChild(mergeBtn);
      toolbar.appendChild(el('div', { className: 'notes-filter-group' }, [filterInput, sortSelect]));
      toolbar.appendChild(el('span', { style: { flex: '1' } }));
      toolbar.appendChild(statusEl);
      containerEl.appendChild(toolbar);

      var titleBar = el('div', { className: 'notes-title-bar' }, [tr('ui.title', { workspace: workspaceName }, 'Notes in ' + workspaceName)]);
      containerEl.appendChild(titleBar);

      var listContainer = el('div', { className: 'notes-list', 'data-notes-list': '' });
      var nav = el('nav', { className: 'notes-nav' });
      containerEl.appendChild(el('div', { className: 'notes-layout' }, [nav, listContainer]));

      function selectFolder(path) {
        folder = path;
        collapsed.delete(path);
        selectedPath = filterText = filterInput.value = '';
        selectedPaths = {};
        renderFolders();
        renderList();
        listContainer.scrollTop = 0;
      }

      function renderFolders() {
        nav.innerHTML = '';
        var children = new Map();
        folders.forEach(function (path) {
          var key = parentPath(path);
          if (!children.has(key)) children.set(key, []);
          children.get(key).push(path);
        });
        function branch(path, depth) {
          var nested = children.get(path) || [];
          var line = el('div', { className: 'notes-branch' });
          line.style.marginLeft = depth * 16 + 'px';
          var label = path ? fileName(path) : tr('ui.allNotes', null, 'All notes');
          var toggle = el('button', { className: 'notes-toggle', 'aria-label': label,
            'aria-expanded': String(!collapsed.has(path)),
            onClick: function () {
              if (collapsed.has(path)) collapsed.delete(path); else collapsed.add(path);
              renderFolders();
            }
          }, [collapsed.has(path) ? '▸' : '▾']);
          if (!nested.length) { toggle.disabled = true; toggle.style.visibility = 'hidden'; }
          line.appendChild(toggle);
          line.appendChild(el('button', { 'data-notes-folder': path, title: path || label,
            'aria-current': String(folder === path), onClick: function () { selectFolder(path); }
          }, [el('i', { innerHTML: iconSvg(path ? 'folder' : 'note') }), el('span', {}, [label])]));
          nav.appendChild(line);
          if (!collapsed.has(path)) nested.sort().forEach(function (child) { branch(child, depth + 1); });
        }
        branch('', 0);
        branch(root, 0);
      }

      var createModal = null;
      var createInput = null;
      var createError = null;
      var renameModal = null;
      var renameInput = null;
      var renameError = null;

      // ─── Core Functions ─────────────────────────────────────

      function setStatus(text, cls) {
        statusText = text;
        statusClass = cls || '';
        if (statusEl) {
          statusEl.textContent = text;
          statusEl.className = 'notes-status' + (cls ? ' ' + cls : '');
        }
        if (text) {
          setTimeout(function () {
            if (!disposed && statusEl && statusEl.textContent === text) {
              statusEl.textContent = '';
              statusEl.className = 'notes-status';
            }
          }, 4000);
        }
      }

      function userFacingError(key, fallback, err) {
        if (typeof console !== 'undefined' && typeof console.warn === 'function') {
          console.warn('[verstak.notes] ' + key, err);
        }
        return tr(key, null, fallback);
      }

      function loadNotes() {
        listContainer.innerHTML = '';
        listContainer.appendChild(el('div', { className: 'notes-empty' }, [tr('ui.loading', null, 'Loading...')]));

        var ticket = ++loadId;
        noteEntries(api, root).then(function (result) {
          if (disposed || ticket !== loadId) return;
          folders = result.filter(function (e) { return e.type === 'folder'; }).map(function (e) { return e.relativePath; });
          notes = result.filter(function (e) { return e.type === 'file'; }).map(function (e) { return noteFromEntry(notesParent(), e); });
          if (folder && folder !== root && !folders.includes(folder)) { selectFolder(''); return; }
          renderFolders();
          renderList();
          if (restore) {
            listContainer.scrollTop = restore.scroll;
            restore = null;
          }
        }).catch(function (err) {
          if (disposed || ticket !== loadId) return;
          renderEmpty(userFacingError('ui.loadError', 'Could not load notes. Please try again.', err));
        });
      }

      function loadContributionActions() {
        var contributions = api && api.contributions;
        if (!contributions || typeof contributions.list !== 'function') return;
        contributions.list('noteActions').then(function (result) {
          if (disposed) return;
          noteActions = (result || []).filter(function (item) {
            return item && item.pluginId && item.handler && item.label;
          });
          renderList();
        }).catch(function (err) {
          console.error('[notes] contribution actions:', err);
        });
      }

      function isNotesEvent(event) {
        var payload = (event && event.payload) || {};
        var changedPath = cleanPath(payload.path || '');
        if (!changedPath) return true;
        return changedPath === root || changedPath.startsWith(root + '/');
      }

      function actionInitial(action) {
        var label = String(action && action.label || '').trim();
        return label ? label.charAt(0).toUpperCase() : '+';
      }

      function executeContributionAction(action, note) {
        if (!action || !note || !api.commands || typeof api.commands.executeFor !== 'function') return;
        setStatus(action.label + '...', 'loading');
        api.commands.executeFor(action.pluginId, action.handler, {
          source: 'notes',
          actionId: action.id,
          path: note.path,
          note: note,
          notesScopePath: notesParent(),
          workspaceRootPath: workspaceRoot
        }).then(function () {
          if (!disposed) setStatus(action.label + ' complete', 'success');
        }).catch(function (err) {
          if (!disposed) setStatus(userFacingError('ui.actionError', 'Could not complete this note action. Please try again.', err), 'error');
        });
      }

      function visibleNotes() {
        var q = filterText.trim().toLowerCase();
        var filtered = (notes || []).filter(function (note) {
          if (folder && parentPath(note.path) !== folder) return false;
          if (!q) return true;
          return String(note.title || '').toLowerCase().indexOf(q) !== -1 ||
            String(note.path || '').toLowerCase().indexOf(q) !== -1;
        });
        return sortNotes(filtered, sortMode);
      }

      function renderList() {
        updateSelectionControls();
        listContainer.innerHTML = '';
        if (!notes.length || (folder && !notes.some(function (note) { return parentPath(note.path) === folder; }))) {
          renderEmpty(tr('ui.empty', null, 'No notes yet'));
          return;
        }
        var shown = visibleNotes();
        if (shown.length === 0) {
          renderEmpty(tr('ui.noMatches', null, 'No matching notes'), tr('ui.clearFilterHint', null, 'Clear the filter to show all notes'));
          return;
        }
        shown.forEach(function (note) {
          var actionButtons = [
            el('button', {
              className: 'notes-item-btn',
              title: tr('ui.open', null, 'Open'),
              'aria-label': tr('ui.open', null, 'Open'),
              'data-note-action': 'open',
              innerHTML: iconSvg('open'),
              onClick: function (e) { e.stopPropagation(); openNote(note); }
            }),
            el('button', {
              className: 'notes-item-btn',
              title: tr('ui.rename', null, 'Rename'),
              'aria-label': tr('ui.rename', null, 'Rename'),
              'data-note-action': 'rename',
              innerHTML: iconSvg('rename'),
              onClick: function (e) { e.stopPropagation(); beginRename(note); }
            }),
            el('button', {
              className: 'notes-item-btn',
              title: tr('ui.trash', null, 'Move to Trash'),
              'aria-label': tr('ui.trash', null, 'Move to Trash'),
              'data-note-action': 'trash',
              innerHTML: iconSvg('trash'),
              onClick: function (e) { e.stopPropagation(); confirmTrashNote(note); }
            })
          ];
          noteActions.forEach(function (action) {
            actionButtons.push(el('button', {
              className: 'notes-item-btn',
              title: action.label,
              'aria-label': action.label,
              'data-note-contribution-action': action.id,
              textContent: actionInitial(action),
              onClick: function (e) { e.stopPropagation(); executeContributionAction(action, note); }
            }));
          });
          var row = el('div', {
            className: 'notes-item' + (selectedPaths[note.path] ? ' selected' : ''),
            'data-note-path': note.path,
            'data-note-title': note.title,
            'data-note-selected': selectedPaths[note.path] ? 'true' : 'false',
            onClick: function (e) { selectNote(note, e); },
            onDblclick: function () { openNote(note); }
          }, [
            el('span', { className: 'notes-item-icon', innerHTML: iconSvg('note') }),
            el('span', { className: 'notes-item-name', textContent: note.title || fileName(note.path), title: note.title || note.path }),
            !folder && parentPath(note.path) !== root ? el('span', { className: 'notes-location', title: parentPath(note.path) }, [parentPath(note.path).slice(root.length + 1)]) : null,
            el('span', { className: 'notes-item-actions' }, actionButtons)
          ]);
          listContainer.appendChild(row);
        });
      }

      function renderEmpty(msg, hint) {
        listContainer.innerHTML = '';
        listContainer.appendChild(el('div', { className: 'notes-empty' }, [
          el('div', { innerHTML: iconSvg('note') }),
          el('div', {}, [msg]),
          el('div', { className: 'notes-empty-hint' }, [hint || tr('ui.emptyHint', null, 'Click "New Note" to create one')])
        ]));
      }

      // Ctrl/Cmd adds one, Shift takes the run from the anchor, a plain click
      // replaces the selection -- the same gesture set the file list uses, so
      // there is nothing new to learn here.
      function selectNote(note, event) {
        var shown = visibleNotes();
        var additive = Boolean(event && (event.ctrlKey || event.metaKey));
        var ranged = Boolean(event && event.shiftKey);

        if (ranged && selectedPath) {
          var from = shown.findIndex(function (item) { return item.path === selectedPath; });
          var to = shown.findIndex(function (item) { return item.path === note.path; });
          if (from !== -1 && to !== -1) {
            if (!additive) selectedPaths = {};
            var start = Math.min(from, to);
            var end = Math.max(from, to);
            for (var i = start; i <= end; i += 1) selectedPaths[shown[i].path] = true;
            renderList();
            updateSelectionControls();
            return;
          }
        }

        if (additive) {
          if (selectedPaths[note.path]) delete selectedPaths[note.path];
          else selectedPaths[note.path] = true;
        } else {
          selectedPaths = {};
          selectedPaths[note.path] = true;
        }
        selectedPath = note.path;
        renderList();
        updateSelectionControls();
      }

      function selectedNotes() {
        return visibleNotes().filter(function (note) { return selectedPaths[note.path]; });
      }

      function updateSelectionControls() {
        if (!mergeBtn) return;
        var count = selectedNotes().length;
        mergeBtn.style.display = count >= 2 ? '' : 'none';
        mergeBtn.textContent = '';
        mergeBtn.innerHTML = iconSvg('merge') + ' ' + tr('ui.mergeCount', { count: count }, 'Merge ' + count);
        mergeBtn.disabled = merging;
      }

      function openNote(note) {
        if (!note) return;
        lastList = { dealKey: dealKey, root: root, folder: folder, selected: note.path,
          sort: sortMode, filter: filterText, collapsed: Array.from(collapsed), scroll: listContainer.scrollTop };
        var ext = '.md';
        api.workbench.openResource({
          kind: 'vault-file',
          path: note.path,
          mode: 'view',
          extension: ext,
          context: {
            sourcePluginId: 'verstak.notes',
            sourceView: 'notes',
            isInsideNotesFolder: true,
            notesMode: true,
            notesScopePath: notesParent()
          }
        }).catch(function (err) { console.error('[notes] openResource:', err); });
      }

      function openRequestedNote() {
        var requestedPath = cleanPath(props && props.toolRequest && props.toolRequest.openNotePath);
        if (!requestedPath) return;
        var parent = parentPath(requestedPath);
        if ((/(^|\/)\.{1,2}(\/|$)/.test(requestedPath) || (parent !== notesParent() && parent !== root && !parent.startsWith(root + '/'))) || !/\.(md|markdown)$/i.test(requestedPath)) {
          setStatus(tr('ui.openError', null, 'Could not open the note. It may have been moved or deleted.'), 'error');
          return;
        }
        api.files.metadata(requestedPath).then(function (metadata) {
          if (disposed) return;
          if (!metadata || metadata.type !== 'file') throw new Error('note is not a regular file');
          openNote({ path: requestedPath });
        }).catch(function (err) {
          if (!disposed) setStatus(userFacingError('ui.openError', 'Could not open the note. It may have been moved or deleted.', err), 'error');
        });
      }

      function conflictMessage(title, existingPath) {
        return [
          tr('ui.conflictMessage', { title: title }, 'A note with the title "' + title + '" already exists.'),
          existingPath ? tr('ui.existingFile', { path: existingPath }, ' Existing file: ' + existingPath + '.') : '',
          tr('ui.chooseDifferent', null, ' Please choose a different title.')
        ].join('');
      }

      // One modal shape for every "name it and confirm" step. It used to
      // branch on an isRename boolean in six places, which left no room for a
      // third caller without adding a second boolean.
      function confirmFolder() {
        var name = createInput.value.trim();
        if (!name || /[\\/]/.test(name) || /^\.{1,2}$/.test(name)) {
          setCreateError(tr('ui.folderInvalid', null, 'Enter a single folder name.'));
          return;
        }
        var dir = destination(), path = dir + '/' + name;
        ensureNotesFolder(notesParent()).then(function () {
          return api.files.createFolder(path);
        }).then(function () {
          if (disposed) return;
          hideCreate();
          collapsed.delete(dir);
          selectFolder(path);
          loadNotes();
        }).catch(function (err) {
          setCreateError(userFacingError('ui.folderError', 'Could not create folder.', err));
        });
      }

      var noteFormModes = {
        folder: {
          title: function () { return tr('ui.newFolder', null, 'New folder'); },
          placeholder: function () { return tr('ui.folderName', null, 'Folder name'); },
          confirmLabel: function () { return tr('ui.create', null, 'Create'); },
          initialValue: function () { return ''; },
          confirm: confirmFolder, cancel: hideCreate,
          store: function (input, error) { createInput = input; createError = error; }
        },
        create: {
          title: function () { return tr('ui.createTitle', null, 'Create note'); },
          placeholder: function () { return tr('ui.noteTitle', null, 'Note title'); },
          confirmLabel: function () { return tr('ui.create', null, 'Create'); },
          initialValue: function () { return ''; },
          confirm: function () { confirmCreate(); },
          cancel: function () { hideCreate(); },
          store: function (input, error) { createInput = input; createError = error; }
        },
        rename: {
          title: function () { return tr('ui.renameTitle', null, 'Rename note'); },
          placeholder: function () { return tr('ui.newTitle', null, 'New title'); },
          confirmLabel: function () { return tr('ui.rename', null, 'Rename'); },
          initialValue: function (note) { return note.title || fileName(note.path); },
          confirm: function () { confirmRename(); },
          cancel: function () { hideRename(); },
          store: function (input, error) { renameInput = input; renameError = error; },
          selectOnOpen: true
        },
        merge: {
          title: function () { return tr('ui.mergeTitle', null, 'Merge notes'); },
          placeholder: function () { return tr('ui.mergedNoteTitle', null, 'Title of the merged note'); },
          confirmLabel: function () { return tr('ui.merge', null, 'Merge'); },
          initialValue: function () { return ''; },
          confirm: function () { confirmMerge(); },
          cancel: function () { hideMerge(); },
          store: function (input, error) { mergeInput = input; mergeError = error; },
          hint: function (count) {
            return tr('ui.mergeHint', { count: count },
              count + ' notes will be combined into a new one. The originals are kept.');
          }
        }
      };

      function showNoteFormModal(mode, note, hintCount) {
        var config = noteFormModes[mode];
        var modalTitle = config.title();
        var overlay = el('div', {
          className: 'notes-modal-overlay',
          role: 'presentation'
        });
        overlay.setAttribute('data-notes-' + mode + '-modal', '');
        var input = el('input', {
          className: 'notes-modal-input',
          type: 'text',
          placeholder: config.placeholder(),
          autocomplete: 'off',
          'aria-invalid': 'false'
        });
        input.setAttribute('data-notes-' + mode + '-input', '');
        input.value = config.initialValue(note);
        var error = el('div', {
          className: 'notes-modal-error',
          role: 'alert'
        });
        error.setAttribute('data-notes-' + mode + '-error', '');
        var confirm = el('button', {
          className: 'notes-modal-btn confirm',
          type: 'button',
          textContent: config.confirmLabel(),
          onClick: function () { config.confirm(); }
        });
        var cancel = el('button', {
          className: 'notes-modal-btn cancel',
          type: 'button',
          textContent: tr('ui.cancel', null, 'Cancel'),
          onClick: function () { config.cancel(); }
        });
        function handleFormKeydown(event) {
          if (event.key === 'Enter') {
            if (event.preventDefault) event.preventDefault();
            config.confirm();
          }
          if (event.key === 'Escape') {
            if (event.preventDefault) event.preventDefault();
            config.cancel();
          }
        }
        input.addEventListener('keydown', handleFormKeydown);
        var modalChildren = [el('div', { className: 'notes-modal-title', textContent: modalTitle })];
        if (config.hint) {
          var hintEl = el('div', { className: 'notes-modal-hint', textContent: config.hint(hintCount) });
          hintEl.setAttribute('data-notes-' + mode + '-hint', '');
          modalChildren.push(hintEl);
        }
        modalChildren.push(input, error, el('div', { className: 'notes-modal-actions' }, [cancel, confirm]));
        var modal = el('div', {
          className: 'notes-modal notes-modal-form',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': modalTitle
        }, modalChildren);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);
        config.store(input, error);
        input.focus();
        if (config.selectOnOpen && input.select) input.select();
        return overlay;
      }

      // ─── Merge ─────────────────────────────────────────────

      function showMerge() {
        if (selectedNotes().length < 2) return;
        hideMerge();
        mergeModal = showNoteFormModal('merge', null, selectedNotes().length);
      }

      function hideMerge() {
        if (mergeModal) mergeModal.remove();
        mergeModal = null;
        mergeInput = null;
        mergeError = null;
      }

      function setMergeError(message) {
        if (!mergeError || !mergeInput) return;
        mergeError.textContent = message || '';
        mergeError.style.display = message ? 'block' : 'none';
        mergeInput.setAttribute('aria-invalid', message ? 'true' : 'false');
      }

      // The merged note keeps each source under its own heading. Losing which
      // note a paragraph came from would make the result impossible to check
      // against the originals, which is why the originals are also kept.
      function mergedContent(sources) {
        return sources.map(function (source) {
          var body = parseNoteAliases(source.content).body.replace(/\s+$/, '');
          return '## ' + source.title + '\n\n' + (body || '_' + tr('ui.mergeEmptySource', null, 'This note was empty') + '_');
        }).join('\n\n');
      }

      function confirmMerge() {
        if (!mergeInput || merging) return;
        var title = mergeInput.value.trim();
        if (!title) {
          setMergeError(tr('ui.titleRequired', null, 'Enter a note title.'));
          mergeInput.focus();
          return;
        }
        var chosen = selectedNotes();
        if (chosen.length < 2) {
          setMergeError(tr('ui.mergeNeedsTwo', null, 'Select at least two notes to merge.'));
          return;
        }

        var targetPath, targetDir = destination();
        try {
          targetPath = cleanPath(targetDir + '/' + normalizeNoteFilename(title));
        } catch (err) {
          setMergeError(tr('ui.titleInvalid', null, 'This title cannot be used as a file name.'));
          return;
        }
        if (chosen.some(function (note) { return note.path === targetPath; })) {
          setMergeError(tr('ui.mergeIntoSource', null, 'Choose a title that is not one of the notes being merged.'));
          return;
        }

        merging = true;
        updateSelectionControls();
        setStatus(tr('ui.merging', null, 'Merging notes...'), 'loading');

        // Read every source before writing anything: a merge that produced a
        // half-filled note because one read failed would be worse than a merge
        // that did not happen.
        readNoteCatalog(api, targetDir).then(function (catalog) {
          if (titleConflict(catalog, title, '')) throw new Error('conflict: note title or alias');
          return Promise.all(chosen.map(function (note) {
            return api.files.readText(note.path).then(function (content) {
              return { title: note.title || fileName(note.path), content: content };
            });
          }));
        }).then(function (sources) {
          return api.files.writeText(targetPath, mergedContent(sources), { createIfMissing: true, overwrite: false });
        }).then(function () {
          if (disposed) return;
          merging = false;
          hideMerge();
          selectedPaths = {};
          selectedPath = targetPath;
          setStatus(tr('ui.merged', { count: chosen.length }, 'Merged ' + chosen.length + ' notes'), 'success');
          loadNotes();
          openNote({ path: targetPath, title: title });
        }).catch(function (err) {
          if (disposed) return;
          merging = false;
          updateSelectionControls();
          if (isConflictError(err)) {
            setMergeError(tr('ui.titleExists', null, 'A note with this title already exists.'));
            setStatus('', '');
            return;
          }
          setMergeError(userFacingError('ui.mergeError', 'Could not merge these notes. Please try again.', err));
          setStatus('', '');
        });
      }

      // ─── Create ────────────────────────────────────────────

      function showCreate() {
        hideCreate();
        createModal = showNoteFormModal('create');
      }

      function hideCreate() {
        if (createModal) createModal.remove();
        createModal = null;
        createInput = null;
        createError = null;
      }

      function setCreateError(message) {
        if (!createError || !createInput) return;
        createError.textContent = message || '';
        createError.style.display = message ? 'block' : 'none';
        createInput.setAttribute('aria-invalid', message ? 'true' : 'false');
      }

      function confirmCreate() {
        if (!createInput) return;
        var title = createInput.value.trim();
        if (!title) {
          setCreateError(tr('ui.titleRequired', null, 'Enter a note title.'));
          createInput.focus();
          return;
        }
        setStatus(tr('ui.creating', null, 'Creating note...'), 'loading');
        var parent = notesParent();
        createNote(parent, title).then(function (data) {
          if (disposed) return;
          data = data || {};
          if (data.conflict) {
            setCreateError(conflictMessage(title, data.existingPath || data.path));
            createInput.focus();
            return;
          }
          hideCreate();
          setStatus(tr('ui.created', null, 'Note created'), 'success');
          loadNotes();
          // Open the newly created note
          if (data.path) {
            api.workbench.openResource({
              kind: 'vault-file',
              path: data.path,
              mode: 'edit',
              extension: '.md',
              context: {
                sourcePluginId: 'verstak.notes',
                sourceView: 'notes',
                isInsideNotesFolder: true,
                notesMode: true,
                notesScopePath: parent
              }
            }).catch(function () {});
          }
        }).catch(function (err) {
          setCreateError(userFacingError('ui.createError', 'Could not create the note. Please try again.', err));
        });
      }

      // ─── Rename ─────────────────────────────────────────────

      function beginRename(note) {
        hideRename();
        renameTarget = note;
        renameModal = showNoteFormModal('rename', note);
      }

      function hideRename() {
        renameTarget = null;
        if (renameModal) renameModal.remove();
        renameModal = null;
        renameInput = null;
        renameError = null;
      }

      function setRenameError(message) {
        if (!renameError || !renameInput) return;
        renameError.textContent = message || '';
        renameError.style.display = message ? 'block' : 'none';
        renameInput.setAttribute('aria-invalid', message ? 'true' : 'false');
      }

      function confirmRename() {
        if (!renameTarget || !renameInput) return;
        var newTitle = renameInput.value.trim();
        if (!newTitle) {
          setRenameError(tr('ui.titleRequired', null, 'Enter a note title.'));
          renameInput.focus();
          return;
        }
        setStatus(tr('ui.renaming', null, 'Renaming...'), 'loading');
        renameNote(renameTarget.path, newTitle).then(function (data) {
          if (disposed) return;
          data = data || {};
          if (data.conflict) {
            setRenameError(conflictMessage(newTitle, data.existingPath || data.path));
            renameInput.focus();
            return;
          }
          hideRename();
          setStatus(tr('ui.renamed', null, 'Note renamed'), 'success');
          loadNotes();
        }).catch(function (err) {
          setRenameError(userFacingError('ui.renameError', 'Could not rename the note. Please try again.', err));
        });
      }

      // ─── Trash ──────────────────────────────────────────────

      function confirmTrashNote(note) {
        if (!note) return;
        showTrashModal(note).then(function (confirmed) {
          if (!confirmed || disposed) return;
          setStatus(tr('ui.trashing', null, 'Moving note to trash...'), 'loading');
          api.files.trash(note.path).then(function () {
            if (disposed) return;
            if (selectedPath === note.path) selectedPath = '';
            delete selectedPaths[note.path];
            setStatus(tr('ui.trashed', null, 'Note moved to trash'), 'success');
            loadNotes();
          }).catch(function (err) {
            setStatus(userFacingError('ui.trashError', 'Could not move the note to trash. Please try again.', err), 'error');
          });
        });
      }

      function showTrashModal(note) {
        return new Promise(function (resolve) {
          var overlay = el('div', { className: 'notes-modal-overlay' });
          function close(value) {
            overlay.remove();
            resolve(value);
          }
          var modal = el('div', { className: 'notes-modal' }, [
            el('div', { className: 'notes-modal-title' }, [tr('ui.trashTitle', null, 'Move Note to Trash')]),
            el('div', { className: 'notes-modal-msg' }, [
              tr('ui.trashConfirm', { title: note.title || fileName(note.path) }, 'Move "' + (note.title || fileName(note.path)) + '" to trash?')
            ]),
            el('div', { className: 'notes-modal-actions' }, [
              el('button', { className: 'notes-modal-btn cancel', textContent: tr('ui.cancel', null, 'Cancel'), onClick: function () { close(false); } }),
              el('button', { className: 'notes-modal-btn danger', 'data-notes-confirm-trash': '', textContent: tr('ui.trash', null, 'Move to Trash'), onClick: function () { close(true); } })
            ])
          ]);
          overlay.appendChild(modal);
          document.body.appendChild(overlay);
        });
      }

      // ─── Event Wiring ───────────────────────────────────────

      createBtn.addEventListener('click', showCreate);
      filterInput.addEventListener('input', function () {
        filterText = filterInput.value;
        renderList();
      });
      sortSelect.addEventListener('change', function () {
        sortMode = sortSelect.value || 'title-asc';
        renderList();
      });

      // ─── Init ───────────────────────────────────────────────

      filterInput.value = filterText;
      sortSelect.value = sortMode;
      loadContributionActions();
      loadNotes();
      openRequestedNote();

      var localeUnsubscribe = null;
      if (api.i18n && typeof api.i18n.onDidChangeLocale === 'function') {
        localeUnsubscribe = api.i18n.onDidChangeLocale(function () {
          createBtn.innerHTML = iconSvg('add') + ' ' + tr('ui.newNote', null, 'New Note');
          filterInput.setAttribute('placeholder', tr('ui.filter', null, 'Filter notes'));
          labelFolder();
          renderFolders();
          titleBar.textContent = tr('ui.title', { workspace: workspaceName }, 'Notes in ' + workspaceName);
          renderList();
        });
      }

      var fileChangedUnsubscribe = null;
      if (api.events && typeof api.events.subscribe === 'function') {
        api.events.subscribe('file.changed', function (event) {
          if (disposed || !isNotesEvent(event)) return;
          loadNotes();
        }).then(function (unsubscribe) {
          fileChangedUnsubscribe = unsubscribe;
        }).catch(function (err) {
          console.error('[notes] file.changed subscription:', err);
        });
      }

      containerEl.__notesCleanup = function () {
        disposed = true;
        hideCreate();
        hideRename();
        if (typeof localeUnsubscribe === 'function') localeUnsubscribe();
        if (typeof fileChangedUnsubscribe === 'function') fileChangedUnsubscribe();
      };
    },

    unmount: function (containerEl) {
      if (containerEl.__notesCleanup) {
        containerEl.__notesCleanup();
        containerEl.__notesCleanup = null;
      }
      containerEl.innerHTML = '';
    }
  };


  function overviewText(api, key, params, fallback) {
    if (api && api.i18n && typeof api.i18n.t === 'function') return api.i18n.t(key, params, fallback);
    return fallback || key;
  }

  function capabilityNoteFromEntry(parent, entry) {
    return {
      title: titleFromFilename(entry && entry.name),
      filename: String((entry && entry.name) || ''),
      path: String((entry && entry.relativePath) || ''),
      parentPath: cleanPath(parent),
      modifiedAt: (entry && entry.modifiedAt) || ''
    };
  }

  function resolveDealWorkspace(api, args) {
    var scope = args && args.scope;
    var workspaceId = String(scope && scope.workspaceId || '').trim();
    if (!scope || scope.kind !== 'deal' || !workspaceId) return Promise.reject(new Error('DealScope.workspaceId is required'));
    return api.workspaces.list().then(function (workspaces) {
      var workspace = (workspaces || []).find(function (item) { return item && item.id === workspaceId; });
      if (!workspace || !workspace.rootPath) throw new Error('Deal scope is not available to Notes');
      return cleanPath(workspace.rootPath);
    });
  }

  function listNotesCapability(api, args) {
    args = args || {};
    if (args.scope) {
      return resolveDealWorkspace(api, args).then(function (workspaceRootPath) {
        return listNotesCapability(api, { workspaceRootPath: workspaceRootPath });
      });
    }
    var workspace = cleanPath(args.workspaceRootPath);
    return noteEntries(api, notesFolderPath(workspace)).catch(function (err) {
      if (isNotFoundError(err)) return [];
      throw err;
    }).then(function (entries) {
      return entries.filter(function (entry) {
        return entry && entry.type === 'file' && /\.(md|markdown)$/i.test(entry.name || '');
      }).map(function (entry) {
        return capabilityNoteFromEntry(workspace, entry);
      }).sort(function (a, b) {
        return String(a.title || '').localeCompare(String(b.title || ''), undefined, { sensitivity: 'base' });
      });
    });
  }

  function createNoteCapability(api, args) {
    args = args || {};
    if (args.scope) {
      return resolveDealWorkspace(api, args).then(function (workspaceRootPath) {
        return createNoteCapability(api, Object.assign({}, args, { scope: undefined, workspaceRootPath: workspaceRootPath }));
      });
    }
    var workspace = cleanPath(args.workspaceRootPath);
    var title = String(args.title || '').trim();
    if (!title) return Promise.reject(new Error('note title must not be empty'));
    var root = notesFolderPath(workspace);
    var folder = cleanPath(args.noteFolder || root);
    if ((folder !== root && !folder.startsWith(root + '/')) || folder.includes('\\') || /(^|\/)\.{1,2}(\/|$)/.test(folder)) {
      return Promise.reject(new Error('Invalid notes folder'));
    }
    var path = folder + '/' + normalizeNoteFilename(title);
    return api.files.createFolder(folder).catch(function (err) {
      if (!isConflictError(err)) throw err;
    }).then(function () {
      return readNoteCatalog(api, folder);
    }).then(function (catalog) {
      var conflict = titleConflict(catalog, title, '');
      if (conflict) return { title: title, path: path, existingPath: conflict.path, parentPath: workspace, conflict: true };
      return api.files.writeText(path, '# ' + title + '\n', { createIfMissing: true, overwrite: false });
    }).then(function (result) {
      if (result && result.conflict) return result;
      return { title: title, filename: path.slice(path.lastIndexOf('/') + 1), path: path, parentPath: workspace };
    }).catch(function (err) {
      if (isConflictError(err)) return { title: title, path: path, parentPath: workspace, conflict: true };
      throw err;
    });
  }

  function openNoteCapability(api, args) {
    if (args && args.scope) {
      return resolveDealWorkspace(api, args).then(function (workspaceRootPath) {
        return openNoteCapability(api, Object.assign({}, args, { scope: undefined, workspaceRootPath: workspaceRootPath }));
      });
    }
    var path = cleanPath(args && args.path);
    if (!path) return Promise.reject(new Error('note path must not be empty'));
    var workspace = cleanPath((args && args.workspaceRootPath) || (path.includes('/Notes/') ? path.slice(0, path.indexOf('/Notes/')) : parentPath(parentPath(path))));
    return api.workbench.openResource({
      kind: 'vault-file',
      path: path,
      mode: (args && args.mode) === 'edit' ? 'edit' : 'view',
      extension: /\.markdown$/i.test(path) ? '.markdown' : '.md',
      context: {
        sourcePluginId: PLUGIN_ID,
        sourceView: 'notes',
        isInsideNotesFolder: true,
        notesMode: true,
        notesScopePath: workspace
      }
    });
  }

  function provideOverview(api, args) {
    var workspace = cleanPath(args && args.workspaceRootPath);
    if (!workspace || !api || !api.files || typeof api.files.list !== 'function') return Promise.resolve({});
    var notesPath = notesFolderPath(workspace);
    return Promise.all([
      noteEntries(api, notesPath).catch(function () { return []; }),
      api.files.list(workspace).catch(function () { return []; })
    ]).then(function (results) {
      var noteFiles = (results[0] || []).filter(function (entry) {
        return entry && entry.type === 'file' && /\.(md|markdown)$/i.test(entry.name || entry.relativePath || '');
      }).map(function (entry) {
        return Object.assign({}, entry, { relativePath: cleanPath(entry.relativePath || notesPath + '/' + entry.name) });
      });
      var rootFiles = (results[1] || []).filter(function (entry) {
        return entry && entry.type === 'file';
      }).map(function (entry) {
        return Object.assign({}, entry, { relativePath: cleanPath(entry.relativePath || workspace + '/' + entry.name) });
      });
      var overview = noteFiles.concat(rootFiles).find(function (entry) {
        var value = String(entry && (entry.relativePath || entry.name) || '').replace(/\\/g, '/');
        return entry && entry.type === 'file' && /(^|\/)overview\.md$/i.test(value);
      });
      var count = noteFiles.length;
      var countKey = count === 1 ? 'overview.countOne' : 'overview.countMany';
      var recentNotes = noteFiles.filter(function (entry) {
        return Number.isFinite(Date.parse(entry.modifiedAt));
      }).sort(function (a, b) {
        return Date.parse(b.modifiedAt) - Date.parse(a.modifiedAt) || a.relativePath.localeCompare(b.relativePath);
      }).slice(0, 3);
      var result = {
        resume: recentNotes.map(function (entry) {
          return {
            id: 'note:' + entry.relativePath,
            title: titleFromFilename(entry.name || fileName(entry.relativePath)),
            meta: overviewText(api, 'overview.modified', null, 'Modified') + ' · ' + entry.relativePath,
            occurredAt: entry.modifiedAt,
            action: { workspaceItemId: 'verstak.notes.workspace', toolRequest: { openNotePath: entry.relativePath } }
          };
        }),
        summary: [{
          id: 'notes',
          label: overviewText(api, 'overview.summary', null, 'Notes'),
          count: count,
          detail: overviewText(api, countKey, { count: count }, count + (count === 1 ? ' note' : ' notes')),
          order: 10,
          action: { workspaceItemId: 'verstak.notes.workspace' }
        }]
      };
      if (overview) {
        var relative = String(overview.relativePath || overview.name || '');
        result.resources = [{
          id: 'overview-note',
          title: String(overview.name || fileName(relative) || 'Overview.md'),
          meta: relative || overviewText(api, 'overview.overviewNote', null, 'Overview note'),
          action: { workspaceItemId: 'verstak.notes.workspace', toolRequest: { openNotePath: relative } }
        }];
      }
      return result;
    });
  }

  window.VerstakPluginRegister(PLUGIN_ID, {
    components: { NotesView: NotesView },
    activate: function (api) {
      if (!api || !api.commands || typeof api.commands.register !== 'function') return Promise.resolve();
      return Promise.all([
        api.commands.register(OVERVIEW_COMMAND_ID, function (args) { return provideOverview(api, args); }),
        api.commands.register(LIST_COMMAND_ID, function (args) { return listNotesCapability(api, args); }),
        api.commands.register(CREATE_COMMAND_ID, function (args) { return createNoteCapability(api, args); }),
        api.commands.register(OPEN_COMMAND_ID, function (args) { return openNoteCapability(api, args); })
      ]);
    }
  });
})();
