# Flugsimulator Studio – Architecture & System Design

## Modular Architecture (Vanilla JS, Three.js r128 global via window.THREE)
- `index.html`: Main HTML entry point, CDN Three.js, script loading order, HUD layers, touch zone, controls bar, crash modal.
- `style.css`: Glass-HUD styling, full viewport canvas, pointer events handling (`pointer-events: none` on overlay containers, `pointer-events: auto` on interactive buttons & touch zone).
- `main.js`: Global state `window.SIM`, WebGL renderer (`pixelRatio <= 1.5`), scene, camera, resize handler, 3 camera modes (0: Chase, 1: Cockpit, 2: Fly-by), animation loop.
- `terrain.js`: Procedural 3D landscape (`window.Terrain`), fog, directional sunlight, flat valley runway at `z = +100` to `-900`, water, low-poly trees.
- `aircraft.js`: Procedural 3D fighter jet (`window.Aircraft`), materials, geometry parts, landing gear, afterburner, and wingtip condensation trails.
- `controls.js`: Touch virtual joystick (`#touch-zone` with pointer capture and smooth spring-back), keyboard fallback (W/S, A/D, Q/E, Shift/Control, G, F, C), flight physics (throttle acceleration up to 280/340 knots, lift based on speed and flaps, coordinated turn coupling yaw to `sin(roll)`), and collision/landing detection with runway safety checks and crash modal reset.
- `hud.js`: Glass-HUD flight instruments (speedometer ladder, altimeter, artificial horizon indicator, compass band, status badges), interactive touch buttons (`THR +`, `THR -` with continuous hold, `GEAR`, `FLAPS`, `REV`, `CAM`, `FIRE`).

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
