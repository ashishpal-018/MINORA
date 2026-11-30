import { CheckCircle2, CloudUpload, FileSpreadsheet, RefreshCw, Rows3, Table2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { api } from "../api/client";
import { EmptyState, ErrorNotice, Loading, Panel, SuccessNotice } from "../components/Panel";
import type { Dataset, Preview } from "../types";

export default function Datasets() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const refresh = () => api.datasets().then(setDatasets).catch((e: Error) => setError(e.message)).finally(() => setLoading(false));
  useEffect(() => { void refresh(); }, []);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      const dataset = await api.upload(file);
      setSuccess(`${dataset.filename} is ready to explore.`);
      await refresh();
      await openPreview(dataset);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  async function openPreview(dataset: Dataset) {
    setSelected(dataset.id); setError("");
    try { setPreview(await api.preview(dataset.id)); }
    catch (e) { setError((e as Error).message); }
  }

  return <>
    <div className="page-heading"><div><div className="eyebrow">YOUR INPUTS</div><h1>Datasets</h1><p className="page-lead">Upload a CSV to inspect its structure and prepare it for training.</p></div><button className="button button-secondary" onClick={() => { setLoading(true); void refresh(); }}><RefreshCw size={15} /> Refresh</button></div>
    {error && <ErrorNotice message={error} />}{success && <SuccessNotice message={success} />}
    <Panel title="Upload a dataset" subtitle="CSV files up to 50 MB. Your data stays in this workspace.">
      <label className={`upload-zone${busy ? " uploading" : ""}`}>
        <input type="file" accept=".csv,text/csv" onChange={onFile} disabled={busy} />
        <span className="upload-icon">{busy ? <RefreshCw size={22} className="spin" /> : <CloudUpload size={23} />}</span>
        <strong>{busy ? "Reading your dataset…" : "Drop in a CSV, or browse files"}</strong>
        <span>Comma-separated values · UTF-8 recommended</span>
        {!busy && <span className="button button-primary upload-button"><Upload size={15} /> Choose CSV</span>}
      </label>
    </Panel>
    <div className="content-grid dataset-grid">
      <Panel title="Dataset library" subtitle={`${datasets.length} ${datasets.length === 1 ? "dataset" : "datasets"} available`} className="library-panel">
        {loading ? <Loading /> : datasets.length === 0 ? <EmptyState title="No datasets yet" message="Upload your first CSV above to get started." /> : <div className="dataset-list">
          {datasets.map(dataset => <button className={`dataset-item${selected === dataset.id ? " selected" : ""}`} key={dataset.id} onClick={() => void openPreview(dataset)}>
            <span className="file-icon"><FileSpreadsheet size={18} /></span><span className="dataset-copy"><strong>{dataset.name}</strong><small>{dataset.filename}</small></span><span className="dataset-size">{dataset.row_count.toLocaleString()} rows<br />{dataset.column_count} cols</span>
          </button>)}
        </div>}
      </Panel>
      <Panel title="Data preview" subtitle={preview ? `First ${preview.rows.length} rows of ${preview.total_rows.toLocaleString()}` : "Select a dataset to preview its contents"}>
        {!preview ? <EmptyState title="Ready when you are" message="Choose a dataset from your library to see a sample." /> : preview.rows.length === 0 ? <EmptyState title="No preview rows" message="This CSV does not contain any data rows." /> :
          <div className="table-scroll"><table><thead><tr>{preview.columns.map(col => <th key={col}>{col}</th>)}</tr></thead><tbody>{preview.rows.map((row, i) => <tr key={i}>{preview.columns.map(col => <td key={col}>{row[col] == null ? <span className="missing-cell">—</span> : String(row[col])}</td>)}</tr>)}</tbody></table></div>}
      </Panel>
    </div>
    {preview && <div className="dataset-preview-note"><CheckCircle2 size={16} /><span><strong>Preview loaded.</strong> Open <a href="/exploration">Exploration</a> for missing-value counts and column summaries.</span><span className="preview-meta"><Rows3 size={15} />{preview.total_rows.toLocaleString()} records <Table2 size={15} />{preview.columns.length} fields</span></div>}
  </>;
}
