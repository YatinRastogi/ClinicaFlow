import React, { useState } from 'react';
import { ArrowLeft, Activity, FileText, MessageSquare, Zap, Loader2, ArrowUp, CheckCircle2, Pill, Plus, Sparkles, Droplet, Clock, ExternalLink } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const QUESTION_POOL = [
  "Which medicine are they taking?",
  "What did I provide previously?",
  "Summarize medical history",
  "Are there any allergies?",
  "Has the patient had recent surgeries?",
  "What is the family medical history?",
  "Are there any known chronic conditions?",
  "When was their last blood test?",
  "Do they have any dietary restrictions?",
  "Have they experienced weight loss?",
  "Any history of heart disease?"
];

/**
 * The DoctorDashboard component provides the main interface for a doctor to review a patient's
 * medical history, manage prescriptions, and interact with an AI assistant.
 */
export const DoctorDashboard = ({ appointment, doctorId, onBack }: { appointment: any, doctorId: number, onBack: () => void }) => {
  const [activeTab, setActiveTab] = useState('summary');
  const [fastSummary, setFastSummary] = useState<string | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [presetQuestions, setPresetQuestions] = useState([
    "Which medicine are they taking?",
    "What did I provide previously?",
    "Summarize medical history"
  ]);
  
  // AI Assistant state
  const [chatMessages, setChatMessages] = useState<{sender: 'ai' | 'doctor', text: string}[]>([]);
  const [query, setQuery] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [pastReports, setPastReports] = useState<any[]>([]);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [newMedicineName, setNewMedicineName] = useState('');
  const [newMedicineFrequency, setNewMedicineFrequency] = useState('Twice a day');
  const [isAssigning, setIsAssigning] = useState(false);

  /**
   * Fetches the list of past prescriptions for the current patient from the backend.
   */
  const fetchPrescriptions = () => {
    fetch(`http://127.0.0.1:8000/api/patients/${appointment.patient.id}/prescriptions`)
      .then(res => res.json())
      .then(data => setPrescriptions(data.prescriptions || []))
      .catch(err => console.error("Failed to load prescriptions", err));
  };

  React.useEffect(() => {
    fetch(`http://127.0.0.1:8000/api/patients/${appointment.patient.id}/reports`)
      .then(res => res.json())
      .then(data => setPastReports(data.reports || []))
      .catch(err => console.error("Failed to load reports", err));
    fetchPrescriptions();
  }, [appointment.patient.id]);

  /**
   * Submits a new prescription to the backend, linking it to the patient and doctor.
   */
  const handleAssignMedicine = async () => {
    if (!newMedicineName.trim()) return;
    setIsAssigning(true);
    try {
      await fetch(`http://127.0.0.1:8000/api/prescriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: appointment.patient.id,
          doctor_id: doctorId,
          medicine_name: newMedicineName.trim(),
          frequency: newMedicineFrequency
        })
      });
      setNewMedicineName('');
      fetchPrescriptions();
    } catch(e) {
      console.error(e);
    } finally {
      setIsAssigning(false);
    }
  };

  /**
   * Requests a fast, LLM-generated clinical summary of the patient's medical history.
   */
  const handleGenerateSummary = async () => {
    setIsLoadingSummary(true);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/appointments/${appointment.appointment_id}/summary`);
      const data = await res.json();
      setFastSummary(data.summary);
      setActiveTab('summary');
    } catch (e) {
      console.error(e);
      setFastSummary("Error fetching summary.");
    } finally {
      setIsLoadingSummary(false);
    }
  };

  const [isCompleting, setIsCompleting] = useState(false);
  /**
   * Marks the current appointment as completed and returns to the main dashboard.
   */
  const handleCompleteAppointment = async () => {
    setIsCompleting(true);
    try {
      await fetch(`http://127.0.0.1:8000/api/appointments/${appointment.appointment_id}/complete`, { method: 'PUT' });
      onBack(); // Return to dashboard, which should refresh and hide it
    } catch (e) {
      console.error(e);
    } finally {
      setIsCompleting(false);
    }
  };

  /**
   * Sends a custom query to the RAG-enabled AI assistant and displays the response.
   */
  const handleAskQuestion = async (override?: string) => {
    const currentQuery = (override ?? query).trim();
    if (!currentQuery) return;
    setChatMessages(prev => [...prev, { sender: 'doctor', text: currentQuery }]);
    setQuery('');
    setIsAsking(true);
    
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/rag_qa`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient_id: appointment.patient.id, query: currentQuery })
      });
      const data = await res.json();
      setChatMessages(prev => [...prev, { sender: 'ai', text: data.answer }]);
    } catch (e) {
      console.error(e);
      setChatMessages(prev => [...prev, { sender: 'ai', text: 'Error fetching response.' }]);
    } finally {
      setIsAsking(false);
    }
  };


  const patient = appointment.patient;
  const latest = pastReports[0];
  const lead = latest?.data?.final_analysis?.analysis?.probable_diagnosis;
  const leadUrgency = (lead?.urgency || '').toLowerCase();
  const urgencyTone: Record<string, string> = {
    high: 'bg-clay text-paper',
    medium: 'bg-sun-soft text-[#8a5e0c]',
    low: 'bg-leaf-soft text-leaf',
  };

  const tabs = [
    { id: 'summary', label: 'AI brief', icon: Sparkles },
    { id: 'report', label: 'Intake report', icon: FileText },
    { id: 'past_reports', label: 'History', icon: Clock },
    { id: 'prescriptions', label: 'Prescriptions', icon: Pill },
  ];

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col overflow-hidden">
      {/* Patient header */}
      <div className="border-b border-line bg-card/70 px-5 py-4 backdrop-blur sm:px-8">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button onClick={onBack} aria-label="Back to schedule" className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-card text-ink-soft transition hover:border-moss-mid hover:text-moss">
              <ArrowLeft size={18} />
            </button>
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-moss-soft font-display text-2xl font-semibold text-moss">
              {patient?.name?.charAt(0)?.toUpperCase() || '?'}
            </span>
            <div>
              <h2 className="text-2xl font-medium leading-tight">{patient?.name || 'Unknown patient'}</h2>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
                <span>{patient?.age} yrs</span>
                {patient?.blood_group && <span className="inline-flex items-center gap-1"><Droplet size={13} className="text-clay" /> {patient.blood_group}</span>}
                <span className="inline-flex items-center gap-1 font-medium text-moss"><Clock size={13} /> {new Date(appointment.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleGenerateSummary} disabled={isLoadingSummary} className="cf-btn-ghost px-5 py-2.5 text-sm">
              {isLoadingSummary ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} className="text-clay" />}
              {fastSummary ? 'Refresh AI brief' : 'Generate AI brief'}
            </button>
            <button onClick={handleCompleteAppointment} disabled={isCompleting} className="cf-btn-primary px-5 py-2.5 text-sm">
              {isCompleting ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              Complete visit
            </button>
          </div>
        </div>
      </div>

      {/* Split view */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1400px] flex-1 flex-col gap-0 lg:flex-row">
        {/* Left: patient record */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div role="tablist" className="flex gap-1 overflow-x-auto px-5 pt-4 sm:px-8">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                role="tab"
                aria-selected={activeTab === id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                  activeTab === id ? 'bg-moss text-paper' : 'text-ink-soft hover:bg-moss-soft hover:text-moss'
                }`}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8">
            {activeTab === 'summary' && (
              <div className="animate-fade space-y-6">
                {/* Pre-visit snapshot from the latest intake */}
                <section className="cf-card relative overflow-hidden p-6">
                  <div aria-hidden="true" className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-moss-soft" />
                  <p className="relative flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-moss"><Sparkles size={14} /> Pre-visit snapshot</p>
                  {lead ? (
                    <div className="relative mt-3">
                      <h3 className="text-3xl font-medium">{lead.condition}</h3>
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                        {urgencyTone[leadUrgency] && (
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${urgencyTone[leadUrgency]}`}>{leadUrgency} urgency</span>
                        )}
                        {typeof lead.confidence === 'number' && <span className="text-ink-soft">{lead.confidence}% confidence</span>}
                        <span className="text-ink-faint">· from intake on {new Date(latest.created_at).toLocaleDateString()}</span>
                      </div>
                      {Array.isArray(lead.evidence) && lead.evidence.length > 0 && (
                        <ul className="mt-4 space-y-1.5 text-[15px] text-ink-soft">
                          {lead.evidence.slice(0, 3).map((e: string, i: number) => (
                            <li key={i} className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-moss-mid" />{e}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <p className="relative mt-2 text-ink-soft">This patient hasn’t completed an AI intake yet.</p>
                  )}
                </section>

                <section>
                  <h3 className="mb-3 flex items-center gap-2 text-2xl font-medium"><Activity size={20} className="text-clay" /> Clinical brief</h3>
                  {fastSummary ? (
                    <div className="cf-card cf-prose p-6">
                      <ReactMarkdown>{fastSummary}</ReactMarkdown>
                    </div>
                  ) : (
                    <div className="cf-card flex flex-col items-center px-6 py-12 text-center">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-clay-soft text-clay"><Zap size={24} /></span>
                      <p className="mt-4 font-display text-xl">A 10-second read of this patient</p>
                      <p className="mt-1 max-w-sm text-sm text-ink-soft">Summarises history, medicines and reports so you can start the visit informed.</p>
                      <button onClick={handleGenerateSummary} disabled={isLoadingSummary} className="cf-btn-primary mt-6">
                        {isLoadingSummary ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />} Generate AI brief
                      </button>
                    </div>
                  )}
                </section>
              </div>
            )}

            {activeTab === 'report' && (
              <div className="flex h-full min-h-[520px] animate-fade flex-col">
                {pastReports.length > 0 && pastReports[0].url ? (
                  <iframe src={pastReports[0].url} className="h-full min-h-[520px] w-full rounded-3xl border border-line bg-card shadow-soft" title="Latest Report" />
                ) : (
                  <div className="cf-card flex h-80 items-center justify-center border-dashed text-ink-soft">No intake report available for this patient.</div>
                )}
              </div>
            )}

            {activeTab === 'past_reports' && (
              <div className="animate-fade">
                {pastReports.length === 0 ? (
                  <div className="cf-card p-12 text-center text-ink-soft">No past reports found for this patient.</div>
                ) : (
                  <ol className="relative ml-3 space-y-5 border-l-2 border-line pl-8">
                    {pastReports.map((report, idx) => {
                      const d = report.data?.final_analysis?.analysis?.probable_diagnosis;
                      return (
                        <li key={idx} className="relative">
                          <span className="absolute -left-[2.55rem] top-5 h-4 w-4 rounded-full border-4 border-paper bg-moss-mid" />
                          <div className="cf-card p-5">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">{new Date(report.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                                <h4 className="mt-1 text-xl font-medium">{d?.condition || 'N/A'}</h4>
                                <p className="mt-0.5 text-sm text-ink-soft">{d?.confidence != null ? `${d.confidence}% confidence` : 'Confidence not recorded'}</p>
                              </div>
                              {report.url && (
                                <a href={report.url} target="_blank" rel="noreferrer" className="cf-btn-ghost px-3.5 py-1.5 text-sm">PDF <ExternalLink size={14} /></a>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            )}

            {activeTab === 'prescriptions' && (
              <div className="animate-fade space-y-8">
                <section className="cf-card p-6">
                  <h3 className="text-xl font-medium">Prescribe a medicine</h3>
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                    <input
                      type="text"
                      placeholder="e.g. Amoxicillin 500mg"
                      aria-label="Medicine name"
                      value={newMedicineName}
                      onChange={(e) => setNewMedicineName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAssignMedicine()}
                      className="cf-input flex-1"
                    />
                    <select value={newMedicineFrequency} onChange={(e) => setNewMedicineFrequency(e.target.value)} aria-label="Frequency" className="cf-input sm:w-52">
                      <option value="Once a day">Once a day</option>
                      <option value="Twice a day">Twice a day</option>
                      <option value="Morning and night">Morning and night</option>
                      <option value="Every 8 hours">Every 8 hours</option>
                      <option value="As needed">As needed</option>
                    </select>
                    <button onClick={handleAssignMedicine} disabled={!newMedicineName.trim() || isAssigning} className="cf-btn-primary">
                      {isAssigning ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Assign
                    </button>
                  </div>
                </section>

                <section>
                  <h3 className="mb-3 text-2xl font-medium">Medicine history</h3>
                  {prescriptions.length === 0 ? (
                    <div className="cf-card p-10 text-center text-ink-soft">No medicines assigned yet.</div>
                  ) : (
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {prescriptions.map((p, i) => (
                        <li key={i} className="cf-card flex items-center gap-4 p-4">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-clay-soft text-clay"><Pill size={20} /></span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold">{p.medicine_name}</p>
                            <p className="text-sm text-ink-soft">{p.frequency}</p>
                          </div>
                          <span className="text-xs text-ink-faint">{new Date(p.date_given).toLocaleDateString()}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}
          </div>
        </div>

        {/* Right: AI assistant */}
        <aside className="flex min-h-[420px] w-full flex-col border-t border-line bg-card/60 lg:min-h-0 lg:w-[380px] lg:border-l lg:border-t-0">
          <div className="flex items-center gap-2.5 border-b border-line px-5 py-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-moss text-paper"><MessageSquare size={15} /></span>
            <div>
              <h3 className="font-display text-lg font-medium leading-tight">Ask about {patient?.name?.split(' ')[0] || 'this patient'}</h3>
              <p className="text-xs text-ink-faint">Answers come from their records</p>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {chatMessages.length === 0 && (
              <p className="mt-6 text-center text-sm leading-relaxed text-ink-soft">
                Try “Has their blood pressure increased?” or tap a suggestion below.
              </p>
            )}
            {chatMessages.map((msg, i) => (
              <div key={i} className={`flex ${msg.sender === 'doctor' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] rounded-3xl px-4 py-2.5 text-[15px] ${msg.sender === 'doctor' ? 'rounded-br-md bg-moss text-paper' : 'rounded-bl-md border border-line bg-card shadow-soft'}`}>
                  {msg.sender === 'doctor' ? msg.text : <div className="cf-prose"><ReactMarkdown>{msg.text}</ReactMarkdown></div>}
                </div>
              </div>
            ))}
            {isAsking && (
              <div className="flex items-center gap-1.5 pl-2" aria-label="Thinking">
                {[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 rounded-full bg-moss-mid animate-breathe" style={{ animationDelay: `${d * 0.25}s` }} />)}
              </div>
            )}
          </div>

          <div className="border-t border-line p-4">
            <div className="mb-3 flex flex-wrap gap-2">
              {presetQuestions.map((q, idx) => (
                <button
                  key={idx}
                  disabled={isAsking}
                  onClick={() => {
                    handleAskQuestion(q);
                    setPresetQuestions((prev) => {
                      const available = QUESTION_POOL.filter((p) => !prev.includes(p));
                      if (available.length === 0) return prev;
                      const nextQ = available[Math.floor(Math.random() * available.length)];
                      return prev.map((item, i) => (i === idx ? nextQ : item));
                    });
                  }}
                  className="cf-chip text-left text-xs disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-full border border-line bg-card py-1.5 pl-5 pr-1.5 transition focus-within:border-moss-mid focus-within:ring-4 focus-within:ring-moss/10">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAskQuestion()}
                placeholder="Ask about this patient…"
                aria-label="Ask about this patient"
                className="min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-ink-faint focus:outline-none"
              />
              <button onClick={() => handleAskQuestion()} disabled={!query.trim() || isAsking} aria-label="Send" className="flex h-9 w-9 items-center justify-center rounded-full bg-moss text-paper transition hover:bg-moss-dark disabled:opacity-35">
                <ArrowUp size={18} />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
