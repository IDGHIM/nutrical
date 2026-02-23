import { useState, useRef, useEffect } from 'react'
import { coachAPI } from '../lib/api'
import { useToast } from '../context/ToastContext'
import '../styles/components.css'
import '../styles/sidebar.css'

const QUICK_MSGS = [
  { label: '📊 Mes progrès',       msg: 'Analyse mes progrès de cette semaine' },
  { label: '🍎 Idée snack',        msg: 'Donne-moi une idée de snack rapide adapté à mon régime et objectif' },
  { label: '💪 Check protéines',   msg: 'Est-ce que je mange assez de protéines pour mon objectif ?' },
  { label: '🏋️ Peri-workout',      msg: 'Comment optimiser mes repas autour de mes entraînements ?' },
]

const INITIAL_MSG = {
  role: 'assistant',
  content: `⚡ **Salut, je suis ton coach NutriCalc !**\n\nJe connais ton profil, tes objectifs et tes contraintes alimentaires. Tu peux me demander :\n• Des conseils sur tes repas du jour\n• L'analyse de tes progrès\n• Des recettes adaptées à tes allergènes\n• Des stratégies pour ton objectif`
}

export default function Coach() {
  const toast = useToast()
  const [messages, setMessages] = useState([INITIAL_MSG])
  const [input, setInput]       = useState('')
  const [loading, setLoading]   = useState(false)
  const msgsRef = useRef(null)

  useEffect(() => {
    if (msgsRef.current) msgsRef.current.scrollTop = msgsRef.current.scrollHeight
  }, [messages])

  const send = async (text) => {
    const msg = text || input.trim()
    if (!msg || loading) return
    setInput('')

    const newHistory = [...messages, { role: 'user', content: msg }]
    setMessages(newHistory)
    setLoading(true)

    try {
      // Send only user/assistant turns (exclude initial system msg)
      const apiMessages = newHistory
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content }))

      const res = await coachAPI.chat(apiMessages)
      setMessages(prev => [...prev, { role: 'assistant', content: res.reply }])
    } catch (e) {
      toast('Erreur coach IA', 'err')
      setMessages(prev => [...prev, { role: 'assistant', content: '❌ Erreur de connexion. Vérifiez le serveur.' }])
    }
    setLoading(false)
  }

  const formatMsg = (text) =>
    text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br/>')

  return (
    <div className="page-enter">
      <div className="page-topbar">
        <div>
          <div className="page-hero-title">COACH IA</div>
          <div className="page-subtitle">Conseils nutrition & fitness personnalisés</div>
        </div>
      </div>

      <div className="page-content">
        <div className="card">
          <div className="card-title"><span>💬 TON COACH PERSONNEL</span></div>

          {/* Messages */}
          <div className="ai-msgs" ref={msgsRef}>
            {messages.map((m, i) => (
              <div
                key={i}
                className={`ai-msg ${m.role === 'user' ? 'me' : 'bot'}`}
                dangerouslySetInnerHTML={{ __html: formatMsg(m.content) }}
              />
            ))}
            {loading && (
              <div className="ai-msg bot">
                <span className="spinner" /> Analyse en cours...
              </div>
            )}
          </div>

          {/* Input */}
          <div className="ai-input-row">
            <input
              className="form-input"
              type="text"
              placeholder="Pose ta question..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
              disabled={loading}
            />
            <button className="btn btn-fire" onClick={() => send()} disabled={loading || !input.trim()}>
              ENVOYER →
            </button>
          </div>

          {/* Quick actions */}
          <div className="ai-quick-btns">
            {QUICK_MSGS.map(q => (
              <button key={q.msg} className="btn btn-ghost btn-sm" onClick={() => send(q.msg)} disabled={loading}>
                {q.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
