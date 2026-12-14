import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';

const canvas = document.querySelector('#world');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ba0a5);
scene.fog = new THREE.FogExp2(0x9ba0a5, 0.0028);

const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 1400);
camera.position.set(112, 76, 132);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 17, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 12;
controls.maxDistance = 330;
controls.maxPolarAngle = Math.PI * 0.49;

// First-person exploration controls. Orbit mode remains available at any time.
const walkControls = new PointerLockControls(camera, renderer.domElement);
let walkMode = false;
const isTouchDevice = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
let touchLookPointer = null;
let lastLookX = 0, lastLookY = 0;
let joystickPointer = null;
let joystickX = 0, joystickY = 0;
const walkSpeed = 18;
const walkBounds = {
  castle: { minX: -190, maxX: 190, minZ: -190, maxZ: 125 },
  hall: { minX: -20, maxX: 20, minZ: -41, maxZ: 41 },
  library: { minX: -18, maxX: 18, minZ: -25, maxZ: 24 },
  classroom: { minX: -18, maxX: 18, minZ: -22, maxZ: 21 },
  astronomy: { minX: -16, maxX: 16, minZ: -17, maxZ: 16 }
};

scene.add(new THREE.HemisphereLight(0xcbd8ed, 0x35302a, 1.7));
const sun = new THREE.DirectionalLight(0xffdfb0, 3.2);
sun.position.set(-90, 150, 80);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -180; sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
scene.add(sun);

const exterior = new THREE.Group();
const castleArchitecture = new THREE.Group();
exterior.add(castleArchitecture);
const interior = new THREE.Group();
scene.add(exterior, interior);
interior.visible = false;
const materials = {
  stone: new THREE.MeshStandardMaterial({ color: 0x77716b, roughness: .92 }),
  stoneLight: new THREE.MeshStandardMaterial({ color: 0x9a9081, roughness: .9 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x343943, roughness: .82 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x282a31, roughness: .95 }),
  grass: new THREE.MeshStandardMaterial({ color: 0x3e5144, roughness: 1 }),
  path: new THREE.MeshStandardMaterial({ color: 0x77736d, roughness: 1 }),
  water: new THREE.MeshStandardMaterial({ color: 0x263d4a, roughness: .24, metalness: .24 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xc6a15e, metalness: .68, roughness: .32 }),
  window: new THREE.MeshStandardMaterial({ color: 0xe4ad62, emissive: 0x9c5c23, emissiveIntensity: 1.2 })
};

