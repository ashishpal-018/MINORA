import { ArrowRight, ArrowUpRight, Database, FlaskConical, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { EmptyState, ErrorNotice, Loading, Panel } from "../components/Panel";
import type { Analytics, Model } from "../types";

function Metric({ label, value, note, icon: Icon, tone }: { label: string; value: number; note: string; icon: typeof Database; tone: string }) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={18} /></div><div className="metric-label">{label}</div><div className="metric-value">{value.toLocaleString()}</div><div className="metric-note">{note}</div></div>;
}

function formatMetric(model: Model) {
  const [name, value] = Object.entries(model.metrics)[0] ?? ["metric", 0];
  const formatted = value == null ? "not defined" : Number(value).toFixed(3);
  return `${name.replaceAll("_", " ")} · ${formatted}`;
}

export default function Dashboard() {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api.analytics().then(setData).catch((e: Error) => setError(e.message)); }, []);

  return (
    <>
      <div className="welcome-row">
        <div><div className="eyebrow"><Sparkles size={13} /> YOUR DATA SCIENCE WORKSPACE</div><h1>Make sense of your data.</h1><p className="page-lead">Bring data in, explore what’s there, and build models you can put to work.</p></div>
        <Link className="button button-primary" to="/datasets"><Database size={16} /> Add a dataset <ArrowRight size={15} /></Link>
      </div>
      {error && <ErrorNotice message={error} />}
      {!data ? <Loading /> : <>
        <div className="metric-grid">
          <Metric label="Datasets" value={data.datasets} note="uploaded to your workspace" icon={Database} tone="violet" />
          <Metric label="Models" value={data.models} note="trained and registered" icon={FlaskConical} tone="mint" />
          <Metric label="Predictions" value={data.predictions} note="saved prediction records" icon={ArrowUpRight} tone="amber" />
        </div>
        <div className="dashboard-columns">
          <Panel title="Your workflow" subtitle="A clear path from raw data to useful predictions">
            <div className="workflow-list">
              {[
                { n: "01", title: "Bring in a dataset", text: "Upload a CSV and get a quick structural profile.", link: "/datasets", label: "Browse datasets" },
                { n: "02", title: "Explore the details", text: "Review columns, missing values, and data distributions.", link: "/exploration", label: "Explore data" },
                { n: "03", title: "Train a model", text: "Choose your target, features, and a baseline algorithm.", link: "/training", label: "Start training" },
              ].map(step => <div className="workflow-step" key={step.n}><span className="step-number">{step.n}</span><div><strong>{step.title}</strong><p>{step.text}</p></div><Link to={step.link} aria-label={step.label}><ArrowRight size={16} /></Link></div>)}
            </div>
          </Panel>
          <Panel title="Latest model" subtitle="Most recent training run">
            {data.latest_training ? <div className="latest-model">
              <div className="model-badge"><FlaskConical size={18} /></div>
              <div><strong>{data.latest_training.algorithm.replaceAll("_", " ")}</strong><p>Predicting <code>{data.latest_training.target_column}</code></p></div>
              <div className="latest-score">{formatMetric(data.latest_training)}<small>evaluation</small></div>
              <Link className="text-link" to="/models">View registry <ArrowRight size={14} /></Link>
            </div> : <EmptyState title="No models yet" message="Train a model to see its evaluation summary here." />}
          </Panel>
        </div>
        <div className="tip-banner"><span><Sparkles size={18} /></span><div><strong>A note on metrics</strong><p>MINORA reports metrics calculated from a held-out test split of your uploaded data. They describe that evaluation only, not a guarantee of future performance.</p></div></div>
      </>}
    </>
  );
}
