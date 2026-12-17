'use strict'
onmessage = async ({ data: { id, type, data } }) => {
  try {
    let result
    if (type === 'diff') result = diffRecords(data)
    else if (type === 'indicators') result = derive(data, []).indicators
    else if (type === 'derive') result = derive(...data)
    else if (type === 'docx') {
      result = await makeDocx(data)
    } else result = await readSource(data.blob || new Blob([data.bytes]), data.meta || {}, type === 'parse')
    postMessage({ id, result })
  } catch (err) {
    postMessage({ id, error: String(err) })
  }
}
