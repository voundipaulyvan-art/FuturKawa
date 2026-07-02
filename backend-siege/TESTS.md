# Tests — backend-siege

Ce document décrit comment exécuter manuellement les tests automatisés du backend Siège (BFF, agrégation multi-pays).

---

## 1. Objectif

| Fichier | Ce qu'il vérifie |
|---|---|
| `tests/lots.test.js` | Agrégation et consultation des lots multi-pays |
| `tests/services.test.js` | Statut de connectivité des backends pays |
| `tests/alerts.test.js` | Agrégation des alertes remontées par les 3 pays |
| `tests/health.test.js` | Endpoint de santé de l'API |
| `tests/dashboard.test.js` | Données consolidées du tableau de bord |

---

## 2. Pré-requis

- Node.js installé
- **Aucun conteneur Docker requis** : les tests s'exécutent en mode mock (`DATA_SOURCE=mock`), sans dépendance aux backends pays réels.

---

## 3. Variables d'environnement

Aucun fichier `.env` n'est nécessaire. La variable `DATA_SOURCE=mock` doit être définie avant de lancer les tests (voir §5).

---

## 4. Jeux de données

Données mockées, intégrées au code de test. Aucune préparation nécessaire.

---

## 5. Commande d'exécution

Depuis `backend-siege/` :

**Windows (CMD)** — le script npm `test` utilise une syntaxe Unix (`VAR=val commande`) qui ne fonctionne pas nativement sous CMD. Définir les variables séparément puis appeler `jest` directement :
```bash
set NODE_ENV=test
set USE_MOCK=true
set NODE_OPTIONS=--experimental-vm-modules
set DATA_SOURCE=mock
npx jest --runInBand
```

**macOS / Linux / Git Bash** — le script npm standard fonctionne directement :
```bash
DATA_SOURCE=mock npm test
```

---

## 6. Résultats attendus

```
PASS tests/lots.test.js
PASS tests/alerts.test.js
PASS tests/health.test.js
PASS tests/dashboard.test.js
PASS tests/services.test.js

Test Suites: 5 passed, 5 total
Tests:       14 passed, 14 total
```

---

## 7. Dépannage

| Symptôme | Cause | Solution |
|---|---|---|
| `'NODE_ENV' n'est pas reconnu` (Windows) | Syntaxe `VAR=val cmd` incompatible avec CMD | Utiliser la version Windows du §5 (`set` + `npx jest`) |
| Tests tentent de joindre un vrai backend pays | `DATA_SOURCE=mock` non pris en compte | Vérifier que la variable est bien définie avant `npx jest` |
| Avertissement `EBADENGINE` | `package.json` déclare `engines.node >= 20` | Sans impact connu sur l'exécution ; peut être ignoré |
