// Independent, invented datasets. These values are never used in matching or detection logic.
const samples = {
  Windows: {
    pslist: `PID	PPID	ImageFileName	Offset(V)	Threads	Handles	SessionId	Wow64	CreateTime	ExitTime
4	0	System	0xffff940800101000	62	80	0	False	2025-06-10 09:00:00 UTC	N/A
712	4	agent.exe	0xffff940800102000	5	12	0	False	2025-06-10 09:00:05 UTC	N/A
992	712	worker.exe	0xffff940800103000	3	30	0	False	2025-06-10 09:01:05 UTC	N/A`,
    psscan: `PID	PPID	ImageFileName	Offset(P)	CreateTime	ExitTime
4	0	System	0x80101000	2025-06-10 09:00:00 UTC	N/A
712	4	agent.exe	0x80102000	2025-06-10 09:00:05 UTC	N/A
992	712	worker.exe	0x80103000	2025-06-10 09:01:05 UTC	N/A
1512	992	cache.exe	0x80104000	2025-06-10 09:02:05 UTC	N/A`,
    pstree: `PID	PPID	ImageFileName	Offset(V)
4	0	System	0xffff940800101000
* 712	4	agent.exe	0xffff940800102000
** 992	712	worker.exe	0xffff940800103000`,
    netscan: `Offset	Proto	LocalAddr	LocalPort	ForeignAddr	ForeignPort	State	PID	Owner	Created
0x1234	TCPv4	192.0.2.9	54321	198.51.100.22	4444	ESTABLISHED	992	worker.exe	2025-06-10 09:01:12 UTC`,
    cmdline: `PID	Process	Args
992	worker.exe	worker.exe --job archive`,
    vadinfo: `PID	Process	Offset	Start VPN	End VPN	Tag	Protection	CommitCharge	PrivateMemory	Parent	File	File output
992	worker.exe	0x4100	0x20000	0x20fff	VadS	PAGE_EXECUTE_READWRITE	1	1	0	N/A	Disabled`,
    handles: `PID	Process	Offset	HandleValue	Type	GrantedAccess	Name
992	worker.exe	0x3400	0x240	File	0x102	C:\\Temp\\cache.exe`,
    modules: `Offset	Base	Size	Name	Path	File output
0xfa00	0xf100	256	base.sys	C:\\Windows\\base.sys	Disabled`,
    modscan: `Offset	Base	Size	Name	Path	File output
0xfa20	0xf400	128	netlab.sys	C:\\Temp\\netlab.sys	Disabled`,
  },
  Linux: {
    pslist: `OFFSET (V)	PID	TID	PPID	COMM	UID	GID	EUID	EGID	CREATION TIME	File output
0xffff888803220000	1	1	0	init	0	0	0	0	2023-09-12 14:00:00 UTC	Disabled
0xffff888803225000	205	205	1	bash	1001	1001	1001	1001	2023-09-12 14:02:00 UTC	Disabled
0xffff888803229000	318	318	205	indexer	1001	1001	1001	1001	2023-09-12 14:03:00 UTC	Disabled`,
    psscan: `OFFSET (P)	PID	TID	PPID	COMM	EXIT_STATE
0x3220000	1	1	0	init	TASK_RUNNING
0x3225000	205	205	1	bash	TASK_RUNNING
0x3229000	318	318	205	indexer	TASK_RUNNING
0x3229300	318	319	205	io-worker	TASK_RUNNING
0x3229300	318	319	205	io-worker	TASK_RUNNING`,
    pstree: `OFFSET (V)	PID	TID	PPID	COMM
0xffff888803220000	1	1	0	init
* 0xffff888803225000	205	205	1	bash
** 0xffff888803229000	318	318	205	indexer`,
    bash: `PID	Process	CommandTime	Command
205	bash	2023-09-12 14:02:33 UTC	indexer --version`,
    sockstat: `NetNS	Process Name	PID	TID	FD	Sock Offset	Family	Type	Proto	Source Addr	Source Port	Destination Addr	Destination Port	State	Filter
11	indexer	318	318	5	0x88	AF_INET6	STREAM	TCP	2001:db8::4	5000	2001:db8::7	443	ESTABLISHED	-`,
    'proc.Maps': `PID	Process	Start	End	Flags	PgOff	Major	Minor	Inode	File Path	File output
318	indexer	0x7f502000	0x7f503000	r-x	0	8	1	15	/usr/bin/indexer	Disabled`,
    lsof: `PID	TID	Process	FD	Path	Device	Inode	Type	Mode	Changed	Modified	Accessed	Size
318	318	indexer	3	/home/lab/docs.txt	8:1	44	REG	0644	2023-09-12 14:01:00 UTC	2023-09-12 14:01:00 UTC	2023-09-12 14:03:01 UTC	280`,
    'linux.ip.Addr': `NetNS	Index	Interface	MAC	Promiscuous	IP	Prefix	Scope Type	State
11	2	lab0	02:00:00:00:00:05	False	2001:db8::4	64	global	UP`,
    'linux.ip.Link': `NS	Interface	MAC	State	MTU	Qdisc	Qlen	Flags
11	lab0	02:00:00:00:00:05	UP	1500	fq	500	UP,MULTICAST`,
    boottime: `TIME NS	Boot Time
0	2023-09-12 13:59:58 UTC`,
  },
}
