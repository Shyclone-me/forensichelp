'use strict'
function settings() {
  view.innerHTML =
    box(
      'Local storage',
      '<p>IndexedDB holds original bytes, derived data and notes on this browser origin. Local backups are unencrypted. Export before changing browsers, hosts or ports. Delete a case under Manage case.</p><div class="row">' +
        btn('Manage case', 'manageLocal') +
        btn('Storage estimate', 'estimate') +
        btn('Erase all cases', 'erase') +
        '</div>',
    ) +
    box(
      'Keyboard shortcuts',
      dl({
        '/': 'Focus search',
        Esc: 'Close dialog',
        'Alt + 1': 'Dashboard',
        'Alt + 2': 'Process tree',
        'Alt + 3': 'Cross-view',
        'Alt + I': 'Import evidence',
      }),
    ) +
    box(
      'Offline field guide',
      '<p>PID identifies a process. PPID refers to its recorded parent. Linux TID identifies a task. A leader has PID equal to TID. Windows ImageFileName and Linux COMM may be truncated. UID and GID identify a Linux user and group. Offset(V) is virtual and Offset(P) is physical. Compare only within one address space.</p><p>Start with PsList and PsTree. Compare with PsScan, then review network ownership, commands and memory. Legitimate services and generated code can trigger rules. Check original timestamps and plugin availability in your installed release.</p>' +
        Object.entries(areas)
          .map(
            ([a, title]) =>
              '<details><summary>' +
              title +
              '</summary>' +
              catalog
                .filter((c) => c.area === a)
                .map(
                  (c) =>
                    '<p><b>' +
                    esc(c.plugin) +
                    '</b> · ' +
                    esc(c.platform) +
                    ' · ' +
                    esc(guide[c.plugin] || guide[a]) +
                    '</p>',
                )
                .join('') +
              '</details>',
          )
          .join('') +
        '<p>W means Windows, L means Linux and * means both. A number limits the listed major version. Output support varies by renderer. See COMPATIBILITY.md.</p><pre>vol -f IMAGE windows.pslist\nvol -f IMAGE windows.netscan\nvol -f IMAGE linux.pstree\nvol -f IMAGE linux.sockstat\nvol -f IMAGE linux.ip.Addr\nvol -f IMAGE linux.ip.Link\nvol.py -f IMAGE --profile=PROFILE pstree\nvol.py -f IMAGE --profile=PROFILE linux_psaux</pre>',
    )
  $('manageLocal').onclick = manage
  $('estimate').onclick = async () => {
    const s = await navigator.storage.estimate()
    notice(
      'Origin storage ' +
        Math.ceil(s.usage / 1048576) +
        ' MiB of approximately ' +
        Math.floor(s.quota / 1048576) +
        ' MiB',
    )
  }
  $('erase').onclick = async () => {
    if (confirm('Permanently erase all local SHY Workbench cases and originals?')) {
      await removeStores(null)
      localStorage.removeItem('shy-current')
      location.reload()
    }
  }
}
