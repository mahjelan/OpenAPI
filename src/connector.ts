/**
 * Fetches data from an API using connector config and endpoint
 */

import type { ApiConnectorConfig, EndpointConfig } from './types.js';
import { getAuthHeaders, getAuthQueryParams } from './auth.js';

export interface RequestOptions {
  connector: ApiConnectorConfig;
  endpoint: EndpointConfig;
  body?: unknown;
  query?: Record<string, string>;
}

export async function apiRequest<T = unknown>(options: RequestOptions): Promise<{
  data: T;
  status: number;
  headers: Headers;
}> {
  const { connector, endpoint, body, query } = options;
  const url = new URL(endpoint.path, connector.baseUrl);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...connector.headers,
    ...getAuthHeaders(connector.auth ?? { type: 'none' }),
  };

  const queryParams = {
    ...getAuthQueryParams(connector.auth ?? { type: 'none' }),
    ...query,
  };
  Object.entries(queryParams).forEach(([k, v]) => url.searchParams.set(k, v));

  const init: RequestInit = {
    method: endpoint.method,
    headers,
  };
  if (body !== undefined && endpoint.method !== 'GET') {
    init.body = JSON.stringify(body);
  }

  const start = Date.now();
  const response = await fetch(url.toString(), init);
  const durationMs = Date.now() - start;

  let data: T;
  const contentType = response.headers.get('content-type') ?? '';
  const text = await response.text();
  if (contentType.includes('application/json') && text) {
    try {
      data = JSON.parse(text) as T;
    } catch {
      data = text as unknown as T;
    }
  } else {
    data = text as unknown as T;
  }

  if (!response.ok) {
    throw new ApiRequestError(
      response.status,
      typeof data === 'object' && data !== null && 'message' in data
        ? String((data as { message: unknown }).message)
        : text || response.statusText,
      durationMs
    );
  }

  return { data, status: response.status, headers: response.headers };
}

export class ApiRequestError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly durationMs: number
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}
