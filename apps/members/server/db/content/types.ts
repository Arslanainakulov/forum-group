export type QuestionSpec = {
  key: string;
  order: number;
  type: string;
  text: string;
  required: boolean;
  config?: Record<string, unknown>;
};
