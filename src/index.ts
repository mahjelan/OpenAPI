/**
 * OpenAPI - Entry point
 * Connects and integrates APIs for easy data exchange between apps
 */

import 'dotenv/config';
import { createApp } from './api.js';
import { loadConfig } from './config.js';

const port = Number(process.env.OPENAPI_PORT) || 3000;
const configPath = process.env.INTEGRATIONS_CONFIG || 'integrations.json';

async function main() {
  const config = await loadConfig(configPath);
  const app = createApp(config);
  app.listen(port, () => {
    console.log(`OpenAPI running at http://localhost:${port}`);
    console.log(`  Connectors: ${config.connectors.length}`);
    console.log(`  Flows: ${config.flows.length}`);
    console.log(`  Health: GET /health`);
    console.log(`  Run flow: POST /flows/:flowId/run with JSON body`);
  });
}

main().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
