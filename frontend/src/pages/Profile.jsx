import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { ALLERGENS, ACTIVITY_LEVELS, GOAL_LABELS, DIET_LABELS, calcMacros } from '../lib/nutrition'
import '../styles/components.css'
import '../styles/sidebar.css'

const GOALS = [
  { value: 'cutting',     label: '🔥 Sèche',          desc: 'Perte de masse grasse' },
  { value: 'bulking',     label: '💪 Prise de masse',  desc: 'Muscle & force' },
  { value: 'maintenance', label: '⚖️ Maintien',        desc: 'Équilibre stable' },
  { value: 'recomp',      label: '🔄 Recomposition',   desc: 'Muscle + perte grasse' },
]

const DIETS = Object.entries(DIET_LABELS).map(([value, label]) => ({ value, label }))

export default function Profile() {
  const { profile, updateProfile } = useAuth()
  const toast = useToast()

  const [form, setForm] = useState({
    age: '', sex: 'male', height_cm: '', weight_kg: '',
    target_weight: '', activity_factor: '1.55',
    goal: 'cutting', diet: 'standard',
    allergies: [], excluded_foods: [],
  })
  const [excludeInput, setExcludeInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [liveCalcs, setLiveCalcs] = useState(null)

  useEffect(() => {
    if (profile) {
      setForm({
        age:             profile.age || '',
        sex:             profile.sex || 'male',
        height_cm:       profile.height_cm || '',
        weight_kg:       profile.weight_kg || '',
        target_weight:   profile.target_weight || '',
        activity_factor: String(profile.activity_factor || '1.55'),
        goal:            profile.goal || 'cutting',
        diet:            profile.diet || 'standard',
        allergies:       profile.allergies || [],
        excluded_foods:  profile.excluded_foods || [],
      })
    }
  }, [profile])

  // Live recalc on form change
  useEffect(() => {
    if (form.age && form.height_cm && form.weight_kg) {
      try {
        const m = calcMacros({
          ...form,
          age:        parseInt(form.age),
          height_cm:  parseFloat(form.height_cm),
          weight_kg:  parseFloat(form.weight_kg),
          activity_factor: parseFloat(form.activity_factor),
        })
        setLiveCalcs(m)
      } catch { setLiveCalcs(null) }
    }
  }, [form])

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const toggleAllergy = (key) => {
    const cur = form.allergies
    set('allergies', cur.includes(key) ? cur.filter(x => x !== key) : [...cur, key])
  }

  const addExclude = () => {
    const v = excludeInput.trim()
    if (!v || form.excluded_foods.includes(v)) return
    set('excluded_foods', [...form.excluded_foods, v])
    setExcludeInput('')
  }

  const removeExclude = (item) => set('excluded_foods', form.excluded_foods.filter(x => x !== item))

  const save = async () => {
    if (!form.age || !form.height_cm || !form.weight_kg) return toast('Remplissez tous les champs', 'err')
    setSaving(true)
    try {
      await updateProfile({
        ...form,
        age:          parseInt(form.age),
        height_cm:    parseFloat(form.height_cm),
        weight_kg:    parseFloat(form.weight_kg),
        target_weight:parseFloat(form.target_weight) || parseFloat(form.weight_kg),
        activity_factor: parseFloat(form.activity_factor),
      })
      toast('Profil sauvegardé ✓', 'ok')
    } catch (e) { toast(String(e), 'err') }
    setSaving(false)
  }

  return (
    <div className="page-enter">
      <div className="page-topbar">
        <div>
          <div className="page-hero-title">MON PROFIL</div>
          <div className="page-subtitle">Modifier vos informations et préférences</div>
        </div>
        <button className="btn btn-fire btn-sm" onClick={save} disabled={saving}>
          {saving ? <span className="spinner" /> : 'SAUVEGARDER ✓'}
        </button>
      </div>

      <div className="page-content">
        <div className="grid-2">
          {/* Left col: forms */}
          <div>
            {/* Physical infos */}
            <div className="card mb20">
              <div className="card-title"><span>📋 INFORMATIONS</span></div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Âge</label>
                  <input className="form-input" type="number" value={form.age} onChange={e => set('age', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Sexe</label>
                  <select className="form-input" value={form.sex} onChange={e => set('sex', e.target.value)}>
                    <option value="male">Homme</option>
                    <option value="female">Femme</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Taille (cm)</label>
                  <input className="form-input" type="number" value={form.height_cm} onChange={e => set('height_cm', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Poids (kg)</label>
                  <input className="form-input" type="number" step="0.1" value={form.weight_kg} onChange={e => set('weight_kg', e.target.value)} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Poids cible (kg)</label>
                  <input className="form-input" type="number" step="0.1" value={form.target_weight} onChange={e => set('target_weight', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Activité</label>
                  <select className="form-input" value={form.activity_factor} onChange={e => set('activity_factor', e.target.value)}>
                    {ACTIVITY_LEVELS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Objectif */}
            <div className="card mb20">
              <div className="card-title"><span>🎯 OBJECTIF</span></div>
              <div className="goal-grid">
                {GOALS.map(g => (
                  <div key={g.value}
                    className={`goal-card ${form.goal === g.value ? 'sel' : ''}`}
                    onClick={() => set('goal', g.value)}>
                    <div className="emo">{g.label.split(' ')[0]}</div>
                    <div className="gname">{g.label.split(' ').slice(1).join(' ')}</div>
                    <div className="gdesc">{g.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Régime */}
            <div className="card mb20">
              <div className="card-title"><span>🌿 RÉGIME ALIMENTAIRE</span></div>
              <div className="chips">
                {DIETS.map(d => (
                  <span key={d.value} className={`chip ${form.diet === d.value ? 'on' : ''}`}
                    onClick={() => set('diet', d.value)}>{d.label}</span>
                ))}
              </div>
            </div>

            {/* Allergènes */}
            <div className="card mb20">
              <div className="card-title"><span>⚠️ ALLERGÈNES</span></div>
              <div className="chips">
                {ALLERGENS.map(a => (
                  <span key={a.key} className={`chip danger ${form.allergies.includes(a.key) ? 'on' : ''}`}
                    onClick={() => toggleAllergy(a.key)}>{a.label}</span>
                ))}
              </div>
            </div>

            {/* Exclusions */}
            <div className="card">
              <div className="card-title"><span>🚫 ALIMENTS EXCLUS</span></div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                <input className="form-input" type="text" placeholder="Ajouter un aliment..."
                  value={excludeInput} onChange={e => setExcludeInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addExclude()} />
                <button className="btn btn-ghost btn-sm" onClick={addExclude}>+</button>
              </div>
              <div className="chips">
                {form.excluded_foods.map(item => (
                  <span key={item} className="chip on" style={{ cursor: 'default' }}>
                    {item}
                    <span style={{ cursor: 'pointer', marginLeft: 6 }} onClick={() => removeExclude(item)}>×</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right col: live calculations */}
          <div>
            <div className="card mb20">
              <div className="card-title"><span>🔥 MES BESOINS (TEMPS RÉEL)</span></div>
              <div className="grid-2" style={{ gap: 10, marginBottom: 16 }}>
                {[
                  { label: 'MÉTABOLISME BASE', val: liveCalcs?.bmr, col: 'fire-c' },
                  { label: 'MAINTENANCE (TDEE)', val: liveCalcs?.tdee, col: 'cyan-c' },
                  { label: 'OBJECTIF', val: liveCalcs?.kcal, col: 'lime-c' },
                  { label: 'DÉFICIT / SURPLUS',  val: liveCalcs ? (liveCalcs.kcal - liveCalcs.tdee > 0 ? '+' : '') + (liveCalcs.kcal - liveCalcs.tdee) : null, col: 'purple-c' },
                ].map(c => (
                  <div key={c.label} style={{ background: 'var(--blk4)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 16, textAlign: 'center' }}>
                    <div className="label-caps" style={{ marginBottom: 6 }}>{c.label}</div>
                    <div className={`stat-value ${c.col}`} style={{ fontSize: 28 }}>
                      {c.val?.toLocaleString() ?? '—'}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>kcal/j</div>
                  </div>
                ))}
              </div>

              {liveCalcs && (
                <div className="tip-box">
                  <strong>MACROS CIBLES :</strong><br />
                  🥩 Protéines : <strong>{liveCalcs.prot}g</strong> &nbsp;|&nbsp;
                  🌾 Glucides : <strong>{liveCalcs.carbs}g</strong> &nbsp;|&nbsp;
                  🥑 Lipides : <strong>{liveCalcs.fat}g</strong>
                </div>
              )}
            </div>

            {/* Formula explanation */}
            <div className="card">
              <div className="card-title"><span>📐 FORMULE UTILISÉE</span></div>
              <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7 }}>
                <div style={{ marginBottom: 12 }}>
                  <strong style={{ color: 'var(--fire)' }}>Mifflin-St Jeor</strong><br />
                  Homme : 10×poids + 6.25×taille − 5×âge + 5<br />
                  Femme : 10×poids + 6.25×taille − 5×âge − 161
                </div>
                <div style={{ marginBottom: 12 }}>
                  <strong style={{ color: 'var(--cyan)' }}>TDEE</strong> = BMR × facteur d'activité
                </div>
                <div>
                  <strong style={{ color: 'var(--lime)' }}>Ajustements objectif</strong><br />
                  🔥 Sèche : TDEE − 500 kcal<br />
                  💪 Masse : TDEE + 300 kcal<br />
                  🔄 Recomp : TDEE − 200 kcal<br />
                  ⚖️ Maintien : = TDEE
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
