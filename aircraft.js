
/* ------------------------------------------------------------------ */
/*  Flugzeug-Typen (Phase 1)                                          */
/* ------------------------------------------------------------------ */

const AIRCRAFT_TYPES = [
    {
        id: 'businessjet',
        name: 'Businessjet',
        mass: 8000,
        maxSpeed: 900,
        acceleration: 12,
        drag: 0.985,
        liftCoeff: 0.45,
        gearDeployTime: 1.5,
        flapsDeployTime: 1.0,
        color: 0x4466aa,
        size: { length: 18, width: 16, height: 4 }
    },
    {
        id: 'kampfjet',
        name: 'Kampfjet',
        mass: 12000,
        maxSpeed: 2400,
        acceleration: 45,
        drag: 0.97,
        liftCoeff: 0.30,
        gearDeployTime: 0.8,
        flapsDeployTime: 0.5,
        color: 0x884444,
        size: { length: 15, width: 10, height: 3 }
    },
    {
        id: 'boeing747',
        name: 'Boeing 747',
        mass: 390000,
        maxSpeed: 980,
        acceleration: 6,
        drag: 0.992,
        liftCoeff: 0.55,
        gearDeployTime: 3.0,
        flapsDeployTime: 2.5,
        color: 0xccaa44,
        size: { length: 70, width: 64, height: 19 }
    },
    {
        id: 'frachter',
        name: 'Frachter',
        mass: 180000,
        maxSpeed: 850,
        acceleration: 8,
        drag: 0.990,
        liftCoeff: 0.50,
        gearDeployTime: 2.5,
        flapsDeployTime: 2.0,
        color: 0x666666,
        size: { length: 55, width: 52, height: 14 }
    }
];

/* ------------------------------------------------------------------ */
/*  Hilfs-Konstruktoren (Kompatibilität)                              */
/* ------------------------------------------------------------------ */

