// All parent/child references are row indices. PIDs are evidence, not unique IDs.
function parseEvidence(text) {
  const nodes = [], warnings = [], byPID = new Map(), stack = [], labels = new Set();
  const WIN2 = 'Volatility 2 · Windows', LIN2 = 'Volatility 2 · Linux';
  const WIN3 = 'Volatility 3 · Windows', LIN3 = 'Volatility 3 · Linux';
  const key = value => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
  const isName = k => ['name','comm','imagefilename','process','processname'].includes(k);
  const number = s => /^\d+$/.test(s) && Number.isSafeInteger(+s) ? +s : null;
  const scalar = v => ['string','number','boolean'].includes(typeof v) ? String(v).trim() : '';
  const notice = (n, msg) => {
    n.warnings.push(msg);
    warnings.push('Row ' + n.row + ' · ' + msg);
  };
  function skip(row, reason = 'Malformed process row') {
    warnings.push('Row ' + row + ' · ' + reason + ' (skipped)');
    stack.length = 0;
  }
  function add(row, label, name, pid, ppid, fields, depth, nested) {
    name = scalar(name);
    pid = number(scalar(pid));
    const parentText = scalar(ppid);
    const parentPID = number(parentText);
    if (pid === null || !name || name === '-' || name === 'N/A') return skip(row);
    if (label) labels.add(label);
    const n = {id:nodes.length, row, pid, ppid:parentPID, name, fields, parent:null, children:[], warnings:[]};
    nodes.push(n);
    if (!byPID.has(pid)) byPID.set(pid, []);
    const tidKey = Object.keys(fields).find(k=>key(k)==='tid');
    if (tidKey === undefined || number(fields[tidKey]) === pid) byPID.get(pid).push(n.id);
    const implied = nested ?? (depth > 0 ? stack[depth - 1] : undefined);
    if (ppid != null && parentPID === null) {
      notice(n, 'Invalid or unavailable PPID');
    } else if (parentPID === null && implied !== undefined) {
      n.parent = implied;
      n.ppid = nodes[implied].pid;
      fields['Parent source'] = nested !== undefined ? 'JSON nesting' : 'Indentation';
    } else if (parentPID === null && depth > 0) {
      notice(n, 'Missing parent at preceding indentation level');
    } else if (nested !== undefined && nodes[nested].pid !== parentPID) {
      notice(n, 'PPID conflicts with JSON nesting');
    }
    // Never allocate sparse arrays from arbitrary TreeDepth values.
    if (depth != null && depth <= stack.length) {
      stack.length = depth;
      stack.push(n.id);
    } else stack.length = 0;
    return n.id;
  }

  function record(row, headers, values, nested, indent) {
    if (headers.length > 256) return skip(row, 'Unexpected column count');
    const fields = Object.create(null);
    let name, pid, ppid, depth = indent, label;
    const keys = headers.map(key);
    if (keys.includes('imagefilename')) label = WIN3;
    else if (keys.includes('comm') || keys.includes('tid')) label = LIN3;
    else if (keys.includes('uid') || keys.includes('euid')) label = LIN2;
    else if (keys.includes('thds') || keys.includes('hnds')) label = WIN2;
    for (let i = 0; i < headers.length; i++) {
      const k = keys[i], v = values[i];
      if (isName(k)) name = v;
      else if (k === 'pid') pid = v;
      else if (k === 'ppid' || k === 'parentpid') ppid = v ?? '';
      else if (k === 'treedepth' || k === 'depth') depth = number(scalar(v));
      else if (scalar(v)) fields[headers[i]] = scalar(v);
    }
    if (label === LIN2 && ppid === undefined && typeof name === 'string') {
      depth = name.match(/^\.*/)[0].length;
      name = name.slice(depth);
    }
    return add(row, label, name, pid, ppid, fields, depth, nested);
  }

  function json(input) {
    let data;
    try {
      data = JSON.parse(input, (_, v, ctx) =>
        typeof v === 'number' && !Number.isSafeInteger(v) && ctx?.source ? ctx.source : v);
    } catch {
      warnings.push('Invalid JSON');
      return;
    }
    if (Array.isArray(data?.columns) && Array.isArray(data.rows)) {
      const headers = data.columns.map(scalar);
      data.rows.forEach((r, i) => Array.isArray(r) ? record(i+1, headers, r) : skip(i+1));
      return;
    }
    const todo = [];
    function push(list, parent) {
      for (let i = list.length - 1; i >= 0; i--) todo.push([list[i],parent]);
    }
    push(Array.isArray(data) ? data : [data]);
    let row = 0;
    while (todo.length) {
      const [obj, parent] = todo.pop();
      row++;
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) { skip(row); continue; }
      const headers = Object.keys(obj);
      const id = record(row, headers, headers.map(h => obj[h]), parent);
      const children = obj.__children ?? obj.children;
      if (Array.isArray(children)) push(children, id);
    }
  }

  // RFC 4180 quoting, including commas and embedded newlines.
  function csv(lines, start) {
    const cells = [];
    let cell = '', quoted = false, closed = false;
    for (let j = start; j < lines.length; j++) {
      const line = lines[j];
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (quoted) {
          if (c !== '"') cell += c;
          else if (line[i+1] === '"') { cell += '"'; i++; }
          else { quoted = false; closed = true; }
        } else if (c === ',') {
          cells.push(cell.trim()); cell = ''; closed = false;
        } else if (closed && !/\s/.test(c)) return [[], j];
        else if (c === '"' && !cell) quoted = true;
        else cell += c;
      }
      if (!quoted) { cells.push(cell.trim()); return [cells, j]; }
      cell += '\n';
    }
    return [[], lines.length - 1];
  }

  function terminal(lines) {
    let headers, separator, mode, last;
    for (let i = 0; i < lines.length; i++) {
      const row = i+1, line = lines[i].trim();
      if (!line || /^[-=+\s]+$/.test(line)) continue;
      if (/^(Volatility (?:3|Foundation|Framework)|Progress:|INFO\s+volatility|WARNING\s+volatility)/i.test(line)) continue;
      const verbose = line.match(/^(audit|cmd|path):\s*(.*)$/i);
      if (verbose && last !== undefined) {
        nodes[last].fields[verbose[1]] = verbose[2];
        continue;
      }
      last = undefined;
      if (/\bpid\b/i.test(line)) {
        const sep = line.startsWith('|') ? '|' : line.includes('\t') ? '\t' : line.includes(',') ? ',' : '';
        const titles = sep === ',' ? csv([line], 0)[0] : sep === '|' ? line.slice(1).split('|') : sep ? line.split(sep) :
          line.replace(/offset\s+\(([vp])\)/ig,'Offset($1)').split(/\s+/);
        const keys = titles.map(key);
        if (keys.includes('pid') && keys.some(isName)) {
          if (titles.length > 256) { skip(row, 'Unexpected column count'); return; }
          headers = titles.map(h=>h.trim());
          separator = sep;
          mode = keys.includes('uid') ? LIN2 : keys.includes('thds') ? WIN2 :
            keys.includes('comm') || keys.includes('tid') ? LIN3 :
            keys.includes('imagefilename') ? WIN3 : '';
          stack.length = 0;
          continue;
        }
      }
      if (separator === ',') {
        const [cells,end] = csv(lines,i);
        i = end;
        if (cells.length !== headers.length) skip(row, 'Invalid CSV field count or quoting');
        else record(row, headers, headers[0] === 'TreeDepth' ? cells.map(v=>v.replaceAll('\\\\','\\')) : cells);
        continue;
      }
      const stars = line.match(/^\*+/)?.[0].length || 0;
      if (separator === '|') {
        const cells = line.split('|').slice(1).map(v=>v.trim());
        if (cells.length !== headers.length) skip(row);
        else record(row, headers, cells, undefined, Math.max(0,stars-1));
        continue;
      }
      const body = line.slice(stars).trimStart();
      // Volatility 2 Windows renders the offset and name in a single column.
      const offsetName = body.match(/^\.*\s*(0x[\da-f]+):\s*(.*)$/i);
      if (offsetName) {
        const parts = offsetName[2].split(/\s+/);
        const first = parts.findIndex((s,j) => j > 0 && /^\d+$/.test(s));
        if (first < 1 || parts.length < first+2 || /^(?:\?+|-|n\/a)$/i.test(parts[first-1])) { skip(row); continue; }
        const [pid,ppid,Thds,Hnds,...time] = parts.slice(first);
        const fields = {Offset:offsetName[1]};
        if (Thds) fields.Thds = Thds;
        if (Hnds) fields.Hnds = Hnds;
        if (time.length) fields.Time = time.join(' ');
        last = add(row,WIN2,parts.slice(0,first).join(' '),pid,ppid,fields);
        continue;
      }
      if (separator === '\t' && lines[i].includes('\t')) {
        const tabRow = lines[i].replace(/^ *\*+ *\t?/, '');
        record(row, headers, tabRow.split('\t').map(s=>s.trim()), undefined, stars);
        continue;
      }
      const cells = body.split(/\s+/);
      if (mode === LIN2 && !headers.map(key).includes('ppid') ||
          !headers && !/^\d|^0x/i.test(body) && /^\.*\S+\s+\d+(?:\s+\d+)?$/.test(body)) {
        const uid = cells.length > 2 && number(cells.at(-2)) !== null ? cells.pop() : '';
        const pid = cells.pop(), name = cells.join(' '), depth = name.match(/^\.*/)[0].length;
        add(row, LIN2, name.slice(depth), pid, undefined, uid ? {Uid:uid} : {}, depth);
        continue;
      }
      if (mode === LIN3 || !headers && /^0x[\da-f]+$/i.test(cells[0])) {
        const titles = headers || (number(cells[3]) !== null ?
          ['Offset','PID','TID','PPID','COMM'] : ['Offset','PID','PPID','COMM']);
        const k = titles.findIndex(h=>isName(key(h)));
        if (k === titles.length-1) cells.splice(k, cells.length, cells.slice(k).join(' '));
        record(row, titles, cells, undefined, stars);
        continue;
      }
      if (mode === WIN3 || !headers && number(cells[0]) !== null) {
        const titles = headers || ['PID','PPID','ImageFileName','Offset','Threads','Handles','SessionId','Wow64','CreateTime','ExitTime','Audit','Cmd','Path'];
        const idx = cells.findIndex((s,j) => j >= 3 && /^0x[\da-f]+$/i.test(s));
        if (idx > 3 && key(titles[2]) === 'imagefilename' && key(titles[3]).startsWith('offset'))
          cells.splice(2,idx-2,cells.slice(2,idx).join(' '));
        // Whitespace loses column boundaries in commands and paths.
        const t = titles.findIndex(h=>key(h)==='createtime');
        if (t >= 0 && cells.length > t) {
          record(row, [...titles.slice(0,t),'Time and trailing columns'], [...cells.slice(0,t),cells.slice(t).join(' ')], undefined, stars);
        } else record(row,titles,cells,undefined,stars);
        continue;
      }
      if (headers) record(row,headers,cells,undefined,stars);
      else skip(row);
    }
  }
  const input = String(text).replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'');
  const payload = input.trim().replace(/^(?:Volatility (?:3|Foundation|Framework)|Progress:)[^\n]*\n\s*/i,'');
  if (/^(?:\[\s*(?:\{|\]|$)|\{)/.test(payload)) json(payload);
  else terminal(input.split(/\r\n?|\n/));

  for (const n of nodes) {
    if (byPID.get(n.pid).length > 1) notice(n, 'Duplicate PID ' + n.pid);
    if (n.parent !== null || n.ppid === null || n.ppid === 0) continue;
    const candidates = byPID.get(n.ppid);
    if (!candidates?.length) notice(n, 'Missing parent PID ' + n.ppid);
    else if (candidates.length > 1) notice(n, 'Ambiguous parent PID ' + n.ppid);
    else n.parent = candidates[0];
  }
  // Each node has at most one parent. Detach every edge in each cycle.
  const state = new Uint8Array(nodes.length);
  for (const n of nodes) {
    if (state[n.id]) continue;
    const path = [];
    let id = n.id;
    while (id !== null && !state[id]) {
      path.push(id);
      state[id] = 1;
      id = nodes[id].parent;
    }
    if (id !== null && state[id] === 1) {
      for (let j = path.indexOf(id); j < path.length; j++) {
        const member = nodes[path[j]];
        member.parent = null;
        notice(member, 'Cyclic parent relationship removed');
      }
    }
    for (const seen of path) state[seen] = 2;
  }
  for (const n of nodes) if (n.parent !== null) nodes[n.parent].children.push(n.id);
  return {format:labels.size === 1 ? [...labels][0] : nodes.length ? 'Process table' : 'Unknown',nodes,warnings};
}
