# Dockerfile – Backend Équateur
FROM node:22-alpine

# Dossier de travail dans le conteneur
WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm install --production

# Copier tout le code source
COPY . .

# Port exposé
EXPOSE 3002

# Démarrer l'application
CMD ["node", "src/server.js"]