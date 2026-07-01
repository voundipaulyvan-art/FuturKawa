const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'FuturKawa - API Backend Equateur',
      version: '1.0.0',
      description: 'API REST du backend pays Equateur - Gestion des lots, mesures et alertes.'
    },
    servers: [{ url: 'http://localhost:3002', description: 'Developpement local' }]
  },
  apis: ['./src/routes/*.js']
};

const specs = swaggerJsdoc(options);

module.exports = { swaggerUi, specs };