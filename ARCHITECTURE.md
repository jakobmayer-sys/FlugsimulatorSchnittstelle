# Flugsimulator Studio – Architecture & System Design

## Modular Architecture (Vanilla JS, Three.js r128 global via window.THREE)
- `index.html`: Main HTML entry point, CDN Three.js, script loading order, HUD layers, touch zone, controls bar, crash modal.
- `style.css`: Glass-HUD styling, full viewport canvas, pointer events handling (`pointer-events: none` on overlay containers, `pointer-events: auto` on interactive buttons & touch zone).
- `main.js`: Global state `window.SIM`, WebGL renderer (`pixelRatio <= 1.5`), scene, camera, resize handler, 3 camera modes (0: Chase, 1: Cockpit, 2: Fly-by), animation loop.
- `terrain.js`: Procedural 3D landscape (`window.Terrain`), fog, directional sunlight, flat valley runway at `z = +100` to `-900`, water, low-poly trees, 10-ring parcours, target drones, and weapon projectile/explosion system.
- `aircraft.js`: Procedural 3D fighter jet (`window.Aircraft`), materials, geometry parts, landing gear, afterburner, and wingtip condensation trails.
- `controls.js`: Touch virtual joystick (`#touch-zone` with pointer capture and smooth spring-back), keyboard fallback (W/S, A/D, Q/E, Shift/Control, G, F, C, Space for fire), flight physics, collision/landing detection with runway safety checks and crash modal reset.
- `hud.js`: Glass-HUD flight instruments (speedometer ladder, altimeter, artificial horizon indicator, compass band, status badges, waypoint indicator & distance), interactive touch buttons (`THR +`, `THR -`, `GEAR`, `FLAPS`, `REV`, `CAM`, `FIRE`).
- `sound.js`: Web Audio API procedural sound synthesizer (`window.Sound`) for engine hum, afterburner roar, weapon fire, ring collection chime, and target explosions.

## Global State (`window.SIM`)
- `throttle`: 0.0 to 1.0
- `speed`: Current speed in knots
- `altitude`: Height above ground
- `pitch`, `roll`, `yaw`: Aircraft orientation angles
- `gearDown`: Boolean (landing gear status)
- `flaps`: Flap setting (0, 0.5, 1.0)
- `reverse`: Thrust reverse / brakes
- `cameraMode`: Camera view mode (0: Chase, 1: Cockpit, 2: Fly-by)
- `ringsPassed` / `totalRings`: Ring challenge progress
- `score`: Player score
- `crashed`, `paused`: Simulation state flags
