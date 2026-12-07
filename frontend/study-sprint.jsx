import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AuthMenu from './auth-menu.jsx';
import './homepage.css';
import './study-sprint.css';

const HISTORY_KEY = 'studentai-study-sprint-history';
const loadHistory = () => {
  try {
    const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(value) ? value.filter(item => item && Number.isFinite(item.minutes) && typeof item.completedAt === 'string') : [];
  } catch { return []; }
};
const readLabel = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

export default function StudySprint() {
  const [studyMinutes, setStudyMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [topic, setTopic] = useState('');
  const [phase, setPhase] = useState('study');
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [history, setHistory] = useState(loadHistory);
  const [notice, setNotice] = useState('');
  const intervalRef = useRef(null);
  const totalSeconds = (phase === 'study' ? studyMinutes : breakMinutes) * 60;
  const progress = totalSeconds ? (totalSeconds - remaining) / totalSeconds : 0;
  const today = new Date().toLocaleDateString();
  const todayHistory = history.filter(item => new Date(item.completedAt).toLocaleDateString() === today);
  const todayMinutes = todayHistory.reduce((sum, item) => sum + item.minutes, 0);

  useEffect(() => {
    if (!running) return undefined;
    intervalRef.current = setInterval(() => {
      setRemaining(value => {
        if (value > 1) return value - 1;
        setRunning(false);
        if (phase === 'study') {
          const entry = { minutes: studyMinutes, topic: topic.trim(), completedAt: new Date().toISOString() };
          setHistory(current => {
            const next = [entry, ...current].slice(0, 100);
            try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* Session can continue when storage is unavailable. */ }
            return next;
          });
          setNotice('Study sprint complete. Take a short break.');
          setPhase('break');
          return breakMinutes * 60;
        }
        setNotice('Break complete. Ready for another study sprint?');
        setPhase('study');
        return studyMinutes * 60;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [running, phase, studyMinutes, breakMinutes, topic]);

  useEffect(() => {
    document.title = 'Study Sprint | StudentAI';
    return () => { document.title = 'StudentAI'; };
  }, []);

  const updateDuration = (setter, next, targetPhase) => {
    setter(next);
    if (!running && phase === targetPhase) setRemaining(next * 60);
  };
  const reset = () => { setRunning(false); setRemaining(totalSeconds); setNotice('Timer reset.'); };
  const skip = () => {
    setRunning(false);
    const nextPhase = phase === 'study' ? 'break' : 'study';
    setPhase(nextPhase);
    setRemaining((nextPhase === 'study' ? studyMinutes : breakMinutes) * 60);
    setNotice(nextPhase === 'break' ? 'Break started.' : 'Study sprint ready.');
  };
  const clearHistory = () => {
    setHistory([]);
    try { localStorage.removeItem(HISTORY_KEY); } catch { /* Ignore unavailable browser storage. */ }
  };

  return <div className="homepage sprint-page">
    <header className="home-header">
      <Link to="/" className="home-logo">Student<span>AI</span></Link>
      <nav className="home-nav" aria-label="Main navigation">
        <Link to="/">Home</Link><Link to="/detect">Analysis</Link>
        <Link to="/study-sprint" className="active" aria-current="page">Study Sprint</Link><Link to="/grade-goal">Grade Goal</Link><AuthMenu />
      </nav>
    </header>
    <main className="sprint-main">
      <section className="sprint-hero">
        <span className="home-badge">FOCUS ON ONE THING</span>
        <h1>Small sprints.<br /><span>Steady progress.</span></h1>
        <p>Set a study interval, focus on one task, then take a proper break. Your session history stays on this device.</p>
      </section>
      <div className="sprint-layout">
        <section className="sprint-card" aria-labelledby="timer-title">
          <div className="sprint-tabs" role="group" aria-label="Timer phase">
            <button type="button" className={phase === 'study' ? 'selected' : ''} onClick={() => { setRunning(false); setPhase('study'); setRemaining(studyMinutes * 60); setNotice(''); }}>Focus</button>
            <button type="button" className={phase === 'break' ? 'selected' : ''} onClick={() => { setRunning(false); setPhase('break'); setRemaining(breakMinutes * 60); setNotice(''); }}>Break</button>
          </div>
          <h2 id="timer-title" className="sprint-phase-label">{phase === 'study' ? 'Focus session' : 'Take a break'}</h2>
          <div className="sprint-clock" role="timer" aria-label={`${readLabel(remaining)} remaining`}>
            <svg viewBox="0 0 220 220" aria-hidden="true"><circle className="sprint-track" cx="110" cy="110" r="98" /><circle className="sprint-ring" cx="110" cy="110" r="98" style={{ strokeDashoffset: `${616 * (1 - progress)}` }} /></svg>
            <span>{readLabel(remaining)}</span>
          </div>
          <p className="sprint-current-topic">{phase === 'study' ? (topic.trim() || 'Choose one thing to work on') : 'Step away and recharge'}</p>
          <div className="sprint-controls">
            <button type="button" className="sprint-primary" onClick={() => { setRunning(value => !value); setNotice(''); }}>{running ? 'Pause' : remaining === totalSeconds ? 'Start focus' : 'Resume'}</button>
            <button type="button" className="sprint-secondary" onClick={reset}>Reset</button>
            <button type="button" className="sprint-secondary" onClick={skip}>Skip phase</button>
          </div>
          <p className="sprint-notice" aria-live="polite" role="status">{notice}</p>
        </section>
        <aside className="sprint-settings">
          <div className="sprint-section-heading"><span className="sprint-number">01</span><div><h2>Set your session</h2><p>Pick a comfortable pace.</p></div></div>
          <label htmlFor="sprint-topic">What will you focus on?</label>
          <input id="sprint-topic" maxLength={120} value={topic} onChange={event => setTopic(event.target.value)} placeholder="e.g. Review chapter 3" />
          <label htmlFor="sprint-study-duration">Focus duration</label>
          <div className="sprint-duration-row"><input id="sprint-study-duration" type="range" min="5" max="90" step="5" value={studyMinutes} disabled={running} onChange={event => updateDuration(setStudyMinutes, Number(event.target.value), 'study')} /><output htmlFor="sprint-study-duration">{studyMinutes} min</output></div>
          <label htmlFor="sprint-break-duration">Break duration</label>
          <div className="sprint-duration-row"><input id="sprint-break-duration" type="range" min="1" max="30" step="1" value={breakMinutes} disabled={running} onChange={event => updateDuration(setBreakMinutes, Number(event.target.value), 'break')} /><output htmlFor="sprint-break-duration">{breakMinutes} min</output></div>
          <p className="sprint-private-note">No AI or account needed. Session history is saved only in this browser.</p>
        </aside>
      </div>
      <section className="sprint-history" aria-labelledby="sprint-history-title">
        <div className="sprint-history-heading"><div><span className="sprint-number">02</span><h2 id="sprint-history-title">Your focus today</h2></div><span>{todayHistory.length} completed {todayHistory.length === 1 ? 'sprint' : 'sprints'} · {todayMinutes} min</span></div>
        {history.length ? <><ul>{history.slice(0, 12).map((item, index) => <li key={`${item.completedAt}-${index}`}><span className="sprint-history-check" aria-hidden="true">✓</span><span>{item.topic || 'Focus session'}</span><time dateTime={item.completedAt}>{new Date(item.completedAt).toLocaleString()}</time><strong>{item.minutes} min</strong></li>)}</ul><button type="button" className="sprint-clear" onClick={clearHistory}>Clear history</button></> : <p>Completed focus sessions will appear here. Start a sprint when you are ready.</p>}
      </section>
    </main>
    <footer className="home-footer"><Link to="/" className="footer-brand">StudentAI</Link><p>One focused session at a time.</p></footer>
  </div>;
}
