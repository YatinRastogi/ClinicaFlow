import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, X, Upload, FileText, Loader2, AlertTriangle, Check, Thermometer, HeartPulse, Wind, Droplets, Gauge } from 'lucide-react';

type Symptom = { name: string; duration: string; severity: string };

interface IntakeProps {
  patientName: string;
  patientData: { weight: string; height: string };
  setPatientData: (d: { weight: string; height: string }) => void;
  symptoms: Symptom[];
  setSymptoms: (s: Symptom[]) => void;
  vitals: { temperature: string; bp_systolic: string; bp_diastolic: string; spo2: string; pulse: string; respiratory_rate: string };
  setVitals: React.Dispatch<React.SetStateAction<IntakeProps['vitals']>>;
  labReport: File | null;
  setLabReport: (f: File | null) => void;
  healthRecord: File | null;
  setHealthRecord: (f: File | null) => void;
  onGenerateReport: () => void;
  isLoading: boolean;
}

const STEPS = ['About you', 'Symptoms', 'Vitals', 'Records'];

const COMMON_SYMPTOMS = ['Headache', 'Fever', 'Cough', 'Chest pain', 'Fatigue', 'Nausea', 'Sore throat', 'Dizziness', 'Shortness of breath', 'Stomach ache', 'Back pain', 'Rash'];

const DURATIONS = [
  { v: 'less_than_1_hour', l: '< 1 hour' },
  { v: '1_24_hours', l: 'Today' },
  { v: '1_7_days', l: 'This week' },
  { v: '1_4_weeks', l: 'Few weeks' },
  { v: 'more_than_1_month', l: 'Over a month' },
];

const SEVERITIES = [
  { v: 'mild', l: 'Mild', hint: 'Noticeable, but I can carry on', tone: 'bg-leaf-soft border-leaf text-leaf' },
  { v: 'moderate', l: 'Moderate', hint: 'Getting in the way of my day', tone: 'bg-sun-soft border-sun text-[#8a5e0c]' },
  { v: 'severe', l: 'Severe', hint: 'Hard to ignore or function', tone: 'bg-clay-soft border-clay text-clay-dark' },
];

