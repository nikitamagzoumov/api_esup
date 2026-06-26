# Stratégie de test - API Esup Stage

## 1) Contexte et objectif

L'API NestJS d'Esup Stage gère les flux critiques de gestion des stages (authentification, offres, candidatures, stages, rapports, commentaires, utilisateurs).

Objectif de cette stratégie : définir une approche de test évolutive, pragmatique et automatisable avec Jest, afin de sécuriser les évolutions fonctionnelles sans ralentir le développement.

Cette stratégie est un document vivant : elle sera mise à jour à chaque ajout de module majeur, changement d'architecture ou incident de production.

## 2) Approche globale des tests

- Pyramide de tests adaptée à NestJS : majorité de tests unitaires, un socle de tests d'intégration, un noyau cible de tests e2e.
- Priorisation par risque métier : permissions/rôles, transitions de statut, intégrité des relations Prisma, et règles de sécurité.
- Test-first sur les correctifs critiques (bugfix de sécurité, régression métier) et test-as-you-build pour les nouvelles features.
- Chaque PR doit exécuter les tests automatisés en CI avant merge dans `dev`.

## 3) Niveaux et types de tests

### 3.1 Tests unitaires (priorité haute)

**Cible** : services, guards, logique métier et gestion d'erreurs.

- Services : `auth`, `offer`, `application`, `internship`, `report`, `comment`, `user`, `student`.
- Guards : `AuthGuard`, `RolesGuard`.
- Cas vérifiés : succès, erreurs métier (`NotFound`, `Forbidden`, `Conflict`, `Unauthorized`, `InternalServerError`), transitions de statuts, droits par rôle.
- Mocks : PrismaService, JwtService, bcrypt, horloge (`Date.now`), filesystem (`fs`) pour les rapports.

### 3.2 Tests d'intégration (priorité haute)

**Cible** : interactions API + base de données (Prisma/PostgreSQL) pour les flux critiques.

- Validation des comportements réels Prisma (relations `User`/`Student`/`Internship`/`Offer`/`Report`/`Comment`).
- Vérification des contraintes de données et des transactions (ex. création de stage avec offre auto, suppression d'offre avec candidatures).
- Jeux de données seedés et nettoyés entre scénarios.

### 3.3 Tests e2e (priorité moyenne à haute)

**Cible** : parcours HTTP essentiels avec application Nest démarrée.

- Outils : Jest + Supertest (config `test/jest-e2e.json`).
- Parcours prioritaires :
  - login et jeton invalide/absent,
  - consultation d'offres selon rôle,
  - création/suppression de candidature par l'étudiant propriétaire,
  - création de stage et affectation de tuteur,
  - cycle du rapport (création, upload, lecture, validation/refus),
  - commentaires autorisés/non autorisés.

### 3.4 Types de tests explicitement retenus

- Fonctionnels backend (règles métier, endpoints).
- Sécurité applicative de premier niveau (authentification JWT, autorisations par rôle).
- Régression automatisée sur les comportements déjà livrés.

### 3.5 Types de tests non prioritaires à court terme

- Performance/charge (k6, Gatling, etc.) : reporté après stabilisation du socle fonctionnel.
- Pentest avancé/fuzzing : hors périmètre sprint de mise en place initiale.
- Tests de contrat inter-équipes : à introduire quand l'API publique sera versionnée plus strictement.

## 4) Outils, environnements et standards

- Framework de test : `Jest` (`npm run test`, `npm run test:cov`, `npm run test:e2e`).
- E2E HTTP : `Supertest`.
- Environnement : `ts-jest`, environnement `node`.
- Données : base PostgreSQL dédiée tests (locale ou conteneurisée), migrations Prisma appliquées avant exécution.
- Isolation : base reset/seed avant suite ou par fichier selon la nature des tests.
- Qualité : seuils de couverture progressifs, exécution CI obligatoire, tests déterministes (pas de dépendance externe CAS en direct).

## 5) Critères de qualité et sortie

- Aucun test bloqueur en échec sur CI pour merger vers `dev`.
- Couverture cible initiale (à ajuster à la hausse) :
  - services/guards critiques >= 70% lignes,
  - modules secondaires >= 50% lignes,
  - au moins 1 scénario e2e nominal + 1 scénario d'erreur par domaine métier critique.
- Toute correction de bug critique doit inclure un test de non-régression.

## 6) Gestion des risques de test

- **Risque de faux positifs/faux négatifs** : maîtrise par mocks stricts et données de test explicites.
- **Risque de fragilité e2e** : limiter les assertions au comportement observable (statuts HTTP, payload, effets DB).
- **Risque de lenteur CI** : séparation claire unitaires/intégration/e2e et exécution parallèle quand possible.
- **Risque d'évolution rapide du schéma** : scripts de migration/seed versionnés et adaptation continue des fixtures.
- **Risque de couplage aux fichiers** (rapports PDF) : tests avec dossier temporaire et nettoyage automatique.

## 7) Gouvernance et maintenance

- Ownership principal : équipe backend NestJS.
- Revue de tests dans chaque PR (lisibilité, valeur métier, robustesse).
- Mise à jour de ce document à chaque changement majeur de périmètre (nouveau module, nouvelle politique d'accès, changement de persistance).
