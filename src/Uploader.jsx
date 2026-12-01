export default function Uploader({ parts, onFile, onClear, onSample }) {
  return (
    <>
      <label className="file">
        <input type="file" multiple accept=".xlsx,.xls,.csv" onChange={onFile} />
        {parts.length ? 'Aur file / sheet jodo' : 'Raw data upload karo (ek se zyada file chalegi)'}
      </label>
      <button className="ghost" onClick={onSample}>Sample data se try karo</button>
      {parts.length > 0 && <button className="ghost" onClick={onClear}>Sab hatao</button>}
    </>
  )
}

export function PartsList({ parts, onRemove, summary }) {
  if (!parts.length) return null
  return (
    <>
      <ul className="parts">
        {parts.map((p, i) => (
          <li key={p.name}>{p.name}: {p.disp.length} rows <button className="cell" onClick={() => onRemove(i)}>hatao</button></li>
        ))}
      </ul>
      <p className="note">{summary}</p>
    </>
  )
}