const Seg = ({ active, onClick, children, className = '' }: { active: boolean; onClick: () => void; children: React.ReactNode; className?: string }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
      active ? className || 'border-moss bg-moss text-paper' : 'border-line bg-card text-ink-soft hover:border-moss-mid'
    }`}
  >
    {children}
  </button>
);

const VitalField = ({
  icon: Icon,
  label,
  unit,
  placeholder,
  value,
  onChange,
  step,
}: {
  icon: React.ElementType;
  label: string;
  unit: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  step?: string;
}) => (
  <label className="block rounded-2xl border border-line bg-card p-4 transition focus-within:border-moss-mid focus-within:ring-4 focus-within:ring-moss/10">
    <span className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-ink-soft">
      <Icon size={15} className="text-clay" /> {label}
    </span>
    <span className="flex items-baseline gap-2">
      <input
        type="number"
        step={step}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent font-display text-3xl font-medium text-ink placeholder:text-line focus:outline-none"
      />
      <span className="text-sm text-ink-faint">{unit}</span>
    </span>
  </label>
);

const DropZone = ({ label, hint, accept, file, onFile, icon: Icon }: { label: string; hint: string; accept: string; file: File | null; onFile: (f: File | null) => void; icon: React.ElementType }) => {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div>
      <p className="cf-label">{label} <span className="font-normal text-ink-faint">(optional)</span></p>
      <input ref={ref} type="file" accept={accept} className="hidden" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
      {file ? (
        <div className="flex items-center gap-3 rounded-2xl border border-leaf/40 bg-leaf-soft p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-card text-leaf"><Check size={20} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{file.name}</p>
            <p className="text-xs text-ink-soft">{(file.size / 1024).toFixed(0)} KB · attached</p>
          </div>
          <button type="button" onClick={() => onFile(null)} aria-label="Remove file" className="rounded-full p-1.5 text-ink-soft hover:bg-card hover:text-clay"><X size={18} /></button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); onFile(e.dataTransfer.files?.[0] ?? null); }}
          className={`flex w-full flex-col items-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${over ? 'border-moss bg-moss-soft' : 'border-line bg-card hover:border-moss-mid hover:bg-moss-soft/50'}`}
        >
          <Icon size={26} className="mb-2 text-moss-mid" />
          <span className="text-sm font-semibold text-ink">Drop a file or <span className="text-moss underline underline-offset-2">browse</span></span>
          <span className="mt-1 text-xs text-ink-faint">{hint}</span>
        </button>
      )}
    </div>
  );
};

export const IntakeWizard: React.FC<IntakeProps> = ({
  patientName, patientData, setPatientData, symptoms, setSymptoms, vitals, setVitals,
  labReport, setLabReport, healthRecord, setHealthRecord, onGenerateReport, isLoading,
}) => {
  const [step, setStep] = useState(0);
  const [custom, setCustom] = useState('');
  const [error, setError] = useState('');

  const bmi = patientData.weight && patientData.height
    ? (Number(patientData.weight) / Math.pow(Number(patientData.height) / 100, 2))
    : null;

  const addSymptom = (name: string) => {
    const n = name.trim();
    if (!n || symptoms.some((s) => s.name.toLowerCase() === n.toLowerCase())) return;
    setSymptoms([...symptoms, { name: n, duration: '', severity: 'mild' }]);
    setCustom('');
    setError('');
  };
  const removeSymptom = (i: number) => setSymptoms(symptoms.filter((_, idx) => idx !== i));
  const updateSymptom = (i: number, field: keyof Symptom, value: string) =>
    setSymptoms(symptoms.map((s, idx) => (idx === i ? { ...s, [field]: value } : s)));

  const next = () => {
    if (step === 1 && symptoms.length === 0) {
      setError('Add at least one symptom so I know where to start.');
      return;
    }
    setError('');
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };
  const back = () => { setError(''); setStep((s) => Math.max(0, s - 1)); };

  const setV = (k: keyof IntakeProps['vitals']) => (v: string) => setVitals((p) => ({ ...p, [k]: v }));
  const firstName = patientName?.split(' ')[0] || 'there';

  const heading = [
    { t: `Hi ${firstName}. Let’s start simple.`, s: 'Just two numbers — they help me interpret everything else.' },
    { t: 'What’s been bothering you?', s: 'Pick what fits, or type your own. Tell me how long and how bad.' },
    { t: 'Any readings you have to hand?', s: 'Skip anything you haven’t measured. Rough numbers are fine.' },
    { t: 'Got any records to share?', s: 'Past reports help me skip questions you’ve already answered once.' },
  ][step];

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
      {/* Progress */}
      <ol className="mb-10 flex items-center gap-2" aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2">
            <button
              type="button"
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              className="group flex w-full flex-col gap-2 text-left disabled:cursor-default"
              aria-current={i === step ? 'step' : undefined}
            >
              <span className={`h-1.5 w-full rounded-full transition-all duration-500 ${i <= step ? 'bg-moss' : 'bg-line'}`} />
              <span className={`text-xs font-semibold tracking-wide ${i === step ? 'text-moss' : i < step ? 'text-ink-soft' : 'text-ink-faint'}`}>
                <span className="hidden sm:inline">{i + 1}. </span>{label}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div key={step} className="animate-rise">
        <h1 className="text-4xl font-medium leading-tight sm:text-5xl">{heading.t}</h1>
        <p className="mt-3 max-w-xl text-lg text-ink-soft">{heading.s}</p>

        <div className="mt-10">
          {/* STEP 0 */}
          {step === 0 && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="cf-label" htmlFor="weight">Weight</label>
                  <div className="relative">
                    <input id="weight" type="number" className="cf-input pr-12 text-lg" placeholder="70" value={patientData.weight} onChange={(e) => setPatientData({ ...patientData, weight: e.target.value })} />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-faint">kg</span>
                  </div>
                </div>
                <div>
                  <label className="cf-label" htmlFor="height">Height</label>
                  <div className="relative">
                    <input id="height" type="number" className="cf-input pr-12 text-lg" placeholder="170" value={patientData.height} onChange={(e) => setPatientData({ ...patientData, height: e.target.value })} />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-faint">cm</span>
                  </div>
                </div>
              </div>
              {bmi && isFinite(bmi) && (
                <p className="animate-fade rounded-2xl bg-moss-soft px-5 py-3 text-sm text-moss">
                  Your BMI works out to <strong className="font-semibold">{bmi.toFixed(1)}</strong>. Just context — nothing to worry about on its own.
                </p>
              )}
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-8">
              <div>
                <div className="flex flex-wrap gap-2">
                  {COMMON_SYMPTOMS.filter((c) => !symptoms.some((s) => s.name.toLowerCase() === c.toLowerCase())).map((c) => (
                    <button key={c} type="button" onClick={() => addSymptom(c)} className="cf-chip"><Plus size={14} />{c}</button>
                  ))}
                </div>
                <div className="mt-4 flex gap-2">
                  <input
                    type="text"
                    className="cf-input"
                    placeholder="Something else? Type it here"
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSymptom(custom); } }}
                  />
                  <button type="button" onClick={() => addSymptom(custom)} className="cf-btn-ghost px-5" aria-label="Add symptom"><Plus size={18} /></button>
                </div>
              </div>

              <div className="space-y-4">
                {symptoms.map((s, i) => {
                  const sev = SEVERITIES.find((x) => x.v === s.severity)!;
                  return (
                    <div key={s.name} className="cf-card animate-rise p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="text-xl font-medium">{s.name}</h3>
                        <button type="button" onClick={() => removeSymptom(i)} aria-label={`Remove ${s.name}`} className="rounded-full p-1.5 text-ink-faint hover:bg-clay-soft hover:text-clay"><X size={18} /></button>
                      </div>
                      <p className="cf-label">How long?</p>
                      <div className="mb-4 flex flex-wrap gap-2">
                        {DURATIONS.map((d) => <Seg key={d.v} active={s.duration === d.v} onClick={() => updateSymptom(i, 'duration', d.v)}>{d.l}</Seg>)}
                      </div>
                      <p className="cf-label">How bad?</p>
                      <div className="flex flex-wrap gap-2">
                        {SEVERITIES.map((x) => <Seg key={x.v} active={s.severity === x.v} onClick={() => updateSymptom(i, 'severity', x.v)} className={x.tone}>{x.l}</Seg>)}
                      </div>
                      <p className="mt-2 text-xs text-ink-faint">{sev.hint}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <VitalField icon={Thermometer} label="Temperature" unit="°F" placeholder="98.6" step="0.1" value={vitals.temperature} onChange={setV('temperature')} />
              <VitalField icon={HeartPulse} label="Heart rate" unit="bpm" placeholder="72" value={vitals.pulse} onChange={setV('pulse')} />
              <div className="rounded-2xl border border-line bg-card p-4 transition focus-within:border-moss-mid focus-within:ring-4 focus-within:ring-moss/10">
                <span className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-ink-soft"><Gauge size={15} className="text-clay" /> Blood pressure</span>
                <span className="flex items-baseline gap-2">
                  <input aria-label="Systolic" type="number" placeholder="120" value={vitals.bp_systolic} onChange={(e) => setV('bp_systolic')(e.target.value)} className="w-full bg-transparent font-display text-3xl font-medium placeholder:text-line focus:outline-none" />
                  <span className="font-display text-2xl text-ink-faint">/</span>
                  <input aria-label="Diastolic" type="number" placeholder="80" value={vitals.bp_diastolic} onChange={(e) => setV('bp_diastolic')(e.target.value)} className="w-full bg-transparent font-display text-3xl font-medium placeholder:text-line focus:outline-none" />
                  <span className="text-sm text-ink-faint">mmHg</span>
                </span>
              </div>
              <VitalField icon={Droplets} label="Oxygen (SpO₂)" unit="%" placeholder="98" value={vitals.spo2} onChange={setV('spo2')} />
              <VitalField icon={Wind} label="Breathing rate" unit="/min" placeholder="16" value={vitals.respiratory_rate} onChange={setV('respiratory_rate')} />
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="grid gap-6 sm:grid-cols-2">
              <DropZone label="Lab reports" hint="PDF, JPG or PNG · up to 10 MB" accept=".pdf,.jpg,.png" file={labReport} onFile={setLabReport} icon={Upload} />
              <DropZone label="Previous health records" hint="PDF, DOC or DOCX · up to 10 MB" accept=".pdf,.doc,.docx" file={healthRecord} onFile={setHealthRecord} icon={FileText} />
            </div>
          )}
        </div>

        {error && (
          <div role="alert" className="mt-6 flex items-center gap-2 rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-sm text-clay-dark">
            <AlertTriangle size={16} /> {error}
          </div>
        )}

        {/* Nav */}
        <div className="mt-12 flex items-center justify-between">
          <button type="button" onClick={back} disabled={step === 0 || isLoading} className="cf-btn-ghost disabled:invisible">
            <ArrowLeft size={17} /> Back
          </button>

          {step < STEPS.length - 1 ? (
            <button type="button" onClick={next} className="cf-btn-primary px-8">
              Continue <ArrowRight size={17} />
            </button>
          ) : (
            <button
              type="button"
              disabled={isLoading}
              onClick={() => { if (symptoms.length === 0) { setStep(1); setError('Add at least one symptom so I know where to start.'); return; } onGenerateReport(); }}
              className="cf-btn-accent"
            >
              {isLoading ? <><Loader2 size={18} className="animate-spin" /> Preparing your interview…</> : <>Start my interview <ArrowRight size={17} /></>}
            </button>
          )}
        </div>
        {step === 2 || step === 3 ? (
          <p className="mt-4 text-right text-xs text-ink-faint">Everything on this step is optional.</p>
        ) : null}
      </div>
    </div>
  );
};
