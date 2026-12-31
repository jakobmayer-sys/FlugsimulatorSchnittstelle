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
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputEncoding = THREE.sRGBEncoding;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 5000);
    window.activeCamera = camera;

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
        Terrain.update(Aircraft.getWorldPosition(), dt);
        if (window.Sound) window.Sound.update(window.SIM, dt);
        HUD.update(dt, window.SIM);

        const jetMesh = Aircraft.getMesh();
        if (jetMesh) {
            let camOffset = new THREE.Vector3(0, 5, 15);
            let lookOffset = new THREE.Vector3(0, 1, 0);
            if (window.SIM.cameraMode === 1) {
                camOffset.set(0, 1.2, -0.5);
                lookOffset.set(0, 1.2, -10);
            } else if (window.SIM.cameraMode === 2) {
                camOffset.set(25, 10, 25);
                lookOffset.set(0, 0, 0);
            } else {
                camOffset.set(0, 5, 15);
                lookOffset.set(0, 1, 0);
            }

            const targetPos = jetMesh.position.clone();
            if (window.SIM.cameraMode === 2) {
                camera.position.copy(targetPos).add(camOffset);
                camera.lookAt(targetPos);
            } else {
                camOffset.applyQuaternion(jetMesh.quaternion);
                camera.position.copy(targetPos).add(camOffset);
                const lookTarget = targetPos.clone().add(lookOffset.clone().applyQuaternion(jetMesh.quaternion));
                camera.lookAt(lookTarget);
            }
        }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}

window.addEventListener('DOMContentLoaded', init);
