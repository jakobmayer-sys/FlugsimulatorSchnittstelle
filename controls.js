window.Controls = {
    keys: {}, joystickActive: false, stickX: 0, stickY: 0,
    init(sim) {
        const zone = document.getElementById('touch-zone'), knob = document.getElementById('joystick-knob');
        if (zone && knob) {
            const updateJoy = (cx, cy) => {
                const r = zone.getBoundingClientRect();
                let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
                const d = Math.sqrt(dx * dx + dy * dy), max = 65;
                if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
                this.stickX = dx / max; this.stickY = dy / max;
                knob.style.transform = `translate(${dx}px, ${dy}px)`;
            };
            zone.addEventListener('pointerdown', (e) => {
                e.preventDefault(); zone.setPointerCapture(e.pointerId);
                this.joystickActive = true; updateJoy(e.clientX, e.clientY);
            });
            zone.addEventListener('pointermove', (e) => {
                if (!this.joystickActive) return;
                e.preventDefault(); updateJoy(e.clientX, e.clientY);
            });
            const resetJoy = (e) => {
                if (!this.joystickActive) return;
                e.preventDefault(); this.joystickActive = false;
                this.stickX = 0; this.stickY = 0; knob.style.transform = 'translate(0px, 0px)';
            };
            zone.addEventListener('pointerup', resetJoy);
            zone.addEventListener('pointercancel', resetJoy);
        }
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true; this.keys[e.code] = true;
            if (e.key === 'g' || e.key === 'G') sim.gearDown = !sim.gearDown;
            if (e.key === 'f' || e.key === 'F') sim.flaps = sim.flaps === 0 ? 0.5 : (sim.flaps === 0.5 ? 1.0 : 0);
            if (e.key === 'c' || e.key === 'C') sim.cameraMode = (sim.cameraMode + 1) % 3;
            if (e.code === 'Space' || e.key === ' ') {
                e.preventDefault();
                const mesh = Aircraft.getMesh();
                if (mesh && window.Terrain && window.Terrain.fireProjectile) {
                    const pos = Aircraft.getWorldPosition();
                    window.Terrain.fireProjectile(pos, mesh.quaternion);
                }
            }
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false; this.keys[e.code] = false;
        });
        const btnGear = document.getElementById('btn_gear'), btnFlaps = document.getElementById('btn_flaps'),
              btnRev = document.getElementById('btn_rev'), btnThrUp = document.getElementById('btn_thr_up'),
              btnThrDown = document.getElementById('btn_thr_down'), btnMenu = document.getElementById('btn_menu'),
              btnReset = document.getElementById('btn_reset');

        if (btnGear) btnGear.addEventListener('click', () => { sim.gearDown = !sim.gearDown; });
        if (btnFlaps) btnFlaps.addEventListener('click', () => { sim.flaps = (sim.flaps + 0.5) % 1.5; });
        if (btnRev) btnRev.addEventListener('click', () => { sim.reverse = !sim.reverse; });
        if (btnThrUp) btnThrUp.addEventListener('pointerdown', () => { sim.throttle = Math.min(1.0, sim.throttle + 0.25); });
        if (btnThrDown) btnThrDown.addEventListener('pointerdown', () => { sim.throttle = Math.max(0.0, sim.throttle - 0.25); });
        if (btnMenu) btnMenu.addEventListener('click', () => { sim.cameraMode = (sim.cameraMode + 1) % 3; });
        if (btnReset) btnReset.addEventListener('click', () => {
            sim.crashed = false; sim.speed = 0; sim.throttle = 0; sim.gearDown = true;
            sim.pitch = 0; sim.roll = 0; sim.yaw = 0;
            const mesh = Aircraft.getMesh();
            if (mesh) { mesh.position.set(0, 2.2, 50); mesh.rotation.set(0, 0, 0); }
            const modal = document.getElementById('crash-modal');
            if (modal) modal.style.display = 'none';
        });
    },
    update(dt, sim) {
        if (sim.crashed) return;
        if (this.keys['shift'] || this.keys['ShiftLeft']) sim.throttle = Math.min(1.0, sim.throttle + dt * 0.5);
        if (this.keys['control'] || this.keys['ControlLeft']) sim.throttle = Math.max(0.0, sim.throttle - dt * 0.5);

        let pIn = -this.stickY, rIn = this.stickX, yIn = 0;
        if (this.keys['w'] || this.keys['arrowup']) pIn -= 1.0;
        if (this.keys['s'] || this.keys['arrowdown']) pIn += 1.0;
        if (this.keys['a'] || this.keys['arrowleft']) rIn -= 1.0;
        if (this.keys['d'] || this.keys['arrowright']) rIn += 1.0;
        if (this.keys['q']) yIn -= 1.0;
        if (this.keys['e']) yIn += 1.0;

        sim.pitch += pIn * 1.5 * dt;
        sim.roll += rIn * 2.5 * dt;
        sim.yaw += (yIn * 1.0 - Math.sin(sim.roll) * 1.2) * dt;
        sim.pitch = Math.max(-1.5, Math.min(1.5, sim.pitch));
        sim.roll = Math.max(-1.8, Math.min(1.8, sim.roll));

        const maxS = sim.throttle > 0.75 ? 340 : 280, targetS = sim.throttle * maxS;
        if (sim.speed < targetS) sim.speed += (targetS - sim.speed) * dt * 1.5;
        else sim.speed -= (sim.speed - targetS) * dt * 0.8;

        const mesh = Aircraft.getMesh();
        if (!mesh) return;
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = sim.yaw; mesh.rotation.x = sim.pitch; mesh.rotation.z = sim.roll;

        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(mesh.quaternion);
        mesh.position.addScaledVector(fwd, sim.speed * 0.35 * dt);

        const groundY = Terrain.getHeightAt(mesh.position.x, mesh.position.z), minH = groundY + 2.2;
        if (sim.speed > 75 && sim.pitch > 0.1 && mesh.position.y <= minH + 0.5) {
            mesh.position.y += (sim.speed - 75) * 0.01 * dt;
        }
        if (mesh.position.y <= minH) {
            const onRunway = Math.abs(mesh.position.x) < 18 && mesh.position.z >= -950 && mesh.position.z <= 150;
            const safe = onRunway && sim.gearDown && Math.abs(sim.pitch) < 0.25 && Math.abs(sim.roll) < 0.25;
            if (safe) { mesh.position.y = minH; sim.altitude = 0; }
            else { sim.crashed = true; sim.speed = 0; const m = document.getElementById('crash-modal'); if (m) m.style.display = 'block'; }
        } else {
            sim.altitude = mesh.position.y - groundY;
        }
    }
};
