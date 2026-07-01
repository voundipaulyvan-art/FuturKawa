# FutureKawa – Backend Équateur

Backend local conteneurisé pour la gestion des stocks et la surveillance
des conditions de stockage des grains de café en Équateur.

---

## Prérequis

- Docker Desktop installé et démarré
- Node.js v18+ (pour les tests uniquement)
- npm v9+

---

## Lancement rapide

```bash
docker compose up --build
```

L'API démarre sur le port **3002**.

---

## Vérifier que tout fonctionne

```bash
curl http://localhost:3002/api/health
```

Réponse attendue :
```json
{
  "success": true,
  "pays": "Equateur",
  "status": "online"
}
```

---

## Routes disponibles

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | /api/health | Santé de l'API |
| GET | /api/lots | Tous les lots (triés FIFO) |
| GET | /api/lots/:id | Un lot par ID |
| GET | /api/lots/statut/:statut | Lots par statut |
| POST | /api/lots | Créer un lot |
| PATCH | /api/lots/:id/statut | Mettre à jour le statut |
| GET | /api/mesures | Toutes les mesures |
| GET | /api/mesures/entrepot/:id | Mesures par entrepôt |
| GET | /api/mesures/lot/:id | Mesures par lot |
| POST | /api/mesures | Enregistrer une mesure |
| GET | /api/alertes | Toutes les alertes |
| GET | /api/alertes/ouvertes | Alertes non résolues |
| PATCH | /api/alertes/:id/resoudre | Résoudre une alerte |
| POST | /api/alertes/verifier-peremption | Vérifier les péremptions |

---

## Seuils de qualité – Équateur

| Paramètre | Valeur idéale | Tolérance | Plage acceptable |
|-----------|---------------|-----------|-----------------|
| Température | 31°C | ±3°C | 28°C – 34°C |
| Humidité | 60% | ±2% | 58% – 62% |
| Péremption | - | - | 365 jours max |

---

## Exemples de tests manuels

### Créer un lot
```bash
curl -X POST http://localhost:3002/api/lots \
  -H "Content-Type: application/json" \
  -d '{"id_unique":"LOT-EQ-2024-001","exploitation_id":1,"entrepot_id":1}'
```

### Enregistrer une mesure conforme
```bash
curl -X POST http://localhost:3002/api/mesures \
  -H "Content-Type: application/json" \
  -d '{"entrepot_id":1,"lot_id":1,"temperature":31,"humidite":60}'
```

### Enregistrer une mesure hors seuils (déclenche une alerte)
```bash
curl -X POST http://localhost:3002/api/mesures \
  -H "Content-Type: application/json" \
  -d '{"entrepot_id":1,"lot_id":1,"temperature":45,"humidite":90}'
```

### Vérifier les péremptions
```bash
curl -X POST http://localhost:3002/api/alertes/verifier-peremption \
  -H "Content-Type: application/json"
```

---

## Lancer les tests

```bash
npm test
```

Résultat attendu : **19 tests passés**
- 11 tests unitaires (logique alertes)
- 8 tests API (routes lots)

---

## Arrêter le projet

```bash
docker compose down
```

Pour supprimer aussi les données :
```bash
docker compose down -v
```

---

## Structure du projet

```
backend-equateur/
├── src/
│   ├── config/       # db.js, country.js
│   ├── routes/       # lot, mesure, alerte
│   ├── controllers/  # lot, mesure, alerte
│   ├── models/       # lot, mesure, alerte
│   ├── mqtt/         # subscriber.js
│   ├── alerting/     # rules.js, mailer.js
│   ├── app.js        # Express (sans serveur)
│   └── server.js     # Démarrage + MQTT + CRON
├── db/
│   └── init.sql      # Schéma PostgreSQL
├── tests/
│   ├── unit/         # rules.test.js
│   └── api/          # lots.test.js
├── docker-compose.yml
├── Dockerfile
├── mosquitto.conf
├── .env.example
└── README.md
```