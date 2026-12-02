// Takes screenshots of single Grafana panels of the SearchV2 dashboard, for the documentation and the deck.
//
//   export GRAFANA_PASSWORD=$(kubectl --context searchv2 -n devops get secret grafana-admin -o jsonpath='{.data.password}' | base64 --decode)
//   NODE_PATH=<folder with node_modules/playwright> node screenshot-dashboard.js [from] [to] [panel,names]
//
// Needs the Grafana port-forward from k8s/start.sh (localhost:3000) and a Chromium binary (CHROMIUM, default
// /usr/bin/chromium). `from` and `to` are Grafana times (default now-30m and now). Output goes to screenshots/.
const { chromium } = require('playwright');
const path = require('path');

const BASE = process.env.GRAFANA_URL || 'http://localhost:3000';
const PASSWORD = process.env.GRAFANA_PASSWORD;
const [from = 'now-30m', to = 'now', only = ''] = process.argv.slice(2); // only: comma-separated name parts, default all
if (!PASSWORD) { console.error('Set GRAFANA_PASSWORD (see the header of this file).'); process.exit(1); }

// [file name, dashboard panel id, width, height]
const PANELS = [
  ['grafana-shards-documents', 23, 1100, 420],
  ['grafana-shards-size', 24, 1100, 420],
  ['grafana-shards-transactions', 25, 1100, 480],
  ['grafana-shards-inserts', 26, 1100, 480],
  ['grafana-shards-write-time', 27, 1100, 480],
  ['grafana-shards-search-avg', 28, 1100, 480],
  ['grafana-shards-search-p95', 29, 1100, 480],
  ['grafana-shards-requests', 30, 1100, 480],
  ['grafana-perf-reindex-time', 18, 1100, 420],
  ['grafana-perf-reindex-throughput', 19, 1100, 420],
  ['grafana-perf-stage-throughput', 20, 1100, 480],
  ['grafana-perf-stage-time', 21, 1100, 480],
  ['grafana-perf-queues', 16, 1100, 480],
  ['grafana-perf-latency-p95', 2, 1100, 480],
  ['grafana-perf-requests', 1, 1100, 480],
];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 1200, height: 700 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.goto(BASE + '/login');
  await page.fill('input[name="user"]', 'admin');
  await page.fill('input[name="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(u => !u.pathname.startsWith('/login'), { timeout: 30000 });

  const wanted = only ? only.split(',') : null;
  for (const [name, id, w, h] of PANELS) {
    if (wanted && !wanted.some(part => name.includes(part))) continue;
    const url = `${BASE}/d-solo/searchv2/searchv2?orgId=1&panelId=${id}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&theme=light&width=${w}&height=${h}`;
    await page.setViewportSize({ width: w, height: h });
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2500); // let the queries and the drawing finish
    const file = path.join(__dirname, 'screenshots', name + '.png');
    await page.screenshot({ path: file });
    console.log('wrote', file);
  }
  await browser.close();
})();
