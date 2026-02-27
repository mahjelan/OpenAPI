/**
 * REST API for running flows and inspecting config
 */

import express, { type Request, type Response } from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { runFlow } from './engine.js';
import type { IntegrationConfig } from './types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export function createApp(config: IntegrationConfig) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'openapi' });
  });

  app.get('/connectors', (_req: Request, res: Response) => {
    res.json(
      config.connectors.map((c) => ({
        id: c.id,
        name: c.name,
        baseUrl: c.baseUrl,
      }))
    );
  });

  app.get('/flows', (_req: Request, res: Response) => {
    res.json(
      config.flows.map((f) => ({
        id: f.id,
        name: f.name,
        description: f.description,
        stepCount: f.steps.length,
        webhookTrigger: f.webhookTrigger,
      }))
    );
  });

  app.post('/flows/:flowId/run', async (req: Request, res: Response) => {
    const { flowId } = req.params;
    const input = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    try {
      const result = await runFlow({ config, flowId, input });
      res.status(result.success ? 200 : 422).json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ success: false, error: message });
    }
  });

  app.post('/webhooks/:flowId', async (req: Request, res: Response) => {
    const { flowId } = req.params;
    const flow = config.flows.find((f) => f.id === flowId && f.webhookTrigger);
    if (!flow) {
      return res.status(404).json({ error: 'Flow not found or webhook not enabled' });
    }
    const input = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    try {
      const result = await runFlow({ config, flowId, input });
      res.status(result.success ? 200 : 422).json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ success: false, error: message });
    }
  });

  app.use(express.static(join(__dirname, '..', 'public')));
  app.get('/', (_req: Request, res: Response) => {
    res.sendFile(join(__dirname, '..', 'public', 'index.html'));
  });

  return app;
}
