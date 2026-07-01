# FutureKawa — Backend central siège

Ce backend est l’API REST centrale du projet FutureKawa. Il sert d’intermédiaire entre le frontend web, la base PostgreSQL et les données métier liées aux lots de café, aux mesures de capteurs, aux alertes et aux services.

Le backend expose une API unique pour le siège FutureKawa. Le frontend n’a donc pas besoin de connaître la structure de la base ou les différents pays: il appelle seulement les routes `/api/...`.

## Objectif

Le rôle du backend est de :

- centraliser les lots de café du Brésil, de l’Équateur et de la Colombie ;
- stocker et lire les données dans PostgreSQL ;
- retourner les lots dans l’ordre FIFO, du plus ancien au plus récent ;
- exposer l’historique des mesures de température et d’humidité ;
- gérer les alertes de température, humidité et expiration ;
- fournir les statistiques du tableau de bord ;
- documenter l’API avec Swagger.

## Technologies

| Technologie | Rôle |
|---|---|
| Node.js 20 | Environnement d’exécution JavaScript |
| Express | Framework HTTP pour construire l’API REST |
| PostgreSQL | Base de données relationnelle réelle du projet |
| pg | Driver Node.js pour communiquer avec PostgreSQL |
| dotenv | Chargement des variables d’environnement |
| Helmet | Sécurisation des headers HTTP |
| CORS | Autorisation des appels depuis le frontend |
| Morgan | Logs HTTP en développement |
| Swagger UI | Documentation interactive de l’API |
| Jest / Supertest | Tests automatisés |
| Docker Compose | Lancement du backend et du frontend |

## Architecture

```text
backend-siege/
├── db/
│   └── init.sql                  # Création des tables et données initiales
├── scripts/
│   ├── setup-native-postgres.sh  # Initialisation PostgreSQL natif
│   └── reset-native-postgres-password.sh
├── src/
│   ├── app.js                    # Configuration Express
│   ├── server.js                 # Démarrage du serveur HTTP
│   ├── config/
│   │   ├── env.js                # Variables d’environnement
│   │   ├── database.js           # Pool PostgreSQL
│   │   └── countries.js          # Pays et seuils métier
│   ├── controllers/              # Logique HTTP des routes
│   ├── routes/                   # Déclaration des endpoints Express
│   ├── services/                 # Accès données, agrégation et mocks
│   ├── middlewares/              # Gestion des erreurs et routes inconnues
│   └── swagger/                  # Documentation OpenAPI
├── tests/                        # Tests de l’API
├── Dockerfile
├── package.json
└── README.md
```

Le backend suit une séparation simple :

- `routes` reçoit les URLs et appelle le bon contrôleur ;
- `controllers` valide les paramètres et construit la réponse HTTP ;
- `services` contient l’accès PostgreSQL et la logique métier ;
- `config/database.js` gère la connexion PostgreSQL avec un pool ;
- `middlewares` centralise les erreurs.

## PostgreSQL

Le projet utilise une vraie installation PostgreSQL sur la machine, pas une image PostgreSQL Docker.

La base utilisée est :

```text
futurekawa
```

L’utilisateur utilisé par le backend est :

```text
futurekawa
```

URL de connexion locale :

```text
postgres://futurekawa:futurekawa@localhost:5432/futurekawa
```

Quand le backend tourne dans Docker, il se connecte au PostgreSQL natif de la machine avec :

```text
postgres://futurekawa:futurekawa@host.docker.internal:5432/futurekawa
```

## Tables

Le fichier [db/init.sql](/Users/ismailiraqi/Futurekawa/backend-siege/db/init.sql) crée les tables principales.

### `lots`

Stocke les lots de café.

| Colonne | Description |
|---|---|
| `id` | Identifiant du lot, par exemple `FK-BR-001` |
| `country_key` | Pays technique: `brazil`, `ecuador`, `colombia` |
| `country` | Nom affiché du pays |
| `farm` | Ferme d’origine |
| `warehouse` | Entrepôt de stockage |
| `storage_date` | Date d’entrée en stockage |
| `status` | `Conforme`, `Alerte`, `Périmé` ou `Expédié` |
| `quality` | Qualité du café |
| `quantity_kg` | Quantité en kilogrammes |

### `measures`

Stocke les mesures liées à un lot.

| Colonne | Description |
|---|---|
| `id` | Identifiant technique |
| `lot_id` | Lot concerné |
| `recorded_at` | Date de la mesure |
| `temperature` | Température mesurée |
| `humidity` | Humidité mesurée |

### `alerts`

Stocke les alertes générées par les anomalies.

| Colonne | Description |
|---|---|
| `id` | Identifiant de l’alerte |
| `type` | `temperature`, `humidity` ou `expiration` |
| `country_key` | Pays concerné |
| `lot_id` | Lot concerné |
| `message` | Message affiché |
| `status` | `unresolved` ou `resolved` |
| `created_at` | Date de création |
| `resolved_at` | Date de résolution |

### `mesures_capteurs`

Cette table reproduit le format capteur visible dans pgAdmin avec les colonnes :

```text
id | nom | valeur | date
```

Exemple :

```text
1 | dht22-t1 | 26.7 | 2026-06-13 15:48:50.233
2 | dht22-h1 | 55.1 | 2026-06-13 15:48:50.280
```

Elle permet d’afficher directement les données capteurs comme dans une table brute.

## Variables d’environnement

Créer un fichier `.env` à partir de `.env.example` si besoin.

