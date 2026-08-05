// Client-safe types only — no imports from server/, so this file never pulls db/postgres
// code into the client bundle. Shapes intentionally mirror server/forms/queries.ts.
export type ClientFormQuestion = {
  id: string;
  key: string;
  order: number;
  type: string;
  text: string;
  required: boolean;
  config: Record<string, unknown>;
};

export type CommitmentOption = {
  id: string;
  action: string;
  dueOn: string | null;
  doneCriteria: string | null;
};

export type MetricOption = {
  key: string;
  name: string;
  unit: string;
};
