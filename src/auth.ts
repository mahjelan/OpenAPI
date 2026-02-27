/**
 * Resolves auth credentials from environment and builds request options
 */

import type { AuthConfig } from './types.js';

export function getAuthHeaders(config: AuthConfig): Record<string, string> {
  const headers: Record<string, string> = {};
  const getEnv = (key?: string) => (key ? process.env[key] : undefined);

  switch (config.type) {
    case 'bearer': {
      const token = getEnv(config.credentialsEnv);
      if (token) headers['Authorization'] = `Bearer ${token}`;
      break;
    }
    case 'api_key_header': {
      const key = getEnv(config.credentialsEnv);
      const name = config.headerName ?? 'X-API-Key';
      if (key) headers[name] = key;
      break;
    }
    case 'basic': {
      const username = getEnv(config.usernameEnv);
      const password = getEnv(config.passwordEnv);
      if (username && password) {
        const encoded = Buffer.from(`${username}:${password}`).toString('base64');
        headers['Authorization'] = `Basic ${encoded}`;
      }
      break;
    }
    case 'api_key_query':
    case 'none':
      break;
  }
  return headers;
}

export function getAuthQueryParams(config: AuthConfig): Record<string, string> {
  if (config.type !== 'api_key_query') return {};
  const key = config.credentialsEnv ? process.env[config.credentialsEnv] : undefined;
  const param = config.queryParam ?? 'api_key';
  if (!key) return {};
  return { [param]: key };
}
