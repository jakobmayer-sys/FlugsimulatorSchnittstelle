# Flight Simulator Studio – Master Sprint Plan (Neuaufbau + Grafik-Ultra)

- [x] Aufgabe 1 (HTML, CSS, globale Architektur & 3D-Landschaft):
  Erstelle `index.html`, `style.css`, `terrain.js` und `main.js`.
  1. `index.html`: Lade Three.js r128 über CDN (`https://cloudflare.com`) und binde danach in exakter Reihenfolge `terrain.js`, `aircraft.js`, `controls.js`, `hud.js`, `main.js` per `<script>` ein (KEIN `type="module"`, KEIN `import`/`export`). Definiere `<canvas id="sim-canvas">` sowie die HUD-Container (`#hud-layer`, `#touch-zone`, `#controls-bar`, `#crash-modal`).
  2. `style.css`: `html, body { margin: 0; padding: 0; overflow: hidden; touch-action: none; user-select: none; background: #0a192f; }`. Setze `#hud-layer { position: fixed; inset: 0; pointer-events: none; z-index: 10; }` und gib allen interaktiven Buttons und `#touch-zone` explizit `pointer-events: auto;`.
  3. Globales State-Objekt in `main.js`: Erstelle `window.SIM = { throttle: 0.0, speed: 0, altitude: 2.2, pitch: 0, roll: 0, yaw: 0, gearDown: true, flaps: 0, reverse: false, cameraMode: 0, ringsPassed: 0, totalRings: 10, score: 0, crashed: false, paused: false }`.
  4. `terrain.js`: Implementiere `window.Terrain = { init(scene), getHeightAt(x, z), update(aircraftPos) }`. Baue mit `window.THREE` einen Himmel mit `THREE.FogExp2(0x87ceeb, 0.00035)`, direktionales Sonnenlicht (Schatten `1024x1024`), ein großes Terrain-Mesh (`PlaneBufferGeometry` mit prozeduraler Höhenformel für flaches Tal um `(0,0)` und Alpenberge außen), Wasserflächen, prozedurale Low-Poly-Bäume sowie eine Start- und Landebahn von `z = +100` bis `z = -900` (Breite `36`, mit weißen Mittellinien und Schwellenmarkierungen auf Höhe `y = 0.05`).
  5. `main.js`: Initialisiere Renderer (`pixelRatio: Math.min(window.devicePixelRatio, 1.5)`), Szene, Kamera, Resize-Handler und `requestAnimationFrame`-Loop mit `deltaTime` (geclampt auf max. `0.05`s). Prüfe mit `node test.js` und dokumentiere alle Funktionen in `ARCHITECTURE.md`.

- [x] Aufgabe 2 (Detaillierter prozeduraler 3D-Kampfjet & Nachbrenner):
  Erstelle `aircraft.js` mit `window.Aircraft = { init(scene), update(dt, sim), getMesh(), getWorldPosition(), getForwardVector() }`.
  1. Baue einen Kampfjet (F-16 / Eurofighter-Stil) zu 100 % aus `window.THREE`-Geometrien (`CylinderGeometry`, `ConeGeometry`, `BoxGeometry`, `ExtrudeGeometry`) mit `MeshStandardMaterial` (metallic/roughness). KEINE externen `.glb`- oder Bild-Dateien!
  2. Exakte Ausrichtung: Die Nase des Jets zeigt in lokaler **`-Z`**-Richtung, oben ist **`+Y`**, rechte Tragfläche ist **`+X`**.
  3. Bauteile: Stromlinienförmiger Rumpf, spitzer Radom-Bug, getönte Cockpit-Haube, gepfeilte Delta-Flügel mit Positionslichtern (rot links, grün rechts), doppeltes Seitenleitwerk, Höhenruder, Raketen an den Flügelspitzen sowie ein einziehbares Dreibein-Fahrwerk (sichtbar wenn `sim.gearDown === true`, Höhe der Räder exakt `2.2` Einheiten unter dem Rumpfzentrum, sodass der Jet bei `y = 2.2` sauber auf der Landebahn steht).
  4. Effekte: Animierter glühender Nachbrenner-Kegel am Heck (skaliert und flackert bei `sim.throttle > 0.75`) sowie dynamische Flügelspitzen-Kondensstreifen bei hoher Geschwindigkeit. Prüfe mit `node test.js` und aktualisiere `ARCHITECTURE.md`.

