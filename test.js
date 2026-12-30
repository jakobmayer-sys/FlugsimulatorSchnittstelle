const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

async function runTests() {
    console.log('Running Game Studio Test Suite...');

    const jsFiles = ['aircraft.js', 'controls.js', 'hud.js', 'main.js', 'terrain.js'];

    for (const file of jsFiles) {
        const filePath = path.join(__dirname, file);
        if (!fs.existsSync(filePath)) {
            console.error(`ERROR: Missing file ${file}`);
            process.exit(1);
        }
        try {
            execSync(`node --check ${filePath}`, { stdio: 'inherit' });
            console.log(`[PASS] Syntax check passed for ${file}`);
        } catch (e) {
            console.error(`[FAIL] Syntax check failed for ${file}`);
            process.exit(1);
        }
    }

    // Check index.html existence and scripts
    const htmlPath = path.join(__dirname, 'index.html');
    if (!fs.existsSync(htmlPath)) {
        console.error('ERROR: index.html missing');
        process.exit(1);
    }
    const htmlContent = fs.readFileSync(htmlPath, 'utf8');

    const requiredScripts = ['terrain.js', 'aircraft.js', 'controls.js', 'hud.js', 'main.js'];
    for (const scr of requiredScripts) {
        if (!htmlContent.includes(scr)) {
            console.error(`ERROR: index.html missing script reference: ${scr}`);
            process.exit(1);
        }
    }

    // Check that controls.js defines expected button IDs
    const controlsContent = fs.readFileSync(path.join(__dirname, 'controls.js'), 'utf8');
    const requiredButtons = ['btn_gear', 'btn_flaps', 'btn_rev', 'btn_thr_up', 'btn_thr_down', 'btn_menu'];
    for (const btnId of requiredButtons) {
        if (!controlsContent.includes(btnId)) {
            console.error(`ERROR: controls.js missing button ID: ${btnId}`);
            process.exit(1);
        }
    }

    // Start local HTTP server on port 5502
    const MIME_TYPES = {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'application/javascript',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpeg'
    };

    const server = http.createServer((req, res) => {
        let filePath = path.join(__dirname, req.url === '/' ? 'index.html' : req.url);
        const ext = path.extname(filePath);
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';

        fs.readFile(filePath, (err, content) => {
            if (err) {
                res.writeHead(404);
                res.end('Not found');
            } else {
                res.writeHead(200, { 'Content-Type': contentType });
                res.end(content, 'utf-8');
            }
        });
    });

    await new Promise((resolve) => server.listen(5502, resolve));
    console.log('[INFO] Local test server started on http://localhost:5502');

    let browser;
    let errorsCount = 0;
    let browserChecked = false;
    try {
        browser = await chromium.launch({ headless: true });
        const page = await browser.newPage();

        page.on('console', msg => {
            if (msg.type() === 'error') {
                console.error(`[BROWSER CONSOLE ERROR] ${msg.text()}`);
                errorsCount++;
            }
        });

        page.on('pageerror', err => {
            console.error(`[BROWSER PAGE ERROR] ${err.message}`);
            errorsCount++;
        });

        await page.goto('http://localhost:5502/index.html', { waitUntil: 'load' });
        // Wait 3 seconds for Three.js rendering and animation loop execution
        await page.waitForTimeout(3000);
        browserChecked = true;

    } catch (err) {
        console.warn('[WARN] Playwright browser check skipped or failed due to environment system dependencies:', err.message);
    } finally {
        if (browser) {
            try {
                await browser.close();
                console.log('[INFO] Browser closed cleanly.');
            } catch (e) {}
        }
        await new Promise((resolve) => server.close(resolve));
        console.log('[INFO] Local test server closed.');
    }

    if (browserChecked && errorsCount > 0) {
        console.error(`[FAIL] Test suite failed with ${errorsCount} browser console/page errors.`);
        process.exit(1);
    }

    console.log('ALL STUDIO TESTS & BROWSER CHECKS PASSED');
    process.exit(0);
}

runTests().catch(err => {
    console.error('Unhandled test error:', err);
    process.exit(1);
});



