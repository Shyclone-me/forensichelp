# SHY Memory Forensics Workbench

A local browser workspace for analyzing text and structured Volatility outputs. It runs without an internet connection. Supply plugin results from authorized captures. The workbench does not acquire memory, load memory images, execute Volatility or run commands from evidence.

[Open the workbench](https://shyclone-me.github.io/forensichelp/) · [Download the portable file](https://github.com/Shyclone-me/forensichelp/raw/refs/heads/main/portable.html) · [Compatibility](COMPATIBILITY.md) · [Verification](QA.md)

## Open directly without a server

Open **portable.html** in current desktop Chromium. You can copy this single file to another computer or rename it. No Python, package installation, network or separate worker file is required. Use the supplied standalone build for direct opening. The root index.html remains the modular development entry point.

Cases live in browser storage. A downloaded file, a Pages site and localhost can have different storage. File storage behavior varies by browser and file location. Back up any existing cases from the original address using Evidence Management → Backup case. Then use Restore backup in the new copy. Keep external backups and original evidence. Anyone who can access your browser profile may access its stored cases.

## Optional GitHub Pages publishing

This repository serves the modular index.html from the root of main. To deploy your own reviewed copy, keep all paths intact, including .nojekyll. In Settings → Pages select the branch and /(root) as the source. See [GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

Never upload case archives, reports, originals, screenshots of investigations or private fixtures. The host serves the HTML and sees page requests. The app has no upload service. Use the verified downloaded copy offline in a dedicated browser profile for sensitive work. A site owner can change hosted code and other pages on the same origin may share browser storage.

## Optional Linux server

Extract the ZIP, open a terminal in the extracted repository and run

```sh
sh start.sh
```

Visit **http://localhost:8080/**. Stop with Ctrl+C. For the existing SHY address use `sh start.sh 6969` and **http://localhost:6969/**. The script calls the equivalent of

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Only the static application directory should be served. Store evidence and backups elsewhere. Keep the same host, port and browser profile when reopening cases. Localhost and 127.0.0.1 have separate storage. Use HTTP on loopback so the worker, Web Crypto and IndexedDB can run. For direct opening use the bundled portable.html instead. There is no package install or build step. Use a recent Chromium browser and Python 3.

## Upgrading to storage version 2

Before upgrading, keep a protected copy of the original outputs and a v1 case backup. Close other SHY tabs, then open the same origin in the same browser profile. The application verifies stored originals when you open each legacy case. A digest error stops that case's migration. Check the generated machine labels and review any parser warnings. Legacy sample cases have no reliable fixture marker. Keep them separate from investigations. The older app cannot open the upgraded database. To review a legacy backup with v1, use a separate browser profile and the old package.

## First investigation

1. **Dashboard** offers separate synthetic Windows and Linux cases. The Windows example exercises suspicious-looking activity. The Linux example has a repeated thread observation. Neither is a diagnosis.
2. Use the case selector to create or reopen a case. Enter a machine identifier for each capture, investigator details, objectives, checklist and manual findings in **Manage case**. Archive labels a case without removing access. Use the capture selector for each independent image. Keep one operating system and one image per capture.
3. **Import evidence** accepts a pasted output and multiple files. Use one plugin table per file. Keep headers, tabs and the original command when available. Mixed sources should use automatic selection. You can also use the three named paste boxes under **Cross-View Analysis**. They add observations to the capture.
4. Review **Evidence Management**. Inspect warnings, extra columns, plugin labels and source rows. Inferred and filename labels need confirmation. Reparse a source with a specific plugin when necessary. Imported files retain their exact bytes. A paste is the UTF-8 encoding of the browser text area, which may normalize line endings. Verify hashes before analysis.
5. **Process Tree** shows leaders by default. Include threads when useful. Select a node to highlight its ancestry and descendants. Double-click or choose Inspect for source detail. Drag to pan, scroll to zoom, click the minimap to navigate, use Fit for the overview and the small circles to expand branches. Search opens matching branches. Branch only exports the selected node and all descendants, including folded branches. Whole-diagram export follows the current expansion. SVG retains vector text. PNG dimensions are bounded for browser memory.
6. **Cross-View Analysis** separates leaders, threads, missing parents, duplicate records, unresolved scan candidates and quality exclusions. Open a row to see the source labels, observations, warnings, related records and notes. A scan-only leader is a review lead. Stale objects, collection timing and incomplete enumeration are possible explanations. See [counting rules](ARCHITECTURE.md).
7. Use **Network Analysis**, **Command History**, **Memory Analysis**, **Kernel Analysis** and **File Artifacts** for indexed evidence. Sort by clicking a heading. Search, filter, open rows or export matching results. Network and kernel diagrams open above the tables. Memory bars use a logarithmic scale. Review timeline source precision and zone before interpreting order. Click a histogram bin to zoom.
8. **IOC Manager** groups candidates within the case across captures. Import a JSON array with type and value properties or a CSV with those two columns in that order. Use the exact labels in New indicator. Indicator and detection decisions are investigator assessments. Use **Detection Rules** to configure literal alternatives, severity and required text. No rule executes code.
9. **Reports** offers selectable sections, findings, diagrams, HTML, DOCX, Markdown, JSON and CSV. For PDF use the local print dialog and Save as PDF. Diagram entries in CSV contain SVG text. Review all sections before sharing, especially raw command arguments, environment data and case-wide indicators.
10. **Backup case** downloads an unencrypted compressed .shy.gz file with one copy of each distinct original, its reference hashes, case settings, audit history and notes. **Restore backup** verifies both digests, reparses and creates a separate case. Test recovery before deleting site data. Deletions require confirmation. Erasing a browser case does not erase previously exported files.

## Evidence review

- Inventory JSON includes source metadata, hashes, review totals and assessments. Use Backup case for recovery. Restore accepts both legacy JSON and compressed archives.
- Total equals Parsed + Partial + Unparsed. Parsed includes recognized syntax such as headers, banners and blank lines. Click a source for the split between data and syntax. Review rows gives non-clean lines or logical JSON entries, reasons and a place to annotate. Records counts normalized observations, which can include partial data. Preserve the original independently.
- Use All artifacts to search the capture. Type a term and select Search entire case to include other machines and captures. Opening a result switches to its capture. Compare evidence compares normalized rows with multiplicity and shows the first 100 differences. This manual comparison creates no new correlations.
- Network Analysis includes linux.ip.Addr and linux.ip.Link. Check namespace and interface before interpreting link data. On Timeline, Original, UTC and Local preserve source precision. Unzoned values stay as written. Date filters use UTC.
- Settings shows storage usage. Evidence Management includes a downloadable audit log. Keep backups encrypted using your own approved storage.

Keyboard help and a field guide are in Settings. See [compatibility](COMPATIBILITY.md), [security and limitations](SECURITY.md) and [QA results](QA.md). Full source, test fixtures and regression scripts are included.


## Development

The [architecture](ARCHITECTURE.md) explains the source folders. Edit the modules and rebuild with Node.js using `node build.cjs`. Run `sh tests/ci.sh` for the offline regression and reproducibility checks. Browser testing instructions appear in [QA.md](QA.md). Avoid editing generated HTML directly.

## Development history

Local release archives date the first workbench and the storage upgrade to December 16, 2026 in Nepal. On December 17 a single-file portable build was packaged and published. GitHub records creation of this repository on December 17 at 17:09 UTC. The [migration plan](PLAN.md) covers the later decomposition, tests, guide entries and release packaging. Its commits were applied by automation from a reviewed local staging copy.
