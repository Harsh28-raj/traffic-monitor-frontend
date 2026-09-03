import React, { useState, useRef, useEffect } from 'react';
import { Bot, User, Send, Sparkles } from 'lucide-react';
import { queryTraffic } from '../../services/mockApi';
import './Chat.css';

const SUGGESTED_QUESTIONS = [
  "How many vehicles were detected at Junction 5 between 5-6PM?",
  "Show me the trajectory of plate DL8CAF5031 today.",
  "Which camera has the highest offline rate this week?",
  "List all blacklisted vehicles detected in the last hour."
];

const Chat = () => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello. I am the Urban Traffic Intelligence AI. Ask me any query about vehicle movements, camera statuses, or historical traffic data.",
      results: null
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (text = input) => {
    if (!text.trim()) return;
    
    const userMsg = { role: 'user', content: text, results: null };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await queryTraffic(text);
      const aiMsg = { 
        role: 'assistant', 
        content: response.answer_summary, 
        results: response.results 
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', content: "I encountered an error connecting to the intelligence engine.", results: null }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-page">
      <div className="page-header">
        <h2>AI Intelligence Query</h2>
        <p>Natural language search for traffic and surveillance data</p>
      </div>

      <div className="chat-container">
        <div className="chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`message-row ${msg.role}`}>
              <div className="message-avatar">
                {msg.role === 'assistant' ? <Bot size={20} /> : <User size={20} />}
              </div>
              <div className="message-content">
                <div className="message-bubble">
                  {msg.content}
                </div>
                
                {/* Render results table if present */}
                {msg.results && msg.results.length > 0 && (
                  <div className="message-results">
                    <table className="mini-results-table">
                      <thead>
                        <tr>
                          <th>Plate Number</th>
                          <th>Camera ID</th>
                          <th>Timestamp</th>
                        </tr>
                      </thead>
                      <tbody>
                        {msg.results.map((r, i) => (
                          <tr key={i}>
                            <td className="text-primary fw-600">{r.plate_no}</td>
                            <td>{r.camera_id}</td>
                            <td>{r.timestamp}</td>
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
                  <span></span><span></span><span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-area">
          {messages.length <= 2 && (
            <div className="suggested-questions">
              <p><Sparkles size={14}/> Suggested Queries</p>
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
              placeholder="Ask anything about the city traffic..."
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
