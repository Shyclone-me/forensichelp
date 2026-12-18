# Modular release verification

## Scope

The modular source tree and the portable page were tested in disposable Chromium profiles on Linux. All inputs for this migration were synthetic. Earlier storage-release measurements and their limitations appear below.

| Verification | Observed result |
|---|---|
| Renderer regression suite | 188 checks passed across 47 plugin labels with manual assignment |
| Header inference | 152 exact labels among 188 synthetic tables. See [the nine ambiguous or unknown layouts](COMPATIBILITY.md#shared-and-incomplete-headers) |
| Detection | 20 positive examples, 20 negative controls and 20 disabled-rule checks passed. Findings retained explanations and source links |
| Static hosting | 72 local resources loaded from an offline simulated project path. Script and worker imports, reload, graph rendering and the field guide passed |
| Browser exercises | Portable file, embedded HTTPS page and modular loopback site passed the workflow suite. Chromium took 458 ms for the modular 10,000-record import, tree and search in one run |
| Storage | Legacy migration, hash mismatch rejection, compressed archive recovery, role of machine labels and capture boundaries passed |
| Representative benchmark | 18,513 records, 803 ms import, 977-byte inventory, 848,217-byte recoverable archive, 675 MiB sampled peak renderer RSS. The archived original matched the input exactly |
| Reproducibility | The static page, worker, portable page and checksum matched the Node build |

## Reproduce

Run `sh tests/ci.sh` with a recent Node release. Use `SHY_BROWSER=1 sh tests/ci.sh` when Playwright and Chromium are available. The optional loopback migration test requires an isolated browser context. Start `sh start.sh 8080` then run `sh tests/run.sh http://127.0.0.1:8080/` in a second terminal. See tests/bench.cjs for the matching benchmark. These tests exercise selected scenarios. They do not establish universal plugin support, production security certification or accuracy on a labelled incident corpus.

---

## Prior storage release checks

## Release verification

The test environment used Linux, Node 26.12.0, Chromium 158.0.8127.88 and Playwright 1.66.0. A release candidate was zipped, extracted into a new temporary directory and started there with sh start.sh 8080. The static UI and worker loaded at http://localhost:8080/. The engine and browser suites passed from that extraction.

| Check | Result |
|---|---|
| Seven process-tree fixtures and eight list/scan fixtures | Passed on synthetic Windows and Linux, Volatility 2 and 3 |
| Separate two-view tests | Passed 25,000 records per source, offsets, PID reuse, threads, duplicate groups, creation and exit evidence |
| Adapter coverage | Passed 47 manual label probes and representative automatic detections. See COMPATIBILITY.md for boundaries |
| Tree stress | Passed 50,000-level reversed chain parser test and 10,000-node integrated layout |
| Linux regression | Passed leader versus thread separation, indented virtual offset, typed physical offset, terminated task, source preservation and quality warnings |
| Windows regression | Passed equivalent and conflicting virtual offsets, mixed address types, distinct starts, duplicate and competing scan records |
| Identity and counts | Passed missing and cyclic parent tests, unknown source handling and scan-only leader exclusions |
| Graph interactions | Passed wheel zoom, button zoom, drag, fit, orientation, individual and global folding, search, focus, minimap, manual flag, branch SVG membership and PNG signature |
| Browser workflow | Passed all 15 navigation areas, input paste, multi-file import, side-by-side named process inputs, filter groups, inspector, timeline, evidence, rule customization and notes |
| Case boundaries | Passed reload, case switch, new capture, case-wide indicator lookup, archive and reopen, backup restore to new case, tampered digest rejection |
| Exports | Passed graph SVG and PNG, network and kernel SVG, HTML, DOCX, CSV, Markdown and JSON reports, local print window and a Chromium PDF render. PDF file creation remains a user print action |
| Integrity | Worker MD5 compared with Node crypto at padding boundaries. Both stored hashes compared with independently computed digests in exported test case |
| Security | Escaped markup in evidence and report. No unexpected network requests or uncaught page errors during the final run |

Browser checks used a fresh test profile. After localhost resource loading and a persistence reload, Playwright set the context offline for analysis, additional imports, exports, navigation and restoration. Requests outside the test origin were blocked and recorded. Version 2 adds a disposable v1 database with a known annotation, independent Node digests, raw download checks, archive round trip, corrupt original, local clock conversion with six fractional digits, interface imports, audit, row review, case-wide search and source comparison.

## Additional verification

- Separate local output run across two directories containing ten Windows Volatility 3 text outputs. Of 7,621 physical lines, 7,559 were fully parsed data, 40 were recognized syntax, 22 were partial and zero were unparsed. Partial data covered 16 missing command values and six parent warnings. The harness checked line accounting, plus PID, name and offset against source columns for applicable Windows process rows. No local evidence was included in the release. This is an accounting and field comparison test, without independent ground truth for compromise.
- Linux interface tests include the official tutorial excerpts described in COMPATIBILITY.md. The command prompt was initially classified as unparsed. After fixing invocation recognition both excerpts passed. Independent synthetic tests cover misleading filenames, repeated headers, incomplete fields, ANSI escape sequences, invalid prefixes, malformed addresses, JSON, delimited and space-aligned rows. A recorded command mentioning another plugin cannot override the supplied command table.
- Synthetic rule assertions cover hidden paths, image-name discrepancies, wildcard listeners, writable executable mappings, deleted executables, single-view records, potential persistence and suspicious ancestry. An alert contains a source, explanation, severity, confidence and benign interpretation. Accuracy on a labelled incident corpus was not evaluated.
- A DOCX produced by the browser opened in local LibreOffice and rendered to a 17-page test PDF with two embedded diagram images. A separate Chromium render of the printable document produced 18 pages. Print pagination depends on fonts and renderer. Microsoft Word and physical printing were not tested.

## Performance

Measured with the same synthetic 4,739,564-byte (4.52 MiB) TSV, 18,513 file records and separate disposable Chromium profiles. Values are single observations. The input was designed for this benchmark. It differs from the original reported 136 MiB inventory.

| Measurement | Previous workbench | Version 2 |
|---|---:|---:|
| JSON inventory bytes | 124,931,310 | 977 |
| Recoverable case backup bytes | 6,324,026 | 848,217 |
| Import through inventory, ms | 814 | 812 |
| Inventory download, ms | 968 | 143 |
| Backup download, ms | 150 | 162 |
| Renderer idle RSS, MiB | 360 | 361 |
| Import peak RSS, MiB | 743 | 663 |
| Overall peak RSS, MiB | 1,508 | 676 |

Backup size fell about 87%. Repeated runs can differ by a few bytes due to identifiers and timings. The new manifest inventory excludes individual bytes and record objects. The separate compressed case archive decompresses to the exact original, checked byte for byte. Compression costs extra time. Summed Linux renderer RSS sampled every 50 ms can double count shared pages, miss short peaks and exclude browser or GPU processes. This is a comparative measurement, not a physical RAM requirement. Virtual scrolling reached the final record with at most 80 data rows in the DOM.

A 10,000-task synthetic tree took 55 ms to parse, 88 ms to analyze and 6 ms to lay out in a Node suite run, with 177 MiB peak suite RSS. Chromium took 422 ms to import, open the graph and locate the last task. Loading an active capture, exporting very large reports and searching extremely broad terms still require memory proportional to the data or results. No low-RAM device or raw image benchmark was available.

## Reproduction

From the extracted root, use a recent Node.js for the independent suites.

```sh
sh tests/run.sh
```

For the browser tests, make the Playwright Node package available on the test machine and start the application separately. The default browser path is /usr/bin/chromium. Override CHROMIUM_PATH if necessary.

```sh
sh tests/run.sh http://localhost:8080/
```

The default suites use synthetic content and temporary browser contexts. The current engine test checks TSV samples against samples.js. Run the independent benchmark with `node tests/bench.cjs http://localhost:8080/`. To evaluate your own authorized UTF-8 terminal outputs separately, pass directories to `node tests/accuracy.cjs /path/to/outputs`. The opt-in test recognizes specific plugin .txt basenames listed in the script. Review the reported file count. No original case files are required by the default tests.

 Not tested on Firefox, Safari, actual memory images, every Volatility build, every malformed input, simultaneous editing, browser storage exhaustion, OS print drivers or a live incident. The review was performed separately by the implementer. No third-party audit was commissioned.

## Portable release verification

Ran the main browser suite twice in separate Chromium contexts with Playwright networking disabled before navigation. One loaded portable.html from disk. The other intercepted a simulated HTTPS project-subdirectory navigation and supplied the exact same HTML. Both passed reload persistence, graphs, branch SVG and PNG, reports, archive recovery, capture separation and the 10,000-record import and search. No unexpected requests were observed. No public Pages deployment, other browser engines or user cases were used for this check.

From the source root with Playwright available, use `node tests/browser.cjs portable` and `node tests/browser.cjs pages`. The latter simulates a static host. It does not contact GitHub.
