export interface Dataset {
  id: string;
  name: string;
  filename: string;
  row_count: number;
  column_count: number;
  columns: string[];
  created_at: string;
}

export interface ColumnProfile {
  name: string;
  dtype: string;
  non_null: number;
  missing: number;
  unique: number;
  sample_values: unknown[];
  mean: number | null;
  std: number | null;
  minimum: unknown;
  maximum: unknown;
}

export interface DatasetProfile {
  dataset_id: string;
  row_count: number;
  column_count: number;
  duplicate_rows: number;
  columns: ColumnProfile[];
}

export interface Preview {
  dataset_id: string;
  columns: string[];
  rows: Record<string, unknown>[];
  total_rows: number;
}

export interface Model {
  id: string;
  dataset_id: string;
  target_column: string;
  feature_columns: string[];
  algorithm: string;
  task_type: string;
  metrics: Record<string, number>;
  created_at: string;
}

export interface Prediction {
  id: string;
  model_id: string;
  input: Record<string, unknown>;
  prediction: unknown;
  created_at: string;
}

export interface Analytics {
  datasets: number;
  models: number;
  predictions: number;
  latest_training: Model | null;
}
