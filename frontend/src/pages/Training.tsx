import { ArrowRight, FlaskConical, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { ErrorNotice, Panel, SuccessNotice } from "../components/Panel";
import type { Dataset, Model } from "../types";

export default function Training() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [datasetId, setDatasetId] = useState("");
  const [target, setTarget] = useState("");
  const [features, setFeatures] = useState<string[]>([]);
  const [algorithm, setAlgorithm] = useState("random_forest");
  const [result, setResult] = useState<Model | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.datasets().then(items => { setDatasets(items); if (items[0]) setDatasetId(items[0].id); }).catch((e: Error) => setError(e.message)); }, []);
  const dataset = useMemo(() => datasets.find(d => d.id === datasetId), [datasets, datasetId]);
  function chooseDataset(id: string) { setDatasetId(id); setTarget(""); setFeatures([]); setResult(null); }
  function toggleFeature(column: string) { setFeatures(current => current.includes(column) ? current.filter(item => item !== column) : [...current, column]); }
  async function onTrain() {
    setBusy(true); setError(""); setResult(null);
    try { setResult(await api.train({ dataset_id: datasetId, target_column: target, feature_columns: features, algorithm })); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  const canTrain = !!dataset && !!target && features.length > 0 && !busy;

  return <>
    <div className="page-heading"><div><div className="eyebrow">BUILD A MODEL</div><h1>Training</h1><p className="page-lead">Choose what to predict and which columns to learn from. Evaluation is performed on held-out data.</p></div></div>
    {error && <ErrorNotice message={error} />}{result && <SuccessNotice message={`Training complete. ${result.task_type} model evaluated and saved to the registry.`} />}
    {datasets.length === 0 ? <Panel title="A dataset is required"><div className="training-empty"><FlaskConical size={25} /><div><strong>Upload your data to begin</strong><p>Training needs a dataset with a target and at least one feature.</p></div><Link className="button button-primary" to="/datasets">Go to datasets <ArrowRight size={15} /></Link></div></Panel> : <>
      <div className="training-layout">
        <Panel title="Configure training" subtitle="Select data and define the prediction task">
          <div className="form-grid">
            <label className="field"><span>Dataset</span><select value={datasetId} onChange={e => chooseDataset(e.target.value)}>{datasets.map(d => <option key={d.id} value={d.id}>{d.name} · {d.row_count} rows</option>)}</select></label>
            <label className="field"><span>Algorithm</span><select value={algorithm} onChange={e => setAlgorithm(e.target.value)}><option value="random_forest">Random forest</option><option value="dummy">Dummy baseline</option><option value="xgboost">XGBoost (optional)</option></select></label>
            <label className="field"><span>Target column <small>What you want to predict</small></span><select value={target} onChange={e => { setTarget(e.target.value); setFeatures(current => current.filter(c => c !== e.target.value)); }}><option value="">Select a target…</option>{dataset?.columns.map(column => <option key={column} value={column}>{column}</option>)}</select></label>
            <div className="field"><span>Feature columns <small>Inputs used to predict the target</small></span><div className="feature-box">{dataset?.columns.filter(column => column !== target).map(column => <label className="check-row" key={column}><input type="checkbox" checked={features.includes(column)} onChange={() => toggleFeature(column)} /><span>{column}</span></label>)}</div></div>
          </div>
          <div className="form-footer"><span>{features.length} feature{features.length === 1 ? "" : "s"} selected</span><button className="button button-primary" disabled={!canTrain} onClick={() => void onTrain()}>{busy ? <><span className="spinner spinner-light" /> Training…</> : <><FlaskConical size={15} /> Train model</>}</button></div>
        </Panel>
        <aside className="training-aside">
          <div className="info-card"><div className="info-icon"><Sparkles size={18} /></div><strong>What happens next?</strong><p>MINORA infers classification or regression from your target column, imputes missing feature values, encodes categories, and evaluates on a held-out split.</p></div>
          <div className="info-card subtle-info"><strong>Responsible interpretation</strong><p>Metrics are calculated from this dataset split. Review data quality, leakage, and representativeness before using a model for decisions.</p></div>
        </aside>
      </div>
      {result && <Panel title="Evaluation results" subtitle={`${result.algorithm.replaceAll("_", " ")} · ${result.task_type} · ${new Date(result.created_at).toLocaleString()}`}>
        <div className="result-layout"><div className="result-target"><span>Target</span><strong>{result.target_column}</strong><small>{result.feature_columns.length} feature columns</small></div><div className="result-metrics">{Object.entries(result.metrics).map(([name, value]) => <div className="result-metric" key={name}><span>{name.replaceAll("_", " ")}</span><strong>{value == null ? "—" : Number(value).toFixed(4)}</strong></div>)}</div><Link className="text-link" to="/models">Open model registry <ArrowRight size={14} /></Link></div>
      </Panel>}
    </>}
  </>;
}
