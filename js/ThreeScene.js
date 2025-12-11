var camera, scene, renderer, controls;
// === Interactivity state ===
var raycaster = new THREE.Raycaster();
var mouse = new THREE.Vector2();
var simTime = 0; // simulation time in seconds
var simSpeed = 1; // speed multiplier
var paused = false;
var orbits = [];
var labels = [];
var selectRing = null;
var bodies = {}; // name -> mesh
var selectedName = null;
var follow = false;

var sun, mercury, venus, earth, mars, jupiter, jupiterRing, saturn, saturnRing, uranus, neptune, sky;

init();
render();

let clock = new THREE.Clock();

function init() {
    camera = new THREE.PerspectiveCamera(
        70,
        window.innerWidth / window.innerHeight,
        0.01,
        1000
    );
    camera.position.set(0, 0, 5);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    if(renderer.outputEncoding !== undefined){ renderer.outputEncoding = THREE.sRGBEncoding; }
    if(renderer.toneMapping !== undefined){ renderer.toneMappingExposure = 1.0; }
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    addObjects();

    controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// UI elements
var elPause = document.getElementById('pauseBtn');
var elSpeed = document.getElementById('speed');
var elSpeedVal = document.getElementById('speedVal');
var elToggleOrbits = document.getElementById('toggleOrbits');
var elToggleLabels = document.getElementById('toggleLabels');
var elResetCam = document.getElementById('resetCam');
var elFollowBtn = document.getElementById('followBtn');
var elFollowBadge = document.getElementById('followBadge');

if(elPause){ elPause.addEventListener('click', function(){ paused = !paused; elPause.textContent = paused ? '▶︎ Play' : '⏸︎ Pause'; }); }
if(elSpeed){ elSpeed.addEventListener('input', function(){ simSpeed = parseFloat(elSpeed.value); elSpeedVal.textContent = simSpeed.toFixed(1)+'×'; }); }
if(elToggleOrbits){ elToggleOrbits.addEventListener('change', function(){ orbits.forEach(function(o){ o.visible = elToggleOrbits.checked; }); }); }
if(elToggleLabels){ elToggleLabels.addEventListener('change', function(){ labels.forEach(function(s){ s.visible = elToggleLabels.checked; }); }); }
if(elResetCam){ elResetCam.addEventListener('click', function(){ controls.target.set(0,0,0); camera.position.set(0,0,5); }); }
if(elFollowBtn){ elFollowBtn.addEventListener('click', function(){ follow = !follow; elFollowBtn.textContent = follow ? 'Unfollow' : 'Follow'; elFollowBadge.style.display = follow ? 'inline-block' : 'none'; }); }

// Pointer events
renderer.domElement.addEventListener('pointermove', onPointerMove);
renderer.domElement.addEventListener('click', onClickSelect);
window.addEventListener('resize', onWindowResize);
window.addEventListener('keydown', function(e){
  if(e.code === 'Space'){ e.preventDefault(); paused = !paused; if(elPause) elPause.textContent = paused ? '▶︎ Play' : '⏸︎ Pause'; }
  if(e.key === '+' || e.key === '='){ simSpeed = Math.min(simSpeed+0.2, 8); if(elSpeed){ elSpeed.value = simSpeed; elSpeed.dispatchEvent(new Event('input')); } }
  if(e.key === '-' || e.key === '_'){ simSpeed = Math.max(simSpeed-0.2, 0); if(elSpeed){ elSpeed.value = simSpeed; elSpeed.dispatchEvent(new Event('input')); } }
});
}


