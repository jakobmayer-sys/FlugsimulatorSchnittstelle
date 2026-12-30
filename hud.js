
let speedEl, altEl, throttleEl, gearEl, flapsEl, rudderEl, revEl, horizonSvg;

function initHUD() {
    if (document.getElementById('glass-hud')) return;
    const c = document.createElement('div');
    c.id = 'glass-hud';
    c.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;font-family:monospace;color:#00ffcc;text-shadow:0 0 6px rgba(0,255,204,0.6);z-index:50;overflow:hidden;';

    c.innerHTML = `
        <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:260px;height:260px;display:flex;align-items:center;justify-content:center;">
            <svg viewBox="-100 -100 200 200" width="100%" height="100%">
                <circle cx="0" cy="0" r="80" fill="none" stroke="rgba(0,255,204,0.25)" stroke-width="1.5"/>
                <path d="M -25 0 L -8 0 L 0 -8 L 8 0 L 25 0" fill="none" stroke="#00ffcc" stroke-width="2"/>
                <circle cx="0" cy="0" r="2.5" fill="#00ffcc"/>
                <g id="hud-pitch-ladder">
                    <line x1="-15" y1="-25" x2="15" y2="-25" stroke="#00ffcc" stroke-width="1.5"/>
                    <text x="18" y="-22" fill="#00ffcc" font-size="9">+20</text>
                    <line x1="-30" y1="0" x2="-8" y2="0" stroke="#00ffcc" stroke-width="2"/>
                    <line x1="8" y1="0" x2="30" y2="0" stroke="#00ffcc" stroke-width="2"/>
                    <line x1="-15" y1="25" x2="15" y2="25" stroke="#00ffcc" stroke-width="1.5"/>
                    <text x="18" y="28" fill="#00ffcc" font-size="9">-20</text>
                </g>
            </svg>
        </div>
        <div style="position:absolute;left:35px;top:50%;transform:translateY(-50%);background:rgba(0,20,20,0.6);border:1px solid rgba(0,255,204,0.4);padding:10px 16px;border-radius:4px;text-align:center;">
            <div style="font-size:10px;opacity:0.8;">SPD</div>
            <div id="hud-speed" style="font-size:24px;font-weight:bold;">0</div>
            <div style="font-size:9px;opacity:0.6;">KM/H</div>
        </div>
        <div style="position:absolute;right:35px;top:50%;transform:translateY(-50%);background:rgba(0,20,20,0.6);border:1px solid rgba(0,255,204,0.4);padding:10px 16px;border-radius:4px;text-align:center;">
            <div style="font-size:10px;opacity:0.8;">ALT</div>
            <div id="hud-alt" style="font-size:24px;font-weight:bold;">50</div>
            <div style="font-size:9px;opacity:0.6;">M</div>
        </div>
        <div style="position:absolute;bottom:25px;left:50%;transform:translateX(-50%);background:rgba(0,20,20,0.6);border:1px solid rgba(0,255,204,0.4);padding:6px 14px;border-radius:4px;display:flex;gap:12px;align-items:center;font-size:12px;">
            <div>THR: <span id="hud-throttle" style="font-weight:bold;">0</span>%</div>
            <div style="width:90px;height:7px;background:rgba(255,255,255,0.1);border:1px solid rgba(0,255,204,0.4);border-radius:2px;overflow:hidden;">
                <div id="hud-throttle-bar" style="width:0%;height:100%;background:#00ffcc;"></div>
            </div>
        </div>
        <div style="position:absolute;top:25px;left:35px;display:flex;gap:10px;font-size:11px;font-weight:bold;">
            <div id="hud-gear" style="padding:4px 8px;border:1px solid rgba(0,255,204,0.4);border-radius:3px;background:rgba(0,20,20,0.6);">GEAR: DOWN</div>
            <div id="hud-flaps" style="padding:4px 8px;border:1px solid rgba(0,255,204,0.4);border-radius:3px;background:rgba(0,20,20,0.6);">FLAPS: 0%</div>
            <div id="hud-rudder" style="padding:4px 8px;border:1px solid rgba(0,255,204,0.4);border-radius:3px;background:rgba(0,20,20,0.6);">RUD: 0.0</div>
            <div id="hud-rev" style="padding:4px 8px;border:1px solid rgba(255,100,100,0.6);border-radius:3px;background:rgba(40,0,0,0.6);display:none;color:#ff6666;">REV</div>
            <div id="hud-rings-container" style="padding:4px 8px;border:1px solid rgba(0,255,204,0.6);border-radius:3px;background:rgba(0,20,20,0.7);color:#00ffcc;">RINGS: <span id="hud-rings">0 / 10</span></div>
        </div>
    `;
    document.body.appendChild(c);

    speedEl = document.getElementById('hud-speed');
    altEl = document.getElementById('hud-alt');
    throttleEl = document.getElementById('hud-throttle');
    gearEl = document.getElementById('hud-gear');
    flapsEl = document.getElementById('hud-flaps');
    rudderEl = document.getElementById('hud-rudder');
    revEl = document.getElementById('hud-rev');
    horizonSvg = document.getElementById('hud-pitch-ladder');
}

function updateHUD(state) {
    if (!speedEl) return;
    const ac = window.getAircraft ? window.getAircraft() : null;
    let speed = state.speed || 0, alt = 50, throttle = 0, gearVal = 1.0, flapsVal = 0, rudderVal = 0.0, isRev = false, pitch = 0, roll = 0;

    if (ac) {
        speed = ac.getSpeedKMH ? ac.getSpeedKMH() : (ac.speed || 0);
        alt = ac.position ? Math.round(ac.position.y) : 50;
        throttle = Math.round((ac.throttle || 0) * 100);
        gearVal = ac.gear !== undefined ? ac.gear : 1.0;
        flapsVal = Math.round((ac.flaps || 0) * 100);
        rudderVal = (ac.rudder || 0).toFixed(1);
        isRev = !!ac.reverse;
        if (ac.mesh) {
            pitch = ac.mesh.rotation.x * (180 / Math.PI);
            roll = ac.mesh.rotation.z * (180 / Math.PI);
        }
    }

    speedEl.textContent = Math.round(speed);
    altEl.textContent = alt;
    throttleEl.textContent = throttle;
    const bar = document.getElementById('hud-throttle-bar');
    if (bar) bar.style.width = throttle + '%';
    if (gearEl) {
        gearEl.textContent = `GEAR: ${gearVal > 0.5 ? 'DOWN' : 'UP'}`;
        gearEl.style.borderColor = gearVal > 0.5 ? '#00ffcc' : 'rgba(255,255,255,0.3)';
    }
    if (flapsEl) flapsEl.textContent = `FLAPS: ${flapsVal}%`;
    if (rudderEl) rudderEl.textContent = `RUD: ${rudderVal}`;
    if (revEl) revEl.style.display = isRev ? 'block' : 'none';
    if (horizonSvg) {
        horizonSvg.setAttribute('transform', `rotate(${-roll} 0 0) translate(0 ${pitch * 2.5})`);
    }
    const ringsEl = document.getElementById('hud-rings');
    if (ringsEl && window.getRingScore && window.getTotalRings) {
        ringsEl.textContent = `${window.getRingScore()} / ${window.getTotalRings()}`;
    }
}
