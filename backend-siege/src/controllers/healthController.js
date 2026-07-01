export const getHealth = (_req, res) => {
  res.json({
    status: 'ok',
    service: 'backend-siege',
    timestamp: new Date().toISOString()
  });
};
