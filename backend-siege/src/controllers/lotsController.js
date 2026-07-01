import { env } from '../config/env.js';
import { countryList } from '../config/countries.js';
import { aggregateLots, normalizeLot } from '../services/aggregationService.js';
import { fetchFromAllCountries } from '../services/countryApiService.js';
import { getMockLotById, getMockLots } from '../services/mockService.js';
import { createPostgresLot, getPostgresLotById, getPostgresLots, getPostgresSources } from '../services/postgresService.js';

const allowedStatuses = ['conforme', 'alerte', 'périmé', 'expédié'];
const countryByName = new Map(countryList.map((country) => [country.name.toLocaleLowerCase('fr'), country]));

const validateFilters = (query) => {
  if (query.country && !countryList.some((country) => country.key === query.country.toLowerCase())) {
    return 'Le paramètre country est invalide';
  }
  if (query.status && !allowedStatuses.includes(query.status.toLocaleLowerCase('fr'))) {
    return 'Le paramètre status est invalide';
  }
  return null;
};

const filterLots = (lots, { country, status, search }) => {
  const normalizedSearch = search?.trim().toLocaleLowerCase('fr');
  return lots.filter((lot) => {
    if (country && lot.countryKey !== country.toLowerCase()) return false;
    if (status && lot.status.toLocaleLowerCase('fr') !== status.toLocaleLowerCase('fr')) return false;
    if (!normalizedSearch) return true;
    return [lot.id, lot.country, lot.farm, lot.warehouse, lot.status, lot.quality]
      .some((value) => String(value ?? '').toLocaleLowerCase('fr').includes(normalizedSearch));
  });
};

const computeLotStatus = (storageDate) => {
  const age = Date.now() - new Date(`${storageDate}T00:00:00Z`).getTime();
  return age > 365 * 24 * 60 * 60 * 1000 ? 'Périmé' : 'Conforme';
};

const normalizeCreatePayload = (body) => {
  const country = body.countryKey
    ? countryList.find((item) => item.key === String(body.countryKey).toLowerCase())
    : countryByName.get(String(body.country ?? '').toLocaleLowerCase('fr'));

  return {
    id: String(body.id ?? '').trim().toUpperCase(),
    countryKey: country?.key,
    country: country?.name,
    farm: String(body.farm ?? '').trim(),
    warehouse: String(body.warehouse ?? '').trim(),
    storageDate: String(body.storageDate ?? '').slice(0, 10),
    status: body.status ? String(body.status).trim() : computeLotStatus(String(body.storageDate ?? '').slice(0, 10)),
    quality: String(body.quality ?? '').trim(),
    quantityKg: Number(body.quantityKg)
  };
};

const validateCreatePayload = (lot) => {
  if (!lot.id) return 'Le champ id est obligatoire';
  if (!lot.countryKey) return 'Le pays est invalide';
  if (!lot.farm) return 'Le champ farm est obligatoire';
  if (!lot.warehouse) return 'Le champ warehouse est obligatoire';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lot.storageDate) || Number.isNaN(new Date(`${lot.storageDate}T00:00:00Z`).getTime())) {
    return 'Le champ storageDate doit être une date valide au format YYYY-MM-DD';
  }
  if (!allowedStatuses.includes(lot.status.toLocaleLowerCase('fr'))) return 'Le statut est invalide';
  if (!lot.quality) return 'Le champ quality est obligatoire';
  if (!Number.isFinite(lot.quantityKg) || lot.quantityKg <= 0) return 'Le champ quantityKg doit être un nombre positif';
  return null;
};

export const getLots = async (req, res, next) => {
  try {
    const validationError = validateFilters(req.query);
    if (validationError) return res.status(400).json({ message: validationError });

    if (env.useMock) {
      const lots = getMockLots(req.query);
      return res.json({
        total: lots.length,
        data: lots,
        sources: countryList.map((country) => ({
          country: country.name,
          countryKey: country.key,
          online: true
        }))
      });
    }

    if (env.dataSource === 'postgres') {
      const lots = await getPostgresLots(req.query);
      return res.json({
        total: lots.length,
        data: lots,
        sources: getPostgresSources()
      });
    }

    const results = await fetchFromAllCountries('/lots');
    const lots = filterLots(aggregateLots(results), req.query);
    return res.json({
      total: lots.length,
      data: lots,
      sources: results.map(({ country, countryKey, online, error }) => ({
        country, countryKey, online, ...(error && { error })
      }))
    });
  } catch (error) {
    next(error);
  }
};

export const getLotById = async (req, res, next) => {
  try {
    const lot = env.useMock
      ? getMockLotById(req.params.id)
      : env.dataSource === 'postgres'
        ? await getPostgresLotById(req.params.id)
      : aggregateLots(await fetchFromAllCountries('/lots')).find(
          (item) => item.id.toLowerCase() === req.params.id.toLowerCase()
        );
    if (!lot) return res.status(404).json({ message: 'Lot non trouvé' });
    return res.json(lot);
  } catch (error) {
    next(error);
  }
};

