# Volatility process tree formats

These notes describe the upstream plugin schemas used to construct the synthetic fixtures. The files contain invented examples, including offsets, process IDs and timestamps. They contain no captured evidence. For an investigation, keep the original output and check the relationships against that source. A PPID alone cannot rule out PID reuse.

## Volatility 2

- [Windows pstree source](https://github.com/volatilityfoundation/volatility/blob/master/volatility/plugins/pstree.py#L91-L140) combines a hexadecimal address and the executable name in the first text column, separated by a colon. Leading dots track branch depth. PID and PPID precede the thread count, handle count and creation time. Structured output separates the offset from the name.
- [Linux linux_pstree source](https://github.com/volatilityfoundation/volatility/blob/master/volatility/plugins/linux/pstree.py#L32-L82) prints a dot-prefixed task name, PID and optional UID. **UID is a user ID.** Only indentation identifies a parent in this text format. A blank UID is possible. The structured form also exposes a PPID and a Level field containing the decorated task name.
- [Unified Output documentation](https://github.com/volatilityfoundation/volatility/wiki/Unified-Output) describes a JSON object with a `columns` array and a `rows` array. Each row follows the column order.

## Volatility 3

- [Windows windows.pstree source](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/windows/pstree.py#L151-L174) starts with PID, PPID and ImageFileName. Metadata includes the physical or virtual offset, thread and handle counts, session, Wow64 status, timestamps and optional path and command details.
- [Linux linux.pstree source](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/linux/pstree.py#L117-L165) places the virtual offset before PID, TID, PPID and COMM. TID identifies a thread. Thread rows can share a PID.
- The [CLI renderers](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/cli/text_renderer.py#L260-L580) use tab-separated columns and leading stars in default terminal output. A root has zero stars. CSV adds a zero-based `TreeDepth` column. JSON stores child objects under `__children`. Keep headers and tab boundaries when copying text, especially for names containing spaces.

## Expected results

Each file in a group describes the same relationships. The arrows below run from parent to child.

| Fixtures under `fixtures/` | Rows | Roots | Expected paths |
| --- | ---: | ---: | --- |
| `vol2-windows.txt`, `vol3-windows.tsv`, `vol3-windows.csv` | 6 | 1 | 4 → 288 → 432 → 608 → 892 and 432 → 620 |
| `vol2-linux.txt`, `vol2-linux.json`, `vol3-linux.tsv`, `vol3-linux.json` | 8 | 2 | 1 → 371, 1 → 495 → 592 → 618 → 656 and 2 → 3 |

All seven files have complete parent chains. The two Linux tasks named `sshd` have distinct PIDs. The kernel task names retain their brackets.

## Cross-view sources

Paste one table per input, with its header. The two inputs identify the plugin because some releases use identical columns for both views. Prefer original tabs, CSV or JSON when column spacing is ambiguous. Space-separated text cannot reliably distinguish two adjacent empty columns or every name containing spaces. Keep the original file for verification. The parser strips ANSI styling and represents JSON rows as serialized values, preserving long integer addresses as strings.

| Platform | Upstream sources | Interpretation |
| --- | --- | --- |
| Volatility 2 Windows | [pslist](https://github.com/volatilityfoundation/volatility/blob/master/volatility/plugins/taskmods.py#L156-L197) and [psscan](https://github.com/volatilityfoundation/volatility/blob/master/volatility/plugins/filescan.py#L360-L395) | The offset and name precede both IDs. PsList includes thread and handle counts. PsScan has a PDB column followed by creation and exit times. Either timestamp may be blank. |
| Volatility 2 Linux | [linux_pslist](https://github.com/volatilityfoundation/volatility/blob/master/volatility/plugins/linux/pslist.py#L67-L134) and [linux_psscan](https://github.com/volatilityfoundation/volatility/blob/master/volatility/plugins/linux/psscan.py#L36-L74) | PsScan inherits the list renderer. Text includes PPID. Unified output omits PPID and places UID after PID. A bare Offset label leaves the address space unspecified. |
| Volatility 3 Windows | [windows.pslist](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/windows/pslist.py#L321-L340) and [windows.psscan](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/windows/psscan.py#L312-L329) | Both tables begin with PID, PPID and the image name. Offset(V) denotes a virtual address and Offset(P) a physical one. Both plugins can report either kind. |
| Volatility 3 Linux | [linux.pslist](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/linux/pslist.py#L270-L291) and [linux.psscan](https://github.com/volatilityfoundation/volatility3/blob/develop/volatility3/framework/plugins/linux/psscan.py#L16-L63) | Each task has separate PID and TID fields. PsList includes creation time. PsScan reports a physical offset and an exit state. EXIT_DEAD, EXIT_ZOMBIE and EXIT_TRACE indicate termination. TASK_RUNNING supplies no exit time. |

The files in `fixtures/cross/` are synthetic. Match each `-pslist.txt` file to the `-psscan.txt` file with the same prefix.

| Pair | Expected comparison |
| --- | --- |
| vol2-windows | Two visible, one list-only, one terminated |
| vol2-linux | Two visible, one list-only, one scan-only |
| vol3-windows | Two visible, one conflicting PPID, one terminated |
| vol3-linux | Three visible, one terminated zombie and a scan-only thread with PID 495 and TID 497 |

Run `node cross-parser.test.cjs` to test all eight input files, structured formats and a 25,000-row table. Run `node compare.test.cjs` to check the resulting comparisons.
