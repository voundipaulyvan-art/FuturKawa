# Tests — backend-equateur

Ce document décrit comment exécuter manuellement les tests automatisés du backend Équateur, en complément de leur exécution automatique dans le pipeline Jenkins.

---

## 1. Objectif

| Fichier | Type | Ce qu'il vérifie |
|---|---|---|
| `tests/unit/rules.test.js` | Unitaire | Logique pure de détection d'anomalies (seuils climatiques, péremption des lots) |
| `tests/api/lots.test.js` | Intégration API | Endpoints REST `/api/lots` via `supertest`, avec une vraie connexion PostgreSQL |

---

## 2. Pré-requis

- Node.js installé (`node --version`)
- Docker Desktop démarré
- La stack Docker de l'Équateur active :
  ```bash
  cd backend-equateur
  docker compose up -d
  docker ps --filter "name=equateur"
  ```
  `futurekawa-postgres-equateur` (port `5433`) et `futurekawa-mosquitto-equateur` (port `1883`) doivent être `Up ... (healthy)`.

---

## 3. Variables d'environnement — méthode sans risque

**Ne modifiez jamais le fichier `.env` existant** : il est utilisé par le conteneur `futurekawa-api-equateur` en fonctionnement (`DB_HOST=postgres`, adressage interne Docker). Le modifier, même temporairement, fait courir le risque qu'un redémarrage du conteneur pendant l'édition charge une configuration invalide.

À la place, créez un **second fichier séparé**, `.env.test`, qui ne sera jamais lu par le conteneur :

```env
PAYS=Equateur
DB_HOST=localhost
DB_PORT=5433
DB_NAME=futurekawa_equateur
DB_USER=futurekawa
DB_PASSWORD=futurekawa_password
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_TOPIC_MESURES=futurekawa/equateur/mesures
MQTT_CLIENT_ID=backend-equateur-test
TEMP_IDEALE=31
HUMIDITE_IDEALE=60
TOLERANCE_TEMP=3
TOLERANCE_HUMIDITE=2
MAX_JOURS_STOCKAGE=365
EMAIL_RESPONSABLE=voundipaulyvan@gmail.com
PORT=3002
```

> `DB_HOST=localhost` fonctionne car `docker compose up -d` expose les ports du conteneur sur la machine hôte.

---

## 4. Jeux de données

- Les tests écrivent réellement dans PostgreSQL (aucun mock).
- Le test de création de lot génère un identifiant unique à chaque exécution (`LOT-EQ-TEST-${Date.now()}`), pour pouvoir relancer les tests sans conflit.
- La base initialisée par `db/init.sql` au démarrage du conteneur suffit, aucune préparation manuelle n'est nécessaire.

---

## 5. Commande d'exécution

Depuis `backend-equateur/`, après avoir créé `.env.test` (§3) :

**Windows (CMD) :**
```bash
set DOTENV_CONFIG_PATH=.env.test
npm test
```

**macOS / Linux :**
```bash
DOTENV_CONFIG_PATH=.env.test npm test
```

Une fois les tests terminés, supprimez le fichier temporaire :
```bash
del .env.test
```

---

## 6. Résultats attendus

```
PASS tests/unit/rules.test.js
PASS tests/api/lots.test.js

Test Suites: 2 passed, 2 total
Tests:       19 passed, 19 total
```

Une ligne `[DB] Connecté à PostgreSQL - host: localhost` confirme que le `.env.test` a bien été pris en compte. Une ligne `console.error [LOT] Erreur create : duplicate key...` est normale : c'est le test qui vérifie volontairement le rejet d'un doublon (409 attendu).

---

## 7. Test de la chaîne complète (MQTT → alerte → email)

En complément des tests Jest, la chaîne temps réel peut être validée manuellement de bout en bout :

```bash
docker exec futurekawa-mosquitto-equateur mosquitto_pub -t "futurekawa/equateur/mesures" -m "{\"entrepot_id\":1,\"lot_id\":1,\"temperature\":45.0,\"humidite\":60.0}"
docker logs futurekawa-api-equateur --tail 20
```

Résultat attendu dans les logs :
```
[MQTT] Message reçu : { entrepot_id: 1, lot_id: 1, temperature: 45, humidite: 60 }
[MQTT] Mesure enregistrée (id=...)
[MAILER] Appel du microservice : http://host.docker.internal:4000/api/notify/email
[MAILER] ✅ Alerte transmise au microservice
[MQTT] Alerte qualité créée (id=...)
```
Un email doit arriver dans la boîte `EMAIL_RESPONSABLE` dans les secondes qui suivent.

---

## 8. Dépannage

| Symptôme | Cause | Solution |
|---|---|---|
| `ECONNREFUSED` port 5433 | Conteneur Postgres arrêté | `docker compose up -d` |
| Port bloqué / commande figée | Réservation Windows `winnat` | `net stop winnat` puis `net start winnat` (admin) |
| `Cannot find module 'swagger-jsdoc'` | Dépendance manquante | `npm install` |
