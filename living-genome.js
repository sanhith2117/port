import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const canvas = document.querySelector('#genome');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x07110f, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x07110f, 0.055);

const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .1, 120);
camera.position.set(0, 0, 10);

scene.add(new THREE.AmbientLight(0x8dcdb1, .5));
const keyLight = new THREE.PointLight(0x72ffc0, 40, 30); keyLight.position.set(-4, 3, 6); scene.add(keyLight);
const rimLight = new THREE.PointLight(0xff7a66, 25, 28); rimLight.position.set(4, -1, -5); scene.add(rimLight);

const swarmCount = innerWidth < 700 ? 600 : 1400;
const swarmPositions = new Float32Array(swarmCount * 3);
const swarmVelocities = new Float32Array(swarmCount * 3);
const swarmTargets = new Float32Array(swarmCount * 3);

const rand = (min, max) => min + Math.random() * (max - min);
for (let i = 0; i < swarmCount; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(1 - 2 * Math.random());
  const r = .3 + Math.random() * 1.2;
  swarmPositions.set([Math.sin(phi) * Math.cos(theta) * r, Math.cos(phi) * r, Math.sin(phi) * Math.sin(theta) * r], i * 3);
  swarmTargets.set(swarmPositions.subarray(i * 3, i * 3 + 3), i * 3);
}

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(swarmPositions, 3).setUsage(THREE.DynamicDrawUsage));
const material = new THREE.PointsMaterial({ color: 0x7fffc1, size: .03, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
const swarm = new THREE.Points(geometry, material);
scene.add(swarm);

// Scroll state
let scrollTarget = 0, scrollDamped = 0;
const updateScroll = () => {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  scrollTarget = scrollY / maxScroll;
  document.querySelector('.scroll-fill').style.height = `${scrollTarget * 100}%`;
};
addEventListener('scroll', updateScroll, { passive: true });
updateScroll();

const clock = new THREE.Clock();
const cursor = new THREE.Vector2(10, 10);
const cursorWorld = new THREE.Vector3(10, 10, 0);
addEventListener('pointermove', e => {
  cursor.x = e.clientX / innerWidth * 2 - 1;
  cursor.y = -(e.clientY / innerHeight * 2 - 1);
});

// Scene object containers
const scenes = {};
let activeSceneKey = 'seed';

function setScene(key) { activeSceneKey = key; }

// ============ SEED SCENE ============
const seedGroup = new THREE.Group(); scene.add(seedGroup);
scenes.seed = { group: seedGroup };

// Seed shell - faceted organic shape
const seedMaterial = new THREE.MeshPhysicalMaterial({ color: 0x1a3a2e, metalness: .3, roughness: .2, transmission: .55, thickness: .8, transparent: true, opacity: .72, clearcoat: 1, clearcoatRoughness: .1 });
const seedShell = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), seedMaterial);
seedShell.scale.set(.65, .9, .55);
seedShell.userData = { baseScale: 1 };
seedGroup.add(seedShell);

// Inner core glow
const coreGlow = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 2), new THREE.MeshBasicMaterial({ color: 0x5cf2b0, transparent: true, opacity: .3, wireframe: true }));
coreGlow.scale.set(.65, .9, .55);
seedGroup.add(coreGlow);

// Veins inside seed
const veinColor = 0x5cf2b0;
for (let i = 0; i < 12; i++) {
  const curvePts = [];
  for (let j = 0; j <= 16; j++) {
    const t = j / 16;
    const angle = i * Math.PI * 2 / 12;
    curvePts.push(new THREE.Vector3(
      Math.sin(angle + t * 1.5) * (.15 + t * .35),
      -1 + t * 2,
      Math.cos(angle + t * 1.5) * (.15 + t * .3)
    ));
  }
  const vein = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 20, .012, 5, false),
    new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xff7a66 : 0x5cf2b0, transparent: true, opacity: .6 })
  );
  seedGroup.add(vein);
}

