import { useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import { buildReport, dedupe, missingColumns, normalize, pct, toSheetRows } from './report.js'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th')
const prettyDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${ordinal(d)} ${MONTHS[m - 1]} ${y}`
}
const latestDate = (rows) => {
  const found = rows.map((r) => r['Created At'].match(/\d{4}-\d{2}-\d{2}/)?.[0]).filter(Boolean).sort()
  return found.length ? found[found.length - 1] : new Date().toISOString().slice(0, 10)
}

export default function App() {
  const [rows, setRows] = useState([])
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [dups, setDups] = useState(0)
  const [leg, setLeg] = useState('Leg 1')
  const [date, setDate] = useState('')

  const report = useMemo(() => (rows.length ? buildReport(rows) : null), [rows])
  const title = `Daily Trip Report ${leg} (${date ? prettyDate(date) : ''})`

  async function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true, dateNF: 'yyyy-mm-dd hh:mm:ss' })
      const raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { raw: false, dateNF: 'yyyy-mm-dd hh:mm:ss', defval: '' })
      const missing = missingColumns(raw)
      if (!raw.length || missing.length) {
        setRows([])
        setError(raw.length ? `Ye columns file mein nahi mile: ${missing.join(', ')}` : 'File khali hai.')
        return
      }
      const all = normalize(raw)
      const clean = dedupe(all)
      setDups(all.length - clean.length)
      setRows(clean)
      setFileName(file.name)
      setDate(latestDate(clean))
    } catch {
      setError('File padh nahi paaye. .xlsx ya .csv file upload karo.')
    }
  }

  function download() {
    const ws = XLSX.utils.aoa_to_sheet(toSheetRows(report, title))
    ws['!cols'] = [{ wch: 22 }, { wch: 44 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 12 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Daily Report')
    XLSX.writeFile(wb, `Daily_Trip_Report_${date || 'report'}.xlsx`)
  }

  return (
    <main>
      <header className="bar no-print">
        <h1>Daily Trip Report</h1>
        <div className="controls">
          <label className="file">
            <input type="file" accept=".xlsx,.xls,.csv" onChange={onFile} />
            {fileName ? 'Dusri file chuno' : 'Raw data file upload karo'}
          </label>
          <label>Leg <input value={leg} onChange={(e) => setLeg(e.target.value)} size={8} /></label>
          <label>Date <input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <button disabled={!report} onClick={download}>Excel download</button>
          <button disabled={!report} onClick={() => window.print()}>Print / PDF</button>
        </div>
        {fileName && <p className="note">{fileName}: {rows.length} unique rows{dups > 0 ? `, ${dups} duplicate rows hata diye` : ''}</p>}
        {error && <p className="error">{error}</p>}
      </header>

      {!report && !error && (
        <p className="empty no-print">
          Raw data (.xlsx ya .csv) upload karo. In columns ki zaroorat hai: Plant Name, LR No, Block Name 1, Created At, Vehicle Number, Transporter, trip_status, delivery_status.
        </p>
      )}

      {report && (
        <section className="sheet">
          <h2 className="title">{title}</h2>

          <table>
            <caption>Plant Wise Trips</caption>
            <thead><tr><th>Plant Name</th><th>Total Trips</th><th>Block Covered</th><th>Delivered</th><th>Pending</th></tr></thead>
            <tbody>
              {report.plantTrips.map((r) => (
                <tr key={r.plant}><td>{r.plant}</td><td className="n">{r.trips}</td><td className="n">{r.blocks}</td><td className="n">{r.delivered}</td><td className="n">{r.pending}</td></tr>
              ))}
              <tr className="total"><td>Grand Total</td><td className="n">{report.plantTotal.trips}</td><td className="n">{report.plantTotal.blocks}</td><td className="n">{report.plantTotal.delivered}</td><td className="n">{report.plantTotal.pending}</td></tr>
            </tbody>
          </table>

          <table>
            <caption>Trip-wise Status</caption>
            <thead><tr><th>Plant Name</th><th>LR No</th><th>Block Name 1</th><th>Created At</th><th>Vehicle Number</th><th>trip_status</th><th>delivery_status</th></tr></thead>
            <tbody>
              {report.tripWise.map((r, i) => (
                <tr key={i} className={r.showPlant && i ? 'gap' : ''}>
                  <td>{r.showPlant ? r['Plant Name'] : ''}</td><td>{r.showLR ? r['LR No'] : ''}</td><td>{r['Block Name 1']}</td>
                  <td>{r['Created At']}</td><td>{r.showVehicle ? r['Vehicle Number'] : ''}</td><td>{r.trip_status}</td><td>{r.delivery_status}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <table>
            <caption>Transporter Performance</caption>
            <thead><tr><th>Plant Name</th><th>Transporter</th><th>Tracked</th><th>Untracked</th><th>Tracking Compliance</th><th>Delivered</th><th>Pending</th><th>Delivery Ratio</th><th>Grand Total</th></tr></thead>
            <tbody>
              {report.transporter.map((r, i) => (
                <tr key={i} className={r.kind === 'row' ? '' : 'total'}>
                  <td>{r.plant}</td><td>{r.transporter}</td><td className="n">{r.tracked}</td><td className="n">{r.untracked}</td>
                  <td className="n">{pct(r.compliance)}</td><td className="n">{r.delivered}</td><td className="n">{r.pending}</td>
                  <td className="n">{pct(r.ratio)}</td><td className="n">{r.grand}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  )
}
