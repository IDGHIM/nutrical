import { useState, useEffect, useCallback, useRef } from 'react'
import { mealPlanAPI } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import '../styles/components.css'
import '../styles/sidebar.css'
import '../styles/mealplan.css'

// ─── PDF EXPORT (jsPDF via CDN, chargé dynamiquement) ────────────
async function exportPlanPDF(plan, user, profile) {
  // Charger jsPDF dynamiquement
  if (!window.jspdf) {
    await new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
      s.onload = resolve
      s.onerror = reject
      document.head.appendChild(s)
    })
  }
  const { jsPDF } = window.jspdf
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const W = 210; const margin = 18

  // ── Fond sombre ──
  doc.setFillColor(8, 11, 15)
  doc.rect(0, 0, W, 297, 'F')

  // ── Bande header orange ──
  doc.setFillColor(255, 61, 0)
  doc.rect(0, 0, W, 38, 'F')

  // ── Logo texte ──
  doc.setTextColor(0, 0, 0)
  doc.setFontSize(26)
  doc.setFont('helvetica', 'bold')
  doc.text('NUTRI', margin, 20)
  doc.setTextColor(255, 255, 255)
  doc.text('CALC', margin + 35, 20)

  doc.setFontSize(9)
  doc.setTextColor(0, 0, 0)
  doc.setFont('helvetica', 'normal')
  doc.text('PLAN REPAS PERSONNALISE', margin, 30)

  // Date en haut à droite
  const dateStr = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
  doc.setFontSize(8)
  doc.text(dateStr, W - margin, 30, { align: 'right' })

  // ── Infos utilisateur ──
  let y = 52
  doc.setFillColor(14, 19, 24)
  doc.roundedRect(margin, y - 8, W - margin * 2, 24, 3, 3, 'F')

  doc.setTextColor(107, 128, 153)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.text('PROFIL', margin + 6, y)

  doc.setTextColor(240, 244, 248)
  doc.setFontSize(10)
  const prenom = user?.first_name || user?.firstName || ''
  const nom    = user?.last_name  || user?.lastName  || ''
  doc.text(`${prenom} ${nom}`.trim(), margin + 6, y + 8)

  const goalLabel = { cutting: 'Seche', bulking: 'Prise de masse', maintenance: 'Maintien', recomp: 'Recomposition' }
  doc.setTextColor(255, 106, 0)
  doc.text(`Objectif : ${goalLabel[profile?.goal] || '—'}`, margin + 70, y + 8)
  doc.setTextColor(0, 229, 255)
  doc.text(`${plan.totalKcal || '—'} kcal / jour`, W - margin - 6, y + 8, { align: 'right' })

  // ── Ligne séparatrice ──
  y += 24
  doc.setDrawColor(31, 45, 61)
  doc.setLineWidth(0.4)
  doc.line(margin, y, W - margin, y)
  y += 8

  // ── Résumé macros ──
  const macroBoxes = [
    { label: 'CALORIES', val: `${plan.totalKcal || 0} kcal`, r: 255, g: 61,  b: 0   },
    { label: 'PROTEINES', val: `${plan.totalProt || 0}g`,    r: 0,   g: 229, b: 255 },
    { label: 'GLUCIDES',  val: `${plan.totalCarbs || 0}g`,   r: 198, g: 255, b: 0   },
    { label: 'LIPIDES',   val: `${plan.totalFat || 0}g`,     r: 213, g: 0,   b: 249 },
  ]
  const bw = (W - margin * 2 - 12) / 4
  macroBoxes.forEach((m, i) => {
    const bx = margin + i * (bw + 4)
    doc.setFillColor(20, 27, 36)
    doc.roundedRect(bx, y, bw, 18, 2, 2, 'F')
    doc.setDrawColor(m.r, m.g, m.b)
    doc.setLineWidth(0.5)
    doc.line(bx, y, bx + bw, y)
    doc.setTextColor(107, 128, 153)
    doc.setFontSize(7)
    doc.setFont('helvetica', 'bold')
    doc.text(m.label, bx + bw / 2, y + 6, { align: 'center' })
    doc.setTextColor(m.r, m.g, m.b)
    doc.setFontSize(11)
    doc.text(m.val, bx + bw / 2, y + 14, { align: 'center' })
  })
  y += 26

  // ── Repas ──
  for (const meal of (plan.meals || [])) {
    // Header repas
    doc.setFillColor(26, 35, 48)
    doc.roundedRect(margin, y, W - margin * 2, 12, 2, 2, 'F')
    doc.setTextColor(255, 61, 0)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text(`${meal.name?.toUpperCase() || ''}`, margin + 5, y + 8)
    doc.setTextColor(107, 128, 153)
    doc.setFontSize(8)
    doc.text(meal.time || '', margin + 80, y + 8)
    doc.setTextColor(255, 61, 0)
    doc.text(`${meal.kcal || 0} kcal`, W - margin - 5, y + 8, { align: 'right' })
    y += 15

    // Items
    for (const item of (meal.items || [])) {
      if (y > 265) {
        doc.addPage()
        doc.setFillColor(8, 11, 15)
        doc.rect(0, 0, W, 297, 'F')
        y = 20
      }
      doc.setFillColor(20, 27, 36)
      doc.roundedRect(margin, y, W - margin * 2, 10, 1, 1, 'F')
      doc.setTextColor(240, 244, 248)
      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      doc.text(String(item.food || ''), margin + 5, y + 7)
      doc.setTextColor(107, 128, 153)
      doc.text(String(item.qty || ''), margin + 95, y + 7)
      doc.setTextColor(255, 106, 0)
      doc.setFont('helvetica', 'bold')
      doc.text(`${item.kcal || 0} kcal`, W - margin - 5, y + 7, { align: 'right' })
      y += 12
    }
    y += 4
  }

  // ── Tip ──
  if (plan.tip) {
    if (y > 250) { doc.addPage(); doc.setFillColor(8, 11, 15); doc.rect(0, 0, W, 297, 'F'); y = 20 }
    doc.setFillColor(20, 8, 0)
    doc.roundedRect(margin, y, W - margin * 2, 20, 3, 3, 'F')
    doc.setDrawColor(255, 61, 0)
    doc.setLineWidth(0.5)
    doc.line(margin, y, margin, y + 20)
    doc.setTextColor(255, 106, 0)
    doc.setFontSize(8)
    doc.setFont('helvetica', 'bold')
    doc.text('CONSEIL :', margin + 5, y + 7)
    doc.setTextColor(107, 128, 153)
    doc.setFont('helvetica', 'normal')
    const lines = doc.splitTextToSize(plan.tip, W - margin * 2 - 10)
    doc.text(lines[0] || '', margin + 5, y + 14)
    y += 24
  }

  // ── Footer ──
  doc.setTextColor(31, 45, 61)
  doc.setFontSize(7)
  doc.text('Généré par NutriCalc — nutrical.app', W / 2, 290, { align: 'center' })

  doc.save(`nutrical-plan-repas-${new Date().toISOString().slice(0,10)}.pdf`)
}

