import { Activity, ArrowUpRight, Boxes, ChartNoAxesCombined, CircleHelp, Database, FlaskConical, Gauge, Orbit, Sparkles } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard", icon: Gauge, end: true },
  { to: "/datasets", label: "Datasets", icon: Database },
  { to: "/exploration", label: "Exploration", icon: ChartNoAxesCombined },
  { to: "/training", label: "Training", icon: FlaskConical },
  { to: "/predictions", label: "Predictions", icon: Activity },
  { to: "/models", label: "Model registry", icon: Boxes },
];

export default function Layout() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand">
          <span className="brand-mark"><Orbit size={19} /></span>
          <span>minora<span className="brand-period">.</span><small>ML WORKSPACE</small></span>
        </NavLink>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-promo">
            <span className="promo-icon"><Sparkles size={16} /></span>
            <strong>Data, meet clarity.</strong>
            <p>Explore your data and build a model when you're ready.</p>
            <NavLink to="/about">How it works <ArrowUpRight size={13} /></NavLink>
          </div>
          <NavLink className="nav-link about-link" to="/about"><CircleHelp size={17} /><span>About MINORA</span></NavLink>
          <div className="connection"><span /> API workspace</div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>Machine learning</strong></div>
          <div className="topbar-right"><span className="environment-badge"><span />LOCAL WORKSPACE</span><div className="avatar">M</div></div>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}
