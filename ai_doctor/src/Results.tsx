import React, { useState } from 'react';
import { AlertTriangle, BookOpenCheck, ChevronDown, FileText, ExternalLink, Thermometer, HeartPulse, Droplets, Gauge, ShieldCheck, Stethoscope } from 'lucide-react';
import { BookAppointment } from './BookAppointment';

type Urgency = 'low' | 'medium' | 'high';

const URGENCY: Record<Urgency, { label: string; tone: string; dot: string }> = {
  high: { label: 'Seek care soon', tone: 'bg-clay-soft text-clay-dark', dot: 'bg-clay' },
  medium: { label: 'Worth a check-up', tone: 'bg-sun-soft text-[#8a5e0c]', dot: 'bg-sun' },
  low: { label: 'Lower urgency', tone: 'bg-leaf-soft text-leaf', dot: 'bg-leaf' },
};

const Ring = ({ pct, size = 92, stroke = 8, color = 'var(--color-moss-mid)' }: { pct: number; size?: number; stroke?: number; color?: string }) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.2,0.7,0.2,1)' }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-xl font-semibold">{Math.round(v)}%</span>
    </div>
  );
};

/** Compare a vital against a normal range and describe it in plain words. */
const vitalState = (value: string, lo: number, hi: number): { text: string; tone: string } | null => {
  const n = parseFloat(value);
  if (!value || isNaN(n)) return null;
  if (n < lo) return { text: 'Below usual', tone: 'text-sun' };
  if (n > hi) return { text: 'Above usual', tone: 'text-clay' };
  return { text: 'Typical', tone: 'text-leaf' };
};

const VitalTile = ({ icon: Icon, label, value, unit, state }: { icon: React.ElementType; label: string; value: string; unit: string; state: ReturnType<typeof vitalState> }) => (
  <div className="rounded-2xl border border-line-soft bg-paper/60 p-4">
    <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft"><Icon size={14} className="text-clay" />{label}</p>
    <p className="mt-1.5 font-display text-2xl font-medium">
      {value || '—'} <span className="font-sans text-xs font-normal text-ink-faint">{value ? unit : ''}</span>
    </p>
    {state && <p className={`mt-0.5 text-xs font-semibold ${state.tone}`}>{state.text}</p>}
  </div>
);

type GuidelineSource = { title: string; publisher?: string; specialty?: string; page?: number | null; snippet?: string };

const prettySpecialty = (s?: string) => (s ? s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '');

