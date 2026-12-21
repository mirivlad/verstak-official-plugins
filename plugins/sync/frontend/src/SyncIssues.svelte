<script>
  import { formatSyncError } from './syncState.js'

  export let api
  export let issues = []
  export let refresh
  export let tr

  let dialog
  let busy = false
  let confirmId = ''
  let message = ''
  let available = new Set()

  export async function show() {
    confirmId = message = ''
    available = new Set()
    dialog.showModal()
    await checkFiles()
  }

  async function checkFiles() {
    const found = new Set()
    for (const path of new Set(issues.map(item => item.path).filter(Boolean))) {
      if (!dialog?.open) return
      try {
        const meta = await api.files.metadata(path)
        if (meta?.type === 'file') {
          found.add(path)
          available = found
        }
      } catch {
        // A missing file or parent is a normal reason for deferral.
      }
    }
    available = found
  }

  async function open(path) {
    message = ''
    try {
      await api.workbench.editResource({
        kind: 'vault-file', path, extension: path.match(/\.[^./]+$/)?.[0] || '',
        context: { sourcePluginId: 'verstak.sync', sourceView: 'issues' }
      })
      dialog?.close()
    } catch {
      message = tr('ui.issues.unavailable', null, 'Could not open this file in the editor.')
    }
  }

  async function retry(id) {
    busy = true
    confirmId = message = ''
    try {
      if (id) await api.sync.keepLocal(id)
      await api.sync.now()
    } catch (e) {
      message = formatSyncError(e, tr) || tr('ui.syncFailed', null, 'Could not synchronize.')
    } finally {
      await refresh()
      busy = false
      if (dialog?.open) await checkFiles()
    }
  }
</script>

<dialog bind:this={dialog} aria-label={tr('ui.issues.title', null, 'Sync issues')} data-sync-issues>
  <header>
    <h2>{tr('ui.issues.title', null, 'Sync issues')}</h2>
    <button type="button" on:click={() => dialog.close()} aria-label={tr('ui.issues.close', null, 'Close')}>×</button>
  </header>
  {#if message}<p role="alert">{message}</p>{/if}
  {#if issues.length}
    <p>{tr('ui.issues.help', null, 'Other files continue syncing. Open and save a local file before choosing which version to send.')}</p>
    <ul>
      {#each issues as item (item.id)}
        <li>
          <strong>{item.path || tr('ui.issues.unknown', null, 'Invalid path')}</strong>
          <p>{item.outgoing ? tr('ui.issues.upload', null, 'Upload') : '№' + item.sequence} · {formatSyncError(item.reason, tr) || tr('ui.cause.apply', null, 'Could not apply the remote change.')}</p>
          {#if confirmId === item.id}
            <p>{tr('ui.issues.confirm', null, 'Replace the remote version with the current local file?')}</p>
            <div class="actions">
              <button type="button" on:click={() => confirmId = ''}>{tr('ui.issues.cancel', null, 'Cancel')}</button>
              <button type="button" disabled={busy} on:click={() => retry(item.id)}>{tr('ui.issues.send', null, 'Send local file')}</button>
            </div>
          {:else if available.has(item.path)}
            <div class="actions">
              <button type="button" disabled={busy} on:click={() => open(item.path)}>{tr('ui.issues.open', null, 'Open in editor')}</button>
              {#if item.canKeep && api.sync.keepLocal}
                <button type="button" disabled={busy} on:click={() => confirmId = item.id}>{tr('ui.issues.keep', null, 'Keep local version')}</button>
              {/if}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
    <footer><button type="button" disabled={busy} on:click={() => retry('')}>{tr('ui.issues.retry', null, 'Retry sync')}</button></footer>
  {:else}
    <p>{tr('ui.issues.empty', null, 'No unresolved issues.')}</p>
  {/if}
</dialog>

<style>
  dialog { width:min(620px,90vw); max-height:80vh; box-sizing:border-box; padding:20px; border:1px solid var(--vt-color-border); background:var(--vt-color-surface); color:var(--vt-color-text-primary); border-radius:12px; margin:auto; font-size:14px; text-align:left; white-space:normal; }
  dialog::backdrop { background:rgba(0,0,0,.4); }
  dialog[open] { display:flex; flex-direction:column; gap:12px; }
  h2,p,ul { margin:0; }
  h2 { font-size:18px; }
  p { line-height:1.5; color:var(--vt-color-text-muted); }
  ul { overflow:auto; list-style:none; padding:0; }
  li { border-top:1px solid var(--vt-color-border); padding:14px 0; overflow-wrap:anywhere; }
  li p { margin-top:5px; }
  header,footer,.actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
  header { justify-content:space-between; }
  footer { justify-content:flex-end; }
  .actions { margin-top:10px; }
  button { border-radius:6px; padding:6px 12px; color:inherit; border:1px solid var(--vt-color-border-strong); background:var(--vt-color-control); cursor:pointer; font:inherit; }
  button:hover { border-color:var(--vt-color-accent); }
  header button { font-size:20px; padding:2px 9px; }
</style>
