# Modular release plan

This change set builds on the original portable release. The 365 planned commits below are an automated source migration and regression expansion. The commit count describes the granularity of this migration, not elapsed days or independent feature releases.

## Acceptance criteria

Maintain the existing public page until final integration. Keep original evidence and case backups outside version control. Publish human-readable components, a reproducible portable file and a separate static site entry. Test all 47 plugin labels against four distinct input conditions and exercise every built-in detection rule. Validate the offline and hosted user workflows before publishing. Check the deployed page and downloadable artifact against the release.

## Sequence

1. docs: record the modular release plan
2. chore: guard local evidence and generated test outputs
3. vendor: include offline checksum and document tools with licenses
4. parser: restore the process tree adapter
5. parser: restore process enumeration handling
6. analysis: restore typed time and process comparison
7. parser: restore the plugin signature catalog
8. refactor(parsing): extract tokenize
9. refactor(parsing): extract normalize
10. refactor(parsing): extract accounting
11. refactor(analysis): extract identities
12. refactor(analysis): extract rules
13. refactor(analysis): extract correlate
14. refactor(graph): extract nodes
15. refactor(graph): extract layout
16. refactor(graph): extract controls
17. refactor(storage): extract inventory
18. refactor(storage): extract verification
19. refactor(storage): extract transactions
20. refactor(storage): extract ingestion
21. refactor(storage): extract migration
22. refactor(storage): extract archives
23. refactor(review): extract row review
24. refactor(review): extract activity
25. refactor(review): extract search
26. refactor(review): extract comparison
27. refactor(review): extract clock
28. refactor(review): extract case search
29. refactor(ui): extract elements
30. refactor(ui): extract navigation
31. refactor(ui): extract worker client
32. refactor(ui): extract notifications
33. refactor(ui): extract downloads
34. refactor(ui): extract forms
35. refactor(ui): extract case template
36. refactor(ui): extract persistence
37. refactor(ui): extract selectors
38. refactor(ui): extract capture analysis
39. refactor(ui): extract database
40. refactor(ui): extract switching
41. refactor(ui): extract case editor
42. refactor(ui): extract restore
43. refactor(ui): extract import
44. refactor(ui): extract annotations
45. refactor(ui): extract evidence
46. refactor(ui): extract columns
47. refactor(ui): extract table
48. refactor(ui): extract source record
49. refactor(ui): extract inspector
50. refactor(ui): extract dashboard
51. refactor(ui): extract inventory
52. refactor(ui): extract process views
53. refactor(ui): extract artifact views
54. refactor(ui): extract timeline
55. refactor(ui): extract indicator index
56. refactor(ui): extract indicator editor
57. refactor(ui): extract findings
58. refactor(ui): extract rule editor
59. refactor(ui): extract report sections
60. refactor(ui): extract report export
61. refactor(ui): extract report options
62. refactor(ui): extract settings
63. refactor(ui): extract guide
64. refactor(ui): extract routing
65. refactor(ui): extract sample case
66. refactor(worker): extract stream
67. refactor(worker): extract dispatch
68. refactor(worker): extract difference
69. reports: restore the offline DOCX writer
70. samples: restore synthetic case definitions
71. ui: restore the responsive dashboard stylesheet
72. ui: add the modular page template
73. build: declare script order and worker boundaries
74. worker: wire the offline processing entry point
75. build: generate a standalone release from modular sources
76. fixtures: add vol2 linux pslist TXT renderer input
77. fixtures: add vol2 linux psscan TXT renderer input
78. fixtures: add vol2 windows pslist TXT renderer input
79. fixtures: add vol2 windows psscan TXT renderer input
80. fixtures: add vol3 linux pslist TXT renderer input
81. fixtures: add vol3 linux psscan TXT renderer input
82. fixtures: add vol3 windows pslist TXT renderer input
83. fixtures: add vol3 windows psscan TXT renderer input
84. fixtures: add vol2 linux JSON renderer input
85. fixtures: add vol2 linux TXT renderer input
86. fixtures: add vol2 windows TXT renderer input
87. fixtures: add vol3 linux JSON renderer input
88. fixtures: add vol3 linux TSV renderer input
89. fixtures: add vol3 windows CSV renderer input
90. fixtures: add vol3 windows TSV renderer input
91. test: restore tree parser regression coverage
92. test: restore enumeration parser regression coverage
93. test: restore two-view analysis regression coverage
94. test: restore integrated engine regression coverage
95. test: restore forensic accuracy regression coverage
96. test: restore browser workflows regression coverage
97. test: restore storage migration regression coverage
98. test: restore large input benchmarking regression coverage
99. test: add multi-format plugin contract runner
100. test(pstree): verify tabular fields and provenance
101. test(pslist): verify tabular fields and provenance
102. test(psscan): verify tabular fields and provenance
103. test(psxview): verify tabular fields and provenance
104. test(pidhashtable): verify tabular fields and provenance
105. test(netscan): verify tabular fields and provenance
106. test(netstat): verify tabular fields and provenance
107. test(connections): verify tabular fields and provenance
108. test(connscan): verify tabular fields and provenance
109. test(sockets): verify tabular fields and provenance
110. test(sockscan): verify tabular fields and provenance
111. test(linux_netstat): verify tabular fields and provenance
112. test(linux.ip.Addr): verify tabular fields and provenance
113. test(linux.ip.Link): verify tabular fields and provenance
114. test(sockstat): verify tabular fields and provenance
115. test(linux.sockscan): verify tabular fields and provenance
116. test(cmdline): verify tabular fields and provenance
117. test(cmdscan): verify tabular fields and provenance
118. test(consoles): verify tabular fields and provenance
119. test(envars): verify tabular fields and provenance
120. test(privileges): verify tabular fields and provenance
121. test(psaux): verify tabular fields and provenance
122. test(bash): verify tabular fields and provenance
123. test(psenv): verify tabular fields and provenance
124. test(linux.envars): verify tabular fields and provenance
125. test(vadinfo): verify tabular fields and provenance
126. test(dlllist): verify tabular fields and provenance
127. test(malfind): verify tabular fields and provenance
128. test(elfs): verify tabular fields and provenance
129. test(proc_maps): verify tabular fields and provenance
130. test(proc.Maps): verify tabular fields and provenance
131. test(modules): verify tabular fields and provenance
132. test(modscan): verify tabular fields and provenance
133. test(driverscan): verify tabular fields and provenance
134. test(ssdt): verify tabular fields and provenance
135. test(lsmod): verify tabular fields and provenance
136. test(hidden_modules): verify tabular fields and provenance
137. test(check_modules): verify tabular fields and provenance
138. test(check_syscall): verify tabular fields and provenance
139. test(check_idt): verify tabular fields and provenance
140. test(modxview): verify tabular fields and provenance
141. test(filescan): verify tabular fields and provenance
142. test(handles): verify tabular fields and provenance
143. test(lsof): verify tabular fields and provenance
144. test(pagecache.Files): verify tabular fields and provenance
145. test(boottime): verify tabular fields and provenance
146. test(info): verify tabular fields and provenance
147. test(pstree): preserve quoted CSV evidence
148. test(pslist): preserve quoted CSV evidence
149. test(psscan): preserve quoted CSV evidence
150. test(psxview): preserve quoted CSV evidence
151. test(pidhashtable): preserve quoted CSV evidence
152. test(netscan): preserve quoted CSV evidence
153. test(netstat): preserve quoted CSV evidence
154. test(connections): preserve quoted CSV evidence
155. test(connscan): preserve quoted CSV evidence
156. test(sockets): preserve quoted CSV evidence
157. test(sockscan): preserve quoted CSV evidence
158. test(linux_netstat): preserve quoted CSV evidence
159. test(linux.ip.Addr): preserve quoted CSV evidence
160. test(linux.ip.Link): preserve quoted CSV evidence
161. test(sockstat): preserve quoted CSV evidence
162. test(linux.sockscan): preserve quoted CSV evidence
163. test(cmdline): preserve quoted CSV evidence
164. test(cmdscan): preserve quoted CSV evidence
165. test(consoles): preserve quoted CSV evidence
166. test(envars): preserve quoted CSV evidence
167. test(privileges): preserve quoted CSV evidence
168. test(psaux): preserve quoted CSV evidence
169. test(bash): preserve quoted CSV evidence
170. test(psenv): preserve quoted CSV evidence
171. test(linux.envars): preserve quoted CSV evidence
172. test(vadinfo): preserve quoted CSV evidence
173. test(dlllist): preserve quoted CSV evidence
174. test(malfind): preserve quoted CSV evidence
175. test(elfs): preserve quoted CSV evidence
176. test(proc_maps): preserve quoted CSV evidence
177. test(proc.Maps): preserve quoted CSV evidence
178. test(modules): preserve quoted CSV evidence
179. test(modscan): preserve quoted CSV evidence
180. test(driverscan): preserve quoted CSV evidence
181. test(ssdt): preserve quoted CSV evidence
182. test(lsmod): preserve quoted CSV evidence
183. test(hidden_modules): preserve quoted CSV evidence
184. test(check_modules): preserve quoted CSV evidence
185. test(check_syscall): preserve quoted CSV evidence
186. test(check_idt): preserve quoted CSV evidence
187. test(modxview): preserve quoted CSV evidence
188. test(filescan): preserve quoted CSV evidence
189. test(handles): preserve quoted CSV evidence
190. test(lsof): preserve quoted CSV evidence
191. test(pagecache.Files): preserve quoted CSV evidence
192. test(boottime): preserve quoted CSV evidence
193. test(info): preserve quoted CSV evidence
194. test(pstree): validate JSON field mapping
195. test(pslist): validate JSON field mapping
196. test(psscan): validate JSON field mapping
197. test(psxview): validate JSON field mapping
198. test(pidhashtable): validate JSON field mapping
199. test(netscan): validate JSON field mapping
200. test(netstat): validate JSON field mapping
201. test(connections): validate JSON field mapping
202. test(connscan): validate JSON field mapping
203. test(sockets): validate JSON field mapping
204. test(sockscan): validate JSON field mapping
205. test(linux_netstat): validate JSON field mapping
206. test(linux.ip.Addr): validate JSON field mapping
207. test(linux.ip.Link): validate JSON field mapping
208. test(sockstat): validate JSON field mapping
209. test(linux.sockscan): validate JSON field mapping
210. test(cmdline): validate JSON field mapping
211. test(cmdscan): validate JSON field mapping
212. test(consoles): validate JSON field mapping
213. test(envars): validate JSON field mapping
214. test(privileges): validate JSON field mapping
215. test(psaux): validate JSON field mapping
216. test(bash): validate JSON field mapping
217. test(psenv): validate JSON field mapping
218. test(linux.envars): validate JSON field mapping
219. test(vadinfo): validate JSON field mapping
220. test(dlllist): validate JSON field mapping
221. test(malfind): validate JSON field mapping
222. test(elfs): validate JSON field mapping
223. test(proc_maps): validate JSON field mapping
224. test(proc.Maps): validate JSON field mapping
225. test(modules): validate JSON field mapping
226. test(modscan): validate JSON field mapping
227. test(driverscan): validate JSON field mapping
228. test(ssdt): validate JSON field mapping
229. test(lsmod): validate JSON field mapping
230. test(hidden_modules): validate JSON field mapping
231. test(check_modules): validate JSON field mapping
232. test(check_syscall): validate JSON field mapping
233. test(check_idt): validate JSON field mapping
234. test(modxview): validate JSON field mapping
235. test(filescan): validate JSON field mapping
236. test(handles): validate JSON field mapping
237. test(lsof): validate JSON field mapping
238. test(pagecache.Files): validate JSON field mapping
239. test(boottime): validate JSON field mapping
240. test(info): validate JSON field mapping
241. test(pstree): recover after damaged terminal rows
242. test(pslist): recover after damaged terminal rows
243. test(psscan): recover after damaged terminal rows
244. test(psxview): recover after damaged terminal rows
245. test(pidhashtable): recover after damaged terminal rows
246. test(netscan): recover after damaged terminal rows
247. test(netstat): recover after damaged terminal rows
248. test(connections): recover after damaged terminal rows
249. test(connscan): recover after damaged terminal rows
250. test(sockets): recover after damaged terminal rows
251. test(sockscan): recover after damaged terminal rows
252. test(linux_netstat): recover after damaged terminal rows
253. test(linux.ip.Addr): recover after damaged terminal rows
254. test(linux.ip.Link): recover after damaged terminal rows
255. test(sockstat): recover after damaged terminal rows
256. test(linux.sockscan): recover after damaged terminal rows
257. test(cmdline): recover after damaged terminal rows
258. test(cmdscan): recover after damaged terminal rows
259. test(consoles): recover after damaged terminal rows
260. test(envars): recover after damaged terminal rows
261. test(privileges): recover after damaged terminal rows
262. test(psaux): recover after damaged terminal rows
263. test(bash): recover after damaged terminal rows
264. test(psenv): recover after damaged terminal rows
265. test(linux.envars): recover after damaged terminal rows
266. test(vadinfo): recover after damaged terminal rows
267. test(dlllist): recover after damaged terminal rows
268. test(malfind): recover after damaged terminal rows
269. test(elfs): recover after damaged terminal rows
270. test(proc_maps): recover after damaged terminal rows
271. test(proc.Maps): recover after damaged terminal rows
272. test(modules): recover after damaged terminal rows
273. test(modscan): recover after damaged terminal rows
274. test(driverscan): recover after damaged terminal rows
275. test(ssdt): recover after damaged terminal rows
276. test(lsmod): recover after damaged terminal rows
277. test(hidden_modules): recover after damaged terminal rows
278. test(check_modules): recover after damaged terminal rows
279. test(check_syscall): recover after damaged terminal rows
280. test(check_idt): recover after damaged terminal rows
281. test(modxview): recover after damaged terminal rows
282. test(filescan): recover after damaged terminal rows
283. test(handles): recover after damaged terminal rows
284. test(lsof): recover after damaged terminal rows
285. test(pagecache.Files): recover after damaged terminal rows
286. test(boottime): recover after damaged terminal rows
287. test(info): recover after damaged terminal rows
288. guide: explain pstree evidence and interpretation limits
289. guide: explain pslist evidence and interpretation limits
290. guide: explain psscan evidence and interpretation limits
291. guide: explain psxview evidence and interpretation limits
292. guide: explain pidhashtable evidence and interpretation limits
293. guide: explain netscan evidence and interpretation limits
294. guide: explain netstat evidence and interpretation limits
295. guide: explain connections evidence and interpretation limits
296. guide: explain connscan evidence and interpretation limits
297. guide: explain sockets evidence and interpretation limits
298. guide: explain sockscan evidence and interpretation limits
299. guide: explain linux_netstat evidence and interpretation limits
300. guide: explain linux.ip.Addr evidence and interpretation limits
301. guide: explain linux.ip.Link evidence and interpretation limits
302. guide: explain sockstat evidence and interpretation limits
303. guide: explain linux.sockscan evidence and interpretation limits
304. guide: explain cmdline evidence and interpretation limits
305. guide: explain cmdscan evidence and interpretation limits
306. guide: explain consoles evidence and interpretation limits
307. guide: explain envars evidence and interpretation limits
308. guide: explain privileges evidence and interpretation limits
309. guide: explain psaux evidence and interpretation limits
310. guide: explain bash evidence and interpretation limits
311. guide: explain psenv evidence and interpretation limits
312. guide: explain linux.envars evidence and interpretation limits
313. guide: explain vadinfo evidence and interpretation limits
314. guide: explain dlllist evidence and interpretation limits
315. guide: explain malfind evidence and interpretation limits
316. guide: explain elfs evidence and interpretation limits
317. guide: explain proc_maps evidence and interpretation limits
318. guide: explain proc.Maps evidence and interpretation limits
319. guide: explain modules evidence and interpretation limits
320. guide: explain modscan evidence and interpretation limits
321. guide: explain driverscan evidence and interpretation limits
322. guide: explain ssdt evidence and interpretation limits
323. guide: explain lsmod evidence and interpretation limits
324. guide: explain hidden_modules evidence and interpretation limits
325. guide: explain check_modules evidence and interpretation limits
326. guide: explain check_syscall evidence and interpretation limits
327. guide: explain check_idt evidence and interpretation limits
328. guide: explain modxview evidence and interpretation limits
329. guide: explain filescan evidence and interpretation limits
330. guide: explain handles evidence and interpretation limits
331. guide: explain lsof evidence and interpretation limits
332. guide: explain pagecache.Files evidence and interpretation limits
333. guide: explain boottime evidence and interpretation limits
334. guide: explain info evidence and interpretation limits
335. test(rules): exercise scan-only leader with positive and negative controls
336. test(rules): exercise missing path with positive and negative controls
337. test(rules): exercise temporary executable with positive and negative controls
338. test(rules): exercise writable executable with positive and negative controls
339. test(rules): exercise identity conflict with positive and negative controls
340. test(rules): exercise network review with positive and negative controls
341. test(rules): exercise module discrepancy with positive and negative controls
342. test(rules): exercise time conflict with positive and negative controls
343. test(rules): exercise parent mismatch with positive and negative controls
344. test(rules): exercise privilege change with positive and negative controls
345. test(rules): exercise lookalike name with positive and negative controls
346. test(rules): exercise unusual command with positive and negative controls
347. test(rules): exercise malfind observation with positive and negative controls
348. test(rules): exercise unusual image location with positive and negative controls
349. test(rules): exercise hidden executable path with positive and negative controls
350. test(rules): exercise image name differs from path with positive and negative controls
351. test(rules): exercise listener review with positive and negative controls
352. test(rules): exercise deleted executable mapping with positive and negative controls
353. test(rules): exercise single enumeration view with positive and negative controls
354. test(rules): exercise persistence location with positive and negative controls
355. docs: document parser research and renderer boundaries
356. docs: publish the compatibility matrix
357. docs: map the storage and identity architecture
358. security: document threat boundaries and local storage
359. docs: explain offline and hosted installation
360. test: provide one command for the regression suites
361. test: validate the hosted module graph in Chromium
362. ci: verify contracts and builds without external test data
363. docs: record measured release results
364. release: publish portable build and checksum
365. release: activate modular Pages entry point
