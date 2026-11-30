import React, { useState } from 'react';
import { CalendarHeart, Loader2, CheckCircle2, AlertTriangle, Video, MessageCircle } from 'lucide-react';

/**
 * Lets a patient pick a doctor, date and free slot. Fetches booked slots so
 * double-booking is prevented, and hides slots that are in the past.
 */
export const BookAppointment = ({ patientId }: { patientId: number }) => {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState('');
  const [appointmentType, setAppointmentType] = useState('15min_video');
  const [status, setStatus] = useState<{ type: 'idle' | 'loading' | 'success' | 'error'; msg: string }>({ type: 'idle', msg: '' });
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);

  const ALL_SLOTS = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];

  React.useEffect(() => {
    fetch('http://127.0.0.1:8000/api/doctors')
      .then((res) => res.json())
      .then((data) => setDoctors(data.doctors || []))
      .catch(() => setStatus({ type: 'error', msg: 'Failed to load doctors' }));
  }, []);

  React.useEffect(() => {
    setSelectedTime('');
    if (!selectedDoctor || !selectedDate) {
      setBookedSlots([]);
      return;
    }
    fetch(`http://127.0.0.1:8000/api/doctors/${selectedDoctor}/booked-slots`)
      .then((res) => res.json())
      .then((data) => {
        const booked = (data.booked_slots || [])
          .filter((iso: string) => iso.startsWith(selectedDate))
          .map((iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
        setBookedSlots(booked);
      })
      .catch(() => setBookedSlots([]));
  }, [selectedDoctor, selectedDate]);

  const getFilteredSlots = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const isToday = selectedDate === todayStr;
    const nowPlus30 = new Date(Date.now() + 30 * 60 * 1000);
    return ALL_SLOTS.filter((slot) => {
      if (bookedSlots.includes(slot)) return false;
      if (isToday) {
        const [h, m] = slot.split(':').map(Number);
        const slotDate = new Date();
        slotDate.setHours(h, m, 0, 0);
        if (slotDate <= nowPlus30) return false;
      }
      return true;
    });
  };

  const handleBook = async () => {
    if (!selectedDoctor || !selectedDate || !selectedTime) return;
    setStatus({ type: 'loading', msg: '' });
    try {
      const dateObj = new Date(selectedDate);
      const [hours, minutes] = selectedTime.split(':');
      dateObj.setHours(parseInt(hours), parseInt(minutes), 0, 0);

      const res = await fetch('http://127.0.0.1:8000/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctor_id: parseInt(selectedDoctor),
          patient_id: patientId,
          appointment_time: dateObj.toISOString(),
          appointment_type: appointmentType,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Booking failed');
      setStatus({ type: 'success', msg: 'You’re booked. Check your email for the Google Meet link.' });
      setSelectedTime('');
    } catch (e: any) {
      setStatus({ type: 'error', msg: e.message });
    }
  };

  const filteredSlots = getFilteredSlots();
  const types = [
    { v: '15min_video', l: 'Video visit', sub: '15 min', icon: Video },
    { v: '10min_basic', l: 'Quick chat', sub: '5–10 min', icon: MessageCircle },
  ];

  return (
    <div className="cf-card p-6">
      <h3 className="flex items-center gap-2.5 text-2xl font-medium">
        <CalendarHeart className="text-clay" size={22} /> See a doctor
      </h3>
      <p className="mt-1 text-sm text-ink-soft">Take this report with you to a real conversation.</p>

      <div className="mt-6 space-y-5">
        <div>
          <label className="cf-label" htmlFor="doc">Specialist</label>
          <select id="doc" className="cf-input" value={selectedDoctor} onChange={(e) => setSelectedDoctor(e.target.value)}>
            <option value="">Choose a doctor…</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {types.map(({ v, l, sub, icon: Icon }) => (
            <button
              key={v}
              type="button"
              onClick={() => setAppointmentType(v)}
              aria-pressed={appointmentType === v}
              className={`rounded-2xl border p-3.5 text-left transition ${appointmentType === v ? 'border-moss bg-moss-soft' : 'border-line bg-card hover:border-moss-mid'}`}
            >
              <Icon size={18} className={appointmentType === v ? 'text-moss' : 'text-ink-faint'} />
              <p className="mt-2 text-sm font-semibold">{l}</p>
              <p className="text-xs text-ink-soft">{sub}</p>
            </button>
          ))}
        </div>

        <div>
          <label className="cf-label" htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            className="cf-input"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
            max={new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
          />
        </div>

        <div>
          <p className="cf-label">Time</p>
          {filteredSlots.length === 0 ? (
            <div className="flex items-center gap-2 rounded-2xl bg-clay-soft px-4 py-3 text-sm text-clay-dark">
              <AlertTriangle size={16} /> No slots left on this date — try another day.
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {filteredSlots.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTime(t)}
                  aria-pressed={selectedTime === t}
                  className={`rounded-xl border py-2 text-sm font-semibold transition ${selectedTime === t ? 'border-moss bg-moss text-paper' : 'border-line bg-card text-ink-soft hover:border-moss-mid'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={handleBook}
          disabled={!selectedDoctor || !selectedDate || !selectedTime || status.type === 'loading' || filteredSlots.length === 0}
          className="cf-btn-primary w-full"
        >
          {status.type === 'loading' ? <><Loader2 size={17} className="animate-spin" /> Booking…</> : 'Confirm appointment'}
        </button>

        {status.msg && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-2xl px-4 py-3 text-sm ${status.type === 'error' ? 'bg-clay-soft text-clay-dark' : 'bg-leaf-soft text-leaf'}`}
          >
            {status.type === 'error' ? <AlertTriangle size={16} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={16} className="mt-0.5 shrink-0" />}
            {status.msg}
          </div>
        )}
      </div>
    </div>
  );
};
