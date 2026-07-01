import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function MeasureChart({ measures, metric, label, color, idealValue }) {
  const data = {
    labels: measures.map((measure) => measure.date),
    datasets: [
      {
        label,
        data: measures.map((measure) => measure[metric]),
        borderColor: color,
        backgroundColor: color,
        tension: 0.35,
        pointRadius: 4
      },
      {
        label: 'Seuil idéal',
        data: measures.map(() => idealValue),
        borderColor: '#94a3b8',
        borderDash: [6, 6],
        pointRadius: 0
      }
    ]
  };

  return (
    <div className="chart-card">
      <h3>{label}</h3>
      <Line
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom' }
          },
          scales: {
            y: { grid: { color: '#eef2f7' } },
            x: { grid: { display: false } }
          }
        }}
      />
    </div>
  );
}
