import { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bot, User, Send, Sparkles, Search, Database, ScanText, Info } from 'lucide-react';
import { searchVehicles } from '../../api/vehicles';
import { PageHeader, Card, Plate, Badge } from '../../components/ui';
import './Chat.css';

const SUGGESTED_QUESTIONS = [
  "Search plate DL01AB1234",
  "Search plate UP16",
  "Search plate DL03",
  "Search plate 7812"
];

/**
 * Very basic intent parser.
 * If the query looks like a plate search we hit GET /api/v1/search/vehicles?plate=
 * Otherwise we explain what's supported.
 */
const handleQuery = async (text) => {
  const lower = text.toLowerCase();

  // Detect plate search intent: "search plate X", "find plate X", "plate X", or just a plate-like string
  const plateMatch =
    lower.match(/(?:(?:search|find|lookup|show)\s+)?plate[:\s]+([a-z0-9-]+)/i) ||
    lower.match(/^([a-z]{2,3}[\s-]?[0-9]{2,4}[\s-]?[a-z0-9]{0,4})$/i);

  if (plateMatch) {
    const plate = plateMatch[1].trim().toUpperCase();
    const results = await searchVehicles(plate);
    const list = Array.isArray(results) ? results : results?.vehicles || [];

    if (list.length === 0) {
      return {
        answer: `No vehicles found matching plate "${plate}".`,
        results: [],
      };
    }

    return {
      answer: `Found ${list.length} vehicle(s) matching "${plate}".`,
      results: list.map(v => ({
        plate_number:  v.plate_number  || v.id,
        vehicle_type:  v.vehicle_type  || '—',
        last_camera:   v.last_camera_id || '—',
        last_seen:     v.last_seen_at
          ? new Date(v.last_seen_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
          : '—',
        status: v.status || '—',
      })),
    };
  }

  // Unsupported query type
  return {
    answer: "I can search for vehicles by plate number. Try: \"Search plate DL01AB1234\" or type a partial plate like \"DL8\".",
    results: [],
  };
};

const statusTone = (status) => {
  const s = String(status).toLowerCase();
  if (s === 'active') return 'success';
  if (s === 'flagged' || s === 'wanted' || s === 'stolen') return 'danger';
  return undefined;
};

const Chat = () => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello. I'm the Traffic Intelligence assistant. I search vehicles by plate number using the live backend. Try \"Search plate DL01AB1234\" or type any partial plate.",
      results: null,
    }
  ]);
  const [input, setInput]   = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const handledQuery = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const handleSend = async (text = input) => {
    if (!text.trim()) return;

    setMessages(prev => [...prev, { role: 'user', content: text, results: null }]);
    setInput('');
    setLoading(true);

    try {
      const { answer, results } = await handleQuery(text);
      setMessages(prev => [...prev, { role: 'assistant', content: answer, results }]);
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'I encountered an error connecting to the backend. Please try again.',
        results: null,
      }]);
    } finally {
      setLoading(false);
    }
  };

  // A plate typed into the topbar search arrives as ?q=PLATE: run it once.
  const q = searchParams.get('q');
  useEffect(() => {
    if (!q || handledQuery.current === q) return;
    handledQuery.current = q;
    setSearchParams({}, { replace: true });
    handleSend(`Search plate ${q}`);
    // handleSend is recreated each render; the query value is the trigger.
  }, [q, setSearchParams]);

  return (
    <div className="page chat">
      <PageHeader
        eyebrow="Investigation"
        title="Plate assistant"
        description="Ask for vehicles by full or partial plate number. Answers come straight from the vehicle registry."
        actions={<Badge tone="success" dot live>Connected to live data</Badge>}
      />

      <div className="chat-layout">
        <section className="card card--flush chat-panel anim-in" aria-label="Conversation">
          <div className="chat-messages" role="log" aria-live="polite" aria-busy={loading}>
            {messages.map((msg, idx) => (
              <div key={idx} className={`chat-msg chat-msg--${msg.role}`}>
                <div className="chat-msg__avatar" aria-hidden="true">
                  {msg.role === 'assistant' ? <Bot size={18} /> : <User size={18} />}
                </div>
                <div className="chat-msg__content">
                  <span className="sr-only">{msg.role === 'assistant' ? 'Assistant:' : 'You:'}</span>
                  <div className="chat-msg__bubble">{msg.content}</div>

                  {/* Results table */}
                  {msg.results && msg.results.length > 0 && (
                    <div className="chat-results table-wrap">
                      <table className="table">
                        <thead>
                          <tr>
                            <th scope="col">Plate number</th>
                            <th scope="col">Type</th>
                            <th scope="col">Last camera</th>
                            <th scope="col">Last seen</th>
                            <th scope="col">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {msg.results.map((r, i) => (
                            <tr key={i}>
                              <td><Plate value={r.plate_number} /></td>
                              <td className="chat-cap">{r.vehicle_type}</td>
                              <td className="mono">{r.last_camera}</td>
                              <td className="mono muted">{r.last_seen}</td>
                              <td><Badge tone={statusTone(r.status)}>{r.status}</Badge></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="chat-msg chat-msg--assistant">
                <div className="chat-msg__avatar" aria-hidden="true"><Bot size={18} /></div>
                <div className="chat-msg__content">
                  <div className="chat-msg__bubble chat-typing" role="status" aria-label="Searching">
                    <span /><span /><span />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-composer">
            {messages.length <= 2 && (
              <div className="chat-suggest">
                <p><Sparkles size={14} aria-hidden="true" /> Suggested queries</p>
                <div className="chat-suggest__list">
                  {SUGGESTED_QUESTIONS.map((question, i) => (
                    <button key={i} type="button" className="chat-chip" onClick={() => handleSend(question)} disabled={loading}>
                      <Search size={13} aria-hidden="true" />{question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form className="chat-input" onSubmit={(e) => { e.preventDefault(); handleSend(); }}>
              <label htmlFor="chat-query" className="sr-only">Plate query</label>
              <input
                id="chat-query"
                className="input"
                type="text"
                placeholder="Search plate DL01AB1234…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
                autoComplete="off"
              />
              <button type="submit" className="btn btn--primary btn--icon" aria-label="Send query" disabled={loading || !input.trim()}>
                <Send size={18} aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>

        <aside className="chat-side">
          <Card index={1} title="What I can answer" icon={Info}>
            <ul className="chat-tips">
              <li><ScanText size={16} aria-hidden="true" /><span><strong>Full plates</strong> — e.g. <span className="mono">DL01AB1234</span></span></li>
              <li><Search size={16} aria-hidden="true" /><span><strong>Partial plates</strong> — a state code or the last digits, e.g. <span className="mono">UP16</span> or <span className="mono">7812</span></span></li>
              <li><Database size={16} aria-hidden="true" /><span><strong>Live registry</strong> — results show type, last camera, last sighting and status</span></li>
            </ul>
          </Card>
          <Card index={2} title="Tip" icon={Sparkles}>
            <p className="chat-side__text">Use the search box in the top bar from any page to jump straight here with a plate.</p>
          </Card>
        </aside>
      </div>
    </div>
  );
};

export default Chat;
