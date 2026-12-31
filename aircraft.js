window.Aircraft = {
    mesh: null,
    afterburnerMesh: null,
    gearGroup: null,
    leftTrail: null,
    rightTrail: null,
    
    init(scene) {
        const group = new THREE.Group();

        const bCanvas = document.createElement('canvas');
        bCanvas.width = 512; bCanvas.height = 512;
        const bCtx = bCanvas.getContext('2d');
        bCtx.fillStyle = '#3b4252';
        bCtx.fillRect(0, 0, 512, 512);
        bCtx.strokeStyle = '#2e3440';
        bCtx.lineWidth = 3;
        bCtx.strokeRect(20, 20, 220, 220);
        bCtx.strokeRect(260, 20, 230, 220);
        bCtx.strokeRect(20, 260, 470, 230);
        bCtx.fillStyle = '#4c566a';
        for (let x = 30; x < 230; x += 25) {
            bCtx.fillRect(x, 20, 3, 3);
            bCtx.fillRect(x, 240, 3, 3);
        }
        const bodyTex = new THREE.CanvasTexture(bCanvas);
        bodyTex.wrapS = THREE.RepeatWrapping;
        bodyTex.wrapT = THREE.RepeatWrapping;
        bodyTex.repeat.set(2, 4);
        bodyTex.anisotropy = 4;

        const bodyGeo = new THREE.CylinderGeometry(0.8, 1.4, 8, 12);
        bodyGeo.rotateX(Math.PI / 2);
        const bodyMat = new THREE.MeshStandardMaterial({ map: bodyTex, metalness: 0.75, roughness: 0.28 });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        const noseGeo = new THREE.ConeGeometry(0.8, 3.5, 12);
        noseGeo.rotateX(-Math.PI / 2);
        noseGeo.translate(0, 0, -5.75);
        const noseMat = new THREE.MeshStandardMaterial({ color: 0x2e3440, metalness: 0.5, roughness: 0.4 });
        const nose = new THREE.Mesh(noseGeo, noseMat);
        nose.castShadow = true;
        group.add(nose);

        const canopyGeo = new THREE.ConeGeometry(0.6, 2.8, 8);
        canopyGeo.rotateX(-Math.PI / 2);
        canopyGeo.scale(1, 0.8, 1);
        canopyGeo.translate(0, 0.7, -1.0);
        const canopyMat = new THREE.MeshStandardMaterial({ color: 0x88c0d0, metalness: 0.9, roughness: 0.1, transparent: true, opacity: 0.65 });
        const canopy = new THREE.Mesh(canopyGeo, canopyMat);
        group.add(canopy);

        const wingShape = new THREE.Shape();
        wingShape.moveTo(0, 2.5);
        wingShape.lineTo(6.5, -2.0);
        wingShape.lineTo(1.2, -2.5);
        wingShape.lineTo(-1.2, -2.5);
        wingShape.lineTo(-6.5, -2.0);
        wingShape.lineTo(0, 2.5);
        wingShape.closePath();
        const extrudeSettings = { depth: 0.25, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.05, bevelThickness: 0.05 };
        const wingGeo = new THREE.ExtrudeGeometry(wingShape, extrudeSettings);
        wingGeo.rotateX(Math.PI / 2);
        wingGeo.translate(0, 0, 0.5);
        const wingMat = new THREE.MeshStandardMaterial({ color: 0x4c566a, metalness: 0.75, roughness: 0.3 });
        const wings = new THREE.Mesh(wingGeo, wingMat);
        wings.castShadow = true;
        wings.receiveShadow = true;
        group.add(wings);

        const lightGeo = new THREE.SphereGeometry(0.15, 8, 8);
        const redLightMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const greenLightMat = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
        
        const leftLight = new THREE.Mesh(lightGeo, redLightMat);
        leftLight.position.set(-6.5, 0, -1.0);
        group.add(leftLight);

        const rightLight = new THREE.Mesh(lightGeo, greenLightMat);
        rightLight.position.set(6.5, 0, -1.0);
        group.add(rightLight);

        const missileGeo = new THREE.CylinderGeometry(0.12, 0.12, 3.2, 8);
        missileGeo.rotateX(Math.PI / 2);
        const missileMat = new THREE.MeshStandardMaterial({ color: 0xd8dee9, metalness: 0.9, roughness: 0.2 });
        
        const leftMissile = new THREE.Mesh(missileGeo, missileMat);
        leftMissile.position.set(-6.6, -0.2, 0);
        group.add(leftMissile);

        const rightMissile = new THREE.Mesh(missileGeo, missileMat);
        rightMissile.position.set(6.6, -0.2, 0);
        group.add(rightMissile);

        const trailGeo = new THREE.ConeGeometry(0.2, 2.0, 6);
        trailGeo.rotateX(Math.PI / 2);
        const trailMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0 });
        
        const leftTrail = new THREE.Mesh(trailGeo, trailMat);
        leftTrail.position.set(-6.6, 0, -1.5);
        group.add(leftTrail);
        this.leftTrail = leftTrail;

        const rightTrail = new THREE.Mesh(trailGeo, trailMat);
        rightTrail.position.set(6.6, 0, -1.5);
        group.add(rightTrail);
        this.rightTrail = rightTrail;

        const tailFinGeo = new THREE.BoxGeometry(0.15, 2.2, 2.0);
        tailFinGeo.translate(0, 1.1, 2.5);
        
        const leftTailFin = new THREE.Mesh(tailFinGeo, wingMat);
        leftTailFin.position.set(-0.9, 0, 1.5);
        leftTailFin.rotation.z = -0.15;
        leftTailFin.castShadow = true;
        group.add(leftTailFin);

        const rightTailFin = new THREE.Mesh(tailFinGeo, wingMat);
        rightTailFin.position.set(0.9, 0, 1.5);
        rightTailFin.rotation.z = 0.15;
        rightTailFin.castShadow = true;
        group.add(rightTailFin);

        const elevatorGeo = new THREE.BoxGeometry(3.2, 0.12, 1.5);
        elevatorGeo.translate(0, 0, 3.5);
        const elevators = new THREE.Mesh(elevatorGeo, wingMat);
        elevators.castShadow = true;
        group.add(elevators);

        const abGeo = new THREE.ConeGeometry(0.7, 3.0, 12);
        abGeo.rotateX(Math.PI / 2);
        abGeo.translate(0, 0, 5.5);
        const abMat = new THREE.MeshBasicMaterial({ color: 0x00bfff, transparent: true, opacity: 0.0 });
        const afterburner = new THREE.Mesh(abGeo, abMat);
        group.add(afterburner);
        this.afterburnerMesh = afterburner;

        const gearGroup = new THREE.Group();
        const strutGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8);
        const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12);
        wheelGeo.rotateZ(Math.PI / 2);
        const strutMat = new THREE.MeshStandardMaterial({ color: 0xd8dee9, metalness: 0.9, roughness: 0.2 });
        const tireMat = new THREE.MeshStandardMaterial({ color: 0x2e3440, roughness: 0.9 });

        const noseStrut = new THREE.Mesh(strutGeo, strutMat);
        noseStrut.position.set(0, -1.1, -3.5);
        gearGroup.add(noseStrut);
        const noseWheel = new THREE.Mesh(wheelGeo, tireMat);
        noseWheel.position.set(0, -2.2, -3.5);
        gearGroup.add(noseWheel);

        const leftStrut = new THREE.Mesh(strutGeo, strutMat);
        leftStrut.position.set(-1.8, -1.1, 1.0);
        gearGroup.add(leftStrut);
        const leftWheel = new THREE.Mesh(wheelGeo, tireMat);
        leftWheel.position.set(-1.8, -2.2, 1.0);
        gearGroup.add(leftWheel);

        const rightStrut = new THREE.Mesh(strutGeo, strutMat);
        rightStrut.position.set(1.8, -1.1, 1.0);
        gearGroup.add(rightStrut);
        const rightWheel = new THREE.Mesh(wheelGeo, tireMat);
        rightWheel.position.set(1.8, -2.2, 1.0);
        gearGroup.add(rightWheel);

        group.add(gearGroup);
        this.gearGroup = gearGroup;

        group.position.set(0, 2.2, 50);
        scene.add(group);
        this.mesh = group;
    },

    update(dt, sim) {
        if (!this.mesh) return;

        if (this.gearGroup) {
            this.gearGroup.visible = sim.gearDown;
        }

        if (this.afterburnerMesh) {
            if (sim.throttle > 0.75) {
                const flicker = 0.8 + Math.random() * 0.4;
                this.afterburnerMesh.scale.set(flicker, flicker, (sim.throttle - 0.75) * 4.0 * flicker);
                this.afterburnerMesh.material.opacity = (sim.throttle - 0.75) * 3.5;
                if (sim.throttle > 0.9) {
                    this.afterburnerMesh.material.color.setHex(0x00bfff);
                } else {
                    this.afterburnerMesh.material.color.setHex(0xff5500);
                }
            } else {
                this.afterburnerMesh.material.opacity = 0.0;
                this.afterburnerMesh.scale.set(1, 1, 0);
            }
        }

        if (this.leftTrail && this.rightTrail) {
            if (sim.speed > 200) {
                const alpha = Math.min((sim.speed - 200) / 100, 0.7);
                this.leftTrail.material.opacity = alpha;
                this.rightTrail.material.opacity = alpha;
                const sc = 0.6 + Math.random() * 0.4;
                this.leftTrail.scale.set(sc, sc, sc * (sim.speed / 200));
                this.rightTrail.scale.set(sc, sc, sc * (sim.speed / 200));
            } else {
                this.leftTrail.material.opacity = 0.0;
                this.rightTrail.material.opacity = 0.0;
            }
        }
    },

    getMesh() {
        return this.mesh;
    },

    getWorldPosition(target = new THREE.Vector3()) {
        if (this.mesh) this.mesh.getWorldPosition(target);
        return target;
    },

    getForwardVector() {
        const dir = new THREE.Vector3(0, 0, -1);
        if (this.mesh) {
            dir.applyQuaternion(this.mesh.quaternion);
        }
        return dir;
    }
};
