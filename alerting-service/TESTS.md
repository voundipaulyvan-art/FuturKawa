# Tests — alerting-service

`alerting-service` ne dispose pas de suite de tests automatisés Jest. Ce document décrit une **procédure de test manuel**, en deux volets : le service isolé, puis la chaîne complète temps réel.

---

## 1. Architecture réelle du service (important)

Contrairement à une première documentation interne, `alerting-service` **n'écoute pas directement MQTT**. L'écoute MQTT en temps réel est assurée par chaque backend pays (`src/mqtt/subscriber.js`), qui détecte l'anomalie lui-même puis délègue uniquement l'envoi d'email à `alerting-service` via un appel HTTP.

```
Capteur IoT → MQTT → backend-<pays>/src/mqtt/subscriber.js
                         │
                         ├─ persiste la mesure (PostgreSQL)
                         ├─ vérifie les seuils (rules.js)
                         └─ si alerte → mailer.js → POST http://alerting-service:4000/api/notify/email
                                                          │
                                                          └─ alerting-service envoie l'email (SMTP)
```

`alerting-service` n'expose que **deux routes réelles** :
- `GET /api/health`
- `POST /api/notify/email`

---

## 2. Pré-requis

- Docker Desktop démarré, `alerting-service` en cours d'exécution :
  ```bash
  docker ps --filter "name=alerting"
  ```
  `futurekawa-alerting` doit être `Up ... (healthy)` sur le port `4000`.
- Pour le test de chaîne complète (§5) : le broker MQTT d'au moins un pays actif.

---

## 3. Variables d'environnement

Déjà configurées dans le conteneur (`.env` de `alerting-service/`) : `MQTT_BROKER` (non utilisée en pratique, héritage), `SMTP_USER`, `SMTP_PASSWORD`, `ALERTING_PORT=4000`.

---

## 4. Test isolé du service (sans passer par MQTT)

**Étape 1 — Vérifier la santé du service :**
```bash
curl http://localhost:4000/api/health
```
Résultat attendu :
```json
{"success":true,"service":"FutureKawa Alerting Microservice","status":"online","smtp":"configured","cooldown":"60s"}
```

**Étape 2 — Déclencher un envoi d'email directement via l'API :**
```bash
curl -X POST http://localhost:4000/api/notify/email -H "Content-Type: application/json" -d "{\"pays\":\"Equateur\",\"sujet\":\"Test alerte manuelle\",\"message\":\"Temperature hors seuil : 45C\",\"type\":\"qualite\",\"emailDestinataire\":\"voundipaulyvan@gmail.com\",\"date\":\"2026-07-02T22:00:00Z\"}"
```
Résultat attendu :
```json
{"success":true,"sent":true,"messageId":"<...@gmail.com>","destinataire":"voundipaulyvan@gmail.com"}
```
Un email doit être reçu dans la boîte indiquée dans les secondes qui suivent.

---

## 5. Test de la chaîne complète (recommandé — preuve end-to-end)

Ce test valide le vrai flux temps réel, du capteur IoT jusqu'à l'email, via un backend pays (exemple : Équateur).

**Étape 1 — Publier une mesure hors seuil sur le broker du pays :**
```bash
docker exec futurekawa-mosquitto-equateur mosquitto_pub -t "futurekawa/equateur/mesures" -m "{\"entrepot_id\":1,\"lot_id\":1,\"temperature\":45.0,\"humidite\":60.0}"
```

**Étape 2 — Vérifier les logs du backend pays (traite le message et appelle alerting-service) :**
```bash
docker logs futurekawa-api-equateur --tail 20
```
Logs attendus :
```
[MQTT] Message reçu : { entrepot_id: 1, lot_id: 1, temperature: 45, humidite: 60 }
[MQTT] Mesure enregistrée (id=...)
[MAILER] Appel du microservice : http://host.docker.internal:4000/api/notify/email
[MAILER] ✅ Alerte transmise au microservice (id: <...@gmail.com>)
[MQTT] Alerte qualité créée (id=...)
```

**Étape 3 — Confirmer la réception de l'email.**

---

## 6. Résultats attendus (résumé)

| Test | Résultat attendu | Délai |
|---|---|---|
| Health check | HTTP 200, `status: online` | Immédiat |
| POST direct `/api/notify/email` | `sent: true` + email reçu | < 5 s |
| Chaîne complète (MQTT → email) | Mesure en base + alerte créée + email reçu | < 5 s |

Si vous relancez un envoi dans les 60 secondes suivant le précédent (même pays, même type d'alerte), aucun second email ne doit être envoyé — c'est le mécanisme de cooldown anti-spam, pas un dysfonctionnement.

---

## 7. Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| `Cannot GET /api/notifications` | Route inexistante dans la version actuelle du service | Utiliser `/api/notify/email` (POST) et `/api/health` (GET) — les seules routes réelles |
| Rien dans les logs après publication MQTT | Mauvais topic (`.../mesure` au lieu de `.../mesures`) | Vérifier le topic exact : `futurekawa/<pays>/mesures` (avec un "s") |
| Pas d'email reçu | Mot de passe d'application Gmail invalide/expiré | Régénérer un mot de passe d'application Google |