// ─── COMPOSANT PLAN CARD ──────────────────────────────────────────
function PlanCard({ plan, isActive, onSelect, onDelete, onRename }) {
  const [editing, setEditing] = useState(false)
  const [nameVal, setNameVal] = useState(plan.name || '')
  const inputRef = useRef(null)

  const date = new Date(plan.created_at).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric'
  })

  const startEdit = (e) => {
    e.stopPropagation()
    setEditing(true)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  const saveEdit = async (e) => {
    e?.stopPropagation()
    setEditing(false)
    const val = nameVal.trim()
    if (val !== (plan.name || '')) onRename(plan.id, val || date)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter') saveEdit()
    if (e.key === 'Escape') { setEditing(false); setNameVal(plan.name || '') }
  }

  const displayName = plan.name?.trim() || date

  return (
    <div className={`history-card ${isActive ? 'active' : ''}`}>
      <div onClick={onSelect} style={{ flex: 1, cursor: 'pointer', minWidth: 0 }}>
        {editing ? (
          <input
            ref={inputRef}
            className="history-card-name-input"
            value={nameVal}
            onChange={e => setNameVal(e.target.value)}
            onBlur={saveEdit}
            onKeyDown={onKeyDown}
            onClick={e => e.stopPropagation()}
            maxLength={60}
            placeholder="Nom du plan..."
          />
        ) : (
          <div className="history-card-name" title={displayName}>{displayName}</div>
        )}
        <div className="history-card-meta">
          <span className="history-card-kcal">{plan.plan_data?.totalKcal || '—'} kcal</span>
          <span className="history-card-meals">{plan.plan_data?.meals?.length || 4} repas</span>
        </div>
      </div>
      <div className="history-card-actions">
        <button
          className="history-card-edit"
          onClick={startEdit}
          title="Renommer"
        >✏️</button>
        <button
          className="history-card-delete"
          onClick={(e) => { e.stopPropagation(); onDelete(plan.id) }}
          title="Supprimer"
        >×</button>
      </div>
    </div>
  )
}

