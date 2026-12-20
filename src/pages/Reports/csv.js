export function csvCell(value) {
  let text = String(value ?? '');
  if (/^[\s]*[=+\-@]/.test(text)) text = "'" + text;
  return `"${text.replace(/"/g, '""')}"`;
}

export function evidenceCSV(rows) {
  const columns = ['id','timestamp','camera_id','vehicle_type','source','plate_text',
    'plate_confidence','verified_plate','review_status','review_version'];
  return [columns.map(csvCell).join(','), ...rows.map(row => columns.map(key => csvCell(row[key])).join(','))].join('\r\n');
}
