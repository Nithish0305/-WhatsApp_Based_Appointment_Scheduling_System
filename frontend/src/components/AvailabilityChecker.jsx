import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../api/axios';

function today() {
  return new Date().toISOString().split('T')[0];
}

function formatHour(slot) {
  return new Date(slot).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export default function AvailabilityChecker() {
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(today());
  const [slots, setSlots] = useState([]);
  const [doctorName, setDoctorName] = useState('');
  const [loading, setLoading] = useState(false);
  const [bookingSlot, setBookingSlot] = useState(null);
  const [phone, setPhone] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    api.get('/doctors/').then(res => {
      setDoctors(res.data);
      if (res.data.length > 0) setDoctorId(res.data[0].id);
    }).catch(() => {});
  }, []);

  const checkSlots = async () => {
    if (!doctorId || !date) {
      toast.error('Select a doctor and date');
      return;
    }
    // Bug 4c: reject past dates before hitting the API
    if (date < today()) {
      toast.error("Please select today's date or a future date");
      return;
    }
    setLoading(true);
    setSlots([]);
    try {
      const res = await api.get('/appointments/available', { params: { doctor_id: doctorId, date } });
      setSlots(res.data.slots);
      setDoctorName(res.data.doctor_name);
    } catch {
      toast.error('Failed to fetch availability');
    } finally {
      setLoading(false);
    }
  };

  const confirmBooking = async (slot) => {
    if (!phone.trim()) {
      toast.error('Enter your phone number');
      return;
    }
    setBookingLoading(true);
    try {
      await api.post('/appointments/', {
        user_phone: phone,
        doctor_id: parseInt(doctorId),
        slot,
      });
      toast.success('Appointment booked!');
      setBookingSlot(null);
      setPhone('');
      checkSlots();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail?.detail) toast.error(detail.detail);
      else toast.error('Failed to book slot');
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '20px' }}>Check Slot Availability</h2>

      {/* Controls */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '28px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500' }}>Doctor</label>
          <select
            value={doctorId}
            onChange={e => setDoctorId(e.target.value)}
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '8px 12px',
              color: 'var(--text-primary)',
              fontSize: '14px',
              outline: 'none',
              minWidth: '220px',
            }}
          >
            {doctors.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500' }}>Date</label>
          <input
            type="date"
            value={date}
            min={today()}
            onChange={e => setDate(e.target.value)}
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '8px 12px',
              color: 'var(--text-primary)',
              fontSize: '14px',
              outline: 'none',
              colorScheme: 'dark',
            }}
          />
        </div>

        <button
          onClick={checkSlots}
          disabled={loading}
          style={{
            background: loading ? 'var(--border)' : 'var(--accent)',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: '8px 20px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            transition: 'background 0.15s',
            height: '38px',
            alignSelf: 'flex-end',
          }}
          onMouseEnter={e => { if (!loading) e.target.style.background = 'var(--accent-hover)'; }}
          onMouseLeave={e => { if (!loading) e.target.style.background = 'var(--accent)'; }}
        >
          {loading ? 'Checking...' : 'Check'}
        </button>
      </div>

      {/* Results grid */}
      {slots.length > 0 && (
        <div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '16px' }}>
            Availability for <strong style={{ color: 'var(--text-primary)' }}>{doctorName}</strong> on <strong style={{ color: 'var(--text-primary)' }}>{date}</strong>
          </p>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '12px',
          }}>
            {slots.map((s, i) => (
              <div key={i}>
                <div style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderLeft: `4px solid ${s.available ? 'var(--success)' : 'var(--error)'}`,
                  borderRadius: '10px',
                  padding: '14px',
                  transition: 'border-color 0.15s',
                }}>
                  <div style={{
                    fontSize: '16px',
                    fontWeight: '700',
                    marginBottom: '8px',
                  }}>
                    {formatHour(s.slot)}
                  </div>
                  <span style={{
                    background: s.available ? 'var(--success)' : 'var(--error)',
                    color: '#fff',
                    padding: '2px 8px',
                    borderRadius: '10px',
                    fontSize: '11px',
                    fontWeight: '600',
                  }}>
                    {s.available ? 'Available' : 'Booked'}
                  </span>

                  {s.available && (
                    <div style={{ marginTop: '10px' }}>
                      {bookingSlot === s.slot ? (
                        <div>
                          <input
                            type="tel"
                            placeholder="+91XXXXXXXXXX"
                            value={phone}
                            onChange={e => setPhone(e.target.value)}
                            style={{
                              width: '100%',
                              background: 'var(--bg-card)',
                              border: '1px solid var(--border)',
                              borderRadius: '6px',
                              padding: '6px 8px',
                              color: 'var(--text-primary)',
                              fontSize: '12px',
                              outline: 'none',
                              marginBottom: '6px',
                            }}
                          />
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              onClick={() => confirmBooking(s.slot)}
                              disabled={bookingLoading}
                              style={{
                                flex: 1,
                                background: 'var(--accent)',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '5px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: '500',
                              }}
                            >
                              {bookingLoading ? '...' : 'Confirm'}
                            </button>
                            <button
                              onClick={() => { setBookingSlot(null); setPhone(''); }}
                              style={{
                                background: 'var(--border)',
                                color: 'var(--text-primary)',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '5px 8px',
                                cursor: 'pointer',
                                fontSize: '12px',
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setBookingSlot(s.slot)}
                          style={{
                            width: '100%',
                            background: 'var(--accent)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '6px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            fontWeight: '500',
                            marginTop: '4px',
                            transition: 'background 0.15s',
                          }}
                          onMouseEnter={e => e.target.style.background = 'var(--accent-hover)'}
                          onMouseLeave={e => e.target.style.background = 'var(--accent)'}
                        >
                          Book This Slot
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {slots.length === 0 && !loading && (
        <div style={{
          textAlign: 'center',
          padding: '60px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          color: 'var(--text-secondary)',
        }}>
          Select a doctor and date, then click Check to view available slots
        </div>
      )}
    </div>
  );
}
