import { useState, useEffect, useCallback } from 'react'
import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, LineElement, PointElement, Filler, Tooltip, Legend } from 'chart.js'
import { weightAPI } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { todayStr } from '../lib/nutrition'
import '../styles/components.css'
import '../styles/sidebar.css'

ChartJS.register(CategoryScale, LinearScale, LineElement, PointElement, Filler, Tooltip, Legend)

const CHART_OPTS = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#6b8099', font: { family: 'Barlow Condensed', size: 12, weight: '700' } } } },
  scales: {
    x: { ticks: { color: '#6b8099', font: { family: 'Barlow Condensed', size: 11 } }, grid: { color: '#1f2d3d' } },
    y: { ticks: { color: '#6b8099', font: { family: 'Barlow Condensed', size: 11 } }, grid: { color: '#1f2d3d' } },
  }
}

export default function Weight() {
  const { profile } = useAuth()
  const toast = useToast()
  const [logs, setLogs]       = useState([])
  const [stats, setStats]     = useState(null)
  const [showForm, setForm]   = useState(false)
  const [form, setForm2]      = useState({ date: todayStr(), weight_kg: '', note: '' })
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [l, s] = await Promise.all([weightAPI.getAll(), weightAPI.stats()])
      setLogs(l)
      setStats(s)
    } catch (e) { toast(String(e), 'err') }
    setLoading(false)
  }, [toast])

  useEffect(() => { load() }, [load])

  const save = async () => {
    if (!form.weight_kg) return toast('Entrez votre poids', 'err')
    try {
      await weightAPI.add(form)
      toast('Poids enregistré ✓', 'ok')
      setForm(false)
      setForm2({ date: todayStr(), weight_kg: '', note: '' })
      load()
    } catch (e) { toast(String(e), 'err') }
  }

  const del = async (date) => {
    try { await weightAPI.delete(date); toast('Supprimé', 'ok'); load() }
    catch (e) { toast(String(e), 'err') }
  }

  const chartData = {
    labels: logs.map(l => l.date.slice(5)),
    datasets: [
      {
        label: 'Poids (kg)',
        data: logs.map(l => parseFloat(l.weight_kg)),
        borderColor: 'rgba(0,229,255,0.9)',
        backgroundColor: 'rgba(0,229,255,0.08)',
        borderWidth: 2.5, fill: true, tension: 0.4,
        pointBackgroundColor: 'rgba(0,229,255,1)', pointRadius: 4,
      },
      {
        label: 'Objectif',
        data: logs.map(() => parseFloat(profile?.target_weight || 0)),
        borderColor: 'rgba(198,255,0,0.6)', borderWidth: 2,
        borderDash: [6, 4], pointRadius: 0, fill: false,
      }
    ]
  }

  const trend = stats?.count >= 2
    ? parseFloat((parseFloat(stats.latest) - parseFloat(stats.oldest)).toFixed(1))
    : null

  return (
    <div className="page-enter">
      <div className="page-topbar">
        <div>
          <div className="page-hero-title">SUIVI POIDS</div>
          <div className="page-subtitle">Ta progression vers l'objectif</div>
        </div>
        <button className="btn btn-fire btn-sm" onClick={() => setForm(true)}>+ ENREGISTRER</button>
      </div>

      <div className="page-content">
        <div className="grid-4 mb28">
          <div className="stat-card cyan">
            <div className="stat-label">Poids actuel</div>
            <div className="stat-value cyan-c">{stats?.latest ?? '—'}</div>
            <div className="stat-sub">kg</div>
          </div>
          <div className="stat-card lime">
            <div className="stat-label">Objectif</div>
            <div className="stat-value lime-c">{stats?.target ?? '—'}</div>
            <div className="stat-sub">kg</div>
          </div>
          <div className="stat-card fire">
            <div className="stat-label">Restant</div>
            <div className="stat-value fire-c">{stats?.remaining ?? '—'}</div>
            <div className="stat-sub">kg vers l'objectif</div>
          </div>
          <div className="stat-card purple">
            <div className="stat-label">Évolution totale</div>
            <div className="stat-value purple-c">
              {trend !== null ? `${trend > 0 ? '+' : ''}${trend}` : '—'}
            </div>
            <div className="stat-sub">kg depuis le début</div>
          </div>
        </div>

        <div className="grid-2 mb28">
          <div className="card">
            <div className="card-title"><span>📉 COURBE DE POIDS</span></div>
            <div className="chart-box">
              {logs.length > 0
                ? <Line data={chartData} options={CHART_OPTS} />
                : <div className="empty-state"><div className="emo">📉</div><p>Pas encore de données</p></div>}
            </div>
          </div>

          <div className="card">
            <div className="card-title"><span>📝 HISTORIQUE</span></div>
            <div style={{ maxHeight: 320, overflowY: 'auto' }}>
              {loading ? (
                <div style={{ textAlign: 'center', padding: 30 }}><span className="spinner" /></div>
              ) : logs.length === 0 ? (
                <div className="empty-state"><div className="emo">⚖️</div><p>Aucune mesure enregistrée</p></div>
              ) : [...logs].reverse().map((l, i, arr) => {
                const prev = arr[i + 1]
                const diff = prev ? (parseFloat(l.weight_kg) - parseFloat(prev.weight_kg)).toFixed(1) : null
                return (
                  <div key={l.date} className="weight-entry">
                    <div>
                      <div className="weight-date">{l.date}</div>
                      {l.note && <div className="weight-note">{l.note}</div>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {diff !== null && (
                        <span className={`wdiff ${parseFloat(diff) > 0 ? 'up' : 'down'}`}>
                          {parseFloat(diff) > 0 ? '+' : ''}{diff}kg
                        </span>
                      )}
                      <div className="weight-val">{l.weight_kg}</div>
                      <button className="btn btn-danger btn-sm" onClick={() => del(l.date)}>×</button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="tip-box">
          <strong>💡 SUIVI INTELLIGENT :</strong> Le poids seul ne reflète pas ta composition corporelle.
          Combine ce suivi avec tes performances en salle, tes mensurations et tes photos de progression
          pour avoir une vision complète de tes résultats. La tendance sur 2–4 semaines est plus parlante que
          le chiffre du jour.
        </div>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setForm(false)}>
          <div className="modal" style={{ width: 360 }}>
            <div className="modal-title">⚖️ MON POIDS</div>
            {[
              { label: 'Date', key: 'date', type: 'date' },
              { label: 'Poids (kg)', key: 'weight_kg', type: 'number', placeholder: '75.5', step: 0.1 },
              { label: 'Note (optionnel)', key: 'note', type: 'text', placeholder: 'Matin à jeun...' },
            ].map(f => (
              <div className="form-group" key={f.key}>
                <label className="form-label">{f.label}</label>
                <input className="form-input" type={f.type} step={f.step} placeholder={f.placeholder}
                  value={form[f.key]} onChange={e => setForm2({ ...form, [f.key]: e.target.value })} />
              </div>
            ))}
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-ghost" onClick={() => setForm(false)}>Annuler</button>
              <button className="btn btn-fire" onClick={save}>ENREGISTRER ✓</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
