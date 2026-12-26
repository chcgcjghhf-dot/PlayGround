#!/usr/bin/env bash
set -euo pipefail

CAPTURE_URL="${CAPTURE_URL:-}"
CAPTURE_DIR="${CAPTURE_DIR:-}"
if [[ -z "$CAPTURE_URL" || -z "$CAPTURE_DIR" ]]; then
  echo 'Set CAPTURE_URL and CAPTURE_DIR.' >&2
  exit 1
fi
case "$CAPTURE_URL" in http://*|https://*) ;; *) echo 'CAPTURE_URL must be an absolute HTTP(S) URL.' >&2; exit 1 ;; esac

run() { /usr/bin/time -p "$@"; }
run mkdir -p "$CAPTURE_DIR"
run node --input-type=module - "$CAPTURE_URL" "$CAPTURE_DIR" <<'NODE'
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const url = process.argv[2];
const output = process.argv[3];
const profile = join(process.env.HOME, '.local/share/omgithub-playwright');
const configPath = join(profile, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
let browser;
let exitCode = 1;
const transient = error => Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75 });
try {
  let chromium, config;
  try {
    const require = createRequire(join(profile, 'package.json'));
    ({ chromium } = require('playwright'));
    config = JSON.parse(await readFile(configPath, 'utf8'));
  } catch (error) {
    throw transient(new Error(`Browser setup is unavailable: ${error.message}`));
  }
  if (process.platform === 'linux') {
    const display = (await readFile(join(profile, 'display'), 'utf8')).trim();
    if (display) process.env.DISPLAY ||= `:${display}`;
  }
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(transient);
  for (const [name, width, height] of [['desktop', 1280, 800], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: name === 'mobile', hasTouch: name === 'mobile' }).catch(transient);
    page.setDefaultTimeout(20000);
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    let response;
    try {
      response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    } catch (error) {
      throw transient(new Error(`Navigation infrastructure failure for ${url}: ${error.message}`));
    }
    if (!response) throw transient(new Error(`Navigation returned no response for ${url}`));
    if (response.status() >= 500 || [408, 429].includes(response.status())) {
      throw transient(new Error(`Preview temporarily returned HTTP ${response.status()}`));
    }
    if (!response.ok()) throw new Error(`Preview returned HTTP ${response.status()} for ${url}`);
    try {
      await page.locator('body').waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForFunction(() => {
        const body = document.body;
        if (!body || body.getBoundingClientRect().height < 20) return false;
        const text = (body.innerText || '').trim();
        const visual = [...document.querySelectorAll('canvas, img, svg, video')].some(el => {
          const r = el.getBoundingClientRect();
          return r.width > 20 && r.height > 20;
        });
        return text.length >= 5 || visual;
      }, { timeout: 15000 });
      await page.evaluate(() => document.fonts?.ready);
      await page.waitForTimeout(900);
    } catch (error) {
      throw new Error(`Rendered-content check failed at ${url}: ${error.message}`);
    }
    if (pageErrors.length) throw new Error(`Page script error at ${url}: ${pageErrors.join('; ')}`);
    await page.screenshot({ path: join(output, `final-${name}.png`), fullPage: false, timeout: 30000 }).catch(error => {
      throw transient(new Error(`Screenshot capture failed: ${error.message}`));
    });
    console.log(`Captured ${name} view (${width}x${height}) from ${url}`);
    await page.close();
  }
  exitCode = 0;
} catch (error) {
  console.error(error);
  exitCode = error.exitCode || (error.code === 'ENOENT' && String(error.message).includes('playwright') ? 75 : 1);
} finally {
  if (browser) {
    try { await browser.close(); }
    catch (error) { console.error(`Browser cleanup failed: ${error.message}`); if (exitCode === 0) exitCode = 75; }
  }
}
process.exitCode = exitCode;
NODE
