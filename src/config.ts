/**
 * Load and validate integration config from JSON file or object
 */

import { readFile } from 'fs/promises';
import type { IntegrationConfig, ApiConnectorConfig, FlowConfig } from './types.js';

const defaultConfigPath = 'integrations.json';

export async function loadConfig(path: string = defaultConfigPath): Promise<IntegrationConfig> {
  const content = await readFile(path, 'utf-8');
  const raw = JSON.parse(content) as unknown;
  return validateConfig(raw);
}

export function validateConfig(raw: unknown): IntegrationConfig {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Config must be an object');
  }
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.connectors)) {
    throw new Error('Config must have connectors array');
  }
  if (!Array.isArray(o.flows)) {
    throw new Error('Config must have flows array');
  }
  return {
    connectors: (o.connectors as unknown[]).map(validateConnector),
    flows: (o.flows as unknown[]).map(validateFlow),
  };
}

function validateConnector(c: unknown): ApiConnectorConfig {
  if (!c || typeof c !== 'object') throw new Error('Connector must be an object');
  const x = c as Record<string, unknown>;
  if (typeof x.id !== 'string') throw new Error('Connector must have id');
  if (typeof x.name !== 'string') throw new Error('Connector must have name');
  if (typeof x.baseUrl !== 'string') throw new Error('Connector must have baseUrl');
  return {
    id: x.id,
    name: x.name,
    baseUrl: x.baseUrl,
    auth: x.auth as ApiConnectorConfig['auth'],
    headers: x.headers as Record<string, string> | undefined,
  };
}

function validateFlow(f: unknown): FlowConfig {
  if (!f || typeof f !== 'object') throw new Error('Flow must be an object');
  const x = f as Record<string, unknown>;
  if (typeof x.id !== 'string') throw new Error('Flow must have id');
  if (typeof x.name !== 'string') throw new Error('Flow must have name');
  if (!Array.isArray(x.steps)) throw new Error('Flow must have steps array');
  return {
    id: x.id,
    name: x.name,
    description: x.description as string | undefined,
    steps: x.steps as FlowConfig['steps'],
    webhookTrigger: x.webhookTrigger as boolean | undefined,
  };
}
