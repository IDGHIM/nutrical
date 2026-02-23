/**
 * NutriCalc — Backend Node.js + Express + PostgreSQL
 * ===================================================
 * API REST complète pour le suivi nutritionnel
 */

const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'nutrical_secret_change_me_in_production';

// ─── MIDDLEWARES ────────────────────────────────────────────────
app.use(cors({ origin: process.env.FRONTEND_URL || '*', credentials: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend/public')));

// ─── GROQ AI HELPER ──────────────────────────────────────────────
async function callAI(messages, system, maxTokens = 800) {
  if (!process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY manquante dans .env');
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      max_tokens: maxTokens,
      temperature: 0.9,
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        ...messages
      ]
    })
  });
  const data = await response.json();
  console.log('🤖 Groq réponse:', JSON.stringify(data).slice(0, 300));
  if (data.error) throw new Error(data.error.message);
  return data.choices[0].message.content;
}

// ─── POSTGRES CONNECTION ─────────────────────────────────────────
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'nutrical',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

pool.connect()
  .then(() => console.log('✅ PostgreSQL connecté'))
  .catch(err => console.error('❌ Erreur PostgreSQL:', err.message));

// ─── DATABASE INIT ───────────────────────────────────────────────
async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id           SERIAL PRIMARY KEY,
      email        VARCHAR(255) UNIQUE NOT NULL,
      password     VARCHAR(255) NOT NULL,
      first_name   VARCHAR(100) NOT NULL,
      last_name    VARCHAR(100) NOT NULL,
      created_at   TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS profiles (
      id            SERIAL PRIMARY KEY,
      user_id       INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      age           INTEGER,
      sex           VARCHAR(10),
      height_cm     NUMERIC(5,1),
      weight_kg     NUMERIC(5,1),
      target_weight NUMERIC(5,1),
      activity_factor NUMERIC(4,3) DEFAULT 1.55,
      goal          VARCHAR(20) DEFAULT 'maintenance',
      diet          VARCHAR(30) DEFAULT 'standard',
      allergies     TEXT[] DEFAULT '{}',
      excluded_foods TEXT[] DEFAULT '{}',
      updated_at    TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS weight_logs (
      id         SERIAL PRIMARY KEY,
      user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
      date       DATE NOT NULL,
      weight_kg  NUMERIC(5,1) NOT NULL,
      note       TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(user_id, date)
    );

    CREATE TABLE IF NOT EXISTS food_logs (
      id         SERIAL PRIMARY KEY,
      user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
      date       DATE NOT NULL,
      meal       VARCHAR(20) NOT NULL,
      food_name  VARCHAR(255) NOT NULL,
      food_id    VARCHAR(100),
      qty_g      NUMERIC(7,1) NOT NULL,
      kcal       NUMERIC(7,1),
      prot_g     NUMERIC(6,1),
      carbs_g    NUMERIC(6,1),
      fat_g      NUMERIC(6,1),
      fiber_g    NUMERIC(6,1),
      source     VARCHAR(20) DEFAULT 'manual',
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS meal_plans (
      id         SERIAL PRIMARY KEY,
      user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
      date       DATE NOT NULL,
      name       VARCHAR(100) DEFAULT '',
      plan_data  JSONB NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
    -- Ajout colonne name si upgrade depuis ancienne version
    ALTER TABLE meal_plans ADD COLUMN IF NOT EXISTS name VARCHAR(100) DEFAULT '';

    CREATE INDEX IF NOT EXISTS idx_food_logs_user_date  ON food_logs(user_id, date);
    CREATE INDEX IF NOT EXISTS idx_weight_logs_user     ON weight_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_food_logs_date       ON food_logs(date);
  `);

  // Seed demo user
  const exists = await pool.query("SELECT id FROM users WHERE email = 'demo@nutrical.app'");
  if (exists.rows.length === 0) {
    const hash = await bcrypt.hash('demo1234', 10);
    const user = await pool.query(
      "INSERT INTO users(email,password,first_name,last_name) VALUES($1,$2,$3,$4) RETURNING id",
      ['demo@nutrical.app', hash, 'Alex', 'Demo']
    );
    const uid = user.rows[0].id;
    await pool.query(
      `INSERT INTO profiles(user_id,age,sex,height_cm,weight_kg,target_weight,activity_factor,goal,diet)
       VALUES($1,28,'male',178,82,75,1.55,'cutting','standard')`,
      [uid]
    );
    // Seed weight logs
    const today = new Date();
    const weights = [82,81.5,81.8,81.2,80.9,80.5,80.2];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      await pool.query(
        "INSERT INTO weight_logs(user_id,date,weight_kg,note) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
        [uid, d.toISOString().slice(0,10), weights[6-i], i === 0 ? 'Matin à jeun' : '']
      );
    }
    // Seed today food logs
    const todayStr = today.toISOString().slice(0,10);
    const demoFoods = [
      { meal:'breakfast', food_name:'Flocons d\'avoine', qty_g:80, kcal:303, prot_g:10.4, carbs_g:53.6, fat_g:5.6, fiber_g:8 },
      { meal:'breakfast', food_name:'Lait demi-écrémé', qty_g:200, kcal:92,  prot_g:6.4,  carbs_g:9.6,  fat_g:3,   fiber_g:0 },
      { meal:'breakfast', food_name:'Banane',           qty_g:120, kcal:107, prot_g:1.3,  carbs_g:27.6, fat_g:0.4, fiber_g:3.1 },
      { meal:'lunch',     food_name:'Poulet blanc cuit',qty_g:150, kcal:248, prot_g:46.5, carbs_g:0,    fat_g:5.4, fiber_g:0 },
      { meal:'lunch',     food_name:'Riz complet cuit', qty_g:200, kcal:246, prot_g:5.4,  carbs_g:52,   fat_g:1.8, fiber_g:3.2 },
    ];
    for (const f of demoFoods) {
      await pool.query(
        `INSERT INTO food_logs(user_id,date,meal,food_name,qty_g,kcal,prot_g,carbs_g,fat_g,fiber_g,source)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'demo')`,
        [uid, todayStr, f.meal, f.food_name, f.qty_g, f.kcal, f.prot_g, f.carbs_g, f.fat_g, f.fiber_g]
      );
    }
    console.log('🌱 Utilisateur demo créé : demo@nutrical.app / demo1234');
  }

  console.log('✅ Base de données initialisée');
}

// ─── AUTH MIDDLEWARE ─────────────────────────────────────────────
function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return res.status(401).json({ error: 'Non authentifié' });
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token invalide' });
  }
}

// ─── NUTRITION CALCULATIONS ──────────────────────────────────────
function calcBMR(profile) {
  const { age, sex, height_cm, weight_kg } = profile;
  if (sex === 'male') return 10 * weight_kg + 6.25 * height_cm - 5 * age + 5;
  return 10 * weight_kg + 6.25 * height_cm - 5 * age - 161;
}

function calcTDEE(profile) {
  return Math.round(calcBMR(profile) * parseFloat(profile.activity_factor));
}

function calcTargetKcal(profile) {
  const tdee = calcTDEE(profile);
  switch (profile.goal) {
    case 'cutting':  return tdee - 500;
    case 'bulking':  return tdee + 300;
    case 'recomp':   return tdee - 200;
    default:         return tdee;
  }
}

function calcMacros(profile) {
  const kcal = calcTargetKcal(profile);
  const w = parseFloat(profile.weight_kg);
  let prot, fat, carbs;
  switch (profile.goal) {
    case 'cutting':
      prot = Math.round(w * 2.2); fat = Math.round(w * 0.9);
      carbs = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
      break;
    case 'bulking':
      prot = Math.round(w * 1.8); fat = Math.round(w * 1.1);
      carbs = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
      break;
    case 'recomp':
      prot = Math.round(w * 2.0); fat = Math.round(w * 1.0);
      carbs = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
      break;
    default:
      prot = Math.round(w * 1.6); fat = Math.round(w * 1.0);
      carbs = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
  }
  return { kcal, prot: Math.max(0, prot), fat: Math.max(0, fat), carbs, bmr: Math.round(calcBMR(profile)), tdee: calcTDEE(profile) };
}

// ────────────────────────────────────────────────────────────────
//  ROUTES AUTH
// ────────────────────────────────────────────────────────────────
app.post('/api/auth/register', async (req, res) => {
  const { email, password, firstName, lastName } = req.body;
  if (!email || !password || !firstName) return res.status(400).json({ error: 'Champs manquants' });
  if (password.length < 6) return res.status(400).json({ error: 'Mot de passe trop court (min 6)' });
  try {
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      "INSERT INTO users(email,password,first_name,last_name) VALUES($1,$2,$3,$4) RETURNING id,email,first_name,last_name",
      [email.toLowerCase(), hash, firstName, lastName || '']
    );
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, hasProfile: false } });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Cet email est déjà utilisé' });
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await pool.query("SELECT * FROM users WHERE email=$1", [email.toLowerCase()]);
    if (!result.rows.length) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    const user = result.rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    const profile = await pool.query("SELECT * FROM profiles WHERE user_id=$1", [user.id]);
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
    res.json({
      token,
      user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name },
      hasProfile: !!profile.rows.length
    });
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.get('/api/auth/me', auth, async (req, res) => {
  const u = await pool.query("SELECT id,email,first_name,last_name FROM users WHERE id=$1", [req.user.id]);
  const p = await pool.query("SELECT * FROM profiles WHERE user_id=$1", [req.user.id]);
  if (!u.rows.length) return res.status(404).json({ error: 'Utilisateur introuvable' });
  res.json({ user: u.rows[0], profile: p.rows[0] || null });
});

// ────────────────────────────────────────────────────────────────
//  ROUTES PROFILE
// ────────────────────────────────────────────────────────────────
app.get('/api/profile', auth, async (req, res) => {
  const result = await pool.query("SELECT * FROM profiles WHERE user_id=$1", [req.user.id]);
  if (!result.rows.length) return res.status(404).json({ error: 'Profil non trouvé' });
  const profile = result.rows[0];
  const macros = calcMacros(profile);
  res.json({ profile, macros });
});

app.put('/api/profile', auth, async (req, res) => {
  const { age, sex, height_cm, weight_kg, target_weight, activity_factor, goal, diet, allergies, excluded_foods } = req.body;
  try {
    const result = await pool.query(`
      INSERT INTO profiles(user_id,age,sex,height_cm,weight_kg,target_weight,activity_factor,goal,diet,allergies,excluded_foods)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      ON CONFLICT(user_id) DO UPDATE SET
        age=$2,sex=$3,height_cm=$4,weight_kg=$5,target_weight=$6,
        activity_factor=$7,goal=$8,diet=$9,allergies=$10,excluded_foods=$11,updated_at=NOW()
      RETURNING *`,
      [req.user.id, age, sex, height_cm, weight_kg, target_weight, activity_factor, goal, diet,
       allergies || [], excluded_foods || []]
    );
    const profile = result.rows[0];
    const macros = calcMacros(profile);
    res.json({ profile, macros });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/profile/macros', auth, async (req, res) => {
  const p = await pool.query("SELECT * FROM profiles WHERE user_id=$1", [req.user.id]);
  if (!p.rows.length) return res.status(404).json({ error: 'Profil requis' });
  res.json(calcMacros(p.rows[0]));
});

// ────────────────────────────────────────────────────────────────
//  ROUTES POIDS
// ────────────────────────────────────────────────────────────────
app.get('/api/weight', auth, async (req, res) => {
  const { from, to } = req.query;
  let q = "SELECT * FROM weight_logs WHERE user_id=$1";
  const params = [req.user.id];
  if (from) { params.push(from); q += ` AND date >= $${params.length}`; }
  if (to)   { params.push(to);   q += ` AND date <= $${params.length}`; }
  q += ' ORDER BY date ASC';
  const result = await pool.query(q, params);
  res.json(result.rows);
});

app.post('/api/weight', auth, async (req, res) => {
  const { date, weight_kg, note } = req.body;
  if (!date || !weight_kg) return res.status(400).json({ error: 'date et weight_kg requis' });
  try {
    const result = await pool.query(`
      INSERT INTO weight_logs(user_id,date,weight_kg,note)
      VALUES($1,$2,$3,$4)
      ON CONFLICT(user_id,date) DO UPDATE SET weight_kg=$3,note=$4
      RETURNING *`,
      [req.user.id, date, weight_kg, note || '']
    );
    // Sync profile weight
    await pool.query("UPDATE profiles SET weight_kg=$1,updated_at=NOW() WHERE user_id=$2", [weight_kg, req.user.id]);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/weight/:date', auth, async (req, res) => {
  await pool.query("DELETE FROM weight_logs WHERE user_id=$1 AND date=$2", [req.user.id, req.params.date]);
  res.json({ ok: true });
});

app.get('/api/weight/stats', auth, async (req, res) => {
  const p = await pool.query("SELECT target_weight FROM profiles WHERE user_id=$1", [req.user.id]);
  const w = await pool.query("SELECT * FROM weight_logs WHERE user_id=$1 ORDER BY date DESC LIMIT 30", [req.user.id]);
  const logs = w.rows;
  const latest = logs[0]?.weight_kg || null;
  const oldest = logs[logs.length - 1]?.weight_kg || null;
  const target = p.rows[0]?.target_weight || null;
  const totalLost = oldest && latest ? parseFloat((oldest - latest).toFixed(1)) : 0;
  const remaining = target && latest ? parseFloat(Math.abs(latest - target).toFixed(1)) : null;
  const avgWeekly = logs.length >= 2
    ? parseFloat(((oldest - latest) / (logs.length / 7)).toFixed(2))
    : 0;
  const imc = logs.length
    ? null // Will be computed with height from profile
    : null;
  res.json({ latest, oldest, target, totalLost, remaining, avgWeekly, count: logs.length });
});

// ────────────────────────────────────────────────────────────────
//  ROUTES FOOD LOG
// ────────────────────────────────────────────────────────────────
app.get('/api/foodlog/:date', auth, async (req, res) => {
  const result = await pool.query(
    "SELECT * FROM food_logs WHERE user_id=$1 AND date=$2 ORDER BY created_at ASC",
    [req.user.id, req.params.date]
  );
  res.json(result.rows);
});

app.post('/api/foodlog', auth, async (req, res) => {
  const { date, meal, food_name, food_id, qty_g, kcal, prot_g, carbs_g, fat_g, fiber_g, source } = req.body;
  if (!date || !meal || !food_name || !qty_g) return res.status(400).json({ error: 'Champs manquants' });
  try {
    const result = await pool.query(`
      INSERT INTO food_logs(user_id,date,meal,food_name,food_id,qty_g,kcal,prot_g,carbs_g,fat_g,fiber_g,source)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      RETURNING *`,
      [req.user.id, date, meal, food_name, food_id || null, qty_g,
       kcal || 0, prot_g || 0, carbs_g || 0, fat_g || 0, fiber_g || 0, source || 'manual']
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/foodlog/:id', auth, async (req, res) => {
  await pool.query("DELETE FROM food_logs WHERE id=$1 AND user_id=$2", [req.params.id, req.user.id]);
  res.json({ ok: true });
});

app.get('/api/foodlog/summary/:date', auth, async (req, res) => {
  const result = await pool.query(`
    SELECT
      meal,
      COUNT(*) as items,
      ROUND(SUM(kcal)::numeric,1)   as kcal,
      ROUND(SUM(prot_g)::numeric,1) as prot_g,
      ROUND(SUM(carbs_g)::numeric,1)as carbs_g,
      ROUND(SUM(fat_g)::numeric,1)  as fat_g,
      ROUND(SUM(fiber_g)::numeric,1)as fiber_g
    FROM food_logs WHERE user_id=$1 AND date=$2
    GROUP BY meal ORDER BY meal`,
    [req.user.id, req.params.date]
  );
  const totals = await pool.query(`
    SELECT
      ROUND(SUM(kcal)::numeric,1)   as kcal,
      ROUND(SUM(prot_g)::numeric,1) as prot_g,
      ROUND(SUM(carbs_g)::numeric,1)as carbs_g,
      ROUND(SUM(fat_g)::numeric,1)  as fat_g,
      ROUND(SUM(fiber_g)::numeric,1)as fiber_g
    FROM food_logs WHERE user_id=$1 AND date=$2`,
    [req.user.id, req.params.date]
  );
  res.json({ byMeal: result.rows, totals: totals.rows[0] });
});

// Weekly summary for chart
app.get('/api/foodlog/weekly/:startDate', auth, async (req, res) => {
  const result = await pool.query(`
    SELECT date,
      ROUND(SUM(kcal)::numeric,0)   as kcal,
      ROUND(SUM(prot_g)::numeric,1) as prot_g,
      ROUND(SUM(carbs_g)::numeric,1)as carbs_g,
      ROUND(SUM(fat_g)::numeric,1)  as fat_g
    FROM food_logs
    WHERE user_id=$1 AND date >= $2 AND date <= $2::date + INTERVAL '6 days'
    GROUP BY date ORDER BY date ASC`,
    [req.user.id, req.params.startDate]
  );
  res.json(result.rows);
});

// ────────────────────────────────────────────────────────────────
//  ROUTES FOOD SEARCH — OpenFoodFacts API
// ────────────────────────────────────────────────────────────────
app.get('/api/food/search', auth, async (req, res) => {
  const { q, lang } = req.query;
  if (!q || q.length < 2) return res.json([]);
  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=12&lc=${lang || 'fr'}`;
    const response = await fetch(url, { headers: { 'User-Agent': 'NutriCalc/1.0 (contact@nutrical.app)' }, signal: AbortSignal.timeout(5000) });
    const data = await response.json();
    const results = (data.products || [])
      .filter(p => p.nutriments && p.product_name)
      .map(p => ({
        id:       p.id || p._id,
        name:     p.product_name_fr || p.product_name,
        brand:    p.brands || '',
        kcal:     Math.round(p.nutriments['energy-kcal_100g'] || p.nutriments['energy-kcal'] || 0),
        prot_g:   Math.round((p.nutriments['proteins_100g'] || 0) * 10) / 10,
        carbs_g:  Math.round((p.nutriments['carbohydrates_100g'] || 0) * 10) / 10,
        fat_g:    Math.round((p.nutriments['fat_100g'] || 0) * 10) / 10,
        fiber_g:  Math.round((p.nutriments['fiber_100g'] || 0) * 10) / 10,
        image:    p.image_small_url || null,
        source:   'openfoodfacts'
      }))
      .filter(p => p.kcal > 0)
      .slice(0, 10);
    res.json(results);
  } catch (err) {
    // Fallback to local DB
    res.json([]);
  }
});