function addMesh(parent, geometry, material, position, scale, cast = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  mesh.castShadow = cast; mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function box(parent, position, size, material = materials.stone) {
  return addMesh(parent, new THREE.BoxGeometry(...size), material, position);
}
function tower(parent, x, z, radius, height, y = 0) {
  const shaft = addMesh(parent, new THREE.CylinderGeometry(radius, radius * 1.12, height, 10), materials.stoneLight, [x, y + height / 2, z]);
  const roof = addMesh(parent, new THREE.ConeGeometry(radius * 1.42, height * .34, 10), materials.roof, [x, y + height * 1.17, z]);
  roof.rotation.y = Math.PI / 10;
  const band = addMesh(parent, new THREE.CylinderGeometry(radius * 1.03, radius * 1.03, .55, 10), materials.dark, [x, y + height * .76, z]);
  return [shaft, roof, band];
}
function building(parent, x, z, w, d, h, opts = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  box(g, [0, h / 2, 0], [w, h, d], opts.material || materials.stone);
  box(g, [0, h + .35, 0], [w + 1.5, .7, d + 1.5], materials.stoneLight);
  const roof = addMesh(g, new THREE.ConeGeometry(Math.max(w, d) * .72, h * .34, 4), materials.roof, [0, h + h * .18, 0]);
  roof.rotation.y = Math.PI / 4;
  for (let side = -1; side <= 1; side += 2) {
    for (let i = -1; i <= 1; i++) {
      const win = box(g, [i * w * .29, h * .58, side * (d / 2 + .035)], [.9, 2.3, .12], materials.window);
    }
  }
  if (opts.towers) {
    tower(g, -w * .42, -d * .42, 2.2, h * 1.05, h * .65);
    tower(g, w * .42, -d * .42, 2.2, h * .92, h * .65);
    tower(g, -w * .42, d * .42, 1.9, h * .85, h * .65);
    tower(g, w * .42, d * .42, 2.4, h * 1.1, h * .65);
  }
  return g;
}

// Grounds and distant landscape
const ground = addMesh(exterior, new THREE.PlaneGeometry(900, 900), materials.grass, [0, -.8, 0], [1, 1, 1], false);
ground.rotation.x = -Math.PI / 2;
const lake = addMesh(exterior, new THREE.CircleGeometry(76, 72), materials.water, [-145, -.35, 65], [1.25, 1, .76], false);
lake.rotation.x = -Math.PI / 2;
const path = box(exterior, [0, -.25, 62], [18, .25, 100], materials.path);
path.rotation.y = .12;

// Castle base, keep, wings and clustered towers
box(exterior, [0, 3, 0], [84, 6, 65], materials.dark);
building(castleArchitecture, 0, 0, 42, 34, 48, { towers: true });
building(castleArchitecture, -42, 8, 25, 30, 31, { towers: true });
building(castleArchitecture, 43, 5, 27, 31, 35, { towers: true });
building(castleArchitecture, -12, -34, 30, 22, 27, { towers: true });
building(castleArchitecture, 25, -33, 27, 23, 30, { towers: true });
tower(castleArchitecture, 0, 0, 6, 78, 48);
tower(castleArchitecture, -20, 2, 4.4, 57, 30);
tower(castleArchitecture, 20, 2, 4.8, 63, 34);
tower(castleArchitecture, 0, -26, 3.8, 48, 25);
tower(castleArchitecture, 58, -8, 3.5, 48, 20);
tower(castleArchitecture, -57, -8, 3.5, 48, 20);

// Courtyard walls and entrance gate
box(exterior, [-58, 7, 48], [3, 14, 54], materials.stone);
box(exterior, [58, 7, 48], [3, 14, 54], materials.stone);
box(exterior, [0, 15, 74], [119, 30, 3], materials.stone);
box(exterior, [-9, 15, 74], [13, 32, 5], materials.stone);
box(exterior, [9, 15, 74], [13, 32, 5], materials.stone);
tower(castleArchitecture, -9, 74, 5, 25, 30);
tower(castleArchitecture, 9, 74, 5, 25, 30);

// Small surrounding structures, trees and lanterns
for (let i = 0; i < 32; i++) {
  const angle = i * 2.399;
  const radius = 100 + (i % 5) * 13;
  const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.7, 1.1, 9, 7), materials.dark);
  trunk.position.set(x, 4.5, z); trunk.castShadow = true; exterior.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(5 + (i % 3), 1), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x34483d : 0x425344, roughness: 1 }));
  crown.position.set(x, 11, z); crown.castShadow = true; exterior.add(crown);
}
building(exterior, -105, -42, 17, 15, 13);
building(exterior, 103, 30, 19, 17, 14);
building(exterior, -82, 95, 14, 13, 11);

// Interactive portal marker at the main entrance
const portal = new THREE.Mesh(new THREE.TorusGeometry(5.4, .22, 12, 48), materials.gold);
portal.position.set(0, 9, 76); portal.rotation.y = Math.PI; portal.userData.action = 'hall'; exterior.add(portal);
const portalLight = new THREE.PointLight(0xd7ae67, 26, 30);
portalLight.position.set(0, 10, 77); exterior.add(portalLight);

