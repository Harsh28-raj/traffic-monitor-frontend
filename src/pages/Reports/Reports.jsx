import React, { useState } from 'react';
import { Download, FileText, Filter } from 'lucide-react';
import { mockTrajectoryData } from '../../data/mockData';
import './Reports.css';

const Reports = () => {
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);

  const handleGenerate = () => {
    setLoading(true);
    // Simulate API delay for report generation
    setTimeout(() => {
      // Mock data processing for report
      const data = Object.values(mockTrajectoryData).map(v => ({
        plate_no: v.plate_no,
        camera_id: v.path[0]?.camera_id || 'Unknown',
        timestamp: v.path[0]?.timestamp || 'Unknown',
        location: 'Connaught Place' // Mocked location
      }));
      setReportData(data);
      setLoading(false);
    }, 800);
  };

  const handleExportCSV = () => {
    if (!reportData) return;

    const headers = ['Plate Number', 'First Seen Camera', 'Timestamp', 'Location'];
    const csvContent = [
      headers.join(','),
      ...reportData.map(row => `${row.plate_no},${row.camera_id},${row.timestamp},${row.location}`)
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `traffic_report_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
              <option>Custom Range...</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Zone / Location</label>
            <select className="filter-input">
              <option>All Zones</option>
              <option>Connaught Place</option>
              <option>South Delhi</option>
              <option>North Delhi</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Vehicle Type</label>
            <select className="filter-input">
              <option>All Types</option>
              <option>Cars / LMVs</option>
              <option>Commercial</option>
              <option>Two Wheelers</option>
            </select>
          </div>

          <button className="primary-btn full-width" onClick={handleGenerate} disabled={loading}>
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
        </div>

        <div className="report-results">
          {reportData ? (
            <div className="report-view">
              <div className="report-actions">
                <div className="report-meta">
                  <span><FileText size={16}/> {reportData.length} Records Found</span>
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
                      <th>First Seen Camera</th>
                      <th>Timestamp</th>
                      <th>Location</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.map((row, idx) => (
                      <tr key={idx}>
                        <td className="fw-600 text-primary">{row.plate_no}</td>
                        <td>{row.camera_id}</td>
                        <td>{row.timestamp}</td>
                        <td>{row.location}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="empty-report">
              <FileText size={48} className="muted-icon" />
              <h3>No Report Generated</h3>
              <p>Adjust your filters and click Generate Report to see data.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reports;
