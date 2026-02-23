import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../styles/sidebar.css'

const GOAL_CLASS = {
  cutting:     'goal-cutting',
  bulking:     'goal-bulking',
  maintenance: 'goal-maintenance',
  recomp:      'goal-recomp',
}

const GOAL_LABEL = {
  cutting:     '🔥 SÈCHE',
  bulking:     '💪 MASSE',
  maintenance: '⚖️ MAINTIEN',
  recomp:      '🔄 RECOMP',
}

export default function Sidebar() {
  const { user, profile, logout } = useAuth()
  const navigate = useNavigate()

  const initial = (user?.first_name || user?.firstName || '?')[0].toUpperCase()
  const fullName = `${user?.first_name || user?.firstName || ''} ${user?.last_name || user?.lastName || ''}`.trim()

  return (
    <nav className="sidebar">
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="brand-banner">
          <div className="brand-name">NUTRI<br />CALC</div>
          <div className="brand-tag">⚡ Track. Eat. Perform.</div>
        </div>
      </div>

      {/* User card */}
      <div className="user-card" onClick={() => navigate('/profile')}>
        <div className="user-avatar">{initial}</div>
        <div className="user-info">
          <div className="name">{fullName}</div>
          {profile?.goal && (
            <div className={`goal-tag ${GOAL_CLASS[profile.goal] || ''}`}>
              {GOAL_LABEL[profile.goal] || profile.goal}
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="nav-section">
        <div className="nav-section-label">DASHBOARD</div>

        <NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">📊</span> Tableau de bord
        </NavLink>

        <NavLink to="/journal" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">📋</span> Journal
        </NavLink>

        <NavLink to="/weight" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">⚖️</span> Poids
        </NavLink>

        <div className="nav-section-label" style={{ marginTop: 14 }}>OUTILS</div>

        <NavLink to="/mealplan" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">🍽️</span> Plan repas IA
        </NavLink>

        <NavLink to="/coach" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">🤖</span> Coach IA
        </NavLink>

        <NavLink to="/nutrischool" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">📚</span> NutriSchool
        </NavLink>

        <div className="nav-section-label" style={{ marginTop: 14 }}>MON COMPTE</div>

        <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">👤</span> Profil
        </NavLink>
      </div>

      {/* Logout */}
      <div className="sidebar-bottom">
        <button className="btn-logout" onClick={logout}>⏻ DÉCONNEXION</button>
      </div>
    </nav>
  )
}
