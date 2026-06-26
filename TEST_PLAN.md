# Plan de test - API Esup Stage

## 1) Application testée

API backend NestJS pour une plateforme de gestion de stages.

Domaines couverts :
- authentification JWT,
- gestion des utilisateurs/étudiants,
- gestion des offres de stage,
- gestion des candidatures,
- gestion des stages,
- gestion des rapports (fichier PDF, validation),
- gestion des commentaires sur rapports.

Stack principale : NestJS, Prisma ORM, PostgreSQL, Jest, Supertest.

## 2) Fonctionnalités testées, niveau de couverture et justification

### 2.1 Authentification et autorisation (couverture très forte)

**Pourquoi** : zone de risque sécurité maximale.

Seront testés :
- `POST /auth/login` (identifiants valides/invalides, utilisateur absent),
- `AuthGuard` (token absent, malformé, invalide, valide),
- `RolesGuard` (accès autorisé/refusé selon rôle).

Niveaux : unitaires + e2e.

### 2.2 Offres (couverture forte)

**Pourquoi** : flux central de publication/consultation.

Seront testés :
- lecture des offres selon rôle (filtrage `AVAILABLE` pour `STUDENT`),
- création d'offre (statut selon rôle créateur),
- mise à jour données et statut,
- suppression avec contraintes relationnelles (candidatures/stage associé).

Niveaux : unitaires + intégration + e2e minimal.

### 2.3 Candidatures (couverture forte)

**Pourquoi** : lien direct étudiant <-> offre avec règles d'accès propriétaire.

Seront testés :
- création d'une candidature par l'étudiant connecté,
- listing par étudiant et par offre,
- suppression autorisée uniquement au propriétaire,
- gestion des erreurs métier (offre inexistante, accès interdit).

Niveaux : unitaires + intégration + e2e minimal.

### 2.4 Stages (couverture forte)

**Pourquoi** : cycle métier structurant, transactions sensibles.

Seront testés :
- création de stage avec offre explicite,
- création auto d'offre (`PROVIDED`) si non fournie,
- prévention des doublons (étudiant déjà en stage / offre déjà liée),
- affectation d'un tuteur.

Niveaux : unitaires + intégration + e2e cible.

### 2.5 Rapports et commentaires (couverture très forte)

**Pourquoi** : logique métier riche (fichier + droits + validation).

Seront testés :
- création d'un rapport et vérification du statut initial,
- upload/remplacement du fichier PDF,
- lecture du rapport/fichier selon droits,
- validation/refus et création d'un nouveau rapport en cas de refus,
- consultation/création de commentaires avec contrôle d'accès.

Niveaux : unitaires + intégration + e2e cible.

### 2.6 Utilisateurs et étudiants (couverture moyenne)

**Pourquoi** : endpoints majoritairement de consultation, risque plus faible.

Seront testés :
- récupération utilisateur (id, casId),
- récupération étudiant (détail, liste),
- listing des étudiants par tuteur.

Niveaux : unitaires + e2e léger.

## 3) Fonctionnalités non testées (phase initiale) et justification

- **Performance/charge** : non couvert dans la phase de démarrage (objectif actuel = fiabilité fonctionnelle).
- **Résilience infra** (pannes DB, timeouts réseau, reprise) : hors périmètre des tests applicatifs Jest initiaux.
- **CAS externe réel** : remplacé par doubles/mocks pour éviter des tests instables dépendants d'un tiers.
- **Validation exhaustive OpenAPI/contrats** : différée tant que le contrat n'est pas gelé.

## 4) Risques du plan de test

- Évolution rapide des fonctionnalités pouvant rendre certains tests obsolètes.
- Temps d'exécution e2e/intégration en hausse avec la taille du projet.
- Fragilité des tests liés au système de fichiers (`uploads/reports`).
- Risque de jeux de données non représentatifs si seed incomplet.

Mesures de réduction :
- révision mensuelle du plan,
- refactoring régulier des fixtures,
- exécution différenciée (unitaires à chaque PR, e2e complets sur pipeline cible),
- nettoyage automatique données/fichiers entre tests.

## 5) Outils de test utilisés

- `Jest` pour unitaires, intégration et e2e.
- `Supertest` pour les appels HTTP e2e.
- `ts-jest` pour exécution TypeScript.
- `Prisma` pour préparation de schéma/fixtures sur base de test dédiée.
- Scripts npm existants :
  - `npm run test`
  - `npm run test:cov`
  - `npm run test:e2e`
