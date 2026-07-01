// ============================================
// FutureKawa - Service d'alerting (TEST)
// Prototype tout-en-un pour valider la mécanique
// ============================================

require('dotenv').config();
const mqtt = require('mqtt');
const nodemailer = require('nodemailer');
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

// ============================================
// Connexion PostgreSQL (siège FutureKawa)
// ============================================
const pgPool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Test de connexion au démarrage
pgPool.connect((err, client, release) => {
  if (err) {
    console.error('❌ [POSTGRES] Erreur de connexion :', err.message);
    console.error('   Vérifie DATABASE_URL dans .env et que PostgreSQL tourne');
  } else {
    console.log('✅ [POSTGRES] Connecté à la base futurekawa');
    release();
  }
});
// --- Configuration ---
const config = {
  mqtt: {
    broker: process.env.MQTT_BROKER,
    topic: process.env.MQTT_TOPIC
  },
  seuils: {
    tempIdeal: parseFloat(process.env.TEMP_IDEAL),
    tempTolerance: parseFloat(process.env.TEMP_TOLERANCE),
    humIdeal: parseFloat(process.env.HUM_IDEAL),
    humTolerance: parseFloat(process.env.HUM_TOLERANCE)
  },
  email: {
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASSWORD,
    from: process.env.EMAIL_FROM,
    to: process.env.EMAIL_TO
  },
  cooldownSeconds: parseInt(process.env.COOLDOWN_SECONDS) || 60
};

// --- État (en mémoire) ---
let derniereAlerteEnvoyee = null;
const notifications = [];
let nextId = 1;

// ============================================
// Serveur Express (API pour le frontend)
// ============================================
const app = express();
app.use(cors());
app.use(express.json());

// Endpoint de diagnostic PostgreSQL
app.get('/api/debug/postgres', async (req, res) => {
  try {
    const result = await pgPool.query('SELECT COUNT(*) as total FROM alerts');
    res.json({ 
      ok: true, 
      message: 'PostgreSQL accessible',
      alertes_en_base: result.rows[0].total
    });
  } catch (err) {
    res.status(500).json({ 
      ok: false, 
      error: err.message 
    });
  }
});

// GET /api/notifications — toutes les notifications
app.get('/api/notifications', (req, res) => {
  res.json(notifications);
});

// GET /api/notifications/count — nombre de non lues
app.get('/api/notifications/count', (req, res) => {
  const count = notifications.filter(n => !n.lue).length;
  res.json({ count });
});

// PATCH /api/notifications/:id/lue — marquer comme lue
app.patch('/api/notifications/:id/lue', (req, res) => {
  const id = parseInt(req.params.id);
  const notif = notifications.find(n => n.id === id);
  if (!notif) return res.status(404).json({ error: 'Notification introuvable' });
  notif.lue = true;
  res.json(notif);
});

const PORT = process.env.ALERTING_PORT || 4000;
app.listen(PORT, () => {
  console.log(`🌐 [API] Serveur Express sur http://localhost:${PORT}`);
});

// ============================================
// Configuration Nodemailer (transporteur SMTP)
// ============================================
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: config.email.user,
    pass: config.email.password.replace(/\s/g, '')
  }
});

transporter.verify((err, success) => {
  if (err) {
    console.error('❌ [EMAIL] Configuration SMTP invalide:', err.message);
    console.error('   Vérifie SMTP_USER et SMTP_PASSWORD dans .env');
  } else {
    console.log('✅ [EMAIL] Connexion SMTP Gmail OK');
  }
});

// ============================================
// Fonction : vérifier les seuils
// ============================================
function verifierSeuils(temperature, humidite) {
  const { tempIdeal, tempTolerance, humIdeal, humTolerance } = config.seuils;

  const tempMin = tempIdeal - tempTolerance;
  const tempMax = tempIdeal + tempTolerance;
  const humMin = humIdeal - humTolerance;
  const humMax = humIdeal + humTolerance;

  const tempHorsSeuils = temperature < tempMin || temperature > tempMax;
  const humHorsSeuils = humidite < humMin || humidite > humMax;

  return {
    estEnAlerte: tempHorsSeuils || humHorsSeuils,
    tempHorsSeuils,
    humHorsSeuils,
    plages: { tempMin, tempMax, humMin, humMax }
  };
}

