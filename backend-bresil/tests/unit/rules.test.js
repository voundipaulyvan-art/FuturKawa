// tests/unit/rules.test.js
const { verifierSeuils, verifierPeremption } = require('../../src/alerting/rules');

// ============================================================
// Tests de verifierSeuils
// ============================================================
describe('verifierSeuils', () => {

  test('doit retourner alerte=false si conditions conformes', () => {
    const result = verifierSeuils(31, 60);
    expect(result.alerte).toBe(false);
    expect(result.message).toBe('Conditions conformes');
  });

  test('doit retourner alerte=true si température trop haute', () => {
    const result = verifierSeuils(45, 60);
    expect(result.alerte).toBe(true);
    expect(result.message).toContain('Température');
  });

  test('doit retourner alerte=true si température trop basse', () => {
    const result = verifierSeuils(20, 60);
    expect(result.alerte).toBe(true);
    expect(result.message).toContain('Température');
  });

  test('doit retourner alerte=true si humidité trop haute', () => {
    const result = verifierSeuils(31, 90);
    expect(result.alerte).toBe(true);
    expect(result.message).toContain('Humidité');
  });

  test('doit retourner alerte=true si humidité trop basse', () => {
    const result = verifierSeuils(31, 40);
    expect(result.alerte).toBe(true);
    expect(result.message).toContain('Humidité');
  });

  test('doit retourner alerte=true si température ET humidité hors plage', () => {
    const result = verifierSeuils(45, 90);
    expect(result.alerte).toBe(true);
    expect(result.message).toContain('Température');
    expect(result.message).toContain('Humidité');
  });

  test('doit accepter les valeurs limites de tolérance', () => {
    // Équateur : 31°C ±3 → [28, 34] / 60% ±2 → [58, 62]
    expect(verifierSeuils(28, 58).alerte).toBe(false); // limite basse
    expect(verifierSeuils(34, 62).alerte).toBe(false); // limite haute
  });

});

// ============================================================
// Tests de verifierPeremption
// ============================================================
describe('verifierPeremption', () => {

  test('doit retourner alerte=false si lot récent', () => {
    const dateRecente = new Date();
    dateRecente.setDate(dateRecente.getDate() - 10); // il y a 10 jours
    const result = verifierPeremption(dateRecente);
    expect(result.alerte).toBe(false);
    expect(result.joursEcoules).toBe(10);
  });

  test('doit retourner alerte=true si lot périmé', () => {
    const dateAncienne = new Date();
    dateAncienne.setDate(dateAncienne.getDate() - 370); // il y a 370 jours
    const result = verifierPeremption(dateAncienne);
    expect(result.alerte).toBe(true);
    expect(result.joursEcoules).toBe(370);
  });

  test('doit retourner alerte=false si lot exactement à 365 jours', () => {
    const date365 = new Date();
    date365.setDate(date365.getDate() - 365);
    const result = verifierPeremption(date365);
    expect(result.alerte).toBe(false);
  });

  test('doit retourner alerte=true si lot à 366 jours', () => {
    const date366 = new Date();
    date366.setDate(date366.getDate() - 366);
    const result = verifierPeremption(date366);
    expect(result.alerte).toBe(true);
  });

});