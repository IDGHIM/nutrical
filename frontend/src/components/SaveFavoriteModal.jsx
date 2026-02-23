import { useState } from 'react'
import { favoritesAPI } from '../lib/api'
import { useToast } from '../context/ToastContext'
import '../styles/quicktools.css'

export default function SaveFavoriteModal({ items, mealLabel, onClose }) {
  const toast = useToast()
  const [name, setName]       = useState(`${mealLabel} du ${new Date().toLocaleDateString('fr-FR')}`)
  const [saving, setSaving]   = useState(false)

  const save = async () => {
    if (!name.trim()) return toast('Donne un nom à ce favori', 'err')
    setSaving(true)
    try {
      await favoritesAPI.create({ name: name.trim(), items })
      toast(`⭐ "${name}" sauvegardé !`, 'ok')
      onClose()
    } catch (e) { toast(String(e), 'err') }
    setSaving(false)
  }

  const totalKcal = items.reduce((s, i) => s + (parseFloat(i.kcal) || 0), 0)

  return (
    <div className="qt-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="qt-modal">
        <div className="qt-modal-header">
          <div className="qt-modal-title">⭐ SAUVEGARDER EN FAVORI</div>
          <button className="qt-modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="qt-modal-body">
          {/* Aperçu des aliments */}
          <div style={{ background: 'var(--blk4)', borderRadius: 'var(--radius-sm)', padding: '12px 14px', marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', letterSpacing: 1, marginBottom: 8 }}>
              {items.length} ALIMENT{items.length > 1 ? 'S' : ''} · {Math.round(totalKcal)} KCAL
            </div>
            {items.map((item, i) => (
              <div key={i} style={{ fontSize: 12, color: 'var(--white)', fontWeight: 700, padding: '3px 0', borderBottom: i < items.length - 1 ? '1px solid var(--border)' : 'none' }}>
                {item.food_name} <span style={{ color: 'var(--muted)', fontWeight: 600 }}>· {item.qty_g}g · {Math.round(item.kcal)} kcal</span>
              </div>
            ))}
          </div>

          {/* Nom */}
          <div className="form-group">
            <label className="form-label">Nom du favori</label>
            <input
              className="form-input"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ex: Mon petit-déj habituel"
              maxLength={80}
              autoFocus
            />
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onClose}>Annuler</button>
            <button className="btn btn-fire" style={{ flex: 1 }} onClick={save} disabled={saving}>
              {saving ? 'Sauvegarde...' : '⭐ SAUVEGARDER'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
