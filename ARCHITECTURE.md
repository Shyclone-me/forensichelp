# Architecture and counting rules

A static host serves the modular site. The portable file embeds the same sources for offline use. No evidence endpoint exists. Browser code owns the case database and a dedicated Web Worker performs parsing, digest computation, correlation, extraction and detection. Tables show 80 rows per page or a virtual window of up to 80 above 350 matches. The graph uses iterative layout, visible bounds and a low-zoom summary for large datasets.

## Source map

- index.html, style.css and src/ui/ implement the page shell, IndexedDB transactions, controls, inspector, exports and reports.
- catalog.js defines plugin labels, platforms, destinations and header signatures. Add new labels there, map their fields in src/parsing/ and add positive and negative tests before documenting support.
- worker.js uses bundled incremental SHA-256 and MD5. Blob streams supply raw chunks to the digests and to a streaming text decoder. Flat TSV can parse in batches above 256 KiB. Tree indentation, CSV, JSON and other contextual formats require a full decoded parsing copy. Restoring or importing several files stages a batch before committing it.
- src/storage/ maintains IndexedDB cases, originals keyed by case and SHA-256, and artifacts keyed by case and source UUID. One transaction covers these stores. An ingestion hash and a snapshot hash must match. Shared blobs stay until the final reference in that case is deleted. Exports verify the referenced originals. Revision checks detect conflicting saves. Each capture belongs to a single machine label and is identified by a stable UUID. Renaming a machine label never links captures.
- src/review/ handles row review, audit browsing, manual source comparison, case search and clock display. Only the current capture is hydrated for analysis. Cross-capture searches and IOC summaries load additional records on demand. The UI releases normalized input arrays after posting them to the worker.
- The gzip SHY-2 case frame starts with a four-byte big-endian manifest length, then UTF-8 JSON with schema and data, then the exact binary originals in first SHA-256 occurrence order. Sizes come from the manifest. Restore checks framing, shape and digests and creates a separate case. The manifest is limited to 64 MiB. docx.js writes a local Office Open XML package with embedded PNGs.
- lib/parser.js handles process-tree text, JSON and delimited data. lib/cross-parser.js handles flat enumeration. lib/compare.js supplies timestamp comparison, pairwise metadata checks and cycle-safe parent selection. src/analysis/ builds multi-source identities, events, local indicators and deterministic rule matches. The workbench counts supersede the older two-source row counts.
- src/graph/ supplies tree, kernel and network diagrams, zoom, focus, SVG generation and local PNG rasterization.
- samples.js and samples/ contain invented examples. lib/fixtures contains independent synthetic Volatility 2 and 3 regression data. The test suite uses Node and optionally Playwright. None of these tools are required by the running application.

## Identity model

Every analysis runs over the active case and capture. Each observation has a source UUID and a zero-based parsed row index, plus the parser's original line or structured record number. Annotations use these stable references. Reparse may change indices, so row notes are cleared only after confirmation. Original bytes stay unchanged. Backup restore re-derives normalized observations and recomputes digests. Candidate indicators use a case-wide index, while process and timeline links are capture-local.

A leader has PID equal to TID where TID exists. Other TIDs are grouped by PID and TID separately. In formats without a TID column, process rows are assumed to be leaders. A missing value in a declared TID column raises a quality warning. Grouping uses OS and PID with a separate key for each nonleader thread. Comparable differing creation times split possible PID reuse. Unresolved observations with missing or different precision during a reuse split stay ambiguous. Missing times cannot exclude reuse.

- **Unique processes** counts resolved leader identities, including terminated leaders. PID reuse can produce multiple identities for the same number.
- **Threads** counts resolved nonleader task identities. Scan-only threads do not contribute to the unmatched-leader count or its rule.
- **Duplicates** counts extra observations repeating the same name, PPID, typed offset, creation, exit and state in one plugin and identity group. Every source observation remains available.
- **Scan candidates** counts all scan observations in groups with more than one distinct candidate after time splitting. These groups require review. The candidate and exact-duplicate counts can overlap. The columns are not additive.
- **Inconsistent** counts resolved leaders with conflicting known metadata across plugins. Physical and virtual addresses never compare equal or unequal to each other. Only explicitly matching address spaces are compared. Untyped addresses are displayed without an address inference. Integer strings and BigInt avoid 64-bit rounding.
- **Ambiguous** covers groups that cannot be resolved uniquely. They are excluded from unique process and inconsistency totals. Absent or ambiguous parents and cycles remain unlinked. Tree indentation supplies PPID when explicit parent data is absent. Unique parent selection uses available lifetimes. Unknown origins and conflicting PPIDs can create separate roots.
- **Unmatched leaders** requires a scan and a list, tree or PID hash baseline for the same OS. The dash means this comparison lacks coverage. Terminated, unresolved, damaged and thread observations are excluded. Recognized exit information takes priority over a display status. A single scan without a baseline can show a scan source but produces no unmatched-leader rule.
- **Quality warnings** counts process observations excluded on quality grounds. Skipped rows and parser notices are counted separately per evidence source. The Linux range guard uses the usual upstream limit of 4,194,304 exclusive, documented in [Linux threads.h](https://github.com/torvalds/linux/blob/master/include/linux/threads.h). This is a sanity check and cannot validate a particular target's pid_max. Atypical Windows PID alignment is a warning only.

Nonprocess observations link only on a unique compatible PID, task identity, available name, platform and available event time. Ambiguous records can be inspected and annotated manually. PID alone yields a review candidate. An automatic link requires at least one additional name, time or PPID field. An exited owner requires usable event and exit timestamps. Handler names, module visibility, address classifications, suspicious patterns and mapping permissions are heuristics. Verify them against the original records and symbol context.

The timeline keeps input timestamp strings and fractional digits. Known timezone offsets normalize for sorting. Unspecified zones are plotted as written and cannot be reliably ordered against zoned observations. Events are displayed per observation, so multiple sources may corroborate the same underlying event. Imported commands are rendered literally.

## Portable build

Run `node build.cjs` after changing any runtime source. The build embeds CSS and scripts into portable.html. It concatenates the fixed worker dependencies in import order and starts a classic worker from an in-memory Blob. The portable page permits only build-time script hashes, blocks page connections, and permits Blob workers. Runtime evidence never enters the build. Keep the generated page byte-exact when distributing it. Node is a development dependency only.


## Module boundaries

The application uses ordered classic scripts with shared bindings. scripts.json defines the client and worker lists. Only the worker loads the raw tree and enumeration parsers. Shared analysis code runs in separate browser and worker scopes. src/ui/worker-url.js selects the file worker for the hosted site. The portable build substitutes an embedded worker with the same dependencies. The final UI script starts the application after definitions have loaded. Keep top-level names unique.

Edit shell.html, style.css and the files named in scripts.json. Run `node build.cjs` to generate index.html, worker.js, portable.html and portable.sha256. Use `node build.cjs --check` to check for drift. The build only reads specified sources and license notices. The generated portable page is intentionally a single file. Tests import the processing pipeline using the same worker manifest.
