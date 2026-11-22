// Cloud Resource Scheduling Simulator Frontend Application
let simulationData = null;
let currentTimelineAlgo = 'FCFS';
let charts = {};

// Cloudlet color palette for Gantt chart
const CLOUDLET_COLORS = [
  '#38bdf8', '#818cf8', '#34d399', '#fbbf24', '#f87171',
  '#c084fc', '#2dd4bf', '#fb923c', '#a3e635', '#e879f9',
  '#60a5fa', '#4ade80', '#f472b6', '#facc15', '#a78bfa',
  '#22d3ee', '#f87171', '#4ade80', '#fb923c', '#818cf8'
];

document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  loadSimulationResults();
  loadConfig();
});

function initEventListeners() {
  // Run simulation button
  document.getElementById('btn-run').addEventListener('click', runSimulation);

  // Export JSON button
  document.getElementById('btn-export-json').addEventListener('click', exportJson);

  // Topology Modal toggles
  const modal = document.getElementById('config-modal');
  document.getElementById('btn-config').addEventListener('click', () => {
    modal.classList.add('open');
  });
  document.getElementById('modal-close').addEventListener('click', () => {
    modal.classList.remove('open');
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('open');
  });

  // Gantt Timeline tabs
  document.querySelectorAll('#timeline-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('#timeline-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      currentTimelineAlgo = e.target.dataset.algo;
      renderGanttChart();
    });
  });

  // Table filters
  document.getElementById('filter-algo').addEventListener('change', renderCloudletTable);
  document.getElementById('filter-vm').addEventListener('change', renderCloudletTable);
}

// ==========================================
// API CALLS
// ==========================================

async function loadSimulationResults() {
  try {
    const res = await fetch('/api/results');
    const data = await res.json();
    if (data.success && data.results) {
      simulationData = data.results;
      updateTimestamp(data.timestamp);
      renderAll();
    }
  } catch (err) {
    console.error('Failed to load simulation results:', err);
    document.getElementById('comparison-tbody').innerHTML = `
      <tr><td colspan="8" class="text-center py-4" style="color: var(--accent-rose);">
        Failed to connect to simulation backend. Make sure the Java server is running.
      </td></tr>`;
  }
}

async function runSimulation() {
  const btn = document.getElementById('btn-run');
  const btnText = document.getElementById('run-text');
  btn.disabled = true;
  btnText.textContent = 'Simulating...';

  try {
    const res = await fetch('/api/simulate', { method: 'POST' });
    const data = await res.json();
    if (data.success && data.results) {
      simulationData = data.results;
      updateTimestamp(data.timestamp);
      renderAll();
    }
  } catch (err) {
    console.error('Simulation error:', err);
    alert('Failed to execute simulation: ' + err.message);
  } finally {
    btn.disabled = false;
    btnText.textContent = 'Run Simulation';
  }
}

async function loadConfig() {
  try {
    const res = await fetch('/api/config');
    const data = await res.json();
    if (data.success && data.config) {
      renderConfigModal(data.config);
    }
  } catch (err) {
    console.warn('Could not load config:', err);
  }
}

// ==========================================
// RENDERING LOGIC
// ==========================================

function renderAll() {
  if (!simulationData || simulationData.length === 0) return;
  renderKpis();
  renderComparisonTable();
  renderCharts();
  renderGanttChart();
  renderCloudletTable();
}

function updateTimestamp(ts) {
  const el = document.getElementById('last-updated');
  if (!ts) {
    el.textContent = 'Live';
    return;
  }
  const date = new Date(ts);
  el.textContent = 'Updated ' + date.toLocaleTimeString();
}