// ============================================
// Fonction : insérer une alerte en BDD PostgreSQL
// ============================================
async function insererAlerteEnBase(typeAlerte, message, lotId = 'FK-EC-001') {
  // Générer un ID unique pour l'alerte
  const alerteId = `ALERT-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

  try {
    await pgPool.query(
      `INSERT INTO alerts (id, type, country_key, country, lot_id, message, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'unresolved', NOW())`,
      [alerteId, typeAlerte, 'ecuador', 'Équateur', lotId, message]
    );
    console.log(`✅ [POSTGRES] Alerte enregistrée en BDD : ${alerteId}`);
    return alerteId;
  } catch (err) {
    console.error('❌ [POSTGRES] Erreur insertion :', err.message);
    return null;
  }
}

// ============================================
// Fonction : vérifier le cooldown
// ============================================
function cooldownEcoule() {
  if (!derniereAlerteEnvoyee) return true;
  const maintenant = Date.now();
  const ecartSecondes = (maintenant - derniereAlerteEnvoyee) / 1000;
  return ecartSecondes >= config.cooldownSeconds;
}

// ============================================
// Fonction : stocker la notification en mémoire
// ============================================
async function stockerNotification(data, analyse) {
  const { plages } = analyse;
  const date = new Date().toLocaleString('fr-FR');

  // Vérifier le cooldown avant de stocker
  if (!cooldownEcoule()) return;

  if (analyse.tempHorsSeuils) {
    const message = `Température ${data.temperature}°C hors plage acceptable [${plages.tempMin}°C - ${plages.tempMax}°C]`;
    
    // En mémoire (pour l'API locale rapide)
    notifications.unshift({
      id: nextId++,
      type: 'température',
      country: data.pays,
      message,
      date,
      lue: false,
      status: 'Non résolue'
    });

    // En BDD PostgreSQL (persistance long terme + partage avec backend siège)
    await insererAlerteEnBase('temperature', message);
  }

  if (analyse.humHorsSeuils) {
    const message = `Humidité ${data.humidite}% hors plage acceptable [${plages.humMin}% - ${plages.humMax}%]`;
    
    // En mémoire
    notifications.unshift({
      id: nextId++,
      type: 'humidité',
      country: data.pays,
      message,
      date,
      lue: false,
      status: 'Non résolue'
    });

    // En BDD
    await insererAlerteEnBase('humidity', message);
  }

  console.log(`📬 [NOTIF] ${notifications.length} notification(s) en mémoire + persisté en BDD`);
}
// ============================================
// Fonction : construire l'email HTML
// ============================================
function construireEmailHTML(data, analyse) {
  const { plages } = analyse;
  const tempStatus = analyse.tempHorsSeuils ? '❌' : '✅';
  const humStatus = analyse.humHorsSeuils ? '❌' : '✅';
  const dateAlerte = new Date().toLocaleString('fr-FR');

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
      <h2 style="color: #C62828;">🚨 Alerte FutureKawa</h2>
      <p>Une dérive des conditions de stockage a été détectée :</p>
      
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr style="background: #F5F5F5;">
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>📍 Pays</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">${data.pays}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>🌡️ Température</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">
            ${data.temperature}°C ${tempStatus}
            <br><small>Attendu : ${plages.tempMin}°C - ${plages.tempMax}°C</small>
          </td>
        </tr>
        <tr style="background: #F5F5F5;">
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>💧 Humidité</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">
            ${data.humidite}% ${humStatus}
            <br><small>Attendu : ${plages.humMin}% - ${plages.humMax}%</small>
          </td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>🚦 Statut</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;"><strong style="color: #C62828;">${data.statut}</strong></td>
        </tr>
        <tr style="background: #F5F5F5;">
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>⏰ Détectée le</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">${dateAlerte}</td>
        </tr>
      </table>
      
      <p style="color: #666;">Veuillez vérifier les conditions de l'entrepôt rapidement.</p>
      
      <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
      <p style="color: #999; font-size: 12px;">
        Cet email est généré automatiquement par le système d'alerte FutureKawa IoT.<br>
        Ne pas répondre à cet email.
      </p>
    </div>
  `;
}

// ============================================
// Fonction : envoyer l'email d'alerte
// ============================================
async function envoyerEmailAlerte(data, analyse) {
  if (!cooldownEcoule()) {
    const reste = config.cooldownSeconds - ((Date.now() - derniereAlerteEnvoyee) / 1000);
    console.log(`⏸️  [COOLDOWN] Email non envoyé (encore ${reste.toFixed(0)}s avant prochain envoi)`);
    return;
  }

  const sujet = `🚨 [FutureKawa] Alerte conditions - ${data.pays}`;
  const html = construireEmailHTML(data, analyse);

  try {
    const info = await transporter.sendMail({
      from: config.email.from,
      to: config.email.to,
      subject: sujet,
      html: html
    });

    derniereAlerteEnvoyee = Date.now();
    console.log(`✅ [EMAIL] Envoyé à ${config.email.to} (ID: ${info.messageId})`);
  } catch (err) {
    console.error('❌ [EMAIL] Erreur d\'envoi:', err.message);
  }
}

