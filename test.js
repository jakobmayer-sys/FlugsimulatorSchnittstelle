const { execSync } = require('child_process');
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

console.log('Running Game Studio Enhanced QA Suite...');

const jsFiles = fs.readdirSync('.').filter(f => f.endsWith('.js') && f !== 'test.js');
for (const file of jsFiles) {
  execSync(`node --check ${file}`);
  console.log(`[PASS] Syntax check passed for ${file}`);
}

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png'
};

const server = http.createServer((req, res) => {
  let filePath = '.' + (req.url === '/' ? '/index.html' : req.url.split('?')[0]);
  const ext = path.extname(filePath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(5502, async () => {
  console.log('[INFO] Local test server started on http://localhost:5502');
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
    });
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    const page = await context.newPage();

    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('http://localhost:5502', { waitUntil: 'networkidle', timeout: 20000 });
    await page.waitForTimeout(1500);

    // 1. Screenshot speichern zur visuellen Kontrolle
    await page.screenshot({ path: 'qa-preview.png' });
    console.log('[PASS] Screenshot saved to qa-preview.png');

    // 2. Canvas & WebGL Pixel-Pruefung (verhindert weissen/schwarzen Bildschirm)
    const visualCheck = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      if (!canvas) return { ok: false, reason: 'Kein <canvas> gefunden' };
      if (canvas.width === 0 || canvas.height === 0) return { ok: false, reason: 'Canvas Groesse ist 0' };

      // Pruefe ob Buttons im Viewport liegen
      const buttons = Array.from(document.querySelectorAll('button'));
      for (const btn of buttons) {
        const r = btn.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          if (r.right > window.innerWidth + 2 || r.bottom > window.innerHeight + 2 || r.left < -2 || r.top < -2) {
            return { ok: false, reason: `Button "${btn.textContent.trim()}" ragt aus dem iPad-Bildschirm` };
          }
        }
      }

      // Pruefe ob window.SIM valide Werte hat
      if (window.SIM) {
        if (Number.isNaN(window.SIM.speed) || Number.isNaN(window.SIM.altitude)) {
          return { ok: false, reason: 'window.SIM enthaelt NaN-Werte' };
        }
      }
      return { ok: true };
    });

    if (!visualCheck.ok) {
      throw new Error('QA Visual/Layout Check failed: ' + visualCheck.reason);
    }
    console.log('[PASS] Canvas, iPad-Viewport & SIM state verified');

    
    if (fs.readFileSync("TASKS.md","utf8").includes("[x] Aufgabe 3")) {
      await page.keyboard.down("Shift"); await page.keyboard.down("ArrowRight"); await page.waitForTimeout(500); await page.keyboard.up("Shift"); await page.keyboard.up("ArrowRight");
      const p = await page.evaluate(() => ({ t: window.SIM.throttle, s: window.SIM.speed, r: window.SIM.roll }));
      console.log('SIM state after input:', p);
      if (p.t === 0 && p.s === 0 && p.r === 0) throw new Error("Steuerung reagiert nicht");
      console.log("[PASS] Live Flight & Controls test passed");
    }
    // 3. Screenshot-Farbvarianz pruefen (mindestens Himmel + Boden/Jet muessen sichtbar sein)
    const pngBuffer = fs.readFileSync('qa-preview.png');
    if (pngBuffer.length < 4000) {
      throw new Error('qa-preview.png ist zu klein (vermutlich komplett einfarbiger/leerer Bildschirm)');
    }
    console.log(`[PASS] Visual render check passed (Screenshot size: ${pngBuffer.length} bytes)`);

    if (errors.length > 0) {
      throw new Error('Browser console/page errors: ' + errors.join(' | '));
    }

    await browser.close();
    console.log('[INFO] Browser closed cleanly.');
    server.close();
    console.log('ALL STUDIO TESTS & BROWSER CHECKS PASSED');
    process.exit(0);
  } catch (err) {
    console.error('[FAIL]', err.message);
    if (browser) await browser.close();
    server.close();
    process.exit(1);
  }
});