function renderKpis() {
  const summaries = simulationData.map(d => d.summary);

  // Find optimal values
  const minMakespan = summaries.reduce((min, cur) => cur.makespan < min.makespan ? cur : min, summaries[0]);
  const minWait = summaries.reduce((min, cur) => cur.averageWaitingTime < min.averageWaitingTime ? cur : min, summaries[0]);
  const minTurnaround = summaries.reduce((min, cur) => cur.averageTurnaroundTime < min.averageTurnaroundTime ? cur : min, summaries[0]);
  const maxUtil = summaries.reduce((max, cur) => cur.vmUtilization > max.vmUtilization ? cur : max, summaries[0]);

  // Makespan
  document.getElementById('val-makespan').innerHTML = `${minMakespan.makespan.toFixed(2)} <span class="unit">s</span>`;
  document.getElementById('badge-makespan').textContent = minMakespan.algorithm;

  // Wait
  document.getElementById('val-wait').innerHTML = `${minWait.averageWaitingTime.toFixed(2)} <span class="unit">s</span>`;
  document.getElementById('badge-wait').textContent = minWait.algorithm;

  // Turnaround
  document.getElementById('val-turnaround').innerHTML = `${minTurnaround.averageTurnaroundTime.toFixed(2)} <span class="unit">s</span>`;
  document.getElementById('badge-turnaround').textContent = minTurnaround.algorithm;

  // Utilization
  document.getElementById('val-util').innerHTML = `${maxUtil.vmUtilization.toFixed(2)} <span class="unit">%</span>`;
  document.getElementById('badge-util').textContent = maxUtil.algorithm;
}

function renderComparisonTable() {
  const tbody = document.getElementById('comparison-tbody');
  const summaries = simulationData.map(d => d.summary);

  // Determine winners
  const bestMakespanVal = Math.min(...summaries.map(s => s.makespan));
  const bestWaitVal = Math.min(...summaries.map(s => s.averageWaitingTime));
  const bestTurnVal = Math.min(...summaries.map(s => s.averageTurnaroundTime));
  const bestUtilVal = Math.max(...summaries.map(s => s.vmUtilization));
  const bestThroughputVal = Math.max(...summaries.map(s => s.throughput));

  tbody.innerHTML = summaries.map(s => {
    const isBestMakespan = Math.abs(s.makespan - bestMakespanVal) < 0.01;
    const isBestWait = Math.abs(s.averageWaitingTime - bestWaitVal) < 0.01;
    const isBestTurn = Math.abs(s.averageTurnaroundTime - bestTurnVal) < 0.01;
    const isBestUtil = Math.abs(s.vmUtilization - bestUtilVal) < 0.01;
    const isBestThroughput = Math.abs(s.throughput - bestThroughputVal) < 0.0001;

    return `
      <tr>
        <td>
          <span class="algo-badge font-mono font-bold" style="color: ${getAlgoColor(s.algorithm)};">
            ${s.algorithm}
          </span>
        </td>
        <td class="font-mono">${s.cloudlets}</td>
        <td class="font-mono">
          ${s.makespan.toFixed(2)}
          ${isBestMakespan ? '<span class="best-badge">BEST</span>' : ''}
        </td>
        <td class="font-mono">
          ${s.averageWaitingTime.toFixed(2)}
          ${isBestWait ? '<span class="best-badge">BEST</span>' : ''}
        </td>
        <td class="font-mono">
          ${s.averageTurnaroundTime.toFixed(2)}
          ${isBestTurn ? '<span class="best-badge">BEST</span>' : ''}
        </td>
        <td class="font-mono">${s.averageExecutionTime.toFixed(2)}</td>
        <td class="font-mono">
          ${s.throughput.toFixed(4)}
          ${isBestThroughput ? '<span class="best-badge">BEST</span>' : ''}
        </td>
        <td class="font-mono">
          ${s.vmUtilization.toFixed(2)}%
          ${isBestUtil ? '<span class="best-badge">BEST</span>' : ''}
        </td>
      </tr>
    `;
  }).join('');
}

function getAlgoColor(algo) {
  switch (algo) {
    case 'FCFS': return '#38bdf8';
    case 'Round Robin': return '#818cf8';
    case 'SJF': return '#34d399';
    case 'LJF': return '#f59e0b';
    default: return '#cbd5e1';
  }
}

// ==========================================
// CHART.JS CHARTS
// ==========================================

