import AuthMenu from "./auth-menu.jsx";
import { Link } from "react-router-dom";
import "./homepage.css";
import "./landing.css";
import ProjectOverview from "./project-overview.jsx";

function StudyIllustration() {
  return <div className="study-scene">
    <span className="scene-caption">A LITTLE FOCUS. A FRESH START.</span>
    <svg viewBox="0 0 480 340" aria-hidden="true" className="study-illustration">
      <circle cx="250" cy="158" r="138" fill="#D7F9FA" />
      <circle cx="375" cy="65" r="30" fill="#EAE7D6" />
      <path d="M62 285H431" stroke="#365749" strokeWidth="8" strokeLinecap="round" />
      <g className="scene-leaf" fill="#5D7B6F"><path d="M385 247C342 215 353 170 385 207Z" /><path d="M386 223C415 186 438 201 386 247Z" /><path d="M386 245V185" stroke="#365749" strokeWidth="4" /></g>
      <path d="M360 242H412L405 281H368Z" fill="#A4C3A2" />
      <rect x="106" y="112" width="230" height="153" rx="14" fill="#365749" />
      <rect x="116" y="123" width="210" height="130" rx="7" fill="#FBFCF8" />
      <rect x="137" y="144" width="86" height="10" rx="5" fill="#A4C3A2" />
      <rect x="137" y="164" width="124" height="6" rx="3" fill="#EAE7D6" />
      <rect x="137" y="185" width="32" height="45" rx="5" fill="#B0D4B8" />
      <rect x="179" y="171" width="32" height="59" rx="5" fill="#A4C3A2" />
      <rect x="221" y="192" width="32" height="38" rx="5" fill="#5D7B6F" />
      <path d="M92 265H350L363 278Q363 285 351 285H91Q79 285 79 278Z" fill="#5D7B6F" />
      <path d="M196 265H248L244 271H200Z" fill="#B0D4B8" />
      <g transform="rotate(-9 78 233)"><rect x="35" y="222" width="71" height="16" rx="4" fill="#A4C3A2" /><rect x="41" y="239" width="72" height="16" rx="4" fill="#EAE7D6" /><rect x="32" y="256" width="79" height="19" rx="4" fill="#365749" /></g>
      <g className="scene-star" fill="#365749"><path d="M86 86L91 100L105 105L91 110L86 124L81 110L67 105L81 100Z" /><path d="M341 52L344 60L352 63L344 66L341 74L338 66L330 63L338 60Z" /></g>
      <g transform="rotate(8 306 111)"><rect x="277" y="61" width="77" height="87" rx="10" fill="#B0D4B8" /><circle cx="315" cy="96" r="16" fill="#FBFCF8" /><path d="M308 96L313 101L323 90" fill="none" stroke="#365749" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d="M295 126H335" stroke="#365749" strokeWidth="4" strokeLinecap="round" /></g>
    </svg>
    <div className="scene-message"><span aria-hidden="true">✦</span><div><strong>Small steps. Meaningful progress.</strong><p>Make space for the way you learn.</p></div></div>
  </div>;
}

const features = [
  { icon: "%", label: "SET A CLEAR TARGET", title: "What score do you need?", description: "Add your grades and assessment weights to find the score you need on remaining work. Explore achievable goals with a simple calculation.", link: "/grade-goal", action: "Calculate my grade goal" },
  { icon: "↗", label: "KNOW YOUR STARTING POINT", title: "See the bigger picture.", description: "Explore a final-grade estimate based on your study habits and background. A starting point for reflection, not a label.", link: "/detect", action: "Explore my performance" },
  { icon: "⇄", label: "EXPLORE THE POSSIBILITIES", title: "What could you change?", description: "Compare different study times and attendance patterns side by side. Bring new questions to your next conversation with a teacher.", link: "/detect#scenario-comparison", action: "Compare study scenarios" },
  { icon: "✓", label: "MAKE TIME FOR YOUR GOALS", title: "Give your week direction.", description: "Turn a subject and a goal into a seven-day plan, with practice, review and room to rest. Start with the time you have.", link: "/study-planner", action: "Build my study plan" },
];

export default function Homepage() {
  return <div className="homepage landing-page">
    <header className="home-header">
      <Link to="/" className="home-logo">Student<span>AI</span></Link>
      <nav className="home-nav" aria-label="Main navigation">
        <Link to="/" className="active" aria-current="page">Home</Link>
        <a href="#about">About</a>
        <Link to="/detect">Analysis</Link>
        <Link to="/study-planner">Study Planner</Link>
        <Link to="/grade-goal">Grade Goal</Link>
        <AuthMenu />
      </nav>
    </header>
    <main>
      <section className="home-hero">
        <div className="hero-content">
          <span className="home-badge">YOUR LEARNING, A LITTLE CLEARER</span>
          <h1>Big goals.<br /><span>Small steps.<br />Your next chapter.</span></h1>
          <p>Meet StudentAI: a space to understand your learning, explore possibilities and create a study week that works for you.</p>
          <div className="hero-actions">
            <Link to="/study-planner" className="home-button primary">Plan my week <span aria-hidden="true">↗</span></Link>
            <Link to="/detect" className="home-button secondary">Explore my performance</Link>
          </div>
          <p className="hero-note">A clearer starting point. A practical next step. At your pace.</p>
        </div>
        <StudyIllustration />
      </section>
      <section id="about" className="home-about">
        <div className="landing-section-intro"><span className="section-label">MADE FOR YOUR LEARNING JOURNEY</span><h2>A little clarity goes a long way.</h2><p>Whether you are figuring out where you stand or deciding what to study next, find a useful place to start.</p></div>
        <div className="home-features">{features.map(feature => <article className="feature-card" key={feature.title}>
          <span className="landing-feature-icon" aria-hidden="true">{feature.icon}</span>
          <span className="feature-number">{feature.label}</span><h3>{feature.title}</h3><p>{feature.description}</p>
          <Link to={feature.link} className="landing-text-link">{feature.action} <span aria-hidden="true">→</span></Link>
        </article>)}</div>
      </section>
      <ProjectOverview />
    </main>
    <footer className="home-footer"><Link to="/" className="footer-brand">StudentAI</Link><p>A little clarity. A plan of your own.</p><Link to="/study-planner">Start your next chapter →</Link></footer>
  </div>;
}
