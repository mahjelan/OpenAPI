/**
 * Runs a flow: executes steps in order, passing data between them
 */

import { v4 as uuidv4 } from 'uuid';
import type { IntegrationConfig, FlowConfig, RunResult, ApiConnectorConfig } from './types.js';
import { apiRequest, ApiRequestError } from './connector.js';
import { buildStepInput } from './mapping.js';

export interface RunFlowInput {
  config: IntegrationConfig;
  flowId: string;
  input?: Record<string, unknown>;
}

export async function runFlow(input: RunFlowInput): Promise<RunResult> {
  const { config, flowId, input: flowInput = {} } = input;
  const flow = config.flows.find((f: FlowConfig) => f.id === flowId);
  const runId = uuidv4();

  if (!flow) {
    return {
      success: false,
      flowId,
      runId,
      steps: [],
      error: `Flow not found: ${flowId}`,
    };
  }

  const connectorsById = new Map(config.connectors.map((c: ApiConnectorConfig) => [c.id, c]));
  const stepOutputs: Record<string, unknown> = {};
  const stepsResult: RunResult['steps'] = [];
  let lastError: string | undefined;

  for (let i = 0; i < flow.steps.length; i++) {
    const step = flow.steps[i];
    const connector = connectorsById.get(step.connectorId);
    if (!connector) {
      stepsResult.push({
        stepIndex: i,
        connectorId: step.connectorId,
        status: 'error',
        durationMs: 0,
        error: `Connector not found: ${step.connectorId}`,
      });
      lastError = `Connector not found: ${step.connectorId}`;
      break;
    }

    const start = Date.now();
    try {
      const stepInput = buildStepInput(flowInput, stepOutputs, step.mapping);
      const body =
        step.endpoint.method !== 'GET' && step.endpoint.bodyKey
          ? (stepInput[step.endpoint.bodyKey] as Record<string, unknown>)
          : step.endpoint.method !== 'GET'
            ? stepInput
            : undefined;
      const query = step.endpoint.queryMap
        ? Object.fromEntries(
            Object.entries(step.endpoint.queryMap).map(([k, v]) => [
              k,
              String((stepInput as Record<string, unknown>)[v] ?? ''),
            ])
          )
        : undefined;

      const { data, status } = await apiRequest({
        connector,
        endpoint: step.endpoint,
        body,
        query,
      });

      const durationMs = Date.now() - start;
      stepsResult.push({
        stepIndex: i,
        connectorId: step.connectorId,
        status: 'ok',
        statusCode: status,
        durationMs,
        outputKey: step.outputKey,
      });

      if (step.outputKey) {
        stepOutputs[step.outputKey] = data;
      }
    } catch (err) {
      const durationMs = Date.now() - start;
      const message = err instanceof ApiRequestError
        ? `HTTP ${err.statusCode}: ${err.message}`
        : err instanceof Error
          ? err.message
          : String(err);
      stepsResult.push({
        stepIndex: i,
        connectorId: step.connectorId,
        status: 'error',
        durationMs,
        error: message,
      });
      lastError = message;
      break;
    }
  }

  return {
    success: !lastError,
    flowId,
    runId,
    steps: stepsResult,
    output: Object.keys(stepOutputs).length > 0 ? stepOutputs : undefined,
    error: lastError,
  };
}
