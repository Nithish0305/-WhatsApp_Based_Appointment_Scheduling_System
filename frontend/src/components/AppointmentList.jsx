import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../api/axios';

function StatusBadge({ status }) {
  const colors = {
    confirmed: { bg: 'var(--success)', text: '#fff' },
    cancelled: { bg: 'var(--error)', text: '#fff' },
  };
  const style = colors[status] || { bg: 'var(--border)', text: 'var(--text-secondary)' };
  return (
    <span style={{
      background: style.bg,
      color: style.text,
      padding: '3px 10px',
      borderRadius: '12px',
      fontSize: '12px',
      fontWeight: '500',
      textTransform: 'capitalize',
    }}>
      {status}
    </span>
  );
}

function formatSlot(slot) {
  return new Date(slot).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).replace(',', ' ·');
}

export default function AppointmentList() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [doctorFilter, setDoctorFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [secAgo, setSecAgo] = useState(0);
  const [confirmCancel, setConfirmCancel] = useState(null);
  const intervalRef = useRef(null);
  const tickRef = useRef(null);

  // Bug 2 fix: use a ref to always hold the current filter value so the polling
  // interval never captures a stale closure of doctorFilter.
  const filterRef = useRef('');
  useEffect(() => {
    filterRef.current = doctorFilter;
  }, [doctorFilter]);

  const fetchAppointments = async (silent = false, filter = filterRef.current) => {
    if (!silent) setLoading(true);
    setRefreshing(true);
    try {
      const params = filter ? { doctor_id: filter } : {};
      const res = await api.get('/appointments/', { params });
      setAppointments(res.data);
      setLastUpdated(Date.now());
      setSecAgo(0);
    } catch {
      if (!silent) toast.error('Failed to fetch appointments');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      const res = await api.get('/doctors/');
      setDoctors(res.data);
    } catch {}
  };

  useEffect(() => {
    fetchDoctors();
    fetchAppointments();

    // Polling always reads filterRef.current so it respects any active filter
    intervalRef.current = setInterval(
      () => fetchAppointments(true, filterRef.current),
      10000,
    );
    tickRef.current = setInterval(() => setSecAgo(prev => prev + 1), 1000);

    return () => {
      clearInterval(intervalRef.current);
      clearInterval(tickRef.current);
    };
  }, []);

  useEffect(() => {
    fetchAppointments(false, doctorFilter);
  }, [doctorFilter]);

  const handleCancel = async (id) => {
    try {
      await api.delete(`/appointments/${id}`);
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'cancelled' } : a));
      setConfirmCancel(null);
      toast.success('Appointment cancelled');
    } catch {
      toast.error('Failed to cancel appointment');
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '700' }}>All Appointments</h2>
        <span style={{
          background: 'var(--success)',
          color: '#fff',
          padding: '2px 8px',
          borderRadius: '8px',
          fontSize: '11px',
          fontWeight: '600',
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          animation: 'liveFade 2s ease-in-out infinite',
        }}>
          <span style={{ fontSize: '8px' }}>●</span> LIVE
          <style>{`@keyframes liveFade { 0%,100%{opacity:1} 50%{opacity:0.6} }`}</style>
        </span>
      </div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '20px' }}>
        Auto-refreshes every 10 seconds
        {refreshing && <span style={{ color: 'var(--accent)', marginLeft: '8px' }}>Refreshing...</span>}
      </p>

      {/* Controls */}
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap' }}>
        <select
          value={doctorFilter}
          onChange={e => setDoctorFilter(e.target.value)}
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            padding: '8px 12px',
            color: 'var(--text-primary)',
            fontSize: '14px',
            outline: 'none',
            minWidth: '180px',
          }}
        >
          <option value="">All Doctors</option>
          {doctors.map(d => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>

        <button
          onClick={() => fetchAppointments()}
          style={{
            background: 'var(--accent)',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: '8px 16px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            transition: 'background 0.15s',
          }}
          onMouseEnter={e => e.target.style.background = 'var(--accent-hover)'}
          onMouseLeave={e => e.target.style.background = 'var(--accent)'}
        >
          Refresh
        </button>

        {lastUpdated && (
          <span style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
            Last updated: {secAgo}s ago
          </span>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '60px' }}>Loading...</div>
      ) : appointments.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
        }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>📋</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>No appointments found</div>
        </div>
      ) : (
        <div style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          overflow: 'hidden',
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-card)' }}>
                  {['#ID', 'Phone', 'Doctor', 'Specialization', 'Slot', 'Status', 'Action'].map(h => (
                    <th key={h} style={{
                      padding: '12px 16px',
                      textAlign: 'left',
                      fontSize: '12px',
                      fontWeight: '600',
                      color: 'var(--text-secondary)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      whiteSpace: 'nowrap',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt, i) => (
                  <tr key={appt.id} style={{
                    borderBottom: i < appointments.length - 1 ? '1px solid var(--border)' : 'none',
                    transition: 'background 0.1s',
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '14px 16px', fontSize: '13px', color: 'var(--accent)', fontWeight: '600' }}>#{appt.id}</td>
                    <td style={{ padding: '14px 16px', fontSize: '13px' }}>{appt.user_phone}</td>
                    <td style={{ padding: '14px 16px', fontSize: '13px', fontWeight: '500' }}>{appt.doctor_name}</td>
                    <td style={{ padding: '14px 16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {doctors.find(d => d.id === appt.doctor_id)?.specialization || '—'}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '13px', whiteSpace: 'nowrap' }}>{formatSlot(appt.slot)}</td>
                    <td style={{ padding: '14px 16px' }}><StatusBadge status={appt.status} /></td>
                    <td style={{ padding: '14px 16px' }}>
                      {appt.status === 'confirmed' && confirmCancel !== appt.id && (
                        <button
                          onClick={() => setConfirmCancel(appt.id)}
                          style={{
                            background: 'transparent',
                            border: '1px solid var(--error)',
                            color: 'var(--error)',
                            borderRadius: '6px',
                            padding: '4px 10px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            fontWeight: '500',
                            transition: 'background 0.15s',
                          }}
                          onMouseEnter={e => { e.target.style.background = 'var(--error)'; e.target.style.color = '#fff'; }}
                          onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--error)'; }}
                        >
                          Cancel
                        </button>
                      )}
                      {confirmCancel === appt.id && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '12px', color: 'var(--warning)' }}>Sure?</span>
                          <button
                            onClick={() => handleCancel(appt.id)}
                            style={{ background: 'var(--error)', color: '#fff', border: 'none', borderRadius: '5px', padding: '3px 8px', cursor: 'pointer', fontSize: '12px' }}
                          >Yes</button>
                          <button
                            onClick={() => setConfirmCancel(null)}
                            style={{ background: 'var(--border)', color: 'var(--text-primary)', border: 'none', borderRadius: '5px', padding: '3px 8px', cursor: 'pointer', fontSize: '12px' }}
                          >No</button>
                        </span>
                      )}
                      {appt.status === 'cancelled' && (
                        <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--border)',
            color: 'var(--text-secondary)',
            fontSize: '13px',
            background: 'var(--bg-card)',
          }}>
            Showing {appointments.length} of {appointments.length} appointments
          </div>
        </div>
      )}
    </div>
  );
}
