# Compatibility and research notes

The upstream file indexes reviewed were [Volatility 2](https://github.com/volatilityfoundation/volatility/tree/328a178edeecaf8d2abf96618ecfcb14a7b0c860/volatility/plugins) and [Volatility 3](https://github.com/volatilityfoundation/volatility3/tree/d65e75a24caed84751a27a2e18c6917b2ea7e09d/volatility3/framework/plugins). These are source snapshots. Installed plugin names, namespaces and columns vary by release. Check the local installation's help. See [process renderer research](lib/formats.md) for upstream links, sample schemas and expected paths. The two-view test expectations in that file describe the low-level comparator. The workbench applies the additional [identity rules](ARCHITECTURE.md).

**Tested** means assertions against synthetic renderer fixtures. **Partial** means a normalized table or limited text adapter with at least one schema probe per selectable label. A probe does not certify all renderer variants, all versions or actual captures. Entries grouped by OS describe available source families, not exhaustively tested version combinations. A dash indicates no adapter for that combination.

| Domain | Volatility 2 Windows | Volatility 2 Linux | Volatility 3 Windows | Volatility 3 Linux | Coverage |
|---|---|---|---|---|---|
| Tree | pstree | linux_pstree | windows.pstree | linux.pstree | Tested text or TSV for each. Additional tested V2 Linux JSON, V3 Linux JSON and V3 Windows CSV |
| Enumeration | pslist, psscan | linux_pslist, linux_psscan | windows.pslist, windows.psscan | linux.pslist, linux.psscan | Tested paired text or TSV for each, supplementary CSV and JSON tests |
| Extra views | psxview | linux_pidhashtable | malware.psxview | pidhashtable | Partial. PsXView is a composite observation |
| Interfaces | — | — | — | linux.ip.Addr, linux.ip.Link | Tested synthetic text, CSV, TSV, JSON and published tutorial text |
| Network | netscan, sockets, sockscan, connections, connscan | linux_netstat | netscan, netstat | sockstat, sockscan | Partial. IP sockets prioritized |
| Commands and users | cmdline, cmdscan, consoles, envars, privs | linux_psaux, linux_bash, linux_psenv | cmdline, cmdscan, consoles, envars, privileges | psaux, bash, envars | Partial. Use privileges for token tables |
| Memory | vadinfo, malfind, dlllist | linux_proc_maps, linux_malfind, linux_elfs | vadinfo, malware.malfind, dlllist | proc.Maps, malware.malfind, elfs | Partial. Prefer structured tables for multiline plugins |
| Kernel | modules, modscan, driverscan, ssdt | linux_lsmod, linux_hidden_modules, linux_check_modules, linux_check_syscall, linux_check_idt | modules, modscan, driverscan, ssdt | lsmod, malware.hidden_modules, malware.check_modules, malware.check_syscall, malware.check_idt, malware.modxview | Partial. Name and visibility comparison, handler review |
| Files | filescan, handles | linux_lsof | filescan, handles | pagecache.Files, lsof | Partial. Inventory only |
| System | — | — | info | boottime | Partial |

For most labels remove the OS prefix in the selector. Use linux_netstat for Linux 2, linux.sockscan and linux.envars for Linux 3. The old Windows sockscan has a different schema. Forensic tool availability depends on the image, symbol support and exact release.

## Renderer decisions

- Explicit plugin selection wins, then a recognized invocation. Table signatures override conflicting filename guesses. Compatible filename hints help distinguish shared schemas. On Windows, the [PsList](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/windows/pslist.py) and [PsScan](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/windows/psscan.py) headers can coincide. The V2 Linux list and scan schemas can also coincide. Unconfirmed enumeration requires manual assignment. Header-only inferences such as netscan versus netstat and modules versus modscan should always be reviewed.
- [Windows Netscan](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/windows/netscan.py) and [Linux Sockstat](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/linux/sockstat.py) use different endpoint and ownership labels. [Linux Sockscan](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/linux/sockscan.py) can omit process identity. Unknown owners stay unresolved.
- The Linux [Maps](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/linux/proc.py), [pagecache](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/linux/pagecache.py) and [module display](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/symbols/linux/utilities/modules.py) definitions informed address, size, path and timestamp aliases. Linux map end is treated as exclusive. Windows VAD end is inclusive.
- TXT and LOG are decoded as UTF-8, with UTF-16 supported by BOM. Tabs are preferred for fields containing spaces. Simple CSV, pipe tables, JSON arrays of objects and V2 columns/rows are supported where columns match. ANSI color sequences are removed from the parsing copy. Repeated headers and common progress lines are handled. JSON row display is reserialized and can differ from original bytes.
- **Partial or unsupported** includes arbitrary terminal transcripts, unrelated tables concatenated into a single file, JSON Lines, complex multiline console output, disassembly, non-IP socket text, ambiguous whitespace columns, malformed quoting, mixed encodings, compressed plugin inputs, binary memory dumps, automatic symbol resolution and third-party plugins. Generic CSV adapters use one physical line per record. Generic rows with missing fields can be shifted. Preserve the original, review warnings and re-export in TSV or structured JSON when possible.

## Linux interface validation

The [Volatility 3 IP plugin](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/linux/ip.py) defines the address and link schemas. The two published example tables in the [official Linux tutorial](https://github.com/volatilityfoundation/volatility3/blob/develop/doc/source/getting-started-linux-tutorial.rst) were run through the parser independently of synthetic fixtures. Both produced one interface record and accounted for the command and header lines. This verifies those excerpts only. A live Linux image and a complete independently captured Linux interface listing were unavailable.

## Shared and incomplete headers

The four-format regression set has one record per table. With plugin selection omitted, 38 of the 47 labels matched all four of their synthetic examples. These checks measure the selected label, without measuring forensic ground truth. The remaining examples need the original command or manual selection. The CLI namespace and version can also matter. See tests/automatic.cjs.

| Submitted data | Observed inference | What to check |
|---|---|---|
| Single-row Windows pstree, pslist, psscan | enumeration | Preserve the original command. No indentation is available from one root. |
| pidhashtable | pstree | Confirm the hash table source before comparing task counts. |
| netstat | netscan | Check collection method before assessing a scanned remnant. |
| consoles | cmdscan | Confirm the console and history context. |
| modscan | modules | Verify the scan or list designation for module visibility. |
| hidden_modules | unknown | Assign the original plugin and inspect the address column. |
| check_idt | ssdt | Confirm Linux or Windows and the table type. |

All 188 manual-label checks use synthetic records. CSV and JSON variants include additional test fields or altered identifiers. Several table layouts represent normalized exports. Passing those checks does not certify arbitrary native renderer output.
