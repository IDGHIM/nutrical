# NutriCalc 🔥

Application de suivi nutritionnel full-stack.

## Stack
- **Backend** : Node.js + Express + PostgreSQL
- **Frontend** : React 18 + Vite
- **IA** : Groq (LLaMA 3.1) — 100% gratuit

## Installation

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Remplir .env avec tes infos
node server.js
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Base de données
Créer une base PostgreSQL nommée `nutrical` — les tables sont créées automatiquement au démarrage.

## Compte démo
- Email : demo@nutrical.app
- Mot de passe : demo1234

## Fonctionnalités
- 📓 Journal alimentaire (OpenFoodFacts + base locale)
- ⭐ Repas favoris & templates
- 🍳 Recettes personnelles
- 📋 Copier un journal d'un autre jour
- ⚖️ Suivi du poids
- 🍽️ Plan repas IA (Groq) — choix du nombre de repas
- 🤖 Coach IA conversationnel
- 📚 NutriSchool — centre d'apprentissage avec quiz et XP
- 📄 Export PDF des plans repas
