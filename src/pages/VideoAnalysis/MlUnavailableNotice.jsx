import { Cpu, MonitorSmartphone, Server, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import './MlUnavailableNotice.css';

/** Shown when the backend reports that video/image analysis (ML) is disabled
 *  on this deployment (request error kind 'ml-disabled' from api/client.js). */
export default function MlUnavailableNotice({ compact = false }) {
  return (
    <section className={`ml-off anim-fade ${compact ? 'ml-off--compact' : ''}`} role="status" aria-label="Video analysis not available on this deployment">
      <div className="ml-off__icon" aria-hidden="true"><Cpu size={22} /></div>
      <div className="ml-off__body">
        <div className="ml-off__eyebrow">Hosted demo</div>
        <h2>Video analysis runs on the GPU workstation</h2>
        <p>
          This hosted deployment serves the dashboard, search, evidence and reports, but its server has the ML models
          (vehicle detection, tracking and plate OCR) switched off. New footage is analysed by running the backend with ML
          enabled on the local GPU workstation.
        </p>
        {!compact && <ul className="ml-off__flow" aria-label="Where each part runs">
          <li><MonitorSmartphone size={15} aria-hidden="true" /> This console <span>browse results</span></li>
          <li aria-hidden="true" className="ml-off__arrow"><ArrowRight size={14} /></li>
          <li><Server size={15} aria-hidden="true" /> Hosted API <span>ML disabled</span></li>
          <li aria-hidden="true" className="ml-off__arrow"><ArrowRight size={14} /></li>
          <li><Cpu size={15} aria-hidden="true" /> GPU workstation <span>detect · track · OCR</span></li>
        </ul>}
        <div className="ml-off__links">
          <Link to="/evidence" className="btn btn--sm">Browse recorded evidence</Link>
          <Link to="/ocr-review" className="btn btn--sm btn--ghost">Review plate reads</Link>
        </div>
      </div>
    </section>
  );
}