function renderCharts() {
  const summaries = simulationData.map(d => d.summary);
  const labels = summaries.map(s => s.algorithm);

  // Common dark theme options
  const commonScales = {
    x: {
      grid: { color: 'rgba(255, 255, 255, 0.05)' },
      ticks: { color: '#94a3b8', font: { family: 'Inter', size: 12 } }
    },
    y: {
      grid: { color: 'rgba(255, 255, 255, 0.05)' },
      ticks: { color: '#94a3b8', font: { family: 'JetBrains Mono', size: 11 } }
    }
  };

  // 1. Makespan vs Wait Time
  createOrUpdateChart('chart-makespan-wait', {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Makespan (s)',
          data: summaries.map(s => s.makespan),
          backgroundColor: 'rgba(56, 189, 248, 0.8)',
          borderColor: '#38bdf8',
          borderWidth: 1,
          borderRadius: 4
        },
        {
          label: 'Avg Waiting Time (s)',
          data: summaries.map(s => s.averageWaitingTime),
          backgroundColor: 'rgba(99, 102, 241, 0.8)',
          borderColor: '#6366f1',
          borderWidth: 1,
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#e2e8f0', font: { family: 'Inter', size: 12 } } }
      },
      scales: commonScales
    }
  });

  // 2. Turnaround vs Execution Time
  createOrUpdateChart('chart-turnaround-exec', {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Avg Turnaround Time (s)',
          data: summaries.map(s => s.averageTurnaroundTime),
          backgroundColor: 'rgba(244, 63, 94, 0.8)',
          borderColor: '#f43f5e',
          borderWidth: 1,
          borderRadius: 4
        },
        {
          label: 'Avg Execution Time (s)',
          data: summaries.map(s => s.averageExecutionTime),
          backgroundColor: 'rgba(16, 185, 129, 0.8)',
          borderColor: '#10b981',
          borderWidth: 1,
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#e2e8f0', font: { family: 'Inter', size: 12 } } }
      },
      scales: commonScales
    }
  });

  // 3. VM Utilization (%)
  createOrUpdateChart('chart-utilization', {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'VM Utilization %',
          data: summaries.map(s => s.vmUtilization),
          backgroundColor: [
            'rgba(56, 189, 248, 0.85)',
            'rgba(129, 140, 248, 0.85)',
            'rgba(52, 211, 153, 0.85)',
            'rgba(245, 158, 11, 0.85)'
          ],
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        ...commonScales,
        y: {
          ...commonScales.y,
          min: 0,
          max: 100,
          ticks: {
            ...commonScales.y.ticks,
            callback: value => value + '%'
          }
        }
      }
    }
  });

  // 4. Throughput (Cloudlets / sec)
  createOrUpdateChart('chart-throughput', {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Throughput (tasks/s)',
          data: summaries.map(s => s.throughput),
          borderColor: '#38bdf8',
          backgroundColor: 'rgba(56, 189, 248, 0.2)',
          fill: true,
          tension: 0.35,
          pointRadius: 6,
          pointBackgroundColor: '#fff',
          pointBorderColor: '#38bdf8',
          pointBorderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#e2e8f0' } }
      },
      scales: commonScales
    }
  });
}

function createOrUpdateChart(id, config) {
  if (charts[id]) {
    charts[id].destroy();
  }
  const ctx = document.getElementById(id);
  if (ctx) {
    charts[id] = new Chart(ctx, config);
  }
}

// ==========================================
// GANTT SCHEDULE TIMELINE
// ==========================================

