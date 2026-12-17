'use strict'
function fresh(name) {
  return {
    id: uuid(),
    name,
    description: '',
    investigator: '',
    objectives: '',
    conclusions: '',
    method: '',
    checklist: '',
    manual: '',
    archived: false,
    storageVersion: 2,
    fixture: false,
    audit: [],
    captures: [{ id: uuid(), name: 'Capture 1', machine: 'Machine 1' }],
    files: [],
    annotations: {},
    events: [],
    rules: structuredClone(presets),
    iocs: [],
  }
}
