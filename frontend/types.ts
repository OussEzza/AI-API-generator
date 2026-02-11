
export type ArgumentType = 'number' | 'string' | 'boolean';

export interface ApiArgument {
  name: string;
  type: ArgumentType;
  description: string;
  required: boolean;
}

export interface ApiSchema {
  parameters: ApiArgument[];
}

export interface RecentLog {
  args_json: string;
  result_json: string;
  execution_time: number;
  created_at: string;
}

export interface ApiDocumentation {
  method: string;
  headers: Record<string, string>;
  body: {
    args: Record<string, string>;
  };
  curl_example: string;
}

export interface ApiEndpoint {
  id: number;
  name: string;
  description: string;
  schema?: ApiSchema;
  api_token: string;
  endpoint_url: string;
  usage_count: number;
  last_used: string | null;
  created_at: string;
  python_code?: string;
  recent_logs?: RecentLog[];
  documentation?: ApiDocumentation;
}

export interface GenerateApiResponse {
  status: string;
  id: number;
  name: string;
  description: string;
  api_token: string;
  endpoint_url: string;
  documentation: ApiDocumentation;
}

export interface RunApiResponse {
  result: any;
  message: string;
  execution_time?: number;
}
