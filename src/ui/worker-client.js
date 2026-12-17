'use strict'
const worker = new Worker(workerSource),
  pending = new Map()
worker.onmessage = ({ data: { id, result, error } }) => {
  const p = pending.get(id)
  pending.delete(id)
  if (error) p.reject(Error(error))
  else p.resolve(result)
}
worker.onerror = (e) => {
  for (const p of pending.values()) p.reject(Error(e.message))
  pending.clear()
  notice('Processing worker unavailable. Open the portable HTML in a recent Chromium browser.')
}
function job(type, data) {
  return new Promise((resolve, reject) => {
    const id = ++serial
    pending.set(id, { resolve, reject })
    worker.postMessage({ id, type, data })
  })
}
