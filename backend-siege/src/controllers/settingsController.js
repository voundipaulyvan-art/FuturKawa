import { getMockEmailConfig, getMockThresholds } from '../services/mockService.js';

export const getThresholds = (_req, res) => res.json({ data: getMockThresholds() });
export const getEmailConfig = (_req, res) => res.json(getMockEmailConfig());