function render(){
    requestAnimationFrame(render);
    var dt = Math.min(0.05,  (window.__clock__ ? window.__clock__.getDelta() : 0.016));
    if(!window.__clock__){ window.__clock__ = new THREE.Clock(); }
    if(!paused){ simTime += dt * simSpeed; }
// === ROTÁCIA OBLOHY ===
    sky.rotation.y += 0.0003;

    // === ROTÁCIA PLANÉT OKOLO VLASTNEJ OSI ===
    sun.rotation.y += 0.001;
    mercury.rotation.y += 0.02;
    venus.rotation.y += 0.015;
    earth.rotation.y += 0.01;
    mars.rotation.y += 0.008;
    jupiter.rotation.y += 0.004;
    saturn.rotation.y += 0.0045;
    uranus.rotation.y += 0.006;
    neptune.rotation.y += 0.005;

    // === ORBITOVANIE PLANÉT OKOLO SLNKA ===
    const time = simTime;

    mercury.position.x = 10 * Math.cos(time * 2.0);
    mercury.position.z = 10 * Math.sin(time * 2.0);

    venus.position.x = 18 * Math.cos(time * 1.5);
    venus.position.z = 18 * Math.sin(time * 1.5);

    earth.position.x = 30 * Math.cos(time);
    earth.position.z = 30 * Math.sin(time);

    mars.position.x = 45 * Math.cos(time * 0.8);
    mars.position.z = 45 * Math.sin(time * 0.8);

    jupiter.position.x = 70 * Math.cos(time * 0.5);
    jupiter.position.z = 70 * Math.sin(time * 0.5);
    jupiterRing.position.set(jupiter.position.x, jupiter.position.y, jupiter.position.z);
    jupiterRing.rotation.y += 0.0005;

    // SATURN
    saturn.position.x = 95 * Math.cos(time * 0.4);
    saturn.position.z = 95 * Math.sin(time * 0.4);
    saturnRing.position.set(saturn.position.x, saturn.position.y, saturn.position.z);
    saturnRing.rotation.y += 0.0004;

    // URAN
    uranus.position.x = 120 * Math.cos(time * 0.3);
    uranus.position.z = 120 * Math.sin(time * 0.3);

    // NEPTÚN
    neptune.position.x = 145 * Math.cos(time * 0.25);
    neptune.position.z = 145 * Math.sin(time * 0.25);

    if(selectRing && selectedName && bodies[selectedName]){ selectRing.position.copy(bodies[selectedName].position); }
if(follow && selectedName && bodies[selectedName]){
  var target = bodies[selectedName];
  controls.target.lerp(target.position, 0.15);
}
if(sun && sun.userData.__pulse){
  var p = sun.userData.__pulse; p.t += 0.6 * dt; var s = 1.0 + Math.sin(p.t)*0.03; var s2 = 1.0 + Math.sin(p.t*1.6)*0.04;
  if(p.halo){ p.halo.scale.set(1*s, 1*s, 0.5);} if(p.inner){ p.inner.scale.set(11*s2, 11*s2, 1); }
}
controls.update();
renderer.render(scene, camera);
}


