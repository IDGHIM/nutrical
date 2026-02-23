import { useState, useEffect } from 'react'
import { favoritesAPI } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { todayStr } from '../lib/nutrition'
import '../styles/quicktools.css'

const MEALS = [
  { value: 'breakfast', label: '🌅 Petit-déjeuner' },
  { value: 'lunch',     label: '☀️ Déjeuner' },
  { value: 'dinner',    label: '🌙 Dîner' },
  { value: 'snack',     label: '🍎 Collation' },
]

export default function FavoritesModal({ onClose, onAdded, currentDate }) {
  const toast = useToast()
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading]     = useState(true)
  const [applying, setApplying]   = useState(null)
  const [targetMeal, setTargetMeal] = useState('lunch')

  useEffect(() => {
    favoritesAPI.getAll()
      .then(setFavorites)
      .catch(() => toast('Impossible de charger les favoris', 'err'))
      .finally(() => setLoading(false))
  }, [])

  const useFav = async (fav) => {
    setApplying(fav.id)
    try {
      const added = await favoritesAPI.use(fav.id, {
        date: currentDate || todayStr(),
        meal: targetMeal,
      })
      toast(`✅ "${fav.name}" ajouté au journal !`, 'ok')
      onAdded && onAdded(added)
      onClose()
    } catch (e) { toast(String(e), 'err') }
    setApplying(null)
  }

  const deleteFav = async (id) => {
    if (!confirm('Supprimer ce favori ?')) return
    try {
      await favoritesAPI.delete(id)
      setFavorites(f => f.filter(x => x.id !== id))
      toast('Favori supprimé', 'ok')
    } catch (e) { toast(String(e), 'err') }
  }

  return (
    <div className="qt-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="qt-modal">
        <div className="qt-modal-header">
          <div className="qt-modal-title">⭐ MES FAVORIS</div>
          <button className="qt-modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="qt-modal-body">
          {/* Choisir le repas cible */}
          <div style={{ marginBottom: 18 }}>
            <label className="form-label">Ajouter dans quel repas ?</label>
            <select className="form-select" value={targetMeal} onChange={e => setTargetMeal(e.target.value)}>
              {MEALS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: 30 }}>
              <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
            </div>
          ) : favorites.length === 0 ? (
            <div className="qt-empty">
              <div className="qt-empty-icon">⭐</div>
              <div>Aucun favori enregistré</div>
              <div style={{ fontSize: 12, marginTop: 6, color: 'var(--muted2)' }}>
                Sauvegarde un repas depuis le journal pour le retrouver ici
              </div>
            </div>
          ) : (
            <div className="fav-list">
              {favorites.map(fav => (
                <div key={fav.id} className="fav-card">
                  <div className="fav-card-icon">⭐</div>
                  <div className="fav-card-info">
                    <div className="fav-card-name">{fav.name}</div>
                    <div className="fav-card-meta">
                      <span className="fav-card-macro fire-c">{fav.total_kcal} kcal</span>
                      <span className="fav-card-macro cyan-c">{fav.total_prot}g prot</span>
                      <span className="fav-card-macro lime-c">{fav.total_carbs}g gluc</span>
                      <span className="fav-card-macro">{fav.total_fat}g lip</span>
                      {fav.use_count > 0 && <span className="fav-card-macro">× {fav.use_count}</span>}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted2)', marginTop: 4 }}>
                      {(fav.items || []).length} aliment{fav.items?.length > 1 ? 's' : ''}
                    </div>
                  </div>
                  <div className="fav-card-actions">
                    <button
                      className="fav-use-btn"
                      onClick={() => useFav(fav)}
                      disabled={applying === fav.id}
                    >
                      {applying === fav.id ? '...' : '+ AJOUTER'}
                    </button>
                    <button className="fav-del-btn" onClick={() => deleteFav(fav.id)}>×</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
