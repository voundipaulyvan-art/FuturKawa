// ============================================
// FutureKawa - Microservice d'envoi d'emails
// Reçoit les alertes des backends pays
// et envoie un email formaté via Gmail SMTP
// ============================================

require('dotenv').config();
const nodemailer = require('nodemailer');
const express = require('express');
const cors = require('cors');

// --- Configuration ---
const PORT = process.env.ALERTING_PORT || 4000;
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASSWORD = process.env.SMTP_PASSWORD;
const EMAIL_FROM = process.env.EMAIL_FROM || `"FutureKawa Alerting" <${SMTP_USER}>`;
const COOLDOWN_SECONDS = parseInt(process.env.COOLDOWN_SECONDS) || 60;

// --- État (cooldown anti-spam) ---
const dernierEnvoi = {};  // clé : pays+type, valeur : timestamp

// ============================================
// Configuration Nodemailer (Gmail SMTP)
// ============================================
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASSWORD ? SMTP_PASSWORD.replace(/\s/g, '') : ''
  }
});

transporter.verify((err, success) => {
  if (err) {
    console.error('❌ [EMAIL] Configuration SMTP invalide:', err.message);
  } else {
    console.log('✅ [EMAIL] Connexion SMTP Gmail OK');
  }
});

// ============================================
// Fonction : vérifier le cooldown
// ============================================
function cooldownEcoule(cle) {
  if (!dernierEnvoi[cle]) return true;
  const ecartSecondes = (Date.now() - dernierEnvoi[cle]) / 1000;
  return ecartSecondes >= COOLDOWN_SECONDS;
}

// ============================================
// Fonction : construire l'email HTML
// ============================================
function construireEmailHTML({ pays, sujet, message, type, date }) {
  const emoji = type === 'peremption' ? '⏰' : '🌡️';
  const typeLabel = type === 'peremption' ? 'Péremption de lot' : 'Conditions de stockage';
  const couleur = type === 'peremption' ? '#FF9800' : '#C62828';
  const dateFormatee = new Date(date).toLocaleString('fr-FR');

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px; background: #fafafa;">
      <h2 style="color: ${couleur};">${emoji} Alerte FutureKawa</h2>
      <p style="font-size: 16px; color: #333;">
        Une alerte a été déclenchée sur le système de supervision FutureKawa.
      </p>

      <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background: white;">
        <tr style="background: #F5F5F5;">
          <td style="padding: 12px; border: 1px solid #ddd; width: 30%;"><strong>📍 Pays</strong></td>
          <td style="padding: 12px; border: 1px solid #ddd;">${pays}</td>
        </tr>
        <tr>
          <td style="padding: 12px; border: 1px solid #ddd;"><strong>📋 Type</strong></td>
          <td style="padding: 12px; border: 1px solid #ddd;">${typeLabel}</td>
        </tr>
        <tr style="background: #F5F5F5;">
          <td style="padding: 12px; border: 1px solid #ddd;"><strong>📝 Sujet</strong></td>
          <td style="padding: 12px; border: 1px solid #ddd;">${sujet}</td>
        </tr>
        <tr>
          <td style="padding: 12px; border: 1px solid #ddd;"><strong>💬 Message</strong></td>
          <td style="padding: 12px; border: 1px solid #ddd;">${message}</td>
        </tr>
        <tr style="background: #F5F5F5;">
          <td style="padding: 12px; border: 1px solid #ddd;"><strong>⏰ Détectée le</strong></td>
          <td style="padding: 12px; border: 1px solid #ddd;">${dateFormatee}</td>
        </tr>
      </table>

      <p style="color: #666;">
        Veuillez vérifier les conditions de l'entrepôt rapidement et résoudre l'alerte 
        dans le dashboard de supervision.
      </p>

      <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
      <p style="color: #999; font-size: 12px;">
        Cet email est généré automatiquement par le microservice d'alerting FutureKawa.<br>
        Pays : <strong>${pays}</strong> | Date : <strong>${dateFormatee}</strong>
      </p>
    </div>
  `;
}

// ============================================
// Serveur Express
// ============================================
const app = express();
app.use(cors());
app.use(express.json());

// ============================================
// Endpoint principal : POST /api/notify/email
// Appelé par les backends pays pour envoyer une alerte
// ============================================
app.post('/api/notify/email', async (req, res) => {
  const { pays, sujet, message, type, emailDestinataire, date } = req.body;

  // Validation
  if (!pays || !sujet || !message || !emailDestinataire) {
    return res.status(400).json({
      success: false,
      error: 'Champs requis manquants : pays, sujet, message, emailDestinataire'
    });
  }

  console.log(`📥 [NOTIFY] Demande d'envoi - Pays: ${pays}, Type: ${type}, Destinataire: ${emailDestinataire}`);

  // Vérifier le cooldown (par pays + type pour éviter le spam)
  const cooldownKey = `${pays}-${type}`;
  if (!cooldownEcoule(cooldownKey)) {
    const reste = COOLDOWN_SECONDS - ((Date.now() - dernierEnvoi[cooldownKey]) / 1000);
    console.log(`⏸️  [COOLDOWN] Email non envoyé (reste ${reste.toFixed(0)}s)`);
    return res.json({
      success: true,
      sent: false,
      reason: 'cooldown',
      remainingSeconds: Math.ceil(reste)
    });
  }

  // Construire et envoyer l'email
  try {
    const html = construireEmailHTML({ pays, sujet, message, type, date });
    const sujetEmail = `🚨 [FutureKawa ${pays}] ${sujet}`;

    const info = await transporter.sendMail({
      from: EMAIL_FROM,
      to: emailDestinataire,
      subject: sujetEmail,
      html: html
    });

    dernierEnvoi[cooldownKey] = Date.now();
    console.log(`✅ [EMAIL] Envoyé à ${emailDestinataire} (id: ${info.messageId})`);

    res.json({
      success: true,
      sent: true,
      messageId: info.messageId,
      destinataire: emailDestinataire
    });

  } catch (err) {
    console.error('❌ [EMAIL] Erreur envoi:', err.message);
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ============================================
// Endpoint de santé
// ============================================
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'FutureKawa Alerting Microservice',
    status: 'online',
    smtp: SMTP_USER ? 'configured' : 'not configured',
    cooldown: `${COOLDOWN_SECONDS}s`
  });
});

// ============================================
// Démarrage du serveur
// ============================================
app.listen(PORT, () => {
  console.log('🚀 ============================================');
  console.log(`🌐 [API] Microservice d'alerting sur http://localhost:${PORT}`);
  console.log(`📧 [EMAIL] Compte SMTP : ${SMTP_USER}`);
  console.log(`⏱️  [COOLDOWN] : ${COOLDOWN_SECONDS} secondes par (pays + type)`);
  console.log('🚀 ============================================');
  console.log('   Endpoints disponibles :');
  console.log('   - POST /api/notify/email');
  console.log('   - GET  /api/health');
  console.log('🚀 ============================================');
});

// Gestion arrêt propre (Ctrl+C)
process.on('SIGINT', () => {
  console.log('\n👋 Arrêt du microservice...');
  process.exit(0);
});