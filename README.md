# FuturKawa — Système de Supervision IoT

> Solution applicative de suivi des stocks et des conditions de stockage des grains de café vert, multi-pays, intégrant un dispositif IoT.
>
> **MSPR Bloc 4 — RNCP35584 — EPSI**

## Démo en ligne

**https://voundipaulyvan-art.github.io/FuturKawa/**

Identifiants : `admin@futurekawa.com` / `admin123`

La démo publique contient uniquement le frontend React. Les backends, PostgreSQL et MQTT y sont remplacés par une API simulée dans le navigateur ([`Frontend/src/demo/demoApi.js`](Frontend/src/demo/demoApi.js)) qui reprend les réponses du backend siège. Les capteurs IoT sont simulés : de nouvelles mesures arrivent toutes les 10 secondes, et une valeur hors seuil déclenche une alerte. Les modifications sont réinitialisées au rechargement de la page.

Pour lancer cette version en local :

```bash
cd Frontend
npm install
VITE_DEMO_MODE=true npm run dev
```

Le déploiement est automatique à chaque push sur `main` (workflow [`.github/workflows/deploy-demo.yml`](.github/workflows/deploy-demo.yml)).

---

##  Équipe

| Membre | Rôle |
|--------|------|
| **Paul Yvan** | Chef de projet · Module IoT · Service Alerting · Backend Colombie |
| **Joyce** | Backend Équateur |
| **Daniel** | Backend Brésil |
| **Ismail & Siata** | Backend Siège |
| **5ème membre** | Frontend React |

---

## Architecture Globale

```
FuturKawa/
├── alerting-service/          ← Service d'alerting IoT (MQTT + Email + API REST)
├── backend-bresil/            ← Backend pays Brésil (Node.js + PostgreSQL + MQTT)
├── backend-equateur/          ← Backend pays Équateur (Node.js + PostgreSQL + MQTT)
├── backend-colombie/          ← Backend pays Colombie (Node.js + PostgreSQL + MQTT)
├── backend-siege/             ← Backend central Siège (agrégation des 3 pays)
├── Frontend/                  ← Interface Web React (Vite)
├── docker-compose.yml         ← Orchestration globale (optionnel)
├── start_futurekawa.bat       ← Script de démarrage automatique (Windows)
└── README.md                  ← Ce fichier
```

### Flux de données

```
ESP8266 (IoT)
    │
    │ MQTT (température + humidité)
    ▼
Broker Mosquitto (local au pays)
    │
    ├──► Backend Pays (Node.js + PostgreSQL)
    │         │ API REST
    │         ▼
    │    Backend Siège (agrégation)
    │         │ API REST
    │         ▼
    │      Frontend React
    │
    └──► Service Alerting
              │
              ├──► Email (Nodemailer)
              └──► Notifications Frontend (polling 8s)
```

---

## Backends Pays

Chaque pays dispose d'un backend indépendant et conteneurisé comprenant :
- Une **API REST** (Node.js + Express)
- Une **base de données SQL** (PostgreSQL 15)
- Un **broker MQTT** (Mosquitto)
- Un **mécanisme d'alerting** (email + règles)

### Ports et URLs

| Service | Port | URL |
|---------|------|-----|
| Backend Siège | 3000 | http://localhost:3000/api |
| Backend Brésil | 3001 | http://localhost:3001/api |
| Backend Équateur | 3002 | http://localhost:3002/api |
| Backend Colombie | 3003 | http://localhost:3003/api |
| Service Alerting | 4000 | http://localhost:4000/api |
| Frontend | 5173 | http://localhost:5173 |

### Swagger (Documentation API)

| Service | Swagger URL |
|---------|-------------|
| Siège | http://localhost:3000/api-docs |
| Brésil | http://localhost:3001/api-docs |
| Équateur | http://localhost:3002/api-docs |
| Colombie | http://localhost:3003/api-docs |

### Seuils IoT par pays

| Pays | Temp. idéale | Tolérance | Humidité idéale | Tolérance |
|------|-------------|-----------|-----------------|-----------|
| Brésil | 29°C | ±3°C | 55% | ±2% |
| Équateur | 31°C | ±3°C | 60% | ±2% |
| Colombie | 26°C | ±3°C | 80% | ±2% |

---

## Installation et Démarrage