// Great Hall interior
const hall = new THREE.Group(); interior.add(hall);
const hallStone = new THREE.MeshStandardMaterial({ color: 0x625c55, roughness: .9 });
const hallFloor = new THREE.MeshStandardMaterial({ color: 0x393a3d, roughness: .58 });
box(hall, [0, -.5, 0], [46, 1, 92], hallFloor);
box(hall, [-23, 13, 0], [1.2, 27, 92], hallStone);
box(hall, [23, 13, 0], [1.2, 27, 92], hallStone);
box(hall, [0, 13, -46], [46, 27, 1.2], hallStone);
box(hall, [0, 27, 0], [46, 1, 92], materials.dark);
for (const x of [-22.25, 22.25]) {
  for (let z = -34; z <= 34; z += 17) {
    box(hall, [x, 15, z], [1, 15, 3.4], materials.window);
    box(hall, [x * 1.005, 15, z], [1.5, .45, 4.2], materials.gold);
  }
}
for (const z of [-31, -10, 10, 31]) {
  for (const x of [-16, 16]) {
    box(hall, [x, 13, z], [2.5, 26, 2.5], materials.stoneLight);
    tower(hall, x, z, 1.7, 4, 26);
  }
}
for (const z of [-25, -8, 9, 26]) {
  box(hall, [-9, 1.3, z], [4.2, 1.1, 12], materials.stoneLight);
  box(hall, [9, 1.3, z], [4.2, 1.1, 12], materials.stoneLight);
  for (const x of [-9, 9]) {
    for (const dz of [-4, 4]) {
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(.13, .16, 1.1, 8), materials.gold);
      candle.position.set(x + (Math.random() - .5) * .7, 2.4, z + dz); hall.add(candle);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffc66b }));
      flame.position.set(candle.position.x, 3.05, candle.position.z); hall.add(flame);
      const glow = new THREE.PointLight(0xffbd69, 2.5, 9); glow.position.copy(flame.position); hall.add(glow);
    }
  }
}
for (let z = -30; z <= 30; z += 15) {
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 8, 6), materials.gold);
  chain.position.set(0, 22, z); hall.add(chain);
  const chandelier = new THREE.Mesh(new THREE.TorusGeometry(2.3, .18, 8, 24), materials.gold);
  chandelier.position.set(0, 17.8, z); chandelier.rotation.x = Math.PI / 2; hall.add(chandelier);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const flame = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffc16c }));
    flame.position.set(Math.cos(a) * 2.3, 17.8, z + Math.sin(a) * 2.3); hall.add(flame);
  }
}
const returnDoor = box(hall, [0, 5, 44.8], [9, 10, .8], materials.gold);
returnDoor.userData.action = 'castle';
const hallLight = new THREE.PointLight(0xffc77b, 24, 75); hallLight.position.set(0, 18, 0); hall.add(hallLight);

// Additional explorable interiors: library, potions classroom and astronomy tower.
const library = new THREE.Group(); interior.add(library);
const classroom = new THREE.Group(); interior.add(classroom);
const astronomy = new THREE.Group(); interior.add(astronomy);
const interiorScenes = { hall, library, classroom, astronomy };
function roomShell(parent, width, depth, height, floorMat = hallFloor) {
  box(parent, [0, -.5, 0], [width, 1, depth], floorMat);
  box(parent, [-width/2, height/2, 0], [1.2, height, depth], hallStone);
  box(parent, [width/2, height/2, 0], [1.2, height, depth], hallStone);
  box(parent, [0, height/2, -depth/2], [width, height, 1.2], hallStone);
  box(parent, [0, height, 0], [width, 1, depth], materials.dark);
  for (const x of [-width/2+1.1,width/2-1.1]) {
    for (let z=-depth/2+7;z<depth/2;z+=12) {
      box(parent,[x,height*.58,z],[.18,4,.12],materials.gold);
      box(parent,[x,height*.58,z],[.3,3.2,.18],materials.window);
    }
  }
}
roomShell(library,42,58,19);
for (const x of [-15,-5,5,15]) {
  for (const z of [-19,-7,5,17]) {
    box(library,[x,5,z],[3.4,10,1.2],materials.dark);
    for(let y=1.8;y<9;y+=2.1) box(library,[x,y,z+.66],[3.25,.12,1.25],materials.stoneLight);
    for(let j=0;j<8;j++) {
      const book = new THREE.Mesh(new THREE.BoxGeometry(.28,.9,.8),new THREE.MeshStandardMaterial({color:[0x75433b,0x46566b,0x9b7947,0x425847][j%4],roughness:.8}));
      book.position.set(x-1.25+j*.35,2.35,z+.55); library.add(book);
    }
  }
}
box(library,[0,1.2,25],[9,2.4,3],materials.stoneLight);
for(const x of [-3,0,3]) {
 const candle=new THREE.Mesh(new THREE.CylinderGeometry(.1,.12,.9,8),materials.gold); candle.position.set(x,2.9,25); library.add(candle);
 const flame=new THREE.PointLight(0xffc47a,1.5,8); flame.position.set(x,3.6,25); library.add(flame);
}
roomShell(classroom,42,54,18);
for(let z=-17;z<=15;z+=8) for(let x of [-12,0,12]) {
 box(classroom,[x,1.1,z],[7,1.2,4],materials.stoneLight);
 box(classroom,[x,2.1,z+1.6],[.8,1.2,.8],materials.dark);
}
box(classroom,[0,1.2,-22],[12,2.4,3],materials.dark);
const cauldronMat=new THREE.MeshStandardMaterial({color:0x222a30,metalness:.7,roughness:.3});
for(let x of [-14,-7,0,7,14]) {
 const pot=new THREE.Mesh(new THREE.SphereGeometry(1.35,16,12),cauldronMat); pot.scale.y=.7; pot.position.set(x,2.8,5); classroom.add(pot);
 const brew=new THREE.Mesh(new THREE.CircleGeometry(.9,20),new THREE.MeshBasicMaterial({color:0x63a58a})); brew.rotation.x=-Math.PI/2; brew.position.set(x,3.65,5); classroom.add(brew);
 const glow=new THREE.PointLight(0x65b99b,1.1,6); glow.position.set(x,4.2,5); classroom.add(glow);
}
roomShell(astronomy,38,42,16);
const dome=new THREE.Mesh(new THREE.SphereGeometry(18,32,16,0,Math.PI*2,0,Math.PI/2),materials.roof);
dome.position.y=16; astronomy.add(dome);
const telescopeMat=new THREE.MeshStandardMaterial({color:0xb08b53,metalness:.72,roughness:.28});
for(const [x,z] of [[-10,-8],[10,-8],[-10,9],[10,9]]) {
 const tripod=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,4,8),materials.dark); tripod.position.set(x,2,z); astronomy.add(tripod);
 const scope=new THREE.Mesh(new THREE.CylinderGeometry(.38,.55,5,12),telescopeMat); scope.position.set(x,4.4,z); scope.rotation.z=-.5; astronomy.add(scope);
}
const starMat=new THREE.MeshBasicMaterial({color:0xe8d7a8});
for(let i=0;i<90;i++) {
 const star=new THREE.Mesh(new THREE.SphereGeometry(.11+(i%3)*.04,6,6),starMat);
 const a=i*2.399, rr=8+(i%7)*1.1;
 star.position.set(Math.cos(a)*rr,10+(i%5)*1.2,Math.sin(a)*rr); astronomy.add(star);
}




