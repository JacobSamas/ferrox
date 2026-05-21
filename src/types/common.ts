export type Id = string;

export interface KeyValue {
  key: string;
  value: string;
  enabled: boolean;
  description: string | null;
}
