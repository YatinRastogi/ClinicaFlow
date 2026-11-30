import { useState } from 'react';
import {
  ArrowRight, MessagesSquare, Route, BookOpenCheck, FlaskConical, FileHeart, Stethoscope,
  CheckCircle2, Menu, X, Sparkles, Video, ShieldAlert, Droplet,
} from 'lucide-react';
import { Wordmark } from './Logo';

interface LandingProps {
  onGetStarted: () => void;
  onSignIn: () => void;
}

const steps = [
  { n: '01', title: 'Tell us what’s wrong', body: 'Add your symptoms, a few vitals, and any lab reports or past records you have.' },
  { n: '02', title: 'Answer a few questions', body: 'A short, adaptive interview asks only what matters — one question at a time, in plain language.' },
  { n: '03', title: 'Get routed to the right lens', body: 'Your case is sent to a specialist-style analysis — cardiology, dermatology, general medicine and more.' },
  { n: '04', title: 'Take a report to your doctor', body: 'You get a readable summary with likely causes, tests to consider and what to watch for.' },
];

const features = [
  { icon: MessagesSquare, title: 'An interview, not a form', body: 'Follow-up questions are generated from your answers, so you’re never asked the same thing twice.', span: 'sm:col-span-2' },
  { icon: Route, title: 'Specialist routing', body: 'Triage decides which specialty should analyse your case.', span: '' },
  { icon: BookOpenCheck, title: 'Grounded in guidelines', body: 'Reasoning is checked against clinical practice guidelines retrieved from a local knowledge base, not only the model’s memory.', span: '' },
  { icon: FlaskConical, title: 'Reads your lab reports', body: 'Upload a PDF and the findings are summarised before the interview even starts.', span: '' },
  { icon: FileHeart, title: 'A report you can hand over', body: 'Everything is compiled into a clean, printable PDF with ranked possibilities and reasoning.', span: '' },
];

const Reveal = ({ children }: { children: React.ReactNode }) => <div className="animate-rise">{children}</div>;

/** A static illustration of the interview screen — shows the product without claiming results. */
const InterviewMock = () => (
  <div className="relative mx-auto w-full max-w-xl" aria-hidden="true">
    <div className="absolute -inset-6 -z-10 rounded-[3rem] bg-moss-soft/70 blur-2xl" />
    <div className="cf-card overflow-hidden shadow-lift">
      <div className="flex items-center gap-2 border-b border-line-soft px-5 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-clay/70" /><span className="h-2.5 w-2.5 rounded-full bg-sun/70" /><span className="h-2.5 w-2.5 rounded-full bg-leaf/70" />
        <span className="ml-3 text-xs font-medium text-ink-faint">A few quick questions · 2 answered</span>
      </div>
      <div className="grid sm:grid-cols-[1.35fr_1fr]">
        <div className="p-6">
          <p className="text-xs text-ink-faint">Earlier</p>
          <p className="mt-1 border-l-2 border-line pl-3 text-sm text-ink-soft"><span className="text-moss">You:</span> About two days, got worse last night.</p>
          <h3 className="mt-6 font-display text-2xl font-medium leading-snug">Have you been able to keep fluids down?</h3>
          <div className="mt-5 flex flex-wrap gap-2">
            {['Yes', 'No', 'Not sure'].map((c) => <span key={c} className="cf-chip">{c}</span>)}
          </div>
          <div className="mt-5 flex items-center gap-2 rounded-full border border-line bg-paper py-1.5 pl-4 pr-1.5 text-sm text-ink-faint">
            Type your answer…
            <span className="ml-auto flex h-8 w-8 items-center justify-center rounded-full bg-moss text-paper"><ArrowRight size={15} /></span>
          </div>
        </div>
        <div className="border-t border-line-soft bg-paper/70 p-5 sm:border-l sm:border-t-0">
          <p className="font-display text-base font-medium">What I understand so far</p>
          <ul className="mt-3 space-y-2.5 text-xs">
            {[['Duration', '2 days'], ['Fever', '102 °F'], ['Vomiting', 'Yes, since last night'], ['Allergies', 'None known']].map(([k, v]) => (
              <li key={k} className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-leaf" /><span><span className="block font-semibold uppercase tracking-wider text-ink-faint">{k}</span><span className="text-sm text-ink">{v}</span></span></li>
            ))}
          </ul>
        </div>
      </div>
    </div>
    <p className="mt-3 text-center text-xs text-ink-faint">Illustration of the interview screen</p>
  </div>
);

