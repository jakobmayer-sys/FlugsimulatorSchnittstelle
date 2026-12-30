window.Terrain = {
    init(scene) {
        scene.fog = new THREE.FogExp2(0x87ceeb, 0.00035);

        const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x3b5323, 0.65);
        scene.add(hemiLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
        dirLight.position.set(300, 500, 200);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 1024;
        dirLight.shadow.mapSize.height = 1024;
        dirLight.shadow.camera.near = 10;
        dirLight.shadow.camera.far = 2000;
        const d = 400;
        dirLight.shadow.camera.left = -d;
        dirLight.shadow.camera.right = d;
        dirLight.shadow.camera.top = d;
        dirLight.shadow.camera.bottom = -d;
        scene.add(dirLight);

        const geo = new THREE.PlaneGeometry(10000, 10000, 128, 128);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i);
            const distFromCenter = Math.sqrt(x * x + z * z);
            let y = 0;
            if (distFromCenter > 800) {
                y = Math.sin(x * 0.002) * Math.cos(z * 0.002) * 350 + Math.sin(x * 0.01) * 50;
            }
            pos.setY(i, y);
        }
        geo.computeVertexNormals();

        const mat = new THREE.MeshStandardMaterial({
            color: 0x3b5323,
            roughness: 0.85,
            metalness: 0.1,
            flatShading: true
        });
        const terrainMesh = new THREE.Mesh(geo, mat);
        terrainMesh.receiveShadow = true;
        scene.add(terrainMesh);

        const runwayGeo = new THREE.PlaneGeometry(36, 1000);
        runwayGeo.rotateX(-Math.PI / 2);
        const runwayMat = new THREE.MeshStandardMaterial({
            color: 0x222222,
            roughness: 0.6,
            metalness: 0.2
        });
        const runway = new THREE.Mesh(runwayGeo, runwayMat);
        runway.position.set(0, 0.05, -400);
        runway.receiveShadow = true;
        scene.add(runway);

        const lineGeo = new THREE.PlaneGeometry(1.5, 900);
        lineGeo.rotateX(-Math.PI / 2);
        const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const runwayLine = new THREE.Mesh(lineGeo, lineMat);
        runwayLine.position.set(0, 0.08, -400);
        scene.add(runwayLine);
    },

    getHeightAt(x, z) {
        if (Math.abs(x) < 25 && z >= -950 && z <= 150) {
            return 0;
        }
        const dist = Math.sqrt(x * x + z * z);
        if (dist > 800) {
            return Math.max(0, Math.sin(x * 0.002) * Math.cos(z * 0.002) * 350 + Math.sin(x * 0.01) * 50);
        }
        return 0;
    },

    update(aircraftPos) {}
};