// === Sun glow (halo + core glare) =====================================
function addSunGlow(parent){
  var loader = new THREE.TextureLoader();
  var tex = loader.load("texture/sun_glow.png");
  var mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  var halo = new THREE.Sprite(mat);
  halo.name = "SunGlowHalo";
  halo.scale.set(1, 1, 1);
  parent.add(halo);

  // brighter inner glare (smaller)
  var mat2 = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.85
  });
  var inner = new THREE.Sprite(mat2);
  inner.name = "SunGlowInner";
  inner.scale.set(1, 1, 1);
  parent.add(inner);

  // slight breathing pulse
  parent.userData.__pulse = { t: 0, halo: halo, inner: inner };
}
function addObjects() {
    const texLoader = new THREE.TextureLoader();

    // === SLNKO ===
    const texSun = texLoader.load("texture/sun.jpg");
    const matSun = new THREE.MeshBasicMaterial({ map: texSun  , shininess: 8});
    sun = new THREE.Mesh(new THREE.SphereGeometry(3, 64, 64), matSun);
    scene.add(sun);
    addSunGlow(sun);
    // === Osvetlenie: bodové svetlo zo Slnka ===
    var sunLight = new THREE.PointLight(0xffffff, 2.0, 0, 2);
    sun.add(sunLight);
    // optional: jemné podsvietenie pre úplnú tmu (komentuj ak nechceš)
    // scene.add(new THREE.AmbientLight(0x111111));

    sun.name = 'Sun'; bodies['Sun']=sun;
    var labSun = makeLabel('Sun'); labSun.position.set(0,3.8,0); sun.add(labSun); labels.push(labSun);
// === MERKÚR ===
    const texMercury = texLoader.load("texture/mercury.jpg");
    const matMercury = new THREE.MeshPhongMaterial({  map: texMercury, shininess: 5  , side: THREE.DoubleSide , transparent: true });
    mercury = new THREE.Mesh(new THREE.SphereGeometry(0.4, 64, 64), matMercury);
    mercury.position.set(10, 0, 0);
    scene.add(mercury);
    mercury.name='Mercury'; bodies['Mercury']=mercury;
    var labMe = makeLabel('Mercury'); labMe.position.set(0,0.7,0); mercury.add(labMe); labels.push(labMe);
addOrbit(10);

    // === VENUŠA ===
    const texVenus = texLoader.load("texture/venus.jpg");
    const matVenus = new THREE.MeshPhongMaterial({  map: texVenus, shininess: 10  , side: THREE.DoubleSide , transparent: true });
    venus = new THREE.Mesh(new THREE.SphereGeometry(0.9, 64, 64), matVenus);
    venus.position.set(18, 0, 0);
    scene.add(venus);
    venus.name='Venus'; bodies['Venus']=venus;
    var labVe = makeLabel('Venus'); labVe.position.set(0,1.2,0); venus.add(labVe); labels.push(labVe);
addOrbit(18);

    // === ZEM ===
    const texEarth = texLoader.load("texture/earth.jpg");
    const matEarth = new THREE.MeshPhongMaterial({  map: texEarth, shininess: 20  , side: THREE.DoubleSide , transparent: true });
    earth = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), matEarth);
    earth.position.set(30, 0, 0);
    scene.add(earth);
    earth.name='Earth'; bodies['Earth']=earth;
    var labEa = makeLabel('Earth'); labEa.position.set(0,1.4,0); earth.add(labEa); labels.push(labEa);
addOrbit(30);

    // === MARS ===
    const texMars = texLoader.load("texture/mars.jpg");
    const matMars = new THREE.MeshPhongMaterial({  map: texMars, shininess: 5  , side: THREE.DoubleSide , transparent: true });
    mars = new THREE.Mesh(new THREE.SphereGeometry(0.8, 64, 64), matMars);
    mars.position.set(45, 0, 0);
    scene.add(mars);
    mars.name='Mars'; bodies['Mars']=mars;
    var labMa = makeLabel('Mars'); labMa.position.set(0,1.0,0); mars.add(labMa); labels.push(labMa);
addOrbit(45);

    // === JUPITER (s jemným prstencom) ===
    const texJupiter = texLoader.load("texture/jupiter.jpg");
    const matJupiter = new THREE.MeshPhongMaterial({  map: texJupiter, shininess: 10  , side: THREE.DoubleSide , transparent: true });
    jupiter = new THREE.Mesh(new THREE.SphereGeometry(2.5, 64, 64), matJupiter);
    jupiter.position.set(70, 0, 0);
    scene.add(jupiter);
    jupiter.name='Jupiter'; bodies['Jupiter']=jupiter;
    var labJu = makeLabel('Jupiter'); labJu.position.set(0,3.5,0); jupiter.add(labJu); labels.push(labJu);