function renderGanttChart() {
  const container = document.getElementById('gantt-container');
  const legend = document.getElementById('gantt-legend');
  if (!simulationData) return;

  const algoData = simulationData.find(d => d.summary.algorithm === currentTimelineAlgo);
  if (!algoData) return;

  const cloudlets = algoData.cloudletDetails;
  const maxMakespan = algoData.summary.makespan || 300;

  // Distinct VMs
  const vmIds = [0, 1, 2, 3];

  // Render Gantt rows
  let rowsHtml = '';
  vmIds.forEach(vmId => {
    const vmCloudlets = cloudlets.filter(c => c.vmId === vmId);

    const blocksHtml = vmCloudlets.map(c => {
      const leftPercent = (c.startTime / maxMakespan) * 100;
      const widthPercent = Math.max(1.5, ((c.finishTime - c.startTime) / maxMakespan) * 100);
      const color = CLOUDLET_COLORS[c.id % CLOUDLET_COLORS.length];

      const tooltip = `Cloudlet #${c.id} | Length: ${c.length.toLocaleString()} MI&#10;Start: ${c.startTime.toFixed(2)}s | Finish: ${c.finishTime.toFixed(2)}s&#10;Exec: ${c.executionTime.toFixed(2)}s | Wait: ${c.waitingTime.toFixed(2)}s`;

      return `
        <div class="gantt-block"
             style="left: ${leftPercent.toFixed(2)}%; width: ${widthPercent.toFixed(2)}%; background-color: ${color};"
             title="${tooltip}">
          C${c.id}
        </div>
      `;
    }).join('');

    rowsHtml += `
      <div class="gantt-row">
        <div class="gantt-label">VM ${vmId}</div>
        <div class="gantt-track">${blocksHtml}</div>
      </div>
    `;
  });

  // Time axis markers
  const step = Math.ceil(maxMakespan / 5);
  let axisMarkers = '';
  for (let t = 0; t <= maxMakespan; t += step) {
    axisMarkers += `<span>${t}s</span>`;
  }
  if (!axisMarkers.includes(`${maxMakespan.toFixed(0)}s`)) {
    axisMarkers += `<span>${maxMakespan.toFixed(0)}s</span>`;
  }

  container.innerHTML = `
    ${rowsHtml}
    <div class="gantt-axis">${axisMarkers}</div>
  `;

  // Render legend
  legend.innerHTML = cloudlets.map(c => `
    <div class="legend-item" title="Length: ${c.length.toLocaleString()} MI">
      <div class="legend-color" style="background-color: ${CLOUDLET_COLORS[c.id % CLOUDLET_COLORS.length]};"></div>
      <span>C${c.id} (${(c.length / 1000).toFixed(0)}k)</span>
    </div>
  `).join('');
}

// ==========================================
// CLOUDLET TABLE
// ==========================================

function renderCloudletTable() {
  const tbody = document.getElementById('cloudlets-tbody');
  if (!simulationData) return;

  const algo = document.getElementById('filter-algo').value;
  const vmFilter = document.getElementById('filter-vm').value;

  const algoData = simulationData.find(d => d.summary.algorithm === algo);
  if (!algoData) return;

  let cloudlets = algoData.cloudletDetails;
  if (vmFilter !== 'ALL') {
    const targetVm = parseInt(vmFilter, 10);
    cloudlets = cloudlets.filter(c => c.vmId === targetVm);
  }

  tbody.innerHTML = cloudlets.map(c => `
    <tr>
      <td class="font-mono font-bold">
        <span style="color: ${CLOUDLET_COLORS[c.id % CLOUDLET_COLORS.length]};">●</span> Cloudlet ${c.id}
      </td>
      <td class="font-mono">
        <span class="algo-badge" style="background: rgba(56, 189, 248, 0.1); color: #38bdf8; padding: 0.15rem 0.5rem; border-radius: 4px;">
          VM ${c.vmId}
        </span>
      </td>
      <td class="font-mono">${c.length.toLocaleString()}</td>
      <td class="font-mono">${c.startTime.toFixed(2)}</td>
      <td class="font-mono">${c.finishTime.toFixed(2)}</td>
      <td class="font-mono">${c.executionTime.toFixed(2)}</td>
      <td class="font-mono">${c.waitingTime.toFixed(2)}</td>
      <td class="font-mono font-bold">${c.turnaroundTime.toFixed(2)}</td>
    </tr>
  `).join('');
}

function renderConfigModal(cfg) {
  const pillsContainer = document.getElementById('cloudlet-pills');
  if (cfg.cloudletLengths && pillsContainer) {
    pillsContainer.innerHTML = cfg.cloudletLengths.map((len, idx) => `
      <span class="cloudlet-pill" title="Cloudlet ${idx}: ${len.toLocaleString()} MI">
        #${idx}: ${(len / 1000).toFixed(0)}k MI
      </span>
    `).join('');
  }
}

function exportJson() {
  if (!simulationData) return;
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(simulationData, null, 2));
  const dlAnchor = document.createElement('a');
  dlAnchor.setAttribute('href', dataStr);
  dlAnchor.setAttribute('download', `cloudsim-simulation-${Date.now()}.json`);
  dlAnchor.click();
}
