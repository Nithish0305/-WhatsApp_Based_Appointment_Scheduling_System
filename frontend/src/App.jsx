import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import WhatsAppSimulator from './components/WhatsAppSimulator';
import AppointmentList from './components/AppointmentList';
import AvailabilityChecker from './components/AvailabilityChecker';
import StatsChart from './components/StatsChart';

const TABS = ['Simulator', 'Appointments', 'Availability', 'Stats'];

export default function App() {
  const [activeTab, setActiveTab] = useState('Simulator');

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Toaster position="top-right" toastOptions={{
        style: {
          background: 'var(--bg-surface)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border)',
        },
      }} />
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} tabs={TABS} />
      <main style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '88px 24px 24px',
      }}>
        {activeTab === 'Simulator' && <WhatsAppSimulator />}
        {activeTab === 'Appointments' && <AppointmentList />}
        {activeTab === 'Availability' && <AvailabilityChecker />}
        {activeTab === 'Stats' && <StatsChart />}
      </main>
    </div>
  );
}
