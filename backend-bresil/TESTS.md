# Tests — backend-bresil

Ce document décrit comment exécuter manuellement les tests automatisés du backend Brésil, en complément de leur exécution automatique dans le pipeline Jenkins.

---

## 1. Objectif

| Fichier | Type | Ce qu'il vérifie |
|---|---|---|
| `tests/unit/rules.test.js` | Unitaire | Logique pure de détection d'anomalies (seuils climatiques, péremption des lots) |
| `tests/api/lots.test.js` | Intégration API | Endpoints REST `/api/lots` via `supertest`, avec une vraie connexion PostgreSQL |

---

## 2. Pré-requis

- Node.js installé
- Docker Desktop démarré
- La stack Docker du Brésil active :
  ```bash
  cd backend-bresil
  docker compose up -d
  docker ps --filter "name=bresil"
  ```
  `futurekawa-postgres-bresil` (port `5434`) et `futurekawa-mosquitto-bresil` (port `1884`) doivent être `Up ... (healthy)`.

---

## 3. Variables d'environnement — méthode sans risque

**Ne modifiez jamais le fichier `.env` existant.** Créez un fichier séparé `.env.test` :

```env
PAYS=Bresil
DB_HOST=localhost
DB_PORT=5434
DB_NAME=futurekawa_bresil
DB_USER=futurekawa
DB_PASSWORD=futurekawa_password
MQTT_BROKER_URL=mqtt://localhost:1884
MQTT_TOPIC_MESURES=futurekawa/bresil/mesures
MQTT_CLIENT_ID=backend-bresil-test
TEMP_IDEALE=29
HUMIDITE_IDEALE=55
TOLERANCE_TEMP=3
TOLERANCE_HUMIDITE=2
MAX_JOURS_STOCKAGE=365
EMAIL_RESPONSABLE=voundipaulyvan@gmail.com
PORT=3001
```

---

## 4. Jeux de données

- Tests exécutés contre la vraie base PostgreSQL locale (aucun mock).
- ID de lot généré dynamiquement (`LOT-BR-TEST-${Date.now()}`) pour éviter les conflits entre exécutions successives.
- Aucune préparation manuelle : `db/init.sql` initialise les données de référence au démarrage du conteneur.

---

## 5. Commande d'exécution

Depuis `backend-bresil/` :

**Windows (CMD) :**
```bash
set DOTENV_CONFIG_PATH=.env.test
npm test
```

**macOS / Linux :**
```bash
DOTENV_CONFIG_PATH=.env.test npm test
```

Nettoyage après usage :
```bash
del .env.test
```

---

## 6. Résultats attendus

```
PASS tests/api/lots.test.js
PASS tests/unit/rules.test.js

Test Suites: 2 passed, 2 total
Tests:       19 passed, 19 total
```

`[DB] Connecté à PostgreSQL - host: localhost` confirme la bonne configuration. `console.error [LOT] Erreur create : duplicate key...` est normal (test du rejet de doublon, 409 attendu).

---

## 7. Test de la chaîne complète (MQTT → alerte → email)

```bash
docker exec futurekawa-mosquitto-bresil mosquitto_pub -t "futurekawa/bresil/mesures" -m "{\"entrepot_id\":1,\"lot_id\":1,\"temperature\":45.0,\"humidite\":55.0}"
docker logs futurekawa-api-bresil --tail 20
```

Logs attendus : `[MQTT] Message reçu`, `[MQTT] Mesure enregistrée`, `[MAILER] Appel du microservice`, `[MQTT] Alerte qualité créée`, suivi d'un email reçu.

---

## 8. Dépannage

| Symptôme | Cause | Solution |
|---|---|---|
| `ECONNREFUSED` port 5434 | Conteneur Postgres arrêté | `docker compose up -d` |
| Port bloqué / commande figée | Réservation Windows `winnat` | `net stop winnat` puis `net start winnat` (admin) |
| `npm ci` échoue (lock file) | `package-lock.json` désynchronisé | `npm install` |
