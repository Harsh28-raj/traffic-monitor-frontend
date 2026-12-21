/* Non-component helpers shared by evidence, review, report and trajectory views. */
// OpenStreetMap tiles, darkened in CSS (.dark-tiles) for the console look.
export const CARTO_DARK = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  subdomains: 'abc',
  className: 'dark-tiles',
};

export const confidenceTone = value => (value >= 0.85 ? 'success' : value >= 0.6 ? 'warning' : 'danger');

export const durationLabel = seconds => {
  if (seconds === null || seconds === undefined) return null;
  if (seconds < 60) return `${Math.round(seconds)} s`;
  if (seconds < 3600) return `${(seconds / 60).toFixed(1)} min`;
  return `${(seconds / 3600).toFixed(1)} h`;
};
