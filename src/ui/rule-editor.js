'use strict'
function rulePage() {
  view.innerHTML =
    '<p>Rules produce review leads. Confirmation records an investigator decision. Rules use literal text conditions and run only within this case.</p><div class="row bar">' +
    btn('Create rule', 'newRule', true) +
    select(
      'Configure rule',
      'ruleList',
      C.rules.map((r, i) => [i, (r.enabled ? '● ' : '○ ') + r.name]),
    ) +
    btn('Edit', 'editRule') +
    '</div><div id="grid"></div>'
  function edit(i) {
    const r = C.rules[i] || {
      id: uuid(),
      name: '',
      terms: '',
      enabled: true,
      contains: '',
      severity: 'medium',
      confidence: 'low',
      why: 'Matched a custom literal.',
      benign: 'Legitimate matching text',
      next: 'Inspect the source record.',
    }
    const custom = !presets.some((x) => x.id === r.id)
    dialog(
      'Configure detection',
      field('Name', 'rn', r.name) +
        '<label><input type="checkbox" id="enabled" ' +
        (r.enabled ? 'checked' : '') +
        '> Enabled</label>' +
        select('Severity', 'sev', ['low', 'medium', 'high'], r.severity) +
        select('Confidence', 'conf', ['low', 'medium', 'high'], r.confidence) +
        (custom || r.terms
          ? field(
              'Alternatives, comma separated · ' +
                (r.id === 'r8' ? 'parent>child' : r.id === 'r5' ? 'ports or addresses' : 'text'),
              'terms',
              r.terms,
            )
          : '') +
        field('Additional required text in source row', 'contains', r.contains) +
        field('Explanation', 'why', r.why) +
        field('Legitimate explanations', 'benign', r.benign) +
        field('Suggested follow-up', 'follow', r.next) +
        btn('Save and evaluate', 'saveRule', true),
    )
    $('saveRule').onclick = async () => {
      if (!value('rn') || ($('terms') && !value('terms')))
        return notice('Name and alternatives are required.')
      C.rules[i] = {
        ...r,
        name: value('rn'),
        enabled: $('enabled').checked,
        severity: value('sev'),
        confidence: value('conf'),
        terms: $('terms') ? value('terms') : '',
        contains: value('contains'),
        why: value('why'),
        benign: value('benign'),
        next: value('follow'),
      }
      await persist('Changed detection rule', C.rules[i].id)
      await refresh(11)
    }
  }
  $('newRule').onclick = () => edit(C.rules.length)
  $('editRule').onclick = () => edit(+value('ruleList'))
  findingTable(D.findings)
}