// Roots spreading from seed
const rootsGroup = new THREE.Group(); scene.add(rootsGroup);
scenes.roots = { group: rootsGroup };
for (let i = 0; i < 5; i++) {
  const angle = i * Math.PI * 2 / 5;
  const points = [
    new THREE.Vector3(0, .2, 0),
    new THREE.Vector3(Math.cos(angle) * .5, -.5, Math.sin(angle) * .2),
    new THREE.Vector3(Math.cos(angle) * 1.4, -1.1, Math.sin(angle) * .5),
    new THREE.Vector3(Math.cos(angle) * 2.4, -1.7, Math.sin(angle) * .8)
  ];
  const root = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 40, .022, 6, false),
    new THREE.MeshBasicMaterial({ color: 0x5cf2b0, transparent: true, opacity: .7 })
  );
  rootsGroup.add(root);
}
rootsGroup.visible = false;

// DNA helix
const helixGroup = new THREE.Group(); scene.add(helixGroup);
scenes.helix = { group: helixGroup };
const helixMat = new THREE.MeshPhysicalMaterial({ color: 0xb6f4db, metalness: .2, roughness: .1, transmission: .58, thickness: .5, clearcoat: 1 });
for (let strand = 0; strand < 2; strand++) {
  const pts = [];
  for (let i = 0; i <= 180; i++) {
    const t = i / 180 * Math.PI * 10;
    const side = strand ? 1 : -1;
    pts.push(new THREE.Vector3(side * .45 * Math.cos(t), -2 + i / 180 * 5.6, side * .45 * Math.sin(t)));
  }
  helixGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, .02, 7, false), helixMat));
}
for (let i = 0; i < 36; i++) {
  const t = i / 36 * Math.PI * 10;
  const a = new THREE.Vector3(-.45 * Math.cos(t), -2 + i / 36 * 5.6, -.45 * Math.sin(t));
  const b = new THREE.Vector3(.45 * Math.cos(t), -2 + i / 36 * 5.6, .45 * Math.sin(t));
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, a.distanceTo(b), 6), new THREE.MeshBasicMaterial({ color: i % 6 === 0 ? 0xff7a66 : 0x5cf2b0, transparent: true, opacity: .8 }));
  bar.position.copy(a).add(b).multiplyScalar(.5);
  bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  helixGroup.add(bar);
}
helixGroup.visible = false;

// ============ CELL SCENE ============
const membraneGroup = new THREE.Group(); scene.add(membraneGroup);
scenes.cell = { group: membraneGroup };
for (let i = 0; i < 5; i++) {
  const pts = [];
  for (let j = 0; j <= 44; j++) {
    const u = j / 44 * Math.PI * 2;
    const v = i / 5 - .5;
    pts.push(new THREE.Vector3(Math.sin(u + v * 2) * 3, v * 8 + .5, Math.cos(u + v * 2) * 3));
  }
  membraneGroup.add(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .035, 6, false),
    new THREE.MeshPhysicalMaterial({ color: 0x4aa989, metalness: .2, roughness: .1, transmission: .45, thickness: .4, side: THREE.DoubleSide })
  ));
}
membraneGroup.visible = false;

// Organelles inside cell
const organellesGroup = new THREE.Group(); scene.add(organellesGroup);
scenes.organelles = { group: organellesGroup };
for (let i = 0; i < 8; i++) {
  const org = new THREE.Mesh(
    new THREE.IcosahedronGeometry(.15 + Math.random() * .1, 1),
    new THREE.MeshPhysicalMaterial({ color: 0x6fd9b8, metalness: .15, roughness: .15, transmission: .3, thickness: .2 })
  );
  org.position.set((Math.random() - .5) * 5, (Math.random() - .5) * 5, (Math.random() - .5) * 4);
  org.userData = { orig: org.position.clone(), floatOff: Math.random() * Math.PI * 2 };
  organellesGroup.add(org);
}
organellesGroup.visible = false;

