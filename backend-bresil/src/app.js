// src/app.js
const express      = require('express');
const cors         = require('cors');
const lotRoutes    = require('./routes/lot.routes');
const mesureRoutes = require('./routes/mesure.routes');
const alerteRoutes = require('./routes/alerte.routes');
const country      = require('./config/country');

const { swaggerUi, specs } = require('./swagger');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/lots',    lotRoutes);
app.use('/api/mesures', mesureRoutes);
app.use('/api/alertes', alerteRoutes);
app.use('/api/alerts',  alerteRoutes);  // ⭐ alias pour le backend siège

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    pays:    country.pays,
    status:  'online',
    date:    new Date().toISOString(),
  });
});

module.exports = app;

