# Flight Simulator Architecture Overview

## Files & Core Responsibilities
- **index.html**: Main HTML shell, CDN script (Three.js r128), error handlers, stylesheet link, script references.
- **style.css**: Reset, responsive full-screen canvas (`#glcanvas`), glass buttons styling, touch-action none.
- **terrain.js**: 3D procedural noise terrain (`TERRAIN_SIZE`, `SEGMENTS`), runway mesh, 10 glowing tori rings (`initRings`, `updateRings`), enhanced PBR terrain material, terrain generation & group.
- **aircraft.js**: Aircraft types array (`businessjet`, `kampfjet`, `boeing747`, `frachter`), `Aircraft` physics class with forward flight on local -Z-axis, controls (gear, flaps, rudder, throttle, reverse), Web Audio API engine sound synthesis, shiny PBR materials, flickering afterburner cones at throttle > 80%, and 3D model loading via Three.js r128 GLTFLoader (`assets/aircraft.glb`).
- **controls.js**: Keyboard and touch/pointer event listeners, control button creation (`btn_gear`, `btn_flaps`, `btn_rev`, `btn_thr_up`, `btn_thr_down`, `btn_menu`), pause menu.
- **hud.js**: Glass HUD overlay, speed/altitude/throttle displays, horizon pitch ladder SVG rotation, ring score display (`#hud-rings`).
- **main.js**: Scene, camera, WebGLRenderer, atmospheric exponential fog (`FogExp2`), animation loop (`animate`), resize handler, third-person chase camera following -Z forward flight, `window.APP` export.

## Key Globals & Functions
- **Globals**: `window.THREE`, `window.APP`, `window.getAircraft`, `window.setAircraftType`, `window.getRingScore`, `window.getTotalRings`.
- **Button IDs**: `btn_gear`, `btn_flaps`, `btn_rev`, `btn_thr_up`, `btn_thr_down`, `btn_menu`.