// ============ TREE SCENE ============
const treeGroup = new THREE.Group(); scene.add(treeGroup);
scenes.tree = { group: treeGroup };
const barkMat = new THREE.MeshPhysicalMaterial({ color: 0x143426, metalness: .12, roughness: .42, transmission: .06, thickness: .4, clearcoat: .4 });
for (let i = 0; i < 5; i++) {
  const angle = i * Math.PI * 2 / 5;
  const pts = [new THREE.Vector3(0, -1.5, 0), new THREE.Vector3(Math.cos(angle) * .18, 1.4, Math.sin(angle) * .18), new THREE.Vector3(Math.cos(angle) * .26, 2.9, Math.sin(angle) * .26)];
  treeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, .13, 8, false), barkMat));
  const fruit = new THREE.Group(); treeGroup.add(fruit);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0x4aa989, metalness: .14, roughness: .08, transmission: .62, thickness: .34, clearcoat: 1, opacity: .72, transparent: true }));
  fruit.add(shell);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(.17, 16, 12), new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? 0xff7a66 : 0x5cf2b0, transparent: true, opacity: .6 }));
  fruit.add(glow);
  fruit.position.set(Math.cos(angle) * .32, 3.35, Math.sin(angle) * .32);
  fruit.userData = { open: false };
}
treeGroup.visible = false;

// ============ PHENOPREDICT SCENE ============
const ppGroup = new THREE.Group(); scene.add(ppGroup);
scenes.phenopredict = { group: ppGroup };
const soilMat = new THREE.MeshPhysicalMaterial({ color: 0x1b3a2e, metalness: .1, roughness: .5 });
for (let i = 0; i < 4; i++) {
  ppGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(3.2 - i * .4, 3.6 - i * .4, .35, 40), soilMat));
  ppGroup.children[ppGroup.children.length - 1].position.y = -2.1 + i * .32;
}

const ppLetters = 'ACGTACGTAGCTGACTGACGTCAG'.split('');
const dnaLetters = new THREE.Group(); ppGroup.add(dnaLetters);
ppLetters.forEach((ch, i) => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const cx = c.getContext('2d'); cx.fillStyle = '#5cf2b0'; cx.font = 'bold 42px Fraunces, serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(ch, 32, 32);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, opacity: 0 }));
  spr.scale.set(.14, .14, 1);
  spr.userData = { baseY: 1.6 + (i % 5) * .22, baseX: Math.sin(i) * 2.2, targetY: -1.9 };
  dnaLetters.add(spr);
});

const plant = new THREE.Group(); ppGroup.add(plant);
const stem = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, 1.6, 12), new THREE.MeshPhysicalMaterial({ color: 0x2d7a4b, roughness: .35 })); stem.position.y = -1.3; stem.scale.y = 0; plant.add(stem);
const leaves = [];
for (let i = 0; i < 6; i++) {
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 10), new THREE.MeshPhysicalMaterial({ color: 0x5cf2b0, roughness: .25, metalness: .05, clearcoat: .5 }));
  leaf.scale.set(1, .35, .55); leaf.position.set(Math.sin(i) * .35, -1.1 + i * .28, .15); leaf.scale.z = 0; leaf.userData = { leafY: leaf.position.y };
  leaves.push(leaf); plant.add(leaf);
}
const ring = new THREE.Mesh(new THREE.RingGeometry(.4, .52, 32), new THREE.MeshBasicMaterial({ color: 0xff7a66, transparent: true, opacity: 0 })); ring.rotation.x = -Math.PI / 2; ring.position.y = -1.1; ppGroup.add(ring);
const labelSprites = [];
['Height', 'Trait A', 'Trait B', 'Trait C'].forEach((t, i) => {
  const c = document.createElement('canvas'); c.width = 260; c.height = 70;
  const cx = c.getContext('2d'); cx.fillStyle = '#eef5f0'; cx.font = '22px Manrope, sans-serif'; cx.fillText(t, 10, 40); cx.fillStyle = '#5cf2b0'; cx.font = '14px Manrope'; cx.fillText('illustrative sample', 10, 62);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, opacity: 0 }));
  spr.scale.set(.52, .14, 1); spr.position.set(1.6, -1.0 + i * .28, .25); spr.userData = { targetY: spr.position.y };
  labelSprites.push(spr); ppGroup.add(spr);
});
ppGroup.visible = false;

