# Esup Stage - API

> Esup Stage

---

## Table des matières

- [Esup Stage - API](#esup-stage---webapp)
  - [Table des matières](#table-des-matières)
  - [Technologies](#technologies)
  - [Architecture](#architecture)
  - [Installation et setup](#installation-et-setup)
    - [1. Frontend (Next.js)](#1-frontend-nextjs)
    - [2. Backend (NestJS)](#2-backend-nestjs)
  - [Workflow GitLab](#workflow-gitlab)
  - [Branches Git](#branches-git)
  - [Développement](#développement)
  - [Déploiement](#déploiement)
  - [Contribuer](#contribuer)
  - [Liens utiles](#liens-utiles)

---

## Technologies

- **Frontend** : Next.js, React, TypeScript, TailwindCSS (Shadcn)
- **Backend / API** : NestJS, TypeScript, Prisma ORM (PostgreSQL), JWT
- **Authentification** : CAS Inistra (Central Authentication Service)
- **CI/CD** : GitLab pipelines
- **Base de données** : PostgreSQL

---

## Architecture

```
[ Next.js Frontend ]
      │  appels HTTP / JSON
      v
[ NestJS API Backend ]
      │  ORM / BDD
      v
[ Base de données (PostgreSQL) ]
      ↕
[ Serveur CAS pour authentification SSO ]
```

---

## URL de l'API

- API : [http://localhost:8000/api/v1](http://localhost:8000/api/v1)
- Documentation : [http://localhost:8000/api](http://localhost:8000/api)

---

## Installation et setup

### 1. Frontend (Next.js)

```bash
git clone <frontend-repo-url>
cd webapp
npm install
cp .env.example .env
# Modifier .env pour config backend
npm run dev
```

### 2. Backend (NestJS)

```bash
git clone <backend-repo-url>
cd webapp-backend
npm install
cp .env.example .env
# Modifier .env pour config DB et CAS
npx prisma migrate dev
npm run start:dev
```

**Note** : le frontend doit pointer vers l’URL de l’API backend via `.env`.

---

## Workflow GitLab

1. **Branch feature** : `feature/<nom>` depuis `dev`
2. Développement + commits clairs
3. **Merge Request** vers `dev` → relecture + CI/CD tests
4. Merge dans `dev` après validation
5. Merge `dev` → `main` + tag release → CI/CD déploiement

**CI/CD** :

- Frontend → Build Next.js, tests, lint, déploiement (Vercel / Netlify / Docker)
- Backend → Build NestJS, tests unitaires & intégration, migrations DB, déploiement API

---

## Branches Git

- **main** : code stable, prêt pour prod
- **dev** : code en cours d’intégration
- **feature/** : fonctionnalité
- **fix/** : correctifs

---

## Développement

- **Frontend** : développé dans le projet NextJS
  - Appels API → backend NestJS

- **Backend** : développé dans le projet NestJS

---

## Déploiement

- Frontend et backend **déployés séparément**
- Frontend → hébergement statique
- Backend → serveur Node.js
- Variables `.env` à configurer pour API et CAS

---

## Contribuer

- Créer une **feature branch** depuis `dev`
- Committer avec messages clairs
- Créer une MR vers `dev`
- Revue de code obligatoire avant merge
- Respecter les conventions de codage et le style existant

Lire [WORKFLOW](WORKFLOW.md)

---

## Liens utiles

- Documentation interne : `[Lien]`
- Documentation API : [http://localhost:8000/api](http://localhost:8000/api)