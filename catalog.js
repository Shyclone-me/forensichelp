'use strict'
// The first tokens are the analysis area and platform. Shared schemas need user confirmation.
const catalog = `process * pstree pslist psscan
process W psxview
process L pidhashtable
network W netscan
network W3 netstat
network W2 connections connscan sockets sockscan
network L2 linux_netstat
network L3 linux.ip.Addr linux.ip.Link sockstat linux.sockscan
commands W cmdline cmdscan consoles envars privileges
commands L psaux bash
commands L2 psenv
commands L3 linux.envars
memory W vadinfo dlllist
memory * malfind
memory L elfs
memory L2 proc_maps
memory L3 proc.Maps
kernel W modules modscan driverscan ssdt
kernel L lsmod hidden_modules check_modules check_syscall check_idt
kernel L3 modxview
files W filescan handles
files L lsof
files L3 pagecache.Files
system L3 boottime
system W3 info`
  .split('\n')
  .flatMap((line) => {
    const [area, platform, ...plugins] = line.split(' ')
    return plugins.map((plugin) => ({ area, platform, plugin }))
  })
const byPlugin = new Map(catalog.map((c) => [c.plugin, c]))
const norm = (x) =>
  String(x)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
const areas = {
  process: 'Process enumeration',
  network: 'Network',
  commands: 'Command history',
  memory: 'Memory',
  kernel: 'Kernel',
  files: 'File artifacts',
  system: 'System',
}
const keys =
  'interface ifname mac promiscuous ip prefix scopetype ns mtu qdisc qlen pid tid ppid name comm imagefilename offset offsetv offsetp threads handles sessionid wow64 createtime exittime timecreated timeexited starttime start end exit time uid gid euid egid dtb pdb treeDepth level process processname variable key value path imagefilepath file fileoutput cmd command commandline args arguments commandtime commandarray commandnumber consoleinfo property data block environment proto protocol localaddr localaddress localip localport remoteaddress remoteip remoteport foreignaddr foreignport sourceaddr sourceport destinationaddr destinationport port address owner state created family type fd codesize loadarguments creationtime foreignaddress sockoffset filter netns base size protection flags tag startvpn endvpn privateMemory commitCharge parent pgoff major minor inode filepath elfpath needed loadtime loadcount vadtype vadnodeaddress vadtag hexdump disasm notes module modulename moduleaddress symbol index handleraddress handlersymbol tablename tableaddress systemcall coreaddress initaddress inprocfs insysfs inscan taints servicekey drivername handle handlevalue grantedaccess details access ptr hnd pointers device mode changed modified accessed filetype superblockaddr mountpoint inodenum inodeaddr inodepages cachedpages filemode accesstime modificationtime changetime inodesize boottime timens privilege attributes description exitstate thds hnds audit fileoffset user username group sha256 md5 sha1 pslist psscan thrdscan csrss'
    .toLowerCase()
    .split(' ')
function guess(h) {
  const k = new Set(h.map(norm)),
    has = (...a) => a.some((x) => k.has(x))
  if (
    has('interface', 'ifname', 'interfacename', 'device') &&
    has('ip', 'ipaddress', 'prefix', 'prefixlen', 'prefixlength')
  )
    return 'linux.ip.Addr'
  if (has('interface', 'ifname', 'interfacename', 'device') && has('mtu', 'qdisc', 'qlen'))
    return 'linux.ip.Link'
  if (has('boottime')) return 'boottime'
  if (has('superblockaddr', 'inodepages')) return 'pagecache.Files'
  if (has('sockoffset', 'sourceaddr')) return has('pid') ? 'sockstat' : 'linux.sockscan'
  if (has('localaddr', 'localaddress', 'localip'))
    return has('remoteip')
      ? 'linux_netstat'
      : has('foreignaddr', 'proto')
        ? 'netscan'
        : has('offsetp')
          ? 'connscan'
          : 'connections'
  if (has('port') && has('protocol')) return has('offsetp') ? 'sockscan' : 'sockets'
  if (has('commandtime')) return 'bash'
  if (has('consoleinfo', 'commandarray')) return 'cmdscan'
  if (has('privilege')) return 'privileges'
  if (has('environment')) return 'psenv'
  if (has('variable')) return has('pid') ? 'envars' : 'info'
  if (has('key') && has('comm')) return 'linux.envars'
  if (has('args', 'arguments', 'commandline')) return has('uid', 'comm') ? 'psaux' : 'cmdline'
  if (has('handlevalue', 'handle')) return 'handles'
  if (has('fd')) return 'lsof'
  if (has('pslist')) return 'psxview'
  if (has('hexdump', 'disasm', 'vadtag') || (has('protection') && has('address'))) return 'malfind'
  if (has('startvpn', 'vadnodeaddress', 'protection')) return 'vadinfo'
  if (has('pgoff')) return has('process') ? 'proc.Maps' : 'proc_maps'
  if (has('start') && has('end') && has('pid')) return 'elfs'
  if (has('loadtime', 'loadcount') || (has('pid') && has('base'))) return 'dlllist'
  if (has('drivername', 'servicekey')) return 'driverscan'
  if (has('inscan')) return 'modxview'
  if (has('handleraddress')) return 'check_syscall'
  if (has('symbol') && has('index')) return has('module') ? 'ssdt' : 'check_idt'
  if (has('codesize', 'loadarguments')) return 'lsmod'
  if (has('moduleaddress')) return 'check_modules'
  if (has('base')) return 'modules'
  if (has('size') && has('name', 'module')) return 'lsmod'
  if (has('pid'))
    return has('level', 'audit') ||
      (has('treedepth') && !has('exitstate', 'fileoutput', 'uid', 'imagefilename')) ||
      (has('uid', 'thds') && !has('dtb', 'offsetv', 'offsetp')) ||
      (has('comm') && !has('createtime', 'creationtime', 'exitstate', 'uid'))
      ? 'pstree'
      : has('pdb', 'exitstate')
        ? 'psscan'
        : 'pslist'
  if (has('name') && has('offset', 'offsetp', 'pointers')) return 'filescan'
  return 'unknown'
}
