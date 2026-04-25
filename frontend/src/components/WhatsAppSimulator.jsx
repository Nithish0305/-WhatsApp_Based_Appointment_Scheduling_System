import React, { useState, useRef, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../api/axios';

const QUICK_ACTIONS = [
  'Book Dr. Arjun at 10am',
  'Book Dr. Priya at 2pm',
  'Book Dr. Ravi at 11am',
  'Book Dr. Neha at 3pm',
];

function getRelativeTime(ts) {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 5) return 'just now';
  if (diff < 60) return `${diff}s ago`;
  const mins = Math.floor(diff / 60);
  if (mins < 60) return `${mins} min ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 0 8px' }}>
      <span style={{ fontSize: '18px' }}>🤖</span>
      <div style={{
        background: 'var(--bg-card)',
        borderRadius: '18px 18px 18px 4px',
        padding: '12px 16px',
        display: 'flex',
        gap: '5px',
        alignItems: 'center',
      }}>
        {[0, 1, 2].map(i => (
          <span key={i} style={{
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            background: 'var(--text-secondary)',
            display: 'inline-block',
            animation: `typingPulse 1.2s ease-in-out ${i * 0.2}s infinite`,
          }} />
        ))}
      </div>
      <style>{`
        @keyframes typingPulse {
          0%, 60%, 100% { opacity: 0.3; transform: scale(0.8); }
          30% { opacity: 1; transform: scale(1.1); }
        }
      `}</style>
    </div>
  );
}

export default function WhatsAppSimulator() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastBooking, setLastBooking] = useState(null);
  const [msgCount, setMsgCount] = useState(0);
  const chatRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (text) => {
    if (!text.trim() || loading) return;
    const userMsg = { type: 'user', text: text.trim(), ts: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setMsgCount(prev => prev + 1);

    try {
      const res = await api.post('/whatsapp/', { from: '+919999999999', message: text.trim() });
      const data = res.data;
      setMessages(prev => [...prev, { type: 'bot', text: data.reply, ts: Date.now() }]);
      if (data.success && data.appointment) {
        setLastBooking(data.appointment);
        toast.success('Appointment booked successfully!');
      } else {
        toast.error(data.reply?.slice(0, 60) || 'Could not book appointment');
      }
    } catch (err) {
      const errMsg = err.response?.data?.detail || 'Failed to connect to server.';
      setMessages(prev => [...prev, { type: 'bot', text: errMsg, ts: Date.now() }]);
      toast.error('Server error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
      {/* Left panel — Chat */}
      <div style={{
        flex: '0 0 60%',
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
      }}>
        {/* Chat header */}
        <div style={{
          background: 'var(--bg-card)',
          padding: '14px 20px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}>
          <span style={{ fontSize: '20px', color: '#25d366' }}>●</span>
          <div>
            <div style={{ fontWeight: '600', fontSize: '15px' }}>WhatsApp Simulator</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '1px' }}>
              Messages are sent to POST /whatsapp/
            </div>
          </div>
        </div>

        {/* Messages area */}
        <div
          ref={chatRef}
          style={{
            minHeight: '420px',
            maxHeight: '420px',
            overflowY: 'auto',
            padding: '20px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            background: 'var(--bg-primary)',
          }}
        >
          {messages.length === 0 && (
            <div style={{
              textAlign: 'center',
              color: 'var(--text-secondary)',
              fontSize: '13px',
              marginTop: '40px',
            }}>
              Send a message to start booking an appointment
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: msg.type === 'user' ? 'flex-end' : 'flex-start',
              marginBottom: '8px',
            }}>
              {msg.type === 'bot' && (
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
                  <span style={{ fontSize: '16px', marginBottom: '2px' }}>🤖</span>
                  <div style={{
                    background: 'var(--bg-card)',
                    color: 'var(--text-primary)',
                    borderRadius: '18px 18px 18px 4px',
                    padding: '10px 14px',
                    maxWidth: '75%',
                    fontSize: '14px',
                    lineHeight: '1.5',
                    border: '1px solid var(--border)',
                  }}>
                    {msg.text}
                  </div>
                </div>
              )}
              {msg.type === 'user' && (
                <div style={{
                  background: 'var(--accent)',
                  color: '#fff',
                  borderRadius: '18px 18px 4px 18px',
                  padding: '10px 14px',
                  maxWidth: '75%',
                  fontSize: '14px',
                  lineHeight: '1.5',
                }}>
                  {msg.text}
                </div>
              )}
              <span style={{
                fontSize: '11px',
                color: 'var(--text-secondary)',
                marginTop: '3px',
                marginLeft: msg.type === 'bot' ? '28px' : '0',
              }}>
                {getRelativeTime(msg.ts)}
              </span>
            </div>
          ))}

          {loading && <TypingIndicator />}
        </div>

        {/* Input row */}
        <div style={{
          padding: '12px 16px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          gap: '10px',
          background: 'var(--bg-card)',
        }}>
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
            disabled={loading}
            placeholder='Try: "Book appointment with Dr. Arjun at 10am"'
            style={{
              flex: 1,
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '10px 14px',
              color: 'var(--text-primary)',
              fontSize: '14px',
              outline: 'none',
              opacity: loading ? 0.6 : 1,
            }}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={loading || !input.trim()}
            style={{
              background: loading || !input.trim() ? 'var(--border)' : 'var(--accent)',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 20px',
              cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
              fontWeight: '600',
              fontSize: '14px',
              transition: 'background 0.15s',
            }}
          >
            {loading ? '...' : 'Send'}
          </button>
        </div>
      </div>

      {/* Right panel */}
      <div style={{ flex: '0 0 calc(40% - 20px)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Quick Actions */}
        <div style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          padding: '18px',
        }}>
          <div style={{ fontWeight: '600', fontSize: '12px', marginBottom: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Quick Actions
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {QUICK_ACTIONS.map((action, i) => (
              <button
                key={i}
                onClick={() => sendMessage(action)}
                disabled={loading}
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: '1px solid var(--accent)',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: 'var(--accent)',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontSize: '13px',
                  fontWeight: '500',
                  textAlign: 'left',
                  transition: 'background 0.15s, color 0.15s',
                  opacity: loading ? 0.5 : 1,
                }}
                onMouseEnter={e => {
                  if (!loading) {
                    e.target.style.background = 'var(--accent)';
                    e.target.style.color = '#fff';
                  }
                }}
                onMouseLeave={e => {
                  e.target.style.background = 'transparent';
                  e.target.style.color = 'var(--accent)';
                }}
              >
                {action}
              </button>
            ))}
          </div>
        </div>

        {/* Last Booking */}
        <div style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          padding: '18px',
        }}>
          <div style={{ fontWeight: '600', fontSize: '12px', marginBottom: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Last Booking
          </div>
          {!lastBooking ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>No bookings yet</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '13px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Booking ID: </span>
                <span style={{ fontWeight: '600', color: 'var(--accent)' }}>#{lastBooking.id}</span>
              </div>
              <div style={{ fontSize: '13px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Doctor: </span>
                <span style={{ fontWeight: '500' }}>{lastBooking.doctor_name}</span>
              </div>
              <div style={{ fontSize: '13px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Time: </span>
                <span>{new Date(lastBooking.slot).toLocaleString()}</span>
              </div>
              <div style={{ marginTop: '4px' }}>
                <span style={{
                  background: 'var(--success)',
                  color: '#fff',
                  padding: '2px 10px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: '500',
                  textTransform: 'capitalize',
                }}>
                  {lastBooking.status}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Live Feed */}
        <div style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          padding: '18px',
        }}>
          <div style={{ fontWeight: '600', fontSize: '12px', marginBottom: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Live Feed
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#25d366',
              display: 'inline-block',
              animation: 'livePulse 2s ease-in-out infinite',
            }} />
            <span style={{ fontSize: '13px', color: '#25d366', fontWeight: '500' }}>Connected</span>
            <style>{`
              @keyframes livePulse {
                0%, 100% { opacity: 1; transform: scale(1); box-shadow: 0 0 0 0 rgba(37,211,102,0.4); }
                50% { opacity: 0.8; transform: scale(1.1); box-shadow: 0 0 0 4px rgba(37,211,102,0); }
              }
            `}</style>
          </div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            {msgCount} message{msgCount !== 1 ? 's' : ''} sent this session
          </div>
        </div>
      </div>
    </div>
  );
}
