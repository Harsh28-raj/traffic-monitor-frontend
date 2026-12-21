/* Small presentation helpers shared by the evidence, review and report pages. */
import { CheckCircle2, Clock, EyeOff, HelpCircle } from 'lucide-react';
import { Badge } from '../../components/ui';
import { confidenceTone } from './evidenceUtils';
import './EvidenceParts.css';


const REVIEW = {
  verified: { tone: 'success', icon: CheckCircle2, label: 'Verified' },
  pending: { tone: 'warning', icon: Clock, label: 'Pending review' },
  unreadable: { tone: 'danger', icon: EyeOff, label: 'Unreadable' },
};

export function ReviewBadge({ status }) {
  const meta = REVIEW[status] || { tone: undefined, icon: HelpCircle, label: status || 'Unknown' };
  const Icon = meta.icon;
  return <Badge tone={meta.tone}><Icon size={12} aria-hidden="true" />{meta.label}</Badge>;
}


export function ConfidenceMeter({ value, label = 'OCR confidence' }) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return <div className="conf-meter conf-meter--none"><span className="conf-meter__label">{label}</span><span className="muted">Unavailable</span></div>;
  }
  const pct = Math.max(0, Math.min(1, Number(value))) * 100;
  const tone = confidenceTone(Number(value));
  return (
    <div className={`conf-meter conf-meter--${tone}`}>
      <span className="conf-meter__label">{label}</span>
      <span className="conf-meter__value mono">{pct.toFixed(1)}%</span>
      <div className="conf-meter__track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <span className="conf-meter__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
