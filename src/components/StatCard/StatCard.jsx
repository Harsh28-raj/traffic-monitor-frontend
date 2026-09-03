import React from 'react';
import './StatCard.css';

const StatCard = ({ title, value, icon: Icon, trend, trendLabel, colorClass = "primary" }) => {
  return (
    <div className={`stat-card ${colorClass}`}>
      <div className="stat-card-header">
        <h3 className="stat-card-title">{title}</h3>
        <div className={`stat-card-icon-wrapper ${colorClass}`}>
          <Icon size={20} />
        </div>
      </div>
      <div className="stat-card-body">
        <div className="stat-card-value">{value}</div>
        {trend && (
          <div className="stat-card-trend">
            <span className={trend > 0 ? 'trend-up' : 'trend-down'}>
              {trend > 0 ? '+' : ''}{trend}%
            </span>
            <span className="trend-label">{trendLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;