### Prérequis

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installé et lancé
- [Node.js 18+](https://nodejs.org/) installé
- [Git](https://git-scm.com/) installé

### 1. Cloner le projet

```bash
git clone https://github.com/voundipaulyvan-art/FuturKawa.git
cd FuturKawa
```

### 2. Démarrage automatique (Windows)

Double-cliquer sur `start_futurekawa.bat` — le script démarre automatiquement tous les services.

### 3. Démarrage manuel

#### Backend Brésil
```bash
cd backend-bresil
docker compose up -d
```

#### Backend Équateur
```bash
cd backend-equateur
# Copier .env.example en .env et configurer
cp .env.example .env
docker compose up -d
```

#### Backend Colombie
```bash
cd backend-colombie
docker compose up -d
```

#### Backend Siège
```bash
cd backend-siege
cp .env.example .env
docker compose up -d
```

#### Service Alerting
```bash
cd alerting-service
# Créer le fichier .env avec vos credentials SMTP
npm install
node test-alerting.js
```

#### Frontend
```bash
cd Frontend
npm install
npm run dev
```

---

## Module IoT

### Matériel

- **Microcontrôleur** : ESP8266 (NodeMCU)
- **Capteur** : DHT11 (température + humidité)
- **Réseau** : WiFi (hotspot iPhone recommandé pour les tests)

### Configuration MQTT

| Paramètre | Valeur |
|-----------|--------|
| Broker | 172.20.10.4:1883 (hotspot) |
| Topic Équateur | futurekawa/equateur/mesure |
| Topic Brésil | futurekawa/bresil/mesure |
| Topic Colombie | futurekawa/colombie/mesure |

### Format du payload MQTT

```json
{
  "pays": "Equateur",
  "temperature": 31.5,
  "humidite": 60.2,
  "statut": "OK"
}
```

---

## Service Alerting

Le service alerting (`alerting-service/test-alerting.js`) est un service Node.js qui :

1. **Écoute** les messages MQTT du broker
2. **Vérifie** les seuils température/humidité
3. **Envoie** un email HTML si anomalie détectée (cooldown 60s)
4. **Stocke** les notifications en mémoire
5. **Expose** une API REST sur le port 4000

### Endpoints Alerting

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | /api/notifications | Liste des notifications |
| GET | /api/notifications/count | Nombre non lues |
| PATCH | /api/notifications/:id/lue | Marquer comme lue |
| GET | /api/sensors | Info capteur ESP8266 |
| POST | /api/sensors/measures | Enregistrer une mesure |
| GET | /api/alerts | Liste des alertes |
| POST | /api/notifications/test | Injecter une notification de test |

### Variables d'environnement (.env)

```env
MQTT_BROKER=mqtt://172.20.10.3:1883
MQTT_TOPIC=futurekawa/equateur/mesure
TEMP_IDEAL=31
TEMP_TOLERANCE=3
HUM_IDEAL=60
HUM_TOLERANCE=2
SMTP_USER=votre@gmail.com
SMTP_PASSWORD=votre_app_password
EMAIL_FROM=FutureKawa Alerting <votre@gmail.com>
EMAIL_TO=destinataire@gmail.com
COOLDOWN_SECONDS=60
ALERTING_PORT=4000
```

---

## Structure Base de Données

Chaque backend pays utilise le même schéma PostgreSQL :

```sql
-- Exploitations caféières
exploitations (id, nom, pays, created_at)

-- Entrepôts
entrepots (id, nom, localisation, exploitation_id, created_at)

-- Lots de café vert
lots (id, id_unique, pays, exploitation_id, entrepot_id,
      date_stockage, statut, qualite, quantite_kg, created_at)

-- Mesures IoT (température + humidité)
mesures (id, entrepot_id, lot_id, temperature, humidite, date_mesure)

-- Alertes qualité et péremption
alertes (id, type, message, niveau, statut, lot_id,
         entrepot_id, email_envoye, created_at, resolved_at)
```

### Accès DBeaver

| Pays | Host | Port | Base | User | Password |
|------|------|------|------|------|----------|
| Équateur | localhost | 5433 | futurekawa_equateur | futurekawa | futurekawa_password |
| Brésil | localhost | 5434 | futurekawa_bresil | futurekawa | futurekawa_password |
| Colombie | localhost | 5435 | futurekawa_colombie | futurekawa | futurekawa_password |

---

## Tests

### Lancer les tests du backend siège

```bash
cd backend-siege
npm test
```

### Lancer les tests d'un backend pays

```bash
cd backend-equateur
npm test
```

### Tester l'API alerting manuellement

```bash
# Injecter une notification de test
curl -X POST http://localhost:4000/api/notifications/test

# Vérifier les notifications
curl http://localhost:4000/api/notifications

# Vérifier la santé du service
curl http://localhost:4000/api/health
```

### Tester un backend pays

```bash
# Lister les lots
curl http://localhost:3003/api/lots

# Santé du service
curl http://localhost:3003/api/health

# Dashboard
curl http://localhost:3003/api/dashboard
```

---

## Dépannage

### Les conteneurs ne démarrent pas

```bash
# Vérifier l'état des conteneurs
docker ps -a

# Voir les logs d'un conteneur
docker logs futurekawa-api-colombie

# Redémarrer tous les conteneurs
docker compose down
docker compose up -d
```

### Conflit de ports

```bash
# Libérer le port 5432 (Windows)
net stop winnat
net start winnat
```

### Service Mosquitto Windows vs Docker

Si Mosquitto Windows tourne déjà sur le port 1883 :
```bash
# Arrêter le service Windows Mosquitto
net stop mosquitto
```

---

## Livrables MSPR

| # | Livrable | Statut |
|---|----------|--------|
| 1 | Backend pays exemple conteneurisé | Équateur + Brésil + Colombie |
| 2 | Backend siège + Frontend Web | Opérationnel |
| 3 | Prototype module IoT | ESP8266 + DHT11 |
| 4 | Documentation technique | En cours |
| 5 | Pipelines CI/CD Jenkins | En cours |
| 6 | Tests manuels | Disponibles |
| 7 | Code source Git | Ce repository |
| 8 | Documentation utilisateur | En cours |
| 9 | Schéma automatisation | En cours |
| 10 | Questionnaire phase 2 | En cours |

---

## Liens Utiles

- **Repository GitHub** : https://github.com/voundipaulyvan-art/FuturKawa
- **Docker Desktop** : https://www.docker.com/products/docker-desktop/
- **Documentation MQTT** : https://mosquitto.org/documentation/
- **Documentation PostgreSQL** : https://www.postgresql.org/docs/

---

*FuturKawa — MSPR Bloc 4 RNCP35584 — EPSI Paris | Juillet 2026*
