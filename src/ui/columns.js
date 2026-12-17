'use strict'
const processColumns = {
  Status: 'status',
  PID: 'pid',
  TID: 'tid',
  PPID: 'ppid',
  Process: 'name',
  Sources: (r) => r.sources.join(', '),
  Created: 'created',
  Exit: 'exited',
  Parent: (p) => p.warnings.join(' · '),
}
const modules = {
  network: {
    Protocol: 'protocol',
    Local: 'local',
    Port: 'localPort',
    Remote: 'remote',
    'Remote port': 'remotePort',
    Scope: 'scope',
    State: 'state',
    Created: 'created',
  },
  commands: {
    'Command / value': 'command',
    Time: (r) => r.fields.CommandTime || r.fields['Command Time'],
    UID: (r) => r.fields.UID || r.fields.Uid,
  },
  memory: {
    Mapping: 'anonymous',
    Start: 'start',
    End: 'end',
    Bytes: 'size',
    Permissions: 'perms',
    Path: 'path',
  },
  kernel: {
    Module: 'module',
    'Base / handler': 'start',
    Size: 'size',
    Path: 'path',
    Visibility: 'visibility',
  },
  files: {
    Path: 'path',
    Type: 'type',
    Modified: (r) => r.fields.Modified || r.fields.ModificationTime,
    'Artifact hash': (r) => annotation(r.key).hash,
  },
}
// Limit table DOM size independently of the number of original rows.
