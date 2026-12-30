
/* ------------------------------------------------------------------ */
/*  Controls – Keyboard & Touch / Pointer Events                      */
/* ------------------------------------------------------------------ */

function initControls(scene, camera, keys, pointerState) {
    // Keyboard listeners (keys object is passed from main.js)
    window.addEventListener('keydown', e => {
        keys[e.code] = true;
        
        // Direct handling for flight controls / systems
        const aircraft = window.getAircraft ? window.getAircraft() : (window.APP && window.APP.aircraft);
        if (aircraft) {
            if (e.code === 'KeyG') {
                aircraft.setGear(aircraft.gear > 0.5 ? 0.0 : 1.0);
            }
            if (e.code === 'KeyF') {
                aircraft.setFlaps(aircraft.flaps >= 1.0 ? 0.0 : aircraft.flaps + 0.5);
            }
            if (e.code === 'KeyR') {
                aircraft.setReverse(!aircraft.reverse);
            }
            if (e.code === 'KeyW' || e.code === 'ArrowUp') {
                aircraft.setThrottle(Math.min(1.0, aircraft.throttle + 0.1));
            }
            if (e.code === 'KeyS' || e.code === 'ArrowDown') {
                aircraft.setThrottle(Math.max(0.0, aircraft.throttle - 0.1));
            }
        }
    });

    window.addEventListener('keyup', e => {
        keys[e.code] = false;
    });

    // Touch / Pointer Drag handling for flight steering (Pitch & Roll/Rudder)
    let isDragging = false;
    let startX = 0, startY = 0;
    window.addEventListener('pointerdown', e => {
        if (e.target.tagName === 'BUTTON' || e.target.closest('#pause-menu') || e.target.closest('#controls-overlay')) return;
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
    });

    window.addEventListener('pointermove', e => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        const rudderVal = THREE.MathUtils.clamp(dx / 120, -1, 1);
        const pitchVal = THREE.MathUtils.clamp(-dy / 120, -1, 1);

        const aircraft = window.getAircraft ? window.getAircraft() : null;
        if (aircraft) {
            aircraft.setRudder(rudderVal);
            if (aircraft.rotation) {
                aircraft.rotation.x = THREE.MathUtils.clamp(pitchVal * 0.8, -1.2, 1.2);
            }
        }
    });

    window.addEventListener('pointerup', () => {
        isDragging = false;
        const aircraft = window.getAircraft ? window.getAircraft() : null;
        if (aircraft) {
            aircraft.setRudder(0);
        }
    });

    // Create On-Screen Control Buttons for Touch / iPad & Desktop UI
    const container = document.createElement('div');
    container.id = 'controls-overlay';
    container.style.cssText = `
        position: absolute;
        bottom: 25px;
        right: 30px;
        display: flex;
        gap: 10px;
        z-index: 50;
        pointer-events: auto;
    `;

    const btnStyle = `
        background: rgba(0, 20, 20, 0.7);
        border: 1px solid rgba(0, 255, 204, 0.5);
        color: #00ffcc;
        padding: 10px 16px;
        border-radius: 6px;
        font-size: 13px;
        font-weight: bold;
        cursor: pointer;
        backdrop-filter: blur(4px);
        user-select: none;
        touch-action: none;
        transition: background 0.15s, transform 0.1s;
    `;

    const gearBtn = document.createElement('button');
    gearBtn.id = 'btn_gear';
    gearBtn.textContent = 'GEAR';
    gearBtn.style.cssText = btnStyle;
    gearBtn.onclick = () => {
        const ac = window.getAircraft ? window.getAircraft() : null;
        if (ac) ac.setGear(ac.gear > 0.5 ? 0.0 : 1.0);
    };

    const flapBtn = document.createElement('button');
    flapBtn.id = 'btn_flaps';
    flapBtn.textContent = 'FLAPS';
    flapBtn.style.cssText = btnStyle;
    flapBtn.onclick = () => {
        const ac = window.getAircraft ? window.getAircraft() : null;
        if (ac) ac.setFlaps(ac.flaps >= 1.0 ? 0.0 : ac.flaps + 0.5);
    };

    const revBtn = document.createElement('button');
    revBtn.id = 'btn_rev';
    revBtn.textContent = 'REV';
    revBtn.style.cssText = btnStyle;
    revBtn.onclick = () => {
        const ac = window.getAircraft ? window.getAircraft() : null;
        if (ac) ac.setReverse(!ac.reverse);
    };

    const throttleUpBtn = document.createElement('button');
    throttleUpBtn.id = 'btn_thr_up';
    throttleUpBtn.textContent = 'THR +';
    throttleUpBtn.style.cssText = btnStyle;
    throttleUpBtn.onclick = () => {
        const ac = window.getAircraft ? window.getAircraft() : null;
        if (ac) ac.setThrottle(Math.min(1.0, ac.throttle + 0.1));
    };

    const throttleDownBtn = document.createElement('button');
    throttleDownBtn.id = 'btn_thr_down';
    throttleDownBtn.textContent = 'THR -';
    throttleDownBtn.style.cssText = btnStyle;
    throttleDownBtn.onclick = () => {
        const ac = window.getAircraft ? window.getAircraft() : null;
        if (ac) ac.setThrottle(Math.max(0.0, ac.throttle - 0.1));
    };

    container.appendChild(gearBtn);
    container.appendChild(flapBtn);
    container.appendChild(revBtn);
    container.appendChild(throttleDownBtn);
    container.appendChild(throttleUpBtn);

    document.body.appendChild(container);

    // Pause / Menu button (top right)
    const menuBtn = document.createElement('button');
    menuBtn.id = 'btn_menu';
    menuBtn.textContent = '☰ MENU';
    menuBtn.style.cssText = `
        position: absolute;
        top: 25px;
        right: 30px;
        z-index: 100;
        background: rgba(0, 20, 20, 0.8);
        border: 1px solid rgba(0, 255, 204, 0.6);
        color: #00ffcc;
        padding: 10px 16px;
        border-radius: 6px;
        font-size: 14px;
        font-weight: bold;
        cursor: pointer;
        backdrop-filter: blur(4px);
        pointer-events: auto;
    `;

    // Modal Menu overlay
    const menuModal = document.createElement('div');
    menuModal.id = 'pause-menu';
    menuModal.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(10, 10, 15, 0.85);
        backdrop-filter: blur(6px);
        z-index: 200;
        display: none;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 15px;
        color: #fff;
        font-family: sans-serif;
        pointer-events: auto;
    `;
    menuModal.innerHTML = `
        <h2 style="color: #00ffcc; margin-bottom: 10px;">FLUGSIMULATOR - PAUSE & HANGAR</h2>
        <p style="opacity: 0.8; font-size: 14px; margin-bottom: 15px;">Wähle dein Flugzeug und starte neu:</p>
        <button class="ac-sel" data-type="businessjet" style="${btnStyle}; width: 220px;">Businessjet</button>
        <button class="ac-sel" data-type="kampfjet" style="${btnStyle}; width: 220px;">Kampfjet</button>
        <button class="ac-sel" data-type="boeing747" style="${btnStyle}; width: 220px;">Boeing 747</button>
        <button class="ac-sel" data-type="frachter" style="${btnStyle}; width: 220px;">Frachter</button>
        <button id="btn_resume" style="background: rgba(0,255,204,0.2); border-color: #00ffcc; margin-top: 15px; width: 220px; ${btnStyle};">WEITER FLIEGEN</button>
    `;

    menuBtn.onclick = () => {
        menuModal.style.display = 'flex';
    };

    menuModal.querySelectorAll('.ac-sel').forEach(b => {
        b.onclick = () => {
            const typeId = b.getAttribute('data-type');
            if (window.setAircraftType) {
                window.setAircraftType(typeId);
            }
            menuModal.style.display = 'none';
        };
    });

    menuModal.querySelector('#btn_resume').onclick = () => {
        menuModal.style.display = 'none';
    };

    document.body.appendChild(menuBtn);
    document.body.appendChild(menuModal);
}


