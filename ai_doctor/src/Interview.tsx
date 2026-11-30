import React from 'react';
import { ArrowUp, Sparkles, CheckCircle2, ShieldCheck } from 'lucide-react';

export interface Message {
  sender: 'ai' | 'user';
  text: string;
}

interface InterviewProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  knownFacts: Record<string, unknown>;
  confidence: number | null; // 0..1
  turn: number | null;
}

const QUICK_REPLIES = ['Yes', 'No', 'Not sure', "I don't know"];

const THINKING_LINES = [
  'Reading your answer…',
  'Connecting it to what you told me…',
  'Deciding what matters most to ask next…',
];

const prettyKey = (k: string) => k.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const prettyVal = (v: unknown) =>
  typeof v === 'string' ? v : Array.isArray(v) ? v.join(', ') : typeof v === 'object' && v ? JSON.stringify(v) : String(v);

const ConfidenceRing = ({ value }: { value: number }) => {
  const pct = Math.max(0, Math.min(1, value));
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--color-line)" strokeWidth="7" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="var(--color-moss-mid)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.2,0.7,0.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-2xl font-semibold leading-none">{Math.round(pct * 100)}</span>
        <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-faint">clarity</span>
      </div>
    </div>
  );
};

export const Interview: React.FC<InterviewProps> = ({ messages, onSendMessage, isLoading, knownFacts, confidence, turn }) => {
  const [input, setInput] = React.useState('');
  const [thinkingIdx, setThinkingIdx] = React.useState(0);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const historyEndRef = React.useRef<HTMLDivElement>(null);

  const currentQuestion = [...messages].reverse().find((m) => m.sender === 'ai');
  const lastMessage = messages[messages.length - 1];
  const awaitingAnswer = lastMessage?.sender === 'ai' && !isLoading;
  const history = messages.slice(0, messages.lastIndexOf(currentQuestion as Message));
  const answered = messages.filter((m) => m.sender === 'user').length;
  const facts = Object.entries(knownFacts || {}).filter(([, v]) => v !== null && v !== '' && v !== undefined);

  React.useEffect(() => {
    if (!isLoading) {
      setThinkingIdx(0);
      inputRef.current?.focus();
      return;
    }
    const t = setInterval(() => setThinkingIdx((i) => (i + 1) % THINKING_LINES.length), 1800);
    return () => clearInterval(t);
  }, [isLoading]);

  React.useEffect(() => {
    historyEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1fr_340px] lg:py-12">
      {/* Conversation */}
      <section className="flex min-h-[560px] flex-col animate-fade">
        <div className="mb-8 flex items-center gap-3 text-sm font-semibold text-moss">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inset-0 rounded-full bg-moss-mid animate-breathe" />
            <span className="relative h-2.5 w-2.5 rounded-full bg-moss" />
          </span>
          A few quick questions · {answered} answered
        </div>

        {/* Earlier exchange, quiet */}
        {history.length > 0 && (
          <div className="mb-8 max-h-48 space-y-3 overflow-y-auto border-l-2 border-line pl-4 pr-2">
            {history.map((m, i) => (
              <p key={i} className={`text-[15px] leading-relaxed ${m.sender === 'ai' ? 'text-ink-faint' : 'font-medium text-ink-soft'}`}>
                {m.sender === 'user' && <span className="mr-1.5 text-moss">You:</span>}
                {m.text}
              </p>
            ))}
            <div ref={historyEndRef} />
          </div>
        )}

        {/* Current question */}
        <div className="flex-1">
          {isLoading ? (
            <div key="thinking" className="animate-fade">
              <div className="mb-5 flex gap-1.5" aria-hidden="true">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="h-2.5 w-2.5 rounded-full bg-moss-mid animate-breathe" style={{ animationDelay: `${d * 0.25}s` }} />
                ))}
              </div>
              <p className="font-display text-3xl italic text-ink-faint sm:text-4xl" aria-live="polite">
                {THINKING_LINES[thinkingIdx]}
              </p>
            </div>
          ) : (
            currentQuestion && (
              <h2 key={currentQuestion.text} className="animate-rise text-3xl font-medium leading-snug sm:text-[2.6rem] sm:leading-[1.2]" aria-live="polite">
                {currentQuestion.text}
              </h2>
            )
          )}
        </div>

        {/* Answer box */}
        <div className="mt-8">
          {awaitingAnswer && (
            <div className="mb-3 flex flex-wrap gap-2 animate-fade">
              {QUICK_REPLIES.map((q) => (
                <button key={q} onClick={() => send(q)} className="cf-chip">
                  {q}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-end gap-3 rounded-3xl border border-line bg-card p-2.5 pl-5 shadow-soft transition focus-within:border-moss-mid focus-within:ring-4 focus-within:ring-moss/10">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder={isLoading ? 'One moment…' : 'Type your answer, in your own words…'}
              className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-base text-ink placeholder:text-ink-faint focus:outline-none disabled:opacity-60"
            />
            <button
              onClick={() => send(input)}
              disabled={isLoading || !input.trim()}
              aria-label="Send answer"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-moss text-paper transition hover:bg-moss-dark disabled:opacity-35"
            >
              <ArrowUp size={20} />
            </button>
          </div>
          <p className="mt-3 text-center text-xs text-ink-faint">Press Enter to send · Shift + Enter for a new line</p>
        </div>
      </section>

      {/* What the AI understands so far */}
      <aside className="animate-rise lg:sticky lg:top-24 lg:self-start">
        <div className="cf-card p-6">
          <div className="flex items-center gap-4">
            <ConfidenceRing value={confidence ?? 0} />
            <div>
              <p className="font-display text-xl font-medium leading-tight">What I understand so far</p>
              <p className="mt-1 text-sm text-ink-soft">
                {turn ? `Round ${turn}` : 'Getting started'} · updates as you answer
              </p>
            </div>
          </div>

          <div className="mt-5 border-t border-line-soft pt-5">
            {facts.length === 0 ? (
              <p className="flex items-start gap-2 text-sm leading-relaxed text-ink-soft">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-clay" />
                Details you share will appear here, so you can see exactly what I’m basing things on.
              </p>
            ) : (
              <ul className="max-h-[340px] space-y-3 overflow-y-auto pr-1">
                {facts.map(([k, v]) => (
                  <li key={k} className="flex gap-2.5 animate-fade">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-leaf" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">{prettyKey(k)}</p>
                      <p className="break-words text-sm text-ink">{prettyVal(v)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <p className="mt-4 flex items-start gap-2 px-2 text-xs leading-relaxed text-ink-faint">
          <ShieldCheck size={14} className="mt-0.5 shrink-0" />
          Say “I don’t know” whenever you’re unsure — that’s a useful answer too.
        </p>
      </aside>
    </div>
  );
};
