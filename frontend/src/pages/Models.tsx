import { ArrowUpRight, Boxes, CircleHelp } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { EmptyState, ErrorNotice, Loading, Panel } from "../components/Panel";
import type { Model } from "../types";

export default function Models() {
  const [models, setModels] = useState<Model[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  useEffect(() => { api.models().then(setModels).catch((e: Error) => setError(e.message)).finally(() => setBusy(false)); }, []);
  return <>
    <div className="page-heading"><div><div className="eyebrow">SAVED ARTIFACTS</div><h1>Model registry</h1><p className="page-lead">Your trained pipelines, evaluation results, and links back to their source datasets.</p></div><Link className="button button-primary" to="/training"><Boxes size={15} /> Train a model</Link></div>
    {error && <ErrorNotice message={error} />}
    <Panel title="Registered models" subtitle={`${models.length} saved training ${models.length === 1 ? "run" : "runs"}`}>
      {busy ? <Loading /> : models.length === 0 ? <EmptyState title="Your registry is waiting" message="Trained models and their evaluation metrics will be stored here." /> : <div className="model-list">{models.map(model => <div className="registry-row" key={model.id}>
        <span className="registry-icon"><Boxes size={18} /></span><div className="registry-main"><strong>{model.algorithm.replaceAll("_", " ")}</strong><span>Target <code>{model.target_column}</code> · {model.feature_columns.length} features</span><small>{model.id}</small></div>
        <div className="registry-kind"><span>{model.task_type}</span><small>task</small></div>
        <div className="registry-metrics">{Object.entries(model.metrics).map(([key, value]) => <div key={key}><small>{key.replaceAll("_", " ")}</small><strong>{value == null ? "—" : Number(value).toFixed(4)}</strong></div>)}</div>
        <time>{new Date(model.created_at).toLocaleDateString()}</time><Link to={`/predictions?model=${model.id}`} title="Use model for predictions"><ArrowUpRight size={17} /></Link>
      </div>)}</div>}
    </Panel>
    <div className="tip-banner"><span><CircleHelp size={18} /></span><div><strong>Model artifacts live with this workspace</strong><p>Registered metadata is stored in SQLite; fitted preprocessing and estimator pipelines are saved under the configured model directory.</p></div></div>
  </>;
}
