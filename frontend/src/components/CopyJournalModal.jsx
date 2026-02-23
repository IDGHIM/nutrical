import { useState } from 'react'
import { copyJournalAPI } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { todayStr } from '../lib/nutrition'
import '../styles/quicktools.css'

const MEALS_OPTIONS = [
  { value: 'breakfast', label: '🌅 Petit-déjeuner' },
  { value: 'lunch',     label: '☀️ Déjeuner' },
  { value: 'dinner',    label: '🌙 Dîner' },
  { value: 'snack',     label: '🍎 Collation' },
]

function getRelativeDate(offset) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

function getLabelForDate(dateStr) {
  const today = todayStr()
  const yesterday = getRelativeDate(-1)
  const twoDays = getRelativeDate(-2)
  if (dateStr === today) return "Aujourd'hui"
  if (dateStr === yesterday) return 'Hier'
  if (dateStr === twoDays) return 'Avant-hier'
  return new Date(dateStr).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })
}

export default function CopyJournalModal({ currentDate, onClose, onCopied }) {
  const toast   = useToast()
  const today   = todayStr()
  const [fromDate, setFromDate]   = useState(getRelativeDate(-1))
  const [selectedMeals, setSelectedMeals] = useState(['breakfast', 'lunch', 'dinner', 'snack'])
  const [copying, setCopying]     = useState(false)

  const SHORTCUTS = [
    { label: 'Hier',        date: getRelativeDate(-1) },
    { label: 'Avant-hier',  date: getRelativeDate(-2) },
    { label: 'Il y a 7j',   date: getRelativeDate(-7) },
    { label: 'Il y a 14j',  date: getRelativeDate(-14) },
  ]

  const toggleMeal = (meal) => {
    setSelectedMeals(prev =>
      prev.includes(meal) ? prev.filter(m => m !== meal) : [...prev, meal]
    )
  }

  const handleCopy = async () => {
    if (!fromDate) return toast('Sélectionne une date source', 'err')
    if (fromDate === currentDate) return toast('La date source et la destination sont identiques', 'err')
    if (!selectedMeals.length) return toast('Sélectionne au moins un repas', 'err')
    setCopying(true)
    try {
      const result = await copyJournalAPI.copy(fromDate, currentDate || today, selectedMeals)
      toast(`✅ ${result.copied} aliment${result.copied > 1 ? 's' : ''} copiés !`, 'ok')
      onCopied && onCopied(result.items)
      onClose()
    } catch (e) { toast(String(e), 'err') }
    setCopying(false)
  }

  return (
    <div className="qt-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="qt-modal">
        <div className="qt-modal-header">
          <div className="qt-modal-title">📋 COPIER UN JOURNAL</div>
          <button className="qt-modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="qt-modal-body">
          <div className="copy-journal-body">

            {/* Raccourcis rapides */}
            <div>
              <label className="form-label">Raccourcis rapides</label>
              <div className="copy-day-shortcuts">
                {SHORTCUTS.map(s => (
                  <button
                    key={s.date}
                    className={`copy-day-btn ${fromDate === s.date ? 'selected' : ''}`}
                    onClick={() => setFromDate(s.date)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Date personnalisée */}
            <div className="form-group">
              <label className="form-label">Ou choisir une date</label>
              <input
                type="date"
                className="form-input"
                value={fromDate}
                max={today}
                onChange={e => setFromDate(e.target.value)}
              />
            </div>

            {/* Repas à copier */}
            <div>
              <label className="form-label">Repas à copier</label>
              <div className="copy-meal-checkboxes">
                {MEALS_OPTIONS.map(m => (
                  <div key={m.value} className="copy-meal-check" onClick={() => toggleMeal(m.value)}>
                    <input
                      type="checkbox"
                      checked={selectedMeals.includes(m.value)}
                      onChange={() => toggleMeal(m.value)}
                      onClick={e => e.stopPropagation()}
                    />
                    <label>{m.label}</label>
                  </div>
                ))}
              </div>
            </div>

            {/* Résumé */}
            {fromDate && (
              <div style={{ background: 'var(--blk4)', borderRadius: 'var(--radius-sm)', padding: '12px 14px', fontSize: 13, color: 'var(--muted)', fontWeight: 600 }}>
                📋 Copier <strong style={{ color: 'var(--white)' }}>{getLabelForDate(fromDate)}</strong> → <strong style={{ color: 'var(--lime)' }}>{getLabelForDate(currentDate || today)}</strong>
                <br />Repas : {selectedMeals.map(m => MEALS_OPTIONS.find(o => o.value === m)?.label).join(', ')}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onClose}>Annuler</button>
              <button className="btn btn-fire" style={{ flex: 1 }} onClick={handleCopy} disabled={copying}>
                {copying ? 'Copie en cours...' : '📋 COPIER'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
