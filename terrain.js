
function pseudoNoise(x, y) {
    const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return n - Math.floor(n);
}

function noise3d(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    
    const u = xf * xf * (3.0 - 2.0 * xf);
    const v = yf * yf * (3.0 - 2.0 * yf);
    
    const n00 = pseudoNoise(xi, yi + zi);
    const n10 = pseudoNoise(xi + 1.0, yi + zi);
    const n01 = pseudoNoise(xi, yi + 1.0 + zi);
    const n11 = pseudoNoise(xi + 1.0, yi + 1.0 + zi);
    
    const nx0 = n00 * (1.0 - u) + n10 * u;
    const nx1 = n01 * (1.0 - u) + n11 * u;
    
    return nx0 * (1.0 - v) + nx1 * v;
}

const TERRAIN_SIZE = 2800;
const SEGMENTS = 180;
const RUNWAY_LENGTH = 900;
const RUNWAY_WIDTH = 44;

let terrainMesh = null;
let runwayMesh = null;
let treeInstanced = null;
let cloudCluster = null;
let waterMesh = null;
let fog = null;
let heightMap = null;

function createNoiseHeightMap(widthSegments, heightSegments) {
    const map = new Array(widthSegments + 1);
    for (let i = 0; i <= widthSegments; i++) {
        map[i] = new Array(heightSegments + 1);
        const x = (i / widthSegments - 0.5) * TERRAIN_SIZE;
        for (let j = 0; j <= heightSegments; j++) {
            const y = (j / heightSegments - 0.5) * TERRAIN_SIZE;
            let h = 0.0;
            for (let oct = 0; oct < 4; oct++) {
                const freq = Math.pow(2, oct);
                const amp = Math.pow(0.5, oct);
                h += amp * Math.abs(noise3d(x * freq / 200.0, y * freq / 200.0, 0.5));
            }
            h = Math.max(0.0, 1.0 - h * 1.5);
            for (let oct = 4; oct < 7; oct++) {
                const freq = Math.pow(2, oct);
                const amp = Math.pow(0.33, oct - 3);
                h += amp * Math.abs(noise3d(x * freq / 150.0, y * freq / 150.0, oct * 0.5));
            }
            if (x < -400.0 || x > 400.0) h *= 0.5;
            map[i][j] = h;
        }
    }
    return map;
}

let terrainGroup = null;

function initTerrain(scene) {
    terrainGroup = new THREE.Group();
    
    // Create Ground Plane
    const geometry = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, SEGMENTS, SEGMENTS);
    geometry.rotateX(-Math.PI / 2);
    
    const pos = geometry.attributes.position;
    const heightMapData = createNoiseHeightMap(SEGMENTS, SEGMENTS);
    for (let i = 0; i <= SEGMENTS; i++) {
        for (let j = 0; j <= SEGMENTS; j++) {
            const index = i * (SEGMENTS + 1) + j;
            const h = heightMapData[i][j] * 120.0;
            pos.setY(index, h);
        }
    }
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
        color: 0x335533,
        roughness: 0.65,
        metalness: 0.15,
        flatShading: true
    });

    terrainMesh = new THREE.Mesh(geometry, material);
    terrainMesh.receiveShadow = true;
    terrainGroup.add(terrainMesh);

    // Runway
    const runwayGeo = new THREE.PlaneGeometry(RUNWAY_WIDTH, RUNWAY_LENGTH);
    runwayGeo.rotateX(-Math.PI / 2);
    const runwayMat = new THREE.MeshStandardMaterial({
        color: 0x222222,
        roughness: 0.5,
        metalness: 0.2
    });
    runwayMesh = new THREE.Mesh(runwayGeo, runwayMat);
    runwayMesh.position.set(0, 0.5, 0);
    runwayMesh.receiveShadow = true;
    terrainGroup.add(runwayMesh);

    scene.add(terrainGroup);

    // Initialize 10 glowing rings in the alpine terrain
    initRings(scene);
}


let rings = [];
let collectedRings = 0;

function initRings(scene) {
    rings = [];
    collectedRings = 0;
    const ringGeo = new THREE.TorusGeometry(18, 1.5, 16, 32);
    const ringMat = new THREE.MeshStandardMaterial({
        color: 0x00ffff,
        emissive: 0x0088cc,
        roughness: 0.2,
        metalness: 0.8
    });

    // 10 rings along a flight path in front of the start position (z: -200 to -2000)
    for (let i = 0; i < 10; i++) {
        const ringMesh = new THREE.Mesh(ringGeo, ringMat.clone());
        const x = Math.sin(i * 0.8) * 150;
        const y = 330 - i * 10;
        const z = -250 - i * 200;
        ringMesh.position.set(x, y, z);
        ringMesh.rotation.y = Math.sin(i * 0.5) * 0.3;
        scene.add(ringMesh);
        rings.push({
            mesh: ringMesh,
            collected: false,
            position: new THREE.Vector3(x, y, z)
        });
    }

    window.getRingScore = () => collectedRings;
    window.getTotalRings = () => rings.length;
}

function updateRings(state, aircraft) {
    if (!aircraft || !aircraft.position) return;
    const acPos = aircraft.position;

    for (let i = 0; i < rings.length; i++) {
        const ring = rings[i];
        if (!ring.collected) {
            const dist = acPos.distanceTo(ring.position);
            if (dist < 25) {
                ring.collected = true;
                collectedRings++;
                // Visual feedback: turn green and fade / shrink or sink
                ring.mesh.material.color.setHex(0x00ff00);
                ring.mesh.material.emissive.setHex(0x00aa00);
                // Scale animation or remove
                ring.mesh.scale.set(1.2, 1.2, 1.2);
            }
        }
    }
}


function updateTerrain(state) {
    const aircraft = window.getAircraft ? window.getAircraft() : null;
    updateRings(state, aircraft);
}

