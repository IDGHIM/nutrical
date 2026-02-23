import { useState, useCallback, useRef, useEffect } from 'react'
import { foodSearchAPI, foodLogAPI } from '../lib/api'
import { todayStr } from '../lib/nutrition'
import { useToast } from '../context/ToastContext'
import '../styles/components.css'

const MEAL_OPTIONS = [
  { value: 'breakfast', label: '🌅 Petit-déjeuner' },
  { value: 'lunch',     label: '☀️ Déjeuner' },
  { value: 'dinner',    label: '🌙 Dîner' },
  { value: 'snack',     label: '🍎 Collation' },
]

// Base locale d'aliments courants (fallback si OpenFoodFacts inaccessible)
const LOCAL_FOODS = [
  { id:'l1',  name:'Blanc de poulet cuit',    kcal:165, prot_g:31,  carbs_g:0,   fat_g:3.6, fiber_g:0 },
  { id:'l2',  name:'Oeuf entier',             kcal:155, prot_g:13,  carbs_g:1.1, fat_g:11,  fiber_g:0 },
  { id:'l3',  name:'Riz blanc cuit',          kcal:130, prot_g:2.7, carbs_g:28,  fat_g:0.3, fiber_g:0.4 },
  { id:'l4',  name:'Riz complet cuit',        kcal:111, prot_g:2.6, carbs_g:23,  fat_g:0.9, fiber_g:1.8 },
  { id:'l5',  name:"Flocons d'avoine",        kcal:379, prot_g:13,  carbs_g:67,  fat_g:7,   fiber_g:10 },
  { id:'l6',  name:'Pâtes cuites',            kcal:157, prot_g:5.8, carbs_g:31,  fat_g:0.9, fiber_g:1.8 },
  { id:'l7',  name:'Patate douce cuite',      kcal:86,  prot_g:1.6, carbs_g:20,  fat_g:0.1, fiber_g:3 },
  { id:'l8',  name:'Pomme de terre cuite',    kcal:87,  prot_g:1.9, carbs_g:20,  fat_g:0.1, fiber_g:1.8 },
  { id:'l9',  name:'Saumon cuit',             kcal:208, prot_g:20,  carbs_g:0,   fat_g:13,  fiber_g:0 },
  { id:'l10', name:'Thon en boîte (eau)',     kcal:116, prot_g:26,  carbs_g:0,   fat_g:0.8, fiber_g:0 },
  { id:'l11', name:'Steak haché 5%',          kcal:120, prot_g:21,  carbs_g:0,   fat_g:5,   fiber_g:0 },
  { id:'l12', name:'Fromage blanc 0%',        kcal:45,  prot_g:8,   carbs_g:4,   fat_g:0.2, fiber_g:0 },
  { id:'l13', name:'Yaourt nature',           kcal:61,  prot_g:3.5, carbs_g:4.7, fat_g:3.3, fiber_g:0 },
  { id:'l14', name:'Lait demi-écrémé',        kcal:46,  prot_g:3.2, carbs_g:4.8, fat_g:1.5, fiber_g:0 },
  { id:'l15', name:'Whey protéine (scoop)',   kcal:120, prot_g:24,  carbs_g:3,   fat_g:1.5, fiber_g:0 },
  { id:'l16', name:'Banane',                  kcal:89,  prot_g:1.1, carbs_g:23,  fat_g:0.3, fiber_g:2.6 },
  { id:'l17', name:'Pomme',                   kcal:52,  prot_g:0.3, carbs_g:14,  fat_g:0.2, fiber_g:2.4 },
  { id:'l18', name:'Avocat',                  kcal:160, prot_g:2,   carbs_g:9,   fat_g:15,  fiber_g:7 },
  { id:'l19', name:'Brocoli cuit',            kcal:35,  prot_g:2.4, carbs_g:7,   fat_g:0.4, fiber_g:2.6 },
  { id:'l20', name:'Épinards crus',           kcal:23,  prot_g:2.9, carbs_g:3.6, fat_g:0.4, fiber_g:2.2 },
  { id:'l21', name:'Pain complet',            kcal:247, prot_g:9,   carbs_g:41,  fat_g:4,   fiber_g:6 },
  { id:'l22', name:'Huile olive',             kcal:884, prot_g:0,   carbs_g:0,   fat_g:100, fiber_g:0 },
  { id:'l23', name:'Beurre de cacahuète',     kcal:588, prot_g:25,  carbs_g:20,  fat_g:50,  fiber_g:6 },
  { id:'l24', name:'Amandes',                 kcal:579, prot_g:21,  carbs_g:22,  fat_g:50,  fiber_g:12 },
  { id:'l25', name:'Lentilles cuites',        kcal:116, prot_g:9,   carbs_g:20,  fat_g:0.4, fiber_g:7.9 },
  { id:'l26', name:'Pois chiches cuits',      kcal:164, prot_g:8.9, carbs_g:27,  fat_g:2.6, fiber_g:7.6 },
  { id:'l27', name:'Quinoa cuit',             kcal:120, prot_g:4.4, carbs_g:22,  fat_g:1.9, fiber_g:2.8 },
  { id:'l28', name:'Mozzarella',              kcal:280, prot_g:28,  carbs_g:2.2, fat_g:17,  fiber_g:0 },
  { id:'l29', name:'Cottage cheese',          kcal:98,  prot_g:11,  carbs_g:3.4, fat_g:4.3, fiber_g:0 },
  { id:'l30', name:'Chocolat noir 85%',       kcal:598, prot_g:8.1, carbs_g:46,  fat_g:43,  fiber_g:11 },
]

