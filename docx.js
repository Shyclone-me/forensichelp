'use strict'
// Minimal Open XML package. Only fixed relationships to embedded images are allowed.
function makeDocx({ data, diagrams }) {
  const { zipSync, strToU8 } = localTools
  const xml = (s) =>
    String(s ?? '')
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '�')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
  const doc = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const pkg = 'http://schemas.openxmlformats.org/package/2006/relationships'
  const rels = (rows) =>
    strToU8(
      '<Relationships xmlns="' +
        pkg +
        '">' +
        rows
          .map(
            ([id, type, path]) =>
              '<Relationship Id="' + id + '" Type="' + doc + '/' + type + '" Target="' + path + '"/>',
          )
          .join('') +
        '</Relationships>',
    )
  const files = {
    '[Content_Types].xml': strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    '_rels/.rels': rels([['main', 'officeDocument', 'word/document.xml']]),
  }
  function run(text, bold = false, color = '22314A', size = 20) {
    return `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${bold ? '<w:b/>' : ''}<w:color w:val="${color}"/><w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${xml(text).replace(/\r\n?|\n/g, '</w:t><w:br/><w:t xml:space="preserve">')}</w:t></w:r>`
  }
  const heading = (text, size = 30) =>
    '<w:p><w:pPr><w:keepNext/><w:spacing w:before="290" w:after="110"/></w:pPr>' +
    run(text, true, '5034A3', size) +
    '</w:p>'
  const body = [
    heading('SHY   /   MEMORY FORENSICS', 22),
    heading('Investigation report', 42),
    '<w:p>' + run(new Date().toISOString() + '     •     Local analysis', false, '586686') + '</w:p>',
  ]
  for (const section of data) {
    body.push(heading(section.name + '   /   ' + section.rows.length))
    section.rows.forEach((r, i) => {
      if (section.rows.length > 1) body.push(heading('Record ' + (i + 1), 20))
      for (const [k, v] of Object.entries(r))
        if (v != null && v !== '')
          body.push(
            '<w:p><w:pPr><w:spacing w:after="55"/></w:pPr>' +
              run(k + '     ', true, '405C88') +
              run(v) +
              '</w:p>',
          )
    })
  }
  const relationships = []
  diagrams.forEach(({ name, png, width, height }, i) => {
    const id = 'chart' + i,
      scale = Math.min(5750000 / width, 7800000 / height)
    const dims = 'cx="' + Math.round(width * scale) + '" cy="' + Math.round(height * scale) + '"'
    files['word/media/' + id + '.png'] = png
    relationships.push([id, 'image', 'media/' + id + '.png'])
    body.push(
      heading(name),
      `<w:p><w:r><w:drawing><wp:inline><wp:extent ${dims}/><wp:docPr id="${i + 1}" name="${id}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${i + 1}" name="${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${dims}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`,
    )
  })
  files['word/_rels/document.xml.rels'] = rels(relationships)
  files['word/document.xml'] = strToU8(
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${doc}" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/></w:sectPr></w:body></w:document>`,
  )
  return zipSync(files, { level: 5 })
}
