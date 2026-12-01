import { saveBlob } from './saveFile.js'
// Styled Excel: screen jaisa hi colour, border, bold total rows aur real percentage cells
const HEAD = 'FFDCE6F1', TITLE = 'FFFDE9D9', TOTAL = 'FFE9EDF2'
const thin = { style: 'thin', color: { argb: 'FF8A97A6' } }
const box = { top: thin, left: thin, bottom: thin, right: thin }
const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } })

export function buildWorkbook(ExcelJS, report, title) {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Daily Report', {
    views: [{ showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } },
  })
  ws.columns = [22, 44, 20, 20, 20, 16, 16, 14, 12].map((width) => ({ width }))
  let r = 1

  const banner = (text, cols, color, size, thick) => {
    ws.mergeCells(r, 1, r, cols)
    const row = ws.getRow(r)
    for (let i = 1; i <= cols; i++) {
      const c = row.getCell(i)
      c.fill = fill(color)
      c.border = thick ? { top: { style: 'medium' }, bottom: { style: 'medium' }, left: { style: 'medium' }, right: { style: 'medium' } } : box
    }
    const c = row.getCell(1)
    c.value = text
    c.font = { bold: true, size }
    c.alignment = { horizontal: 'center', vertical: 'middle' }
    row.height = size > 12 ? 24 : 18
    r++
  }
  const line = (vals, { head, total, num = [], pct = [], thick } = {}) => {
    const row = ws.getRow(r)
    vals.forEach((v, i) => {
      const c = row.getCell(i + 1)
      c.value = v
      c.border = thick ? { ...box, top: { style: 'medium', color: { argb: 'FF1D2733' } } } : box
      if (head || total) c.font = { bold: true }
      if (head) c.fill = fill(HEAD)
      if (total) c.fill = fill(TOTAL)
      if (num.includes(i)) c.alignment = { horizontal: 'right' }
      if (pct.includes(i)) c.numFmt = '0%'
    })
    r++
  }

  banner(title, 5, TITLE, 14, true)
  r++
  // Table 1
  banner('Plant Wise Trips', 5, HEAD, 11)
  line(['Plant Name', 'Total Trips', 'Block Covered', 'Delivered', 'Pending'], { head: true })
  report.plantTrips.forEach((x) => line([x.plant, x.trips, x.blocks, x.delivered, x.pending], { num: [1, 2, 3, 4] }))
  const t = report.plantTotal
  line(['Grand Total', t.trips, t.blocks, t.delivered, t.pending], { total: true, num: [1, 2, 3, 4] })
  r++
  // Table 2
  banner('Trip-wise Status', 7, HEAD, 11)
  line(['Plant Name', 'LR No', 'Block Name 1', 'Created At', 'Vehicle Number', 'trip_status', 'delivery_status'], { head: true })
  report.tripWise.forEach((x, i) =>
    line([x.showPlant ? x['Plant Name'] : '', x.showLR ? x['LR No'] : '', x['Block Name 1'], x['Created At'], x.showVehicle ? x['Vehicle Number'] : '', x.trip_status, x.delivery_status], { thick: x.showPlant && i > 0 }),
  )
  r++
  // Table 3
  banner('Transporter Performance', 9, HEAD, 11)
  line(['Plant Name', 'Transporter', 'Tracked', 'Untracked', 'Tracking Compliance', 'Delivered', 'Pending', 'Delivery Ratio', 'Grand Total'], { head: true })
  report.transporter.forEach((x) =>
    line([x.plant, x.transporter, x.tracked, x.untracked, x.compliance, x.delivered, x.pending, x.ratio, x.grand], { total: x.kind !== 'row', num: [2, 3, 4, 5, 6, 7, 8], pct: [4, 7] }),
  )
  return wb
}

export async function downloadExcel(report, title, fileName) {
  const ExcelJS = (await import('exceljs')).default
  const buf = await buildWorkbook(ExcelJS, report, title).xlsx.writeBuffer()
  await saveBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileName)
}
