import { ChartNoAxesCombined, Database, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api/client";
import { EmptyState, ErrorNotice, Loading, Panel } from "../components/Panel";
import type { Dataset, DatasetProfile } from "../types";

export default function Exploration() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [datasetId, setDatasetId] = useState("");
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.datasets().then(items => { setDatasets(items); if (items[0]) setDatasetId(items[0].id); }).catch((e: Error) => setError(e.message)); }, []);
  useEffect(() => {
    if (!datasetId) { setProfile(null); return; }
    setBusy(true); setError("");
    api.profile(datasetId).then(setProfile).catch((e: Error) => setError(e.message)).finally(() => setBusy(false));
  }, [datasetId]);

  return <>
    <div className="page-heading"><div><div className="eyebrow">UNDERSTAND YOUR INPUTS</div><h1>Exploration</h1><p className="page-lead">A factual overview of the values in your dataset—no assumptions, just what’s there.</p></div>{datasets.length > 0 && <label className="select-wrap"><Database size={15} /><select value={datasetId} onChange={e => setDatasetId(e.target.value)}>{datasets.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>}</div>
    {error && <ErrorNotice message={error} />}
    {datasets.length === 0 ? <Panel title="Start with a dataset"><EmptyState title="Nothing to explore yet" message="Upload a CSV dataset before opening its profile." /></Panel> : busy ? <Loading label="Profiling dataset…" /> : profile && <>
      <div className="metric-grid compact-grid">
        <div className="metric-card"><div className="metric-icon violet"><Database size={18} /></div><div className="metric-label">Rows</div><div className="metric-value">{profile.row_count.toLocaleString()}</div><div className="metric-note">records in this file</div></div>
        <div className="metric-card"><div className="metric-icon mint"><ChartNoAxesCombined size={18} /></div><div className="metric-label">Columns</div><div className="metric-value">{profile.column_count}</div><div className="metric-note">fields available</div></div>
        <div className="metric-card"><div className="metric-icon amber"><RefreshCw size={18} /></div><div className="metric-label">Duplicate rows</div><div className="metric-value">{profile.duplicate_rows.toLocaleString()}</div><div className="metric-note">exact full-row matches</div></div>
      </div>
      <Panel title="Column profile" subtitle="Summary statistics calculated directly from this dataset">
        <div className="table-scroll"><table className="profile-table"><thead><tr><th>Column</th><th>Type</th><th>Non-null</th><th>Missing</th><th>Unique</th><th>Mean</th><th>Min</th><th>Max</th><th>Sample values</th></tr></thead><tbody>
          {profile.columns.map(col => <tr key={col.name}><td><strong>{col.name}</strong></td><td><span className="type-pill">{col.dtype}</span></td><td>{col.non_null.toLocaleString()}</td><td><span className={col.missing ? "missing-count" : ""}>{col.missing.toLocaleString()}</span></td><td>{col.unique.toLocaleString()}</td><td>{col.mean == null ? "—" : col.mean.toPrecision(4)}</td><td>{col.minimum == null ? "—" : String(col.minimum)}</td><td>{col.maximum == null ? "—" : String(col.maximum)}</td><td className="sample-cell">{col.sample_values.map(String).join(", ") || "—"}</td></tr>)}
        </tbody></table></div>
      </Panel>
    </>}
  </>;
}
