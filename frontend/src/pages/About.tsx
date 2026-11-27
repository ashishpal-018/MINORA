import { Activity, Database, FlaskConical, LockKeyhole, Sparkles } from "lucide-react";
import { Panel } from "../components/Panel";

const principles = [
  { icon: Database, title: "Data stays yours", text: "CSV files and model artifacts are stored locally by the backend. No external analytics or hosted model service is required." },
  { icon: FlaskConical, title: "Useful baselines", text: "Start with a dummy baseline or random forest. Optional XGBoost support can be enabled by installing the project's xgboost extra." },
  { icon: Activity, title: "Metrics with context", text: "MINORA displays metrics calculated on a held-out split. Results are not fabricated or presented as a guarantee of performance." },
];

export default function About() {
  return <>
    <div className="page-heading"><div><div className="eyebrow">A THOUGHTFUL ML WORKSPACE</div><h1>About MINORA</h1><p className="page-lead">Make data work more approachable, inspectable, and grounded in your actual inputs.</p></div></div>
    <div className="about-hero"><span className="about-orbit"><Sparkles size={26} /></span><div><div className="eyebrow">DATA IN. CLARITY OUT.</div><h2>Start with what the data says.</h2><p>MINORA is a local-first machine-learning platform for tabular CSV data. It guides you through upload, exploration, model training, and repeatable prediction.</p></div></div>
    <div className="about-principles">{principles.map(({ icon: Icon, title, text }) => <article className="principle-card" key={title}><span><Icon size={19} /></span><h3>{title}</h3><p>{text}</p></article>)}</div>
    <Panel title="Built for transparency" subtitle="A practical starter platform—not a substitute for domain knowledge or validation">
      <div className="about-details"><div><strong><LockKeyhole size={15} /> Local storage</strong><p>Configure the SQLite database, dataset upload folder, and model artifact folder with environment variables.</p></div><div><strong><Database size={15} /> Flexible inputs</strong><p>Numeric and categorical features are preprocessed in the fitted pipeline. Missing feature values are imputed from training data.</p></div><div><strong><FlaskConical size={15} /> Inferred task</strong><p>MINORA treats non-numeric or boolean targets as classification and numeric targets as regression. Review this choice before relying on output.</p></div></div>
    </Panel>
  </>;
}
