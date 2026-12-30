const canvas = document.getElementById('glcanvas');

// Scene & Lighting
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb); // Sky blue background
scene.fog = new THREE.FogExp2(0x87ceeb, 0.00025); // Atmospheric exponential fog

const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(100, 200, 100);
dirLight.castShadow = true;
scene.add(dirLight);

// Camera
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 5000);
camera.position.set(0, 50, 100);
camera.lookAt(0, 0, 0);

// Renderer
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Game state
const state = {
    width: window.innerWidth,
    height: window.innerHeight,
    time: 0,
    dt: 0,
    speed: 0,
    lastTime: performance.now()
};

// Input map
const keys = {};
const pointerState = {};

window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);

// Resize handler
function onResize() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    camera.aspect = state.width / state.height;
    camera.updateProjectionMatrix();
    renderer.setSize(state.width, state.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
}
window.addEventListener('resize', onResize);

// Init subsystems
initTerrain(scene);
initAircraft(scene);
initControls(scene, camera, keys, pointerState);
initHUD();

// Animation loop
function animate(now) {
    const dt = (now - state.lastTime) / 1000;
    state.dt = Math.min(dt, 0.05);
    state.lastTime = now;
    state.time += state.dt;

    const aircraft = getAircraft();
    if (aircraft) {
        state.speed = aircraft.getSpeedKMH();
    }

    updateTerrain(state);
    updateAircraft(state);

    // Direct render & Third-person chase camera
    const currentAircraft = getAircraft();
    if (currentAircraft && currentAircraft.mesh) {
        state.speed = currentAircraft.getSpeedKMH();

        // Chase camera follow (Third-Person) for -Z forward flight
        const idealOffset = new THREE.Vector3(0, 6, 22);
        idealOffset.applyEuler(currentAircraft.mesh.rotation);
        const idealLookat = new THREE.Vector3(0, 2, -20);
        idealLookat.applyEuler(currentAircraft.mesh.rotation);
        idealLookat.add(currentAircraft.mesh.position);

        camera.position.copy(currentAircraft.mesh.position).add(idealOffset);
        camera.lookAt(idealLookat);
    }

    // Update HUD
    updateHUD(state);

    // Render 3D Scene
    renderer.render(scene, camera);

    requestAnimationFrame(animate);
}

requestAnimationFrame(animate);

// Expose shared globals for modules
window.APP = { scene, camera, renderer, state, keys, pointerState };