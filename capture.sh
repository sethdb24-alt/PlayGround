#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

: "${RUNTIME_DIR:?RUNTIME_DIR is required}"
: "${CAPTURE_URL:?CAPTURE_URL is required}"
: "${CAPTURE_DIR:?CAPTURE_DIR is required}"

run_timed() {
  printf '+ '
  printf '%q ' "$@"
  printf '\n'
  /usr/bin/time -p "$@"
}

run_timed mkdir -p "$CAPTURE_DIR"
run_timed node - <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

const runtime = path.join(process.env.HOME, '.local/share/omgithub-playwright');
const nodeRequire = createRequire(path.join(runtime, 'package.json'));
const { chromium } = nodeRequire('playwright');
const config = JSON.parse(fs.readFileSync(path.join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'));
const url = process.env.CAPTURE_URL;
const output = process.env.CAPTURE_DIR;
const timeoutMs = Number(process.env.CAPTURE_TIMEOUT_MS || 45000);
let browser;
let currentPhase = 'browser launch';
const phase = async (name, action) => {
  const start = process.hrtime.bigint();
  currentPhase = name;
  try {
    return await action();
  } finally {
    console.log(`Timing ${name}: ${((Number(process.hrtime.bigint() - start) / 1e9)).toFixed(3)}s`);
  }
};
const infrastructureError = (error, label) => Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75, message: `${label}: ${error?.message || error}` });
const defect = message => Object.assign(new Error(message), { exitCode: 1 });

(async () => {
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw defect(`Unsupported capture URL protocol: ${parsed.protocol}`);
    fs.mkdirSync(output, { recursive: true });
    if (process.platform === 'linux') {
      const displayFile = path.join(runtime, 'display');
      if (!process.env.DISPLAY && fs.existsSync(displayFile)) process.env.DISPLAY = ':' + fs.readFileSync(displayFile, 'utf8').trim();
    }

    browser = await phase('launch browser', () => chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(error => { throw infrastructureError(error, 'Browser launch failed'); }));
    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      const page = await phase(`${name} page creation`, () => browser.newPage({ viewport: { width, height } }).catch(error => { throw infrastructureError(error, 'Browser page creation failed'); }));
      page.setDefaultTimeout(timeoutMs);
      const defects = [];
      page.on('pageerror', error => defects.push(`JavaScript error: ${error.message}`));
      page.on('response', response => {
        if (response.status() >= 400 && new URL(response.url()).origin === parsed.origin) {
          defects.push(`HTTP ${response.status()} loading ${response.url()}`);
        }
      });
      page.on('requestfailed', request => {
        if (new URL(request.url()).origin === parsed.origin && request.failure()?.errorText !== 'net::ERR_ABORTED') {
          defects.push(`Request failed (${request.failure()?.errorText || 'unknown'}): ${request.url()}`);
        }
      });

      let response;
      try {
        response = await phase(`${name} navigation`, () => page.goto(url, { waitUntil: 'load', timeout: timeoutMs }));
      } catch (error) {
        throw infrastructureError(error, `${name} navigation failed`);
      }
      if (!response) throw infrastructureError(new Error('No HTTP response received'), `${name} navigation failed`);
      if (response.status() >= 500 || [408, 425, 429].includes(response.status())) {
        throw infrastructureError(new Error(`HTTP ${response.status()} from preview`), `${name} preview navigation failed`);
      }
      if (!response.ok()) throw defect(`${name} preview returned HTTP ${response.status()}`);

      await phase(`${name} render readiness`, async () => {
        try {
          await page.locator('body').waitFor({ state: 'visible', timeout: timeoutMs });
          await page.locator('#intro h1').waitFor({ state: 'visible', timeout: timeoutMs });
          await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: timeoutMs });
          await page.waitForFunction(() => {
            const canvas = document.querySelector('#world');
            return canvas && canvas.width > 0 && canvas.height > 0 && canvas.getBoundingClientRect().width > 0 && canvas.getBoundingClientRect().height > 0;
          }, null, { timeout: timeoutMs });
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        } catch (error) {
          throw defect(`Rendered app did not become ready on ${name}: ${error.message}`);
        }
      });

      if (name === 'desktop') {
        const startButton = page.locator('#start');
        if (await startButton.count()) {
          await phase('start playable match', async () => {
            try {
              await startButton.click({ timeout: timeoutMs });
              await page.locator('#hud:not(.hidden)').waitFor({ state: 'visible', timeout: timeoutMs });
              await page.waitForTimeout(1200);
            } catch (error) {
              throw defect(`App rendered but playable match did not start: ${error.message}`);
            }
          });
        }
      } else {
        await phase('mobile viewport render', async () => {
          await page.waitForFunction(() => {
            const canvas = document.querySelector('#world');
            return canvas && canvas.getBoundingClientRect().width > 0 && canvas.getBoundingClientRect().height > 0;
          }, null, { timeout: timeoutMs }).catch(error => { throw defect(`Mobile layout did not render: ${error.message}`); });
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          await page.waitForTimeout(300);
        });
      }

      if (defects.length) throw defect(`${name} render defects: ${defects.join('; ')}`);
      await phase(`${name} screenshot`, async () => {
        const filename = path.join(output, `final-${name}.png`);
        try {
          await page.screenshot({ path: filename, timeout: timeoutMs });
          if (!fs.statSync(filename).size) throw new Error('Screenshot file is empty');
        } catch (error) {
          throw browser.isConnected() ? defect(`Could not capture ${name} screenshot: ${error.message}`) : infrastructureError(error, `${name} screenshot failed`);
        }
        console.log(`Saved ${filename}`);
      });
      await phase(`${name} page close`, () => page.close());
    }
  } catch (error) {
    console.error(error);
    process.exitCode = error.exitCode || (currentPhase.includes('navigation') || currentPhase.includes('browser') ? 75 : 1);
  } finally {
    if (browser) {
      try {
        await phase('close browser', () => browser.close());
      } catch (error) {
        console.error(error);
        process.exitCode ||= 75;
      }
    }
  }
})();
NODE
