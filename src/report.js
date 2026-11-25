// Saari calculation yahin hai. Formula badalna ho to sirf is file mein badlo.
export const REQUIRED = ['Plant Name', 'LR No', 'Block Name 1', 'Created At', 'Vehicle Number', 'Transporter', 'trip_status', 'delivery_status']

const clean = (v) => (v ?? '').toString().trim()
const isDelivered = (r) => r.delivery_status.toLowerCase() === 'delivered'
const isTracked = (r) => r.trip_status.toLowerCase() === 'tracked'
const ratio = (a, b) => (b ? a / b : 0) // =IFERROR(a/b,0)
export const pct = (x) => `${Math.round(x * 100)}%`
const sum = (a, k) => a.reduce((s, x) => s + x[k], 0)

export function missingColumns(rows) {
  const keys = Object.keys(rows[0] || {}).map((k) => k.trim().toLowerCase())
  return REQUIRED.filter((c) => !keys.includes(c.toLowerCase()))
}

export function normalize(rows) {
  return rows
    .map((r) => {
      const o = {}
      for (const k in r) o[k.trim().toLowerCase()] = clean(r[k])
      return Object.fromEntries(REQUIRED.map((c) => [c, o[c.toLowerCase()] || '']))
    })
    .filter((r) => r['Plant Name'] || r['LR No'])
}

// Unique count: LR No + Block Name 1 ka same combination dobara aaye to ek hi ginta hai
export function dedupe(rows) {
  const seen = new Set()
  return rows.filter((r) => {
    const k = `${r['LR No']}||${r['Block Name 1']}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

function stats(g) {
  const tracked = g.filter(isTracked).length
  const delivered = g.filter(isDelivered).length
  const grand = g.length
  return {
    tracked, untracked: grand - tracked, compliance: ratio(tracked, grand),
    delivered, pending: grand - delivered, ratio: ratio(delivered, grand), grand,
  }
}

export function buildReport(rows) {
  const plants = [...new Set(rows.map((r) => r['Plant Name']))].sort()

  // Table 1: Plant Wise Trips
  const plantTrips = plants.map((p) => {
    const g = rows.filter((r) => r['Plant Name'] === p)
    const delivered = g.filter(isDelivered).length
    return { plant: p, trips: new Set(g.map((r) => r['LR No'])).size, blocks: g.length, delivered, pending: g.length - delivered }
  })
  const plantTotal = { trips: sum(plantTrips, 'trips'), blocks: sum(plantTrips, 'blocks'), delivered: sum(plantTrips, 'delivered'), pending: sum(plantTrips, 'pending') }

  // Table 2: Trip-wise Status (plant ke hisaab se group, har LR ka pehla row hi naam dikhata hai)
  const tripWise = plants.flatMap((p) => {
    let lastLR = null
    return rows.filter((r) => r['Plant Name'] === p).map((r, i) => {
      const row = { ...r, showPlant: i === 0, showLR: r['LR No'] !== lastLR, showVehicle: r['LR No'] !== lastLR }
      lastLR = r['LR No']
      return row
    })
  })

  // Table 3: Transporter Performance
  const transporter = plants.flatMap((p) => {
    const g = rows.filter((r) => r['Plant Name'] === p)
    const names = [...new Set(g.map((r) => r.Transporter))].sort()
    return [
      ...names.map((t, i) => ({ kind: 'row', plant: i === 0 ? p : '', transporter: t, ...stats(g.filter((r) => r.Transporter === t)) })),
      { kind: 'subtotal', plant: `${p} Total`, transporter: '', ...stats(g) },
    ]
  })
  transporter.push({ kind: 'grand', plant: 'Grand Total', transporter: '', ...stats(rows) })

  return { plantTrips, plantTotal, tripWise, transporter }
}

export function toSheetRows(report, title) {
  const out = [[title], [], ['Plant Wise Trips'], ['Plant Name', 'Total Trips', 'Block Covered', 'Delivered', 'Pending']]
  report.plantTrips.forEach((r) => out.push([r.plant, r.trips, r.blocks, r.delivered, r.pending]))
  const t = report.plantTotal
  out.push(['Grand Total', t.trips, t.blocks, t.delivered, t.pending], [], ['Trip-wise Status'])
  out.push(['Plant Name', 'LR No', 'Block Name 1', 'Created At', 'Vehicle Number', 'trip_status', 'delivery_status'])
  report.tripWise.forEach((r) => out.push([r.showPlant ? r['Plant Name'] : '', r.showLR ? r['LR No'] : '', r['Block Name 1'], r['Created At'], r.showVehicle ? r['Vehicle Number'] : '', r.trip_status, r.delivery_status]))
  out.push([], ['Transporter Performance'])
  out.push(['Plant Name', 'Transporter', 'Tracked', 'Untracked', 'Tracking Compliance', 'Delivered', 'Pending', 'Delivery Ratio', 'Grand Total'])
  report.transporter.forEach((r) => out.push([r.plant, r.transporter, r.tracked, r.untracked, pct(r.compliance), r.delivered, r.pending, pct(r.ratio), r.grand]))
  return out
}