// ─── PAGE PRINCIPALE ──────────────────────────────────────────────
export default function MealPlan() {
  const { user, profile } = useAuth()
  const toast = useToast()
  const [history, setHistory]     = useState([])
  const [activePlan, setActive]   = useState(null)
  const [loading, setLoading]     = useState(false)
  const [generating, setGenerating] = useState(false)
  const [mealCount, setMealCount]   = useState(4)
  const [showConfig, setShowConfig] = useState(false)

  // Fermer le dropdown config au clic extérieur
  useEffect(() => {
    if (!showConfig) return
    const handler = () => setShowConfig(false)
    setTimeout(() => document.addEventListener('click', handler), 0)
    return () => document.removeEventListener('click', handler)
  }, [showConfig])
  const [exporting, setExporting] = useState(false)
  const [deleting, setDeleting]   = useState(null)

  const handleRename = async (id, name) => {
    try {
      await mealPlanAPI.rename(id, name)
      setHistory(prev => prev.map(h => h.id === id ? { ...h, name } : h))
    } catch (e) { toast(String(e), 'err') }
  }

  const loadHistory = useCallback(async () => {
    setLoading(true)
    try {
      const data = await mealPlanAPI.history()
      setHistory(data)
      if (data.length > 0 && !activePlan) setActive(data[0].plan_data)
    } catch { /* pas de plans encore */ }
    setLoading(false)
  }, [])

  useEffect(() => { loadHistory() }, [loadHistory])

  const generate = async () => {
    setGenerating(true)
    try {
      const data = await mealPlanAPI.generate({ mealCount })
      toast('Plan repas généré ✓', 'ok')
      setActive(data)
      loadHistory()
    } catch (e) { toast(String(e), 'err') }
    setGenerating(false)
  }

  const handleDelete = async (id) => {
    if (!confirm('Supprimer ce plan repas ?')) return
    setDeleting(id)
    try {
      await mealPlanAPI.delete(id)
      toast('Plan supprimé', 'ok')
      const newHistory = history.filter(h => h.id !== id)
      setHistory(newHistory)
      if (activePlan === history.find(h => h.id === id)?.plan_data) {
        setActive(newHistory.length > 0 ? newHistory[0].plan_data : null)
      }
    } catch (e) { toast(String(e), 'err') }
    setDeleting(null)
  }

  const handleExport = async () => {
    if (!activePlan) return
    setExporting(true)
    try {
      await exportPlanPDF(activePlan, user, profile)
      toast('PDF téléchargé ✓', 'ok')
    } catch (e) {
      console.error(e)
      toast('Erreur export PDF', 'err')
    }
    setExporting(false)
  }

  return (
    <div className="page-enter">
      <div className="page-topbar">
        <div>
          <div className="page-hero-title">PLAN REPAS IA</div>
          <div className="page-subtitle">Généré selon ton profil • allergènes • objectif</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {activePlan && (
            <button className="btn btn-ghost btn-sm" onClick={handleExport} disabled={exporting}>
              {exporting ? <span className="spinner" /> : '⬇️ PDF'}
            </button>
          )}
          {/* Config nombre de repas */}
          <div style={{ position: 'relative' }}>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setShowConfig(v => !v)}
              style={{ gap: 6 }}
            >
              🍽️ {mealCount} repas ▾
            </button>
            {showConfig && (
              <div style={{
                position: 'absolute', top: '110%', right: 0, zIndex: 50,
                background: 'var(--blk2)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)', padding: 16, minWidth: 220,
                boxShadow: '0 12px 40px rgba(0,0,0,0.5)'
              }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', letterSpacing: 2, marginBottom: 12 }}>
                  NOMBRE DE REPAS
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[
                    { val: 2, label: '2 repas', desc: 'Jeûne intermittent' },
                    { val: 3, label: '3 repas', desc: 'Classique' },
                    { val: 4, label: '4 repas', desc: 'Avec collation' },
                    { val: 5, label: '5 repas', desc: 'Sportif / masse' },
                    { val: 6, label: '6 repas', desc: 'Fréquence élevée' },
                  ].map(opt => (
                    <button
                      key={opt.val}
                      onClick={() => { setMealCount(opt.val); setShowConfig(false) }}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '9px 12px', borderRadius: 'var(--radius-sm)',
                        background: mealCount === opt.val ? 'var(--fire-glow)' : 'var(--blk3)',
                        border: `1px solid ${mealCount === opt.val ? 'var(--fire)' : 'var(--border)'}`,
                        cursor: 'pointer', transition: 'all var(--transition)',
                        width: '100%'
                      }}
                    >
                      <span style={{ fontFamily: "'Barlow Condensed'", fontWeight: 800, fontSize: 14, color: mealCount === opt.val ? 'var(--fire)' : 'var(--white)' }}>
                        {opt.label}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>
                        {opt.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button className="btn btn-fire btn-sm" onClick={generate} disabled={generating}>
            {generating ? <><span className="spinner" /> GÉNÉRATION...</> : '✨ GÉNÉRER'}
          </button>
        </div>
      </div>

      <div className="page-content">
        <div className="mealplan-layout">

          {/* ─── Sidebar historique ─── */}
          <div className="mealplan-sidebar">
            <div className="card" style={{ padding: 16 }}>
              <div className="card-title" style={{ marginBottom: 12 }}>
                <span>🕐 HISTORIQUE</span>
                <span style={{ fontSize: 11, color: 'var(--muted)' }}>{history.length} plans</span>
              </div>

              {loading ? (
                <div style={{ textAlign: 'center', padding: 20 }}><span className="spinner" /></div>
              ) : history.length === 0 ? (
                <div className="empty-state" style={{ padding: '20px 10px' }}>
                  <div className="emo" style={{ fontSize: 28 }}>🤖</div>
                  <p style={{ fontSize: 11 }}>Génère ton premier plan</p>
                </div>
              ) : history.map((h, i) => (
                <PlanCard
                  key={h.id}
                  plan={h}
                  isActive={activePlan === h.plan_data}
                  onSelect={() => setActive(h.plan_data)}
                  onDelete={handleDelete}
                  onRename={handleRename}
                />
              ))}
            </div>
          </div>

          {/* ─── Contenu principal ─── */}
          <div className="mealplan-main">
            {!activePlan ? (
              <div className="empty-state" style={{ padding: '80px 20px' }}>
                <div className="emo">🤖</div>
                <p style={{ fontFamily: "'Barlow Condensed'", fontSize: 18, fontWeight: 700, marginTop: 8 }}>
                  Clique sur "GÉNÉRER" pour créer ton plan repas IA
                </p>
                <p style={{ fontSize: 13, marginTop: 6, color: 'var(--muted2)' }}>
                  Personnalisé selon tes calories, objectif, régime et allergènes
                </p>
              </div>
            ) : (
              <>
                {/* Macros totales */}
                <div className="grid-4 mb28">
                  {[
                    { cls: 'fire',   label: 'Calories totales', val: `${activePlan.totalKcal || 0}`,  unit: 'kcal', col: 'fire-c' },
                    { cls: 'cyan',   label: 'Protéines',        val: `${activePlan.totalProt || 0}`,  unit: 'g',    col: 'cyan-c' },
                    { cls: 'lime',   label: 'Glucides',         val: `${activePlan.totalCarbs || 0}`, unit: 'g',    col: 'lime-c' },
                    { cls: 'purple', label: 'Lipides',          val: `${activePlan.totalFat || 0}`,   unit: 'g',    col: 'purple-c' },
                  ].map(s => (
                    <div key={s.label} className={`stat-card ${s.cls}`}>
                      <div className="stat-label">{s.label}</div>
                      <div className={`stat-value ${s.col}`} style={{ fontSize: 36 }}>{s.val}</div>
                      <div className="stat-sub">{s.unit}</div>
                    </div>
                  ))}
                </div>

                {/* Repas */}
                {activePlan.meals?.map((m, idx) => (
                  <div key={idx} className="card mb20">
                    <div className="card-title">
                      <span>{m.emoji} {(m.name || '').toUpperCase()}</span>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>{m.time}</span>
                        <span className="badge badge-fire">{m.kcal} kcal</span>
                      </div>
                    </div>
                    {(m.items || []).map((item, i) => (
                      <div key={i} className="plan-meal-item">
                        <div>
                          <div className="plan-meal-item-name">{item.food}</div>
                          {item.note && <div className="plan-meal-item-note">{item.note}</div>}
                        </div>
                        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 10, color: 'var(--muted)', fontFamily: "'Barlow Condensed'", fontWeight: 700 }}>
                              {item.prot ? `P:${item.prot}g` : ''} {item.carbs ? `G:${item.carbs}g` : ''} {item.fat ? `L:${item.fat}g` : ''}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>{item.qty}</div>
                          </div>
                          <div className="plan-meal-item-kcal">{item.kcal}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}

                {activePlan.tip && (
                  <div className="tip-box">
                    <strong>💡 CONSEIL :</strong> {activePlan.tip}
                  </div>
                )}

                {/* Bouton PDF bas de page */}
                <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn btn-ghost" onClick={handleExport} disabled={exporting}>
                    {exporting ? <span className="spinner" /> : '⬇️'} TÉLÉCHARGER EN PDF
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
