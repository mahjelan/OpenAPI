# OpenAPI

API integration platform that connects and integrates APIs so data can be easily exchanged between apps.

## Features

- **Connectors** – Define external APIs once (base URL, auth, headers); reuse across flows.
- **Flows** – Multi-step pipelines: call API A, then pass data to API B, with mapping.
- **Data mapping** – Map flow input and previous step outputs to request bodies/query params.
- **Webhooks** – Trigger flows via `POST /webhooks/:flowId` for inbound integrations.
- **REST API** – Run flows on demand with `POST /flows/:flowId/run` and a JSON body.

## Quick start

```bash
npm install
cp .env.example .env
npm run dev
```

Server runs at `http://localhost:3000` (or `OPENAPI_PORT` from `.env`).

**Web UI:** Open `http://localhost:3000` in a browser to use the dashboard: view connectors and flows, run flows with optional JSON input, and see step-by-step results.

## Configuration

Edit `integrations.json` (or set `INTEGRATIONS_CONFIG` to another path).

### Connectors

Each connector has:

- `id` – Unique id used in flows
- `name` – Display name
- `baseUrl` – Base URL for the API
- `auth` – Optional auth:
  - `none`
  - `bearer` – `credentialsEnv`: env var for token
  - `api_key_header` – `headerName`, `credentialsEnv`
  - `api_key_query` – `queryParam`, `credentialsEnv`
  - `basic` – `usernameEnv`, `passwordEnv`
- `headers` – Optional default headers

### Flows

- `id` – Unique id (used in `/flows/:flowId/run` and `/webhooks/:flowId`)
- `name`, `description` – Metadata
- `steps` – Array of steps; each step:
  - `connectorId` – Which connector to use
  - `endpoint` – `method`, `path`, optional `bodyKey`, optional `queryMap`
  - `mapping` – Optional array of `{ sourcePath, targetKey, transform? }` to build request from flow input + previous outputs
  - `outputKey` – Optional key to store response for next steps
- `webhookTrigger` – If `true`, flow can be triggered by `POST /webhooks/:flowId`

### Mapping

- `sourcePath` – Dot path into flow input or previous step outputs (e.g. `created.id`, `userId`)
- `targetKey` – Dot path in the built payload (e.g. `body.title`)
- `transform` – Optional: `passthrough` | `string` | `number` | `json`

If no `mapping` is set, the full flow input + step outputs are sent (as body or query as per endpoint).

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/connectors` | List connectors |
| GET | `/flows` | List flows |
| POST | `/flows/:flowId/run` | Run flow with JSON body as input |
| POST | `/webhooks/:flowId` | Trigger flow (if `webhookTrigger: true`) with JSON body |

### Web UI

Open **http://localhost:3000** in a browser for a dashboard that lets you:

- See **Connectors** (name and base URL)
- See **Flows** (name, description, step count, webhook badge)
- **Run** any flow with optional JSON input
- View **Result**: success/failure, per-step status (connector, status code, duration), and output JSON

### Example: run a flow

```bash
curl -X POST http://localhost:3000/flows/demo-fetch-posts/run \
  -H "Content-Type: application/json" \
  -d '{}'
```

Response includes `success`, `runId`, `steps` (per-step status), and `output` (keys from `outputKey`).

### Example: run flow with input

```bash
curl -X POST http://localhost:3000/flows/demo-create-then-notify/run \
  -H "Content-Type: application/json" \
  -d '{"title":"Hello","body":"World","userId":1,"channel":"#alerts"}'
```

## Environment

- `OPENAPI_PORT` – Server port (default `3000`)
- `INTEGRATIONS_CONFIG` – Path to JSON config (default `integrations.json`)
- Per-connector: set env vars referenced in `auth` (e.g. `MY_BACKEND_API_KEY`, `SLACK_BOT_TOKEN`)

## License

MIT