// --- Architectural detail pass: buttresses, facade rhythm, battlements and grounds ---
const detailStone = new THREE.MeshStandardMaterial({ color: 0xaaa091, roughness: .88 });
const deepStone = new THREE.MeshStandardMaterial({ color: 0x4c4b4b, roughness: .95 });
const roofAccent = new THREE.MeshStandardMaterial({ color: 0x252b35, roughness: .78 });
const glassWarm = new THREE.MeshStandardMaterial({ color: 0xffc878, emissive: 0xc47b35, emissiveIntensity: .72, roughness: .35, side: THREE.DoubleSide });
const stoneArch = new THREE.MeshStandardMaterial({ color: 0x8e8579, roughness: .9 });

function facadeWindow(parent, x, y, z, facing = 'front', scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  if (facing === 'side') group.rotation.y = Math.PI / 2;
  const w = .92 * scale, h = 2.15 * scale;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassWarm);
  pane.position.z = .045; group.add(pane);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + .32 * scale, .16 * scale, .18 * scale), detailStone);
  frame.position.y = h / 2; group.add(frame);
  const sill = frame.clone(); sill.position.y = -h / 2; group.add(sill);
  const jambA = new THREE.Mesh(new THREE.BoxGeometry(.15 * scale, h, .18 * scale), detailStone);
  jambA.position.x = -w / 2; group.add(jambA);
  const jambB = jambA.clone(); jambB.position.x = w / 2; group.add(jambB);
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(.075 * scale, h, .2 * scale), deepStone);
  group.add(mullion);
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(w, .075 * scale, .2 * scale), deepStone);
  group.add(crossbar);
  parent.add(group);
}
function buttress(parent, x, z, height, side = 1) {
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.25, height * .58, 1.5), stoneArch);
  lower.position.set(x, height * .29, z); parent.add(lower);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(.78, height * .32, 1.12), detailStone);
  upper.position.set(x + side * .22, height * .73, z); upper.rotation.z = side * -.13; parent.add(upper);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, .5, 1.8), deepStone);
  cap.position.set(x, height * .91, z); parent.add(cap);
}
function crenellatedRoofline(parent, x, y, z, width, depth, step = 3.2) {
  for (let px = -width / 2; px <= width / 2; px += step) {
    box(parent, [x + px, y + .75, z - depth / 2], [.95, 1.5, .9], detailStone);
    box(parent, [x + px, y + .75, z + depth / 2], [.95, 1.5, .9], detailStone);
  }
  for (let pz = -depth / 2; pz <= depth / 2; pz += step) {
    box(parent, [x - width / 2, y + .75, z + pz], [.9, 1.5, .95], detailStone);
    box(parent, [x + width / 2, y + .75, z + pz], [.9, 1.5, .95], detailStone);
  }
}
function spire(parent, x, y, z, height, radius = 1.4) {
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * .72, radius, height * .7, 8), detailStone);
  shaft.position.set(x, y + height * .35, z); parent.add(shaft);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.35, height * .42, 8), roofAccent);
  cap.position.set(x, y + height * .91, z); parent.add(cap);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 8), materials.gold);
  finial.position.set(x, y + height * 1.13, z); parent.add(finial);
}
function lampPost(parent, x, z) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.13, .2, 3.8, 8), materials.dark);
  post.position.set(x, 1.9, z); parent.add(post);
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(.85, 1.05, .85), materials.gold);
  lantern.position.set(x, 4.15, z); parent.add(lantern);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(.55, .72, .55), glassWarm);
  glow.position.set(x, 4.15, z); parent.add(glow);
  const light = new THREE.PointLight(0xffbd73, 2.1, 15); light.position.set(x, 4.2, z); parent.add(light);
}
function makeBridge(parent) {
  const bridge = new THREE.Group(); bridge.position.set(-91, 0, 28); parent.add(bridge);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(43, 1.4, 8), stoneArch);
  deck.position.y = 8; bridge.add(deck);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(43, 1.25, .7), detailStone);
    rail.position.set(0, 10, side * 3.7); bridge.add(rail);
    for (let x = -20; x <= 20; x += 5) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(.7, 2.4, .85), detailStone);
      post.position.set(x, 9.6, side * 3.7); bridge.add(post);
    }
  }
  for (let x of [-18, -9, 0, 9, 18]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.1, .42, 8, 20, Math.PI), stoneArch);
    arch.position.set(x, 2.1, 0); arch.rotation.z = Math.PI; bridge.add(arch);
  }
}
function addCourtyardDetails(parent) {
  // Flagstones and a central fountain give the forecourt a readable human scale.
  for (let x = -43; x <= 43; x += 8) {
    for (let z = 34; z <= 65; z += 7) {
      const tile = new THREE.Mesh(new THREE.BoxGeometry(7.65, .12, 6.65), (Math.abs(x / 8 + z / 7) % 2 < 1) ? materials.path : deepStone);
      tile.position.set(x, .08, z); parent.add(tile);
    }
  }
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 6.1, 1.1, 12), stoneArch);
  basin.position.set(0, .75, 48); parent.add(basin);
  const waterBowl = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, .12, 24), materials.water);
  waterBowl.position.set(0, 1.34, 48); parent.add(waterBowl);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(.5, .8, 4, 8), detailStone);
  column.position.set(0, 3.8, 48); parent.add(column);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 12), materials.gold);
  orb.position.set(0, 6.1, 48); parent.add(orb);
}
function addGroundRidges(parent) {
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x303d3b, roughness: 1 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI * 2 / 12;
    const r = 260 + (i % 3) * 26;
    const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(48 + (i % 4) * 12, 1), hillMat);
    hill.position.set(Math.cos(a) * r, -5, Math.sin(a) * r);
    hill.scale.set(1.8, .52 + (i % 3) * .12, 1.1);
    parent.add(hill);
  }
}
function addFacadePass() {
  // Tall lancet windows, pilasters and roofline crenellations on the central keep.
  for (const z of [-17.2, 17.2]) {
    for (let x = -17; x <= 17; x += 5.7) {
      for (let y = 9; y <= 39; y += 9.5) facadeWindow(exterior, x, y, z, 'front', y > 30 ? .82 : 1);
    }
    for (let x = -19; x <= 19; x += 9.5) buttress(exterior, x, z * 1.03, 42, z > 0 ? 1 : -1);
  }
  crenellatedRoofline(exterior, 0, 48, 0, 43, 35, 3.5);
  for (const [x,z,h,r] of [[-42,8,58,2.1],[43,5,62,2.2],[-12,-34,50,1.8],[25,-33,54,1.9]]) {
    spire(exterior, x, h, z, 17, r);
  }
  for (const x of [-55,-43,-31,31,43,55]) {
    facadeWindow(exterior, x, 17, 23, 'front', .9);
    facadeWindow(exterior, x, 25, 23, 'front', .72);
  }
}
// Castle facades are supplied by the Blender asset; avoid layering the old box-based facade pass.
addCourtyardDetails(exterior);
addGroundRidges(exterior);
makeBridge(exterior);
for (const [x,z] of [[-35,79],[-22,82],[22,82],[35,79],[-70,38],[-70,62],[70,38],[70,62]]) lampPost(exterior,x,z);

