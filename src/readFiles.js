import * as XLSX from 'xlsx'
const dateNF = 'yyyy-mm-dd hh:mm:ss'
export const hasCol = (rows, c) => Object.keys(rows[0] || {}).some((k) => k.trim().toLowerCase() === c.toLowerCase())

// File ki saari sheets padho (ek file mein 2 sheet ho to dono)
export async function readSheets(file) {
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true, dateNF })
  const out = []
  for (const sn of wb.SheetNames) {
    const ws = wb.Sheets[sn]
    const disp = XLSX.utils.sheet_to_json(ws, { raw: false, dateNF, defval: '' })
    if (!disp.length) continue
    const num = XLSX.utils.sheet_to_json(ws, { raw: true, defval: '' })
    out.push({ name: wb.SheetNames.length > 1 ? `${file.name} › ${sn}` : file.name, disp, num })
  }
  return out
}

// Sirf wahi sheets lo jisme zaroori columns hon (pivot / Bucketed Data jaisi sheets chhod do)
export async function loadFiles(files, required, have) {
  const add = [], errs = []
  for (const f of files) {
    try {
      const ok = (await readSheets(f)).filter((s) => required.every((c) => hasCol(s.disp, c)) && !hasCol(s.disp, 'Distance Bucket'))
      if (!ok.length) errs.push(`${f.name}: zaroori columns wali sheet nahi mili`)
      add.push(...ok.filter((s) => !have.includes(s.name) && !add.some((a) => a.name === s.name)))
    } catch { errs.push(`${f.name}: file padh nahi paaye`) }
  }
  return { add, errs }
}
