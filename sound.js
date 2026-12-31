window.Sound = {
    ctx: null,
    gainNode: null,
    engineOsc: null,
    initialized: false,

    init() {
        if (this.initialized) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        try {
            this.ctx = new AudioCtx();
            this.gainNode = this.ctx.createGain();
            this.gainNode.gain.value = 0.2;
            this.gainNode.connect(this.ctx.destination);

            this.engineOsc = this.ctx.createOscillator();
            this.engineOsc.type = 'sawtooth';
            this.engineOsc.frequency.value = 75;
            const engineGain = this.ctx.createGain();
            engineGain.gain.value = 0.15;
            this.engineOsc.connect(engineGain);
            engineGain.connect(this.gainNode);
            this.engineOsc.start();
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio init failed:', e);
        }
    },

    unlock() {
        if (!this.initialized) {
            this.init();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    update(sim, dt) {
        if (!this.initialized || !this.ctx) return;
        if (this.ctx.state === 'suspended') return;
        const targetFreq = 70 + sim.throttle * 240;
        if (this.engineOsc) {
            this.engineOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.1);
        }
    },

    playFire() {
        this.unlock();
        if (!this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(500, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.12);
            gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
            osc.connect(gain);
            gain.connect(this.gainNode);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.13);
        } catch (e) {}
    },

    playExplosion() {
        this.unlock();
        if (!this.ctx) return;
        try {
            const bufferSize = this.ctx.sampleRate * 0.4;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(350, this.ctx.currentTime);
            filter.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.4);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.gainNode);
            noise.start();
        } catch (e) {}
    },

    playRing() {
        this.unlock();
        if (!this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(523.25, this.ctx.currentTime); // C5
            osc.frequency.exponentialRampToValueAtTime(1046.5, this.ctx.currentTime + 0.25); // C6
            gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.25);
            osc.connect(gain);
            gain.connect(this.gainNode);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.26);
        } catch (e) {}
    }
};

window.addEventListener('pointerdown', () => { if (window.Sound) window.Sound.unlock(); }, { once: true });
window.addEventListener('keydown', () => { if (window.Sound) window.Sound.unlock(); }, { once: true });
