import React, { useState } from 'react';
import { ArrowLeft, User, Lock, Loader2, AlertTriangle, CheckCircle2, MessagesSquare, BookOpenCheck, FileHeart } from 'lucide-react';
import { Wordmark } from './Logo';

interface AuthProps {
  onLogin: (profile: any) => void;
  initialMode?: 'login' | 'register';
  onBack?: () => void;
}

const promises = [
  { icon: MessagesSquare, title: 'A real conversation', body: 'Short, focused follow-up questions — not a wall of checkboxes.' },
  { icon: BookOpenCheck, title: 'Grounded in guidelines', body: 'Reasoning is checked against published clinical guidance.' },
  { icon: FileHeart, title: 'A report you can use', body: 'A clear summary you can hand straight to your doctor.' },
];

export const Auth: React.FC<AuthProps> = ({ onLogin, initialMode = 'login', onBack }) => {
  const [isLogin, setIsLogin] = useState(initialMode !== 'register');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    name: '',
    age: '',
    gender: '',
    blood_group: '',
    family_history: '',
    pre_existing_conditions: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const endpoint = isLogin ? '/login' : '/register';
    const payload = isLogin
      ? { username: formData.username, password: formData.password }
      : {
          username: formData.username,
          password: formData.password,
          email: formData.email,
          name: formData.name,
          age: parseInt(formData.age) || 0,
          gender: formData.gender,
          blood_group: formData.blood_group,
          family_history: formData.family_history || 'None',
          pre_existing_conditions: formData.pre_existing_conditions || 'None',
        };

    try {
      const response = await fetch(`http://127.0.0.1:8000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error: ${response.status}`);
      }

      const result = await response.json();

      if (isLogin) {
        onLogin(result.profile);
      } else {
        setIsLogin(true);
        setError('Registration successful! Please log in.');
      }
    } catch (err: any) {
      setError(err.message || 'Connection failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const isSuccess = !!error && error.includes('successful');

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Story panel */}
      <aside className="relative hidden overflow-hidden bg-moss text-paper lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full border border-paper/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-[300px] w-[300px] rounded-full border border-paper/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 h-[420px] w-[420px] rounded-full bg-moss-dark/60"
        />

        <Wordmark light size="lg" />

        <div className="relative max-w-lg animate-rise">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-paper/60">Pre-visit care, rethought</p>
          <h2 className="text-5xl font-medium leading-[1.08]">
            Talk it through <em className="font-normal text-[#f2b49f]">before</em> you sit in the waiting room.
          </h2>
          <ul className="mt-12 space-y-6">
            {promises.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper/10">
                  <Icon size={19} />
                </span>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="text-[15px] leading-relaxed text-paper/70">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative max-w-md text-xs leading-relaxed text-paper/55">
          ClinicaFlow provides preliminary, AI-assisted information and is not a substitute for professional medical advice,
          diagnosis or treatment.
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md animate-rise">
          {onBack && (
            <button type="button" onClick={onBack} className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft transition hover:text-moss">
              <ArrowLeft size={16} /> Back to home
            </button>
          )}
          <div className="mb-10 lg:hidden">
            <Wordmark />
          </div>

          <h1 className="text-4xl font-medium">{isLogin ? 'Welcome back.' : 'Let’s get you set up.'}</h1>
          <p className="mt-2 text-ink-soft">
            {isLogin
              ? 'Sign in to continue to your health profile.'
              : 'A few details help us ask better questions later.'}
          </p>

          {error && (
            <div
              role="alert"
              className={`mt-6 flex items-start gap-3 rounded-2xl border p-4 text-sm ${
                isSuccess ? 'border-leaf/30 bg-leaf-soft text-leaf' : 'border-clay/30 bg-clay-soft text-clay-dark'
              }`}
            >
              {isSuccess ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0" />}
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label className="cf-label" htmlFor="username">Username</label>
              <div className="relative">
                <User size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
                <input id="username" type="text" name="username" required className="cf-input pl-11" placeholder="your.username" value={formData.username} onChange={handleChange} />
              </div>
            </div>

            <div>
              <label className="cf-label" htmlFor="password">Password</label>
              <div className="relative">
                <Lock size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
                <input id="password" type="password" name="password" required className="cf-input pl-11" placeholder="••••••••" value={formData.password} onChange={handleChange} />
              </div>
            </div>

            {!isLogin && (
              <div className="animate-fade space-y-4 border-t border-line pt-4">
                <div>
                  <label className="cf-label" htmlFor="email">Email</label>
                  <input id="email" type="email" name="email" required className="cf-input" placeholder="jane@example.com" value={formData.email} onChange={handleChange} />
                </div>
                <div className="grid grid-cols-[1fr_96px] gap-4">
                  <div>
                    <label className="cf-label" htmlFor="name">Full name</label>
                    <input id="name" type="text" name="name" required className="cf-input" placeholder="Jane Doe" value={formData.name} onChange={handleChange} />
                  </div>
                  <div>
                    <label className="cf-label" htmlFor="age">Age</label>
                    <input id="age" type="number" name="age" required className="cf-input" placeholder="30" value={formData.age} onChange={handleChange} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="cf-label" htmlFor="gender">Gender</label>
                    <select id="gender" name="gender" required className="cf-input" value={formData.gender} onChange={handleChange}>
                      <option value="">Select…</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="cf-label" htmlFor="blood_group">Blood group</label>
                    <input id="blood_group" type="text" name="blood_group" required className="cf-input" placeholder="O+" value={formData.blood_group} onChange={handleChange} />
                  </div>
                </div>
                <div>
                  <label className="cf-label" htmlFor="pre_existing_conditions">Pre-existing conditions <span className="font-normal text-ink-faint">(optional)</span></label>
                  <textarea id="pre_existing_conditions" name="pre_existing_conditions" className="cf-input resize-none" placeholder="e.g. Asthma, Hypertension" rows={2} value={formData.pre_existing_conditions} onChange={handleChange} />
                </div>
                <div>
                  <label className="cf-label" htmlFor="family_history">Family history <span className="font-normal text-ink-faint">(optional)</span></label>
                  <textarea id="family_history" name="family_history" className="cf-input resize-none" placeholder="e.g. Father: Diabetes" rows={2} value={formData.family_history} onChange={handleChange} />
                </div>
              </div>
            )}

            <button type="submit" disabled={isLoading} className="cf-btn-primary mt-2 w-full py-3.5">
              {isLoading && <Loader2 size={18} className="animate-spin" />}
              {isLogin ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-ink-soft">
            {isLogin ? 'New here? ' : 'Already have an account? '}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError(null);
              }}
              className="font-semibold text-moss underline decoration-moss/30 underline-offset-4 hover:decoration-moss"
            >
              {isLogin ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};
