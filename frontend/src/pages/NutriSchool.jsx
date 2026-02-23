import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import '../styles/components.css'
import '../styles/sidebar.css'
import '../styles/nutrischool.css'

// ─── CONTENU ÉDUCATIF ─────────────────────────────────────────────
const CURRICULUM = [
  {
    id: 'bases',
    title: 'Les Bases',
    emoji: '🔥',
    color: 'fire',
    level: 'DÉBUTANT',
    desc: 'Comprendre les fondamentaux avant tout',
    xpTotal: 300,
    lessons: [
      {
        id: 'calorie',
        title: "C'est quoi une calorie ?",
        duration: '4 min',
        xp: 50,
        content: {
          hero: { tag: 'FONDAMENTAUX', title: "C'EST QUOI UNE CALORIE ?", emoji: '🔥', desc: "Avant de compter quoi que ce soit, tu dois comprendre ce que tu comptes vraiment. Une calorie, c'est de l'énergie — ni plus, ni moins." },
          blocks: [
            {
              type: 'text',
              h2: 'La calorie, une unité d\'énergie',
              p: 'Une calorie (kcal) est simplement la quantité d\'énergie nécessaire pour élever la température d\'un kilogramme d\'eau de 1°C. <strong>Ton corps utilise cette énergie pour tout</strong> : respirer, bouger, penser, digérer, dormir.'
            },
            {
              type: 'highlight',
              p: '⚡ Ton corps est une machine énergétique. Chaque chose que tu manges lui apporte de l\'énergie. Chaque mouvement que tu fais en dépense.'
            },
            {
              type: 'text',
              h3: 'LA RÈGLE FONDAMENTALE',
              p: 'La composition de ton corps obéit à une loi simple et immuable : <strong>si tu consommes plus d\'énergie que tu n\'en dépenses, tu grossis. Si tu en consommes moins, tu maigris.</strong> C\'est le principe du bilan calorique. Pas de magie, pas d\'exception.'
            },
            {
              type: 'myth-reality',
              pairs: [
                { myth: '❌ "Les glucides font grossir"', reality: '✅ C\'est l\'excès de calories total qui fait grossir, pas un macronutriment en particulier' },
                { myth: '❌ "Manger le soir fait grossir"', reality: '✅ L\'heure importe peu — c\'est le total de la journée qui compte' }
              ]
            },
            {
              type: 'info',
              p: '📊 Un adulte moyen a besoin de <strong>1800 à 2500 kcal/jour</strong> selon son poids, sa taille, son âge et son niveau d\'activité. NutriCalc calcule ton besoin exact avec la formule Mifflin-St Jeor.'
            }
          ],
          quiz: [
            {
              q: "Qu'est-ce qu'une calorie ?",
              answers: ["Une vitamine", "Une unité d'énergie", "Un type de sucre", "Une hormone"],
              correct: 1,
              explanation: "Une calorie (kcal) est une unité d'énergie. Ton corps utilise cette énergie pour fonctionner — de la respiration aux efforts physiques intenses."
            },
            {
              q: "Si tu manges 500 kcal de moins que tu n'en dépenses chaque jour, que se passe-t-il ?",
              answers: ["Rien de particulier", "Tu perds du muscle", "Tu crées un déficit calorique qui mène à la perte de poids", "Tu prends du poids"],
              correct: 2,
              explanation: "Un déficit de 500 kcal/jour = environ 3500 kcal de déficit/semaine, ce qui correspond à environ 0,5 kg de perte de masse grasse. C'est la base de toute perte de poids durable."
            },
            {
              q: "Manger le soir fait-il grossir plus que manger le matin ?",
              answers: ["Oui, le métabolisme ralentit la nuit", "Non, c'est le bilan calorique total qui compte", "Ça dépend de l'aliment", "Oui, les calories du soir stockent plus"],
              correct: 1,
              explanation: "Le timing des repas a un impact minimal. Ce qui compte, c'est ton bilan calorique sur la journée — et sur le long terme sur la semaine."
            }
          ]
        }
      },
      {
        id: 'macros',
        title: 'Les 3 macronutriments',
        duration: '6 min',
        xp: 75,
        content: {
          hero: { tag: 'NUTRITION', title: 'LES 3 MACRONUTRIMENTS', emoji: '🧬', desc: "Protéines, glucides, lipides — les trois piliers de ton alimentation. Chacun a un rôle précis et irremplaçable." },
          blocks: [
            {
              type: 'macros',
              macros: [
                { emoji: '🥩', name: 'PROTÉINES', color: 'var(--cyan)', role: 'Construction et réparation musculaire, enzymes, hormones', kcal: '4 kcal/g', badge: 'var(--cyan-glow)', badgeBorder: 'var(--cyan)' },
                { emoji: '🌾', name: 'GLUCIDES', color: 'var(--lime)', role: 'Carburant principal du corps et du cerveau, énergie rapide', kcal: '4 kcal/g', badge: 'var(--lime-glow)', badgeBorder: 'var(--lime)' },
                { emoji: '🥑', name: 'LIPIDES', color: 'var(--fire)', role: 'Hormones, absorption vitamines, santé cellulaire, énergie longue durée', kcal: '9 kcal/g', badge: 'var(--fire-glow)', badgeBorder: 'var(--fire)' }
              ]
            },
            {
              type: 'text',
              h2: 'Pourquoi les protéines sont prioritaires',
              p: 'Les protéines sont les seuls macronutriments à construire et réparer tes muscles. En sèche comme en prise de masse, <strong>les protéines sont non-négociables</strong>. Un apport insuffisant = perte de muscle, même si tu perds du poids.'
            },
            {
              type: 'highlight',
              p: '💪 Objectif protéines : <strong>1.6 à 2.2g par kg de poids de corps</strong> si tu t\'entraînes. C\'est la recommandation scientifique, pas un mythe de bodybuilder.'
            },
            {
              type: 'text',
              h3: 'LES GLUCIDES — PAS L\'ENNEMI',
              p: 'Les glucides ont mauvaise réputation. Pourtant, <strong>le glucose est le carburant préféré de ton cerveau et de tes muscles</strong>. Le vrai problème, ce n\'est pas les glucides — c\'est les excès. Une patate douce et un paquet de bonbons sont tous les deux des glucides. Pas le même impact.'
            },
            {
              type: 'text',
              h3: 'LES LIPIDES — INDISPENSABLES',
              p: 'Ne supprime jamais les graisses. Elles régulent tes hormones (testostérone, œstrogènes), absorbent les vitamines A, D, E, K et maintiennent tes cellules en vie. <strong>Un régime trop pauvre en graisses casse ton système hormonal.</strong>'
            },
            {
              type: 'info',
              p: '⚖️ NutriCalc calcule tes macros selon ton objectif : sèche, prise de masse, maintien ou recomposition — chaque profil a une répartition optimale différente.'
            }
          ],
          quiz: [
            {
              q: "Combien de calories contient 1g de protéines ?",
              answers: ["2 kcal", "4 kcal", "7 kcal", "9 kcal"],
              correct: 1,
              explanation: "Protéines et glucides contiennent tous les deux 4 kcal/g. Les lipides sont plus denses énergétiquement avec 9 kcal/g — c'est pourquoi un peu d'huile représente beaucoup de calories."
            },
            {
              q: "Quel est l'apport en protéines recommandé pour quelqu'un qui s'entraîne ?",
              answers: ["0.5g/kg", "1.0g/kg", "1.6 à 2.2g/kg", "3g/kg"],
              correct: 2,
              explanation: "La recherche scientifique s'accorde sur 1.6 à 2.2g de protéines par kg de poids corporel pour maximiser la synthèse musculaire chez les personnes actives."
            },
            {
              q: "Pourquoi ne faut-il PAS supprimer les lipides ?",
              answers: ["Ils sont bons au goût", "Ils régulent les hormones et absorbent les vitamines essentielles", "Le corps n'en a pas besoin", "Ils brûlent les graisses"],
              correct: 1,
              explanation: "Les lipides sont essentiels à la production hormonale (testostérone, œstrogènes), à l'absorption des vitamines liposolubles (A, D, E, K) et au bon fonctionnement des membranes cellulaires."
            }
          ]
        }
      },
      {
        id: 'deficit',
        title: 'Déficit, surplus, maintien',
        duration: '5 min',
        xp: 75,
        content: {
          hero: { tag: 'STRATÉGIE', title: 'DÉFICIT, SURPLUS, MAINTIEN', emoji: '⚖️', desc: "Comprendre ces 3 états te donne le contrôle total sur ta composition corporelle. C'est ici que tout se joue." },
          blocks: [
            {
              type: 'text',
              h2: 'Les 3 états caloriques',
              p: 'Ton corps est en permanence dans l\'un de ces trois états, selon ce que tu manges par rapport à ce que tu dépenses :'
            },
            {
              type: 'myth-reality',
              pairs: [
                { myth: '🔥 DÉFICIT (-300 à -500 kcal)', reality: 'Tu maigris. Ton corps puise dans ses réserves pour combler le manque. Objectif sèche.' },
                { myth: '💪 SURPLUS (+200 à +400 kcal)', reality: 'Tu grossis. L\'excès d\'énergie est utilisé pour construire du muscle (et un peu de gras). Objectif masse.' }
              ]
            },
            {
              type: 'highlight',
              p: '⚖️ <strong>MAINTIEN = TDEE</strong> : Tu manges exactement ce que tu dépenses. Ton poids reste stable. Utile pour consolider les résultats.'
            },
            {
              type: 'text',
              h3: 'POURQUOI PAS UN DÉFICIT EXTRÊME ?',
              p: 'Un déficit trop important (>700 kcal) est contre-productif : <strong>ton corps catabolise le muscle</strong> pour s\'adapter, ton métabolisme ralentit, et la récupération est dégradée. La sèche durable, c\'est la patience.'
            },
            {
              type: 'info',
              p: '📈 NutriCalc calcule ton TDEE précisément et ajuste ton objectif calorique selon ton but. Le déficit recommandé de 500 kcal correspond à ~0.5 kg de perte de graisses par semaine — le rythme idéal.'
            }
          ],
          quiz: [
            {
              q: "Quel est le risque d'un déficit calorique trop important ?",
              answers: ["Aucun risque", "Perte de muscle et ralentissement du métabolisme", "Prise de poids", "Manque de vitamines uniquement"],
              correct: 1,
              explanation: "Un déficit trop agressif force le corps à puiser dans la masse musculaire, ralentit le métabolisme et détériore les performances. Un déficit de 300-500 kcal est le sweet spot pour perdre du gras sans perdre du muscle."
            },
            {
              q: "Tu es en 'surplus calorique'. Que se passe-t-il ?",
              answers: ["Tu perds du poids", "Ton poids reste stable", "Tu prends du poids (muscle et/ou graisse)", "Ton métabolisme accélère"],
              correct: 2,
              explanation: "En surplus, les calories excédentaires sont stockées. Avec un entraînement adapté et des protéines suffisantes, une partie va au muscle. Sans entraînement, tout va en graisse."
            }
          ]
        }
      }
    ]
  },
  {
    id: 'intermediaire',
    title: 'Niveau Supérieur',
    emoji: '💪',
    color: 'cyan',
    level: 'INTERMÉDIAIRE',
    desc: 'Affiner sa stratégie pour de meilleurs résultats',
    xpTotal: 350,
    lessons: [
      {
        id: 'proteines-timing',
        title: 'Timing des protéines',
        duration: '5 min',
        xp: 80,
        content: {
          hero: { tag: 'AVANCÉ', title: 'LE TIMING DES PROTÉINES', emoji: '⏰', desc: "Est-ce que ça change vraiment quelque chose de manger ses protéines avant ou après l'entraînement ?" },
          blocks: [
            {
              type: 'text',
              h2: 'La fenêtre anabolique — mythe ou réalité ?',
              p: 'On a longtemps cru qu\'il fallait absolument avaler une shake dans les 30 minutes après l\'entraînement. <strong>La science a nuancé ça</strong>. La "fenêtre" est en réalité bien plus large — plusieurs heures.'
            },
            {
              type: 'highlight',
              p: '✅ Ce qui compte vraiment : <strong>ton total de protéines sur la journée</strong>. Le timing est un détail d\'optimisation, pas une priorité absolue.'
            },
            {
              type: 'text',
              h3: 'CE QUI EST PROUVÉ',
              p: 'Répartir ses protéines en <strong>3 à 5 prises par jour</strong> (25-40g par repas) optimise la synthèse musculaire. Chaque prise stimule la MPS (synthèse des protéines musculaires). Un seul gros repas protéiné par jour est moins efficace.'
            },
            {
              type: 'myth-reality',
              pairs: [
                { myth: '❌ "Tu DOIS manger dans les 30 min après le sport"', reality: '✅ Tu as 2-3h. L\'important c\'est d\'avoir mangé avant, ou de manger dans les heures qui suivent.' },
                { myth: '❌ "Plus de protéines = plus de muscle"', reality: '✅ Au-delà de 2.2g/kg, l\'excès est simplement oxydé comme carburant. Pas de bénéfice supplémentaire.' }
              ]
            }
          ],
          quiz: [
            {
              q: "Combien de temps dure réellement la 'fenêtre anabolique' après l'entraînement ?",
              answers: ["15 minutes", "30 minutes exactement", "Plusieurs heures", "Elle n'existe pas"],
              correct: 2,
              explanation: "La recherche moderne montre que la fenêtre anabolique est bien plus large qu'on ne le pensait — plusieurs heures. Ce qui compte bien plus, c'est ton apport protéique total sur la journée."
            },
            {
              q: "Comment optimiser la synthèse musculaire avec les protéines ?",
              answers: ["Tout manger en un seul repas", "Répartir en 3 à 5 prises de 25-40g par jour", "Manger uniquement après le sport", "Manger le maximum possible"],
              correct: 1,
              explanation: "Chaque prise de protéines (25-40g) stimule une nouvelle vague de synthèse musculaire (MPS). Répartir les protéines sur la journée maximise ces stimulations."
            }
          ]
        }
      },
      {
        id: 'glucides-ig',
        title: 'Index glycémique',
        duration: '6 min',
        xp: 90,
        content: {
          hero: { tag: 'NUTRITION', title: "L'INDEX GLYCÉMIQUE", emoji: '📊', desc: "Tous les glucides ne sont pas égaux. Comprendre l'IG te permet de choisir les bons carbs au bon moment." },
          blocks: [
            {
              type: 'text',
              h2: "Qu'est-ce que l'index glycémique ?",
              p: "L'index glycémique (IG) mesure la vitesse à laquelle un aliment fait monter ta glycémie (taux de sucre dans le sang). <strong>Plus l'IG est élevé, plus la montée est rapide</strong> — et plus la chute est brutale."
            },
            {
              type: 'myth-reality',
              pairs: [
                { myth: '🔴 IG ÉLEVÉ (>70)\nRiz blanc, pain blanc, sucre, cornflakes\nMontée rapide → pic d\'insuline → fringale', reality: '🟢 IG BAS (<55)\nPatate douce, flocons d\'avoine, légumes\nÉnergie stable → satiété prolongée → moins de fringales' }
              ]
            },
            {
              type: 'text',
              h3: 'QUAND UTILISER UN IG ÉLEVÉ ?',
              p: '<strong>Avant et surtout après l\'entraînement</strong>, un IG élevé est bienvenu : les glucides rapides reconstituent vite les réserves de glycogène musculaire. Le reste du temps, privilégie les glucides lents pour une énergie stable.'
            },
            {
              type: 'info',
              p: '🍌 Une banane mûre a un IG plus élevé qu\'une banane verte. La cuisson augmente aussi l\'IG — des pâtes al dente ont un IG inférieur à des pâtes bien cuites.'
            }
          ],
          quiz: [
            {
              q: "Un aliment à IG élevé provoque :",
              answers: ["Une montée lente de la glycémie", "Une montée rapide puis une chute de la glycémie", "Aucun effet sur la glycémie", "Une baisse de la glycémie"],
              correct: 1,
              explanation: "Les aliments à IG élevé font monter rapidement la glycémie, déclenchant un pic d'insuline. La chute qui suit peut provoquer une sensation de faim et de fatigue — le fameux 'coup de barre'."
            },
            {
              q: "À quel moment les glucides à IG élevé sont-ils les plus utiles ?",
              answers: ["Au réveil", "Avant de dormir", "Autour de l'entraînement (avant/après)", "À midi uniquement"],
              correct: 2,
              explanation: "Autour de l'effort physique, les glucides rapides sont bienvenus : ils fournissent de l'énergie rapidement avant, et reconstituent le glycogène musculaire efficacement après."
            }
          ]
        }
      }
    ]
  },
  {
    id: 'avance',
    title: 'Expert',
    emoji: '🏆',
    color: 'lime',
    level: 'AVANCÉ',
    desc: 'Maîtriser les concepts qui font la différence',
    xpTotal: 400,
    lessons: [
      {
        id: 'reverse-dieting',
        title: 'Reverse dieting',
        duration: '7 min',
        xp: 100,
        content: {
          hero: { tag: 'EXPERT', title: 'LE REVERSE DIETING', emoji: '🔄', desc: "Tu viens de finir une sèche. Qu'est-ce que tu fais maintenant ? Tout le monde mange à nouveau normalement... et reprend. Voici comment éviter ça." },
          blocks: [
            {
              type: 'text',
              h2: "Pourquoi le métabolisme ralentit en sèche",
              p: "Après une longue période de déficit, ton corps s'est adapté : il dépense moins d'énergie. Ton TDEE a baissé. Si tu remets à manger 'normalement' du jour au lendemain, <strong>tu es en surplus sans le savoir</strong>."
            },
            {
              type: 'highlight',
              p: '🔄 Le Reverse Dieting = augmenter ses calories très progressivement (50-100 kcal/semaine) après une sèche pour relancer le métabolisme sans reprendre de gras.'
            },
            {
              type: 'text',
              h3: 'LES BÉNÉFICES',
              p: '<strong>Maintien de la composition corporelle</strong>, récupération hormonale, amélioration des performances à l\'entraînement, et préparation d\'un terrain favorable pour la prochaine phase. C\'est le secret des athlètes qui restent lean toute l\'année.'
            },
            {
              type: 'info',
              p: '⏱️ Un reverse dieting bien conduit dure 8 à 16 semaines. La patience ici est rentable — tu récupères ton métabolisme sans regrossir.'
            }
          ],
          quiz: [
            {
              q: "Pourquoi le métabolisme ralentit-il après une sèche ?",
              answers: ["C'est un mythe", "Le corps s'adapte au déficit en réduisant ses dépenses énergétiques", "On perd du muscle", "Le foie fonctionne moins bien"],
              correct: 1,
              explanation: "C'est l'adaptation métabolique : après une période de restriction calorique, le corps devient plus économe et réduit son TDEE. C'est un mécanisme de survie évolutif."
            },
            {
              q: "De combien augmente-t-on les calories par semaine en Reverse Dieting ?",
              answers: ["500 kcal", "250 kcal", "50 à 100 kcal", "On double les calories"],
              correct: 2,
              explanation: "L'augmentation progressive de 50 à 100 kcal par semaine permet au métabolisme de s'adapter sans stocker l'excès en gras. Trop vite = prise de gras. Trop lentement = pas d'effet."
            }
          ]
        }
      }
    ]
  },
  {
    id: 'mindset',
    title: 'Mindset & Durabilité',
    emoji: '🧠',
    color: 'purple',
    level: 'ESSENTIEL',
    desc: 'Ce que personne ne te dit sur la régularité',
    xpTotal: 250,
    locked: false,
    lessons: [
      {
        id: 'regularite',
        title: 'La régularité > la perfection',
        duration: '4 min',
        xp: 80,
        content: {
          hero: { tag: 'MINDSET', title: 'LA RÉGULARITÉ > LA PERFECTION', emoji: '🧠', desc: "Un régime parfait suivi 3 semaines vaut moins qu'un régime imparfait suivi 6 mois. La science confirme ce que l'intuition suggère." },
          blocks: [
            {
              type: 'text',
              h2: 'Le mythe du régime parfait',
              p: 'Chercher le régime parfait est l\'ennemi du progrès. <strong>La cohérence sur le long terme bat systématiquement la perfection à court terme.</strong> Un écart ne ruine pas une semaine. Une semaine difficile ne ruine pas un mois.'
            },
            {
              type: 'highlight',
              p: '📅 80/20 : Si tu manges bien 80% du temps, les 20% restants ont peu d\'impact. La flexibilité mentale est une stratégie, pas une excuse.'
            },
            {
              type: 'text',
              h3: 'CE QUI COMPTE VRAIMENT',
              p: 'Tes habitudes sur <strong>3, 6, 12 mois</strong> — pas ta journée d\'hier. Les gens qui réussissent à long terme ne sont pas ceux qui ne craquent jamais. Ce sont ceux qui <strong>reprennent le lendemain</strong> sans culpabilité.'
            },
            {
              type: 'myth-reality',
              pairs: [
                { myth: '❌ "J\'ai craqué hier, tout est foutu"', reality: '✅ Un repas ne change rien. Reprends normalement le repas suivant. C\'est tout.' },
                { myth: '❌ "Je recommence lundi"', reality: '✅ Le meilleur moment pour reprendre, c\'est maintenant. Pas lundi.' }
              ]
            }
          ],
          quiz: [
            {
              q: "Quelle approche est la plus efficace sur le long terme ?",
              answers: ["Un régime strict et parfait pendant 1 mois", "Une alimentation équilibrée et flexible sur 6 mois", "Jeûner 2 jours par semaine", "Supprimer tous les aliments plaisir"],
              correct: 1,
              explanation: "La durabilité est la clé. Une approche flexible et progressive crée des habitudes permanentes. Les régimes ultra-stricts échouent presque tous à cause du manque de durabilité mentale et sociale."
            },
            {
              q: "Tu as craqué lors d'un repas. Quelle est la meilleure réaction ?",
              answers: ["Sauter le prochain repas pour compenser", "Faire 2h de sport pour 'brûler'", "Reprendre normalement au prochain repas sans culpabilité", "Recommencer ton régime lundi"],
              correct: 2,
              explanation: "Un repas ne représente pas grand chose dans le contexte d'une semaine. La spirale de culpabilité → restriction → craquage est bien plus dommageable que l'écart lui-même."
            }
          ]
        }
      }
    ]
  }
]