// ============ GARUDA SCENE ============
const gdGroup = new THREE.Group(); scene.add(gdGroup);
scenes.garuda = { group: gdGroup };
const eagleHolder = new THREE.Mesh(new THREE.BoxGeometry(.6, .45, .9), new THREE.MeshPhysicalMaterial({ color: 0x2d4a3e, metalness: .3, roughness: .25, transmission: .15, thickness: .4 }));
eagleHolder.position.set(0, .4, -2); eagleHolder.userData = { type: 'placeholder-eagle' };
gdGroup.add(eagleHolder);
const gate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3, .12), new THREE.MeshPhysicalMaterial({ color: 0x3a8a6b, metalness: .2, roughness: .15, transmission: .3, thickness: .2, clearcoat: .5 }));
gate.position.set(0, .2, 1.5); gate.userData = { open: false }; gdGroup.add(gate);
const qrGrid = new THREE.Group(); gdGroup.add(qrGrid);
for (let i = 0; i < 16; i++) {
  const cell = new THREE.Mesh(new THREE.BoxGeometry(.11, .11, .02), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xff7a66 : 0x5cf2b0, transparent: true, opacity: 0 }));
  cell.position.set((i % 4 - 1.5) * .34, Math.floor(i / 4) * .24 - 0.36, 1.56); qrGrid.add(cell);
}
gdGroup.visible = false;

// ============ SHERLOCK SCENE ============
const shGroup = new THREE.Group(); scene.add(shGroup);
scenes.sherlock = { group: shGroup };
for (let i = 0; i < 30; i++) {
  const shard = new THREE.Mesh(new THREE.IcosahedronGeometry(.18, 1), new THREE.MeshPhysicalMaterial({ color: 0x8fbfb3, metalness: .2, roughness: .1, transmission: .45, thickness: .2, flatShading: true }));
  shard.position.set((Math.random() - .5) * 6, (Math.random() - .5) * 5, (Math.random() - .5) * 4);
  shard.userData = { orig: shard.position.clone(), dest: new THREE.Vector3((Math.random() - .5) * 2, (Math.random() - 1.5) * 2, (Math.random() - 1.5) * 2), r: Math.random() * Math.PI * 2 };
  shGroup.add(shard);
}
const lens = new THREE.Mesh(new THREE.RingGeometry(.45, .62, 24), new THREE.MeshBasicMaterial({ color: 0xcfb57b, transparent: true, opacity: .35 })); lens.rotation.x = -Math.PI / 2; lens.position.y = .02; shGroup.add(lens);
shGroup.visible = false;

// ============ SKILLS SCENE ============
const skGroup = new THREE.Group(); scene.add(skGroup);
scenes.skills = { group: skGroup };
const nucleus = new THREE.Mesh(new THREE.IcosahedronGeometry(.25, 3), new THREE.MeshPhysicalMaterial({ color: 0x5cf2b0, metalness: .3, roughness: .1, emissive: 0x5cf2b0, emissiveIntensity: .4 }));
skGroup.add(nucleus);
const voxels = [];
for (let i = 0; i < 200; i++) {
  const v = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .16), new THREE.MeshBasicMaterial({ color: 0x5cf2b0, transparent: true, opacity: 0 }));
  v.position.set((Math.random() - .5) * 3, (Math.random() - .5) * 2.5, (Math.random() - .5) * 3);
  v.userData = { show: Math.random() > .7, t: 0, orig: v.position.clone() };
  skGroup.add(v); voxels.push(v);
}
const film = new THREE.Group(); skGroup.add(film);
for (let i = 0; i < 12; i++) {
  const fr = new THREE.Mesh(new THREE.BoxGeometry(.18, .3, .02), new THREE.MeshBasicMaterial({ color: 0xeeefea, transparent: true, opacity: .4 }));
  fr.position.set(0, -1.4 + i * .24, .2); film.add(fr);
}
skGroup.visible = false;

