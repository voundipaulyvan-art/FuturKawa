const errorResponse = {
  description: 'Erreur',
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/Error' }
    }
  }
};

export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'FutureKawa - API Backend Siège',
    version: '1.0.0',
    description: 'API REST centrale de consolidation des données Brésil, Équateur et Colombie.'
  },
  servers: [{ url: 'http://localhost:3000', description: 'Développement local' }],
  tags: [
    { name: 'Health' }, { name: 'Dashboard' }, { name: 'Lots' },
    { name: 'Measures' }, { name: 'Alerts' }, { name: 'Services' }, { name: 'Settings' }
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'], summary: 'Vérifie la santé de l’API siège',
        responses: { 200: { description: 'API opérationnelle', content: { 'application/json': { example: { status: 'ok', service: 'backend-siege', timestamp: '2026-06-22T10:00:00.000Z' } } } } }
      }
    },
    '/api/dashboard': {
      get: {
        tags: ['Dashboard'], summary: 'Retourne les indicateurs consolidés',
        responses: { 200: { description: 'Dashboard consolidé', content: { 'application/json': { schema: { type: 'object' }, example: { totalLots: 5, activeAlerts: 4, connectedCountries: 3, expiredLots: 1, countryStatus: [], recentAlerts: [], lastUpdated: '2026-06-22T10:00:00.000Z' } } } }, 500: errorResponse }
      }
    },
    '/api/lots': {
      get: {
        tags: ['Lots'], summary: 'Liste les lots consolidés triés selon FIFO',
        parameters: [
          { name: 'country', in: 'query', schema: { type: 'string', enum: ['brazil', 'ecuador', 'colombia'] } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['Conforme', 'Alerte', 'Périmé', 'Expédié'] } },
          { name: 'search', in: 'query', schema: { type: 'string' } }
        ],
        responses: { 200: { description: 'Lots et état de leurs sources', content: { 'application/json': { schema: { type: 'object', properties: { total: { type: 'integer' }, data: { type: 'array', items: { $ref: '#/components/schemas/Lot' } }, sources: { type: 'array', items: { type: 'object' } } } } } } }, 400: errorResponse, 500: errorResponse }
      }
    },
    '/api/lots/{id}': {
      get: {
        tags: ['Lots'], summary: 'Retourne le détail d’un lot',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'FK-BR-001' }],
        responses: { 200: { description: 'Lot trouvé', content: { 'application/json': { schema: { $ref: '#/components/schemas/Lot' } } } }, 404: { description: 'Lot non trouvé', content: { 'application/json': { example: { message: 'Lot non trouvé' } } } }, 500: errorResponse }
      }
    },
    '/api/lots/{id}/measures': {
      get: {
        tags: ['Measures'], summary: 'Retourne l’historique Chart.js d’un lot',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Mesures chronologiques', content: { 'application/json': { example: { lotId: 'FK-BR-001', data: [{ timestamp: '2026-06-12T10:00:00Z', temperature: 29.5, humidity: 55.2 }] } } } }, 404: errorResponse, 500: errorResponse }
      }
    },
    '/api/alerts': {
      get: {
        tags: ['Alerts'], summary: 'Liste les alertes consolidées',
        parameters: [
          { name: 'country', in: 'query', schema: { type: 'string', enum: ['brazil', 'ecuador', 'colombia'] } },
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['temperature', 'humidity', 'expiration'] } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['unresolved', 'resolved'] } },
          { name: 'search', in: 'query', schema: { type: 'string' } }
        ],
        responses: { 200: { description: 'Alertes filtrées', content: { 'application/json': { schema: { type: 'object', properties: { total: { type: 'integer' }, data: { type: 'array', items: { $ref: '#/components/schemas/Alert' } } } } } } }, 400: errorResponse, 500: errorResponse }
      }
    },
    '/api/alerts/{id}/resolve': {
      patch: {
        tags: ['Alerts'], summary: 'Résout une alerte',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Alerte résolue', content: { 'application/json': { example: { message: 'Alerte résolue avec succès', alert: { id: 'ALT-BR-001', status: 'resolved' } } } } }, 404: errorResponse, 500: errorResponse }
      }
    },
    '/api/services/status': {
      get: {
        tags: ['Services'], summary: 'Retourne la disponibilité des services',
        responses: { 200: { description: 'État des services', content: { 'application/json': { example: { services: [{ name: 'Backend Siège', status: 'online', url: 'http://localhost:3000/api' }] } } } }, 500: errorResponse }
      }
    },
    '/api/settings/thresholds': {
      get: {
        tags: ['Settings'], summary: 'Retourne les seuils climatiques par pays',
        responses: { 200: { description: 'Seuils et plages calculées', content: { 'application/json': { schema: { type: 'object' } } } } }
      }
    },
    '/api/settings/email': {
      get: {
        tags: ['Settings'], summary: 'Retourne la configuration des notifications email',
        responses: { 200: { description: 'Configuration SMTP', content: { 'application/json': { example: { smtpServer: 'smtp.futurekawa.com', port: 587, tls: true, frequency: 'Toutes les 5 minutes' } } } } }
      }
    }
  },
  components: {
    schemas: {
      Lot: {
        type: 'object',
        required: ['id', 'countryKey', 'storageDate', 'status'],
        properties: {
          id: { type: 'string', example: 'FK-BR-001' },
          countryKey: { type: 'string', example: 'brazil' },
          country: { type: 'string', example: 'Brésil' },
          farm: { type: 'string' },
          warehouse: { type: 'string' },
          storageDate: { type: 'string', format: 'date' },
          status: { type: 'string' },
          quality: { type: 'string' },
          quantityKg: { type: 'number' }
        }
      },
      Alert: {
        type: 'object',
        properties: {
          id: { type: 'string' }, type: { type: 'string' }, countryKey: { type: 'string' },
          lotId: { type: 'string' }, message: { type: 'string' }, status: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' }
        }
      },
      Error: {
        type: 'object',
        properties: { message: { type: 'string' } }
      }
    }
  }
};