- [x] Aufgabe 3 (Flugphysik & präzise iPad-Safari-Touch-Steuerung):
  Erstelle `controls.js` mit `window.Controls = { init(sim), update(dt, sim) }` und verbinde es in `main.js`.
  1. Virtueller Touch-Joystick (`#touch-zone` unten links, `180x180px`, sichtbarer halbtransparenter Kreis + bewegliches Steuerknüppel-Knob-Element): Nutze `pointerdown`, `pointermove`, `pointerup`, `pointercancel` mit `e.preventDefault()` und `el.setPointerCapture(e.pointerId)`. Horizontale Auslenkung steuert `rollRate` (Links/Rechts neigen), vertikale Auslenkung steuert `pitchRate` (Ziehen = Nase hoch, Drücken = Nase runter). Beim Loslassen springt der Stick sanft auf `(0, 0)` zurück.
  2. Tastatur-Fallback für Desktop/Tests: `W/S` oder `ArrowUp/ArrowDown` für Pitch, `A/D` oder `ArrowLeft/ArrowRight` für Roll, `Q/E` für Seitenruder (Yaw), `Shift/Control` für Schub, `G` für Fahrwerk, `F` für Klappen, `C` für Kamera.
  3. Flugphysik in `controls.js` / `aircraft.js`:
     - Schub beschleunigt `sim.speed` bis max. `280` Knoten (mit Nachbrenner `340`), `sim.reverse` bremst am Boden ab.
     - Auftrieb hängt von `sim.speed` und `sim.flaps` ab (ab ca. `75` Knoten hebt der Jet bei leichtem Ziehen ab).
     - Kurvenflug: Wenn der Jet rollt (`sim.roll`), dreht er automatisch sanft in die Kurve (`yaw` koppelt an `sin(roll)`), genau wie ein echtes Flugzeug!
     - Kollisions- & Lande-Check über `Terrain.getHeightAt(x, z)`: Sanftes Aufsetzen auf der Landebahn mit `gearDown === true` und geringer Sinkrate landet sicher; Aufprall im Gelände oder ohne Fahrwerk setzt `sim.crashed = true` und zeigt `#crash-modal` mit einem funktionierenden Neustart-Button (`Reset`).
  4. Prüfe mit `node test.js` und aktualisiere `ARCHITECTURE.md`.

- [x] Aufgabe 4 (Kampfjet-HUD, Buttons & 3 Kamera-Modi):
  Erstelle `hud.js` mit `window.HUD = { init(sim), update(dt, sim) }` und verfeinere `style.css`.
  1. HUD-Anzeigen (grün/cyan `#00ffcc` mit leichtem Text-Shadow für beste Lesbarkeit vor hellem Himmel):
     - Links: Geschwindigkeits-Leiter (`SPD` in Knoten).
     - Rechts: Höhenmesser (`ALT` in Fuß/Metern über Grund).
     - Mitte: Künstlicher Horizont (neigt und bewegt sich exakt mit `sim.pitch` und `sim.roll`) + Fadenkreuz + Kompassband oben (`HDG 000°–360°`).
     - Oben links Status-Badges: `GEAR`, `FLAPS`, `RINGS: X/10`, `SCORE`.
  2. Touch-Buttons unten rechts (`pointer-events: auto`, mindestens `48x48px` groß für iPad-Finger):
     - `THR +` und `THR -` (auch gedrückt halten zum stufenlosen Regeln des Schubs von `0%` bis `100%`).
     - `GEAR` (fährt Fahrwerk ein/aus).
     - `FLAPS` (schaltet Klappen `0% -> 50% -> 100%`).
     - `REV` (Schubumkehr / Radbremse).
     - `CAM` (wechselt zwischen 0: Verfolgerkamera hinter dem Jet, 1: Cockpit-Ansicht aus der Pilotenkanzel mit sichtbarem HUD-Rahmen, 2: Vorbeiflug-/Außenkamera).
     - `FIRE` (feuert Bordkanone/Raketen ab).
  3. Prüfe mit `node test.js` und aktualisiere `ARCHITECTURE.md`.

