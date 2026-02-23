import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { profileAPI } from '../lib/api'
import { calcMacros, ALLERGENS, ACTIVITY_LEVELS, DIET_LABELS } from '../lib/nutrition'
import '../styles/auth.css'
import '../styles/components.css'

const GOALS = [
  { value: 'cutting',     emoji: '🔥', name: 'Sèche',          desc: 'Perte de masse grasse' },
  { value: 'bulking',     emoji: '💪', name: 'Prise de masse',  desc: 'Muscle & force' },
  { value: 'maintenance', emoji: '⚖️', name: 'Maintien',        desc: 'Équilibre stable' },
  { value: 'recomp',      emoji: '🔄', name: 'Recomposition',   desc: 'Muscle + perte grasse' },
]

const DIETS = Object.entries(DIET_LABELS).map(([value, label]) => ({ value, label }))

const FEATURES = [
  { icon: '📊', title: 'Suivi calories & macros', sub: 'Dashboard en temps réel avec graphiques' },
  { icon: '🔍', title: 'Base OpenFoodFacts',       sub: 'Recherche parmi des millions d\'aliments' },
  { icon: '⚖️', title: 'Suivi du poids',          sub: 'Courbe d\'évolution vers ton objectif' },
  { icon: '🤖', title: 'Coach IA personnalisé',    sub: 'Claude AI adapté à ton profil exact' },
]

