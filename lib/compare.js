// Keep timestamps in comparable UTC or timezone-unspecified groups.
// The least precise source sets the precision of each comparison.
function viewTime(value) {
  const m = String(value || '').trim().match(/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d):(\d\d)(?:\.(\d+))?\s*(?:(UTC|Z|GMT)?([+-]\d\d):?(\d\d)|(UTC|Z|GMT))?$/i);
  if (!m || +m[1] < 1602 || +m[4] > 23 || +m[5] > 59 || +m[6] > 59 || Math.abs(m[9]) > 23 || +m[10] > 59) return null;
  const date = Date.UTC(+m[1], +m[2]-1, +m[3], +m[4], +m[5], +m[6]);
  if (new Date(date).getUTCDate() !== +m[3] || +m[2] < 1 || +m[2] > 12) return null;
  const shift = m[9] ? (+m[9]*60 + (m[9][0] === '-' ? -1 : 1)*Number(m[10])) : 0;
  return {zoned:!!(m[9] || m[11]), seconds:date/1000 - shift*60, fraction:m[7] || ''};
}
function viewOrder(a,b) {
  if (!a || !b || a.zoned !== b.zoned) return null;
  const digits = Math.min(a.fraction.length,b.fraction.length,9);
  return a.seconds-b.seconds || Number(a.fraction.slice(0,digits))-Number(b.fraction.slice(0,digits));
}
function viewThread(r) {
  return r.tid != null && r.tid !== r.pid;
}
function compareViews(listRecords,scanRecords) {
  const groups = new Map(), all = [];
  function ingest(records,side) {
    for (const r of records) {
      const key = r.pid + (viewThread(r) ? '/'+r.tid : '');
      if (!groups.has(key)) groups.set(key, {list:[],scan:[]});
      const group = groups.get(key);
      const offset = String(r.offset || '').trim();
      const entry = {r,side,group,start:viewTime(r.created),end:viewTime(r.exited),
        offset:/^(0x[\da-f]+|\d+)$/i.test(offset) && offset.length <= 32 ? BigInt(offset) : null,
        name:/^(?:-|N\/A|unknown|\?)$/i.test(r.name) ? '' : (r.name || '')};
      all.push(entry);
      group[side].push(entry);
    }
  }
  ingest(listRecords,'list');
  ingest(scanRecords,'scan');

  function evidence(a,b) {
    const start = viewOrder(a.start,b.start), end = viewOrder(a.end,b.end);
    const conflicts = [];
    if (a.r.os && b.r.os && a.r.os !== b.r.os) conflicts.push('Different operating systems');
    const windows = a.r.os === 'Windows' || b.r.os === 'Windows';
    const name = a.name && b.name && (windows ? a.name.toLowerCase() === b.name.toLowerCase() : a.name === b.name);
    if (a.name && b.name && !name) conflicts.push('Process names differ');
    const ppid = a.r.ppid != null && b.r.ppid != null && a.r.ppid === b.r.ppid;
    if (a.r.ppid != null && b.r.ppid != null && !ppid) conflicts.push('PPIDs differ');
    if (end) conflicts.push('Exit times differ');
    if (a.r.exitState && b.r.exitState && a.r.exitState !== b.r.exitState) conflicts.push('Exit states differ');
    const comparable = a.offset && b.offset && a.r.offsetType && a.r.offsetType === b.r.offsetType;
    if (comparable && a.offset !== b.offset) conflicts.push('Offsets differ in the same address space');
    const score = (start === 0 ? 32 : 0) + (comparable && a.offset === b.offset ? 16 : 0) +
      (end === 0 ? 8 : 0) + (name ? 4 : 0) + (ppid ? 2 : 0);
    return {start,conflicts,score};
  }
  function consider(a,b,score) {
    if (a.score === undefined || a.score < score) { a.best = b; a.score = score; }
    else if (a.score === score) a.best = null;
  }
  // Pair only mutually unique best candidates. Row order never breaks ties.
  for (const {list,scan} of groups.values()) {
    if (list.length * scan.length > 16384) {
      for (const a of [...list,...scan]) a.excess = true;
      continue;
    }
    for (const a of list) for (const b of scan) {
      const {start,score} = evidence(a,b);
      if (start) { a.reused = b.reused = true; continue; }
      consider(a,b,score);
      consider(b,a,score);
    }
    for (const a of list) if (a.best?.best === a) {
      a.partner = a.best;
      a.partner.partner = a;
    }
  }
  const rows = [];
  for (const a of all) {
    if (a.side === 'scan' && a.partner) continue;
    const b = a.partner;
    const reasons = b ? evidence(a,b).conflicts : [];
    const list = a.side === 'list' ? a.r : null;
    const scan = a.side === 'scan' ? a.r : b?.r || null;
    const sources = b ? [a,b] : [a];
    if (a.excess) reasons.push('Too many duplicate candidates to compare reliably');
    else if (!b && a.score !== undefined) reasons.push('Ambiguous duplicate pairing');
    if (sources.some(x => viewOrder(x.end,x.start) < 0)) reasons.push('Exit precedes creation');
    let status = reasons.length ? 'Inconsistent' : b ? 'Visible' : list ? 'List-only' : 'Scan-only';
    if (sources.some(x => x.end || /^EXIT_(DEAD|ZOMBIE|TRACE)$/.test(x.r.exitState))) {
      status = 'Terminated';
      reasons.push('Exit time or exit state indicates termination');
    }
    if (a.reused || b?.reused) reasons.push('Different creation times for this PID indicate possible PID reuse');
    if (a.group.list.length > 1 || a.group.scan.length > 1) reasons.push('Repeated ID in a source');
    if (viewThread(a.r)) reasons.push('Thread matched separately by PID and TID');
    if (b && a.r.offset && b.r.offset && (!a.r.offsetType || a.r.offsetType !== b.r.offsetType))
      reasons.push('Offsets belong to different or unspecified address spaces');
    if (b && (!a.name || !b.name || a.r.ppid == null || b.r.ppid == null || !a.start || !b.start))
      reasons.push('Some identifying metadata is unavailable');
    if (!reasons.length) reasons.push(b ? 'Present in both views' : list ? 'No matching PsScan record' : 'No matching PsList record');
    rows.push({list,scan,status,reasons});
  }
  return rows;
}

