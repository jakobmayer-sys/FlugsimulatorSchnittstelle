const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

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

// Check that controls.js or hud.js defines expected button IDs
const controlsContent = fs.readFileSync(path.join(__dirname, 'controls.js'), 'utf8');
const requiredButtons = ['btn_gear', 'btn_flaps', 'btn_rev', 'btn_thr_up', 'btn_thr_down', 'btn_menu'];
for (const btnId of requiredButtons) {
    if (!controlsContent.includes(btnId)) {
        console.error(`ERROR: controls.js missing button ID: ${btnId}`);
        process.exit(1);
    }
}

console.log('ALL STUDIO TESTS PASSED');