```env
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
DATA_SOURCE=postgres
DATABASE_URL=postgres://futurekawa:futurekawa@localhost:5432/futurekawa
DATABASE_SSL=false
BRAZIL_API_URL=http://localhost:3001/api
ECUADOR_API_URL=http://localhost:3002/api
COLOMBIA_API_URL=http://localhost:3003/api
USE_MOCK=false
REQUEST_TIMEOUT=5000
```

Modes de données :

| Mode | Configuration | Description |
|---|---|---|
| PostgreSQL | `DATA_SOURCE=postgres` | Mode recommandé, utilise la base réelle |
| Mock | `DATA_SOURCE=mock` ou `USE_MOCK=true` | Données de démonstration pour les tests |
| APIs pays | `DATA_SOURCE=countries` | Agrège les APIs des backends pays |

## Initialiser PostgreSQL

Depuis la racine du projet :

```bash
sh backend-siege/scripts/setup-native-postgres.sh
```

Ce script :

- crée le rôle PostgreSQL `futurekawa` ;
- crée la base `futurekawa` ;
- applique le fichier `db/init.sql` ;
- insère les données initiales ;
- crée la table `mesures_capteurs`.

Si le mot de passe PostgreSQL administrateur est déjà connu :

```bash
POSTGRES_ADMIN_PASSWORD=postgres sh backend-siege/scripts/setup-native-postgres.sh
```

## Lancer le backend seul

Depuis `backend-siege` :

```bash
npm install
npm run dev
```

Lancement standard :

```bash
npm start
```

Le backend démarre sur :

```text
http://localhost:3000
```

Swagger est disponible sur :

```text
http://localhost:3000/api-docs
```

## Lancer tout le projet

Depuis la racine `Futurekawa` :

```bash
docker compose up --build
```

La stack lance :

- le backend Express ;
- le frontend Vite ;
- la connexion vers PostgreSQL natif sur la machine.

Elle ne lance pas PostgreSQL dans Docker.

## Endpoints

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/health` | Vérifie que l’API fonctionne |
| GET | `/api/dashboard` | Retourne les statistiques globales |
| GET | `/api/lots` | Liste les lots en FIFO avec filtres |
| POST | `/api/lots` | Crée un lot dans PostgreSQL |
| GET | `/api/lots/:id` | Retourne le détail d’un lot |
| GET | `/api/lots/:id/measures` | Retourne les mesures d’un lot |
| GET | `/api/measures/sensors` | Retourne la table brute `mesures_capteurs` |
| POST | `/api/measures/sensors` | Ajoute une mesure température/humidité dans `mesures_capteurs` |
| GET | `/api/alerts` | Liste les alertes |
| PATCH | `/api/alerts/:id/resolve` | Marque une alerte comme résolue |
| GET | `/api/services/status` | Retourne l’état des services |
| GET | `/api/settings/thresholds` | Retourne les seuils climatiques |
| GET | `/api/settings/email` | Retourne la configuration email |

Exemples :

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/lots
curl http://localhost:3000/api/lots/FK-BR-001/measures
curl http://localhost:3000/api/measures/sensors
curl http://localhost:3000/api/alerts
```

Envoyer une mesure capteur :

```bash
curl -X POST http://localhost:3000/api/measures/sensors \
  -H "Content-Type: application/json" \
  -d '{
    "temperature": 27.4,
    "humidity": 56.8
  }'
```

Cette route écrit dans plusieurs tables siège :

- `mesures_capteurs` : une ligne `dht22-t1` pour la température et une ligne `dht22-h1` pour l’humidité ;
- `measures` : une mesure liée au `lotId` envoyé ;
- `alerts` : une alerte est créée automatiquement si la température ou l’humidité dépasse les seuils du pays.

Créer un lot :

```bash
curl -X POST http://localhost:3000/api/lots \
  -H "Content-Type: application/json" \
  -d '{
    "id": "FK-BR-006",
    "country": "Brésil",
    "farm": "Fazenda Aurora",
    "warehouse": "Entrepôt Sao Paulo",
    "storageDate": "2026-06-24",
    "quality": "Arabica AA",
    "quantityKg": 1200
  }'
```

## Logique métier

### FIFO

Les lots sont triés par `storage_date` croissante. Le plus ancien apparaît en premier.

Cette logique est utilisée dans :

```text
src/services/aggregationService.js
src/services/postgresService.js
```

### Lots périmés

Un lot est considéré périmé si :

- son statut est `Périmé` ;
- ou sa durée de stockage dépasse 365 jours.

### Alertes

Les alertes ont deux états :

```text
unresolved
resolved
```

La route suivante permet de résoudre une alerte :

```text
PATCH /api/alerts/:id/resolve
```

En mode PostgreSQL, cela met à jour `status` et `resolved_at` dans la table `alerts`.

## Tests

Depuis `backend-siege` :

```bash
npm test
```

Les tests utilisent le mode mock pour rester rapides et indépendants de PostgreSQL.

Ils couvrent :

- la santé de l’API ;
- le dashboard ;
- les lots et leur tri FIFO ;
- le détail d’un lot ;
- les mesures ;
- les alertes ;
- la résolution d’alerte ;
- les services ;
- les paramètres.

## Vérification dans pgAdmin

Dans pgAdmin :

```text
Servers > PostgreSQL 18 > Databases > futurekawa > Schemas > public > Tables
```

Tables attendues :

```text
lots
alerts
measures
mesures_capteurs
```

Pour voir les données capteurs :

```text
mesures_capteurs > clic droit > View/Edit Data > All Rows
```

Les colonnes affichées sont :

```text
id | nom | valeur | date
```
