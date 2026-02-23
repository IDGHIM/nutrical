import { useState, useEffect, useCallback } from 'react'
import { foodLogAPI } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { todayStr } from '../lib/nutrition'
import AddFoodModal      from '../components/AddFoodModal'
import FavoritesModal    from '../components/FavoritesModal'
import SaveFavoriteModal from '../components/SaveFavoriteModal'
import CopyJournalModal  from '../components/CopyJournalModal'
import RecipesModal      from '../components/RecipesModal'
import '../styles/components.css'
import '../styles/sidebar.css'
import '../styles/quicktools.css'

const MEALS = [
  { key: 'breakfast', label: '🌅 Petit-déjeuner' },
  { key: 'lunch',     label: '☀️ Déjeuner' },
  { key: 'dinner',    label: '🌙 Dîner' },
  { key: 'snack',     label: '🍎 Collation' },
]

export default function Journal() {
  const { macros } = useAuth()
  const toast = useToast()
  const [date, setDate]       = useState(todayStr())
  const [logs, setLogs]       = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  // Modals
  const [showAdd,     setShowAdd]     = useState(false)
  const [showFavs,    setShowFavs]    = useState(false)
  const [showCopy,    setShowCopy]    = useState(false)
  const [showRecipes, setShowRecipes] = useState(false)
  const [saveFavData, setSaveFavData] = useState(null) // { items, mealLabel }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [l, s] = await Promise.all([
        foodLogAPI.getByDate(date),
        foodLogAPI.summary(date),
      ])
      setLogs(l)
      setSummary(s)
    } catch (e) { toast(String(e), 'err') }
    setLoading(false)
  }, [date, toast])

  useEffect(() => { load() }, [load])

  const deleteFood = async (id) => {
    try {
      await foodLogAPI.delete(id)
      toast('Supprimé', 'ok')
      load()
    } catch (e) { toast(String(e), 'err') }
  }

  const openSaveFav = (mealKey, mealLabel) => {
    const items = logs.filter(l => l.meal === mealKey)
    if (!items.length) return toast('Aucun aliment dans ce repas', 'err')
    setSaveFavData({ items, mealLabel })
  }

  const totals = summary?.totals || {}

  return (
    <div className="page-enter">
      <div className="page-topbar">
        <div>
          <div className="page-hero-title">JOURNAL</div>
          <div className="page-subtitle">Suivi détaillé de vos apports</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <input type="date" className="form-input" style={{ width: 170 }} value={date} onChange={e => setDate(e.target.value)} />
          <button className="btn btn-fire btn-sm" onClick={() => setShowAdd(true)}>+ AJOUTER</button>
        </div>
      </div>

      <div className="page-content">

        {/* ─── BARRE D'OUTILS RAPIDES ─── */}
        <div className="journal-toolbar">
          <button className="journal-toolbar-btn fire" onClick={() => setShowFavs(true)}>
            ⭐ Favoris
          </button>
          <button className="journal-toolbar-btn cyan" onClick={() => setShowRecipes(true)}>
            🍳 Mes recettes
          </button>
          <button className="journal-toolbar-btn lime" onClick={() => setShowCopy(true)}>
            📋 Copier un jour
          </button>
        </div>

        {/* ─── TOTAUX JOURNALIERS ─── */}
        <div className="grid-4 mb28">
          {[
            { cls: 'fire',   label: 'Calories',  val: Math.round(totals.kcal   ||0).toLocaleString(), sub: `/ ${macros?.kcal||'—'} kcal`, col: 'fire-c' },
            { cls: 'cyan',   label: 'Protéines', val: `${Math.round(totals.prot_g  ||0)}g`, sub: `/ ${macros?.prot||'—'}g`, col: 'cyan-c' },
            { cls: 'lime',   label: 'Glucides',  val: `${Math.round(totals.carbs_g ||0)}g`, sub: `/ ${macros?.carbs||'—'}g`, col: 'lime-c' },
            { cls: 'purple', label: 'Lipides',   val: `${Math.round(totals.fat_g   ||0)}g`, sub: `/ ${macros?.fat||'—'}g`, col: 'purple-c' },
          ].map(s => (
            <div key={s.label} className={`stat-card ${s.cls}`}>
              <div className="stat-label">{s.label}</div>
              <div className={`stat-value ${s.col}`} style={{ fontSize: 36 }}>{s.val}</div>
              <div className="stat-sub">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* ─── REPAS ─── */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <span className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
          </div>
        ) : MEALS.map(m => {
          const items   = logs.filter(l => l.meal === m.key)
          const mealSum = summary?.byMeal?.find(b => b.meal === m.key)
          return (
            <div key={m.key} className="card mb20">
              <div className="card-title">
                <span>{m.label}</span>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {items.length > 0 && (
                    <button
                      className="meal-save-btn"
                      onClick={() => openSaveFav(m.key, m.label)}
                      title="Sauvegarder ce repas en favori"
                    >
                      ⭐ Sauvegarder
                    </button>
                  )}
                  <span className="badge badge-fire">{Math.round(mealSum?.kcal||0)} kcal</span>
                </div>
              </div>

              {items.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--muted2)', padding: '6px 0' }}>Aucun aliment</div>
              ) : items.map(l => (
                <div key={l.id} className="food-item">
                  <div>
                    <div className="food-item-name">{l.food_name}</div>
                    <div className="food-item-detail">
                      {l.qty_g}g · {Math.round(l.kcal)} kcal ·{' '}
                      <span className="cyan-c">{l.prot_g}g P</span> ·{' '}
                      <span className="lime-c">{l.carbs_g}g G</span> ·{' '}
                      <span style={{ color: 'var(--muted)' }}>{l.fat_g}g L</span>
                    </div>
                  </div>
                  <button className="food-item-del" onClick={() => deleteFood(l.id)}>×</button>
                </div>
              ))}

              <button
                className="btn btn-ghost btn-sm"
                style={{ marginTop: items.length ? 10 : 0, width: '100%' }}
                onClick={() => setShowAdd(true)}
              >
                + Ajouter un aliment
              </button>
            </div>
          )
        })}
      </div>

      {/* ─── MODALS ─── */}
      {showAdd && (
        <AddFoodModal
          defaultDate={date}
          onClose={() => setShowAdd(false)}
          onAdded={() => { setShowAdd(false); load() }}
        />
      )}

      {showFavs && (
        <FavoritesModal
          currentDate={date}
          onClose={() => setShowFavs(false)}
          onAdded={() => load()}
        />
      )}

      {showRecipes && (
        <RecipesModal
          currentDate={date}
          onClose={() => setShowRecipes(false)}
          onAdded={() => load()}
        />
      )}

      {showCopy && (
        <CopyJournalModal
          currentDate={date}
          onClose={() => setShowCopy(false)}
          onCopied={() => load()}
        />
      )}

      {saveFavData && (
        <SaveFavoriteModal
          items={saveFavData.items}
          mealLabel={saveFavData.mealLabel}
          onClose={() => setSaveFavData(null)}
        />
      )}
    </div>
  )
}