- [x] Aufgabe 5 (10-Ringe-Parcours, Himmels-Ziele, Waffen & Web-Audio-Sound):
  Erweitere `terrain.js`, `aircraft.js`, `hud.js` und `main.js`:
  1. 10-Ringe-Parcours: Platziere 10 große leuchtende `TorusGeometry`-Ringe (Radius `18`) in einer abwechslungsreichen Flugroute nach der Startbahn (über Tal, Wasser und Berge). Der jeweils nächste aktive Ring pulsiert hellgrün/gold und ein Wegpunkt-Pfeil im HUD zeigt seine Richtung an. Durchfliegen erhöht `sim.ringsPassed` und gibt `100` Punkte.
  2. Ziele & Bordwaffen: Platziere 8 schwebende Ziel-Drohnen/Ballons im Luftraum. Beim Drücken von `FIRE` feuert der Jet leuchtende Projektile/Raketen in Flugrichtung (`-Z`), die bei Treffer eine Partikel-Explosion auslösen und `250` Punkte geben.
  3. Web-Audio-Synthesizer (`sound.js`, vor `main.js` in `index.html` eingebunden): Erzeuge beim ersten Touch/Klick einen `AudioContext` (für iPad Safari entsperrt!) mit prozeduralem Triebwerks-Rauschen/Turbinenton (Tonhöhe & Lautstärke abhängig von `sim.throttle`), Nachbrenner-Grollen, Maschinengewehr-/Raketen-Sound und Ring-Durchflug-Signalton. Keine externen Audiodateien!
  4. Prüfe mit `node test.js` und aktualisiere `ARCHITECTURE.md`.

- [ ] Aufgabe 6 (Grafik-Ultra-Boost fuer iPad Safari):
  Veredle die gesamte Optik ohne Performance-Verlust (weiterhin `pixelRatio <= 1.5` und keine externen Dateien):
  1. Renderer-Licht & Farben: Aktiviere `renderer.toneMapping = THREE.ACESFilmicToneMapping` (`toneMappingExposure = 1.15`), `renderer.outputEncoding = THREE.sRGBEncoding` und kombiniere `THREE.HemisphereLight(0x87ceeb, 0x3b5323, 0.65)` mit dem direktionalen Sonnenlicht.
  2. Prozedurale Canvas-Texturen: Erzeuge per JavaScript-Canvas scharfe Texturen für:
     - Startbahn-Asphalt mit feiner Körnung, Reifenabrieb und klaren weißen/gelben Markierungen (`anisotropy = 4`).
     - Jet-Rumpf-Paneele mit Blechstößen und metallischem Glanz (`metalness: 0.75, roughness: 0.28`).
     - Glitzernde Wasseroberfläche mit leichtem Spiegelglanz und sanfter Wellenbewegung.
  3. Sky-Dome & Wolken: Baue eine große Himmelskuppel mit sanftem Vertikal-Farbverlauf (Tiefblau im Zenit -> helles Horizont-Blau, GLSL-Floats immer mit Dezimalpunkt wie `1.0`) und platziere 25–30 volumetrisch wirkende, sanft ziehende Low-Poly-Wolken-Gruppen am Himmel, durch die man hindurchfliegen kann.
  4. Prüfe mit `node test.js` und aktualisiere `ARCHITECTURE.md`.

- [ ] Aufgabe 7 (End-to-End-Stabilität, iPad-Safari-Feinschliff & Abschlusstest):
  1. Prüfe alle Dateien (`index.html`, `style.css`, `terrain.js`, `aircraft.js`, `controls.js`, `hud.js`, `sound.js`, `main.js`) auf:
     - Keine Console-Errors oder `undefined`-Zugriffe.
     - Sauberes Verhalten beim Drehen des iPads (`window.addEventListener('resize', ...)`).
     - Funktionierenden Neustart nach Absturz (`#crash-modal` setzt Position, Geschwindigkeit, Ringe und Fahrwerk komplett zurück).
  2. Erweitere `test.js`, sodass der Headless-Browser-Test zusätzlich prüft, ob `window.SIM` existiert und ob ein simulierter Schub- + Lenk-Input die Position und Rotation des Flugzeugs tatsächlich verändert.
  3. Führe `node test.js` aus und stelle sicher, dass `ALL STUDIO TESTS & BROWSER CHECKS PASSED` ausgegeben wird.
