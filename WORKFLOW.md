# WORKFLOW

### Étape 1 : Création de la branche feature

Chaque nouvelle fonctionnalité ou bug fixe part de `dev` :

```bash
git checkout develop
git pull
git checkout -b feature/login-cas
```

- Nommer les branches **précisément** : `feature/<nom>` ou `fix/<nom>`

---

### Étape 2 : Développement sur la branche feature

Committez régulièrement avec messages clairs : type `<type>(<scope>): <message>`
[Convention messages de commit](#structure-générale-dun-message-de-commit)

```
feat(auth): ajout du login CAS via JWT
fix(users): correction du CRUD pour les admins
```

---

### Étape 3 : Merge Request (MR)

- Pousser la branche sur GitLab :

```bash
git push origin feature/login-cas
```

- Créer **une MR** vers `dev`
- Ecrire un bon titre et décrire les changements qu'on a fait dans la description (ou alors faire un .md)
- Review du code
- Tests automatisés (CI/CD) lancés automatiquement

---

### Étape 4 : Merge dans develop

- Après validation, la MR est mergée dans `dev`
- CI/CD exécute des **tests automatisés** pour s’assurer que rien ne casse
- La branche feature peut être supprimée

---

### Étape 5 : Merge dans main / master (production)

- Quand `dev` est stable et prêt à être déployé :

```bash
git checkout main
git merge develop
git tag v1.0.0
git push origin main --tags
```

## Structure générale d’un message de commit

```
<type>(<scope>): <message>
```

- **type** : nature du changement
- **scope** : partie du projet affectée (optionnel mais recommandé)
- **message** : description courte et claire (en anglais ou français selon équipe)

Exemple :

```
feat(auth): ajout du login CAS via JWT
fix(users): correction du CRUD pour les admins
docs(readme): ajout section workflow GitLab
```

---

## Types de commit recommandés

| Type         | Quand l’utiliser                                            | Exemple                                               |
| ------------ | ----------------------------------------------------------- | ----------------------------------------------------- |
| **feat**     | Nouvelle fonctionnalité                                     | `feat(posts): ajout endpoint création post`           |
| **fix**      | Correction de bug                                           | `fix(auth): correction validation ticket CAS`         |
| **docs**     | Documentation                                               | `docs(readme): ajout section CI/CD`                   |
| **style**    | Formatage, indentation, lint, espaces…                      | `style(components): formatage des boutons`            |
| **refactor** | Changement de code sans ajouter de fonctionnalité ou bugfix | `refactor(users): simplification service UserService` |
| **test**     | Ajouter ou modifier des tests                               | `test(auth): ajout test JWT expire`                   |
| **chore**    | Tâches de maintenance, config, scripts                      | `chore(deps): mise à jour packages npm`               |

---

Exemple complet :

```
feat(auth): ajout login CAS

- Ajout du module CAS dans NestJS
- Création du endpoint /auth/callback
- Génération du JWT et stockage dans cookie HTTP-only
```