function comparisonTree(rows) {
  const warnings = [], byPID = new Map(), times = [];
  function warn(n,msg) {
    warnings.push('Row ' + (n.id+1) + ' · ' + msg);
    n.warnings.push(msg);
  }
  const nodes = rows.map(({list,scan,status,reasons},id) => {
    const r = list || scan;
    const conflict = list?.ppid != null && scan?.ppid != null && list.ppid !== scan.ppid;
    const ppid = conflict ? null : list?.ppid ?? scan?.ppid ?? null;
    const n = {id,row:id+1,pid:r.pid,ppid,name:list?.name || scan?.name || '(unknown)',parent:null,children:[],warnings:[],
      fields:{Status:status,Reason:reasons.join(' · ')}};
    if (r.tid != null) n.fields.TID = r.tid;
    if (conflict) warn(n,'Conflicting PPIDs');
    if (!viewThread(r)) {
      if (!byPID.has(r.pid)) byPID.set(r.pid,[]);
      byPID.get(r.pid).push(id);
    }
    times.push({start:viewTime(list?.created) || viewTime(scan?.created),end:viewTime(list?.exited) || viewTime(scan?.exited)});
    return n;
  });
  for (const n of nodes) {
    if (n.ppid == null || n.ppid === 0) continue;
    const ids = byPID.get(n.ppid);
    if (!ids) { warn(n,'Missing parent PID '+n.ppid); continue; }
    if (ids.length > 128) { warn(n,'Ambiguous parent PID '+n.ppid); continue; }
    const born = times[n.id].start;
    const valid = ids.filter(id => id !== n.id && !(viewOrder(times[id].start,born) > 0 || viewOrder(times[id].end,born) < 0));
    if (valid.length === 1) n.parent = valid[0];
    else warn(n,(valid.length ? 'Ambiguous parent PID ' : 'No compatible parent PID ')+n.ppid);
  }
  const state = new Uint8Array(nodes.length);
  for (const n of nodes) {
    if (state[n.id]) continue;
    const path = [];
    let i = n.id;
    while (i !== null && !state[i]) {
      path.push(i);
      state[i] = 1;
      i = nodes[i].parent;
    }
    if (i !== null && state[i] === 1) for (const id of path.slice(path.indexOf(i))) {
      nodes[id].parent = null;
      warn(nodes[id],'Cyclic parent relationship removed');
    }
    for (const id of path) state[id] = 2;
  }
  for (const n of nodes) if (n.parent !== null) nodes[n.parent].children.push(n.id);
  return {format:'Cross-view',nodes,warnings};
}
