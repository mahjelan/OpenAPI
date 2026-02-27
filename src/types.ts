/**
 * Core types for API integration platform
 */

export type AuthType =
  | 'none'
  | 'bearer'
  | 'api_key_header'
  | 'api_key_query'
  | 'basic';

export interface AuthConfig {
  type: AuthType;
  /** Header name for api_key_header, e.g. X-API-Key */
  headerName?: string;
  /** Query param name for api_key_query */
  queryParam?: string;
  /** Env var name to read secret from (e.g. MY_APP_API_KEY) */
  credentialsEnv?: string;
  /** For basic auth: username env var */
  usernameEnv?: string;
  /** For basic auth: password env var */
  passwordEnv?: string;
}

export interface ApiConnectorConfig {
  id: string;
  name: string;
  baseUrl: string;
  auth?: AuthConfig;
  /** Default headers for all requests */
  headers?: Record<string, string>;
}

export interface EndpointConfig {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  /** Optional body template key (from flow input) */
  bodyKey?: string;
  /** Optional query params from flow input */
  queryMap?: Record<string, string>;
}

export interface DataMapping {
  /** JSON path or key in source data to use */
  sourcePath: string;
  /** Key to set in target payload */
  targetKey: string;
  /** Optional transform: passthrough | string | number | json */
  transform?: 'passthrough' | 'string' | 'number' | 'json';
}

export interface FlowStep {
  connectorId: string;
  endpoint: EndpointConfig;
  /** Map flow input/previous step output to this request */
  mapping?: DataMapping[];
  /** If set, response is stored under this key for next steps */
  outputKey?: string;
}

export interface FlowConfig {
  id: string;
  name: string;
  description?: string;
  steps: FlowStep[];
  /** Optional: trigger via webhook at POST /webhooks/:flowId */
  webhookTrigger?: boolean;
}

export interface IntegrationConfig {
  connectors: ApiConnectorConfig[];
  flows: FlowConfig[];
}

export interface RunResult {
  success: boolean;
  flowId: string;
  runId: string;
  steps: Array<{
    stepIndex: number;
    connectorId: string;
    status: 'ok' | 'error';
    statusCode?: number;
    durationMs: number;
    outputKey?: string;
    error?: string;
  }>;
  output?: Record<string, unknown>;
  error?: string;
}
