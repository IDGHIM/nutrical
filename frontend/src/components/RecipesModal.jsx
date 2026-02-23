import { useState, useEffect } from 'react'
import { recipesAPI, foodLogAPI, foodSearchAPI } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { todayStr } from '../lib/nutrition'
import '../styles/quicktools.css'

const MEALS = [
  { value: 'breakfast', label: '🌅 Petit-déjeuner' },
  { value: 'lunch',     label: '☀️ Déjeuner' },
  { value: 'dinner',    label: '🌙 Dîner' },
  { value: 'snack',     label: '🍎 Collation' },
]

const EMPTY_ING = { food_name: '', qty_g: 100, kcal: 0, prot_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 }

function CreateRecipeForm({ onCreated, onCancel }) {
  const toast = useToast()
  const [name, setName]         = useState('')
  const [servings, setServings] = useState(1)
  const [note, setNote]         = useState('')
  const [ingredients, setIngredients] = useState([{ ...EMPTY_ING }])
  const [saving, setSaving]     = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [activeIngIdx, setActiveIngIdx] = useState(null)

  const updateIng = (i, field, val) => {
    setIngredients(prev => prev.map((ing, idx) => idx === i ? { ...ing, [field]: val } : ing))
  }

  const searchFood = async (q, idx) => {
    setSearchQuery(q)
    setActiveIngIdx(idx)
    updateIng(idx, 'food_name', q)
    if (q.length < 2) { setSearchResults([]); return }
    try {
      const results = await foodSearchAPI.search(q)
      setSearchResults(results)
    } catch { setSearchResults([]) }
  }

  const selectFood = (food, idx) => {
    setIngredients(prev => prev.map((ing, i) => i === idx ? {
      food_name: food.name,
      qty_g:     100,
      kcal:      food.kcal,
      prot_g:    food.prot_g,
      carbs_g:   food.carbs_g,
      fat_g:     food.fat_g,
      fiber_g:   food.fiber_g || 0,
    } : ing))
    setSearchResults([])
    setSearchQuery('')
    setActiveIngIdx(null)
  }

  // Recalculate kcal per ingredient based on qty
  const calcIng = (ing) => {
    const ratio = parseFloat(ing.qty_g) / 100
    return {
      ...ing,
      kcal_display:   Math.round((ing.kcal   || 0) * ratio),
      prot_display:   Math.round((ing.prot_g || 0) * ratio * 10) / 10,
      carbs_display:  Math.round((ing.carbs_g|| 0) * ratio * 10) / 10,
      fat_display:    Math.round((ing.fat_g  || 0) * ratio * 10) / 10,
    }
  }

  const totalKcal = ingredients.reduce((s, ing) => s + Math.round((ing.kcal || 0) * (ing.qty_g / 100)), 0)
  const perServing = Math.round(totalKcal / (servings || 1))

  const save = async () => {
    if (!name.trim()) return toast('Donne un nom à la recette', 'err')
    if (ingredients.some(i => !i.food_name.trim())) return toast('Tous les ingrédients doivent avoir un nom', 'err')
    setSaving(true)
    try {
      // Convert ingredients to per-100g values for storage
      const items = ingredients.map(ing => ({
        food_name: ing.food_name,
        qty_g:     parseFloat(ing.qty_g),
        kcal:      Math.round((ing.kcal   || 0) * ing.qty_g / 100),
        prot_g:    Math.round((ing.prot_g || 0) * ing.qty_g / 100 * 10) / 10,
        carbs_g:   Math.round((ing.carbs_g|| 0) * ing.qty_g / 100 * 10) / 10,
        fat_g:     Math.round((ing.fat_g  || 0) * ing.qty_g / 100 * 10) / 10,
        fiber_g:   Math.round((ing.fiber_g|| 0) * ing.qty_g / 100 * 10) / 10,
      }))
      const recipe = await recipesAPI.create({ name, servings, ingredients: items, note })
      toast(`🍳 "${name}" créée !`, 'ok')
      onCreated(recipe)
    } catch (e) { toast(String(e), 'err') }
    setSaving(false)
  }

  return (
    <div className="recipe-form">
      <div className="form-group">
        <label className="form-label">Nom de la recette</label>
        <input className="form-input" value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Salade de poulet" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div className="form-group">
          <label className="form-label">Nombre de portions</label>
          <input className="form-input" type="number" min={1} value={servings} onChange={e => setServings(e.target.value)} />
        </div>
        <div style={{ background: 'var(--blk4)', borderRadius: 'var(--radius-sm)', padding: '12px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--muted)', letterSpacing: 1 }}>PAR PORTION</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--fire)', fontFamily: "'Bebas Neue'" }}>{perServing} kcal</div>
        </div>
      </div>

      {/* Ingrédients */}
      <div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 70px 60px 60px 60px 32px', gap: 6, marginBottom: 8 }}>
          {['ALIMENT', 'QUANTITÉ', 'KCAL', 'PROT', 'GLUC', ''].map((l, i) => (
            <div key={i} className="ingredient-row-label">{l}</div>
          ))}
        </div>

        {ingredients.map((ing, idx) => (
          <div key={idx} style={{ position: 'relative', marginBottom: 8 }}>
            <div className="ingredient-row">
              <div style={{ position: 'relative' }}>
                <input
                  className="form-input"
                  placeholder="Aliment..."
                  value={ing.food_name}
                  onChange={e => searchFood(e.target.value, idx)}
                  onFocus={() => setActiveIngIdx(idx)}
                />
                {/* Search dropdown */}
                {activeIngIdx === idx && searchResults.length > 0 && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--blk2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', zIndex: 50, maxHeight: 200, overflowY: 'auto' }}>
                    {searchResults.slice(0, 6).map((food, fi) => (
                      <div key={fi}
                        style={{ padding: '8px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: 'var(--white)', borderBottom: '1px solid var(--border)' }}
                        onMouseDown={() => selectFood(food, idx)}
                      >
                        {food.name}
                        <span style={{ color: 'var(--muted)', marginLeft: 8 }}>{food.kcal} kcal/100g</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <input className="form-input" type="number" value={ing.qty_g} min={1}
                onChange={e => updateIng(idx, 'qty_g', e.target.value)} placeholder="g" />
              <input className="form-input" type="number" value={Math.round((ing.kcal||0)*ing.qty_g/100)}
                readOnly style={{ color: 'var(--fire)', fontWeight: 800 }} />
              <input className="form-input" type="number" value={Math.round((ing.prot_g||0)*ing.qty_g/100*10)/10}
                readOnly style={{ color: 'var(--cyan)', fontWeight: 800 }} />
              <input className="form-input" type="number" value={Math.round((ing.carbs_g||0)*ing.qty_g/100*10)/10}
                readOnly style={{ color: 'var(--lime)', fontWeight: 800 }} />
              <button className="remove-ingredient-btn"
                onClick={() => setIngredients(prev => prev.filter((_, i) => i !== idx))}
                disabled={ingredients.length === 1}>×</button>
            </div>
          </div>
        ))}

        <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 4 }}
          onClick={() => setIngredients(prev => [...prev, { ...EMPTY_ING }])}>
          + Ajouter un ingrédient
        </button>
      </div>

      <div className="form-group">
        <label className="form-label">Note (optionnel)</label>
        <input className="form-input" value={note} onChange={e => setNote(e.target.value)} placeholder="Préparation, conseils..." />
      </div>

      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onCancel}>Annuler</button>
        <button className="btn btn-fire" style={{ flex: 1 }} onClick={save} disabled={saving}>
          {saving ? 'Sauvegarde...' : '🍳 CRÉER LA RECETTE'}
        </button>
      </div>
    </div>
  )
}

export default function RecipesModal({ onClose, onAdded, currentDate }) {
  const toast = useToast()
  const [recipes, setRecipes]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [tab, setTab]             = useState('list') // 'list' | 'create'
  const [targetMeal, setTargetMeal] = useState('lunch')
  const [applying, setApplying]   = useState(null)

  useEffect(() => {
    recipesAPI.getAll()
      .then(setRecipes)
      .catch(() => toast('Impossible de charger les recettes', 'err'))
      .finally(() => setLoading(false))
  }, [])

  const addRecipeToJournal = async (recipe) => {
    setApplying(recipe.id)
    try {
      await foodLogAPI.add({
        date:     currentDate || todayStr(),
        meal:     targetMeal,
        food_name: recipe.name,
        qty_g:    100,
        kcal:     recipe.kcal_per_serving,
        prot_g:   recipe.prot_per_serving,
        carbs_g:  recipe.carbs_per_serving,
        fat_g:    recipe.fat_per_serving,
        fiber_g:  recipe.fiber_per_serving,
        source:   'recipe',
      })
      toast(`✅ "${recipe.name}" ajoutée au journal !`, 'ok')
      onAdded && onAdded()
      onClose()
    } catch (e) { toast(String(e), 'err') }
    setApplying(null)
  }

  const deleteRecipe = async (id) => {
    if (!confirm('Supprimer cette recette ?')) return
    try {
      await recipesAPI.delete(id)
      setRecipes(r => r.filter(x => x.id !== id))
      toast('Recette supprimée', 'ok')
    } catch (e) { toast(String(e), 'err') }
  }

  return (
    <div className="qt-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="qt-modal qt-modal-wide">
        <div className="qt-modal-header">
          <div className="qt-modal-title">🍳 MES RECETTES</div>
          <button className="qt-modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="qt-modal-body">
          <div className="qt-tabs">
            <button className={`qt-tab ${tab === 'list' ? 'active' : ''}`} onClick={() => setTab('list')}>MES RECETTES ({recipes.length})</button>
            <button className={`qt-tab ${tab === 'create' ? 'active' : ''}`} onClick={() => setTab('create')}>+ CRÉER UNE RECETTE</button>
          </div>

          {tab === 'list' ? (
            <>
              {/* Repas cible */}
              <div style={{ marginBottom: 16 }}>
                <label className="form-label">Ajouter dans quel repas ?</label>
                <select className="form-select" value={targetMeal} onChange={e => setTargetMeal(e.target.value)}>
                  {MEALS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>

              {loading ? (
                <div style={{ textAlign: 'center', padding: 30 }}>
                  <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
                </div>
              ) : recipes.length === 0 ? (
                <div className="qt-empty">
                  <div className="qt-empty-icon">🍳</div>
                  <div>Aucune recette créée</div>
                  <div style={{ fontSize: 12, marginTop: 6, color: 'var(--muted2)' }}>
                    Crée ta première recette dans l'onglet ci-dessus
                  </div>
                  <button className="btn btn-fire btn-sm" style={{ marginTop: 14 }} onClick={() => setTab('create')}>
                    + Créer une recette
                  </button>
                </div>
              ) : (
                <div>
                  {recipes.map(recipe => (
                    <div key={recipe.id} className="recipe-card">
                      <div className="recipe-card-header">
                        <div className="recipe-card-icon">🍳</div>
                        <div className="recipe-card-info">
                          <div className="recipe-card-name">{recipe.name}</div>
                          <div className="recipe-card-servings">{recipe.servings} portion{recipe.servings > 1 ? 's' : ''} · {(recipe.ingredients || []).length} ingrédients</div>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="fav-use-btn" onClick={() => addRecipeToJournal(recipe)} disabled={applying === recipe.id}>
                            {applying === recipe.id ? '...' : '+ AJOUTER'}
                          </button>
                          <button className="fav-del-btn" onClick={() => deleteRecipe(recipe.id)}>×</button>
                        </div>
                      </div>

                      <div className="recipe-macros-row">
                        <div className="recipe-macro-pill fire-c">🔥 {recipe.kcal_per_serving} kcal/portion</div>
                        <div className="recipe-macro-pill cyan-c">💪 {recipe.prot_per_serving}g prot</div>
                        <div className="recipe-macro-pill lime-c">🌾 {recipe.carbs_per_serving}g gluc</div>
                        <div className="recipe-macro-pill">🥑 {recipe.fat_per_serving}g lip</div>
                      </div>

                      {recipe.note && (
                        <div style={{ padding: '0 16px 12px', fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
                          📝 {recipe.note}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <CreateRecipeForm
              onCreated={(recipe) => { setRecipes(r => [recipe, ...r]); setTab('list') }}
              onCancel={() => setTab('list')}
            />
          )}
        </div>
      </div>
    </div>
  )
}