// ============================================
// Connexion MQTT et écoute
// ============================================
console.log('🚀 Démarrage du service d\'alerting...');
console.log(`📡 Broker : ${config.mqtt.broker}`);
console.log(`📋 Topic  : ${config.mqtt.topic}`);
console.log(`✉️  Email cible : ${config.email.to}`);
console.log(`⏱️  Cooldown : ${config.cooldownSeconds} secondes`);
console.log('---');

const client = mqtt.connect(config.mqtt.broker, { reconnectPeriod: 0 });

client.on('connect', () => {
  console.log('✅ [MQTT] Connecté au broker');
  client.subscribe(config.mqtt.topic, (err) => {
    if (err) {
      console.error('❌ [MQTT] Erreur abonnement:', err);
    } else {
      console.log(`✅ [MQTT] Abonné à ${config.mqtt.topic}`);
      console.log('🎯 En attente des mesures...\n');
    }
  });
});

client.on('error', (err) => {
  console.error('❌ [MQTT] Erreur:', err.message);
});

client.on('message', async (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    console.log(`📥 [MQTT] ${data.pays} | T°: ${data.temperature}°C | Hum: ${data.humidite}% | Statut: ${data.statut}`);

    const analyse = verifierSeuils(data.temperature, data.humidite);

    if (analyse.estEnAlerte) {
      console.log(`🚨 [ALERTE] Conditions hors seuils détectées !`);
      stockerNotification(data, analyse);   // ← stocké EN MÉMOIRE (frontend)
      await envoyerEmailAlerte(data, analyse); // ← envoi EMAIL (cooldown)
    }
  } catch (err) {
    console.error('❌ [MESSAGE] Erreur parsing:', err.message);
  }
});

// Gestion arrêt propre (Ctrl+C)
process.on('SIGINT', () => {
  console.log('\n👋 Arrêt du service...');
  client.end();
  process.exit(0);
});

// ENDPOINT DE TEST (à retirer en prod)
app.post('/api/notifications/test', (req, res) => {
  notifications.unshift({
    id: nextId++,
    type: 'température',
    country: 'Équateur',
    message: 'Test — Température 99°C hors plage acceptable [28°C - 34°C]',
    date: new Date().toLocaleString('fr-FR'),
    lue: false,
    status: 'Non résolue'
  });
  res.json({ ok: true, total: notifications.length });
});

// GET /api/sensors — liste des capteurs
app.get('/api/sensors', (req, res) => {
  res.json([
    {
      id: 'ESP8266-EC-001',
      pays: 'Equateur',
      entrepot: 'Entrepôt Quito',
      statut: 'connecté',
      dernieresMesures: {
        temperature: null,
        humidite: null,
        date: null
      }
    }
  ]);
});

// POST /api/sensors/measures — recevoir une mesure
app.post('/api/sensors/measures', (req, res) => {
  const { temperature, humidite, pays, statut } = req.body;

  if (!temperature || !humidite) {
    return res.status(400).json({ error: 'temperature et humidite sont requis' });
  }

  const mesure = {
    id: Date.now(),
    temperature,
    humidite,
    pays: pays || 'Equateur',
    statut: statut || 'OK',
    date: new Date().toLocaleString('fr-FR')
  };

  console.log(`📡 [API] Mesure reçue via REST : T°${temperature}°C | Hum: ${humidite}%`);

  // Vérifier les seuils et alerter si nécessaire
  const analyse = verifierSeuils(temperature, humidite);
  if (analyse.estEnAlerte) {
    stockerNotification(mesure, analyse);
    envoyerEmailAlerte(mesure, analyse);
  }

  res.json({ ok: true, mesure });
});

// GET /api/alerts — liste des alertes
app.get('/api/alerts', (req, res) => {
  // On retourne les notifications existantes + les alertes mockées
  const alertes = notifications.map(n => ({
    id: n.id,
    type: n.type,
    message: n.message,
    country: n.country,
    date: n.date,
    statut: n.status,
    lotId: null
  }));

  res.json(alertes);
});

// PATCH /api/alerts/:id/resolve — résoudre une alerte
app.patch('/api/alerts/:id/resolve', (req, res) => {
  const id = parseInt(req.params.id);
  const notif = notifications.find(n => n.id === id);
  if (!notif) return res.status(404).json({ error: 'Alerte introuvable' });
  notif.status = 'Résolue';
  notif.lue = true;
  res.json({ ok: true, alerte: notif });
});