function BoxGeometry(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
function SphereGeometry(r, wSeg, hSeg) { return new THREE.SphereGeometry(r, wSeg, hSeg); }
function CylinderGeometry(rTop, rBot, h, radSeg) { return new THREE.CylinderGeometry(rTop, rBot, h, radSeg); }

/* ------------------------------------------------------------------ */
/*  Aircraft Klasse                                                   */
/* ------------------------------------------------------------------ */

class Aircraft {
    constructor(type, scene) {
        this.type = type;
        this.id = type.id;
        this.name = type.name;

        // Physik-Zustand (Start in der Luft mit Anfangsgeschwindigkeit auf -Z)
        this.position = new THREE.Vector3(0, 350, 0);
        this.velocity = new THREE.Vector3(0, 0, -120);
        this.rotation = new THREE.Euler(0, 0, 0, 'YXZ');
        this.speed = 0; // km/h

        // Steuerflächen (0.0 .. 1.0 bzw. -1 .. 1)
        this.gear = 0.0;        // Fahrwerk
        this.flaps = 0.0;       // Klappen
        this.rudder = 0.0;      // Seitenruder (-1 .. 1)

        // Triebwerk (Start bei 60% Schub)
        this.throttle = 0.6;    // 0.0 .. 1.0
        this.reverse = false;   // REV (Schubrückführer)

        // Zielwerte für glatte Animation
        this.targetGear = 0.0;
        this.targetFlaps = 0.0;
        this.targetRudder = 0.0;
        this.targetThrottle = 0.6;

        // 3D Modell
        this.mesh = this._buildMesh();
        scene.add(this.mesh);
        this.mesh.position.copy(this.position);
        this.mesh.rotation.copy(this.rotation);

        // Pause-Menü Anzeige-Flag
        this.inHangar = false;
    }

    _buildMesh() {
        const group = new THREE.Group();
        const { length, width, height } = this.type.size;
        const color = this.type.color;

        // Rumpf (Hauptkörper entlang Z-Achse)
        const fuselageGeo = new CylinderGeometry(length * 0.35, length * 0.35, length, 12);
        fuselageGeo.rotateX(Math.PI / 2);
        const fuselageMat = new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.2 });
        const fuselage = new THREE.Mesh(fuselageGeo, fuselageMat);
        fuselage.castShadow = true;
        fuselage.receiveShadow = true;
        group.add(fuselage);

        // Cockpit (vorn auf -Z)
        const cockpitGeo = new SphereGeometry(height * 0.6, 12, 12);
        const cockpitMat = new THREE.MeshStandardMaterial({ color: 0x111122, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.85 });
        const cockpit = new THREE.Mesh(cockpitGeo, cockpitMat);
        cockpit.position.set(0, height * 0.6, -length * 0.3);
        cockpit.castShadow = true;
        group.add(cockpit);

        // Tragflächen
        const wingGeo = new BoxGeometry(width, height * 0.3, length * 0.5);
        const wingMat = new THREE.MeshStandardMaterial({ color: color * 0.85, metalness: 0.5, roughness: 0.25 });
        const wings = new THREE.Mesh(wingGeo, wingMat);
        wings.position.set(0, height * 0.2, 0);
        wings.castShadow = true;
        group.add(wings);

        // Höhenruder (am Heck auf +Z)
        const tailGeo = new BoxGeometry(width * 0.5, height * 0.5, length * 0.25);
        const tailMat = new THREE.MeshStandardMaterial({ color: color * 0.8, metalness: 0.4, roughness: 0.3 });
        const tail = new THREE.Mesh(tailGeo, tailMat);
        tail.position.set(0, height * 0.6, length * 0.45);
        tail.castShadow = true;
        group.add(tail);

        // Seitenruder (beweglich am Heck auf +Z)
        const rudderGeo = new BoxGeometry(width * 0.15, height * 0.4, length * 0.15);
        const rudderMat = new THREE.MeshStandardMaterial({ color: color * 0.75, metalness: 0.4, roughness: 0.3 });
        this.rudderMesh = new THREE.Mesh(rudderGeo, rudderMat);
        this.rudderMesh.position.set(0, height * 0.7, length * 0.48);
        this.rudderMesh.castShadow = true;
        group.add(this.rudderMesh);

        // Fahrwerk
        const gearGeo = new BoxGeometry(height * 0.2, height * 0.6, height * 0.2);
        const gearMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.7 });
        this.gearMesh = new THREE.Mesh(gearGeo, gearMat);
        this.gearMesh.position.set(0, -height * 0.4, -length * 0.1);
        this.gearMesh.visible = false;
        this.gearMesh.castShadow = true;
        group.add(this.gearMesh);

        // Triebwerksdüsen (am Heck)
        const engineGeo = new CylinderGeometry(height * 0.25, height * 0.2, height * 0.8, 8);
        engineGeo.rotateZ(Math.PI / 2);
        const engineMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.9, roughness: 0.1 });
        const engineL = new THREE.Mesh(engineGeo, engineMat);
        engineL.position.set(-width * 0.45, height * 0.3, length * 0.35);
        engineL.castShadow = true;
        group.add(engineL);
        const engineR = engineL.clone();
        engineR.position.set(width * 0.45, height * 0.3, length * 0.35);
        group.add(engineR);

        // Nachbrenner (Afterburner) Flammendüsen am Heck bei THR > 80%
        this.afterburners = [];
        const abGeo = new THREE.ConeGeometry(height * 0.2, height * 1.5, 8);
        abGeo.rotateX(Math.PI / 2);
        const abMat = new THREE.MeshBasicMaterial({ color: 0x00aaff, transparent: true, opacity: 0.8 });
        
        const abL = new THREE.Mesh(abGeo, abMat);
        abL.position.set(-width * 0.45, height * 0.3, length * 0.75);
        abL.visible = false;
        group.add(abL);
        this.afterburners.push(abL);

        const abR = abL.clone();
        abR.position.set(width * 0.45, height * 0.3, length * 0.75);
        abR.visible = false;
        group.add(abR);
        this.afterburners.push(abR);

        return group;
    }

    /* ---------------------------------------------------------- */
    /*  Steuerfläche-Updates                                      */
    /* ---------------------------------------------------------- */

    setGear(value) {
        this.targetGear = THREE.MathUtils.clamp(value, 0.0, 1.0);
    }

    setFlaps(value) {
        this.targetFlaps = THREE.MathUtils.clamp(value, 0.0, 1.0);
    }

    setRudder(value) {
        this.targetRudder = THREE.MathUtils.clamp(value, -1.0, 1.0);
    }

    setThrottle(value) {
        this.targetThrottle = THREE.MathUtils.clamp(value, 0.0, 1.0);
    }

    setReverse(active) {
        this.reverse = active;
    }

    getSpeedKMH() {
        return this.speed;
    }

    /* ---------------------------------------------------------- */
    /*  Physik-Update                                             */
    /* ---------------------------------------------------------- */

    update(dt) {
        // Gleitende Annäherung an Zielwerte
        const gearSpeed = 1.0 / this.type.gearDeployTime;
        const flapsSpeed = 1.0 / this.type.flapsDeployTime;

        this.gear = THREE.MathUtils.lerp(this.gear, this.targetGear, gearSpeed * dt);
        this.flaps = THREE.MathUtils.lerp(this.flaps, this.targetFlaps, flapsSpeed * dt);
        this.rudder = THREE.MathUtils.lerp(this.rudder, this.targetRudder, 5.0 * dt);
        this.throttle = THREE.MathUtils.lerp(this.throttle, this.targetThrottle, 8.0 * dt);

        // Web Audio API Engine Sound Update
        this._updateAudio();

        // Nachbrenner (Afterburner) bei THR > 80%
        if (this.afterburners && this.afterburners.length > 0) {
            const activeAB = this.throttle > 0.8;
            for (const ab of this.afterburners) {
                ab.visible = activeAB;
                if (activeAB) {
                    const flicker = 0.8 + Math.random() * 0.4;
                    ab.scale.set(flicker, flicker, 0.8 + Math.random() * 0.8);
                    ab.material.opacity = 0.6 + Math.random() * 0.4;
                }
            }
        }

        // Visuelles Fahrwerk
        if (this.gearMesh) {
            this.gearMesh.visible = this.gear > 0.05;
        }

        // Ruder-Mesh drehen
        if (this.rudderMesh) {
            this.rudderMesh.rotation.y = this.rudder * 0.4;
        }

        // Position aktualisieren
        this.position.addScaledVector(this.velocity, dt);

        // Mesh-Position/Rotation synchronisieren
        this.mesh.position.copy(this.position);
        this.mesh.rotation.copy(this.rotation);

        // Flugzeug neigen je nach Ruder
        this.mesh.rotation.z = -this.rudder * 0.15;
        this.mesh.rotation.x = this.velocity.y * 0.001;

        // Schub berechnen
        let thrust = this.throttle * this.type.acceleration;
        if (this.reverse) thrust = -thrust * 0.6;

        // Beschleunigung in Flugrichtung (-Z)
        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyEuler(this.rotation);
        forward.normalize();

        this.velocity.addScaledVector(forward, thrust * dt);

        // Luftwiderstand
        this.velocity.multiplyScalar(Math.pow(this.type.drag, dt * 60.0));

        // Auftrieb (vereinfacht)
        const airspeed = this.velocity.length();
        const lift = airspeed * airspeed * 0.0001 * this.type.liftCoeff * (1.0 + this.flaps * 0.5);
        this.velocity.y += lift * dt;

        // Geschwindigkeit in km/h
        this.speed = airspeed * 36.0;

        return;
    }

    _initAudio() {
        if (this.audioCtx) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            this.audioCtx = new AudioContext();
            
            this.oscillator = this.audioCtx.createOscillator();
            this.oscillator.type = 'sawtooth';
            this.oscillator.frequency.setValueAtTime(60, this.audioCtx.currentTime);

            this.filter = this.audioCtx.createBiquadFilter();
            this.filter.type = 'lowpass';
            this.filter.frequency.setValueAtTime(500, this.audioCtx.currentTime);

            this.gainNode = this.audioCtx.createGain();
            this.gainNode.gain.setValueAtTime(0.0, this.audioCtx.currentTime);

            this.oscillator.connect(this.filter);
            this.filter.connect(this.gainNode);
            this.gainNode.connect(this.audioCtx.destination);

            this.oscillator.start();
        } catch (e) {
            // Audio context blocked until user interaction or not supported
        }
    }

    _updateAudio() {
        if (!this.audioCtx) {
            this._initAudio();
            return;
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume().catch(() => {});
        }
        if (this.oscillator && this.gainNode) {
            const throttle = this.throttle || 0;
            const targetFreq = 50 + throttle * 220 + (this.reverse ? 40 : 0);
            this.oscillator.frequency.setTargetAtTime(targetFreq, this.audioCtx.currentTime, 0.1);
            
            const targetGain = 0.02 + throttle * 0.12;
            this.gainNode.gain.setTargetAtTime(targetGain, this.audioCtx.currentTime, 0.1);
        }
    }
}

let currentAircraft = null;

function initAircraft(scene) {
    currentAircraft = new Aircraft(AIRCRAFT_TYPES[0], scene);
    window.getAircraft = getAircraft;
    window.setAircraftType = function(typeId) {
        if (currentAircraft && currentAircraft.mesh) {
            scene.remove(currentAircraft.mesh);
        }
        const found = AIRCRAFT_TYPES.find(t => t.id === typeId) || AIRCRAFT_TYPES[0];
        currentAircraft = new Aircraft(found, scene);
    };
    return currentAircraft;
}

function updateAircraft(state) {
    if (currentAircraft) {
        currentAircraft.update(state.dt);
    }
}

function getAircraft() {
    return currentAircraft;
}


