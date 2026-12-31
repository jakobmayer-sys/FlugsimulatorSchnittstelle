window.HUD = {
    init(sim) {
        const btnThrUp = document.getElementById('btn_thr_up');
        const btnThrDown = document.getElementById('btn_thr_down');
        const btnGear = document.getElementById('btn_gear');
        const btnFlaps = document.getElementById('btn_flaps');
        const btnRev = document.getElementById('btn_rev');
        const btnCam = document.getElementById('btn_cam') || document.getElementById('btn_menu');
        const btnFire = document.getElementById('btn_fire');

        let thrUpInterval = null;
        let thrDownInterval = null;

        if (btnThrUp) {
            btnThrUp.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                sim.throttle = Math.min(1.0, sim.throttle + 0.1);
                thrUpInterval = setInterval(() => {
                    sim.throttle = Math.min(1.0, sim.throttle + 0.05);
                }, 100);
            });
            const stopThrUp = (e) => {
                if (thrUpInterval) { clearInterval(thrUpInterval); thrUpInterval = null; }
            };
            btnThrUp.addEventListener('pointerup', stopThrUp);
            btnThrUp.addEventListener('pointercancel', stopThrUp);
            btnThrUp.addEventListener('pointerleave', stopThrUp);
        }

        if (btnThrDown) {
            btnThrDown.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                sim.throttle = Math.max(0.0, sim.throttle - 0.1);
                thrDownInterval = setInterval(() => {
                    sim.throttle = Math.max(0.0, sim.throttle - 0.05);
                }, 100);
            });
            const stopThrDown = (e) => {
                if (thrDownInterval) { clearInterval(thrDownInterval); thrDownInterval = null; }
            };
            btnThrDown.addEventListener('pointerup', stopThrDown);
            btnThrDown.addEventListener('pointercancel', stopThrDown);
            btnThrDown.addEventListener('pointerleave', stopThrDown);
        }

        if (btnGear) {
            btnGear.addEventListener('click', () => { sim.gearDown = !sim.gearDown; });
        }

        if (btnFlaps) {
            btnFlaps.addEventListener('click', () => {
                sim.flaps = sim.flaps === 0 ? 0.5 : (sim.flaps === 0.5 ? 1.0 : 0);
            });
        }

        if (btnRev) {
            btnRev.addEventListener('click', () => { sim.reverse = !sim.reverse; });
        }

        if (btnCam) {
            btnCam.addEventListener('click', () => { sim.cameraMode = (sim.cameraMode + 1) % 3; });
        }

        if (btnFire) {
            btnFire.addEventListener('click', () => {
                const mesh = Aircraft.getMesh();
                if (mesh && window.Terrain && window.Terrain.fireProjectile) {
                    const pos = Aircraft.getWorldPosition();
                    window.Terrain.fireProjectile(pos, mesh.quaternion);
                } else if (window.Sound) {
                    window.Sound.playFire();
                    sim.score += 25;
                }
            });
        }
    },

    update(dt, sim) {
        const valSpd = document.getElementById('val_spd');
        const valAlt = document.getElementById('val_alt');
        const valHdg = document.getElementById('val_hdg');
        const badgeGear = document.getElementById('badge_gear');
        const badgeFlaps = document.getElementById('badge_flaps');
        const badgeRings = document.getElementById('badge_rings');
        const badgeScore = document.getElementById('badge_score');
        const horizonIndicator = document.getElementById('horizon-indicator');
        const waypointArrow = document.getElementById('hud-waypoint-arrow');
        const waypointDist = document.getElementById('hud-waypoint-dist');

        if (valSpd) valSpd.textContent = Math.round(sim.speed);
        const altFt = Math.round(sim.altitude * 3.28084);
        if (valAlt) valAlt.textContent = altFt;

        const headingDeg = Math.round((sim.yaw * (180 / Math.PI)) % 360 + 360) % 360;
        if (valHdg) valHdg.textContent = String(headingDeg).padStart(3, '0') + '°';

        if (badgeGear) badgeGear.textContent = `GEAR: ${sim.gearDown ? 'DOWN' : 'UP'}`;
        if (badgeFlaps) badgeFlaps.textContent = `FLAPS: ${Math.round(sim.flaps * 100)}%`;
        if (badgeRings) badgeRings.textContent = `RINGS: ${sim.ringsPassed}/${sim.totalRings}`;
        if (badgeScore) badgeScore.textContent = `SCORE: ${sim.score}`;

        if (horizonIndicator) {
            const pitchPx = sim.pitch * 30;
            const rollDeg = sim.roll * (180 / Math.PI);
            horizonIndicator.style.transform = `translate(-50%, -50%) translateY(${pitchPx}px) rotate(${-rollDeg}deg)`;
        }

        if (window.Terrain && window.Terrain.rings && window.Terrain.activeRingIndex < window.Terrain.rings.length) {
            const activeRing = window.Terrain.rings[window.Terrain.activeRingIndex];
            const jetPos = Aircraft.getWorldPosition();
            const dist = jetPos.distanceTo(activeRing.position);
            if (waypointDist) {
                waypointDist.style.display = 'block';
                waypointDist.textContent = Math.round(dist) + 'm';
            }
            if (waypointArrow && window.activeCamera) {
                waypointArrow.style.display = 'block';
                const ringPosScreen = activeRing.position.clone();
                ringPosScreen.project(window.activeCamera);
                if (ringPosScreen.z < 1.0) {
                    const x = (ringPosScreen.x * 0.5 + 0.5) * window.innerWidth;
                    const y = (-(ringPosScreen.y * 0.5) + 0.5) * window.innerHeight;
                    waypointArrow.style.left = x + 'px';
                    waypointArrow.style.top = y + 'px';
                    waypointArrow.style.transform = 'translate(-50%, -50%)';
                } else {
                    waypointArrow.style.left = (window.innerWidth / 2) + 'px';
                    waypointArrow.style.top = (window.innerHeight / 2 - 60) + 'px';
                }
            }
        } else {
            if (waypointArrow) waypointArrow.style.display = 'none';
            if (waypointDist) waypointDist.style.display = 'none';
        }
    }
};