// A more forgiving entrance target: the portal is backed by a visible stone arch.
const entranceArch = new THREE.Group(); entranceArch.position.set(0, 0, 76); exterior.add(entranceArch);
for (const x of [-7,7]) {
  const pier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 18, 2.2), detailStone);
  pier.position.set(x, 9, 0); entranceArch.add(pier);
}
const archTop = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2.1, 2.5), detailStone);
archTop.position.set(0, 18.1, 0); entranceArch.add(archTop);
for (let i=0;i<5;i++) {
  const crest = new THREE.Mesh(new THREE.BoxGeometry(1.6,.65,2.6), materials.gold);
  crest.position.set(-5.5+i*2.75,19.45,0); entranceArch.add(crest);
}


const libraryExit = box(library,[0,5,27.8],[7,10,.8],materials.gold); libraryExit.userData.action='castle';
const classroomExit = box(classroom,[0,5,25.8],[7,10,.8],materials.gold); classroomExit.userData.action='castle';
const astronomyExit = box(astronomy,[0,5,19.8],[7,10,.8],materials.gold); astronomyExit.userData.action='castle';

// Blender-authored castle asset (generated in CI and exported as glTF).
// The surrounding terrain, lake, bridge and navigation remain native Three.js.
const castleAssetLoader = new GLTFLoader();
castleAssetLoader.load('./assets/hogwarts-castle.glb', (gltf) => {
  castleArchitecture.clear();
  // Blender source geometry is authored Y-up; glTF's Blender export conversion leaves it Z-up.
  // Rotate the imported root into Three.js Y-up so walls, towers and spires stand vertically.
  gltf.scene.rotation.x = -Math.PI / 2;
  castleArchitecture.add(gltf.scene);
  gltf.scene.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
      if (object.material) {
        object.material.envMapIntensity = 0.8;
      }
    }
  });
}, undefined, (error) => {
  console.warn('Blender castle asset unavailable; using procedural fallback.', error);
});