app.get('/api/food/barcode/:barcode', auth, async (req, res) => {
  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${req.params.barcode}.json`;
    const response = await fetch(url, { headers: { 'User-Agent': 'NutriCalc/1.0' }, signal: AbortSignal.timeout(5000) });
    const data = await response.json();
    if (data.status !== 1) return res.status(404).json({ error: 'Produit non trouvé' });
    const p = data.product;
    res.json({
      id:     p.id || p._id,
      name:   p.product_name_fr || p.product_name,
      brand:  p.brands || '',
      kcal:   Math.round(p.nutriments?.['energy-kcal_100g'] || 0),
      prot_g: Math.round((p.nutriments?.['proteins_100g'] || 0) * 10) / 10,
      carbs_g:Math.round((p.nutriments?.['carbohydrates_100g'] || 0) * 10) / 10,
      fat_g:  Math.round((p.nutriments?.['fat_100g'] || 0) * 10) / 10,
      fiber_g:Math.round((p.nutriments?.['fiber_100g'] || 0) * 10) / 10,
      image:  p.image_small_url || null,
    });
  } catch {
    res.status(503).json({ error: 'Service indisponible' });
  }
});

// ────────────────────────────────────────────────────────────────
//  ROUTES MEAL PLAN (Claude AI)
// ────────────────────────────────────────────────────────────────
app.post('/api/mealplan/generate', auth, async (req, res) => {
  const p = await pool.query("SELECT * FROM profiles WHERE user_id=$1", [req.user.id]);
  if (!p.rows.length) return res.status(400).json({ error: 'Profil requis' });
  const profile = p.rows[0];
  const macros = calcMacros(profile);

  const goalLabels = { cutting: 'sèche (perte de graisse)', bulking: 'prise de masse musculaire', maintenance: 'maintien du poids', recomp: 'recomposition corporelle' };
  const dietLabels = { standard: 'standard', vegetarian: 'végétarien', vegan: 'vegan', keto: 'keto', paleo: 'paléo', mediterranean: 'méditerranéen', lowcarb: 'low-carb', highprotein: 'high protein' };

  const mealCount = Math.min(Math.max(parseInt(req.body?.mealCount) || 4, 2), 6);

  // Variantes pour éviter le cache Groq et forcer un plan différent
  const cuisines = ['méditerranéenne', 'asiatique', 'française', 'mexicaine', 'italienne', 'nordique']
  const focuses  = ['riche en légumes', 'centré sur les protéines animales', 'à base de légumineuses', 'varié et coloré', 'rapide à préparer', 'orienté meal prep']
  const randomCuisine = cuisines[Math.floor(Math.random() * cuisines.length)]
  const randomFocus   = focuses[Math.floor(Math.random() * focuses.length)]
  const seed = Math.floor(Math.random() * 9999)

  const prompt = `Tu es un diététicien expert. Génère un plan repas UNIQUE pour UNE journée complète. (seed:${seed})

PROFIL : ${profile.sex === 'male' ? 'Homme' : 'Femme'}, ${profile.age} ans, ${profile.height_cm}cm, ${profile.weight_kg}kg
OBJECTIF : ${goalLabels[profile.goal] || profile.goal}
CALORIES CIBLES : ${macros.kcal} kcal/jour
MACROS : ${macros.prot}g protéines · ${macros.carbs}g glucides · ${macros.fat}g lipides
RÉGIME : ${dietLabels[profile.diet] || profile.diet}
ALLERGÈNES À ÉVITER : ${profile.allergies?.length ? profile.allergies.join(', ') : 'aucun'}
ALIMENTS EXCLUS : ${profile.excluded_foods?.length ? profile.excluded_foods.join(', ') : 'aucun'}
INSPIRATION : cuisine ${randomCuisine}, ${randomFocus}

NOMBRE DE REPAS : ${mealCount} repas exactement (pas plus, pas moins)
${mealCount === 2 ? 'STYLE : Jeûne intermittent — 2 gros repas denses et rassasiants' : ''}
${mealCount === 3 ? 'STYLE : 3 repas classiques équilibrés, sans collation' : ''}
${mealCount === 5 ? 'STYLE : 5 repas, inclure 2 collations riches en protéines' : ''}
${mealCount === 6 ? 'STYLE : 6 repas fréquents, portions plus petites et régulières' : ''}

IMPORTANT : Génère EXACTEMENT ${mealCount} repas. Propose des aliments DIFFÉRENTS à chaque génération.

Réponds UNIQUEMENT en JSON valide, sans texte avant ou après :
{
  "totalKcal": 2100,
  "totalProt": 180,
  "totalCarbs": 200,
  "totalFat": 65,
  "meals": [
    {
      "name": "Petit-déjeuner",
      "emoji": "🌅",
      "time": "07h30",
      "kcal": 450,
      "items": [
        { "food": "Flocons d'avoine", "qty": "80g", "kcal": 303, "prot": 10, "carbs": 54, "fat": 6 }
      ]
    }
  ],
  "tip": "Conseil nutritionnel personnalisé"
}
Inclure exactement ${mealCount} repas. Sois précis et réaliste.`;

  try {
    console.log('🔑 GROQ KEY présente:', !!process.env.GROQ_API_KEY);
    const text = await callAI([{ role: 'user', content: prompt }], null, 4000);
    console.log('📝 Texte reçu:', text.slice(0, 300));

    // Nettoyage robuste du JSON
    let clean = text.trim().replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
    const jsonMatch = clean.match(/\{[\s\S]*/);
    if (!jsonMatch) throw new Error('Pas de JSON valide dans la réponse');
    let jsonStr = jsonMatch[0];

    // Réparer le JSON tronqué si nécessaire
    let plan;
    try {
      plan = JSON.parse(jsonStr);
    } catch {
      // Tentative de réparation : fermer les structures ouvertes
      const openBraces   = (jsonStr.match(/\{/g) || []).length;
      const closeBraces  = (jsonStr.match(/\}/g) || []).length;
      const openBrackets = (jsonStr.match(/\[/g) || []).length;
      const closeBrackets= (jsonStr.match(/\]/g) || []).length;
      // Supprimer la dernière ligne incomplète
      jsonStr = jsonStr.replace(/,?\s*\{[^}]*$/, '');
      jsonStr = jsonStr.replace(/,\s*$/, '');
      // Fermer les tableaux et objets manquants
      for (let i = 0; i < openBrackets - closeBrackets; i++) jsonStr += ']';
      for (let i = 0; i < openBraces - closeBraces; i++) jsonStr += '}';
      try {
        plan = JSON.parse(jsonStr);
      } catch (e2) {
        console.error('JSON irrécupérable:', jsonStr.slice(-200));
        throw new Error('JSON invalide même après réparation : ' + e2.message);
      }
    }

    // S'assurer que le plan a la structure minimale
    if (!plan.meals || !Array.isArray(plan.meals)) throw new Error('Structure du plan invalide');
    plan.totalKcal  = plan.totalKcal  || plan.meals.reduce((s, m) => s + (m.kcal || 0), 0);
    plan.totalProt  = plan.totalProt  || 0;
    plan.totalCarbs = plan.totalCarbs || 0;
    plan.totalFat   = plan.totalFat   || 0;
    plan.tip        = plan.tip        || 'Pense à bien t\'hydrater tout au long de la journée !';

    await pool.query(
      "INSERT INTO meal_plans(user_id,date,plan_data) VALUES($1,NOW()::date,$2)",
      [req.user.id, JSON.stringify(plan)]
    );
    res.json(plan);
  } catch (err) {
    console.error('❌ Erreur meal plan:', err.message);
    res.status(500).json({ error: 'Erreur génération plan', detail: err.message });
  }
});

app.get('/api/mealplan/latest', auth, async (req, res) => {
  const result = await pool.query(
    "SELECT * FROM meal_plans WHERE user_id=$1 ORDER BY created_at DESC LIMIT 1",
    [req.user.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Aucun plan' });
  res.json(result.rows[0].plan_data);
});

// Supprimer un plan
app.delete('/api/mealplan/:id', auth, async (req, res) => {
  await pool.query("DELETE FROM meal_plans WHERE id=$1 AND user_id=$2", [req.params.id, req.user.id]);
  res.json({ ok: true });
});

// Renommer un plan
app.patch('/api/mealplan/:id/name', auth, async (req, res) => {
  const { name } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Nom requis' });
  const result = await pool.query(
    "UPDATE meal_plans SET name=$1 WHERE id=$2 AND user_id=$3 RETURNING *",
    [name.trim(), req.params.id, req.user.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Plan introuvable' });
  res.json(result.rows[0]);
});

// Historique complet des plans par utilisateur
app.get('/api/mealplan/history', auth, async (req, res) => {
  const result = await pool.query(
    "SELECT id, date, name, plan_data, created_at FROM meal_plans WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20",
    [req.user.id]
  );
  res.json(result.rows);
});

// ────────────────────────────────────────────────────────────────
//  ROUTES COACH IA
// ────────────────────────────────────────────────────────────────
app.post('/api/coach/chat', auth, async (req, res) => {
  const { messages } = req.body;
  const p = await pool.query("SELECT * FROM profiles WHERE user_id=$1", [req.user.id]);
  const u = await pool.query("SELECT first_name FROM users WHERE id=$1", [req.user.id]);
  const profile = p.rows[0];
  const macros = profile ? calcMacros(profile) : {};

  // Get today's log for context
  const today = new Date().toISOString().slice(0, 10);
  const todayLog = await pool.query("SELECT SUM(kcal) as kcal, SUM(prot_g) as prot FROM food_logs WHERE user_id=$1 AND date=$2", [req.user.id, today]);
  const weights = await pool.query("SELECT weight_kg FROM weight_logs WHERE user_id=$1 ORDER BY date DESC LIMIT 5", [req.user.id]);

  const goalLabels = { cutting: 'sèche', bulking: 'prise de masse', maintenance: 'maintien', recomp: 'recomposition' };
  const system = `Tu es un coach nutritionnel expert, bienveillant et motivant pour ${u.rows[0]?.first_name || 'l\'utilisateur'}.
Profil : ${profile?.sex === 'male' ? 'Homme' : 'Femme'}, ${profile?.age} ans, ${profile?.height_cm}cm, ${profile?.weight_kg}kg
Objectif : ${goalLabels[profile?.goal] || 'non défini'} | Régime : ${profile?.diet || 'standard'}
Calories cibles : ${macros.kcal || '—'} kcal (${macros.prot || '—'}g prot / ${macros.carbs || '—'}g gluc / ${macros.fat || '—'}g lip)
Calories consommées aujourd'hui : ${Math.round(todayLog.rows[0]?.kcal || 0)} kcal | Protéines : ${Math.round(todayLog.rows[0]?.prot || 0)}g
Poids récents (du plus récent) : ${weights.rows.map(w => w.weight_kg + 'kg').join(', ') || 'aucun'}
Allergènes : ${profile?.allergies?.join(', ') || 'aucun'}
Réponds en français, de façon concise, personnalisée et motivante. Utilise des emojis pertinents.`;

  try {
    const reply = await callAI((messages || []).slice(-10), system, 600);
    res.json({ reply });
  } catch (err) {
    console.error('❌ Erreur coach IA:', err.message);
    res.status(500).json({ error: 'Erreur coach IA', detail: err.message });
  }
});

// ────────────────────────────────────────────────────────────────
//  STATS & ANALYTICS
// ────────────────────────────────────────────────────────────────
app.get('/api/stats/overview', auth, async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const [profile, todayFood, weights, streak] = await Promise.all([
    pool.query("SELECT * FROM profiles WHERE user_id=$1", [req.user.id]),
    pool.query("SELECT COALESCE(SUM(kcal),0) as kcal, COALESCE(SUM(prot_g),0) as prot, COALESCE(SUM(carbs_g),0) as carbs, COALESCE(SUM(fat_g),0) as fat FROM food_logs WHERE user_id=$1 AND date=$2", [req.user.id, today]),
    pool.query("SELECT weight_kg FROM weight_logs WHERE user_id=$1 ORDER BY date DESC LIMIT 2", [req.user.id]),
    pool.query("SELECT COUNT(DISTINCT date) as days FROM food_logs WHERE user_id=$1 AND date >= NOW() - INTERVAL '30 days'", [req.user.id])
  ]);
  const p = profile.rows[0];
  const macros = p ? calcMacros(p) : {};
  const w = weights.rows;
  res.json({
    todayKcal: Math.round(todayFood.rows[0].kcal),
    todayProt: Math.round(todayFood.rows[0].prot),
    todayCarbs: Math.round(todayFood.rows[0].carbs),
    todayFat: Math.round(todayFood.rows[0].fat),
    targetKcal: macros.kcal || 0,
    targetProt: macros.prot || 0,
    targetCarbs: macros.carbs || 0,
    targetFat: macros.fat || 0,
    currentWeight: w[0]?.weight_kg || p?.weight_kg || null,
    targetWeight: p?.target_weight || null,
    weightDelta: w.length >= 2 ? parseFloat((w[0].weight_kg - w[1].weight_kg).toFixed(1)) : 0,
    activeDays: parseInt(streak.rows[0].days),
    goal: p?.goal || 'maintenance'
  });
});

// ─── SPA FALLBACK ────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/index.html'));
});

// ─── START ───────────────────────────────────────────────────────
initDB()
  .then(() => {
    app.listen(PORT, () => console.log(`🚀 NutriCalc backend sur http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('❌ Impossible d\'initialiser la DB:', err);
    process.exit(1);
  });

