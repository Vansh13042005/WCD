import { useMemo } from 'react'
import { buildReport, dedupe, normalize, pct } from './report.js'
import { buildPivot, prepareMany } from './distance.js'

const Kpi = ({ label, value, sub, tone = '' }) => (
  <div className={`kpi ${tone}`}><span>{label}</span><b>{value}</b>{sub && <small>{sub}</small>}</div>
)
const Bar = ({ label, value, max, text, color = 'var(--brand)' }) => (
  <div className="hbar">
    <span className="hl">{label}</span>
    <div className="ht"><i style={{ width: `${max ? Math.max((value / max) * 100, value ? 2 : 0) : 0}%`, background: color }} /></div>
    <span className="hv">{text ?? value}</span>
  </div>
)

export default function Dashboard({ dailyParts, distParts, onSample }) {
  const rows = useMemo(() => dedupe(normalize(dailyParts.flatMap((p) => p.disp))), [dailyParts])
  const rep = useMemo(() => (rows.length ? buildReport(rows) : null), [rows])
  const dist = useMemo(() => prepareMany(distParts), [distParts])
  const piv = useMemo(() => (dist ? buildPivot(dist.rows, false) : null), [dist])

  const grand = rep?.transporter.at(-1)
  const plantStats = rep ? Object.fromEntries(rep.transporter.filter((r) => r.kind === 'subtotal').map((r) => [r.plant.replace(/ Total$/, ''), r])) : {}
  const pendingBy = rep
    ? Object.entries(rows.reduce((m, r) => { if (r.delivery_status.toLowerCase() !== 'delivered') m[r.Transporter] = (m[r.Transporter] || 0) + 1; return m }, {})).sort((a, b) => b[1] - a[1]).slice(0, 8)
    : []
  const maxPlant = rep ? Math.max(...rep.plantTrips.map((p) => p.delivered + p.pending), 1) : 1
  const dg = piv?.rows.at(-1)

  return (
    <div className="dash">
      <header className="band">
        <div><h1>Logistics Dashboard</h1><p>Daily dispatch, tracking aur distance ka overview</p></div>
        <div className="tools no-print"><button className="light" onClick={() => window.print()}>Print / PDF</button></div>
      </header>

      {!rep && !piv && (
        <div className="empty-dash no-print">
          <p>Dashboard bharne ke liye Daily Trip Report aur/ya Distance Report tab mein data upload karo.</p>
          <button onClick={onSample}>Sample data se dekho</button>
        </div>
      )}

      {rep && (
        <>
          <section className="kpis">
            <Kpi label="Total Trips" value={rep.plantTotal.trips} />
            <Kpi label="Block Covered" value={rep.plantTotal.blocks} />
            <Kpi label="Delivered" value={rep.plantTotal.delivered} tone="ok" />
            <Kpi label="Pending" value={rep.plantTotal.pending} tone="hot" />
            <Kpi label="Tracking Compliance" value={pct(grand.compliance)} sub={`${grand.tracked} tracked / ${grand.untracked} untracked`} />
            <Kpi label="Delivery Ratio" value={pct(grand.ratio)} sub={`${grand.delivered} / ${grand.grand} blocks`} />
          </section>
          <section className="grid2">
            <div className="panel">
              <h2>Plant-wise Delivered vs Pending</h2>
              <p className="legend"><i className="dot ok" /> Delivered <i className="dot hot" /> Pending</p>
              {rep.plantTrips.map((p) => (
                <div className="hbar" key={p.plant}>
                  <span className="hl">{p.plant}</span>
                  <div className="ht">
                    <i style={{ width: `${(p.delivered / maxPlant) * 100}%`, background: 'var(--ok)' }} />
                    <i style={{ width: `${(p.pending / maxPlant) * 100}%`, background: 'var(--hot)' }} />
                  </div>
                  <span className="hv">{p.delivered} / {p.pending}</span>
                </div>
              ))}
            </div>
            <div className="panel">
              <h2>Tracking Compliance aur Delivery Ratio</h2>
              {rep.plantTrips.map((p) => {
                const s = plantStats[p.plant]
                return (
                  <div key={p.plant} className="pair">
                    <b>{p.plant}</b>
                    <Bar label="Tracking" value={s.compliance} max={1} text={pct(s.compliance)} />
                    <Bar label="Delivery" value={s.ratio} max={1} text={pct(s.ratio)} color="var(--gold)" />
                  </div>
                )
              })}
            </div>
          </section>
          {pendingBy.length > 0 && (
            <section className="panel">
              <h2>Transporter-wise Pending (top {pendingBy.length})</h2>
              {pendingBy.map(([t, n]) => <Bar key={t} label={t} value={n} max={pendingBy[0][1]} color="var(--hot)" />)}
            </section>
          )}
        </>
      )}

      {piv && (
        <section className="panel">
          <h2>Distance Bucket Distribution ({dg.total} trips)</h2>
          {piv.buckets.map((b, i) => (
            <Bar key={b} label={b} value={dg.cells[i]} max={Math.max(...dg.cells)} text={`${dg.cells[i]} (${pct(dg.cells[i] / dg.total)})`} />
          ))}
        </section>
      )}
    </div>
  )
}
