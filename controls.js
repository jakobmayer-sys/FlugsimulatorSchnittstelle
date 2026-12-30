window.Controls = {
    init(sim) {
        const btnGear = document.getElementById('btn_gear');
        const btnFlaps = document.getElementById('btn_flaps');
        const btnRev = document.getElementById('btn_rev');
        const btnThrUp = document.getElementById('btn_thr_up');
        const btnThrDown = document.getElementById('btn_thr_down');
        const btnMenu = document.getElementById('btn_menu');
        const btnReset = document.getElementById('btn_reset');

        if (btnGear) btnGear.addEventListener('click', () => { sim.gearDown = !sim.gearDown; });
        if (btnFlaps) btnFlaps.addEventListener('click', () => { sim.flaps = (sim.flaps + 0.5) % 1.5; });
        if (btnRev) btnRev.addEventListener('click', () => { sim.reverse = !sim.reverse; });
        if (btnThrUp) {
            let interval;
            btnThrUp.addEventListener('pointerdown', () => {
                sim.throttle = Math.min(1.0, sim.throttle + 0.1);
                interval = setInterval(() => { sim.throttle = Math.min(1.0, sim.throttle + 0.05); }, 150);
            });
            window.addEventListener('pointerup', () => clearInterval(interval));
        }
        if (btnThrDown) {
            let interval;
            btnThrDown.addEventListener('pointerdown', () => {
                sim.throttle = Math.max(0.0, sim.throttle - 0.1);
                interval = setInterval(() => { sim.throttle = Math.max(0.0, sim.throttle - 0.05); }, 150);
            });
            window.addEventListener('pointerup', () => clearInterval(interval));
        }
        if (btnMenu) btnMenu.addEventListener('click', () => { sim.cameraMode = (sim.cameraMode + 1) % 3; });
        if (btnReset) btnReset.addEventListener('click', () => {
            sim.crashed = false;
            sim.speed = 0;
            sim.throttle = 0;
            sim.altitude = 2.2;
            sim.pitch = 0;
            sim.roll = 0;
            sim.gearDown = true;
            document.getElementById('crash-modal').style.display = 'none';
            if (Aircraft.mesh) {
                Aircraft.mesh.position.set(0, 2.2, 50);
                Aircraft.mesh.rotation.set(0, 0, 0);
            }
        });
    },

    update(dt, sim) {
        if (sim.crashed) {
            document.getElementById('crash-modal').style.display = 'block';
            return;
        }

        if (sim.reverse) {
            sim.speed = Math.max(0, sim.speed - 20 * dt);
        } else {
            const targetSpeed = sim.throttle * 300;
            sim.speed += (targetSpeed - sim.speed) * 2.0 * dt;
        }

        if (Aircraft.mesh) {
            const speedUnitsPerSec = sim.speed * 0.5;
            Aircraft.mesh.translateZ(-speedUnitsPerSec * dt);

            const pos = Aircraft.mesh.position;
            const groundHeight = Terrain.getHeightAt(pos.x, pos.z);

            if (pos.y < groundHeight + 2.2) {
                if (sim.gearDown && sim.speed < 120 && Math.abs(pos.y - groundHeight - 2.2) < 2.0) {
                    pos.y = groundHeight + 2.2;
                    sim.altitude = pos.y;
                } else {
                    sim.crashed = true;
                }
            } else {
                sim.altitude = pos.y;
            }
        }
    }
};