addOrbit(70);

    const jRingGeom = new THREE.RingGeometry(2.7, 3.2, 128);
    const jRingMat = new THREE.MeshPhongMaterial({  color: 0x776655, side: THREE.DoubleSide, transparent: true, opacity: 0.15 , shininess: 8 });
    jupiterRing = new THREE.Mesh(jRingGeom, jRingMat);
    jupiterRing.rotation.x = Math.PI / 2.2;
    jupiterRing.position.copy(jupiter.position);
    scene.add(jupiterRing);

    // === SATURN + ikonický prstenec ===
    const texSaturn = texLoader.load("texture/saturn.jpg");
    const matSaturn = new THREE.MeshPhongMaterial({  map: texSaturn, shininess: 8  , side: THREE.DoubleSide , transparent: true });
    saturn = new THREE.Mesh(new THREE.SphereGeometry(2.2, 64, 64), matSaturn);
    saturn.position.set(95, 0, 0);
    scene.add(saturn);
    saturn.name='Saturn'; bodies['Saturn']=saturn;
    var labSa = makeLabel('Saturn'); labSa.position.set(0,3.0,0); saturn.add(labSa); labels.push(labSa);
addOrbit(95);

    // Saturnov prstenec – široký, svetlý, s miernym sklonom
    const sRingGeom = new THREE.RingGeometry(2.6, 4.6, 256);
    const sRingMat = new THREE.MeshPhongMaterial({  color: 0xded5c6, side: THREE.DoubleSide, transparent: true, opacity: 0.6 , shininess: 8 });
    saturnRing = new THREE.Mesh(sRingGeom, sRingMat);
    saturnRing.rotation.x = Math.PI / 2.1; // ~62° ku kamerovej osi, opticky pekné
    saturnRing.position.copy(saturn.position);
    scene.add(saturnRing);

    // === URAN ===
    const texUranus = texLoader.load("texture/uranus.jpg");
    const matUranus = new THREE.MeshPhongMaterial({  map: texUranus, shininess: 12  , side: THREE.DoubleSide , transparent: true });
    uranus = new THREE.Mesh(new THREE.SphereGeometry(1.9, 64, 64), matUranus);
    uranus.position.set(120, 0, 0);
    scene.add(uranus);
    uranus.name='Uranus'; bodies['Uranus']=uranus;
    var labUr = makeLabel('Uranus'); labUr.position.set(0,2.2,0); uranus.add(labUr); labels.push(labUr);
addOrbit(120);

    // === NEPTÚN ===
    const texNeptune = texLoader.load("texture/neptune.jpg");
    const matNeptune = new THREE.MeshPhongMaterial({  map: texNeptune, shininess: 12  , side: THREE.DoubleSide , transparent: true });
    neptune = new THREE.Mesh(new THREE.SphereGeometry(1.8, 64, 64), matNeptune);
    neptune.position.set(145, 0, 0);
    scene.add(neptune);
    neptune.name='Neptune'; bodies['Neptune']=neptune;
    var labNe = makeLabel('Neptune'); labNe.position.set(0,2.4,0); neptune.add(labNe); labels.push(labNe);
addOrbit(145);

    // === OBLOHA ===
    const texSky = texLoader.load("texture/sky.png");
    const matSky = new THREE.MeshBasicMaterial({ map: texSky, side: THREE.DoubleSide  , shininess: 8});
    sky = new THREE.Mesh(new THREE.SphereGeometry(500, 100, 100), matSky);
    scene.add(sky);
}

/**
 * Vytvorí jemne viditeľnú orbitálnu dráhu pre planétu
 * @param {number} radius - polomer dráhy
 */

