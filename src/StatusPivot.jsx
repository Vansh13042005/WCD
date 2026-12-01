import { Fragment, useEffect, useMemo, useState } from 'react'
import { REQUIRED, dedupe, normalize } from './report.js'
import { COLS, buildStatusTree } from './status.js'
import { loadFiles } from './readFiles.js'
import Uploader, { PartsList } from './Uploader.jsx'
import { dailySample } from './sample.js'
import { downloadRowsExcel } from './distanceExcel.js'

const MODE_LABEL = { delivery: 'Delivery status', tracking: 'Tracking status', both: 'Dono saath' }

export default function StatusPivot({ parts, setParts }) {
  const [mode, setMode] = useState('delivery')
  const [openP, setOpenP] = useState({})
  const [openL, setOpenL] = useState({})
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState('')
  const rows = useMemo(() => dedupe(normalize(parts.flatMap((p) => p.disp))), [parts])
  const tree = useMemo(() => (rows.length ? buildStatusTree(rows, mode) : null), [rows, mode])

  useEffect(() => {
    if (!detail) return
    const esc = (e) => e.key === 'Escape' && setDetail(null)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [detail])

  async function onFile(e) {
    const files = [...(e.target.files || [])]
    e.target.value = ''
    if (!files.length) return
    const { add, errs } = await loadFiles(files, REQUIRED, parts.map((p) => p.name))
    setParts((p) => [...p, ...add])
    setError(errs.join(' | '))
  }

  const show = (path, col, n) => setDetail({ title: [...path, col].filter(Boolean).join(' › ') || 'Grand Total', rows: col ? n.rows.filter(COLS[col]) : n.rows })
  const cells = (n, path) => (
    <>
      {n.cells.map((c, j) => (
        <td key={j} className="n">{c ? <button className="cell" title="Rows dekhne ke liye click karo" onClick={() => show(path, tree.cols[j], n)}>{c}</button> : ''}</td>
      ))}
      <td className="n">{n.total ? <button className="cell" title="Rows dekhne ke liye click karo" onClick={() => show(path, null, n)}><b>{n.total}</b></button> : ''}</td>
    </>
  )
  const blank = <td colSpan={(tree?.cols.length || 0) + 1}></td>
  const Tog = ({ open, onClick, label }) => <button className="tog" aria-expanded={open} aria-label={label} onClick={onClick}>{open ? '−' : '+'}</button>

  return (
    <div>
      <header className="bar no-print">
        <h1>Status Pivot</h1>
        <p className="note">Plant › LR No › Block ke hisaab se delivery aur tracking status. Count blocks ka hai.</p>
        <div className="controls">
          <Uploader parts={parts} onFile={onFile} onSample={() => { setParts(dailySample()); setError('') }} onClear={() => { setParts([]); setError('') }} />
          <span className="seg" role="group" aria-label="Status chuno">
            {Object.entries(MODE_LABEL).map(([k, l]) => <button key={k} aria-pressed={mode === k} onClick={() => setMode(k)}>{l}</button>)}
          </span>
          <button className="ghost" disabled={!tree} onClick={() => setOpenP(Object.fromEntries(tree.plants.map((p) => [p.label, true])))}>Sab plant kholo (+)</button>
          <button className="ghost" disabled={!tree} onClick={() => { setOpenP({}); setOpenL({}) }}>Sab band karo (−)</button>
        </div>
        <PartsList parts={parts} onRemove={(i) => setParts((ps) => ps.filter((_, j) => j !== i))} summary={`Total ${rows.length} unique rows (Daily Trip Report wala hi data)`} />
        {error && <p className="error">{error}</p>}
      </header>

      {!tree && !error && <p className="empty no-print">Daily Trip Report wala raw data upload karo (ya "Sample data se try karo" dabao).</p>}

      {tree && (
        <section className="sheet">
          <table>
            <caption>Plant › LR No › Block: {MODE_LABEL[mode]}</caption>
            <thead><tr><th>Plant Name</th><th>LR No</th><th>Block Name 1</th>{tree.cols.map((c) => <th key={c}>{c}</th>)}<th>Total blocks</th></tr></thead>
            <tbody>
              {tree.plants.map((p) => {
                const po = !!openP[p.label]
                return (
                  <Fragment key={p.label}>
                    <tr className="total plantrow">
                      <td><Tog open={po} label={`${p.label} ${po ? 'band karo' : 'kholo'}`} onClick={() => setOpenP((o) => ({ ...o, [p.label]: !o[p.label] }))} />{p.label}</td>
                      <td></td><td></td>{po ? blank : cells(p, [p.label])}
                    </tr>
                    {po && p.lrs.map((l) => {
                      const k = `${p.label}|${l.label}`
                      const lo = !!openL[k]
                      return (
                        <Fragment key={k}>
                          <tr>
                            <td></td>
                            <td><Tog open={lo} label={`${l.label} ${lo ? 'band karo' : 'kholo'}`} onClick={() => setOpenL((o) => ({ ...o, [k]: !o[k] }))} />{l.label}</td>
                            <td></td>{lo ? blank : cells(l, [p.label, l.label])}
                          </tr>
                          {lo && l.blocks.map((b, i) => <tr key={i}><td></td><td></td><td>{b.label}</td>{cells(b, [p.label, l.label, b.label])}</tr>)}
                        </Fragment>
                      )
                    })}
                  </Fragment>
                )
              })}
              <tr className="total"><td>Grand Total</td><td></td><td></td>{cells(tree.grand, [])}</tr>
            </tbody>
          </table>
        </section>
      )}

      {detail && (
        <div className="overlay no-print" onClick={() => setDetail(null)}>
          <div className="dialog" role="dialog" aria-modal="true" aria-label={detail.title} onClick={(e) => e.stopPropagation()}>
            <div className="dhead">
              <h2>{detail.title}</h2>
              <span>{detail.rows.length} rows</span>
              <button onClick={() => downloadRowsExcel(REQUIRED, detail.rows, detail.title, `Status_${detail.title.replace(/[^\w]+/g, '_')}.xlsx`)}>Excel download</button>
              <button onClick={() => setDetail(null)}>Close</button>
            </div>
            <div className="dbody">
              <table>
                <thead><tr>{REQUIRED.map((c) => <th key={c}>{c}</th>)}</tr></thead>
                <tbody>{detail.rows.map((r, i) => <tr key={i}>{REQUIRED.map((c) => <td key={c}>{r[c]}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
