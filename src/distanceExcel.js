import { saveBlob } from './saveFile.js'
import { addPivot } from './pivotXml.js'
const HEAD = 'FFDCE6F1'
const thin = { style: 'thin', color: { argb: 'FF8A97A6' } }
const box = { top: thin, left: thin, bottom: thin, right: thin }
const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } })
const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

function addDataSheet(wb, name, data, rows, withBucket = true) {
  const a = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] })
  const heads = withBucket ? [...data.columns, 'Distance Bucket'] : [...data.columns]
  a.addRow(heads)
  rows.forEach((r) => a.addRow([...data.columns.map((c) => (c === data.distCol && Number.isFinite(r.distance) ? r.distance : r.orig[c])), ...(withBucket ? [r.bucket] : [])]))
  heads.forEach((h, i) => {
    const w = Math.max(h.length, ...rows.slice(0, 200).map((r) => String((i < data.columns.length ? r.orig[h] : r.bucket) ?? '').length))
    a.getColumn(i + 1).width = Math.min(w + 3, 42)
  })
  a.eachRow((row, n) => row.eachCell((c) => {
    c.border = box
    if (n === 1) { c.font = { bold: true }; c.fill = fill(HEAD) }
  }))
  a.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: heads.length } }
}

// 3 sheet: Sheet1 (raw data), Bucketed Data, Plant Block Summary (asli pivot table)
export async function makeDistanceXlsx(ExcelJS, data) {
  const wb = new ExcelJS.Workbook()
  addDataSheet(wb, 'Sheet1', data, data.rows, false)
  addDataSheet(wb, 'Bucketed Data', data, data.rows, true)
  wb.addWorksheet('Plant Block Summary')
  const buf = await wb.xlsx.writeBuffer()
  const idx = (n) => data.columns.findIndex((c) => c.trim().toLowerCase() === n.toLowerCase())
  return addPivot(buf, {
    sourceSheet: 'Bucketed Data', summarySheet: 'Plant Block Summary', headers: [...data.columns, 'Distance Bucket'],
    rowCount: data.rows.length, plant: idx('Plant Name'), block: idx('Block Name 1'), bucket: data.columns.length, value: idx('LR No'),
  })
}

export async function downloadDistanceExcel(data, fileName) {
  const ExcelJS = (await import('exceljs')).default
  await saveBlob(new Blob([await makeDistanceXlsx(ExcelJS, data)], { type: XLSX_TYPE }), fileName)
}

export async function downloadDetailExcel(data, rows, title, fileName) {
  const ExcelJS = (await import('exceljs')).default
  const wb = new ExcelJS.Workbook()
  addDataSheet(wb, title.replace(/[\\/?*[\]:›]/g, '-').slice(0, 31), data, rows)
  await saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: XLSX_TYPE }), fileName)
}

// Kisi bhi rows ki list ko simple Excel mein (Status Pivot ke detail ke liye)
export async function downloadRowsExcel(columns, rows, title, fileName) {
  const ExcelJS = (await import('exceljs')).default
  const wb = new ExcelJS.Workbook()
  addDataSheet(wb, title.replace(/[\\/?*[\]:›]/g, '-').slice(0, 31), { columns, distCol: null }, rows.map((r) => ({ orig: r, distance: NaN, bucket: '' })), false)
  await saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: XLSX_TYPE }), fileName)
}
