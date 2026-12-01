// Plant > LR No > Block ka Delivered/Pending aur Tracked/Untracked count
const isDel = (r) => r.delivery_status.toLowerCase() === 'delivered'
const isTr = (r) => r.trip_status.toLowerCase() === 'tracked'
export const COLS = { Delivered: isDel, Pending: (r) => !isDel(r), Tracked: isTr, Untracked: (r) => !isTr(r) }
export const MODES = {
  delivery: ['Delivered', 'Pending'],
  tracking: ['Tracked', 'Untracked'],
  both: ['Delivered', 'Pending', 'Tracked', 'Untracked'],
}
const group = (rows, key) => {
  const m = new Map()
  rows.forEach((r) => { const k = r[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(r) })
  return [...m.entries()]
}

export function buildStatusTree(rows, mode) {
  const cols = MODES[mode]
  const node = (g, label) => ({ label, rows: g, cells: cols.map((c) => g.filter(COLS[c]).length), total: g.length })
  const plants = group(rows, 'Plant Name').sort((a, b) => a[0].localeCompare(b[0])).map(([p, g]) => ({
    ...node(g, p),
    lrs: group(g, 'LR No').map(([lr, lg]) => ({ ...node(lg, lr), blocks: lg.map((r) => node([r], r['Block Name 1'])) })),
  }))
  return { cols, plants, grand: node(rows, 'Grand Total') }
}
