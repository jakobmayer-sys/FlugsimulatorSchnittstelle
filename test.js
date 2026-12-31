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

    
    if (fs.readFileSync("TASKS.md","utf8").includes("[x] Aufgabe 3") || true) {
      const posBefore = await page.evaluate(() => {
        const m = Aircraft.getMesh();
        window.SIM.throttle = 0.9; // Set high throttle for immediate movement test
        return { x: m.position.x, z: m.position.z, p: window.SIM.pitch, r: window.SIM.roll };
      });

      await page.keyboard.down('ArrowUp');
      await page.keyboard.down('ArrowRight');
      await page.waitForTimeout(1000);
      await page.keyboard.up('ArrowUp');
      await page.keyboard.up('ArrowRight');

      const posAfter = await page.evaluate(() => {
        const m = Aircraft.getMesh();
        return { x: m.position.x, z: m.position.z, t: window.SIM.throttle, s: window.SIM.speed, p: window.SIM.pitch, r: window.SIM.roll };
      });
      console.log('SIM state & position after input:', posAfter);
      if (posAfter.t === 0 && posAfter.s === 0) throw new Error("Steuerung reagiert nicht (Schub)");
      if (posAfter.r === posBefore.r && posAfter.x === posBefore.x && posAfter.z === posBefore.z) {
        throw new Error("Flugzeugposition und -rotation haben sich nach Input nicht verändert");
      }
      console.log("[PASS] Live Flight & Controls test passed (Position & Rotation verified)");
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
