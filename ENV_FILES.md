## 1️⃣ Frontend (Next.js) – `.env.example`

```env
# URL de l'API backend
NEXT_PUBLIC_API_URL=http://localhost:3001/api

# URL du serveur CAS pour le login
NEXT_PUBLIC_CAS_LOGIN_URL=https://cas.example.com/login

# Nom du cookie pour stocker le JWT (accessible uniquement côté serveur)
NEXT_PUBLIC_AUTH_COOKIE_NAME=webapp_jwt

# Feature flags (exemple : activer certaines fonctionnalités)
NEXT_PUBLIC_FEATURE_FLAG=false

# URL de retour après login CAS
NEXT_PUBLIC_REDIRECT_AFTER_LOGIN=http://localhost:3000/dashboard
```

✅ Points clés :

- Variables qui commencent par `NEXT_PUBLIC_` sont **accessibles côté client**
- Les secrets (JWT secret, DB, etc.) **ne vont pas ici**
- Fournir aux devs pour qu’ils remplacent par leurs URL locales

---

## 2️⃣ Backend (NestJS) – `.env.example`

```env
# Port sur lequel tourne le backend
PORT=3001

# Base de données (PostgreSQL) : user, password, host, db
DATABASE_URL=postgresql://user:password@localhost:5432/webapp_db

# Authentification CAS
CAS_SERVER_URL=https://cas.example.com
CAS_SERVICE_URL=http://localhost:3001/auth/callback

# JWT pour authentification après CAS
JWT_SECRET=replace_with_a_secure_secret
JWT_EXPIRATION=3600s

# Cookie name pour stocker JWT côté frontend
AUTH_COOKIE_NAME=webapp_jwt

# Optionnel : niveau de log (debug, info, warn, error)
LOG_LEVEL=debug
```

---

Chaque dev fait une copie locale :

```bash
cp .env.example .env
```

1. Modifier les valeurs selon son environnement
2. Pour CI/CD, utiliser **les variables GitLab** plutôt que de stocker le `.env` sur le repo ou serveur
