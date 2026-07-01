# Dockerfile pour le microservice d'alerting FutureKawa
FROM node:18-alpine

# Métadonnées
LABEL maintainer="Paul Yvan <voundipaulyvan@gmail.com>"
LABEL description="Microservice d'envoi d'emails pour FutureKawa"

# Définir le répertoire de travail
WORKDIR /app

# Copier les fichiers de dépendances en premier (optimise le cache Docker)
COPY package*.json ./

# Installer les dépendances de production uniquement
RUN npm install --production && npm cache clean --force

# Copier le code source
COPY . .

# Exposer le port du microservice
EXPOSE 4000

# Variables d'environnement par défaut
ENV NODE_ENV=production
ENV ALERTING_PORT=4000

# Health check pour Docker
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:4000/api/health || exit 1

# Démarrer le service
CMD ["node", "test-alerting.js"]