import React, { useState } from 'react';
import { FileText, X, AlertTriangle, Loader2, LogOut, ArrowUpRight, Inbox } from 'lucide-react';
import { Interview, type Message } from './Interview';
import { IntakeWizard } from './IntakeWizard';
import { Results } from './Results';
import { Auth } from './Auth';
import Landing from './Landing';
import { DoctorPortal } from './DoctorPortal';
import { Wordmark } from './Logo';

const API = 'http://127.0.0.1:8000';

/**
 * The DiagnosticSystem is the patient-facing portal. It owns the state for the
 * intake wizard, the AI interview and the results, and talks to the backend.
 */
const DiagnosticSystem = ({ patientProfile, onLogout }: { patientProfile: any; onLogout: () => void }) => {
  const [activeTab, setActiveTab] = useState<'patient' | 'results' | 'history'>('patient');
  const [symptoms, setSymptoms] = useState<{ name: string; duration: string; severity: string }[]>([]);
  const [vitals, setVitals] = useState({ temperature: '', bp_systolic: '', bp_diastolic: '', spo2: '', pulse: '', respiratory_rate: '' });
  const [patientData, setPatientData] = useState({ weight: '', height: '' });
  const [labReport, setLabReport] = useState<File | null>(null);
  const [healthRecord, setHealthRecord] = useState<File | null>(null);

  // Conversation state
  const [messages, setMessages] = useState<Message[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [finalReport, setFinalReport] = useState<any | null>(null);
  const [finalReportUrl, setFinalReportUrl] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  // Live interview insight
  const [knownFacts, setKnownFacts] = useState<Record<string, unknown>>({});
  const [confidence, setConfidence] = useState<number | null>(null);
  const [turn, setTurn] = useState<number | null>(null);

  const [pastReports, setPastReports] = useState<any[]>([]);

  React.useEffect(() => {
    if (activeTab === 'history') {
      fetch(`${API}/api/patients/${patientProfile.id}/reports`)
        .then((res) => res.json())
        .then((data) => setPastReports(data.reports || []))
        .catch((err) => console.error(err));
    }
  }, [activeTab, patientProfile.id]);

  const applyInsight = (result: any) => {
    if (result.known_facts) setKnownFacts(result.known_facts);
    if (typeof result.confidence_score === 'number') setConfidence(result.confidence_score);
    if (typeof result.interview_turn === 'number') setTurn(result.interview_turn);
  };

  const handleStartConversation = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setApiError(null);

    const jsonData = {
      patient_profile: patientProfile,
      patient_data: {
        weight: parseInt(patientData.weight) || 0,
        symptoms: symptoms.map((s) => s.name).join(', ') || 'No symptoms reported',
        duration: symptoms.length > 0 ? symptoms[0].duration.replace(/_/g, ' ') : 'N/A',
        vitals: {
          temperature: vitals.temperature,
          bp: `${vitals.bp_systolic}/${vitals.bp_diastolic}`,
          pulse: vitals.pulse,
          spo2: vitals.spo2,
        },
      },
    };

    try {
      const formData = new FormData();
      formData.append('user_input_json', JSON.stringify(jsonData));
      if (labReport) formData.append('lab_report', labReport);
      if (healthRecord) formData.append('health_record', healthRecord);

      const response = await fetch(`${API}/diagnose/chat`, { method: 'POST', body: formData });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error: ${response.status}`);
      }

      const result = await response.json();
      setConversationId(result.conversation_id);
      applyInsight(result);

      if (result.ai_message) {
        setMessages([{ sender: 'ai', text: result.ai_message }]);
        setIsChatOpen(true);
      } else if (result.is_complete) {
        setFinalReport(result.final_report_data);
        setFinalReportUrl(result.final_report_url);
        setIsChatOpen(false);
        setActiveTab('results');
      }
    } catch (err: any) {
      console.error('Start error:', err);
      setApiError(err.message || 'Failed to connect to the server. Make sure the backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinueConversation = async (answer: string) => {
    if (!conversationId || isLoading) return;
    setMessages((prev) => [...prev, { sender: 'user', text: answer }]);
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append('conversation_id', conversationId);
      formData.append('user_input_json', JSON.stringify({ answer, patient_profile: patientProfile }));

      const response = await fetch(`${API}/diagnose/chat`, { method: 'POST', body: formData });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error: ${response.status}`);
      }

      const result = await response.json();
      applyInsight(result);

      if (result.ai_message) {
        setMessages((prev) => [...prev, { sender: 'ai', text: result.ai_message }]);
      } else if (result.is_complete) {
        setMessages((prev) => [...prev, { sender: 'ai', text: 'Thank you — your report is ready.' }]);
        setFinalReport(result.final_report_data);
        setFinalReportUrl(result.final_report_url);
        setTimeout(() => {
          setIsChatOpen(false);
          setActiveTab('results');
        }, 1500);
      }
    } catch (err: any) {
      console.error('Continue error:', err);
      setMessages((prev) => [...prev, { sender: 'ai', text: 'Something went wrong on my side. Please send your answer again.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const tabs: { id: 'patient' | 'history'; label: string; match: string[] }[] = [
    { id: 'patient', label: 'New check-in', match: ['patient', 'results'] },
    { id: 'history', label: 'Past reports', match: ['history'] },
  ];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-10">
            <Wordmark />
            {!isChatOpen && (
              <nav className="hidden items-center gap-1 sm:flex" aria-label="Main">
                {tabs.map((t) => {
                  const active = t.match.includes(activeTab);
                  return (
                    <button
                      key={t.id}
                      onClick={() => setActiveTab(t.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${active ? 'bg-moss-soft text-moss' : 'text-ink-soft hover:text-ink'}`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3">
            {isLoading && !isChatOpen && (
              <span className="flex items-center gap-2 text-sm font-medium text-moss">
                <Loader2 size={15} className="animate-spin" /> Working…
              </span>
            )}
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-clay text-sm font-bold text-paper" title={patientProfile.name}>
              {(patientProfile.name || '?').charAt(0).toUpperCase()}
            </span>
            <button onClick={onLogout} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-ink-soft transition hover:bg-clay-soft hover:text-clay-dark">
              <LogOut size={16} /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
        {/* Mobile nav */}
        {!isChatOpen && (
          <nav className="flex gap-1 border-t border-line-soft px-4 py-2 sm:hidden" aria-label="Main mobile">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex-1 rounded-full py-2 text-sm font-semibold ${t.match.includes(activeTab) ? 'bg-moss-soft text-moss' : 'text-ink-soft'}`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {apiError && (
        <div role="alert" className="border-b border-clay/20 bg-clay-soft">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-3 text-sm text-clay-dark sm:px-8">
            <AlertTriangle size={16} className="shrink-0" />
            <span>{apiError}</span>
            <button onClick={() => setApiError(null)} aria-label="Dismiss" className="ml-auto rounded-full p-1 hover:bg-card"><X size={16} /></button>
          </div>
        </div>
      )}

      {isChatOpen ? (
        <Interview
          messages={messages}
          onSendMessage={handleContinueConversation}
          isLoading={isLoading}
          knownFacts={knownFacts}
          confidence={confidence}
          turn={turn}
        />
      ) : (
        <>
          {activeTab === 'history' && (
            <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 animate-fade">
              <h1 className="text-4xl font-medium sm:text-5xl">Your past reports</h1>
              <p className="mt-3 text-ink-soft">Everything from your previous check-ins, in one place.</p>

              {pastReports.length === 0 ? (
                <div className="cf-card mt-10 flex flex-col items-center px-6 py-14 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-moss-soft text-moss"><Inbox size={26} /></span>
                  <p className="mt-4 font-display text-2xl">Nothing here yet</p>
                  <p className="mt-1 max-w-sm text-sm text-ink-soft">Once you complete a check-in, your report will be saved here.</p>
                  <button onClick={() => setActiveTab('patient')} className="cf-btn-primary mt-6">Start a check-in</button>
                </div>
              ) : (
                <ul className="mt-10 space-y-4">
                  {pastReports.map((report, idx) => (
                    <li key={idx} className="cf-card flex items-center justify-between gap-4 p-5 transition hover:shadow-lift">
                      <div className="flex items-center gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-moss-soft text-moss"><FileText size={22} /></span>
                        <div>
                          <p className="text-sm text-ink-soft">{new Date(report.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                          <h3 className="text-xl font-medium">{report.data?.final_analysis?.analysis?.probable_diagnosis?.condition || 'Report'}</h3>
                        </div>
                      </div>
                      {report.url && (
                        <a href={report.url} target="_blank" rel="noreferrer" className="cf-btn-ghost px-4 py-2 text-sm">
                          View PDF <ArrowUpRight size={15} />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === 'patient' && (
            <IntakeWizard
              patientName={patientProfile.name}
              patientData={patientData}
              setPatientData={setPatientData}
              symptoms={symptoms}
              setSymptoms={setSymptoms}
              vitals={vitals}
              setVitals={setVitals}
              labReport={labReport}
              setLabReport={setLabReport}
              healthRecord={healthRecord}
              setHealthRecord={setHealthRecord}
              onGenerateReport={handleStartConversation}
              isLoading={isLoading}
            />
          )}

          {activeTab === 'results' && (
            <Results
              patientProfile={patientProfile}
              patientData={patientData}
              vitals={vitals}
              symptoms={symptoms}
              finalReportData={finalReport}
              finalReportUrl={finalReportUrl}
            />
          )}
        </>
      )}
    </div>
  );
};

/**
 * Top-level routing based on authentication status and role (patient vs doctor).
 */
export default function App() {
  const [userProfile, setUserProfile] = useState<any>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null); // null = landing page

  if (!userProfile) {
    if (authMode === null) {
      return <Landing onGetStarted={() => setAuthMode('register')} onSignIn={() => setAuthMode('login')} />;
    }
    return <Auth key={authMode} initialMode={authMode} onLogin={setUserProfile} onBack={() => setAuthMode(null)} />;
  }

  if (userProfile.role === 'doctor') {
    return <DoctorPortal onLogout={() => setUserProfile(null)} doctorProfile={userProfile} />;
  }

  return <DiagnosticSystem patientProfile={userProfile} onLogout={() => setUserProfile(null)} />;
}
