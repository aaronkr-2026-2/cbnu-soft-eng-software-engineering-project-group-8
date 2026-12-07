import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AuthMenu from './auth-menu.jsx';
import { calculateFinalGoal, requiredScoreLabel } from './grade-calculator.js';
import './homepage.css';
import './grade-goal.css';

const example = () => [
  { id: 1, name: 'Assignments', weight: '20', score: '8' },
  { id: 2, name: 'Midterm', weight: '30', score: '7' },
];
const display = value => value.toFixed(2);
// Editable example thresholds, not a universal school grading policy.
const letterTargets = { 'A+': 95, A: 90, B: 80, C: 70 };

export default function GradeGoal() {
  const [rows, setRows] = useState(example);
  const [finalWeight, setFinalWeight] = useState('50');
  const [scale, setScale] = useState(10);
  const [target, setTarget] = useState('8');
  const [letter, setLetter] = useState('custom');
  const [result, setResult] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const errorDialog = useRef(null);
  const resultHeading = useRef(null);
  const nextId = useRef(4);
  const newName = useRef(null);
  const assessmentWeight = rows.reduce((sum, row) => sum + (Number(row.weight) || 0), 0);
  const totalWeight = assessmentWeight + (Number(finalWeight) || 0);
  const overweight = totalWeight > 100 + 1e-8;
  const generate = event => {
    event.preventDefault();
    const calculation = calculateFinalGoal(rows, finalWeight, scale, target);
    if (!calculation.valid) {
      setResult(null);
      setValidationErrors(calculation.errors);
      errorDialog.current?.showModal();
      return;
    }
    setResult(calculation);
    requestAnimationFrame(() => resultHeading.current?.focus());
  };
  const changeLetter = event => {
    const value = event.target.value;
    setLetter(value);
    if (value !== 'custom') setTarget(String(letterTargets[value] * scale / 100));
  };
  const pending = [{ name: 'Final exam' }];
  const updateRow = (id, field, value) => setRows(current => current.map(row => row.id === id ? { ...row, [field]: value } : row));
  const changeScale = event => {
    const value = Number(event.target.value);
    const convert = score => score === '' ? '' : String(Number((Number(score) * value / scale).toFixed(8)));
    setRows(current => current.map(row => ({ ...row, score: convert(row.score) })));
    setTarget(convert(target));
    setScale(value);
  };
  const addRow = () => {
    setResult(null);
    const id = nextId.current++;
    setRows(current => [...current, { id, name: '', weight: '', score: '' }]);
    requestAnimationFrame(() => newName.current?.focus());
  };
  const reset = () => { setRows(example()); setFinalWeight('50'); setScale(10); setTarget('8'); setLetter('custom'); setResult(null); nextId.current = 4; };

  return <div className="homepage grade-page">
    <header className="home-header">
      <Link to="/" className="home-logo">Student<span>AI</span></Link>
      <nav className="home-nav" aria-label="Main navigation">
        <Link to="/">Home</Link><Link to="/detect">Analysis</Link><Link to="/study-sprint">Study Sprint</Link>
        <Link to="/grade-goal" className="active" aria-current="page">Grade Goal</Link><AuthMenu />
      </nav>
    </header>
    <main className="grade-main">
      <section className="grade-hero">
        <div><span className="home-badge">A CLEAR TARGET FOR YOUR NEXT EXAM</span><h1>Know what you need.<br /><span>Plan your next move.</span></h1><p>Bring your scores and assessment weights. Find out what you need on the work ahead to reach your course goal.</p></div>
        <div className="grade-hero-symbol" aria-hidden="true"><span>YOUR GOAL</span><strong>Σ</strong><span>Small parts. One bigger picture.</span></div>
      </section>
      <div className="grade-layout">
        <form className="grade-input-card" aria-labelledby="grade-input-title" onSubmit={generate} onChange={() => setResult(null)} noValidate>
          <div className="grade-heading"><div><span className="section-label">01 / YOUR COURSE</span><h2 id="grade-input-title">Put the pieces together</h2></div><button type="button" className="grade-text-button" onClick={reset}>Reset example</button></div>
          <p className="grade-hint">Set the final exam weight first, then enter your other assessments and their scores. The final exam score is what this tool calculates. Enter 0 only for an actual zero score.</p>
          <div className="grade-goal-summary">
            <label htmlFor="grade-final-weight">Final exam weight (%)</label>
            <input id="grade-final-weight" type="number" min="0" max="100" step="any" value={finalWeight} onChange={event => setFinalWeight(event.target.value)} aria-invalid={overweight} aria-describedby="grade-weight-status" />
            <p className="grade-hint">Enter a weight greater than 0 and at most 100%. Do not add the final exam again in the assessments below.</p>
          </div>
          <div id="grade-weight-status" aria-live="polite">
            <p className={overweight ? 'grade-weight-error' : 'grade-hint'}>{overweight ? `Total weight is ${Number(totalWeight.toFixed(4))}%. Assessments plus the final exam must not exceed 100%. Reduce the weights by ${Number((totalWeight - 100).toFixed(4))}%.` : `Final: ${finalWeight || 0}% + assessments: ${Number(assessmentWeight.toFixed(4))}% = ${Number(totalWeight.toFixed(4))}%. The total must equal 100% to calculate.`}</p>
          </div>
          <div className="grade-settings">
            <div><label htmlFor="grade-scale">Grading scale</label><select id="grade-scale" value={scale} onChange={changeScale}>{[10, 20, 100].map(value => <option key={value} value={value}>Out of {value}</option>)}</select></div>
            <div><label htmlFor="grade-letter">Goal type</label><select id="grade-letter" value={letter} onChange={changeLetter}><option value="custom">Custom score</option>{Object.keys(letterTargets).map(value => <option key={value} value={value}>{value}</option>)}</select></div>
            <div><label htmlFor="grade-target">{letter === 'custom' ? 'Target overall grade' : `Minimum overall score for ${letter}`}</label><input id="grade-target" type="number" min="0" max={scale} step="any" value={target} onChange={event => setTarget(event.target.value)} aria-describedby="grade-target-help" /></div>
          </div>
          <p id="grade-target-help" className="grade-hint">Example thresholds: A+ = 95%, A = 90%, B = 80%, C = 70%. These are not universal grading rules. Edit the minimum score to match your course. Selecting a letter again restores its example threshold. Switching scale converts scores and the target proportionally.</p>
          {letter !== 'custom' && <p className="grade-goal-summary">Your goal: <strong>{letter}</strong> — minimum overall score <strong>{target === '' ? '—' : target} / {scale}</strong>. Calculate below to find what you need on the remaining assessments.</p>}
          <div className="grade-assessments">{rows.map((row, index) => <fieldset className="grade-row" key={row.id}>
            <legend>Assessment {index + 1}</legend>
            <div className="grade-row-fields">
              <div className="grade-name-field"><label htmlFor={`grade-name-${row.id}`}>Name</label><input ref={index === rows.length - 1 ? newName : null} id={`grade-name-${row.id}`} value={row.name} maxLength={80} placeholder="e.g. Midterm" onChange={event => updateRow(row.id, 'name', event.target.value)} /></div>
              <div><label htmlFor={`grade-weight-${row.id}`}>Weight (%)</label><input id={`grade-weight-${row.id}`} type="number" min="0" max="100" step="any" value={row.weight} onChange={event => updateRow(row.id, 'weight', event.target.value)} /></div>
              <div><label htmlFor={`grade-score-${row.id}`}>Score / {scale}</label><input id={`grade-score-${row.id}`} type="number" min="0" max={scale} step="any" value={row.score} placeholder="Enter score" onChange={event => updateRow(row.id, 'score', event.target.value)} /></div>
              <button type="button" className="grade-remove" aria-label={`Remove assessment ${index + 1}${row.name ? `: ${row.name}` : ''}`} onClick={() => { setResult(null); setRows(current => current.filter(item => item.id !== row.id)); }}>Remove</button>
            </div>
          </fieldset>)}</div>
          <div className="grade-input-footer"><button type="button" className="grade-add" disabled={rows.length >= 20} onClick={addRow}>+ Add assessment</button><span>Weight total: <strong>{Number(totalWeight.toFixed(4))}% / 100%</strong></span></div>
          <p className="grade-hint">Up to 20 assessments plus the final exam. All weights must add up to exactly 100%.</p>
          <button type="submit" className="grade-generate">Calculate required final score →</button>
        </form>
        <aside className="grade-results" aria-labelledby="grade-result-title">
          <div className="grade-result-card" aria-live="polite" aria-atomic="true">
            <span className="section-label">02 / YOUR NEXT TARGET</span>
            <h2 id="grade-result-title" ref={resultHeading} tabIndex={-1}>{!result ? 'Ready when you are' : !result.valid ? 'Let’s check the numbers' : result.status === 'complete' ? 'Your final overall grade' : result.status === 'secured' ? 'Your target is already secured' : result.status === 'unreachable' ? 'This target is out of reach' : pending.length === 1 ? `Needed on ${pending[0].name}` : 'Needed across remaining work'}</h2>
            {!result ? <p>Enter your assessments, choose a score or letter goal, then press Calculate required score. After editing any details, calculate again to see your updated result.</p> : !result.valid ? <><p>Complete the details to see a reliable calculation.</p><ul className="grade-errors">{result.errors.map((error, index) => <li key={index}>{error}</li>)}</ul></> : <>
              <p className="grade-result-note">Goal: {letter === 'custom' ? 'Custom score' : letter} · minimum {display(result.goal)} / {scale}</p>
              <div className="grade-big-number">{result.status === 'complete' ? display(result.earned) : result.status === 'unreachable' ? 'Above ' + scale : requiredScoreLabel(result.required)}<small>{result.status === 'unreachable' ? 'required average' : `/ ${scale}`}</small></div>
              <p>{result.status === 'complete' ? result.achieved ? 'You reached your target. All assessments have been graded.' : 'All assessments have been graded. Your overall grade is below your target.' : result.status === 'secured' ? 'Your graded work already covers your target, even if the remaining scores are zero.' : result.status === 'unreachable' ? `Even full marks on the remaining work would give you ${display(result.maximum)} / ${scale}. Try adjusting your target.` : `Aim for at least ${requiredScoreLabel(result.required)} / ${scale}${pending.length > 1 ? ' as a weighted average across the ungraded assessments' : ' on the remaining assessment'} to reach ${display(result.goal)} overall.`}</p>
              {pending.length > 1 && <p className="grade-result-note">You do not need this exact score on every assessment. Different combinations can reach the same weighted average.</p>}
              <dl className="grade-breakdown"><div><dt>Already contributed</dt><dd>{display(result.earned)} / {scale}</dd></div><div><dt>Weight still ungraded</dt><dd>{Number(result.remainingWeight.toFixed(4))}%</dd></div><div><dt>Highest possible overall</dt><dd>{display(result.maximum)} / {scale}</dd></div></dl>
              <p className="grade-result-note">“Already contributed” is the weighted contribution to your final grade, not the average of graded assessments.</p>
            </>}
          </div>
          <div className="grade-explainer"><h3>Calculated, not predicted.</h3><p>This tool uses your scores and weights only. It does not use AI or send your grades to a server.</p><details><summary>See the calculation</summary><p>Earned contribution = sum of each known score × its weight ÷ 100.</p><p>Required remaining average = (target − earned contribution) ÷ (remaining weight ÷ 100).</p><p>Required scores are rounded up to two decimals. Course-specific rules such as minimum exam scores, dropped assessments, bonus points and rounding policies are not included.</p></details><Link to="/study-sprint" className="home-button secondary">Start working toward your goal →</Link></div>
        </aside>
      </div>
    </main>
    <dialog ref={errorDialog} className="grade-error-dialog" aria-labelledby="grade-error-title" aria-describedby="grade-error-description">
      <h2 id="grade-error-title">Please check your inputs</h2>
      <p id="grade-error-description">We cannot calculate the final score yet. Please fix the following:</p>
      <ul>{validationErrors.map((error, index) => <li key={index}>{error}</li>)}</ul>
      <form method="dialog"><button type="submit" className="grade-generate" autoFocus>Got it — edit inputs</button></form>
    </dialog>
    <footer className="home-footer"><Link to="/" className="footer-brand">StudentAI</Link><p>Your goals, with a clearer path forward.</p></footer>
  </div>;
}
