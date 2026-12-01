// Distance Report ki saari calculation yahin hai
export const D_REQUIRED = ['LR No', 'Plant Name', 'Block Name 1', 'Destination Aerial Distance']
export const BUCKETS = ['1) 0 - 0.5 km', '2) 0.5 - 5 km', '3) 5 - 10 km', '4) 10 - 30 km', '5) 30 - 100 km', '6) Beyond 100 km']
const cmp = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })

export function parseDistance(v) {
  if (typeof v === 'number') return v
  const n = parseFloat(String(v ?? '').replace(/,/g, '').trim())
  return Number.isFinite(n) ? n : NaN
}

export function bucketOf(d) {
  if (typeof d !== 'number' || Number.isNaN(d)) return ''
  if (d <= 0.5) return BUCKETS[0]
  if (d <= 5) return BUCKETS[1]
  if (d <= 10) return BUCKETS[2]
  if (d <= 30) return BUCKETS[3]
  if (d <= 100) return BUCKETS[4]
  return BUCKETS[5]
}

// disp = text wali rows, num = same rows number ke saath (distance sahi padhne ke liye)
export function prepare(disp, num) {
  const keys = Object.keys(disp[0] || {})
  const col = (n) => keys.find((k) => k.trim().toLowerCase() === n.toLowerCase())
  const missing = D_REQUIRED.filter((n) => !col(n))
  if (missing.length) return { missing }
  const dc = col('Destination Aerial Distance'), lc = col('LR No'), pc = col('Plant Name'), bc = col('Block Name 1')
  const rows = disp.map((r, i) => {
    const distance = parseDistance(num[i]?.[dc])
    return { orig: r, plant: String(r[pc]).trim(), block: String(r[bc]).trim(), lr: String(r[lc]).trim(), distance, bucket: bucketOf(distance) }
  })
  return { columns: keys, distCol: dc, rows }
}

export function buildPivot(rows, unique) {
  const used = rows.filter((r) => r.bucket)
  const buckets = BUCKETS.filter((b) => used.some((r) => r.bucket === b))
  const count = (g) => { const l = g.filter((r) => r.lr).map((r) => r.lr); return unique ? new Set(l).size : l.length }
  const line = (g) => ({ cells: buckets.map((b) => count(g.filter((r) => r.bucket === b))), total: count(g) })
  const out = []
  for (const p of [...new Set(used.map((r) => r.plant))].sort(cmp)) {
    const g = used.filter((r) => r.plant === p)
    ;[...new Set(g.map((r) => r.block))].sort(cmp).forEach((b, i) =>
      out.push({ kind: 'row', plant: i === 0 ? p : '', block: b, fp: p, fb: b, ...line(g.filter((r) => r.block === b)) }))
    out.push({ kind: 'subtotal', plant: `${p} Total`, block: '', fp: p, fb: null, ...line(g) })
  }
  out.push({ kind: 'grand', plant: 'Grand Total', block: '', fp: null, fb: null, ...line(used) })
  return { buckets, rows: out, skipped: rows.length - used.length }
}

// Pivot ke kisi bhi number par click karne par is cell ki asli rows (drill-down)
export const detailRows = (rows, { fp, fb, bucket }) =>
  rows.filter((r) => r.bucket && (fp == null || r.plant === fp) && (fb == null || r.block === fb) && (bucket == null || r.bucket === bucket))

// Ek se zyada sheet/file ka data jodna
export function prepareMany(parts) {
  const ps = parts.map((p) => prepare(p.disp, p.num)).filter((x) => !x.missing)
  if (!ps.length) return null
  return { columns: [...new Set(ps.flatMap((x) => x.columns))], distCol: ps[0].distCol, rows: ps.flatMap((x) => x.rows) }
}
