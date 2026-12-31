window.Terrain = {
    rings: [],
    activeRingIndex: 0,
    targets: [],
    projectiles: [],
    explosions: [],
    clouds: [],
    sceneRef: null,

    init(scene) {
        this.sceneRef = scene;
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

        // Sky Dome with Gradient Canvas
        const skyCanvas = document.createElement('canvas');
        skyCanvas.width = 512; skyCanvas.height = 512;
        const sCtx = skyCanvas.getContext('2d');
        const gradient = sCtx.createLinearGradient(0, 0, 0, 512);
        gradient.addColorStop(0.0, '#0f2b46');
        gradient.addColorStop(0.5, '#315f8c');
        gradient.addColorStop(1.0, '#87ceeb');
        sCtx.fillStyle = gradient;
        sCtx.fillRect(0, 0, 512, 512);
        const skyTex = new THREE.CanvasTexture(skyCanvas);
        const domeGeo = new THREE.SphereGeometry(3500, 32, 15);
        const domeMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide });
        const skyDome = new THREE.Mesh(domeGeo, domeMat);
        scene.add(skyDome);

        // Procedural Volumetric Clouds
        this.clouds = [];
        const cloudMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.9,
            metalness: 0.1,
            transparent: true,
            opacity: 0.75,
            flatShading: true
        });
        const cloudGeos = [
            new THREE.BoxGeometry(40, 15, 25),
            new THREE.SphereGeometry(20, 7, 7),
            new THREE.CylinderGeometry(15, 25, 15, 7)
        ];
        for (let c = 0; c < 28; c++) {
            const cloudGroup = new THREE.Group();
            const partsCount = 4 + Math.floor(Math.random() * 4);
            for (let p = 0; p < partsCount; p++) {
                const geo = cloudGeos[Math.floor(Math.random() * cloudGeos.length)];
                const mesh = new THREE.Mesh(geo, cloudMat);
                mesh.position.set(
                    (Math.random() - 0.5) * 80,
                    (Math.random() - 0.5) * 10,
                    (Math.random() - 0.5) * 80
                );
                const sc = 0.6 + Math.random() * 0.8;
                mesh.scale.set(sc, sc, sc);
                cloudGroup.add(mesh);
            }
            const x = (Math.random() - 0.5) * 6000;
            const z = (Math.random() - 0.5) * 6000;
            const y = 250 + Math.random() * 350;
            cloudGroup.position.set(x, y, z);
            scene.add(cloudGroup);
            this.clouds.push({ group: cloudGroup, speedX: 2.0 + Math.random() * 3.0 });
        }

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

        // Procedural Water Plane
        const waterGeo = new THREE.PlaneGeometry(10000, 10000);
        waterGeo.rotateX(-Math.PI / 2);
        const waterMat = new THREE.MeshStandardMaterial({
            color: 0x1e3a5f,
            roughness: 0.15,
            metalness: 0.8,
            transparent: true,
            opacity: 0.85
        });
        const waterMesh = new THREE.Mesh(waterGeo, waterMat);
        waterMesh.position.set(0, -2.0, 0);
        scene.add(waterMesh);

        // Procedural Runway Texture & Mesh
        const rCanvas = document.createElement('canvas');
        rCanvas.width = 512; rCanvas.height = 2048;
        const rCtx = rCanvas.getContext('2d');
        rCtx.fillStyle = '#22252a';
        rCtx.fillRect(0, 0, 512, 2048);
        for (let i = 0; i < 20000; i++) {
            const rx = Math.random() * 512;
            const ry = Math.random() * 2048;
            rCtx.fillStyle = Math.random() > 0.5 ? '#1a1d22' : '#2b3038';
            rCtx.fillRect(rx, ry, 2, 2);
        }
        rCtx.fillStyle = '#ffffff';
        rCtx.fillRect(248, 0, 16, 2048);
        for (let y = 0; y < 2048; y += 40) {
            rCtx.fillStyle = '#111317';
            rCtx.fillRect(244, y, 24, 20);
        }
        rCtx.fillStyle = '#ffffff';
        for (let x = 30; x < 480; x += 35) {
            rCtx.fillRect(x, 20, 25, 60);
            rCtx.fillRect(x, 1968, 25, 60);
        }
        const runwayTex = new THREE.CanvasTexture(rCanvas);
        runwayTex.wrapS = THREE.RepeatWrapping;
        runwayTex.wrapT = THREE.RepeatWrapping;
        runwayTex.anisotropy = 4;

        const runwayGeo = new THREE.PlaneGeometry(36, 1000);
        runwayGeo.rotateX(-Math.PI / 2);
        const runwayMat = new THREE.MeshStandardMaterial({
            map: runwayTex,
            roughness: 0.6,
            metalness: 0.2
        });
        const runway = new THREE.Mesh(runwayGeo, runwayMat);
        runway.position.set(0, 0.05, -400);
        runway.receiveShadow = true;
        scene.add(runway);

        this.rings = [];
        this.activeRingIndex = 0;
        const ringPositions = [
            new THREE.Vector3(0, 40, -300),
            new THREE.Vector3(25, 60, -600),
            new THREE.Vector3(-30, 85, -900),
            new THREE.Vector3(-70, 110, -1200),
            new THREE.Vector3(0, 140, -1500),
            new THREE.Vector3(90, 170, -1800),
            new THREE.Vector3(140, 200, -2100),
            new THREE.Vector3(50, 230, -2400),
            new THREE.Vector3(-40, 210, -2700),
            new THREE.Vector3(0, 190, -3000)
        ];
        const ringGeo = new THREE.TorusGeometry(18, 1.2, 16, 32);
        for (let i = 0; i < ringPositions.length; i++) {
            const ringMat = new THREE.MeshStandardMaterial({
                color: i === 0 ? 0x00ffcc : 0x4c566a,
                emissive: i === 0 ? 0x00ffcc : 0x000000,
                emissiveIntensity: i === 0 ? 0.8 : 0,
                roughness: 0.2,
                metalness: 0.8
            });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.position.copy(ringPositions[i]);
            ring.rotation.y = (i * 0.2);
            scene.add(ring);
            this.rings.push(ring);
        }

        this.targets = [];
        const targetPositions = [
            new THREE.Vector3(60, 70, -400),
            new THREE.Vector3(-70, 90, -750),
            new THREE.Vector3(100, 120, -1100),
            new THREE.Vector3(-90, 130, -1450),
            new THREE.Vector3(40, 160, -1900),
            new THREE.Vector3(-50, 180, -2250),
            new THREE.Vector3(80, 210, -2600),
            new THREE.Vector3(0, 220, -2900)
        ];
        const droneGeo = new THREE.SphereGeometry(3.5, 16, 16);
        const droneMat = new THREE.MeshStandardMaterial({
            color: 0xbf616a,
            emissive: 0xbf616a,
            emissiveIntensity: 0.6,
            roughness: 0.3,
            metalness: 0.5
        });
        for (let i = 0; i < targetPositions.length; i++) {
            const drone = new THREE.Mesh(droneGeo, droneMat);
            drone.position.copy(targetPositions[i]);
            scene.add(drone);
            this.targets.push({ mesh: drone, alive: true });
        }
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

    fireProjectile(pos, quaternion) {
        if (!this.sceneRef) return;
        if (window.Sound) window.Sound.playFire();
        const projGeo = new THREE.CylinderGeometry(0.15, 0.15, 2.0, 8);
        projGeo.rotateX(Math.PI / 2);
        const projMat = new THREE.MeshBasicMaterial({ color: 0xff5500 });
        const proj = new THREE.Mesh(projGeo, projMat);
        proj.position.copy(pos);
        proj.quaternion.copy(quaternion);
        this.sceneRef.add(proj);

        const velocity = new THREE.Vector3(0, 0, -400).applyQuaternion(quaternion);
        if (!this.projectiles) this.projectiles = [];
        this.projectiles.push({ mesh: proj, velocity: velocity, life: 3.0 });
    },

    createExplosion(pos) {
        if (!this.sceneRef) return;
        const pGeo = new THREE.BufferGeometry();
        const count = 25;
        const positions = new Float32Array(count * 3);
        const velocities = [];
        for (let i = 0; i < count; i++) {
            positions[i*3] = pos.x;
            positions[i*3+1] = pos.y;
            positions[i*3+2] = pos.z;
            velocities.push(new THREE.Vector3(
                (Math.random() - 0.5) * 40,
                (Math.random() - 0.5) * 40 + 15,
                (Math.random() - 0.5) * 40
            ));
        }
        pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const pMat = new THREE.PointsMaterial({ color: 0xff5500, size: 1.5, transparent: true, opacity: 1.0 });
        const points = new THREE.Points(pGeo, pMat);
        this.sceneRef.add(points);
        if (!this.explosions) this.explosions = [];
        this.explosions.push({ mesh: points, velocities: velocities, life: 0.6 });
    },

    update(aircraftPos, dt = 0.016) {
        if (this.clouds) {
            for (const cl of this.clouds) {
                cl.group.position.x += cl.speedX * dt;
                if (cl.group.position.x > 3000) cl.group.position.x = -3000;
            }
        }

        if (this.rings && this.activeRingIndex < this.rings.length) {
            const activeRing = this.rings[this.activeRingIndex];
            const dist = aircraftPos.distanceTo(activeRing.position);
            if (dist < 22) {
                if (window.Sound) window.Sound.playRing();
                if (window.SIM) {
                    window.SIM.ringsPassed++;
                    window.SIM.score += 100;
                }
                activeRing.material.color.setHex(0x4c566a);
                activeRing.material.emissive.setHex(0x000000);
                activeRing.material.emissiveIntensity = 0;

                this.activeRingIndex++;
                if (this.activeRingIndex < this.rings.length) {
                    const nextRing = this.rings[this.activeRingIndex];
                    nextRing.material.color.setHex(0x00ffcc);
                    nextRing.material.emissive.setHex(0x00ffcc);
                    nextRing.material.emissiveIntensity = 0.8;
                }
            } else {
                const time = Date.now() * 0.005;
                const scale = 1.0 + Math.sin(time) * 0.1;
                activeRing.scale.set(scale, scale, scale);
            }
        }

        if (this.projectiles) {
            for (let i = this.projectiles.length - 1; i >= 0; i--) {
                const p = this.projectiles[i];
                p.mesh.position.addScaledVector(p.velocity, dt);
                p.life -= dt;

                let hit = false;
                for (const target of this.targets) {
                    if (target.alive && p.mesh.position.distanceTo(target.mesh.position) < 6) {
                        target.alive = false;
                        target.mesh.visible = false;
                        hit = true;
                        if (window.Sound) window.Sound.playExplosion();
                        if (window.SIM) window.SIM.score += 250;
                        this.createExplosion(target.mesh.position);
                        break;
                    }
                }

                if (hit || p.life <= 0) {
                    if (this.sceneRef) this.sceneRef.remove(p.mesh);
                    this.projectiles.splice(i, 1);
                }
            }
        }

        if (this.explosions) {
            for (let i = this.explosions.length - 1; i >= 0; i--) {
                const exp = this.explosions[i];
                exp.life -= dt;
                const posArr = exp.mesh.geometry.attributes.position.array;
                for (let j = 0; j < exp.velocities.length; j++) {
                    posArr[j*3] += exp.velocities[j].x * dt;
                    posArr[j*3+1] += exp.velocities[j].y * dt;
                    posArr[j*3+2] += exp.velocities[j].z * dt;
                }
                exp.mesh.geometry.attributes.position.needsUpdate = true;
                exp.mesh.material.opacity = Math.max(0, exp.life / 0.6);

                if (exp.life <= 0) {
                    if (this.sceneRef) this.sceneRef.remove(exp.mesh);
                    this.explosions.splice(i, 1);
                }
            }
        }
    }
};