// Raycast selection and navigation
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let currentPlace = 'castle';
function setPlace(place) {
  currentPlace = place;
  const isOutside = place === 'castle';
  exterior.visible = isOutside;
  interior.visible = !isOutside;
  Object.entries(interiorScenes).forEach(([key, group]) => { group.visible = key === place; });
  const names = { castle:'城堡全景', hall:'大礼堂', library:'图书馆', classroom:'魔药教室', astronomy:'天文塔' };
  const descriptions = {
    castle:'古老的石墙在暮色中静静伫立。',
    hall:'烛光悬浮在高耸的拱顶之下，长桌静候来客。',
    library:'高耸的书架之间，尘封的知识等待被重新发现。',
    classroom:'坩埚与药剂瓶在昏黄灯火中泛着微光。',
    astronomy:'抬头仰望穹顶，星辰仿佛触手可及。'
  };
  document.querySelector('#scene-name').textContent = names[place] || names.castle;
  document.querySelector('#location-title').textContent = '霍格沃茨 · ' + (names[place] || names.castle);
  document.querySelector('#location-description').textContent = descriptions[place] || descriptions.castle;
  document.querySelector('#intro').style.display = 'none';
  if (walkMode) {
    const starts = { castle: [0, 1.7, 112], hall: [0, 1.7, 35], library: [0, 1.7, 15], classroom: [0, 1.7, 13], astronomy: [0, 1.7, 9] };
    camera.position.set(...starts[place]);
    camera.rotation.set(0, isOutside ? 0 : Math.PI, 0);
  } else {
    if (!isOutside) {
      camera.position.set(0, 10, -34);
      controls.target.set(0, 10, 0);
      controls.minDistance = 4; controls.maxDistance = 72;
    } else {
      camera.position.set(112, 76, 132);
      controls.target.set(0, 17, 0);
      controls.minDistance = 12; controls.maxDistance = 330;
    }
    controls.update();
  }
  document.querySelector('#map-panel').classList.remove('open');
}
document.querySelector('#enter-button').addEventListener('click', () => setPlace('castle'));
document.querySelector('.brand').addEventListener('click', e => { e.preventDefault(); setPlace('castle'); });
document.querySelector('#map-button').addEventListener('click', () => document.querySelector('#map-panel').classList.toggle('open'));
const walkButton = document.querySelector('#walk-button');
const touchControls = document.querySelector('#touch-controls');
const touchStick = document.querySelector('#touch-stick');
const touchKnob = document.querySelector('#touch-knob');
const touchInteract = document.querySelector('#touch-interact');
function refreshWalkUI() {
  walkButton.textContent = walkMode ? '退出漫游' : (isTouchDevice ? '触控漫游' : '第一人称漫游');
  document.querySelector('#walk-hint').textContent = walkMode
    ? (isTouchDevice ? '左侧摇杆移动 · 拖动右侧画面转向 · 使用门按钮交互' : '点击画面锁定鼠标 · WASD 行走 · E 使用门 · ESC 释放鼠标')
    : '拖动环顾 · 滚轮缩放 · WASD 移动观察';
  touchControls.classList.toggle('active', walkMode && isTouchDevice);
  document.querySelector('.crosshair').style.opacity = walkMode && isTouchDevice ? '.75' : '0';
}
walkButton.addEventListener('click', () => {
  walkMode = !walkMode;
  controls.enabled = !walkMode;
  if (walkMode) {
    setPlace(currentPlace);
    if (!isTouchDevice) walkControls.lock();
  } else {
    walkControls.unlock();
    setPlace(currentPlace);
  }
  refreshWalkUI();
});
renderer.domElement.addEventListener('click', () => { if (walkMode && !isTouchDevice && !walkControls.isLocked) walkControls.lock(); });
touchInteract.addEventListener('pointerdown', event => { event.preventDefault(); interactNearby(); });
touchStick.addEventListener('pointerdown', event => {
  if (!walkMode || !isTouchDevice) return;
  event.preventDefault(); joystickPointer = event.pointerId; touchStick.setPointerCapture(event.pointerId);
  updateJoystick(event);
});
touchStick.addEventListener('pointermove', event => { if (event.pointerId === joystickPointer) updateJoystick(event); });
function resetJoystick() {
  joystickPointer = null; joystickX = 0; joystickY = 0;
  touchKnob.style.transform = 'translate(0px, 0px)';
}
function updateJoystick(event) {
  const rect = touchStick.getBoundingClientRect();
  const dx = event.clientX - (rect.left + rect.width / 2);
  const dy = event.clientY - (rect.top + rect.height / 2);
  const max = rect.width * .31, length = Math.hypot(dx, dy), scale = length > max ? max / length : 1;
  const x = dx * scale, y = dy * scale;
  joystickX = x / max; joystickY = y / max;
  touchKnob.style.transform = `translate(${x}px, ${y}px)`;
}
touchStick.addEventListener('pointerup', resetJoystick);
touchStick.addEventListener('pointercancel', resetJoystick);
renderer.domElement.addEventListener('pointerdown', event => {
  if (!walkMode || !isTouchDevice) return;
  if (event.clientX < innerWidth * .42) return;
  touchLookPointer = event.pointerId; lastLookX = event.clientX; lastLookY = event.clientY;
});
addEventListener('pointermove', event => {
  if (!walkMode || !isTouchDevice || event.pointerId !== touchLookPointer) return;
  const dx = event.clientX - lastLookX, dy = event.clientY - lastLookY;
  lastLookX = event.clientX; lastLookY = event.clientY;
  camera.rotation.order = 'YXZ';
  camera.rotation.y -= dx * .0042;
  camera.rotation.x -= dy * .0035;
  camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x, -1.35, 1.35);
});
function releaseTouchLook(event) { if (event.pointerId === touchLookPointer) touchLookPointer = null; }
addEventListener('pointerup', releaseTouchLook);
addEventListener('pointercancel', releaseTouchLook);
document.querySelector('#close-map').addEventListener('click', () => document.querySelector('#map-panel').classList.remove('open'));
document.querySelectorAll('[data-place]').forEach(button => button.addEventListener('click', () => setPlace(button.dataset.place)));
renderer.domElement.addEventListener('pointerdown', event => {
  if (walkMode || event.button !== 0) return;
  pointer.x = (event.clientX / innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const exits = { hall:returnDoor, library:libraryExit, classroom:classroomExit, astronomy:astronomyExit };
  const targets = currentPlace === 'castle' ? [portal] : [exits[currentPlace]];
  const hit = raycaster.intersectObjects(targets, true)[0];
  if (hit?.object.userData.action) setPlace(hit.object.userData.action);
});

// Keyboard navigation; orbit remains mouse-driven.
const keys = new Set();
addEventListener('keydown', e => {
  if (['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) keys.add(e.key.toLowerCase());
  if (walkMode && e.key.toLowerCase() === 'e') interactNearby();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
function interactNearby() {
  if (currentPlace === 'castle') {
    if (Math.hypot(camera.position.x, camera.position.z - 76) < 13) setPlace('hall');
    return;
  }
  const exits = { hall: 44.8, library: 27.8, classroom: 25.8, astronomy: 19.8 };
  const exitZ = exits[currentPlace];
  if (exitZ !== undefined && Math.hypot(camera.position.x, camera.position.z - exitZ) < 9) setPlace('castle');
}
function moveWithKeyboard(delta) {
  if (walkMode) {
    if (isTouchDevice) {
      const forward = -joystickY;
      const side = joystickX;
      if (Math.abs(forward) > .04 || Math.abs(side) > .04) {
        const step = walkSpeed * delta;
        const direction = new THREE.Vector3();
        camera.getWorldDirection(direction); direction.y = 0; direction.normalize();
        const right = new THREE.Vector3().crossVectors(direction, camera.up).normalize().negate();
        camera.position.addScaledVector(direction, forward * step);
        camera.position.addScaledVector(right, side * step);
        const b = walkBounds[currentPlace];
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, b.minX, b.maxX);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, b.minZ, b.maxZ);
        camera.position.y = 1.7;
      }
      return;
    }
    if (!walkControls.isLocked) return;
    const forward = Number(keys.has('w') || keys.has('arrowup')) - Number(keys.has('s') || keys.has('arrowdown'));
    const side = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
    if (forward || side) {
      const step = walkSpeed * delta * (forward && side ? .7071 : 1);
      if (forward) walkControls.moveForward(forward * step);
      if (side) walkControls.moveRight(side * step);
      const b = walkBounds[currentPlace];
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, b.minX, b.maxX);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, b.minZ, b.maxZ);
      camera.position.y = 1.7;
    }
    return;
  }
  if (!keys.size) return;
  const forward = new THREE.Vector3(); camera.getWorldDirection(forward); forward.y = 0; forward.normalize();
  const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize().negate();
  const speed = (currentPlace === 'castle' ? 26 : 13) * delta;
  if (keys.has('w') || keys.has('arrowup')) camera.position.addScaledVector(forward, speed);
  if (keys.has('s') || keys.has('arrowdown')) camera.position.addScaledVector(forward, -speed);
  if (keys.has('d') || keys.has('arrowright')) camera.position.addScaledVector(right, speed);
  if (keys.has('a') || keys.has('arrowleft')) camera.position.addScaledVector(right, -speed);
  controls.target.addScaledVector(forward, (keys.has('w') || keys.has('arrowup') ? speed : 0) - (keys.has('s') || keys.has('arrowdown') ? speed : 0));
  controls.target.addScaledVector(right, (keys.has('d') || keys.has('arrowright') ? speed : 0) - (keys.has('a') || keys.has('arrowleft') ? speed : 0));
}
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), .04);
  moveWithKeyboard(delta);
  if (!walkMode) controls.update();
  portal.rotation.z += delta * .35;
  renderer.render(scene, camera);
}
animate();
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
});
refreshWalkUI();
setTimeout(() => document.querySelector('#loading').classList.add('done'), 900);
