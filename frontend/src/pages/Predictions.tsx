import { Activity, Braces, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { EmptyState, ErrorNotice, Panel, SuccessNotice } from "../components/Panel";
import type { Model, Prediction } from "../types";

export default function Predictions() {
  const [searchParams] = useSearchParams();
  const requestedModelId = searchParams.get("model");
  const [models, setModels] = useState<Model[]>([]);
  const [history, setHistory] = useState<Prediction[]>([]);
  const [modelId, setModelId] = useState("");
  const [jsonText, setJsonText] = useState("");
  const [result, setResult] = useState<Prediction[] | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => Promise.all([api.models(), api.predictions()]).then(([m, h]) => {
    setModels(m); setHistory(h);
    if (requestedModelId && m.some(model => model.id === requestedModelId)) setModelId(requestedModelId);
    else if (!modelId && m[0]) setModelId(m[0].id);
  }).catch((e: Error) => setError(e.message));
  useEffect(() => { void load(); }, []);
  const selected = models.find(m => m.id === modelId);
  const example = JSON.stringify([
    Object.fromEntries((selected?.feature_columns ?? []).map(feature => [feature, null])),
  ], null, 2);

  async function submit() {
    setError(""); setSuccess(""); setResult(null);
    let records: Record<string, unknown>[];
    try {
      const parsed: unknown = JSON.parse(jsonText);
      if (!Array.isArray(parsed) || parsed.length === 0 || !parsed.every(row => row && typeof row === "object" && !Array.isArray(row))) throw new Error("Provide a non-empty JSON array of input records.");
      records = parsed as Record<string, unknown>[];
    } catch (e) { setError((e as Error).message || "Input must be valid JSON."); return; }
    setBusy(true);
    try {
      const predictions = await api.predict(modelId, records);
      setResult(predictions); setSuccess(`${predictions.length} prediction${predictions.length === 1 ? "" : "s"} generated and saved to history.`);
      await load();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  return <>
    <div className="page-heading"><div><div className="eyebrow">PUT MODELS TO WORK</div><h1>Predictions</h1><p className="page-lead">Submit feature values to a registered model and keep a record of each result.</p></div></div>
    {error && <ErrorNotice message={error} />}{success && <SuccessNotice message={success} />}
    {models.length === 0 ? <Panel title="Prediction workspace"><EmptyState title="No models to query" message="Train a model first. Its saved pipeline will appear here." /></Panel> : <>
      <div className="prediction-layout">
        <Panel title="Generate predictions" subtitle="Enter one or more JSON records with the model's feature columns">
          <label className="field"><span>Model</span><select value={modelId} onChange={e => setModelId(e.target.value)}>{models.map(model => <option value={model.id} key={model.id}>{model.algorithm.replaceAll("_", " ")} · {model.target_column} · {model.id.slice(0, 8)}</option>)}</select></label>
          {selected && <div className="required-fields"><span>Required fields</span>{selected.feature_columns.map(feature => <code key={feature}>{feature}</code>)}</div>}
          <label className="field json-field"><span><Braces size={14} /> Input records</span><textarea rows={9} spellCheck={false} value={jsonText} onChange={e => setJsonText(e.target.value)} placeholder={example} /></label>
          <div className="form-footer"><span>Provide a JSON array, even for one record.</span><button className="button button-primary" disabled={busy || !jsonText.trim()} onClick={() => void submit()}>{busy ? <><span className="spinner spinner-light" /> Predicting…</> : <><Send size={14} /> Run prediction</>}</button></div>
        </Panel>
        <Panel title="Results" subtitle="Predictions returned by the saved model">
          {!result ? <EmptyState title="No result yet" message="Your prediction output will appear here." /> : <div className="prediction-results">{result.map((item, index) => <div className="prediction-result" key={item.id}><span>RECORD {String(index + 1).padStart(2, "0")}</span><strong>{String(item.prediction)}</strong><small>{item.id.slice(0, 8)}</small></div>)}</div>}
        </Panel>
      </div>
      <Panel title="Prediction history" subtitle="Latest saved predictions">
        {history.length === 0 ? <EmptyState title="History is empty" message="Generated predictions are saved here." /> : <div className="table-scroll"><table><thead><tr><th>Prediction</th><th>Model</th><th>Input</th><th>Created</th></tr></thead><tbody>{history.map(row => <tr key={row.id}><td><strong>{String(row.prediction)}</strong></td><td><code>{row.model_id.slice(0, 8)}</code></td><td className="sample-cell">{JSON.stringify(row.input)}</td><td>{new Date(row.created_at).toLocaleString()}</td></tr>)}</tbody></table></div>}
      </Panel>
    </>}
    <div className="tip-banner"><span><Activity size={18} /></span><div><strong>Reproducible outputs</strong><p>Every request is associated with its model version and saved in the local database for later review.</p></div></div>
  </>;
}