/** Passages from the clinical-guideline knowledge base that were retrieved while analysing the case. */
const GuidelineSources = ({ sources }: { sources: GuidelineSource[] }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  if (!sources.length) return null;
  return (
    <section>
      <h2 className="mb-1 flex items-center gap-2 text-2xl font-medium"><BookOpenCheck size={22} className="text-clay" /> Guidelines consulted</h2>
      <p className="mb-4 max-w-2xl text-sm leading-relaxed text-ink-soft">
        While analysing your case, these passages were retrieved from clinical references and given to the AI as context. They informed the
        analysis, but they don’t mean each statement above was checked against them.
      </p>
      <ol className="cf-card divide-y divide-line-soft overflow-hidden">
        {sources.map((src, i) => {
          const isOpen = openIdx === i;
          return (
            <li key={`${src.title}-${src.page}-${i}`}>
              <button onClick={() => setOpenIdx(isOpen ? null : i)} aria-expanded={isOpen} className="flex w-full items-start gap-4 px-6 py-4 text-left transition hover:bg-paper/70">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-moss-soft text-xs font-semibold text-moss">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{src.title}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
                    {src.specialty && <span className="rounded-full bg-moss-soft px-2 py-0.5 font-semibold text-moss">{prettySpecialty(src.specialty)}</span>}
                    {src.publisher && <span>{src.publisher}</span>}
                    {src.page != null && <span>· page {src.page}</span>}
                  </span>
                </span>
                <ChevronDown size={18} className={`mt-1 shrink-0 text-ink-faint transition ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && src.snippet && (
                <blockquote className="mx-6 mb-5 ml-[4.25rem] animate-fade border-l-2 border-clay pl-4 text-[15px] italic leading-relaxed text-ink-soft">
                  “{src.snippet}”
                </blockquote>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export const Results = ({ patientProfile, patientData, vitals, symptoms, finalReportData, finalReportUrl }: any) => {
  const [open, setOpen] = useState<number | null>(0);

  const bmi = patientData.weight && patientData.height ? (patientData.weight / Math.pow(patientData.height / 100, 2)).toFixed(1) : null;

  const rawInput = finalReportData?.raw_input?.patient_data;
  const primarySymptoms = rawInput?.symptoms && rawInput.symptoms !== 'No symptoms reported'
    ? rawInput.symptoms
    : symptoms.length > 0 ? symptoms.map((s: any) => s.name).join(', ') : 'N/A';

  const analysis = finalReportData?.final_analysis?.analysis;
  const diagnoses: { condition: string; confidence: number; evidence: string[]; urgency: Urgency }[] = [];
  if (analysis?.probable_diagnosis) {
    diagnoses.push({
      condition: analysis.probable_diagnosis.condition || 'Unknown',
      confidence: analysis.probable_diagnosis.confidence || 0,
      evidence: analysis.probable_diagnosis.evidence || [],
      urgency: (analysis.probable_diagnosis.urgency || 'low').toLowerCase(),
    });
  }
  if (analysis?.differential_diagnosis) {
    const base = Math.max(10, (analysis.probable_diagnosis?.confidence || 80) - 15);
    analysis.differential_diagnosis.forEach((d: any, i: number) =>
      diagnoses.push({ condition: d.condition, confidence: Math.max(5, base - i * 15), evidence: [d.reasoning].filter(Boolean), urgency: 'low' }),
    );
  }

  const top = diagnoses[0];
  const others = diagnoses.slice(1);
  const topUrgency = URGENCY[top?.urgency] ?? URGENCY.low;
  const isHigh = top?.urgency === 'high';

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 animate-fade">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-moss">Your report</p>
      <h1 className="mt-2 text-4xl font-medium sm:text-5xl">Here’s what we found, {patientProfile.name?.split(' ')[0]}.</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        A preliminary, AI-assisted read based on your answers and records. It’s a starting point for a conversation with a clinician — not a diagnosis.
      </p>

      {isHigh && (
        <div role="alert" className="mt-8 flex items-start gap-4 rounded-3xl border border-clay/30 bg-clay-soft p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-clay text-paper"><AlertTriangle size={22} /></span>
          <div>
            <p className="font-display text-xl font-medium text-clay-dark">This looks like it needs prompt attention.</p>
            <p className="mt-1 text-sm text-clay-dark/90">
              The most likely cause, <strong>{top.condition}</strong>, can be urgent. Please contact a doctor or emergency services if symptoms are severe or getting worse.
            </p>
          </div>
        </div>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          {/* Top finding */}
          <section className="cf-card relative overflow-hidden p-7 sm:p-9">
            <div aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-moss-soft" />
            {top ? (
              <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
                <Ring pct={top.confidence} size={112} stroke={9} color={isHigh ? 'var(--color-clay)' : 'var(--color-moss-mid)'} />
                <div>
                  <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${topUrgency.tone}`}>
                    <span className={`h-2 w-2 rounded-full ${topUrgency.dot}`} /> {topUrgency.label}
                  </span>
                  <p className="mt-3 text-sm font-semibold text-ink-soft">Most likely</p>
                  <h2 className="text-3xl font-medium leading-tight sm:text-4xl">{top.condition}</h2>
                </div>
              </div>
            ) : (
              <p className="relative text-ink-soft">No analysis available yet.</p>
            )}

            {top && top.evidence.length > 0 && (
              <div className="relative mt-7 border-t border-line pt-6">
                <p className="mb-3 text-sm font-semibold text-ink-soft">Why this came up</p>
                <ul className="space-y-2.5">
                  {top.evidence.map((e, i) => (
                    <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-moss-mid" /> {e}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Other possibilities */}
          {others.length > 0 && (
            <section>
              <h2 className="mb-4 text-2xl font-medium">Other possibilities</h2>
              <div className="cf-card divide-y divide-line-soft overflow-hidden">
                {others.map((d, i) => {
                  const idx = i + 1;
                  const isOpen = open === idx;
                  return (
                    <div key={idx}>
                      <button onClick={() => setOpen(isOpen ? null : idx)} aria-expanded={isOpen} className="flex w-full items-center gap-4 px-6 py-4 text-left transition hover:bg-paper/70">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-moss-soft text-sm font-semibold text-moss">{idx + 1}</span>
                        <span className="flex-1 font-semibold">{d.condition}</span>
                        <span className="hidden w-28 sm:block">
                          <span className="block h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-moss-mid" style={{ width: `${d.confidence}%` }} /></span>
                        </span>
                        <span className="w-10 text-right text-sm font-semibold text-ink-soft">{d.confidence}%</span>
                        <ChevronDown size={18} className={`text-ink-faint transition ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && d.evidence.length > 0 && (
                        <div className="animate-fade px-6 pb-5 pl-[4.5rem] text-[15px] leading-relaxed text-ink-soft">{d.evidence.join(' ')}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Citations */}
          <GuidelineSources sources={Array.isArray(finalReportData?.guideline_sources) ? finalReportData.guideline_sources : []} />

          {/* PDF */}
          {finalReportUrl && (
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-2xl font-medium"><FileText size={22} className="text-clay" /> Full clinical report</h2>
                <a href={finalReportUrl} target="_blank" rel="noopener noreferrer" className="cf-btn-ghost px-4 py-2 text-sm">
                  Open PDF <ExternalLink size={15} />
                </a>
              </div>
              <iframe src={finalReportUrl} title="Generated Report" className="h-[520px] w-full rounded-3xl border border-line bg-card shadow-soft" />
            </section>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          <section className="cf-card p-6">
            <h3 className="flex items-center gap-2 text-xl font-medium"><Stethoscope size={19} className="text-clay" /> About this visit</h3>
            <dl className="mt-4 space-y-3 text-sm">
              {[
                ['Name', patientProfile.name || 'N/A'],
                ['Age', patientProfile.age ? `${patientProfile.age} years` : 'N/A'],
                ['Gender', patientProfile.gender || 'N/A'],
                ['BMI', bmi || 'N/A'],
                ['Symptoms', primarySymptoms],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-line-soft pb-3 last:border-0 last:pb-0">
                  <dt className="text-ink-soft">{k}</dt>
                  <dd className="max-w-[60%] text-right font-medium capitalize">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="cf-card p-6">
            <h3 className="text-xl font-medium">Your vitals</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <VitalTile icon={Thermometer} label="Temp" value={vitals.temperature} unit="°F" state={vitalState(vitals.temperature, 97, 99.5)} />
              <VitalTile icon={HeartPulse} label="Heart rate" value={vitals.pulse} unit="bpm" state={vitalState(vitals.pulse, 60, 100)} />
              <VitalTile icon={Gauge} label="BP" value={vitals.bp_systolic ? `${vitals.bp_systolic}/${vitals.bp_diastolic || '–'}` : ''} unit="mmHg" state={vitalState(vitals.bp_systolic, 90, 129)} />
              <VitalTile icon={Droplets} label="SpO₂" value={vitals.spo2} unit="%" state={vitalState(vitals.spo2, 95, 100)} />
            </div>
          </section>

          {finalReportData?.interview_summary && (
            <section className="cf-card p-6">
              <h3 className="flex items-center gap-2 text-xl font-medium"><ShieldCheck size={19} className="text-clay" /> How sure are we?</h3>
              <div className="mt-4 flex items-center gap-4">
                <Ring pct={Math.round((finalReportData.interview_summary.final_confidence || 0) * 100)} size={76} stroke={7} />
                <p className="text-sm leading-relaxed text-ink-soft">
                  After <strong className="text-ink">{finalReportData.interview_summary.total_turns}</strong> rounds of questions.
                </p>
              </div>
              {finalReportData.interview_summary.unavailable_information?.length > 0 && (
                <div className="mt-4 rounded-2xl bg-paper p-4">
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-faint">Couldn’t confirm</p>
                  <ul className="space-y-1 text-sm text-ink-soft">
                    {finalReportData.interview_summary.unavailable_information.map((item: string, i: number) => <li key={i}>· {item}</li>)}
                  </ul>
                </div>
              )}
            </section>
          )}

          <BookAppointment patientId={patientProfile.id} />
        </aside>
      </div>
    </div>
  );
};
