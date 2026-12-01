import { useState } from 'react'
import Dashboard from './Dashboard.jsx'
import TripReport from './TripReport.jsx'
import StatusPivot from './StatusPivot.jsx'
import DistanceReport from './DistanceReport.jsx'
import { dailySample, distanceSample } from './sample.js'

const KEY = 'dash-logo'
const store = {
  get: () => { try { return localStorage.getItem(KEY) } catch { return null } },
  set: (v) => { try { localStorage.setItem(KEY, v) } catch { /* ignore */ } },
}
const NAV = [['dash', 'Dashboard', '▣'], ['daily', 'Daily Trip Report', '▤'], ['status', 'Status Pivot', '◫'], ['distance', 'Distance Report', '◎']]
const count = (parts) => parts.reduce((s, p) => s + p.disp.length, 0)

export default function App() {
  const [view, setView] = useState('dash')
  const [dailyParts, setDailyParts] = useState([])
  const [distParts, setDistParts] = useState([])
  const [logo, setLogo] = useState(store.get() || '/amul-logo.png')

  const onLogo = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    const rd = new FileReader()
    rd.onload = () => { setLogo(rd.result); store.set(rd.result) }
    rd.readAsDataURL(f)
  }

  return (
    <div className="app">
      <aside className="side no-print">
        <div className="side-brand">
          {logo ? <img src={logo} alt="Logo" onError={() => setLogo(null)} /> : <span className="mark">Amul</span>}
          <small>Logistics Reports</small>
        </div>
        <nav aria-label="Main">
          {NAV.map(([id, label, icon]) => (
            <button key={id} className="nav" aria-current={view === id ? 'page' : undefined} onClick={() => setView(id)}>
              <span aria-hidden="true">{icon}</span>{label}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <p>Daily data: {count(dailyParts)} rows<br />Distance data: {count(distParts)} rows</p>
          <label className="logo-btn">Logo lagao<input type="file" accept="image/*" onChange={onLogo} hidden /></label>
        </div>
      </aside>
      <main className="content">
        <div hidden={view !== 'dash'}>
          <Dashboard dailyParts={dailyParts} distParts={distParts} onSample={() => { setDailyParts(dailySample()); setDistParts(distanceSample()) }} />
        </div>
        <div hidden={view !== 'daily'}><TripReport parts={dailyParts} setParts={setDailyParts} /></div>
        <div hidden={view !== 'status'}><StatusPivot parts={dailyParts} setParts={setDailyParts} /></div>
        <div hidden={view !== 'distance'}><DistanceReport parts={distParts} setParts={setDistParts} /></div>
      </main>
    </div>
  )
}
