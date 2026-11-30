import React, { useState, useEffect } from 'react';
import { Video, LogOut, ArrowRight, CalendarClock, Users, CalendarCheck2, Sparkles, Droplet } from 'lucide-react';
import { DoctorDashboard } from './DoctorDashboard';
import { Wordmark } from './Logo';

const URGENCY_STYLE: Record<string, { label: string; tone: string }> = {
  high: { label: 'High urgency', tone: 'bg-clay text-paper' },
  medium: { label: 'Medium urgency', tone: 'bg-sun-soft text-[#8a5e0c]' },
  low: { label: 'Low urgency', tone: 'bg-leaf-soft text-leaf' },
};

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

const meetingUrl = (a: any): string | undefined => a.meeting?.link || a.meeting_link || undefined;
const isVideo = (a: any) => a.appointment_type?.includes('video') || !!meetingUrl(a);

const Avatar = ({ name, size = 'md' }: { name?: string; size?: 'md' | 'lg' }) => (
  <span
    className={`flex shrink-0 items-center justify-center rounded-full bg-moss-soft font-display font-semibold text-moss ${
      size === 'lg' ? 'h-16 w-16 text-2xl' : 'h-11 w-11 text-lg'
    }`}
  >
    {name?.charAt(0)?.toUpperCase() || '?'}
  </span>
);

