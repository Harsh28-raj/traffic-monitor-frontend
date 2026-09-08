import React, { useState, useRef, useEffect } from 'react';
import { Bot, User, Send, Sparkles } from 'lucide-react';
import { searchVehicles } from '../../api/vehicles';
import './Chat.css';

const SUGGESTED_QUESTIONS = [
  "Search plate ABC-1234",
  "Search plate DL8CAF",
  "Search plate HR26",
  "Search plate 1234"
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
    lower.match(/(?:search|find|lookup|show|plate)[:\s]+([a-z0-9\-]+)/i) ||
    lower.match(/^([a-z]{2,3}[\s\-]?[0-9]{2,4}[\s\-]?[a-z0-9]{0,4})$/i);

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
    answer: "I can search for vehicles by plate number. Try: \"Search plate ABC-1234\" or type a partial plate like \"DL8\".",
    results: [],
  };
};

const Chat = () => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello. I'm the Traffic Intelligence AI. I can search vehicles by plate number using the live backend. Try \"Search plate ABC\" or type any partial plate.",
      results: null,
    }
  ]);
  const [input, setInput]   = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (text = input) => {
    if (!text.trim()) return;

    setMessages(prev => [...prev, { role: 'user', content: text, results: null }]);
    setInput('');
    setLoading(true);

    try {
      const { answer, results } = await handleQuery(text);
      setMessages(prev => [...prev, { role: 'assistant', content: answer, results }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'I encountered an error connecting to the backend. Please try again.',
        results: null,
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-page">
      <div className="page-header">
        <h2>AI Intelligence Query</h2>
        <p>Search vehicles by plate number using live backend data</p>
      </div>

      <div className="chat-container">
        <div className="chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`message-row ${msg.role}`}>
              <div className="message-avatar">
                {msg.role === 'assistant' ? <Bot size={20} /> : <User size={20} />}
              </div>
              <div className="message-content">
                <div className="message-bubble">{msg.content}</div>

                {/* Results table */}
                {msg.results && msg.results.length > 0 && (
                  <div className="message-results">
                    <table className="mini-results-table">
                      <thead>
                        <tr>
                          <th>Plate Number</th>
                          <th>Type</th>
                          <th>Last Camera</th>
                          <th>Last Seen</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {msg.results.map((r, i) => (
                          <tr key={i}>
                            <td className="text-primary fw-600">{r.plate_number}</td>
                            <td>{r.vehicle_type}</td>
                            <td>{r.last_camera}</td>
                            <td>{r.last_seen}</td>
                            <td>{r.status}</td>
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
            <div className="message-row assistant">
              <div className="message-avatar"><Bot size={20} /></div>
              <div className="message-content">
                <div className="message-bubble typing-indicator">
                  <span /><span /><span />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-area">
          {messages.length <= 2 && (
            <div className="suggested-questions">
              <p><Sparkles size={14} /> Suggested Queries</p>
              <div className="suggestions-list">
                {SUGGESTED_QUESTIONS.map((q, i) => (
                  <button key={i} className="suggestion-btn" onClick={() => handleSend(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="input-form">
            <input
              type="text"
              placeholder="Search plate ABC-1234…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              disabled={loading}
            />
            <button className="send-btn" onClick={() => handleSend()} disabled={loading || !input.trim()}>
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;
