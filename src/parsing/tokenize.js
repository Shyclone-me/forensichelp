'use strict'
function csvRow(s, sep) {
  const out = []
  let quote = false,
    v = ''
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '"' && sep === ',') {
      if (quote && s[i + 1] === '"') {
        v += '"'
        i++
      } else quote = !quote
    } else if (!quote && s[i] === sep) {
      out.push(v.trim())
      v = ''
    } else v += s[i]
  }
  return quote ? null : [...out, v.trim()]
}
function parts(s) {
  return (
    s.match(/\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d(?:\.\d+)?(?: ?(?:UTC|GMT))?(?:Z|[+-]\d\d:?\d\d)?|\S+/gi) ||
    []
  )
}
const multi =
  /\b(?:offset \([pv]\)|scope type|prefix length|interface name|ip address|mac address|file output|file path|file type|elf path|local address|foreign address|remote address|local ip|remote ip|local port|remote port|source addr|source port|destination addr|destination port|sock offset|process name|start vpn|end vpn|command time|create time|exit time|boot time|time ns|handler address|handler symbol|table name|table address|system call|module address|core address|init address|module name|code size|load arguments|service key|driver name|in procfs|in sysfs|in scan)\b/gi
function pluginCommand(line) {
  // A recorded command inside a process row must never select the parser.
  return /^(?:\S*[$#>]\s*)?(?:sudo\s+)?(?:\S*python(?:\d+(?:\.\d+)*)?\s+)?(?:\S*[\\/])?(?:vol(?:atility)?(?:\.py|\.exe)?|vol[23])\s+(?!--?version\b)(?!(?:3|Foundation|Framework)\b)/i.test(
    line.trim(),
  )
}