export const createLot = async (req, res, next) => {
  try {
    const body = req.body || {};
    
    // ============================================
    // Mode PROXY (countries) - Forward vers le pays
    // ============================================
    if (env.dataSource === 'countries') {
      // Déterminer le pays cible
      const countryKey = String(body.countryKey || '').toLowerCase()
        || countryByName.get(String(body.country ?? '').toLocaleLowerCase('fr'))?.key;
      
      if (!countryKey) {
        return res.status(400).json({
          message: 'Le champ country ou countryKey est obligatoire'
        });
      }
      
      const country = countryList.find((c) => c.key === countryKey);
      if (!country || !country.apiUrl) {
        return res.status(400).json({
          message: `Pays ${countryKey} non configure`
        });
      }
      
      // Forward la requete au backend pays
      try {
        const axios = (await import('axios')).default;
        const response = await axios.post(`${country.apiUrl}/lots`, body, {
          timeout: env.requestTimeout,
          headers: { 'Content-Type': 'application/json' }
        });
        
        console.log(`[PROXY] Lot transmis a ${country.name} : ${body.id || body.id_unique}`);

          // Normaliser la reponse au format frontend
          const rawLot = response.data?.data || response.data;
          const normalizedLot = normalizeLot({
            ...rawLot,
            pays: country.name  // Forcer le pays pour le mapping
          });

          return res.status(201).json({
            message: 'Lot cree avec succes',
            data: normalizedLot
          });
        
      } catch (proxyErr) {
        console.error('[PROXY] Erreur :', proxyErr.message);
        if (proxyErr.response) {
          return res.status(proxyErr.response.status).json(proxyErr.response.data);
        }
        return res.status(502).json({
          message: `Backend ${country.name} indisponible : ${proxyErr.message}`
        });
      }
    }
    
    // ============================================
    // Mode POSTGRES - Comportement original
    // ============================================
    const lot = normalizeCreatePayload(req.body);
    const validationError = validateCreatePayload(lot);
    if (validationError) return res.status(400).json({ message: validationError });

    if (env.dataSource !== 'postgres') {
      return res.status(501).json({ message: 'La creation de lot est disponible en mode PostgreSQL uniquement' });
    }

    const createdLot = await createPostgresLot(lot);
    return res.status(201).json({ message: 'Lot cree avec succes', data: createdLot });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'Un lot avec cet id existe deja' });
    next(error);
  }
};
// ============================================================
// HELPER — Trouve un lot pays + son id_unique, retourne {country, numericId}
// ============================================================
const findCountryAndNumericId = async (lotIdUnique) => {
  const axios = (await import('axios')).default;

  for (const country of countryList) {
    if (!country.apiUrl) continue;
    try {
      const response = await axios.get(`${country.apiUrl}/lots`, { timeout: env.requestTimeout });
      const lots = response.data?.data || [];
      const found = lots.find(
        (lot) => (lot.id_unique || '').toLowerCase() === lotIdUnique.toLowerCase()
      );
      if (found) {
        return { country, numericId: found.id };
      }
    } catch {
      continue;
    }
  }
  return null;
};

export const updateLot = async (req, res, next) => {
  try {
    if (env.dataSource !== 'countries') {
      return res.status(501).json({ message: 'La modification de lot est disponible en mode proxy uniquement' });
    }

    const match = await findCountryAndNumericId(req.params.id);
    if (!match) {
      return res.status(404).json({ message: 'Lot non trouvé' });
    }

    const axios = (await import('axios')).default;
    const response = await axios.patch(
      `${match.country.apiUrl}/lots/${match.numericId}`,
      req.body,
      { timeout: env.requestTimeout, headers: { 'Content-Type': 'application/json' } }
    );

    const rawLot = response.data?.data || response.data;
    const normalizedLot = normalizeLot({ ...rawLot, pays: match.country.name });

    console.log(`[PROXY] Lot ${req.params.id} modifié sur ${match.country.name}`);
    return res.json({ message: 'Lot modifié avec succès', data: normalizedLot });
  } catch (error) {
    if (error.response) {
      return res.status(error.response.status).json(error.response.data);
    }
    next(error);
  }
};

export const deleteLot = async (req, res, next) => {
  try {
    if (env.dataSource !== 'countries') {
      return res.status(501).json({ message: 'La suppression de lot est disponible en mode proxy uniquement' });
    }

    const match = await findCountryAndNumericId(req.params.id);
    if (!match) {
      return res.status(404).json({ message: 'Lot non trouvé' });
    }

    const axios = (await import('axios')).default;
    await axios.delete(`${match.country.apiUrl}/lots/${match.numericId}`, { timeout: env.requestTimeout });

    console.log(`[PROXY] Lot ${req.params.id} supprimé sur ${match.country.name}`);
    return res.json({ message: 'Lot supprimé avec succès' });
  } catch (error) {
    if (error.response) {
      return res.status(error.response.status).json(error.response.data);
    }
    next(error);
  }
};