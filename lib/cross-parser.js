// Flat pslist / psscan tables. Keep every valid observation, including duplicates.
function parseView(text) {
  const records = [], warnings = [], labels = new Set();
  const key = v => String(v).toLowerCase().replace(/[^a-z0-9]/g, '');
  const scalar = v => ['string','number','boolean'].includes(typeof v) ? String(v).trim() : '';
  const optional = s => /^(?:-|n\/a|none|null|\?+)$/i.test(s) ? '' : s;
  const id = s => /^\d+$/.test(s) && Number.isSafeInteger(+s) ? +s : null;
  const names = ['imagefilename','name','comm','processname','process'];
  const createdKeys = ['createtime','creationtime','timecreated','start','starttime','created'];
  const exitedKeys = ['exittime','timeexited','exit','exited','endtime'];
  const offsetKeys = ['offsetv','offsetp','offset','virtualoffset','physicaloffset'];
  const warn = (n, message) => warnings.push('Row ' + n + ' · ' + message);
  const skip = n => warn(n, 'Malformed process row (skipped)');
  function schema(headers) {
    const keys = headers.map(key);
    const has = k => keys.includes(k);
    const os = has('comm') || has('tid') || has('uid') || has('dtb') ? 'Linux' :
      has('imagefilename') || has('thds') || has('pdb') || has('wow64') ? 'Windows' : '';
    const version = has('imagefilename') || has('comm') || has('tid') ? 3 :
      has('thds') || has('pdb') || has('dtb') || has('uid') ? 2 : 0;
    const label = version && os ? 'Volatility ' + version + ' · ' + os : 'Process table';
    return {headers, keys, os, label};
  }
  function record(n, s, cells, raw) {
    const {headers, keys, os, label} = s;
    if (headers.length > 256 || !Array.isArray(cells)) return skip(n);
    const fields = Object.create(null), values = Object.create(null);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!k || k === 'children') continue;
      if (Object.hasOwn(values,k)) return warn(n,'Duplicate column (skipped)');
      fields[headers[i]] = values[k] = scalar(cells[i]);
    }
    const pick = list => optional(values[list.find(k => Object.hasOwn(values,k))] || '');
    const pid = id(values.pid), name = pick(names);
    if (pid === null || !name) return skip(n);
    const parent = pick(['ppid','parentpid']), thread = pick(['tid']);
    const ppid = id(parent), tid = id(thread);
    if (parent && ppid === null) warn(n,'Invalid PPID');
    if (thread && tid === null) return warn(n,'Invalid TID (skipped)');
    const offsetKey = offsetKeys.find(k => values[k]);
    const offsetType = ['offsetv','virtualoffset'].includes(offsetKey) ? 'V' :
      ['offsetp','physicaloffset'].includes(offsetKey) ? 'P' : '';
    let offset = optional(values[offsetKey] || '');
    if (offset && !/^(?:0x[0-9a-f]+|\d+)$/i.test(offset)) {
      warn(n,'Invalid offset ignored');
      offset = '';
    }
    labels.add(label);
    records.push({pid, ppid, tid, name, os, offset, offsetType, raw, fields, row:n,
      created:pick(createdKeys), exited:pick(exitedKeys), exitState:pick(['exitstate'])});
  }

  function json(payload) {
    // Preserve 64-bit address tokens even in engines without JSON.parse reviver context.
    let data;
    try {
      data = JSON.parse(payload.replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
        token => /^\d{16,}$/.test(token) ? '"' + token + '"' : token));
    } catch { warnings.push('Invalid JSON'); return; }
    if (Array.isArray(data?.columns) && Array.isArray(data.rows)) {
      const s = schema(data.columns.map(scalar));
      data.rows.forEach((row,i) => record(i+1,s,row,JSON.stringify(row)));
      return;
    }
    const rows = Array.isArray(data) ? data : [data];
    rows.forEach((obj,i) => {
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return skip(i+1);
      const headers = Object.keys(obj);
      record(i+1, schema(headers), Object.values(obj), JSON.stringify(obj));
    });
  }

  function csv(lines,start) {
    const cells = [];
    let quoted = false, closed = false, cell = '';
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
        } else if (c === '"' && !cell) quoted = true;
        else if (closed && !/\s/.test(c)) return [[],j];
        else cell += c;
      }
      if (!quoted) return [[...cells,cell.trim()],j];
      cell += '\n';
    }
    return [[],lines.length-1];
  }

  function whitespace(s,line) {
    // Keep date, time and zone together before joining fragments of a process name.
    const parts = line.match(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?: ?(?:UTC|GMT))?(?:Z|[+-]\d\d:?\d\d)?|\S+/gi) || [];
    const k = s.keys, start = k.findIndex(v => names.includes(v));
    const next = k[start+1];
    let end = start+1;
    if (!next) end = parts.length;
    else if (offsetKeys.includes(next)) {
      const pos = parts.findIndex((v,i) => i > start && /^0x[\da-f]+$/i.test(v));
      if (pos > start) end = pos;
    } else if (next === 'pid') {
      const time = k.findIndex(v => createdKeys.includes(v));
      const firstDate = parts.findIndex(v => /^\d{4}-\d\d-\d\d/.test(v));
      if (firstDate >= time && time > start) end += firstDate - time;
      else if (time === -1) end += Math.max(0,parts.length-k.length);
    } else if (next === 'uid' || next === 'exitstate') {
      end += Math.max(0,parts.length-k.length);
    }
    if (end > start+1) parts.splice(start,end-start,parts.slice(start,end).join(' '));
    // Volatility 2 can render a blank 30-character Start column before Exit.
    const t = k.findIndex(v => createdKeys.includes(v));
    if (t >= 0 && exitedKeys.includes(k[t+1]) && parts.length === t+1 &&
        / {30,}\d{4}-\d\d-\d\d/.test(line)) parts.splice(t,0,'');
    if (k.at(-1) === 'fileoutput' && parts.length > k.length)
      parts.splice(k.length-1,parts.length,parts.slice(k.length-1).join(' '));
    return parts;
  }

  function terminal(lines) {
    let s, sep;
    for (let i = 0; i < lines.length; i++) {
      const n = i+1, line = lines[i].trim();
      if (!line || /^[-=+|\s]+$/.test(line) || /^(Volatility (?:3|Foundation|Framework)|Progress:|INFO\s+volatility|WARNING\s+volatility)/i.test(line)) continue;
      if (/\bpid\b/i.test(line)) {
        const delimiter = line.includes('\t') ? '\t' : line.includes(',') ? ',' : line.includes('|') ? '|' : '';
        const titles = delimiter === ',' ? csv([line],0)[0] : delimiter ?
          line.replace(/^\||\|$/g,'').split(delimiter).map(v => v.trim()) :
          line.replace(/offset\s+\(([vp])\)/ig,'Offset($1)')
            .replace(/\b(Time +(?:created|exited)|(?:Start|Creation|Create|Exit) +Time|File +output)\b/ig,m => m.replace(/ +/g,''))
            .split(/\s+/);
        const candidate = schema(titles);
        if (candidate.keys.includes('pid') && candidate.keys.some(k => names.includes(k))) {
          sep = delimiter; s = candidate; continue;
        }
      }
      if (!s) { warn(n,'Expected a process table header (skipped)'); continue; }
      let cells, raw = lines[i];
      if (sep === ',') {
        [cells,i] = csv(lines,i);
        raw = lines.slice(n-1,i+1).join('\n');
        if (s.keys[0] === 'treedepth') cells = cells.map(v => v.replaceAll('\\\\','\\'));
      } else if (sep === '|') cells = line.replace(/^\||\|$/g,'').split('|');
      else if (sep) cells = raw.replace(/^\s*\*+\s*/,'').split(sep);
      else cells = whitespace(s,line.replace(/^\*+\s*/,''));
      if (sep && cells.length !== s.keys.length || !sep && cells.length > s.keys.length) skip(n);
      else record(n,s,cells,raw);
    }
  }
  const input = String(text).replace(/^\uFEFF/,'').replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'');
  const payload = input.trim().replace(/^(?:Volatility (?:3|Foundation|Framework)|Progress:)[^\n]*\n\s*/i,'');
  if (/^[{[]/.test(payload)) json(payload);
  else terminal(input.split(/\r\n?|\n/));
  return {format:labels.size === 1 ? [...labels][0] : records.length ? 'Process table' : 'Unknown',records,warnings};
}