// ─── WIZARD ───────────────────────────────────────────────
function Wizard({ onFinish }) {
  const toast = useToast()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    age: '', sex: 'male', height_cm: '', weight_kg: '',
    target_weight: '', activity_factor: '1.55',
    goal: 'cutting', diet: 'standard',
    allergies: [], excluded_foods: [],
  })
  const [excludeInput, setExcludeInput] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const next = () => {
    if (step === 1 && (!form.age || !form.height_cm || !form.weight_kg))
      return toast('Remplissez tous les champs', 'err')
    setStep(s => s + 1)
  }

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

  const finish = async () => {
    setSaving(true)
    try {
      await profileAPI.update({
        ...form,
        age:           parseInt(form.age),
        height_cm:     parseFloat(form.height_cm),
        weight_kg:     parseFloat(form.weight_kg),
        target_weight: parseFloat(form.target_weight) || parseFloat(form.weight_kg),
        activity_factor: parseFloat(form.activity_factor),
      })
      toast('🚀 Profil configuré ! Bienvenue !', 'ok')
      onFinish()
    } catch (e) { toast(String(e), 'err') }
    setSaving(false)
  }

  const STEP_TITLES = ['', 'MES INFOS PHYSIQUES', 'MON OBJECTIF', 'RÉGIME & ALLERGÈNES', 'ALIMENTS EXCLUS']

  return (
    <div className="wizard-overlay">
      <div className="wizard-box">
        <div className="wizard-header">
          <div className="wizard-step-label">ÉTAPE {step} / 4</div>
          <div className="wizard-title">{STEP_TITLES[step]}</div>
          <div className="wizard-dots">
            {[1,2,3,4].map(i => (
              <div key={i} className={`wdot ${i < step ? 'done' : i === step ? 'active' : ''}`} />
            ))}
          </div>
        </div>

        <div className="wizard-body">
          {/* Step 1 */}
          {step === 1 && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Âge</label>
                  <input className="form-input" type="number" placeholder="25" value={form.age} onChange={e => set('age', e.target.value)} />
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
                  <input className="form-input" type="number" placeholder="175" value={form.height_cm} onChange={e => set('height_cm', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Poids actuel (kg)</label>
                  <input className="form-input" type="number" placeholder="75" step="0.1" value={form.weight_kg} onChange={e => set('weight_kg', e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Niveau d'activité</label>
                <select className="form-input" value={form.activity_factor} onChange={e => set('activity_factor', e.target.value)}>
                  {ACTIVITY_LEVELS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
              </div>
            </>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <>
              <div className="goal-grid">
                {GOALS.map(g => (
                  <div key={g.value} className={`goal-card ${form.goal === g.value ? 'sel' : ''}`} onClick={() => set('goal', g.value)}>
                    <div className="emo">{g.emoji}</div>
                    <div className="gname">{g.name}</div>
                    <div className="gdesc">{g.desc}</div>
                  </div>
                ))}
              </div>
              <div className="form-group" style={{ marginTop: 16 }}>
                <label className="form-label">Poids cible (kg)</label>
                <input className="form-input" type="number" placeholder="70" step="0.1" value={form.target_weight} onChange={e => set('target_weight', e.target.value)} />
              </div>
            </>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <>
              <div className="form-group">
                <label className="form-label">Type de régime</label>
                <div className="chips">
                  {DIETS.map(d => (
                    <span key={d.value} className={`chip ${form.diet === d.value ? 'on' : ''}`} onClick={() => set('diet', d.value)}>{d.label}</span>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">⚠️ Allergènes à éviter</label>
                <div className="chips">
                  {ALLERGENS.map(a => (
                    <span key={a.key} className={`chip danger ${form.allergies.includes(a.key) ? 'on' : ''}`} onClick={() => toggleAllergy(a.key)}>{a.label}</span>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Step 4 */}
          {step === 4 && (
            <>
              <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 14 }}>
                Aliments à ne jamais afficher dans tes recommandations :
              </p>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                <input className="form-input" type="text" placeholder="ex: brocoli, anchois..."
                  value={excludeInput} onChange={e => setExcludeInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addExclude()} />
                <button className="btn btn-ghost btn-sm" onClick={addExclude}>+</button>
              </div>
              <div className="chips">
                {form.excluded_foods.map(item => (
                  <span key={item} className="chip on" style={{ cursor: 'default' }}>
                    {item} <span style={{ cursor: 'pointer', marginLeft: 6 }} onClick={() => set('excluded_foods', form.excluded_foods.filter(x => x !== item))}>×</span>
                  </span>
                ))}
              </div>
              <div className="tip-box" style={{ marginTop: 16 }}>
                <strong>🚀 Tout est prêt !</strong> Tes calories seront calculées avec la formule Mifflin-St Jeor adaptée à ton objectif.
              </div>
            </>
          )}

          {/* Footer buttons */}
          <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
            {step > 1 && <button className="btn btn-ghost btn-sm" onClick={() => setStep(s => s - 1)}>← Retour</button>}
            {step < 4
              ? <button className="btn btn-fire" onClick={next}>SUIVANT →</button>
              : <button className="btn btn-fire" onClick={finish} disabled={saving}>
                  {saving ? <span className="spinner" /> : 'LANCER MON PROFIL ⚡'}
                </button>
            }
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── MAIN AUTH PAGE ─────────────────────────────────────
export default function Auth() {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [tab, setTab]     = useState('login')
  const [loading, setLoading] = useState(false)
  const [showWizard, setShowWizard] = useState(false)

  const [loginForm, setLogin] = useState({ email: '', password: '' })
  const [regForm, setReg]     = useState({ firstName: '', lastName: '', email: '', password: '' })

  const doLogin = async () => {
    if (!loginForm.email || !loginForm.password) return toast('Remplissez tous les champs', 'err')
    setLoading(true)
    try {
      const res = await login(loginForm.email, loginForm.password)
      if (!res.hasProfile) setShowWizard(true)
      else navigate('/')
    } catch (e) { toast(String(e), 'err') }
    setLoading(false)
  }

  const doRegister = async () => {
    if (!regForm.firstName || !regForm.email || !regForm.password) return toast('Remplissez tous les champs', 'err')
    if (regForm.password.length < 6) return toast('Mot de passe trop court (min 6)', 'err')
    setLoading(true)
    try {
      await register(regForm)
      setShowWizard(true)
    } catch (e) { toast(String(e), 'err') }
    setLoading(false)
  }

  const demoLogin = () => {
    setLogin({ email: 'demo@nutrical.app', password: 'demo1234' })
    setTimeout(doLogin, 100)
  }

  return (
    <>
      <div className="auth-screen">
        {/* Promo panel */}
        <div className="auth-promo">
          <div className="auth-promo-logo">NUTRI<br />CALC</div>
          <div className="auth-promo-tag">⚡ Track. Eat. Perform.</div>
          <div className="auth-features">
            {FEATURES.map(f => (
              <div key={f.title} className="auth-feature">
                <div className="auth-feature-icon">{f.icon}</div>
                <div>
                  <div className="auth-feature-title">{f.title}</div>
                  <div className="auth-feature-sub">{f.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Form panel */}
        <div className="auth-form-panel">
          <div className="auth-box">
            <div className="auth-box-title">{tab === 'login' ? 'CONNEXION' : 'INSCRIPTION'}</div>
            <div className="auth-box-sub">{tab === 'login' ? 'Accède à ton espace personnel' : 'Crée ton compte gratuitement'}</div>

            <div className="auth-tabs">
              <button className={`auth-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => setTab('login')}>Connexion</button>
              <button className={`auth-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => setTab('register')}>Inscription</button>
            </div>

            {tab === 'login' ? (
              <>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" placeholder="vous@email.com"
                    value={loginForm.email} onChange={e => setLogin({ ...loginForm, email: e.target.value })}
                    onKeyDown={e => e.key === 'Enter' && doLogin()} />
                </div>
                <div className="form-group">
                  <label className="form-label">Mot de passe</label>
                  <input className="form-input" type="password" placeholder="••••••••"
                    value={loginForm.password} onChange={e => setLogin({ ...loginForm, password: e.target.value })}
                    onKeyDown={e => e.key === 'Enter' && doLogin()} />
                </div>
                <button className="btn btn-fire btn-full" onClick={doLogin} disabled={loading} style={{ marginTop: 4 }}>
                  {loading ? <span className="spinner" /> : 'SE CONNECTER ⚡'}
                </button>
                <div className="demo-link">
                  Démo rapide : <button onClick={demoLogin}>demo@nutrical.app</button> / demo1234
                </div>
              </>
            ) : (
              <>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Prénom</label>
                    <input className="form-input" type="text" placeholder="Jean"
                      value={regForm.firstName} onChange={e => setReg({ ...regForm, firstName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Nom</label>
                    <input className="form-input" type="text" placeholder="Dupont"
                      value={regForm.lastName} onChange={e => setReg({ ...regForm, lastName: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" placeholder="vous@email.com"
                    value={regForm.email} onChange={e => setReg({ ...regForm, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Mot de passe (min 6 car.)</label>
                  <input className="form-input" type="password" placeholder="••••••••"
                    value={regForm.password} onChange={e => setReg({ ...regForm, password: e.target.value })}
                    onKeyDown={e => e.key === 'Enter' && doRegister()} />
                </div>
                <button className="btn btn-fire btn-full" onClick={doRegister} disabled={loading} style={{ marginTop: 4 }}>
                  {loading ? <span className="spinner" /> : 'CRÉER MON COMPTE →'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {showWizard && <Wizard onFinish={() => { setShowWizard(false); navigate('/') }} />}
    </>
  )
}
