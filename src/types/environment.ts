export interface EnvVariable {
  id: string;
  environment_id: string;
  key: string;
  value: string;
  is_secret: boolean;
  is_enabled: boolean;
}

export interface Environment {
  id: string;
  name: string;
  is_active: boolean;
  created_at: number;
  updated_at: number;
  variables: EnvVariable[];
}