module.exports = app;

// ────────────────────────────────────────────────────────────────
//  ROUTES FAVORIS (meal templates)
// ────────────────────────────────────────────────────────────────
app.get('/api/favorites', auth, async (req, res) => {
  const result = await pool.query(
    "SELECT * FROM favorites WHERE user_id=$1 ORDER BY use_count DESC, created_at DESC",
    [req.user.id]
  );
  res.json(result.rows);
});

app.post('/api/favorites', auth, async (req, res) => {
  const { name, meal, items } = req.body;
  if (!name || !items?.length) return res.status(400).json({ error: 'Nom et items requis' });
  const totalKcal  = items.reduce((s, i) => s + (i.kcal   || 0), 0);
  const totalProt  = items.reduce((s, i) => s + (i.prot_g || 0), 0);
  const totalCarbs = items.reduce((s, i) => s + (i.carbs_g|| 0), 0);
  const totalFat   = items.reduce((s, i) => s + (i.fat_g  || 0), 0);
  const result = await pool.query(
    `INSERT INTO favorites(user_id,name,meal,items,total_kcal,total_prot,total_carbs,total_fat)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [req.user.id, name, meal || null, JSON.stringify(items),
     Math.round(totalKcal), Math.round(totalProt*10)/10, Math.round(totalCarbs*10)/10, Math.round(totalFat*10)/10]
  );
  res.json(result.rows[0]);
});

app.post('/api/favorites/:id/use', auth, async (req, res) => {
  const { date, meal } = req.body;
  const fav = await pool.query("SELECT * FROM favorites WHERE id=$1 AND user_id=$2", [req.params.id, req.user.id]);
  if (!fav.rows.length) return res.status(404).json({ error: 'Favori introuvable' });
  const items = fav.rows[0].items;
  const targetMeal = meal || fav.rows[0].meal || 'lunch';
  const added = [];
  for (const item of items) {
    const r = await pool.query(
      `INSERT INTO food_logs(user_id,date,meal,food_name,qty_g,kcal,prot_g,carbs_g,fat_g,fiber_g,source)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'favorite') RETURNING *`,
      [req.user.id, date, targetMeal, item.food_name, item.qty_g,
       item.kcal||0, item.prot_g||0, item.carbs_g||0, item.fat_g||0, item.fiber_g||0]
    );
    added.push(r.rows[0]);
  }
  await pool.query("UPDATE favorites SET use_count=use_count+1 WHERE id=$1", [req.params.id]);
  res.json(added);
});

app.delete('/api/favorites/:id', auth, async (req, res) => {
  await pool.query("DELETE FROM favorites WHERE id=$1 AND user_id=$2", [req.params.id, req.user.id]);
  res.json({ ok: true });
});

// ────────────────────────────────────────────────────────────────
//  ROUTES RECETTES
// ────────────────────────────────────────────────────────────────
app.get('/api/recipes', auth, async (req, res) => {
  const result = await pool.query(
    "SELECT * FROM recipes WHERE user_id=$1 ORDER BY created_at DESC",
    [req.user.id]
  );
  res.json(result.rows);
});

app.post('/api/recipes', auth, async (req, res) => {
  const { name, servings, ingredients, note } = req.body;
  if (!name || !ingredients?.length) return res.status(400).json({ error: 'Nom et ingrédients requis' });
  const s = parseFloat(servings) || 1;
  const perServing = {
    kcal:    Math.round(ingredients.reduce((sum, i) => sum + (i.kcal   || 0), 0) / s),
    prot_g:  Math.round(ingredients.reduce((sum, i) => sum + (i.prot_g || 0), 0) / s * 10) / 10,
    carbs_g: Math.round(ingredients.reduce((sum, i) => sum + (i.carbs_g|| 0), 0) / s * 10) / 10,
    fat_g:   Math.round(ingredients.reduce((sum, i) => sum + (i.fat_g  || 0), 0) / s * 10) / 10,
    fiber_g: Math.round(ingredients.reduce((sum, i) => sum + (i.fiber_g|| 0), 0) / s * 10) / 10,
  };
  const result = await pool.query(
    `INSERT INTO recipes(user_id,name,servings,ingredients,note,kcal_per_serving,prot_per_serving,carbs_per_serving,fat_per_serving,fiber_per_serving)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [req.user.id, name, s, JSON.stringify(ingredients), note || '',
     perServing.kcal, perServing.prot_g, perServing.carbs_g, perServing.fat_g, perServing.fiber_g]
  );
  res.json(result.rows[0]);
});

