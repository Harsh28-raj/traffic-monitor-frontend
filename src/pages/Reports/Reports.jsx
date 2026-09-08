import React, { useState } from 'react';
import { Download, FileText, Filter } from 'lucide-react';
import { getVehicles, getVehicleHistory } from '../../api/vehicles';
import './Reports.css';

const formatTs = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

const Reports = () => {
  const [loading, setLoading]     = useState(false);
  const [reportData, setReportData] = useState(null);
  const [error, setError]         = useState(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const vehiclesResponse = await getVehicles();
      const vehicleList = Array.isArray(vehiclesResponse)
        ? vehiclesResponse
        : vehiclesResponse?.vehicles || [];

      // Fetch travel history for each vehicle to get route info
      const historyEntries = await Promise.all(
        vehicleList.map(async (vehicle) => {
          try {
            const history = await getVehicleHistory(vehicle.id);
            return { vehicle, history: Array.isArray(history) ? history : [] };
          } catch {
            return { vehicle, history: [] };
          }
        })
      );

      const data = historyEntries.map(({ vehicle, history }) => {
        const firstTransition = history[0] || {};
        return {
          plate_number:    vehicle.plate_number  || vehicle.id,
          vehicle_type:    vehicle.vehicle_type  || '—',
          make_model:      [vehicle.make, vehicle.model].filter(Boolean).join(' ') || '—',
          color:           vehicle.color         || '—',
          first_seen:      formatTs(vehicle.first_seen_at),
          last_seen:       formatTs(vehicle.last_seen_at),
          last_camera:     vehicle.last_camera_id || '—',
          from_camera:     firstTransition.from_camera_id || '—',
          to_camera:       firstTransition.to_camera_id   || '—',
          est_speed:       firstTransition.estimated_speed != null
            ? `${Number(firstTransition.estimated_speed).toFixed(1)} km/h` : '—',
          transitions:     history.length,
          status:          vehicle.status || '—',
          source:          vehicle.source  || '—',
        };
      });

      setReportData(data);
    } catch (err) {
      console.error(err);
      setError('Failed to generate report. Backend may be unavailable.');
      setReportData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (!reportData) return;
    const headers = [
      'Plate Number', 'Type', 'Make/Model', 'Color',
      'First Seen', 'Last Seen', 'Last Camera',
      'From Camera', 'To Camera', 'Est. Speed', 'Transitions', 'Status', 'Source'
    ];
    const rows = reportData.map(r => [
      r.plate_number, r.vehicle_type, r.make_model, r.color,
      r.first_seen, r.last_seen, r.last_camera,
      r.from_camera, r.to_camera, r.est_speed, r.transitions, r.status, r.source
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));

    const csv  = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `traffic_report_${Date.now()}.csv`;
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="reports-page">
      <div className="page-header">
        <h2>Data Reports</h2>
        <p>Generate and export traffic intelligence reports</p>
      </div>

      <div className="reports-layout">
        <div className="filters-sidebar">
          <div className="filter-header">
            <Filter size={18} />
            <h3>Report Filters</h3>
          </div>

          <div className="filter-group">
            <label>Date Range</label>
            <select className="filter-input">
              <option>Today</option>
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Vehicle Type</label>
            <select className="filter-input">
              <option>All Types</option>
              <option>Car</option>
              <option>Truck</option>
              <option>Motorcycle</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Status</label>
            <select className="filter-input">
              <option>All</option>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </div>

          <button
            className="primary-btn full-width"
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading ? 'Generating…' : 'Generate Report'}
          </button>
        </div>

        <div className="report-results">
          {error && (
            <div className="report-error">{error}</div>
          )}

          {reportData ? (
            reportData.length === 0 ? (
              <div className="empty-report">
                <FileText size={48} className="muted-icon" />
                <h3>No Vehicles Returned</h3>
                <p>The backend returned an empty vehicle list.</p>
              </div>
            ) : (
              <div className="report-view">
                <div className="report-actions">
                  <div className="report-meta">
                    <span><FileText size={16} /> {reportData.length} Vehicles Found</span>
                  </div>
                  <button className="secondary-btn" onClick={handleExportCSV}>
                    <Download size={16} /> Export CSV
                  </button>
                </div>

                <div className="table-container">
                  <table className="results-table">
                    <thead>
                      <tr>
                        <th>Plate Number</th>
                        <th>Type</th>
                        <th>Make / Model</th>
                        <th>Color</th>
                        <th>First Seen</th>
                        <th>Last Seen</th>
                        <th>Last Camera</th>
                        <th>Est. Speed</th>
                        <th>Transitions</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.map((row, idx) => (
                        <tr key={idx}>
                          <td className="fw-600 text-primary">{row.plate_number}</td>
                          <td>{row.vehicle_type}</td>
                          <td>{row.make_model}</td>
                          <td>{row.color}</td>
                          <td className="text-muted">{row.first_seen}</td>
                          <td className="text-muted">{row.last_seen}</td>
                          <td>{row.last_camera}</td>
                          <td>{row.est_speed}</td>
                          <td>{row.transitions}</td>
                          <td>
                            <span className={`status-chip ${row.status}`}>{row.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          ) : (
            !error && (
              <div className="empty-report">
                <FileText size={48} className="muted-icon" />
                <h3>No Report Generated</h3>
                <p>Adjust your filters and click Generate Report to see data.</p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default Reports;