// === Helpers & Interactivity ===
function onWindowResize(){
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function onPointerMove(event){
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = - ((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function onClickSelect(event){
  raycaster.setFromCamera(mouse, camera);
  const intersects = raycastBodies();
  if(intersects.length > 0){
    const obj = intersects[0].object;
    const name = obj.userData.label || obj.name || 'Object';
    selectBody(name);
  }
}

function raycastBodies(){
  const meshes = Object.values(bodies);
  return raycaster.intersectObjects(meshes, false);
}

function selectBody(name){
  if(!bodies[name]) return;
  selectedName = name;
  // selection ring
  if(!selectRing){
    const ringGeo = new THREE.RingGeometry(1.2, 1.35, 32);
    const ringMat = new THREE.MeshPhongMaterial({  color: 0x5aa2ff, side: THREE.DoubleSide, transparent:true, opacity:0.7 , shininess: 8 });
    selectRing = new THREE.Mesh(ringGeo, ringMat);
    selectRing.rotation.x = Math.PI/2;
    scene.add(selectRing);
  }
  const mesh = bodies[name];
  selectRing.scale.set(mesh.scale.x, mesh.scale.y, mesh.scale.z);
  selectRing.position.copy(mesh.position);

  // update sidebar
  const d = planetData[name] || {};
  setText('planetName', name);
  setText('p_type', d.type || '—');
  setText('p_radius', d.radius_km ? (d.radius_km.toLocaleString() + ' km') : '—');
  setText('p_orbit', d.orbit_au ? (d.orbit_au + ' AU') : '—');
  setText('p_period', d.orbit_days ? (d.orbit_days + ' d') : '—');
  setText('p_rotation', d.rotation_h ? (d.rotation_h + ' h') : '—');
  setText('p_moons', (d.moons!=null) ? String(d.moons) : '—');
  const followBtn = document.getElementById('followBtn');
  if(followBtn){ followBtn.disabled = false; }
}

function setText(id, text){
  var el = document.getElementById(id);
  if(el) el.textContent = text;
}

function makeLabel(text){
  const canvas = document.createElement('canvas');
  const size = 256;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0,0,size,size);
  ctx.fillStyle = 'rgba(12,14,20,0.7)';
  ctx.fillRect(0, size-64, size, 64);
  ctx.font = '28px system-ui, -apple-system, Segoe UI, Roboto, Inter';
  ctx.fillStyle = '#e8eefc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, size/2, size-32);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent:true });
  const spr = new THREE.Sprite(mat);
  spr.scale.set(6, 6, 1);
  return spr;
}

// Basic planet data (not to scale, simplified)
var planetData = {
  'Sun':        { type: 'Star', radius_km: 696340, orbit_au: 0,   orbit_days: 0,    rotation_h: 609.12, moons: 0 },
  'Mercury':    { type: 'Planet', radius_km: 2439.7, orbit_au: 0.39, orbit_days: 88,   rotation_h: 1407.6, moons: 0 },
  'Venus':      { type: 'Planet', radius_km: 6051.8, orbit_au: 0.72, orbit_days: 225,  rotation_h: -5832.5, moons: 0 },
  'Earth':      { type: 'Planet', radius_km: 6371.0, orbit_au: 1.00, orbit_days: 365,  rotation_h: 23.93, moons: 1 },
  'Mars':       { type: 'Planet', radius_km: 3389.5, orbit_au: 1.52, orbit_days: 687,  rotation_h: 24.62, moons: 2 },
  'Jupiter':    { type: 'Planet', radius_km: 69911,  orbit_au: 5.20, orbit_days: 4331, rotation_h: 9.93,  moons: 95 },
  'Saturn':     { type: 'Planet', radius_km: 58232,  orbit_au: 9.58, orbit_days: 10747, rotation_h: 10.7, moons: 83 },
  'Uranus':     { type: 'Planet', radius_km: 25362,  orbit_au: 19.2, orbit_days: 30687, rotation_h: -17.2, moons: 27 },
  'Neptune':    { type: 'Planet', radius_km: 24622,  orbit_au: 30.1, orbit_days: 60190, rotation_h: 16.1, moons: 14 }
};
function addOrbit(radius) {
    const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, 2 * Math.PI);
    const points = curve.getPoints(128);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.25
    });
    const orbit = new THREE.LineLoop(geometry, material);
    orbit.rotation.x = Math.PI / 2;
    scene.add(orbit);
    orbits.push(orbit);
}
