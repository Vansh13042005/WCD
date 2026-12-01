// Sirf try karne ke liye nakli data (2 alag "sheet" jaise)
const plants = { Banas: ['BAYAD-2', 'BHILODA-4', 'VIJAPUR', 'DEESA-1', 'PALANPUR'], Kaira: ['BORSAD-2', 'DHRANGADHRA-1', 'NADIAD'], Sumul: ['SURAT (U)-1', 'VAGHODIA', 'VAPI-1', 'NAVSARI', 'DAHOD-3'] }
const trans = { Banas: ['HOOR LOGISTIC', 'J.M.ENTERPRISE', 'U A LOGISTICS'], Kaira: ['Ambika Transport', 'Khodal Darshan Transport'], Sumul: ['Hetal Roadways', 'J.M.ENTERPRISE', 'SKY LOGISTIC'] }
const two = (n) => String(n).padStart(2, '0')

function daily(month, start, d0, dn) {
  const rows = []
  let k = start
  for (const [p, blocks] of Object.entries(plants)) {
    blocks.forEach((b, i) => {
      const veh = `GJ${10 + (k % 20)}AB${1000 + k}`
      const base = { 'Plant Name': p, 'LR No': `LEG1-${veh}-${k}`, 'Block Name 1': b, 'Created At': `2026-${month}-${two(d0 + (k % dn))} ${two(8 + (k % 12))}:${two(k % 60)}:00`, 'Vehicle Number': veh, Transporter: trans[p][i % trans[p].length], trip_status: k % 5 === 3 ? 'untracked_state' : 'tracked', delivery_status: k % 3 === 0 ? 'Delivered' : 'Pending' }
      rows.push(base)
      if (k % 4 === 0) rows.push({ ...base, 'Block Name 1': `${b}-B` })
      k++
    })
  }
  return rows
}
export const dailySample = () => [
  { name: 'Sample: 15 Oct - 16 Nov', disp: daily('10', 1, 15, 17) },
  { name: 'Sample: 17 Nov - 30 Nov', disp: daily('11', 40, 17, 14) },
]

const dists = [0.137, 0.4, 2.3, 7.5, 15, 45, 120, 0.3, 3, 9, 22, 80, 0.45, 6, 150]
const blocks = [['Banas', 'BHABHAR'], ['Banas', 'DANTA-1'], ['Banas', 'DEESA-1'], ['Kaira', 'BORSAD-2'], ['Kaira', 'NADIAD'], ['Sumul', 'VAPI-1'], ['Sumul', 'NAVSARI']]
function distance(month, start, n) {
  const pairs = Array.from({ length: n }, (_, i) => {
    const [p, b] = blocks[i % blocks.length]
    const d = dists[(i * 7 + start) % dists.length]
    const row = { 'LR No': `LEG1-GJ${start + i}XX-${month}${i}`, 'Created At': `2026-${month}-${two(15 + (i % 14))} 12:00:00`, 'Plant Name': p, 'Block Name 1': b, 'Destination Aerial Distance': String(d) }
    return [row, { ...row, 'Destination Aerial Distance': d }]
  })
  return { disp: pairs.map((x) => x[0]), num: pairs.map((x) => x[1]) }
}
export const distanceSample = () => [
  { name: 'Sample: 15 Oct - 16 Nov', ...distance('10', 100, 24) },
  { name: 'Sample: 17 Nov - 30 Nov', ...distance('11', 200, 24) },
]
