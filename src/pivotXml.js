// ExcelJS pivot table nahi banata, isliye bani hui xlsx mein asli Excel pivot table ke parts jodte hain.
// Pivot "refreshOnLoad" hai: Excel / Google Sheets file kholte hi isse Bucketed Data se khud bhar dete hain.
import JSZip from 'jszip'

const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const REL = 'http://schemas.openxmlformats.org/package/2006/relationships'
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const letter = (n) => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26) } return s }
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const rels = (items) => `${XML}<Relationships xmlns="${REL}">${items.map(([id, type, target]) => `<Relationship Id="${id}" Type="${R}/${type}" Target="${target}"/>`).join('')}</Relationships>`

export async function addPivot(buf, o) {
  const zip = await JSZip.loadAsync(buf)
  const read = (p) => zip.file(p).async('string')
  let wb = await read('xl/workbook.xml')
  let wbRels = await read('xl/_rels/workbook.xml.rels')
  let types = await read('[Content_Types].xml')

  // Summary sheet ki file dhundo
  const sheetTag = wb.match(new RegExp(`<sheet\\b[^>]*name="${esc(o.summarySheet)}"[^>]*>`))?.[0]
  const rid = sheetTag?.match(/r:id="([^"]+)"/)?.[1]
  const relTag = wbRels.match(new RegExp(`<Relationship\\b[^>]*Id="${rid}"[^>]*>`))?.[0]
  const target = relTag?.match(/Target="([^"]+)"/)?.[1]
  if (!target) throw new Error('Summary sheet nahi mili')
  const sheetFile = target.replace(/^\/?(xl\/)?/, '')
  const sheetRelsPath = `xl/worksheets/_rels/${sheetFile.split('/').pop()}.rels`

  const K = o.headers.length
  const ref = `A1:${letter(K)}${o.rowCount + 1}`

  zip.file('xl/pivotCache/pivotCacheDefinition1.xml',
    `${XML}<pivotCacheDefinition xmlns="${NS}" xmlns:r="${R}" r:id="rId1" refreshOnLoad="1" refreshedBy="Trip Report" refreshedDate="46000" createdVersion="6" refreshedVersion="6" minRefreshableVersion="3" recordCount="0">` +
    `<cacheSource type="worksheet"><worksheetSource ref="${ref}" sheet="${esc(o.sourceSheet)}"/></cacheSource>` +
    `<cacheFields count="${K}">${o.headers.map((h) => `<cacheField name="${esc(h)}" numFmtId="0"><sharedItems/></cacheField>`).join('')}</cacheFields></pivotCacheDefinition>`)
  zip.file('xl/pivotCache/pivotCacheRecords1.xml', `${XML}<pivotCacheRecords xmlns="${NS}" xmlns:r="${R}" count="0"/>`)
  zip.file('xl/pivotCache/_rels/pivotCacheDefinition1.xml.rels', rels([['rId1', 'pivotCacheRecords', 'pivotCacheRecords1.xml']]))

  const field = (i) => {
    const base = 'compact="0" outline="0" showAll="0"'
    if (i === o.plant) return `<pivotField axis="axisRow" ${base} sortType="ascending" defaultSubtotal="0"/>`
    if (i === o.block) return `<pivotField axis="axisRow" ${base} sortType="ascending" defaultSubtotal="0"/>`
    if (i === o.bucket) return `<pivotField axis="axisCol" ${base} sortType="ascending"><items count="1"><item t="default"/></items></pivotField>`
    if (i === o.value) return `<pivotField dataField="1" ${base}/>`
    return `<pivotField ${base}/>`
  }
  zip.file('xl/pivotTables/pivotTable1.xml',
    `${XML}<pivotTableDefinition xmlns="${NS}" name="PlantBlockPivot" cacheId="1" applyNumberFormats="0" applyBorderFormats="0" applyFontFormats="0" applyPatternFormats="0" applyAlignmentFormats="0" applyWidthHeightFormats="1" dataCaption="Values" updatedVersion="6" minRefreshableVersion="3" useAutoFormatting="1" itemPrintTitles="1" createdVersion="6" indent="0" compact="0" compactData="0" outline="1" outlineData="1" gridDropZones="1" multipleFieldFilters="0">` +
    `<location ref="A1:C3" firstHeaderRow="1" firstDataRow="2" firstDataCol="2"/>` +
    `<pivotFields count="${K}">${o.headers.map((_, i) => field(i)).join('')}</pivotFields>` +
    `<rowFields count="2"><field x="${o.plant}"/><field x="${o.block}"/></rowFields>` +
    `<colFields count="1"><field x="${o.bucket}"/></colFields>` +
    `<dataFields count="1"><dataField name="Trip Count" fld="${o.value}" subtotal="count" baseField="0" baseItem="0"/></dataFields>` +
    `<pivotTableStyleInfo name="PivotStyleMedium9" showRowHeaders="1" showColHeaders="1" showRowStripes="0" showColStripes="0" showLastColumn="1"/></pivotTableDefinition>`)
  zip.file('xl/pivotTables/_rels/pivotTable1.xml.rels', rels([['rId1', 'pivotCacheDefinition', '../pivotCache/pivotCacheDefinition1.xml']]))

  const pivotRel = ['rIdPivot1', 'pivotTable', '../pivotTables/pivotTable1.xml']
  if (zip.file(sheetRelsPath)) {
    const cur = await read(sheetRelsPath)
    zip.file(sheetRelsPath, cur.replace('</Relationships>', `<Relationship Id="rIdPivot1" Type="${R}/pivotTable" Target="${pivotRel[2]}"/></Relationships>`))
  } else zip.file(sheetRelsPath, rels([pivotRel]))

  wbRels = wbRels.replace('</Relationships>', `<Relationship Id="rIdPivotCache1" Type="${R}/pivotCacheDefinition" Target="pivotCache/pivotCacheDefinition1.xml"/></Relationships>`)
  wb = wb.replace('</workbook>', '<pivotCaches><pivotCache cacheId="1" r:id="rIdPivotCache1"/></pivotCaches></workbook>')
  const ct = (part, type) => `<Override PartName="${part}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${type}+xml"/>`
  types = types.replace('</Types>', ct('/xl/pivotCache/pivotCacheDefinition1.xml', 'pivotCacheDefinition') + ct('/xl/pivotCache/pivotCacheRecords1.xml', 'pivotCacheRecords') + ct('/xl/pivotTables/pivotTable1.xml', 'pivotTable') + '</Types>')
  zip.file('xl/workbook.xml', wb)
  zip.file('xl/_rels/workbook.xml.rels', wbRels)
  zip.file('[Content_Types].xml', types)
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}
