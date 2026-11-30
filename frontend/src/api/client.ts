import type { Analytics, Dataset, DatasetProfile, Model, Prediction, Preview } from "../types";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8000/api").replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, init);
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json() as { detail?: string };
      message = body.detail ?? message;
    } catch {
      // Use the status message for non-JSON responses.
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export const api = {
  analytics: () => request<Analytics>("/analytics/summary"),
  datasets: () => request<Dataset[]>("/datasets"),
  upload: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<Dataset>("/datasets/upload", { method: "POST", body: form });
  },
  profile: (id: string) => request<DatasetProfile>(`/datasets/${id}/profile`),
  preview: (id: string) => request<Preview>(`/datasets/${id}/preview`),
  models: () => request<Model[]>("/models"),
  model: (id: string) => request<Model>(`/models/${id}`),
  train: (data: {
    dataset_id: string;
    target_column: string;
    feature_columns: string[];
    algorithm: string;
  }) => request<Model>("/train", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  predict: (id: string, records: Record<string, unknown>[]) =>
    request<Prediction[]>(`/models/${id}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ records }),
    }),
  predictions: () => request<Prediction[]>("/predictions"),
};
