import React from 'react';

const CalendarIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="4" width="18" height="18" rx="2" stroke="#1f6feb" strokeWidth="2" fill="none"/>
    <path d="M16 2v4M8 2v4M3 10h18" stroke="#1f6feb" strokeWidth="2" strokeLinecap="round"/>
    <rect x="7" y="14" width="2" height="2" rx="0.5" fill="#1f6feb"/>
    <rect x="11" y="14" width="2" height="2" rx="0.5" fill="#1f6feb"/>
    <rect x="15" y="14" width="2" height="2" rx="0.5" fill="#1f6feb"/>
  </svg>
);

export default function Navbar({ activeTab, setActiveTab, tabs }) {
  return (
    <nav style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: '60px',
      background: 'var(--bg-surface)',
      borderBottom: '1px solid var(--border)',
      boxShadow: '0 1px 12px rgba(0,0,0,0.4)',
      zIndex: 100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 32px',
    }}>
      {/* Left: Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <CalendarIcon />
        <span style={{
          fontSize: '17px',
          fontWeight: '700',
          color: 'var(--text-primary)',
          letterSpacing: '-0.3px',
        }}>
          AppointmentAI
        </span>
        <span style={{
          width: '7px',
          height: '7px',
          borderRadius: '50%',
          background: 'var(--accent)',
          display: 'inline-block',
          marginLeft: '2px',
        }} />
      </div>

      {/* Right: Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '6px 14px',
              fontSize: '14px',
              fontWeight: activeTab === tab ? '600' : '400',
              color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
              borderBottom: activeTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
              transition: 'color 0.15s, border-color 0.15s',
              lineHeight: '46px',
            }}
            onMouseEnter={e => {
              if (activeTab !== tab) e.target.style.color = 'var(--text-primary)';
            }}
            onMouseLeave={e => {
              if (activeTab !== tab) e.target.style.color = 'var(--text-secondary)';
            }}
          >
            {tab}
          </button>
        ))}
      </div>
    </nav>
  );
}
