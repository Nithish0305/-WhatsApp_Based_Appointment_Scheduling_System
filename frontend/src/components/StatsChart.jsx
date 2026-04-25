import React, { useState, useEffect, useRef } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import api from '../api/axios';

const PIE_COLORS = { confirmed: '#238636', cancelled: '#da3633' };

function StatCard({ label, value, color, icon }) {
  return (
    <div style={{
      background: 'var(--bg-surface)',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      padding: '20px 22px',
      flex: 1,
      minWidth: '140px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
        <span style={{ fontSize: '20px' }}>{icon}</span>
        <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {label}
        </span>
      </div>
      <div style={{ fontSize: '32px', fontWeight: '700', color: color || 'var(--text-primary)' }}>
        {value}
      </div>
    </div>
  );
}

function shortName(name) {
  const parts = name.replace('Dr. ', '').split(' ');
  return parts[0];
}

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '8px 12px',
        fontSize: '13px',
      }}>
        <p style={{ fontWeight: '600' }}>{payload[0].payload.doctor_name}</p>
        <p style={{ color: 'var(--accent)' }}>Count: {payload[0].value}</p>
      </div>
    );
  }
  return null;
};

const PieTooltip = ({ active, payload, total }) => {
  if (active && payload && payload.length) {
    const pct = total > 0 ? Math.round((payload[0].value / total) * 100) : 0;
    return (
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '8px 12px',
        fontSize: '13px',
      }}>
        <p style={{ fontWeight: '600', textTransform: 'capitalize' }}>{payload[0].name}</p>
        <p>Count: {payload[0].value}</p>
        <p>Percentage: {pct}%</p>
      </div>
    );
  }
  return null;
};

export default function StatsChart() {
  const [stats, setStats] = useState(null);
  const [secAgo, setSecAgo] = useState(0);
  const intervalRef = useRef(null);
  const tickRef = useRef(null);

  const fetchStats = async (silent = false) => {
    try {
      const res = await api.get('/appointments/stats');
      setStats(res.data);
      setSecAgo(0);
    } catch {}
  };

  useEffect(() => {
    fetchStats();
    intervalRef.current = setInterval(() => fetchStats(true), 15000);
    tickRef.current = setInterval(() => setSecAgo(prev => prev + 1), 1000);
    return () => {
      clearInterval(intervalRef.current);
      clearInterval(tickRef.current);
    };
  }, []);

  const totalDoctors = stats?.per_doctor?.length || 0;
  const barData = (stats?.per_doctor || []).map(d => ({
    name: shortName(d.doctor_name),
    doctor_name: d.doctor_name,
    count: d.count,
  }));
  const pieData = [
    { name: 'confirmed', value: stats?.confirmed || 0 },
    { name: 'cancelled', value: stats?.cancelled || 0 },
  ].filter(d => d.value > 0);

  const noData = !stats || stats.total === 0;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '700' }}>Dashboard</h2>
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
      <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>
        Auto-refreshes every 15 seconds · Last updated: {secAgo}s ago
      </p>

      {/* Stat Cards */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '28px', flexWrap: 'wrap' }}>
        <StatCard label="Total Appointments" value={stats?.total ?? '—'} color="var(--accent)" icon="📊" />
        <StatCard label="Confirmed" value={stats?.confirmed ?? '—'} color="var(--success)" icon="✅" />
        <StatCard label="Cancelled" value={stats?.cancelled ?? '—'} color="var(--error)" icon="❌" />
        <StatCard label="Active Doctors" value={totalDoctors || '—'} color="var(--text-secondary)" icon="👨‍⚕️" />
      </div>

      {noData ? (
        <div style={{
          textAlign: 'center',
          padding: '60px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          color: 'var(--text-secondary)',
          fontSize: '15px',
        }}>
          No data yet. Book some appointments!
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {/* Bar Chart */}
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            padding: '20px',
          }}>
            <h3 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '20px', color: 'var(--text-secondary)' }}>
              Appointments per Doctor
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={barData} margin={{ top: 5, right: 10, bottom: 5, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262d" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(31,111,235,0.08)' }} />
                <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Pie Chart */}
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            padding: '20px',
          }}>
            <h3 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '20px', color: 'var(--text-secondary)' }}>
              Status Breakdown
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="45%"
                  innerRadius={60}
                  outerRadius={100}
                  dataKey="value"
                  label={({ cx, cy }) => (
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fill="var(--text-primary)" fontSize={22} fontWeight="700">
                      {stats.total}
                    </text>
                  )}
                  labelLine={false}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={PIE_COLORS[entry.name] || '#8b949e'} />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip total={stats.total} />} />
                <Legend
                  formatter={(value) => (
                    <span style={{ color: 'var(--text-secondary)', fontSize: '13px', textTransform: 'capitalize' }}>
                      {value}
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
