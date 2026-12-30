window.Aircraft = {
    mesh: null,
    init(scene) {
        const group = new THREE.Group();

        const bodyGeo = new THREE.ConeGeometry(1.8, 10, 8);
        bodyGeo.rotateX(Math.PI / 2);
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8, roughness: 0.25 });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.castShadow = true;
        group.add(body);

        const wingShape = new THREE.Shape();
        wingShape.moveTo(0, 2);
        wingShape.lineTo(6, -2);
        wingShape.lineTo(-6, -2);
        wingShape.closePath();
        const extrudeSettings = { depth: 0.3, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.1, bevelThickness: 0.1 };
        const wingGeo = new THREE.ExtrudeGeometry(wingShape, extrudeSettings);
        wingGeo.rotateX(Math.PI / 2);
        const wingMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.7, roughness: 0.3 });
        const wings = new THREE.Mesh(wingGeo, wingMat);
        wings.position.set(0, 0, 1);
        wings.castShadow = true;
        group.add(wings);

        const tailGeo = new THREE.BoxGeometry(0.2, 2.5, 2);
        tailGeo.translate(0, 1.25, 3.5);
        const tail = new THREE.Mesh(tailGeo, bodyMat);
        tail.castShadow = true;
        group.add(tail);

        group.position.set(0, 2.2, 50);
        scene.add(group);
        this.mesh = group;
    },

    update(dt, sim) {},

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
