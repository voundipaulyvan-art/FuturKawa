# FutureKawa

Application de supervision des lots de café vert pour le siège FutureKawa.

Le projet contient :

- un frontend React/Vite dans `Frontend/` ;
- un backend Express dans `backend-siege/` ;
- une base PostgreSQL native installée sur la machine ;
- un `docker-compose.yml` pour lancer frontend et backend.

Le frontend est connecté au backend siège. Les données métier principales ne sont plus seulement mockées : lots, alertes, mesures, capteurs, dashboard, paramètres et services passent par l’API backend et PostgreSQL.

## Architecture

```text
Futurekawa/
├── Frontend/                # Interface React/Vite
├── backend-siege/           # API Express du siège
│   ├── db/init.sql          # Schéma PostgreSQL et données initiales
│   └── scripts/             # Scripts d’initialisation PostgreSQL natif
├── docker-compose.yml       # Lance frontend + backend
└── README.md
```

## Technologies

- React
- Vite
- Node.js
- Express
- PostgreSQL
- Docker Compose
- Swagger
- Jest / Supertest

## Base de données

Le projet utilise PostgreSQL installé sur la machine, pas une image PostgreSQL Docker.

Base :

```text
futurekawa
```

Utilisateur :

```text
futurekawa
```

URL locale :

```text
postgres://futurekawa:futurekawa@localhost:5432/futurekawa
```

Quand le backend tourne dans Docker, il se connecte au PostgreSQL de la machine avec :

```text
postgres://futurekawa:futurekawa@host.docker.internal:5432/futurekawa
```

Tables principales :

- `lots`
- `measures`
- `alerts`
- `mesures_capteurs`

Initialiser PostgreSQL :

```bash
sh backend-siege/scripts/setup-native-postgres.sh
```

## Lancement avec Docker

Depuis la racine :

```bash
docker compose up --build
```

URLs :

- Frontend : http://localhost:5173
- Backend : http://localhost:3000
- Swagger : http://localhost:3000/api-docs
- Health check : http://localhost:3000/api/health

## Lancement manuel

Backend :

```bash
cd backend-siege
npm install
npm run dev
```

Frontend :

```bash
cd Frontend
npm install
npm run dev
```

## Connexion

Authentification de démonstration :

```text
Email: admin@futurekawa.com
Mot de passe: admin123
```

## Fonctionnalités connectées

- Dashboard alimenté par PostgreSQL
- Gestion des lots avec création réelle dans `lots`
- Détail d’un lot avec historique `measures`
- Envoi de mesures capteurs dans `mesures_capteurs`
- Création automatique d’alertes dans `alerts` si les seuils sont dépassés
- Résolution des alertes en base
- Paramètres et état des services via le backend

## Commandes de vérification

Voir les lots :

```bash
curl http://localhost:3000/api/lots
```

Voir les mesures capteurs :

```bash
curl http://localhost:3000/api/measures/sensors
```

Voir les alertes :

```bash
curl http://localhost:3000/api/alerts
```

Vérifier PostgreSQL :

```bash
PGPASSWORD=futurekawa /Library/PostgreSQL/18/bin/psql -h localhost -U futurekawa -d futurekawa
```

Puis :

```sql
\dt
SELECT * FROM lots;
SELECT * FROM measures;
SELECT * FROM alerts;
SELECT * FROM mesures_capteurs;
```

## Tests

Backend :

```bash
cd backend-siege
npm test
```

Frontend :

```bash
cd Frontend
npm run build
```

