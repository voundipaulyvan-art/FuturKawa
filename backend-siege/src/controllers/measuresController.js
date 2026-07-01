import { env } from '../config/env.js';
import { fetchFromAllCountries } from '../services/countryApiService.js';
import { getMockLotById, getMockMeasuresByLotId } from '../services/mockService.js';
import {
  createPostgresSensorMeasures,
  getPostgresLotById,
  getPostgresMeasuresByLotId,
  getPostgresSensorMeasures,
  getPostgresSources
} from '../services/postgresService.js';

export const getSensorMeasures = async (req, res, next) => {
  try {
    if (env.dataSource !== 'postgres') {
      return res.status(501).json({ message: 'Les mesures capteurs sont disponibles en mode PostgreSQL uniquement' });
    }

    const data = await getPostgresSensorMeasures(req.query);
    return res.json({ total: data.length, data, sources: getPostgresSources() });
  } catch (error) {
    next(error);
  }
};

export const createSensorMeasures = async (req, res, next) => {
  try {
    if (env.dataSource !== 'postgres') {
      return res.status(501).json({ message: 'L’envoi de mesures capteurs est disponible en mode PostgreSQL uniquement' });
    }

    const temperature = Number(req.body.temperature);
    const humidity = Number(req.body.humidity);
    if (!Number.isFinite(temperature)) return res.status(400).json({ message: 'Le champ temperature est obligatoire' });
    if (!Number.isFinite(humidity)) return res.status(400).json({ message: 'Le champ humidity est obligatoire' });

    const data = await createPostgresSensorMeasures({
      lotId: req.body.lotId,
      temperature,
      humidity,
      measuredAt: req.body.measuredAt
    });

    return res.status(201).json({ message: 'Mesure capteur enregistrée', data });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'Cette mesure existe déjà' });
    next(error);
  }
};

export const getLotMeasures = async (req, res, next) => {
  try {
    if (env.useMock) {
      if (!getMockLotById(req.params.id)) {
        return res.status(404).json({ message: 'Lot non trouvé' });
      }
      return res.json({ lotId: req.params.id, data: getMockMeasuresByLotId(req.params.id) });
    }

    if (env.dataSource === 'postgres') {
      const lot = await getPostgresLotById(req.params.id);
      if (!lot) return res.status(404).json({ message: 'Lot non trouvé' });
      return res.json({
        lotId: req.params.id,
        data: await getPostgresMeasuresByLotId(req.params.id),
        sources: getPostgresSources()
      });
    }

    const results = await fetchFromAllCountries(`/lots/${encodeURIComponent(req.params.id)}/measures`);
    const data = results.flatMap((result) => {
      if (Array.isArray(result.data)) return result.data;
      return Array.isArray(result.data?.data) ? result.data.data : [];
    });
    if (!data.length && results.every((result) => result.online)) {
      return res.status(404).json({ message: 'Lot non trouvé' });
    }
    return res.json({
      lotId: req.params.id,
      data,
      sources: results.map(({ countryKey, country, online, error }) => ({
        countryKey, country, online, ...(error && { error })
      }))
    });
  } catch (error) {
    next(error);
  }
};