function searchLocal(q) {
  const q2 = q.toLowerCase().trim()
  return LOCAL_FOODS.filter(f => f.name.toLowerCase().includes(q2)).slice(0, 6)
}

export default function AddFoodModal({ onClose, onAdded, defaultDate }) {
  const toast = useToast()
  const [meal, setMeal]         = useState('breakfast')
  const [date, setDate]         = useState(defaultDate || todayStr())
  const [query, setQuery]       = useState('')
  const [results, setResults]   = useState([])
  const [selected, setSelected] = useState(null)
  const [qty, setQty]           = useState(100)
  const [showManual, setManual] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [searching, setSearching] = useState(false)
  const [searchMode, setSearchMode] = useState('local') // 'local' | 'api'
  const [manual, setManualData] = useState({ name: '', qty: 100, kcal: 0, prot: 0, carbs: 0, fat: 0 })
  const debounceRef = useRef(null)

  const doSearch = useCallback(async (q) => {
    if (q.length < 2) { setResults([]); setSearching(false); return }

    // Recherche locale immédiate
    const localResults = searchLocal(q)
    setResults(localResults)
    setSearchMode('local')

    // Tentative API en arrière-plan
    setSearching(true)
    try {
      const data = await foodSearchAPI.search(q)
      if (data && data.length > 0) {
        setResults(data)
        setSearchMode('api')
      }
    } catch {
      // Silencieux — on garde les résultats locaux
    }
    setSearching(false)
  }, [])

  const handleQueryChange = (val) => {
    setQuery(val)
    setSelected(null)
    clearTimeout(debounceRef.current)
    if (val.length < 2) { setResults([]); return }
    // Résultats locaux immédiatement
    setResults(searchLocal(val))
    // API après 500ms
    debounceRef.current = setTimeout(() => doSearch(val), 500)
  }

  useEffect(() => () => clearTimeout(debounceRef.current), [])

  const selectFood = (food) => {
    setSelected(food)
    setResults([])
    setQuery(food.name)
  }

  const calcNutrients = (food, g) => {
    const m = g / 100
    return {
      kcal:    Math.round((food.kcal   || 0) * m),
      prot_g:  +((food.prot_g || 0) * m).toFixed(1),
      carbs_g: +((food.carbs_g|| 0) * m).toFixed(1),
      fat_g:   +((food.fat_g  || 0) * m).toFixed(1),
      fiber_g: +((food.fiber_g|| 0) * m).toFixed(1),
    }
  }

  const handleAdd = async () => {
    if (!selected) return toast('Sélectionnez un aliment', 'err')
    setLoading(true)
    try {
      const nutrients = calcNutrients(selected, qty)
      await foodLogAPI.add({
        date, meal,
        food_name: selected.name,
        food_id:   selected.id || null,
        qty_g:     qty,
        source:    selected.source || 'local',
        ...nutrients,
      })
      toast('Aliment ajouté ✓', 'ok')
      onAdded?.()
      onClose()
    } catch (e) { toast(e, 'err') }
    setLoading(false)
  }

  const handleAddManual = async () => {
    if (!manual.name || !manual.qty) return toast('Nom et quantité requis', 'err')
    const m = manual.qty / 100
    setLoading(true)
    try {
      await foodLogAPI.add({
        date, meal,
        food_name: manual.name,
        qty_g:     manual.qty,
        kcal:      Math.round(manual.kcal * m),
        prot_g:    +(manual.prot  * m).toFixed(1),
        carbs_g:   +(manual.carbs * m).toFixed(1),
        fat_g:     +(manual.fat   * m).toFixed(1),
        source:    'manual',
      })
      toast('Ajouté ✓', 'ok')
      onAdded?.()
      onClose()
    } catch (e) { toast(e, 'err') }
    setLoading(false)
  }

  const nutrients = selected ? calcNutrients(selected, qty) : null

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">➕ AJOUTER UN ALIMENT</div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Repas</label>
            <select className="form-input" value={meal} onChange={e => setMeal(e.target.value)}>
              {MEAL_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Date</label>
            <input className="form-input" type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
        </div>

        {/* Search */}
        <div className="form-group" style={{ position: 'relative' }}>
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Rechercher un aliment</span>
            <span style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 600 }}>
              {searching ? '🔄 OpenFoodFacts...' : searchMode === 'api' && results.length > 0 ? '🌍 OpenFoodFacts' : '📦 Base locale'}
            </span>
          </label>
          <input
            className="form-input"
            type="text"
            placeholder="Ex: poulet, riz, banane..."
            value={query}
            onChange={e => handleQueryChange(e.target.value)}
            autoFocus
          />

          {results.length > 0 && (
            <div className="search-results">
              {results.map((f, i) => (
                <div key={i} className="search-result" onClick={() => selectFood(f)}>
                  <div>
                    <div className="search-result-name">{f.name}</div>
                    <div className="search-result-sub">
                      {f.brand && `${f.brand} · `}
                      <span className="cyan-c">{f.prot_g}g P</span> ·{' '}
                      <span className="lime-c">{f.carbs_g}g G</span> ·{' '}
                      {f.fat_g}g L / 100g
                    </div>
                  </div>
                  <div className="search-result-kcal">{f.kcal}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected food */}
        {selected && (
          <>
            <div style={{ padding: '12px 14px', background: 'var(--blk4)', border: '1px solid var(--fire)', borderRadius: 'var(--radius-sm)', marginBottom: 14 }}>
              <div style={{ fontWeight: 700, color: 'var(--white)' }}>{selected.name}</div>
              {selected.brand && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{selected.brand}</div>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Quantité (g)</label>
                <input className="form-input" type="number" value={qty} min={1} onChange={e => setQty(+e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Calories</label>
                <div className="form-input" style={{ background: 'var(--blk3)', color: 'var(--fire)', fontFamily: "'Bebas Neue'", fontSize: 22 }}>
                  {nutrients?.kcal ?? '—'} kcal
                </div>
              </div>
            </div>

            <div className="form-row-3" style={{ marginBottom: 16 }}>
              {[
                { label: 'PROT.',  val: nutrients?.prot_g,  color: 'var(--cyan)' },
                { label: 'GLUC.',  val: nutrients?.carbs_g, color: 'var(--lime)' },
                { label: 'LIP.',   val: nutrients?.fat_g,   color: 'var(--fire)' },
              ].map(m => (
                <div key={m.label}>
                  <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: 1, marginBottom: 3 }}>{m.label}</div>
                  <div style={{ fontFamily: "'Bebas Neue'", fontSize: 20, color: m.color }}>{m.val}g</div>
                </div>
              ))}
            </div>

            <button className="btn btn-fire btn-full" onClick={handleAdd} disabled={loading}>
              {loading ? <span className="spinner" /> : 'AJOUTER AU JOURNAL ✓'}
            </button>
          </>
        )}

        <div className="divider" />

        {/* Manual */}
        <button className="btn btn-ghost btn-sm" onClick={() => setManual(!showManual)} style={{ marginBottom: 10 }}>
          📝 Saisie manuelle
        </button>

        {showManual && (
          <div>
            <div className="form-group">
              <label className="form-label">Nom</label>
              <input className="form-input" type="text" placeholder="Mon aliment" value={manual.name}
                onChange={e => setManualData({ ...manual, name: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Quantité (g)</label>
                <input className="form-input" type="number" value={manual.qty}
                  onChange={e => setManualData({ ...manual, qty: +e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">kcal / 100g</label>
                <input className="form-input" type="number" placeholder="0" value={manual.kcal}
                  onChange={e => setManualData({ ...manual, kcal: +e.target.value })} />
              </div>
            </div>
            <div className="form-row-3">
              {[['Prot (g)', 'prot'], ['Gluc (g)', 'carbs'], ['Lip (g)', 'fat']].map(([lbl, key]) => (
                <div className="form-group" key={key}>
                  <label className="form-label">{lbl}</label>
                  <input className="form-input" type="number" placeholder="0" value={manual[key]}
                    onChange={e => setManualData({ ...manual, [key]: +e.target.value })} />
                </div>
              ))}
            </div>
            <button className="btn btn-fire btn-full" onClick={handleAddManual} disabled={loading}>
              {loading ? <span className="spinner" /> : 'AJOUTER →'}
            </button>
          </div>
        )}

        <button className="btn btn-ghost btn-sm btn-full" style={{ marginTop: 10 }} onClick={onClose}>
          ANNULER
        </button>
      </div>
    </div>
  )
}