export const DoctorPortal = ({ onLogout, doctorProfile }: { onLogout: () => void; doctorProfile: any }) => {
  const [schedule, setSchedule] = useState<any[]>([]);
  const [selectedAppointment, setSelectedAppointment] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [nextBrief, setNextBrief] = useState<any | null>(null);

  const fetchSchedule = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/doctors/${doctorProfile.id}/schedule`);
      if (res.ok) {
        const data = await res.json();
        setSchedule(data.schedule || []);
      }
    } catch (e) {
      console.error('Error fetching schedule', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedule();
  }, [doctorProfile.id]);

  const active = schedule
    .filter((a) => a.status !== 'Completed')
    .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
  const upNext = active.find((a) => new Date(a.time).getTime() > Date.now() - 30 * 60 * 1000) ?? active[0];
  const uniquePatients: any[] = Array.from(new Map(schedule.filter((a) => a.patient).map((a) => [a.patient.id, a.patient])).values());
  const todayCount = active.filter((a) => dayLabel(a.time) === 'Today').length;
  const videoCount = active.filter(isVideo).length;

  // Pre-visit snapshot for the next patient, from their latest saved intake report (no LLM call).
  const nextPatientId = upNext?.patient?.id;
  useEffect(() => {
    setNextBrief(null);
    if (!nextPatientId) return;
    fetch(`http://127.0.0.1:8000/api/patients/${nextPatientId}/reports`)
      .then((r) => r.json())
      .then((d) => setNextBrief((d.reports || [])[0] ?? null))
      .catch(() => setNextBrief(null));
  }, [nextPatientId]);

  const briefAnalysis = nextBrief?.data?.final_analysis?.analysis?.probable_diagnosis;
  const briefSymptoms = nextBrief?.data?.raw_input?.patient_data?.symptoms;
  const briefUrgency = URGENCY_STYLE[(briefAnalysis?.urgency || '').toLowerCase()];

  // Group the schedule by day, preserving order
  const grouped: { label: string; items: any[] }[] = [];
  active.forEach((a) => {
    const label = dayLabel(a.time);
    const g = grouped.find((x) => x.label === label);
    g ? g.items.push(a) : grouped.push({ label, items: [a] });
  });

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 h-16 border-b border-line/80 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <button onClick={() => { setSelectedAppointment(null); fetchSchedule(); }} aria-label="Home">
              <Wordmark />
            </button>
            <span className="hidden rounded-full bg-moss px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-paper sm:inline">Clinician</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium text-ink-soft sm:inline">{doctorProfile.name}</span>
            <Avatar name={doctorProfile.name} />
            <button onClick={onLogout} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-ink-soft transition hover:bg-clay-soft hover:text-clay-dark">
              <LogOut size={16} /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {selectedAppointment ? (
        <DoctorDashboard
          appointment={selectedAppointment}
          doctorId={doctorProfile.id}
          onBack={() => {
            setSelectedAppointment(null);
            fetchSchedule();
          }}
        />
      ) : (
        <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 animate-fade">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-moss">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="mt-2 text-4xl font-medium sm:text-5xl">
            {greeting()}, <em className="font-normal text-clay">{doctorProfile.name?.replace(/^Dr\.?\s*/i, 'Dr. ')}</em>.
          </h1>
          <p className="mt-3 text-ink-soft">
            {isLoading
              ? 'Loading your day…'
              : active.length === 0
              ? 'Nothing on your schedule. Enjoy the quiet.'
              : `You have ${todayCount} appointment${todayCount === 1 ? '' : 's'} today and ${active.length} upcoming overall.`}
          </p>

          {/* Stats */}
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              { icon: CalendarClock, label: 'Today', value: todayCount, sub: 'appointments' },
              { icon: Video, label: 'Online', value: videoCount, sub: 'video consults upcoming' },
              { icon: Users, label: 'Patients', value: uniquePatients.length, sub: 'in your directory' },
            ].map(({ icon: Icon, label, value, sub }) => (
              <div key={label} className="cf-card flex items-center gap-4 p-5">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-moss-soft text-moss"><Icon size={22} /></span>
                <div>
                  <p className="font-display text-3xl font-medium leading-none">{isLoading ? '–' : value}</p>
                  <p className="mt-1 text-sm text-ink-soft"><span className="font-semibold text-ink">{label}</span> · {sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Up next */}
          {upNext && (
            <section className="relative mt-10 overflow-hidden rounded-[2rem] bg-moss p-7 text-paper shadow-lift sm:p-9">
              <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border border-paper/10" />
              <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-48 w-48 rounded-full border border-paper/10" />
              <p className="relative text-sm font-semibold uppercase tracking-[0.16em] text-paper/60">Up next · {dayLabel(upNext.time)}, {timeOf(upNext.time)}</p>
              <div className="relative mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex items-center gap-5">
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-paper/12 font-display text-2xl font-semibold">
                    {upNext.patient?.name?.charAt(0) || '?'}
                  </span>
                  <div>
                    <h2 className="text-3xl font-medium sm:text-4xl">{upNext.patient?.name || 'Unknown patient'}</h2>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-paper/75">
                      <span>{upNext.patient?.age} yrs</span>
                      {upNext.patient?.blood_group && <span className="inline-flex items-center gap-1"><Droplet size={13} /> {upNext.patient.blood_group}</span>}
                      {isVideo(upNext) && <span className="inline-flex items-center gap-1"><Video size={13} /> Online consultation</span>}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  {meetingUrl(upNext) && (
                    <a href={meetingUrl(upNext)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-paper px-5 py-3 text-[15px] font-semibold text-moss transition hover:bg-white">
                      <Video size={17} /> Join meeting
                    </a>
                  )}
                  <button onClick={() => setSelectedAppointment(upNext)} className="inline-flex items-center gap-2 rounded-full bg-clay px-5 py-3 text-[15px] font-semibold text-paper transition hover:bg-clay-dark">
                    Open patient file <ArrowRight size={17} />
                  </button>
                </div>
              </div>

              {/* AI pre-visit brief */}
              <div className="relative mt-7 rounded-2xl bg-paper/10 p-5 backdrop-blur-sm">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-paper/70"><Sparkles size={14} /> Pre-visit snapshot</p>
                {briefAnalysis ? (
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-8">
                    <div className="min-w-0">
                      <p className="text-xs text-paper/60">AI’s leading impression</p>
                      <p className="font-display text-xl">{briefAnalysis.condition}</p>
                    </div>
                    {briefUrgency && <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${briefUrgency.tone}`}>{briefUrgency.label}</span>}
                    {typeof briefAnalysis.confidence === 'number' && <p className="text-sm text-paper/75">{briefAnalysis.confidence}% confidence</p>}
                    {briefSymptoms && briefSymptoms !== 'No symptoms reported' && (
                      <p className="min-w-0 truncate text-sm text-paper/75">Reported: {briefSymptoms}</p>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-paper/70">{nextBrief === null ? 'No intake report on file for this patient yet.' : 'No analysis in the latest report.'}</p>
                )}
              </div>
            </section>
          )}

          {/* Schedule */}
          <section className="mt-12">
            <h2 className="flex items-center gap-2.5 text-3xl font-medium"><CalendarCheck2 size={24} className="text-clay" /> Schedule</h2>

            {isLoading ? (
              <div className="cf-card mt-6 p-12 text-center text-ink-soft">Loading…</div>
            ) : grouped.length === 0 ? (
              <div className="cf-card mt-6 p-12 text-center text-ink-soft">No active appointments.</div>
            ) : (
              <div className="mt-6 space-y-8">
                {grouped.map((g) => (
                  <div key={g.label}>
                    <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-ink-faint">{g.label}</p>
                    <ul className="space-y-3">
                      {g.items.map((appt) => {
                        const link = meetingUrl(appt);
                        return (
                          <li key={appt.appointment_id ?? appt.time} className="cf-card group flex flex-col gap-4 p-4 transition hover:shadow-lift sm:flex-row sm:items-center sm:p-5">
                            <button onClick={() => setSelectedAppointment(appt)} className="flex flex-1 items-center gap-5 text-left">
                              <div className="w-20 shrink-0 border-r border-line pr-5 text-center">
                                <p className="font-display text-xl font-medium leading-tight">{timeOf(appt.time).replace(/\s?(am|pm)/i, '')}</p>
                                <p className="text-xs font-semibold uppercase text-ink-faint">{timeOf(appt.time).match(/am|pm/i)?.[0]}</p>
                              </div>
                              <Avatar name={appt.patient?.name} />
                              <div className="min-w-0">
                                <p className="truncate text-lg font-semibold">{appt.patient?.name || 'Unknown'}</p>
                                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
                                  <span>{appt.patient?.age} yrs</span>
                                  {isVideo(appt) && <span className="inline-flex items-center gap-1 rounded-full bg-moss-soft px-2 py-0.5 text-xs font-medium text-moss"><Video size={11} /> Online</span>}
                                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${appt.status === 'Scheduled' ? 'bg-leaf-soft text-leaf' : 'bg-line-soft text-ink-soft'}`}>{appt.status}</span>
                                </p>
                              </div>
                            </button>
                            <div className="flex items-center gap-2 sm:shrink-0">
                              {link && (
                                <a href={link} target="_blank" rel="noopener noreferrer" className="cf-btn-ghost px-4 py-2 text-sm">
                                  <Video size={15} /> Join
                                </a>
                              )}
                              <button onClick={() => setSelectedAppointment(appt)} className="cf-btn-primary px-4 py-2 text-sm">
                                Open <ArrowRight size={15} />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Directory */}
          <section className="mt-14">
            <h2 className="flex items-center gap-2.5 text-3xl font-medium"><Users size={24} className="text-clay" /> Patient directory</h2>
            {isLoading ? (
              <div className="cf-card mt-6 p-12 text-center text-ink-soft">Loading…</div>
            ) : uniquePatients.length === 0 ? (
              <div className="cf-card mt-6 p-12 text-center text-ink-soft">No patients found.</div>
            ) : (
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {uniquePatients.map((p: any) => (
                  <li key={p.id} className="cf-card flex items-center gap-4 p-5">
                    <Avatar name={p.name} size="lg" />
                    <div className="min-w-0">
                      <p className="truncate font-display text-xl font-medium">{p.name}</p>
                      <p className="text-sm text-ink-soft">{p.age} yrs{p.blood_group ? ` · ${p.blood_group}` : ''}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>
      )}
    </div>
  );
};
