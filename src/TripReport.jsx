import { useMemo, useState } from 'react'
import { REQUIRED, buildReport, dedupe, normalize, pct } from './report.js'
import { loadFiles } from './readFiles.js'
import Uploader, { PartsList } from './Uploader.jsx'
import { dailySample } from './sample.js'
import { downloadExcel } from './excel.js'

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

export default function TripReport({ parts, setParts }) {
  const [error, setError] = useState('')
  const [leg, setLeg] = useState('Leg 1')
  const [date, setDate] = useState('')
  const all = useMemo(() => normalize(parts.flatMap((p) => p.disp)), [parts])
  const rows = useMemo(() => dedupe(all), [all])
  const dups = all.length - rows.length
  const report = useMemo(() => (rows.length ? buildReport(rows) : null), [rows])
  const shownDate = date || (rows.length ? latestDate(rows) : '')
  const title = `Daily Trip Report ${leg} (${shownDate ? prettyDate(shownDate) : ''})`

  async function onFile(e) {
    const files = [...(e.target.files || [])]
    e.target.value = ''
    if (!files.length) return
    const { add, errs } = await loadFiles(files, REQUIRED, parts.map((p) => p.name))
    setParts((p) => [...p, ...add])
    setDate('')
    setError(errs.join(' | '))
  }
  const download = () => downloadExcel(report, title, `Daily_Trip_Report_${shownDate || 'report'}.xlsx`)

  return (
    <div>
      <header className="bar no-print">
        <h1>Daily Trip Report</h1>
        <div className="controls">
          <Uploader parts={parts} onFile={onFile} onSample={() => { setParts(dailySample()); setDate(''); setError('') }} onClear={() => { setParts([]); setDate(''); setError('') }} />
          <label>Leg <input value={leg} onChange={(e) => setLeg(e.target.value)} size={8} /></label>
          <label>Date <input type="date" value={shownDate} onChange={(e) => setDate(e.target.value)} /></label>
          <button disabled={!report} onClick={download}>Excel download</button>
          <button disabled={!report} onClick={() => window.print()}>Print / PDF</button>
        </div>
        <PartsList parts={parts} onRemove={(i) => { setParts((ps) => ps.filter((_, j) => j !== i)); setDate('') }} summary={`Total ${rows.length} unique rows${dups > 0 ? `, ${dups} duplicate rows hata diye` : ''}`} />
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
    </div>
  )
}
