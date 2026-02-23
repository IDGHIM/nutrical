import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nc_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401 globally
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('nc_token')
      window.location.href = '/login'
    }
    return Promise.reject(err.response?.data?.error || 'Erreur serveur')
  }
)

export default api

// ─── AUTH ─────────────────────────────────────────
export const authAPI = {
  login:    (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  me:       ()     => api.get('/auth/me'),
}

// ─── PROFILE ──────────────────────────────────────
export const profileAPI = {
  get:    ()     => api.get('/profile'),
  update: (data) => api.put('/profile', data),
  macros: ()     => api.get('/profile/macros'),
}

// ─── FOOD LOG ─────────────────────────────────────
export const foodLogAPI = {
  getByDate:    (date)      => api.get(`/foodlog/${date}`),
  summary:      (date)      => api.get(`/foodlog/summary/${date}`),
  weekly:       (startDate) => api.get(`/foodlog/weekly/${startDate}`),
  add:          (data)      => api.post('/foodlog', data),
  delete:       (id)        => api.delete(`/foodlog/${id}`),
}

// ─── FOOD SEARCH ──────────────────────────────────
export const foodSearchAPI = {
  search:  (q)        => api.get(`/food/search?q=${encodeURIComponent(q)}`),
  barcode: (barcode)  => api.get(`/food/barcode/${barcode}`),
}

// ─── WEIGHT ───────────────────────────────────────
export const weightAPI = {
  getAll:  ()     => api.get('/weight'),
  stats:   ()     => api.get('/weight/stats'),
  add:     (data) => api.post('/weight', data),
  delete:  (date) => api.delete(`/weight/${date}`),
}

// ─── MEAL PLAN ────────────────────────────────────
export const mealPlanAPI = {
  generate: (data) => api.post('/mealplan/generate', data || {}),
  latest:   () => api.get('/mealplan/latest'),
  history:  () => api.get('/mealplan/history'),
  delete:   (id) => api.delete(`/mealplan/${id}`),
  rename:   (id, name) => api.patch(`/mealplan/${id}/name`, { name }),
}

// ─── FAVORIS ──────────────────────────────────────
export const favoritesAPI = {
  getAll:  ()           => api.get('/favorites'),
  create:  (data)       => api.post('/favorites', data),
  use:     (id, data)   => api.post(`/favorites/${id}/use`, data),
  delete:  (id)         => api.delete(`/favorites/${id}`),
}

// ─── RECETTES ─────────────────────────────────────
export const recipesAPI = {
  getAll:  ()     => api.get('/recipes'),
  create:  (data) => api.post('/recipes', data),
  delete:  (id)   => api.delete(`/recipes/${id}`),
}

// ─── COPY JOURNAL ─────────────────────────────────
export const copyJournalAPI = {
  copy: (fromDate, toDate, meals) => api.post('/foodlog/copy', { fromDate, toDate, meals }),
}

// ─── COACH ────────────────────────────────────────
export const coachAPI = {
  chat: (messages) => api.post('/coach/chat', { messages }),
}

// ─── STATS ────────────────────────────────────────
export const statsAPI = {
  overview: () => api.get('/stats/overview'),
}