app.delete('/api/recipes/:id', auth, async (req, res) => {
  await pool.query("DELETE FROM recipes WHERE id=$1 AND user_id=$2", [req.params.id, req.user.id]);
  res.json({ ok: true });
});

// ────────────────────────────────────────────────────────────────
//  COPIER JOURNAL D'UN JOUR → AUTRE JOUR
// ────────────────────────────────────────────────────────────────
app.post('/api/foodlog/copy', auth, async (req, res) => {
  const { fromDate, toDate, meals } = req.body; // meals = null = tout copier
  if (!fromDate || !toDate) return res.status(400).json({ error: 'fromDate et toDate requis' });
  let q = "SELECT * FROM food_logs WHERE user_id=$1 AND date=$2";
  const params = [req.user.id, fromDate];
  if (meals?.length) { params.push(meals); q += ` AND meal = ANY($${params.length})`; }
  const source = await pool.query(q, params);
  if (!source.rows.length) return res.status(404).json({ error: 'Aucun repas trouvé pour cette date' });
  const added = [];
  for (const row of source.rows) {
    const r = await pool.query(
      `INSERT INTO food_logs(user_id,date,meal,food_name,food_id,qty_g,kcal,prot_g,carbs_g,fat_g,fiber_g,source)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'copy') RETURNING *`,
      [req.user.id, toDate, row.meal, row.food_name, row.food_id,
       row.qty_g, row.kcal, row.prot_g, row.carbs_g, row.fat_g, row.fiber_g]
    );
    added.push(r.rows[0]);
  }
  res.json({ copied: added.length, items: added });
});
