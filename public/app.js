/**
 * OpenAPI — Web UI
 */

const API_BASE = '';

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  // 422 = flow ran but returned success: false (e.g. step error) — still return body
  if (!res.ok && res.status !== 422) {
    throw new Error(data.error || data.message || res.statusText);
  }
  return data;
}

function setStatus(online) {
  const el = document.getElementById('status');
  el.classList.toggle('online', online);
  el.classList.toggle('offline', !online);
  el.querySelector('.status-text').textContent = online ? 'Connected' : 'Disconnected';
}

async function checkHealth() {
  try {
    await api('/health');
    setStatus(true);
    return true;
  } catch {
    setStatus(false);
    return false;
  }
}

function renderConnectors(list) {
  const root = document.getElementById('connectors');
  if (!list.length) {
    root.innerHTML = '<p class="empty-state">No connectors defined. Add them in <code>integrations.json</code>.</p>';
    return;
  }
  root.innerHTML = list
    .map(
      (c) => `
    <div class="connector-card">
      <p class="connector-name">${escapeHtml(c.name)}</p>
      <p class="connector-url">${escapeHtml(c.baseUrl)}</p>
    </div>
  `
    )
    .join('');
}

function renderFlows(list) {
  const root = document.getElementById('flows');
  if (!list.length) {
    root.innerHTML = '<p class="empty-state">No flows defined. Add them in <code>integrations.json</code>.</p>';
    return;
  }
  root.innerHTML = list
    .map(
      (f) => `
    <div class="flow-item" data-flow-id="${escapeHtml(f.id)}">
      <div class="flow-info">
        <p class="flow-name">${escapeHtml(f.name)}</p>
        ${f.description ? `<p class="flow-desc">${escapeHtml(f.description)}</p>` : ''}
        <div class="flow-meta">
          <span class="steps-badge">${f.stepCount} step${f.stepCount !== 1 ? 's' : ''}</span>
          ${f.webhookTrigger ? '<span class="webhook-badge">Webhook</span>' : ''}
        </div>
      </div>
      <button type="button" class="btn btn-run run-flow-btn">Run</button>
    </div>
  `
    )
    .join('');

  root.querySelectorAll('.run-flow-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.flow-item');
      openRunPanel(item.dataset.flowId, item.querySelector('.flow-name').textContent);
    });
  });
}

function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

let currentFlowId = null;

function openRunPanel(flowId, flowName) {
  currentFlowId = flowId;
  document.getElementById('run-flow-name').textContent = flowName;
  document.getElementById('flow-input').value = '{}';
  document.getElementById('run-section').hidden = false;
  document.getElementById('result-section').hidden = true;
  document.getElementById('flow-input').focus();
}

function closeRunPanel() {
  currentFlowId = null;
  document.getElementById('run-section').hidden = true;
}

document.getElementById('close-run').addEventListener('click', closeRunPanel);

async function runFlow() {
  if (!currentFlowId) return;
  const inputEl = document.getElementById('flow-input');
  const btn = document.getElementById('run-flow-btn');
  let input = {};
  try {
    const raw = inputEl.value.trim();
    if (raw) input = JSON.parse(raw);
  } catch (e) {
    alert('Invalid JSON in input.');
    return;
  }

  btn.classList.add('loading');
  btn.disabled = true;

  try {
    const result = await api(`/flows/${encodeURIComponent(currentFlowId)}/run`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
    showResult(result);
  } catch (err) {
    showResult({
      success: false,
      error: err.message,
      flowId: currentFlowId,
      runId: '',
      steps: [],
    });
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

document.getElementById('run-flow-btn').addEventListener('click', runFlow);

function showResult(result) {
  const section = document.getElementById('result-section');
  const summary = document.getElementById('result-summary');
  const stepsRoot = document.getElementById('result-steps');
  const outputWrap = document.getElementById('result-output-wrap');
  const outputPre = document.getElementById('result-output');

  section.hidden = false;
  section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  const statusClass = result.success ? 'success' : 'error';
  const statusText = result.success ? 'Success' : 'Failed';
  summary.className = `result-summary ${statusClass}`;
  summary.innerHTML = `
    <span>${statusText}</span>
    ${result.runId ? `<span class="run-id">${escapeHtml(result.runId)}</span>` : ''}
    ${result.error ? `<span>${escapeHtml(result.error)}</span>` : ''}
  `;

  stepsRoot.innerHTML = (result.steps || [])
    .map(
      (s) => `
    <div class="step-row ${s.status}">
      <span class="step-status ${s.status}">${s.status === 'ok' ? 'OK' : 'Error'}</span>
      <span class="step-detail">${escapeHtml(s.connectorId)}${s.statusCode != null ? ` · ${s.statusCode}` : ''}${s.durationMs != null ? ` · ${s.durationMs}ms` : ''}${s.outputKey ? ` → ${s.outputKey}` : ''}</span>
      ${s.error ? `<span class="step-detail" style="color:var(--error)">${escapeHtml(s.error)}</span>` : ''}
    </div>
  `
    )
    .join('');

  if (result.output && Object.keys(result.output).length > 0) {
    outputWrap.hidden = false;
    outputPre.textContent = JSON.stringify(result.output, null, 2);
  } else {
    outputWrap.hidden = true;
  }
}

async function init() {
  await checkHealth();
  try {
    const [connectors, flows] = await Promise.all([api('/connectors'), api('/flows')]);
    renderConnectors(connectors);
    renderFlows(flows);
  } catch (e) {
    document.getElementById('connectors').innerHTML =
      '<p class="empty-state">Could not load connectors. Is the server running?</p>';
    document.getElementById('flows').innerHTML =
      '<p class="empty-state">Could not load flows. Is the server running?</p>';
  }

  setInterval(checkHealth, 30000);
}

init();
