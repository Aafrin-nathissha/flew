import React, { useState, useEffect } from 'react';
import {
  Mic,
  Square,
  ArrowRight,
  Play,
  RefreshCw,
  CheckCircle,
  Brain,
  Sparkles,
  Home,
  Languages,
  Volume2,
  Wind,
  Music2,
  Users,
  Swords,
  Zap,
  CircleHelp,
  Gamepad2,
  Rocket,
  MessageCircle,
  Send,
  Volume1,
} from 'lucide-react';
import { getGeneratedQuestion, getHistory, askCoach } from './services/aiService';

// --- Views Enum ---
const View = {
  HOME: 'home',
  ONBOARDING: 'onboarding',
  QUESTION: 'question',
  RECORDING: 'recording',
  RESULTS: 'results',
  HISTORY: 'history',
};

// --- Mock Topics ---
const TOPICS = [
  'Technology & AI',
  'Business & Startups',
  'Casual Conversation',
  'Job Interviews',
  'Travel & Culture',
];

function App() {
  const [currentView, setCurrentView] = useState(View.HOME);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Results State
  const [originalScript, setOriginalScript] = useState('');
  const [enhancedScript, setEnhancedScript] = useState('');
  const [currentSessionId, setCurrentSessionId] = useState('');

  const handleStartQuestion = async (topic) => {
    setSelectedTopic(topic);
    setIsLoading(true);
    setCurrentView(View.QUESTION);
    try {
      const qData = await getGeneratedQuestion(topic);
      if (typeof qData === 'object' && qData.sessionId) {
        setQuestion(qData.question);
        setCurrentSessionId(qData.sessionId);
      } else {
        setQuestion(qData);
        setCurrentSessionId('');
      }
    } catch (error) {
      console.error(error);
      setQuestion("Could not generate a question. Please try speaking about a recent challenge you faced in this area.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetFlow = () => {
    setCurrentView(View.HOME);
    setSelectedTopic('');
    setQuestion('');
    setOriginalScript('');
    setEnhancedScript('');
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="brand-pill">
          <Sparkles size={16} />
          Flu: Speak Better Daily
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn-outline" style={{ padding: '0.5rem 0.85rem', fontSize: '0.9rem' }} onClick={() => setCurrentView(View.HOME)}>
            Home
          </button>
          <button className="btn-outline" style={{ padding: '0.5rem 0.85rem', fontSize: '0.9rem' }} onClick={() => setCurrentView(View.ONBOARDING)}>
            Practice
          </button>
          <button className="btn-outline" style={{ padding: '0.5rem 0.85rem', fontSize: '0.9rem' }} onClick={() => setCurrentView(View.HISTORY)}>
            History
          </button>
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-color)', color: '#04131c', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold' }}>U</div>
        </div>
      </header>

      {currentView === View.HOME && (
        <HomeView
          onStartGuided={() => setCurrentView(View.ONBOARDING)}
          onPickActivity={handleStartQuestion}
        />
      )}
      {currentView === View.ONBOARDING && (
        <OnboardingView onSelect={handleStartQuestion} />
      )}
      {currentView === View.QUESTION && (
        <QuestionView
          topic={selectedTopic}
          question={question}
          isLoading={isLoading}
          onStartRecording={() => setCurrentView(View.RECORDING)}
          onBack={resetFlow}
        />
      )}
      {currentView === View.RECORDING && (
        <RecordingView
          question={question}
          sessionId={currentSessionId}
          onComplete={(original, enhanced) => {
            setOriginalScript(original);
            setEnhancedScript(enhanced);
            setCurrentView(View.RESULTS);
          }}
          onBack={() => setCurrentView(View.QUESTION)}
        />
      )}
      {currentView === View.RESULTS && (
        <ResultsView
          original={originalScript}
          enhanced={enhancedScript}
          onRetry={resetFlow}
        />
      )}
      {currentView === View.HISTORY && (
        <HistoryView onBack={resetFlow} />
      )}
    </div>
  );
}

// --- Sub-components ---

function HomeView({ onStartGuided, onPickActivity }) {
  const tracks = [
    {
      title: 'Accent Building',
      desc: 'Practice rhythm, stress, and clarity so your words sound natural and sharp.',
      icon: Languages,
      topic: 'Accent Building',
    },
    {
      title: 'Pronunciation Lab',
      desc: 'Fix unclear sounds and improve word endings, linking, and mouth control.',
      icon: Volume2,
      topic: 'Pronunciation Practice',
    },
    {
      title: 'Breathing Exercise',
      desc: 'Use paced breathing to improve voice stability and speaking stamina.',
      icon: Wind,
      topic: 'Breathing Exercises',
    },
    {
      title: 'Singing Challenge',
      desc: 'Fun pitch and breath drills to strengthen control and confidence.',
      icon: Music2,
      topic: 'Singing Challenge',
    },
  ];

  const tasks = [
    { title: 'Group Discussion (GD)', icon: Users, topic: 'Group Discussions' },
    { title: 'Debate Arena', icon: Swords, topic: 'Debate Practice' },
    { title: 'Rapid Fire', icon: Zap, topic: 'Rapid Fire Speaking' },
    { title: 'Quiz Battle', icon: CircleHelp, topic: 'Quiz and Vocabulary' },
    { title: 'Communication Games', icon: Gamepad2, topic: 'Communication Games' },
  ];

  return (
    <div className="home-view animate-fade-in">
      <section className="hero-grid">
        <div className="hero-copy">
          <div className="badge badge-outlined" style={{ width: 'fit-content', marginBottom: '1rem' }}>
            Your Communication Roadmap
          </div>
          <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3.7rem)', lineHeight: 1.05 }}>
            Speak with clarity.
            <br />
            Think on your feet.
            <br />
            Lead every conversation.
          </h1>
          <p style={{ marginTop: '1rem', maxWidth: '650px' }}>
            Not sure where to begin? Start guided practice, then unlock accent training,
            pronunciation drills, GD and debate tasks, rapid-fire rounds, quizzes, games,
            and breath control challenges.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            <button className="btn-primary" onClick={onStartGuided}>
              <Rocket size={18} /> Start Guided Practice
            </button>
            <button className="btn-outline" onClick={() => onPickActivity('Casual Conversation')}>
              Quick Start Challenge
            </button>
          </div>
        </div>

        <div className="hero-orb-wrap" aria-hidden>
          <div className="hero-orb"></div>
          <div className="hero-rings"></div>
        </div>
      </section>

      <section style={{ marginTop: '2rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>Core Skill Tracks</h2>
        <div className="home-cards-grid">
          {tracks.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.title} className="home-card" onClick={() => onPickActivity(item.topic)}>
                <div className="home-card-head">
                  <Icon size={20} />
                  <h3>{item.title}</h3>
                </div>
                <p>{item.desc}</p>
                <span className="home-card-cta">Try this now <ArrowRight size={14} /></span>
              </button>
            );
          })}
        </div>
      </section>

      <section style={{ marginTop: '2rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>Practice Tasks That Build Real Confidence</h2>
        <div className="task-chip-wrap">
          {tasks.map((task) => {
            const Icon = task.icon;
            return (
              <button key={task.title} className="task-chip" onClick={() => onPickActivity(task.topic)}>
                <Icon size={16} />
                {task.title}
              </button>
            );
          })}
        </div>
      </section>

      <section className="how-start-panel" style={{ marginTop: '2rem' }}>
        <h2>Where To Start</h2>
        <div className="how-start-steps">
          <div>
            <CheckCircle size={18} /> Pick one track that feels most urgent.
          </div>
          <div>
            <CheckCircle size={18} /> Record a 1-2 minute answer and get AI coaching.
          </div>
          <div>
            <CheckCircle size={18} /> Repeat with debate, quiz, and game tasks daily.
          </div>
        </div>
      </section>
    </div>
  );
}

