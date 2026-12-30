window.SIM = {
    throttle: 0.0,
    speed: 0,
    altitude: 2.2,
    pitch: 0,
    roll: 0,
    yaw: 0,
    gearDown: true,
    flaps: 0,
    reverse: false,
    cameraMode: 0,
    ringsPassed: 0,
    totalRings: 10,
    score: 0,
    crashed: false,
    paused: false
};

let scene, camera, renderer;
let lastTime = 0;

function init() {
    const canvas = document.getElementById('sim-canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 5000);

    Terrain.init(scene);
    Aircraft.init(scene);
    Controls.init(window.SIM);
    HUD.init(window.SIM);

    window.addEventListener('resize', onWindowResize);

    requestAnimationFrame(animate);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate(timestamp) {
    if (!lastTime) lastTime = timestamp;
    let dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    if (dt > 0.05) dt = 0.05;

    if (!window.SIM.paused) {
        Controls.update(dt, window.SIM);
        Aircraft.update(dt, window.SIM);
        Terrain.update(Aircraft.getWorldPosition());
        HUD.update(dt, window.SIM);

        const jetMesh = Aircraft.getMesh();
        if (jetMesh) {
            const camOffset = new THREE.Vector3(0, 5, 15);
            camOffset.applyQuaternion(jetMesh.quaternion);
            camera.position.copy(jetMesh.position).add(camOffset);
            camera.lookAt(jetMesh.position.clone().add(new THREE.Vector3(0, 1, 0)));
        }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}

window.addEventListener('DOMContentLoaded', init);
