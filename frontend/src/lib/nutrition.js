/**
 * Nutrition calculations — Mifflin-St Jeor formula
 */

export function calcBMR({ sex, weight_kg, height_cm, age }) {
  if (sex === 'male') return 10 * weight_kg + 6.25 * height_cm - 5 * age + 5
  return 10 * weight_kg + 6.25 * height_cm - 5 * age - 161
}

export function calcTDEE(profile) {
  return Math.round(calcBMR(profile) * parseFloat(profile.activity_factor))
}

export function calcTargetKcal(profile) {
  const tdee = calcTDEE(profile)
  switch (profile.goal) {
    case 'cutting':  return tdee - 500
    case 'bulking':  return tdee + 300
    case 'recomp':   return tdee - 200
    default:         return tdee
  }
}

export function calcMacros(profile) {
  const kcal = calcTargetKcal(profile)
  const w = parseFloat(profile.weight_kg)
  let prot, fat, carbs

  switch (profile.goal) {
    case 'cutting':
      prot = Math.round(w * 2.2); fat = Math.round(w * 0.9)
      carbs = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4))
      break
    case 'bulking':
      prot = Math.round(w * 1.8); fat = Math.round(w * 1.1)
      carbs = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4))
      break
    case 'recomp':
      prot = Math.round(w * 2.0); fat = Math.round(w * 1.0)
      carbs = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4))
      break
    default:
      prot = Math.round(w * 1.6); fat = Math.round(w * 1.0)
      carbs = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4))
  }

  return {
    kcal,
    prot:  Math.max(0, prot),
    fat:   Math.max(0, fat),
    carbs,
    bmr:   Math.round(calcBMR(profile)),
    tdee:  calcTDEE(profile),
  }
}

export function calcIMC(weight_kg, height_cm) {
  const imc = weight_kg / ((height_cm / 100) ** 2)
  let category = 'Maigreur'
  if (imc >= 30) category = 'Obésité'
  else if (imc >= 25) category = 'Surpoids'
  else if (imc >= 18.5) category = 'Normal ✅'
  return { imc: imc.toFixed(1), category }
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export function dateMinusDays(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}

export const GOAL_LABELS = {
  cutting:     '🔥 Sèche',
  bulking:     '💪 Prise de masse',
  maintenance: '⚖️ Maintien',
  recomp:      '🔄 Recomposition',
}

export const DIET_LABELS = {
  standard:      'Standard',
  vegetarian:    'Végétarien',
  vegan:         'Vegan',
  keto:          'Keto',
  paleo:         'Paléo',
  mediterranean: 'Méditerranéen',
  lowcarb:       'Low-Carb',
  highprotein:   'High Protein',
}

export const ALLERGENS = [
  { key: 'gluten',        label: 'Gluten' },
  { key: 'lactose',       label: 'Lactose' },
  { key: 'oeufs',         label: 'Œufs' },
  { key: 'arachides',     label: 'Arachides' },
  { key: 'fruits_a_coque',label: 'Fruits à coque' },
  { key: 'poisson',       label: 'Poisson' },
  { key: 'crustaces',     label: 'Crustacés' },
  { key: 'soja',          label: 'Soja' },
  { key: 'sesame',        label: 'Sésame' },
]

export const ACTIVITY_LEVELS = [
  { value: '1.2',   label: 'Sédentaire (bureau)' },
  { value: '1.375', label: 'Légèrement actif (1–3 séances/sem)' },
  { value: '1.55',  label: 'Modérément actif (3–5 séances/sem)' },
  { value: '1.725', label: 'Très actif (6–7 séances/sem)' },
  { value: '1.9',   label: 'Extrêmement actif (athlète)' },
]
