import { useState, useEffect, useCallback } from 'react'
import { Bar, Line } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, Title, Tooltip, Legend, Filler
} from 'chart.js'
import { statsAPI, foodLogAPI } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { todayStr, dateMinusDays } from '../lib/nutrition'
import AddFoodModal from '../components/AddFoodModal'
import '../styles/sidebar.css'
import '../styles/components.css'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, Filler)

const CHART_OPTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#6b8099', font: { family: 'Barlow Condensed', size: 12, weight: '700' } } }
  },
  scales: {
    x: { ticks: { color: '#6b8099', font: { family: 'Barlow Condensed', size: 12, weight: '700' } }, grid: { color: '#1f2d3d' } },
    y: { ticks: { color: '#6b8099', font: { family: 'Barlow Condensed', size: 12, weight: '700' } }, grid: { color: '#1f2d3d' } },
  }
}

const MEAL_LABEL = { breakfast: '🌅 Petit-déj', lunch: '☀️ Déjeuner', dinner: '🌙 Dîner', snack: '🍎 Collation' }

export default function Dashboard() {
  const { user, macros } = useAuth()
  const toast = useToast()
  const [stats, setStats]         = useState(null)
  const [todayLogs, setTodayLogs] = useState([])
  const [weekData, setWeekData]   = useState([])
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading]     = useState(true)

  const loadAll = useCallback(async () => {
    try {
      const start = dateMinusDays(6)
      const [s, logs, weekly] = await Promise.all([
        statsAPI.overview(),
        foodLogAPI.getByDate(todayStr()),
        foodLogAPI.weekly(start),
      ])
      setStats(s)
      setTodayLogs(logs)
      setWeekData(weekly)
    } catch (e) { toast(String(e), 'err') }
    setLoading(false)
  }, [toast])

  useEffect(() => { loadAll() }, [loadAll])

  const pct = stats?.targetKcal ? Math.min(100, Math.round(stats.todayKcal / stats.targetKcal * 100)) : 0
  const ringOffset = 339 - (339 * pct / 100)

  // Build weekly chart data
  const weekLabels = []
  const weekVals   = []
  const weekTarget = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i)
    const ds = d.toISOString().slice(0, 10)
    weekLabels.push(['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'][d.getDay()])
    const row = weekData.find(r => r.date === ds)
    weekVals.push(row ? parseInt(row.kcal) : 0)
    weekTarget.push(macros?.kcal || 0)
  }

  const chartData = {
    labels: weekLabels,
    datasets: [
      {
        label: 'Calories',
        data: weekVals,
        backgroundColor: weekVals.map((_, i) => i === 6 ? 'rgba(255,61,0,0.85)' : 'rgba(255,61,0,0.3)'),
        borderColor: 'rgba(255,61,0,0.9)',
        borderWidth: 1,
        borderRadius: 6,
      },
      {
        label: 'Objectif',
        data: weekTarget,
        type: 'line',
        borderColor: 'rgba(198,255,0,0.7)',
        borderWidth: 2,
        borderDash: [6, 4],
        pointRadius: 0,
        fill: false,
        tension: 0,
      }
    ]
  }

  const now = new Date()
  const days   = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi']
  const months = ['jan','fév','mar','avr','mai','jun','jul','aoû','sep','oct','nov','déc']
  const h = now.getHours()
  const greeting = h < 12 ? 'BONJOUR' : h < 18 ? 'BON APREM' : 'BONSOIR'

  const deleteFood = async (id) => {
    try {
      await foodLogAPI.delete(id)
      toast('Supprimé', 'ok')
      loadAll()
    } catch (e) { toast(String(e), 'err') }
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div className="spinner" style={{ width: 40, height: 40, borderWidth: 4 }} />
    </div>
  )

  return (
    <div className="page-enter">
      {/* Topbar */}
      <div className="page-topbar">
        <div>
          <div className="page-hero-title">{greeting} {(user?.first_name || '').toUpperCase()} 👋</div>
          <div className="page-subtitle">{days[now.getDay()]} {now.getDate()} {months[now.getMonth()]} {now.getFullYear()}</div>
        </div>
        <button className="btn btn-fire btn-sm" onClick={() => setShowModal(true)}>⚡ AJOUTER</button>
      </div>

      <div className="page-content">
        {/* Stat cards */}
        <div className="grid-4 mb28">
          {[
            { cls: 'fire', emoji: '🔥', label: 'Objectif',  value: (stats?.targetKcal||0).toLocaleString(), sub: 'kcal / jour', col: 'fire-c' },
            { cls: 'cyan', emoji: '🍽️', label: 'Consommé',  value: (stats?.todayKcal||0).toLocaleString(), sub: `${Math.max(0,(stats?.targetKcal||0)-(stats?.todayKcal||0))} restantes`, col: 'cyan-c' },
            { cls: 'lime', emoji: '💪', label: 'Protéines', value: `${stats?.todayProt||0}g`, sub: `/ ${macros?.prot||'—'}g`, col: 'lime-c' },
            { cls: 'purple', emoji: '⚖️', label: 'Poids actuel', value: stats?.currentWeight ? `${stats.currentWeight}` : '—', sub: stats?.targetWeight ? `${Math.abs(stats.currentWeight - stats.targetWeight).toFixed(1)} kg restant` : 'kg', col: 'purple-c' },
          ].map(s => (
            <div key={s.label} className={`stat-card ${s.cls}`}>
              <div className="stat-emoji">{s.emoji}</div>
              <div className="stat-label">{s.label}</div>
              <div className={`stat-value ${s.col}`}>{s.value}</div>
              <div className="stat-sub">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Macros + Today */}
        <div className="grid-2 mb28">
          {/* Ring + Macros */}
          <div className="card">
            <div className="card-title"><span>🧬 MACROS DU JOUR</span></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
              {/* Progress ring */}
              <div className="ring-wrap" style={{ width: 130, height: 130 }}>
                <svg width="130" height="130" viewBox="0 0 130 130">
                  <defs>
                    <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#ff3d00" />
                      <stop offset="100%" stopColor="#ff9100" />
                    </linearGradient>
                  </defs>
                  <circle cx="65" cy="65" r="54" fill="none" stroke="var(--blk4)" strokeWidth="12" />
                  <circle cx="65" cy="65" r="54" fill="none" stroke="url(#ringGrad)" strokeWidth="12"
                    strokeDasharray="339" strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.34,1.56,0.64,1)' }}
                  />
                </svg>
                <div className="ring-center">
                  <div className="ring-pct">{pct}%</div>
                  <div className="ring-lbl">OBJECTIF</div>
                </div>
              </div>

              {/* Bars */}
              <div style={{ flex: 1 }}>
                {[
                  { name: '🥩 PROTÉINES', cur: stats?.todayProt||0, max: macros?.prot||1, bg: 'linear-gradient(90deg,var(--cyan),var(--cyan2))', id: 'prot' },
                  { name: '🌾 GLUCIDES',  cur: stats?.todayCarbs||0,max: macros?.carbs||1,bg: 'linear-gradient(90deg,var(--lime),var(--lime2))', id: 'carbs' },
                  { name: '🥑 LIPIDES',   cur: stats?.todayFat||0,  max: macros?.fat||1,  bg: 'linear-gradient(90deg,var(--fire),var(--fire2))', id: 'fat' },
                ].map(m => (
                  <div key={m.id} className="macro-bar-wrap">
                    <div className="macro-bar-head">
                      <span className="macro-bar-name">{m.name}</span>
                      <span className="macro-bar-val">{m.cur} / {m.max}g</span>
                    </div>
                    <div className="macro-bar-track">
                      <div className="macro-bar-fill" style={{ background: m.bg, width: `${Math.min(100, Math.round(m.cur / m.max * 100))}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Today foods */}
          <div className="card">
            <div className="card-title">
              <span>🍽️ REPAS D'AUJOURD'HUI</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(true)}>+</button>
            </div>
            <div style={{ maxHeight: 210, overflowY: 'auto' }}>
              {todayLogs.length === 0 ? (
                <div className="empty-state"><div className="emo">🍽️</div><p>Aucun repas enregistré</p></div>
              ) : todayLogs.map(l => (
                <div key={l.id} className="food-item">
                  <div>
                    <div className="food-item-name">{l.food_name}</div>
                    <div className="food-item-detail">{l.qty_g}g · {MEAL_LABEL[l.meal] || l.meal}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="food-item-kcal">{Math.round(l.kcal)}</div>
                    <button className="btn btn-danger btn-sm" onClick={() => deleteFood(l.id)}>×</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Weekly chart */}
        <div className="card">
          <div className="card-title"><span>📈 ÉVOLUTION HEBDOMADAIRE</span></div>
          <div className="chart-box">
            <Bar data={chartData} options={CHART_OPTS} />
          </div>
        </div>
      </div>

      {showModal && <AddFoodModal onClose={() => setShowModal(false)} onAdded={loadAll} />}
    </div>
  )
}