function OnboardingView({ onSelect }) {
  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '3rem', textAlign: 'center' }}>
      <h1>Fluency & Communication</h1>
      <p style={{ marginBottom: '2rem' }}>What topic would you like to practice today?</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        {TOPICS.map((topic, i) => (
          <button
            key={topic}
            className="btn-outline"
            style={{ animationDelay: `${i * 0.1}s` }}
            onClick={() => onSelect(topic)}
          >
            {topic}
          </button>
        ))}
      </div>
    </div>
  );
}

function QuestionView({ topic, question, isLoading, onStartRecording, onBack }) {
  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Brain size={48} color="var(--primary-color)" className={isLoading ? 'animate-pulse' : 'animate-float'} style={{ marginBottom: '1rem' }} />
      <h2 style={{ marginBottom: '0.5rem', color: 'var(--text-main)' }}>Your Topic: {topic}</h2>

      <div style={{ minHeight: '120px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '2rem 0', width: '100%', padding: '2rem', background: 'rgba(0,0,0,0.2)', borderRadius: '12px' }}>
        {isLoading ? (
          <p className="animate-pulse">Generating your custom question...</p>
        ) : (
          <h3 style={{ fontSize: '1.5rem', fontWeight: 500, lineHeight: 1.4, textAlign: 'center' }}>"{question}"</h3>
        )}
      </div>

      <div style={{ display: 'flex', gap: '1rem' }}>
        <button className="btn-outline" onClick={onBack}>Change Topic</button>
        <button className="btn-primary" disabled={isLoading} onClick={onStartRecording}>
          <Mic size={20} /> Start Recording
        </button>
      </div>
    </div>
  );
}

function RecordingView({ question, sessionId, onComplete, onBack }) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [time, setTime] = useState(0);
  const [audioService, setAudioService] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    import('./services/audioService').then((module) => {
      setAudioService(new module.AudioCaptureService());
    });
  }, []);

  useEffect(() => {
    let interval;
    if (isRecording) {
      interval = setInterval(() => setTime(t => t + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  // Real-time transcript updates have been removed since we moved to server-side Deepgram
  // You would need WebSockets for real-time streaming, but for now we wait for the final result.

  const handleStart = async () => {
    if (!audioService) return;
    try {
      await audioService.startRecording();
      setIsRecording(true);
      setTime(0);
      setTranscript(''); // Clear previous transcript
    } catch (e) {
      alert("Could not start recording. Please ensure microphone permissions are granted.");
    }
  };

  const handleStop = async () => {
    if (!audioService) return;
    setIsRecording(false);
    setIsProcessing(true);
    try {
      setTranscript("Analyzing audio on the server...");
      const result = await audioService.stopRecording();
      const { enhanceTranscript } = await import('./services/aiService');

      let finalTranscript = result.transcript;
      if (!finalTranscript) {
        finalTranscript = result.error || "Could not capture any speech. Please try again.";
        onComplete(finalTranscript, { enhancedText: finalTranscript, feedback: "No speech detected. Please speak clearly into the microphone." });
        return;
      }

      setTranscript("Enhancing transcript with AI and saving to database...");
      const enhancedData = await enhanceTranscript(
        finalTranscript,
        sessionId,
        result.words || [],
        result.utterances || [],
      );

      // If Deepgram returned utterances, append them so we don't just rely on Gemini for chunks
      if (result.utterances && result.utterances.length > 0) {
        enhancedData.transcriptChunks = result.utterances;
      }

      onComplete(finalTranscript, enhancedData);

    } catch (e) {
      console.error(e);
      onComplete(transcript || 'Error', { enhancedText: transcript || 'Error', feedback: "Error processing transcript. " + e.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const formatTime = (s) => {
    const min = Math.floor(s / 60);
    const sec = s % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '3rem', width: '100%', maxWidth: '600px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <h2 style={{ marginBottom: '1rem', color: 'var(--text-main)', textAlign: 'center' }}>"{question}"</h2>

      <div style={{ margin: '2rem 0', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{
          width: '120px',
          height: '120px',
          borderRadius: '50%',
          background: isRecording ? 'rgba(239, 68, 68, 0.2)' : 'rgba(99, 102, 241, 0.2)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: '1rem',
          position: 'relative'
        }}>
          {isRecording && <div style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            border: '2px solid var(--danger-color)',
            animation: 'pulse-ring 1.5s cubic-bezier(0.215, 0.61, 0.355, 1) infinite'
          }}></div>}
          <Mic size={48} color={isRecording ? 'var(--danger-color)' : 'var(--primary-color)'} />
        </div>
        <h3 style={{ fontSize: '2rem', fontFamily: 'monospace', color: isRecording ? 'var(--danger-color)' : 'var(--text-main)' }}>{formatTime(time)}</h3>
      </div>

      <div style={{ width: '100%', padding: '1rem', background: 'rgba(0,0,0,0.3)', borderRadius: '8px', minHeight: '80px', marginBottom: '2rem' }}>
        <p style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>
          {transcript || (isRecording ? "Listening..." : "Click start to begin speaking. Speak clearly into the microphone.")}
        </p>
      </div>

      <div style={{ display: 'flex', gap: '1rem' }}>
        {!isRecording ? (
          <>
            <button className="btn-outline" onClick={onBack} disabled={isProcessing}>Cancel</button>
            <button className="btn-primary" onClick={handleStart} disabled={isProcessing}>
              {isProcessing ? <RefreshCw className="animate-spin" /> : <Mic size={20} />}
              {isProcessing ? "Analyzing..." : "Start Recording"}
            </button>
          </>
        ) : (
          <button className="btn-primary" style={{ background: 'var(--danger-color)' }} onClick={handleStop}>
            <Square size={20} /> Stop Recording
          </button>
        )}
      </div>
    </div>
  );
}

function ResultsView({ original, enhanced, onRetry }) {
  const [activeTab, setActiveTab] = useState('coaching');
  const [rephrasingIndex, setRephrasingIndex] = useState(null);
  const [rephrasedChunks, setRephrasedChunks] = useState({});
  const [coachInput, setCoachInput] = useState('');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachMessages, setCoachMessages] = useState(() => {
    const opening = enhanced.coachOpening || 'I am your AI speaking companion. Ask me how to improve this recording.';
    return [{ role: 'coach', text: opening }];
  });

  // Fallback for old data structure if the AI doesn't return the exact JSON format
  const chunks = enhanced.transcriptChunks || [{ time: '0:00', text: original }];
  const feedback = enhanced.feedback || { good: 'Great effort!', bad: enhanced.feedback || 'Keep practicing.' };
  const concised = enhanced.concisedVersion || enhanced.enhancedText || 'N/A';
  const questions = enhanced.followUpQuestions || [];
  const analytics = enhanced.analytics || { fillerWords: '0 fillers, 0%', conciseness: '0% excess', weakWords: '0 weak words, 0%', repetition: '0 repeated patterns, 0%' };
  const detailedAnalytics = enhanced.analyticsDetailed || {};
  const fillerMoments = detailedAnalytics.fillerWordMoments || [];
  const weakWordMoments = detailedAnalytics.weakWordMoments || [];
  const repetitionMoments = detailedAnalytics.repetitionMoments || [];
  const sentenceStarterInsights = detailedAnalytics.sentenceStarterInsights || [];
  const scores = detailedAnalytics.scores || { accuracy: 0, boldness: 0, clarity: 0, confidence: 0 };
  const pronounce = enhanced.pronunciation || 'No specific pronunciation feedback.';
  const tones = enhanced.tone || ['Neutral'];
  const grammarCorrections = enhanced.grammarCorrections || [];

  const handleRephrase = async (index, text) => {
    setRephrasingIndex(index);
    try {
      const { rephraseChunk } = await import('./services/aiService');
      const newText = await rephraseChunk(text);
      setRephrasedChunks(prev => ({ ...prev, [index]: newText }));
    } catch (e) {
      alert("Failed to rephrase. Please try again.");
    } finally {
      setRephrasingIndex(null);
    }
  };

  const handleCoachSend = async () => {
    const message = coachInput.trim();
    if (!message || coachLoading) {
      return;
    }

    setCoachMessages((prev) => [...prev, { role: 'user', text: message }]);
    setCoachInput('');
    setCoachLoading(true);
    try {
      const reply = await askCoach(message, original, detailedAnalytics);
      setCoachMessages((prev) => [...prev, { role: 'coach', text: reply }]);
    } catch (error) {
      setCoachMessages((prev) => [...prev, { role: 'coach', text: 'I hit an error while replying. Please try again.' }]);
    } finally {
      setCoachLoading(false);
    }
  };

  const handlePlayText = async (text) => {
    try {
      const module = await import('./services/audioService');
      module.speakText(text);
    } catch (error) {
      console.error('TTS failed', error);
    }
  };

  return (
    <div className="animate-fade-in dashboard-grid" style={{ width: '100vw', padding: '0 2rem' }}>

      {/* LEFT COLUMN: Transcript & Rephrasing */}
      <div className="dashboard-panel">
        <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Play size={24} color="var(--primary-color)" /> Your Recording
        </h2>

        <div style={{ background: '#000', borderRadius: '8px', height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '2rem' }}>
          <p style={{ color: '#fff', opacity: 0.5 }}>Audio/Video Player Placeholder</p>
        </div>

        <h3 style={{ marginBottom: '1rem', color: 'var(--text-main)' }}>Transcript</h3>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {chunks.map((chunk, idx) => (
            <div key={idx} className="transcript-chunk">
              <div className="chunk-time">{chunk.time}</div>
              <div className="chunk-text">
                <p style={{ marginBottom: rephrasedChunks[idx] ? '0.5rem' : '0' }}>{chunk.text}</p>
                {rephrasedChunks[idx] && (
                  <div style={{ padding: '0.75rem', background: 'rgba(16, 185, 129, 0.1)', borderLeft: '3px solid var(--success-color)', borderRadius: '4px', marginTop: '0.5rem' }}>
                    <span className="text-success font-medium text-sm" style={{ display: 'block', marginBottom: '0.25rem' }}>Rephrased Option:</span>
                    <p style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>{rephrasedChunks[idx]}</p>
                  </div>
                )}
              </div>
              <button
                className="btn-outline"
                style={{ padding: '6px 12px', fontSize: '0.875rem' }}
                onClick={() => handleRephrase(idx, chunk.text)}
                disabled={rephrasingIndex === idx}
              >
                {rephrasingIndex === idx ? <RefreshCw className="animate-spin" size={16} /> : 'Rephrase'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT COLUMN: Coaching & Analytics */}
      <div className="dashboard-panel">
        <div className="tabs-header">
          <button className={`tab-btn ${activeTab === 'coaching' ? 'active' : ''}`} onClick={() => setActiveTab('coaching')}>
            <Brain size={18} /> Coaching
          </button>
          <button className={`tab-btn ${activeTab === 'analytics' ? 'active' : ''}`} onClick={() => setActiveTab('analytics')}>
            <Sparkles size={18} /> Analytics
          </button>
        </div>

        {activeTab === 'coaching' && (
          <div className="animate-fade-in">
            {/* Tone */}
            <div className="feedback-card">
              <div className="feedback-card-header">Tone</div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {tones.map((t, i) => <span key={i} className={`badge ${i === 0 ? 'badge-outlined' : ''}`} style={{ background: i !== 0 ? 'var(--bg-color-hover)' : 'transparent', color: i !== 0 ? 'var(--text-muted)' : '' }}>{t}</span>)}
              </div>
            </div>

            {/* Conciseness */}
            <div className="feedback-card">
              <div className="feedback-card-header">Concised Version</div>
              <p style={{ color: 'var(--text-main)' }}>{concised}</p>
            </div>

            {/* Summary / Feedback Object */}
            <div className="feedback-card">
              <div className="feedback-card-header">Feedback Summary</div>
              <ul style={{ paddingLeft: '1.5rem', color: 'var(--text-main)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <li><span className="text-success font-medium">What went well:</span> {feedback.good}</li>
                <li><span className="text-danger font-medium">To improve:</span> {feedback.bad}</li>
              </ul>
            </div>

            {/* Pronunciation */}
            <div className="feedback-card">
              <div className="feedback-card-header" style={{ justifyContent: 'space-between' }}>
                <span>Pronunciation</span>
                <button className="mini-action-btn" onClick={() => handlePlayText(pronounce)}>
                  <Volume1 size={14} /> Play tip
                </button>
              </div>
              <p style={{ color: 'var(--text-main)' }}>{pronounce}</p>
            </div>

            <div className="feedback-card">
              <div className="feedback-card-header">Grammar Corrections</div>
              {grammarCorrections.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No major grammar issues spotted in this attempt.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {grammarCorrections.slice(0, 4).map((item, i) => (
                    <div key={i} className="correction-row">
                      <div><strong>Original:</strong> {item.original}</div>
                      <div><strong>Better:</strong> {item.corrected}</div>
                      <div className="text-muted-small">{item.reason}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Follow up */}
            <div className="feedback-card">
              <div className="feedback-card-header">Follow-up Questions</div>
              <ul style={{ paddingLeft: '1.5rem', color: 'var(--text-main)' }}>
                {questions.map((q, i) => <li key={i} style={{ marginBottom: '0.25rem' }}>{q}</li>)}
              </ul>
            </div>

            <div className="feedback-card">
              <div className="feedback-card-header"><MessageCircle size={16} /> AI Companion Coach</div>
              <div className="coach-thread">
                {coachMessages.map((msg, idx) => (
                  <div key={idx} className={`coach-bubble ${msg.role === 'user' ? 'user' : 'coach'}`}>
                    {msg.text}
                  </div>
                ))}
              </div>
              <div className="coach-input-wrap">
                <input
                  value={coachInput}
                  onChange={(e) => setCoachInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleCoachSend();
                    }
                  }}
                  placeholder="Ask your AI coach: How can I sound more confident?"
                />
                <button className="btn-primary" style={{ padding: '0.55rem 0.8rem' }} onClick={handleCoachSend} disabled={coachLoading}>
                  <Send size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="animate-fade-in analytics-tab-layout">
            <div className="score-grid">
              <div className="score-card"><span>Accuracy</span><strong>{scores.accuracy}%</strong></div>
              <div className="score-card"><span>Boldness</span><strong>{scores.boldness}%</strong></div>
              <div className="score-card"><span>Clarity</span><strong>{scores.clarity}%</strong></div>
              <div className="score-card"><span>Confidence</span><strong>{scores.confidence}%</strong></div>
            </div>

            <div className="metric-row">
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}><ArrowRight size={16} /> Conciseness</span>
              <span className="text-primary font-medium">{analytics.conciseness}</span>
            </div>

            <div className="analytics-detail-card">
              <div className="feedback-card-header">Filler Words</div>
              <p className="text-muted-small" style={{ marginBottom: '0.5rem' }}>{analytics.fillerWords}</p>
              <div className="marker-wrap">
                {fillerMoments.length === 0 ? <span className="text-muted-small">No major filler clusters.</span> : fillerMoments.slice(0, 10).map((m, i) => (
                  <span key={i} className="time-marker">{m.time} {m.token}</span>
                ))}
              </div>
            </div>

            <div className="analytics-detail-card">
              <div className="feedback-card-header">Weak Words</div>
              <p className="text-muted-small" style={{ marginBottom: '0.5rem' }}>{analytics.weakWords}</p>
              <div className="marker-wrap">
                {weakWordMoments.length === 0 ? <span className="text-muted-small">Great word precision in this attempt.</span> : weakWordMoments.slice(0, 10).map((m, i) => (
                  <span key={i} className="time-marker">{m.time} {m.token}</span>
                ))}
              </div>
            </div>

            <div className="analytics-detail-card">
              <div className="feedback-card-header">Repetition</div>
              <p className="text-muted-small" style={{ marginBottom: '0.5rem' }}>{analytics.repetition}</p>
              <div className="repetition-wrap">
                {repetitionMoments.length === 0 ? <span className="text-muted-small">No heavy repetition patterns detected.</span> : repetitionMoments.map((item, i) => (
                  <div key={i} className="repeat-pill">
                    <strong>{item.token}</strong> x{item.count}
                    <span>{(item.times || []).join(', ')}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="analytics-detail-card">
              <div className="feedback-card-header">Sentence Starters</div>
              <div className="repetition-wrap">
                {sentenceStarterInsights.length === 0 ? <span className="text-muted-small">Not enough utterances to evaluate starters.</span> : sentenceStarterInsights.map((item, i) => (
                  <div key={i} className="repeat-pill">
                    <strong>{item.token}</strong> started {item.count} sentence(s)
                    <span>{(item.moments || []).map((m) => m.time).join(', ')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center' }}>
          <button className="btn-primary" onClick={onRetry}>
            <Home size={20} /> Practice Again
          </button>
        </div>
      </div>
    </div>
  );
}

// --- History View ---
function HistoryView({ onBack }) {
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState(null);

  useEffect(() => {
    async function fetchHistory() {
      try {
        const data = await getHistory();
        setSessions(data);
      } catch (error) {
        console.error("Failed to load history", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchHistory();
  }, []);

  if (selectedSession) {
    const recording = selectedSession.recordings[0];
    const feedbackObj = typeof recording.feedback === 'object' ? recording.feedback : {};
    const analyticsObj = typeof recording.analytics === 'object' ? recording.analytics : {};
    const enhanced = {
      transcriptChunks: feedbackObj.transcriptChunks || [{ time: '0:00', text: recording.transcript }],
      feedback: {
        good: feedbackObj.good || 'Good effort.',
        bad: feedbackObj.bad || 'Keep practicing daily for better control.'
      },
      pronunciation: feedbackObj.pronunciation || 'No pronunciation feedback available in this session.',
      tone: feedbackObj.tone || ['Neutral'],
      followUpQuestions: feedbackObj.followUpQuestions || [],
      grammarCorrections: feedbackObj.grammarCorrections || [],
      coachOpening: feedbackObj.coachOpening || 'I can help you refine this past attempt.',
      analytics: analyticsObj.summary || {
        fillerWords: '0 fillers, 0%',
        weakWords: '0 weak words, 0%',
        repetition: '0 repeated patterns, 0%',
        conciseness: '0% excess',
      },
      analyticsDetailed: analyticsObj,
      concisedVersion: recording.concisedVersion,
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100vw' }}>
        <button className="btn-outline" style={{ alignSelf: 'flex-start', margin: '2rem' }} onClick={() => setSelectedSession(null)}>← Back to History</button>
        <h2 style={{ marginBottom: '1rem', color: 'var(--text-main)' }}>Topic: {selectedSession.topic}</h2>
        <h3 style={{ marginBottom: '2rem', color: 'var(--text-muted)' }}>"{selectedSession.question}"</h3>
        <ResultsView original={recording.transcript} enhanced={enhanced} onRetry={onBack} />
      </div>
    );
  }

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '3rem', width: '100%', maxWidth: '800px', margin: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ color: 'var(--text-main)', margin: 0 }}>Your Practice History</h2>
        <button className="btn-primary" onClick={onBack}>New Practice</button>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
          <RefreshCw className="animate-spin text-primary" size={32} />
        </div>
      ) : sessions.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', background: 'rgba(0,0,0,0.2)', borderRadius: '12px' }}>
          <Brain size={48} color="rgba(255,255,255,0.2)" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ color: 'var(--text-muted)' }}>No practice sessions yet</h3>
          <p style={{ color: 'var(--text-muted)' }}>Complete a practice round to start building your history.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {sessions.map(session => (
            <div
              key={session.id}
              className="feedback-card animate-fade-in"
              style={{ cursor: 'pointer', transition: 'transform 0.2s ease', border: '1px solid rgba(255,255,255,0.05)' }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              onClick={() => {
                if (session.recordings && session.recordings.length > 0) {
                  setSelectedSession(session);
                } else {
                  alert("No recordings found for this session.");
                }
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div className="badge" style={{ marginBottom: '0.5rem' }}>{session.topic}</div>
                  <h3 style={{ color: 'var(--text-main)', fontSize: '1.1rem', marginBottom: '0.5rem' }}>"{session.question}"</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    {new Date(session.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
                <ArrowRight size={20} color="var(--primary-color)" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