// ─── HOOK : PROGRESSION LOCAL ─────────────────────────────────────
function useProgress() {
  const STORAGE_KEY = 'nc_school_progress'
  const [progress, setProgress] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }
    catch { return {} }
  })

  const markDone = (lessonId, xp) => {
    setProgress(prev => {
      const next = { ...prev, [lessonId]: { done: true, xp } }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }

  const totalXP = Object.values(progress).reduce((sum, v) => sum + (v.xp || 0), 0)
  const level = totalXP < 150 ? 'ROOKIE' : totalXP < 400 ? 'APPRENTI' : totalXP < 700 ? 'CONFIRMÉ' : 'EXPERT'
  const nextLevelXP = totalXP < 150 ? 150 : totalXP < 400 ? 400 : totalXP < 700 ? 700 : 1000
  const pct = Math.min(100, Math.round(totalXP / nextLevelXP * 100))

  return { progress, markDone, totalXP, level, nextLevelXP, pct }
}

// ─── COMPOSANT QUIZ ───────────────────────────────────────────────
function Quiz({ questions, onComplete, xp }) {
  const [qIdx, setQIdx]         = useState(0)
  const [selected, setSelected] = useState(null)
  const [answered, setAnswered] = useState(false)
  const [score, setScore]       = useState(0)
  const [done, setDone]         = useState(false)
  const [showXP, setShowXP]     = useState(false)

  const q = questions[qIdx]

  const answer = (i) => {
    if (answered) return
    setSelected(i)
    setAnswered(true)
    if (i === q.correct) setScore(s => s + 1)
  }

  const next = () => {
    if (qIdx + 1 >= questions.length) {
      setDone(true)
      setShowXP(true)
      setTimeout(() => { setShowXP(false); onComplete(score + (selected === q.correct ? 1 : 0)) }, 2500)
    } else {
      setQIdx(i => i + 1)
      setSelected(null)
      setAnswered(false)
    }
  }

  const finalScore = score + (selected === q.correct ? 1 : 0)
  const pct = Math.round(finalScore / questions.length * 100)

  if (done) {
    const cls = pct === 100 ? 'perfect' : pct >= 60 ? 'good' : 'ok'
    const msgs = { perfect: '🏆 PARFAIT !', good: '💪 BIEN JOUÉ !', ok: '📚 CONTINUE D\'APPRENDRE' }
    return (
      <div className="quiz-result">
        <div className={`quiz-score ${cls}`}>{pct}%</div>
        <div className="quiz-result-msg">{msgs[cls]} — {finalScore}/{questions.length} bonnes réponses</div>
        {showXP && <div className="xp-gain">⚡ +{Math.round(xp * pct / 100)} XP GAGNÉS !</div>}
      </div>
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div className="quiz-question">Q{qIdx + 1}. {q.q}</div>
      </div>

      <div className="quiz-answers">
        {q.answers.map((a, i) => {
          let cls = ''
          if (answered) {
            if (i === q.correct) cls = 'correct reveal-correct'
            else if (i === selected) cls = 'wrong'
          }
          return (
            <button key={i} className={`quiz-answer ${cls} ${answered ? 'answered' : ''}`} onClick={() => answer(i)}>
              <span className="quiz-answer-letter">{['A','B','C','D'][i]}</span>
              {a}
            </button>
          )
        })}
      </div>

      {answered && (
        <div className="quiz-explanation">
          {selected === q.correct ? '✅' : '❌'} <strong>{selected === q.correct ? 'Correct !' : 'Pas tout à fait.'}</strong>{' '}
          {q.explanation}
        </div>
      )}

      <div className="quiz-nav">
        <div className="quiz-progress-dots">
          {questions.map((_, i) => <div key={i} className={`qdot ${i < qIdx ? 'done' : i === qIdx ? 'current' : ''}`} />)}
        </div>
        {answered && (
          <button className="btn btn-fire btn-sm" onClick={next}>
            {qIdx + 1 >= questions.length ? 'TERMINER →' : 'SUIVANT →'}
          </button>
        )}
      </div>
    </div>
  )
}

// ─── COMPOSANT LEÇON ──────────────────────────────────────────────
function LessonView({ lesson, chapter, onBack, onComplete, isDone, onPrev, onNext }) {
  const [quizMode, setQuizMode] = useState(false)
  const c = lesson.content

  const renderBlock = (block, i) => {
    switch (block.type) {
      case 'text':
        return (
          <div key={i} className="content-block">
            {block.h2 && <h2>{block.h2}</h2>}
            {block.h3 && <h3>{block.h3}</h3>}
            <p dangerouslySetInnerHTML={{ __html: block.p }} />
          </div>
        )
      case 'highlight':
        return <div key={i} className="highlight-box"><p dangerouslySetInnerHTML={{ __html: block.p }} /></div>
      case 'info':
        return <div key={i} className="info-box"><p dangerouslySetInnerHTML={{ __html: block.p }} /></div>
      case 'myth-reality':
        return (
          <div key={i} className="myth-reality">
            {block.pairs.map((pair, j) => (
              <div key={j} className="myth-box myth">
                <div className="myth-box-label">❌ MYTHE</div>
                <p>{pair.myth}</p>
              </div>
            ))}
            {block.pairs.map((pair, j) => (
              <div key={j + 'r'} className="myth-box reality">
                <div className="myth-box-label">✅ RÉALITÉ</div>
                <p>{pair.reality}</p>
              </div>
            ))}
          </div>
        )
      case 'macros':
        return (
          <div key={i} className="macro-visual-grid">
            {block.macros.map((m, j) => (
              <div key={j} className="macro-visual-card">
                <div className="macro-visual-icon">{m.emoji}</div>
                <div className="macro-visual-name" style={{ color: m.color }}>{m.name}</div>
                <div className="macro-visual-role">{m.role}</div>
                <div className="macro-visual-kcal" style={{ background: m.badge, border: `1px solid ${m.badgeBorder}`, color: m.color }}>
                  {m.kcal}
                </div>
              </div>
            ))}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="lesson-card">
      {/* Hero */}
      <div className="lesson-card-hero">
        <div className="lesson-hero-emoji">{c.hero.emoji}</div>
        <div className="lesson-hero-tag">{c.hero.tag}</div>
        <div className="lesson-hero-title">{c.hero.title}</div>
        <div className="lesson-hero-desc">{c.hero.desc}</div>
        <div className="lesson-hero-meta">
          <div className="lesson-hero-badge">⏱️ {lesson.duration}</div>
          <div className="lesson-hero-badge">⚡ +{lesson.xp} XP</div>
          <div className="lesson-hero-badge" style={{ color: isDone ? 'var(--lime)' : 'var(--muted)' }}>
            {isDone ? '✅ Complétée' : '📖 En cours'}
          </div>
        </div>
      </div>

      {/* Corps */}
      <div className="lesson-body">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
          <button className="btn btn-ghost btn-sm" onClick={onBack}>
            ← Modules
          </button>
          {onPrev && (
            <button className="btn btn-ghost btn-sm" onClick={onPrev}>
              ‹ Leçon précédente
            </button>
          )}
          {onNext && (
            <button className="btn btn-ghost btn-sm" onClick={onNext}>
              Leçon suivante ›
            </button>
          )}
        </div>
        {c.blocks.map(renderBlock)}
      </div>

      {/* Quiz */}
      <div className="quiz-section">
        <div className="quiz-title">🎯 QUIZ — TESTE TES CONNAISSANCES</div>
        <div className="quiz-subtitle">{c.quiz.length} questions · Réponds pour valider la leçon</div>
        <Quiz
          questions={c.quiz}
          xp={lesson.xp}
          onComplete={(score) => {
            onComplete(lesson.id, lesson.xp)
          }}
        />
      </div>
    </div>
  )
}

// ─── PAGE PRINCIPALE ──────────────────────────────────────────────
export default function NutriSchool() {
  const { user } = useAuth()
  const { progress, markDone, totalXP, level, nextLevelXP, pct } = useProgress()
  const [activeChapter, setActiveChapter] = useState(null)
  const [activeLesson, setActiveLesson]   = useState(null)
  const [view, setView]                   = useState('home') // 'home' | 'lesson'

  const openLesson = (chapter, lesson) => {
    setActiveChapter(chapter)
    setActiveLesson(lesson)
    setView('lesson')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const getPrevNext = (chapter, lesson) => {
    if (!chapter) return { prev: null, next: null }
    const idx = chapter.lessons.findIndex(l => l.id === lesson.id)
    const prev = idx > 0 ? chapter.lessons[idx - 1] : null
    const next = idx < chapter.lessons.length - 1 ? chapter.lessons[idx + 1] : null
    return { prev, next }
  }

  const totalLessons = CURRICULUM.reduce((s, c) => s + c.lessons.length, 0)
  const doneLessons  = Object.keys(progress).length

  return (
    <div className="page-enter">
      <div className="page-topbar">
        <div>
          <div className="page-hero-title">NUTRISCHOOL</div>
          <div className="page-subtitle">Comprendre pour mieux performer</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div className="school-level-badge">⚡ {totalXP} XP · {level}</div>
        </div>
      </div>

      <div className="page-content">
        <div className="school-layout">

          {/* ── SIDEBAR ── */}
          <div className="school-sidebar">
            {/* XP Card */}
            <div className="school-progress-header">
              <div className="school-xp-label">MES POINTS D'EXPÉRIENCE</div>
              <div className="school-xp-val">{totalXP}</div>
              <div className="school-xp-bar-track">
                <div className="school-xp-bar-fill" style={{ width: `${pct}%` }} />
              </div>
              <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 6, fontWeight: 700 }}>
                {nextLevelXP - totalXP} XP jusqu'au prochain niveau
              </div>
              <div className="school-level-badge">🏆 {level}</div>
            </div>

            {/* Chapters */}
            <div className="chapter-list">
              {CURRICULUM.map(chapter => {
                const chapterDone = chapter.lessons.filter(l => progress[l.id]?.done).length
                const isOpen = activeChapter?.id === chapter.id && view === 'lesson'
                return (
                  <div key={chapter.id} className={`chapter-item ${isOpen ? 'active' : ''} ${chapter.locked ? 'locked' : ''}`}>
                    <div className="chapter-header" onClick={() => !chapter.locked && setActiveChapter(prev => prev?.id === chapter.id ? null : chapter)}>
                      <div className={`chapter-icon ${chapter.color}`}>{chapter.emoji}</div>
                      <div className="chapter-info">
                        <div className="chapter-title">{chapter.title}</div>
                        <div className="chapter-meta">
                          <span className="chapter-lessons">{chapterDone}/{chapter.lessons.length} leçons</span>
                        </div>
                      </div>
                      <div className="chapter-check">
                        {chapter.locked ? '🔒' : chapterDone === chapter.lessons.length ? '✅' : '›'}
                      </div>
                    </div>

                    {/* Lesson list — shown when chapter active */}
                    {!chapter.locked && activeChapter?.id === chapter.id && (
                      <div className="lesson-list">
                        {chapter.lessons.map(lesson => {
                          const isDone = !!progress[lesson.id]?.done
                          const isActive = activeLesson?.id === lesson.id && view === 'lesson'
                          return (
                            <div key={lesson.id}
                              className={`lesson-item ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`}
                              onClick={() => openLesson(chapter, lesson)}>
                              <div className="lesson-dot" />
                              <div className="lesson-title">{lesson.title}</div>
                              <div className="lesson-xp">+{lesson.xp}</div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* ── MAIN ── */}
          <div className="school-main">
            {view === 'home' ? (
              <>
                {/* Hero */}
                <div className="school-home-hero">
                  <div className="school-home-title">
                    NUTRI<span>SCHOOL</span>
                  </div>
                  <div className="school-home-sub">
                    La nutrition, c'est simple quand on comprend les vraies règles.
                    Pas de régimes miracles, pas de dogmes — juste de la science accessible
                    et applicable à ta vie de tous les jours.
                  </div>
                  <div className="school-home-stats">
                    <div className="school-home-stat">
                      <div className="val">{totalLessons}</div>
                      <div className="lbl">LEÇONS</div>
                    </div>
                    <div className="school-home-stat">
                      <div className="val">{doneLessons}</div>
                      <div className="lbl">COMPLÉTÉES</div>
                    </div>
                    <div className="school-home-stat">
                      <div className="val">{totalXP}</div>
                      <div className="lbl">XP TOTAL</div>
                    </div>
                    <div className="school-home-stat">
                      <div className="val">{CURRICULUM.reduce((s, c) => s + c.lessons.reduce((ss, l) => ss + parseInt(l.duration), 0), 0)} min</div>
                      <div className="lbl">DE CONTENU</div>
                    </div>
                  </div>
                </div>

                {/* Module grid */}
                <div className="module-grid">
                  {CURRICULUM.map(chapter => {
                    const chapterDone = chapter.lessons.filter(l => progress[l.id]?.done).length
                    const progressPct = Math.round(chapterDone / chapter.lessons.length * 100)
                    return (
                      <div key={chapter.id}
                        className={`module-card ${chapter.color} ${chapter.locked ? 'locked' : ''}`}
                        onClick={() => {
                          if (chapter.locked) return
                          setActiveChapter(chapter)
                          openLesson(chapter, chapter.lessons[0])
                        }}>
                        {chapter.locked && <div className="module-lock-badge">🔒</div>}
                        <div className="module-card-emoji">{chapter.emoji}</div>
                        <div className="module-card-level">{chapter.level}</div>
                        <div className="module-card-title">{chapter.title}</div>
                        <div className="module-card-desc">{chapter.desc}</div>
                        <div className="module-card-footer">
                          <div className="module-progress-bar">
                            <div className="module-progress-fill" style={{ width: `${progressPct}%` }} />
                          </div>
                          <div className="module-lessons-count">{chapterDone}/{chapter.lessons.length} leçons</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            ) : (
              activeLesson && (
                <LessonView
                  lesson={activeLesson}
                  chapter={activeChapter}
                  isDone={!!progress[activeLesson.id]?.done}
                  onBack={() => setView('home')}
                  onComplete={(lessonId, xp) => markDone(lessonId, xp)}
                  onPrev={getPrevNext(activeChapter, activeLesson).prev
                    ? () => openLesson(activeChapter, getPrevNext(activeChapter, activeLesson).prev)
                    : null}
                  onNext={getPrevNext(activeChapter, activeLesson).next
                    ? () => openLesson(activeChapter, getPrevNext(activeChapter, activeLesson).next)
                    : null}
                />
              )
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
