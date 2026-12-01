import { Fragment, useEffect, useMemo, useState } from 'react'
import { D_REQUIRED, buildPivot, detailRows, prepareMany } from './distance.js'
import { loadFiles } from './readFiles.js'
import Uploader, { PartsList } from './Uploader.jsx'
import { distanceSample } from './sample.js'
import { downloadDetailExcel, downloadDistanceExcel } from './distanceExcel.js'

export default function DistanceReport({ parts, setParts }) {
  const [error, setError] = useState('')
  const [unique, setUnique] = useState(false)
  const [detail, setDetail] = useState(null)
  const [expanded, setExpanded] = useState({})
  const data = useMemo(() => prepareMany(parts), [parts])
  const pivot = useMemo(() => (data ? buildPivot(data.rows, unique) : null), [data, unique])

  const groups = useMemo(() => {
    if (!pivot) return []
    const out = []
    let blocks = []
    for (const r of pivot.rows) {
      if (r.kind === 'row') blocks.push(r)
      else if (r.kind === 'subtotal') { out.push({ head: r, blocks }); blocks = [] }
    }
    return out
  }, [pivot])
  const grand = pivot ? pivot.rows[pivot.rows.length - 1] : null

  useEffect(() => {
    if (!detail) return
    const esc = (e) => e.key === 'Escape' && setDetail(null)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [detail])

  const open = (r, bucket) => {
    const title = [r.fp, r.fb, bucket].filter((x) => x != null).join(' › ') || 'Grand Total'
    setDetail({ title, rows: detailRows(data.rows, { fp: r.fp, fb: r.fb, bucket }) })
  }

  const cells = (r) => (
    <>
      {r.cells.map((c, j) => (
        <td key={j} className="n">{c ? <button className="cell" title="Rows dekhne ke liye click karo" onClick={() => open(r, pivot.buckets[j])}>{c}</button> : ''}</td>
      ))}
      <td className="n">{r.total ? <button className="cell" title="Rows dekhne ke liye click karo" onClick={() => open(r, null)}><b>{r.total}</b></button> : ''}</td>
    </>
  )

  async function onFile(e) {
    const files = [...(e.target.files || [])]
    e.target.value = ''
    if (!files.length) return
    const { add, errs } = await loadFiles(files, D_REQUIRED, parts.map((p) => p.name))
    setParts((p) => [...p, ...add])
    setDetail(null)
    setError(errs.join(' | '))
  }

  const download = () => downloadDistanceExcel(data, `Distance_Report_${new Date().toISOString().slice(0, 10)}.xlsx`)

  return (
    <div>
      <header className="bar no-print">
        <h1>Distance Report</h1>
        <div className="controls">
          <Uploader parts={parts} onFile={onFile} onSample={() => { setParts(distanceSample()); setDetail(null); setError('') }} onClear={() => { setParts([]); setDetail(null); setError('') }} />
          <label><input type="checkbox" checked={unique} onChange={(e) => setUnique(e.target.checked)} /> Unique LR No (COUNTUNIQUE)</label>
          <button disabled={!pivot} onClick={download}>Excel download (3 tabs, asli pivot)</button>
          <button disabled={!pivot} onClick={() => window.print()}>Print / PDF</button>
        </div>
        <PartsList parts={parts} onRemove={(i) => { setParts((ps) => ps.filter((_, j) => j !== i)); setDetail(null) }} summary={data ? `Total ${data.rows.length} rows${pivot.skipped > 0 ? `, ${pivot.skipped} rows mein distance khali/galat tha (pivot mein nahi gine)` : ''}` : ''} />
        {error && <p className="error">{error}</p>}
      </header>

      {!pivot && !error && (
        <p className="empty no-print">Raw data upload karo. Zaroori columns: LR No, Plant Name, Block Name 1, Destination Aerial Distance.</p>
      )}

      {pivot && (
        <>
          <section className="sheet">
            <div className="no-print tools">
              <button className="ghost" onClick={() => setExpanded(Object.fromEntries(groups.map((g) => [g.head.fp, true])))}>Sab plant kholo (+)</button>
              <button className="ghost" onClick={() => setExpanded({})}>Sab band karo (−)</button>
            </div>
            <table>
              <caption>Plant Block Summary: Trip Count ({unique ? 'COUNTUNIQUE' : 'COUNTA'} of LR No)</caption>
              <thead>
                <tr><th colSpan={2}></th><th colSpan={pivot.buckets.length} className="c">Distance Bucket</th><th></th></tr>
                <tr><th>Plant Name</th><th>Block Name 1</th>{pivot.buckets.map((b) => <th key={b}>{b}</th>)}<th>Grand Total</th></tr>
              </thead>
              <tbody>
                {groups.map(({ head, blocks }) => {
                  const p = head.fp
                  const isOpen = !!expanded[p]
                  return (
                    <Fragment key={p}>
                      <tr className="total plantrow">
                        <td><button className="tog" aria-expanded={isOpen} aria-label={`${p} ${isOpen ? 'band karo' : 'kholo'}`} onClick={() => setExpanded((e) => ({ ...e, [p]: !e[p] }))}>{isOpen ? '−' : '+'}</button>{p}</td>
                        <td></td>{isOpen ? <td colSpan={pivot.buckets.length + 1}></td> : cells(head)}
                      </tr>
                      {isOpen && blocks.map((b, i) => <tr key={i}><td></td><td>{b.block}</td>{cells(b)}</tr>)}
                    </Fragment>
                  )
                })}
                <tr className="total"><td>Grand Total</td><td></td>{cells(grand)}</tr>
              </tbody>
            </table>
          </section>
          <section className="sheet no-print">
            <table>
              <caption>Bucketed Data (pehli 15 rows ka preview, poora data Excel mein jayega)</caption>
              <thead><tr>{[...data.columns, 'Distance Bucket'].map((c) => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>
                {data.rows.slice(0, 15).map((r, i) => (
                  <tr key={i}>{data.columns.map((c) => <td key={c}>{String(r.orig[c] ?? '')}</td>)}<td>{r.bucket}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}

      {detail && (
        <div className="overlay no-print" onClick={() => setDetail(null)}>
          <div className="dialog" role="dialog" aria-modal="true" aria-label={detail.title} onClick={(e) => e.stopPropagation()}>
            <div className="dhead">
              <h2>{detail.title}</h2>
              <span>{detail.rows.length} rows, {new Set(detail.rows.map((r) => r.lr)).size} unique LR No</span>
              <button onClick={() => downloadDetailExcel(data, detail.rows, detail.title, `Detail_${detail.title.replace(/[^\w]+/g, '_')}.xlsx`)}>Excel download</button>
              <button onClick={() => setDetail(null)}>Close</button>
            </div>
            <div className="dbody">
              <table>
                <thead><tr>{[...data.columns, 'Distance Bucket'].map((c) => <th key={c}>{c}</th>)}</tr></thead>
                <tbody>
                  {detail.rows.map((r, i) => (
                    <tr key={i}>{data.columns.map((c) => <td key={c}>{String(r.orig[c] ?? '')}</td>)}<td>{r.bucket}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
