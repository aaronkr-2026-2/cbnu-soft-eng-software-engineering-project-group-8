import { useState } from "react";
import { Link } from "react-router-dom";
import "./project-overview.css";

const exampleTasks = [
  { title: "Refresh one key idea", detail: "Read your notes and write a short summary.", minutes: 10 },
  { title: "Put it into practice", detail: "Try a few exercises without looking at the answers.", minutes: 25 },
  { title: "Reflect and reset", detail: "Note one win and one question for tomorrow.", minutes: 10 },
];

export default function ProjectOverview() {
  const [checked, setChecked] = useState([]);
  return <>
    <section className="learning-preview" aria-labelledby="learning-preview-title">
      <div className="learning-preview-copy">
        <span className="section-label">LESS OVERWHELM. MORE MOMENTUM.</span>
        <h2 id="learning-preview-title">A week that fits<br />your real life.</h2>
        <p>You do not need a perfect routine to begin. Choose your goal, tell us when you are free, and make room for focused sessions and well-earned breaks.</p>
        <ul className="learning-benefits"><li>Focus on the topics you want to improve</li><li>Set study time for each day, including days off</li><li>Check off tasks and download your plan</li></ul>
        <Link to="/study-planner" className="home-button primary">Find my rhythm →</Link>
      </div>
      <div className="learning-checklist">
        <div className="checklist-heading"><div><span className="section-label">AN EXAMPLE STUDY SESSION</span><h3>A little focus for today</h3></div><span className="checklist-time">45 min</span></div>
        <p className="checklist-instruction">Try checking off a task. This preview is just for exploring.</p>
        <div className="checklist-items">{exampleTasks.map((task, index) => <label className={checked.includes(index) ? "checklist-done" : ""} key={task.title}>
          <input type="checkbox" checked={checked.includes(index)} onChange={event => setChecked(current => event.target.checked ? [...current, index] : current.filter(item => item !== index))} />
          <span><strong>{task.title}</strong><small>{task.detail}</small></span><span className="checklist-minutes">{task.minutes} min</span>
        </label>)}</div>
        <div className="checklist-progress"><span aria-live="polite">{checked.length === 3 ? "A small win. A good place to start." : `${checked.length} of 3 preview tasks complete`}</span><progress value={checked.length} max={3} aria-label="Preview task completion" /></div>
        <p className="checklist-footnote">Illustrative checklist · Your personal plan is created in Study Planner.</p>
      </div>
    </section>
    <section className="learning-invitation" aria-labelledby="invitation-title">
      <span className="invitation-spark" aria-hidden="true">✳</span>
      <span className="section-label">START WHERE YOU ARE</span>
      <h2 id="invitation-title">Your next small step<br />could start here.</h2>
      <p>Explore your learning today. Make a little room for tomorrow.</p>
      <div className="hero-actions"><Link to="/detect" className="home-button primary">Explore my performance →</Link><Link to="/study-planner" className="home-button secondary">Create a study plan</Link></div>
      <p className="learning-expectation">Predictions are estimates, and plans are suggestions. Your learning journey is always yours to shape.</p>
    </section>
  </>;
}