// ============ FINALE SCENE ============
const fnGroup = new THREE.Group(); scene.add(fnGroup);
scenes.finale = { group: fnGroup };
fnGroup.visible = false;

// Sound toggle
const soundToggle = document.querySelector('.sound-toggle');
let soundOn = false;
soundToggle.addEventListener('click', () => { soundOn = !soundOn; soundToggle.setAttribute('aria-pressed', String(soundOn)); soundToggle.textContent = soundOn ? 'SOUND ON' : 'SOUND OFF'; });

// WebGL fallback check
try {
  const webglOk = !!canvas.getContext('webgl') || !!canvas.getContext('webgl2');
  if (!webglOk) {
    document.querySelector('#no-webgl')?.classList?.remove?.('none') || (() => {})();
    const fb = document.querySelector('#no-webgl'); if (fb) fb.style.display = 'flex';
    canvas.style.display = 'none';
  }
} catch (_e) {}

const copyBtn = document.querySelector('.copy-btn');
const copyHint = document.querySelector('#copy-hint');
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    await navigator.clipboard.writeText('sanhith.m007@gmail.com');
    copyHint.style.display = 'inline';
    setTimeout(() => { copyHint.style.display = 'none'; }, 1500);
  });
}

function animate() {
  requestAnimationFrame(animate);
  const time = clock.getElapsedTime();
  const dt = Math.min(clock.getDelta(), .05);
  scrollDamped += (scrollTarget - scrollDamped) * (reducedMotion ? 1 : .045);

  // Scene progress based on scroll (6 sections mapped across scroll)
  const sectionProgress = (() => {
    const s = scrollDamped * 6;
    return { section: Math.floor(s), local: s % 1 };
  })();

  // Determine which scene is active based on scroll
  // Map scroll ranges: 0-1 seed, 1-2 cell, 2-3 tree, 3-4 phenopredict, 4-5 garuda/sherlock, 5-6 skills/finale
  const sp = sectionProgress;
  let activeKey = 'seed';
  if (sp.section >= 5 || sp.local > .5 && sp.section === 4) activeKey = 'finale';
  else if (sp.section >= 4) activeKey = 'skills';
  else if (sp.section >= 3.5) activeKey = 'sherlock';
  else if (sp.section >= 2.5) activeKey = 'garuda';
  else if (sp.section >= 1.5) activeKey = 'phenopredict';
  else if (sp.section >= .5) activeKey = 'tree';
  else if (sp.section > 0) activeKey = 'cell';

  // Hide all, show active
  Object.values(scenes).forEach(s => { s.group.visible = false; });
  scenes[activeKey].group.visible = true;

  // Camera follows single spline - never cuts
  const progress = scrollDamped;
  const camY = -2 + progress * 4;
  const camZ = 10 - progress * 2.5;
  camera.position.x = Math.sin(progress * Math.PI) * 1.5;
  camera.position.y = camY;
  camera.position.z = camZ;
  camera.lookAt(0, camY - 1, 0);

  // Seed scene animation
  if (activeKey === 'seed' || activeKey === 'cell') {
    const seedProg = activeKey === 'seed' ? (1 - sp.local) : Math.min(1, sp.local * 2);
    seedGroup.scale.setScalar(1 + Math.sin(time * 2.2) * .025);
    seedGroup.rotation.y = time * .06 + progress * 1.5;
    coreGlow.material.opacity = .3 + Math.sin(time * 3) * .1;
    rootsGroup.visible = progress > .15;
    helixGroup.visible = progress > .25 && progress < .85;
    if (rootsGroup.visible) {
      rootsGroup.rotation.y = time * .05;
    }
  }

  // Cell membrane wobble
  if (activeKey === 'cell') {
    const cellProg = Math.min(1, (progress - .5) * 2);
    membraneGroup.visible = cellProg > .05;
    organellesGroup.visible = cellProg > .1;
    membraneGroup.children.forEach((m, i) => {
      m.scale.setScalar(1 + Math.sin(time * 1.5 + i) * .04);
      m.rotation.y = time * .03 + i * .2;
    });
    organellesGroup.children.forEach((o) => {
      o.position.y = o.userData.orig.y + Math.sin(time * 2 + o.userData.floatOff) * .15;
      o.rotation.x = time * .2;
      o.rotation.y = time * .15;
    });
  }

  // Tree scene
  if (activeKey === 'tree') {
    treeGroup.visible = true;
    treeGroup.rotation.y = time * .04 + progress * .5;
  }

  // PhenoPredict
  if (activeKey === 'phenopredict') {
    const ppProg = Math.min(1, (progress - 1.5) * 2);
    ppGroup.visible = ppProg > .02;
    ppGroup.rotation.y = ppProg * 1.2;
    dnaLetters.children.forEach((s, i) => {
      s.material.opacity = THREE.MathUtils.lerp(0, .92, ppProg);
      s.position.y = THREE.MathUtils.lerp(s.userData.baseY, s.userData.targetY, ppProg);
      s.position.x = s.userData.baseX + Math.sin(time * 2 + i) * .12 * ppProg;
    });
    stem.scale.y = THREE.MathUtils.lerp(0, 1, ppProg * 1.1);
    stem.position.y = -1.3 + (stem.scale.y * .8);
    leaves.forEach((leaf, i) => {
      const g = Math.max(0, Math.min(1, (ppProg - i * .12) * 1.4));
      leaf.scale.z = THREE.MathUtils.lerp(0, .55, g);
      leaf.position.y = THREE.MathUtils.lerp(-1.1 + i * .28, leaf.userData.leafY, g);
      leaf.material.opacity = g;
    });
    ring.material.opacity = THREE.MathUtils.lerp(0, .55, ppProg * 1.4);
    ring.position.y = THREE.MathUtils.lerp(-1.1, -.9 + Math.sin(time * 4) * .06, ppProg * 1.4);
    labelSprites.forEach((s, i) => {
      const g = Math.max(0, Math.min(1, (ppProg - .35 - i * .08) * 1.6));
      s.material.opacity = g;
      s.position.y = THREE.MathUtils.lerp(s.userData.targetY - .4, s.userData.targetY, g);
    });
  }

  // Garuda
  if (activeKey === 'garuda') {
    const gdProg = Math.min(1, (progress - 2.5) * 2);
    gdGroup.visible = gdProg > .02;
    eagleHolder.position.y = .4 + Math.sin(time * 2) * .03;
    eagleHolder.rotation.z = gdProg * .4;
    if (gdProg > .4) gate.rotation.y = THREE.MathUtils.lerp(0, Math.PI / 2, (gdProg - .4) / .6);
    qrGrid.children.forEach((c, i) => { c.material.opacity = gdProg > .5 ? (i % 2 ? .7 : .3) : 0; });
  }

  // Sherlock
  if (activeKey === 'sherlock') {
    const shProg = Math.min(1, (progress - 3.5) * 2);
    shGroup.visible = shProg > .02;
    shGroup.children.forEach((s, i) => {
      if (s.userData.orig) {
        const g = Math.min(1, (shProg - i * .015) * 1.5);
        s.position.lerpVectors(s.userData.orig, s.userData.dest, g);
        s.rotation.y = time + s.userData.r + g;
        s.material.opacity = THREE.MathUtils.lerp(.4, 1, g);
      }
    });
    lens.material.opacity = THREE.MathUtils.lerp(0, .35, shProg);
  }

  // Skills
  if (activeKey === 'skills') {
    const skProg = Math.min(1, (progress - 4.5) * 2);
    skGroup.visible = skProg > .02;
    nucleus.material.emissiveIntensity = .4 + Math.sin(time * 2) * .2;
    nucleus.rotation.y = time * .1;
    voxels.forEach((v, i) => {
      const g = Math.min(1, (skProg - i * .003) * 1.3);
      v.material.opacity = v.userData.show ? THREE.MathUtils.lerp(0, .65, g) : 0;
      v.position.y = v.userData.show ? -1.2 + g * 1.2 : (Math.random() - .5) * 2.5;
    });
    film.children.forEach((f, i) => { f.material.opacity = THREE.MathUtils.lerp(0, .5, skProg - i * .04); f.rotation.x = time * .2 + i; });
  }

  // Finale
  if (activeKey === 'finale') {
    const fnProg = Math.min(1, (progress - 5.5) * 2);
    fnGroup.visible = fnProg > .02;
    pollen.forEach((p, i) => {
      p.position.add(p.userData.v); p.userData.life -= .015; p.material.opacity = p.userData.life;
      p.scale.setScalar(p.userData.life);
      if (p.userData.life <= 0) { fnGroup.remove(p); pollen.splice(i, 1); }
    });
  }

  // Particle swarm morphing
  const position = geometry.attributes.position.array;
  cursorWorld.set(cursor.x * 3.2, cursor.y * 2.1, 0);
  const targetY = activeKey === 'seed' ? .5 : activeKey === 'cell' ? 1 : activeKey === 'tree' ? 2 : activeKey === 'phenopredict' ? -1 : activeKey === 'garuda' ? -2 : activeKey === 'sherlock' ? -3 : activeKey === 'skills' ? -4 : -5;
  
  for (let i = 0; i < swarmCount; i++) {
    const o = i * 3;
    const tx = swarmTargets[o] + Math.sin(time + i) * .02;
    const ty = swarmTargets[o + 1] + Math.cos(time * .8 + i) * .02;
    const tz = swarmTargets[o + 2];
    const dx = tx - cursorWorld.x, dy = ty - cursorWorld.y, d2 = dx * dx + dy * dy;
    const repel = Math.max(0, 1 - d2 / 1.3) * .16;
    const ease = reducedMotion ? 1 : .035;
    position[o] += (tx + (dx / (Math.sqrt(d2) || 1)) * repel - position[o]) * ease;
    position[o + 1] += (ty + (dy / (Math.sqrt(d2) || 1)) * repel - position[o + 1]) * ease;
    position[o + 2] += (tz - position[o + 2]) * ease;
  }
  geometry.attributes.position.needsUpdate = true;
  renderer.render(scene, camera);
}

animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
  renderer.setSize(innerWidth, innerHeight);
  updateScroll();
});


const pollen = [];
const likeBtn = document.querySelector('.like-btn');
const likeCount = document.querySelector('#like-count');
if (likeBtn && likeCount) {
  let liked = localStorage.getItem('sanhith_liked') === '1';
  let count = parseInt(localStorage.getItem('sanhith_count') || '0', 10) || 0;
  likeCount.textContent = String(count);
  if (liked) likeBtn.classList.add('liked');
  likeBtn.addEventListener('click', () => {
    if (liked) return;
    liked = true; count++;
    localStorage.setItem('sanhith_liked', '1'); localStorage.setItem('sanhith_count', String(count));
    likeCount.textContent = String(count); likeBtn.classList.add('liked');
    for (let i = 0; i < 25; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 6), new THREE.MeshBasicMaterial({ color: 0x5cf2b0 }));
      p.position.copy(camera.position).add(new THREE.Vector3((Math.random() - 1) * .5, (Math.random() - 1) * .5, -2));
      p.userData = { v: new THREE.Vector3((Math.random() - 1) * .04, (Math.random() - 1) * .04, (Math.random() - 1) * .04), life: 1 };
      fnGroup.add(p); pollen.push(p);
    }
  });
}

