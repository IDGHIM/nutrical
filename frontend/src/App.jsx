import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import Sidebar from './components/Sidebar'
import Auth       from './pages/Auth'
import Dashboard  from './pages/Dashboard'
import Journal    from './pages/Journal'
import Weight     from './pages/Weight'
import MealPlan   from './pages/MealPlan'
import Coach      from './pages/Coach'
import NutriSchool from './pages/NutriSchool'
import Profile    from './pages/Profile'
import './styles/global.css'
import './styles/sidebar.css'

/* ─── Auth guard ────────────────────────────────── */
function RequireAuth() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div className="spinner" style={{ width: 40, height: 40, borderWidth: 4 }} />
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

/* ─── App shell with sidebar ────────────────────── */
function AppShell() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content main-with-sidebar">
        <Outlet />
      </div>
    </div>
  )
}

/* ─── Root ──────────────────────────────────────── */
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<Auth />} />

            {/* Protected */}
            <Route element={<RequireAuth />}>
              <Route element={<AppShell />}>
                <Route path="/"          element={<Dashboard />} />
                <Route path="/journal"   element={<Journal />} />
                <Route path="/weight"    element={<Weight />} />
                <Route path="/mealplan"  element={<MealPlan />} />
                <Route path="/coach"     element={<Coach />} />
                <Route path="/nutrischool" element={<NutriSchool />} />
                <Route path="/profile"   element={<Profile />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