export default function Landing({ onGetStarted, onSignIn }: LandingProps) {
  const [menu, setMenu] = useState(false);
  const links = [['How it works', '#how'], ['Features', '#features'], ['For clinicians', '#clinicians']];

  return (
    <div className="min-h-screen">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-line/70 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Wordmark />
          <nav className="hidden items-center gap-8 md:flex" aria-label="Sections">
            {links.map(([l, h]) => <a key={h} href={h} className="text-sm font-semibold text-ink-soft transition hover:text-moss">{l}</a>)}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <button onClick={onSignIn} className="px-3 py-2 text-sm font-semibold text-ink-soft transition hover:text-moss">Sign in</button>
            <button onClick={onGetStarted} className="cf-btn-primary px-5 py-2.5 text-sm">Get started</button>
          </div>
          <button className="md:hidden" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu}>{menu ? <X size={24} /> : <Menu size={24} />}</button>
        </div>
        {menu && (
          <div className="animate-fade border-t border-line-soft px-5 pb-5 pt-3 md:hidden">
            {links.map(([l, h]) => <a key={h} href={h} onClick={() => setMenu(false)} className="block py-2.5 font-semibold text-ink-soft">{l}</a>)}
            <div className="mt-3 flex gap-3">
              <button onClick={onSignIn} className="cf-btn-ghost flex-1 py-2.5 text-sm">Sign in</button>
              <button onClick={onGetStarted} className="cf-btn-primary flex-1 py-2.5 text-sm">Get started</button>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-20">
        <Reveal>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-semibold text-moss">
            <Sparkles size={13} /> AI-assisted pre-visit care
          </span>
          <h1 className="mt-6 text-5xl font-medium leading-[1.05] sm:text-6xl lg:text-[4.2rem]">
            Talk it through <em className="font-normal text-clay">before</em> you see the doctor.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
            ClinicaFlow interviews you like a thoughtful clinician would — one clear question at a time — then turns the conversation into a
            report you can take to your appointment. Doctors get the same context in seconds.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <button onClick={onGetStarted} className="cf-btn-accent px-8 py-3.5 text-base">Start a check-in <ArrowRight size={18} /></button>
            <a href="#how" className="cf-btn-ghost px-6 py-3.5 text-base">See how it works</a>
          </div>
          <p className="mt-6 flex items-start gap-2 text-sm text-ink-faint">
            <ShieldAlert size={16} className="mt-0.5 shrink-0" />
            Preliminary information only — not a diagnosis. In an emergency, call your local emergency number.
          </p>
        </Reveal>
        <InterviewMock />
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 border-y border-line bg-card/60">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-moss">How it works</p>
          <h2 className="mt-3 max-w-2xl text-4xl font-medium sm:text-5xl">From “something’s off” to a clear summary.</h2>
          <ol className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <li key={s.n} className="relative">
                <span className="font-display text-6xl font-light text-clay/30">{s.n}</span>
                <h3 className="-mt-2 text-xl font-medium">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20 sm:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-moss">What’s inside</p>
        <h2 className="mt-3 max-w-2xl text-4xl font-medium sm:text-5xl">Built like a clinic workflow, not a chatbot.</h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, body, span }) => (
            <div key={title} className={`cf-card p-7 transition hover:-translate-y-0.5 hover:shadow-lift ${span}`}>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-moss-soft text-moss"><Icon size={22} /></span>
              <h3 className="mt-5 text-2xl font-medium">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Clinicians */}
      <section id="clinicians" className="scroll-mt-20 bg-moss text-paper">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-2">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-paper/60"><Stethoscope size={16} /> For clinicians</p>
            <h2 className="mt-3 text-4xl font-medium sm:text-5xl">Walk in already informed.</h2>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-paper/75">
              Before each appointment you see a pre-visit snapshot, the patient’s history, and prescriptions in one place — and you can ask
              questions about their records in plain English.
            </p>
            <ul className="mt-8 space-y-3 text-[15px]">
              {['Daily schedule with one-tap video join', 'AI brief of history, medicines and reports', 'Ask-the-record assistant for quick lookups', 'Prescribe and track medicines per patient'].map((t) => (
                <li key={t} className="flex items-center gap-3"><CheckCircle2 size={18} className="shrink-0 text-[#f2b49f]" />{t}</li>
              ))}
            </ul>
          </div>
          <div className="relative rounded-[2rem] bg-paper/10 p-6 backdrop-blur-sm" aria-hidden="true">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-paper/60">Up next · Today, 10:00 AM</p>
            <div className="mt-4 flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-paper/15 font-display text-xl font-semibold">A</span>
              <div>
                <p className="font-display text-2xl">Sample Patient</p>
                <p className="flex items-center gap-3 text-sm text-paper/70"><span>34 yrs</span><span className="inline-flex items-center gap-1"><Droplet size={12} /> O+</span><span className="inline-flex items-center gap-1"><Video size={12} /> Online</span></p>
              </div>
            </div>
            <div className="mt-5 rounded-2xl bg-paper/10 p-4">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-paper/70"><Sparkles size={13} /> Pre-visit snapshot</p>
              <p className="mt-2 font-display text-lg">Acute viral upper respiratory infection</p>
              <div className="mt-2 flex items-center gap-3 text-sm"><span className="rounded-full bg-sun-soft px-3 py-0.5 text-xs font-semibold text-[#8a5e0c]">Medium urgency</span><span className="text-paper/70">Sample data</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* Honest note + CTA */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <h2 className="text-4xl font-medium sm:text-5xl">Helpful, and honest about its limits.</h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-soft">
              ClinicaFlow is a decision-support and preparation tool. It can miss things, and it never replaces a clinician. Every report
              says so, and urgent findings are flagged clearly so you know when not to wait.
            </p>
          </div>
          <div className="cf-card relative overflow-hidden p-8 sm:p-10">
            <div aria-hidden="true" className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-clay-soft" />
            <h3 className="relative text-3xl font-medium">Ready when you are.</h3>
            <p className="relative mt-2 text-ink-soft">It takes a few minutes. You can say “I don’t know” to anything.</p>
            <div className="relative mt-7 flex flex-wrap gap-3">
              <button onClick={onGetStarted} className="cf-btn-accent">Create your profile <ArrowRight size={17} /></button>
              <button onClick={onSignIn} className="cf-btn-ghost">I already have an account</button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-8 text-sm text-ink-faint sm:flex-row sm:items-center sm:px-8">
          <Wordmark />
          <p className="max-w-md">Built with React, FastAPI, LangGraph and ChromaDB. For information only — not medical advice.</p>
        </div>
      </footer>
    </div>
  );
}
