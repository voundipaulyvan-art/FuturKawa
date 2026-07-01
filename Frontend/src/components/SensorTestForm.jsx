import { countries, countryKeyByLabel, countryThresholds, getThresholdRange } from '../data/mockData.js';

const sensorByCountry = {
  Brésil: 'SIM-BR-01',
  Équateur: 'SIM-EC-01',
  Colombie: 'SIM-CO-01'
};

export default function SensorTestForm({
  lots,
  form,
  setForm,
  syncHeadquarters,
  setSyncHeadquarters,
  onSubmit
}) {
  const countryLots = lots.filter((lot) => lot.country === form.country);
  const threshold = countryThresholds[countryKeyByLabel[form.country]];
  const range = getThresholdRange(threshold);

  const updateCountry = (country) => {
    const nextLots = lots.filter((lot) => lot.country === country);
    setForm((current) => ({
      ...current,
      country,
      lotId: nextLots[0]?.id || '',
      sensorId: sensorByCountry[country],
      temperature: thresholdFor(country).idealTemp,
      humidity: thresholdFor(country).idealHumidity
    }));
  };

  return (
    <form className="sensor-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <label>
          Pays
          <select value={form.country} onChange={(event) => updateCountry(event.target.value)}>
            {countries.map((country) => (
              <option key={country}>{country}</option>
            ))}
          </select>
        </label>
        <label>
          Lot
          <select value={form.lotId} onChange={(event) => setForm((current) => ({ ...current, lotId: event.target.value }))}>
            {countryLots.map((lot) => (
              <option key={lot.id}>{lot.id}</option>
            ))}
          </select>
        </label>
        <label>
          Capteur
          <select value={form.sensorId} onChange={(event) => setForm((current) => ({ ...current, sensorId: event.target.value }))}>
            <option>SIM-BR-01</option>
            <option>SIM-EC-01</option>
            <option>SIM-CO-01</option>
          </select>
        </label>
      </div>

      <label className="range-field">
        <span>Température: {Number(form.temperature).toFixed(1)} °C</span>
        <input
          type="range"
          min="15"
          max="55"
          step="0.1"
          value={form.temperature}
          onChange={(event) => setForm((current) => ({ ...current, temperature: Number(event.target.value) }))}
        />
        <small>
          Plage attendue: {range.tempMin} - {range.tempMax} °C
        </small>
      </label>

      <label className="range-field">
        <span>Humidité: {Number(form.humidity).toFixed(1)} %</span>
        <input
          type="range"
          min="30"
          max="100"
          step="0.1"
          value={form.humidity}
          onChange={(event) => setForm((current) => ({ ...current, humidity: Number(event.target.value) }))}
        />
        <small>
          Plage attendue: {range.humidityMin} - {range.humidityMax} %
        </small>
      </label>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={syncHeadquarters}
          onChange={(event) => setSyncHeadquarters(event.target.checked)}
        />
        Sync siège après envoi
      </label>

      <button className="primary-button" type="submit">
        Envoyer la mesure
      </button>
    </form>
  );
}

function thresholdFor(country) {
  return countryThresholds[countryKeyByLabel[country]];
}
