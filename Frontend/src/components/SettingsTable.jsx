import { getThresholdRange } from '../data/mockData.js';

export default function SettingsTable({ thresholds }) {
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Pays</th>
            <th>Temp. idéale</th>
            <th>Tolérance temp.</th>
            <th>Humidité idéale</th>
            <th>Tolérance hum.</th>
            <th>Plage temp.</th>
            <th>Plage hum.</th>
          </tr>
        </thead>
        <tbody>
          {Object.values(thresholds).map((threshold) => {
            const range = getThresholdRange(threshold);
            return (
              <tr key={threshold.label}>
                <td className="strong">{threshold.label}</td>
                <td>{threshold.idealTemp} °C</td>
                <td>±{threshold.tempTolerance} °C</td>
                <td>{threshold.idealHumidity} %</td>
                <td>±{threshold.humidityTolerance} %</td>
                <td>
                  {range.tempMin} - {range.tempMax} °C
                </td>
                <td>
                  {range.humidityMin} - {range.humidityMax} %
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
