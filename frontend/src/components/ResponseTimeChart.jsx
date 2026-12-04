import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useTheme } from '../context/ThemeContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler
);

const ResponseTimeChart = ({ samples }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  if (!samples || samples.length === 0) {
    return (
      <div className="empty-state py-4">
        <p className="mb-0 small">
          Run a check to start recording response time metrics.
        </p>
      </div>
    );
  }

  const labels = samples.map((s) =>
    new Date(s.checkedAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  );

  const data = {
    labels,
    datasets: [
      {
        label: 'Response Time (ms)',
        data: samples.map((s) => s.responseTime),
        borderColor: isDark ? '#3b82f6' : '#2563eb',
        backgroundColor: isDark
          ? 'rgba(59, 130, 246, 0.16)'
          : 'rgba(37, 99, 235, 0.1)',
        pointBackgroundColor: samples.map((s) =>
          s.status === 'SUCCESS' ? '#10b981' : '#ef4444'
        ),
        pointRadius: 4,
        pointHoverRadius: 6,
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.parsed.y} ms`,
        },
      },
    },
    scales: {
      x: {
        ticks: {
          color: isDark ? '#94a3b8' : '#64748b',
          maxTicksLimit: 8,
        },
        grid: {
          color: isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(15, 23, 42, 0.06)',
        },
      },
      y: {
        beginAtZero: true,
        ticks: {
          color: isDark ? '#94a3b8' : '#64748b',
          callback: (value) => `${value} ms`,
        },
        grid: {
          color: isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(15, 23, 42, 0.06)',
        },
      },
    },
  };

  return (
    <div className="chart-container">
      <Line data={data} options={options} />
    </div>
  );
};

export default ResponseTimeChart;
