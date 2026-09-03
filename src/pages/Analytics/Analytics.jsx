import React, { useEffect, useState } from 'react';
import { 
  BarChart, Bar, 
  LineChart, Line, 
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { getDensityAnalytics, getPeakHourAnalytics } from '../../services/mockApi';
import './Analytics.css';

const COLORS = ['#38BDF8', '#22D3EE', '#34D399', '#FBBF24', '#FB7185'];

const Analytics = () => {
  const [densityData, setDensityData] = useState([]);
  const [peakHoursData, setPeakHoursData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [density, peak] = await Promise.all([
          getDensityAnalytics(),
          getPeakHourAnalytics()
        ]);
        setDensityData(density.zone_density);
        setPeakHoursData(peak.peak_hours);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) {
    return <div className="loading-state">Processing analytics...</div>;
  }

  // Custom Tooltip for Recharts to match Dark Theme
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="custom-tooltip">
          <p className="label">{`${label}`}</p>
          {payload.map((entry, index) => (
            <p key={index} className="desc" style={{ color: entry.color }}>
              {`${entry.name}: ${entry.value}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="analytics-page">
      <div className="page-header">
        <h2>Traffic Analytics</h2>
        <p>City-wide movement patterns and density metrics</p>
      </div>

      <div className="charts-grid">
        <div className="chart-card wide">
          <h3>Peak Hours Volume</h3>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={peakHoursData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                <XAxis dataKey="hour" stroke="#94A3B8" tick={{fill: '#94A3B8'}} />
                <YAxis stroke="#94A3B8" tick={{fill: '#94A3B8'}} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ color: '#F8FAFC' }} />
                <Line type="monotone" dataKey="count" name="Vehicles" stroke="#38BDF8" strokeWidth={3} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card">
          <h3>Zone Density Distribution</h3>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={densityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="count"
                  nameKey="zone"
                >
                  {densityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ color: '#F8FAFC' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card wide">
          <h3>Zone Traffic Density</h3>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={densityData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }} barSize={30}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                <XAxis dataKey="zone" stroke="#94A3B8" tick={{fill: '#94A3B8'}} />
                <YAxis stroke="#94A3B8" tick={{fill: '#94A3B8'}} />
                <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(56, 189, 248, 0.1)'}} />
                <Bar dataKey="count" name="Vehicle Count" fill="#22D3EE" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
