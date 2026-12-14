import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildHogwartsCastle } from './castle.js';
import './style.css';

const canvas = document.querySelector('#world');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9aaab0);
scene.fog = new THREE.FogExp2(0x9aaab0, 0.00155);

const camera = new THREE.PerspectiveCamera(43, innerWidth / innerHeight, 0.1, 2600);
camera.position.set(10, 74, 300);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 48, -95);
controls.enableDamping = true;
controls.dampingFactor = 0.045;
controls.minDistance = 38;
controls.maxDistance = 650;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minPolarAngle = 0.12;

scene.add(new THREE.HemisphereLight(0xcbdce2, 0x3d4140, 1.15));
const sun = new THREE.DirectionalLight(0xffdfc1, 2.35);
sun.position.set(-260, 330, 190);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -300; sun.shadow.camera.right = 300;
sun.shadow.camera.top = 300; sun.shadow.camera.bottom = -300;
sun.shadow.bias = -0.00018;
scene.add(sun);

const clamp = THREE.MathUtils.clamp;
const smooth = (a,b,x) => { const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
function hash(x,z) { const n=Math.sin(x*127.1+z*311.7)*43758.5453; return n-Math.floor(n); }
function noise(x,z) {
  const ix=Math.floor(x), iz=Math.floor(z), fx=x-ix, fz=z-iz;
  const u=fx*fx*(3-2*fx), v=fz*fz*(3-2*fz);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix,iz),hash(ix+1,iz),u),THREE.MathUtils.lerp(hash(ix,iz+1),hash(ix+1,iz+1),u),v);
}
function fbm(x,z) {
  let value=0, amp=.55, freq=1;
  for(let i=0;i<5;i++){ value+=(noise(x*freq,z*freq)*2-1)*amp; freq*=2.03; amp*=.48; }
  return value;
}
function terrainHeight(x,z) {
  const rolling = fbm(x*.006,z*.006)*24 + fbm(x*.018,z*.018)*5;
  const ridgeA = Math.exp(-Math.pow((x+225)/78,2))*Math.exp(-Math.pow((z+100)/250,2))*95;
  const ridgeB = Math.exp(-Math.pow((x-250)/90,2))*Math.exp(-Math.pow((z+140)/270,2))*110;
  const rearRidge = Math.exp(-Math.pow((z+380)/95,2))*(35+Math.abs(fbm(x*.012,z*.012))*65);
  const castleShelf = 54*smooth(150,80,Math.abs(x))*smooth(-15,-95,-z);
  const cliffCut = 1-smooth(-5,36,z+5);
  return -2 + rolling + ridgeA + ridgeB + rearRidge + castleShelf*cliffCut;
}

// Large continuous terrain: a sculpted highland valley, not a flat plane with props.
const terrainGeo = new THREE.PlaneGeometry(1100, 1150, 220, 230);
terrainGeo.rotateX(-Math.PI/2);
const pos = terrainGeo.attributes.position;
const colors=[];
const grassA=new THREE.Color(0x45554b), grassB=new THREE.Color(0x77776a), rockC=new THREE.Color(0x68665e), highC=new THREE.Color(0x9a9588);
for(let i=0;i<pos.count;i++){
  const x=pos.getX(i), z=pos.getZ(i);
  const y=terrainHeight(x,z);
  pos.setY(i,y);
  const slopeNoise=Math.abs(fbm(x*.025,z*.025));
  const rock=smooth(.23,.48,slopeNoise+Math.abs(y)*.0018);
  const altitude=smooth(48,130,y);
  const c=grassA.clone().lerp(grassB,noise(x*.04,z*.04)*.45).lerp(rockC,rock).lerp(highC,altitude*.42);
  colors.push(c.r,c.g,c.b);
}
terrainGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
terrainGeo.computeVertexNormals();
const materialLoader = new THREE.TextureLoader();
const materialBase = import.meta.env.BASE_URL + 'assets/materials/';
const groundMap = materialLoader.load(materialBase + 'rocky_terrain_diff_2k.jpg');
const groundNormal = materialLoader.load(materialBase + 'rocky_terrain_nor_gl_2k.jpg');
const groundRough = materialLoader.load(materialBase + 'rocky_terrain_rough_2k.jpg');
for (const t of [groundMap,groundNormal,groundRough]) {
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(34,34); t.anisotropy=8;
}
groundMap.colorSpace=THREE.SRGBColorSpace;
const terrainMat=new THREE.MeshStandardMaterial({
  map:groundMap, normalMap:groundNormal, roughnessMap:groundRough,
  vertexColors:true, roughness:.98, normalScale:new THREE.Vector2(1.25,1.25)
});
const terrain=new THREE.Mesh(terrainGeo,terrainMat);
terrain.receiveShadow=true;
scene.add(terrain);

// Broken cliff faces around the castle shelf and lake headland.
function makeRockFace(cx,cz,width,height,depth,seed=1){
  const g=new THREE.IcosahedronGeometry(1,4);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const v=new THREE.Vector3().fromBufferAttribute(p,i);
    const n=fbm(v.x*4+seed,v.z*4-seed)*.12 + hash(i,seed)*.07;
    v.multiplyScalar(1+n);
    p.setXYZ(i,v.x*width,v.y*height,v.z*depth);
  }
  g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x65635c,roughness:1,flatShading:false}));
  m.position.set(cx,12,cz); m.castShadow=true; m.receiveShadow=true; scene.add(m);
}
makeRockFace(-108,4,42,55,42,3);
makeRockFace(104,0,48,67,45,7);
makeRockFace(0,-205,130,42,35,11);

// Lake water shader: broad reflected sky tones, wind bands and fine moving ripples.
const waterGeo=new THREE.PlaneGeometry(530,390,1,1);
waterGeo.rotateX(-Math.PI/2);
const waterMat=new THREE.ShaderMaterial({
  uniforms:{time:{value:0},sunDir:{value:new THREE.Vector3(-.55,.72,.42).normalize()}},
  vertexShader:`varying vec2 vUv; varying vec3 vWorld; void main(){vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float time; uniform vec3 sunDir; varying vec2 vUv; varying vec3 vWorld;
  void main(){
    vec2 p=vWorld.xz*.035;
    float a=sin(p.x*2.4+p.y*1.7+time*.42)*.5+.5;
    float b=sin(p.x*5.2-p.y*3.4-time*.72)*.5+.5;
    float c=sin(p.x*13.0+p.y*8.0+time*1.6)*.5+.5;
    float ripple=pow(max(0.0,a*.48+b*.34+c*.18),5.0);
    vec3 deep=vec3(.035,.095,.115), sky=vec3(.30,.40,.43);
    float horizon=clamp(.36+vWorld.z*.00025,0.0,1.0);
    vec3 col=mix(deep,sky,horizon*.42+ripple*.12);
    float glint=pow(max(0.0,dot(normalize(vec3(.0,1.0,0.0)),normalize(sunDir))),12.0)*ripple;
    col+=vec3(.34,.29,.20)*glint*.65;
    col+=vec3(.12,.18,.19)*ripple*.18;
    gl_FragColor=vec4(col,.96);
  }`,
  transparent:true
});
const lake=new THREE.Mesh(waterGeo,waterMat);
lake.position.set(0,3,145);
lake.receiveShadow=true;
scene.add(lake);

// Shoreline shelves and pebble beaches soften the transition from land to water.
const shoreMat=new THREE.MeshStandardMaterial({color:0x77776b,roughness:1});
for(let i=0;i<34;i++){
  const a=i/34*Math.PI*2, r=1+(hash(i,4)-.5)*.22;
  const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(2.2+hash(i,9)*3,1),shoreMat);
  rock.position.set(Math.cos(a)*250*r,2+hash(i,3)*1.2,145+Math.sin(a)*176*r);
  rock.scale.set(1.4,.34,.75); rock.rotation.y=a; rock.castShadow=true; scene.add(rock);
}

// Dense, irregular Scots-pine woodland; instancing keeps the wide valley mobile-friendly.
const trunkGeo=new THREE.CylinderGeometry(.35,.7,9,7);
const pineGeo=new THREE.ConeGeometry(5.8,22,8,5);
const trunkMat=new THREE.MeshStandardMaterial({color:0x40382e,roughness:1});
const pineMat=new THREE.MeshStandardMaterial({color:0x263d34,roughness:1});
const trunks=new THREE.InstancedMesh(trunkGeo,trunkMat,850);
const crowns=new THREE.InstancedMesh(pineGeo,pineMat,850);
const dummy=new THREE.Object3D();
let treeCount=0;
for(let i=0;i<850;i++){
  const angle=hash(i,31)*Math.PI*2;
  const radius=215+hash(i,17)*310;
  const x=Math.cos(angle)*radius, z=-100+Math.sin(angle)*radius*.9;
  if(Math.abs(x)<95 && z<10 && z>-250) continue;
  if(z>0 && Math.abs(x)<285) continue;
  const y=terrainHeight(x,z);
  const scale=.62+hash(i,29)*.95;
  dummy.position.set(x,y+4.2*scale,z); dummy.scale.setScalar(scale);
  dummy.rotation.y=hash(i,11)*Math.PI*2; dummy.updateMatrix(); trunks.setMatrixAt(treeCount,dummy.matrix);
  dummy.position.set(x,y+13*scale,z); dummy.scale.set(scale,scale*(.9+hash(i,8)*.3),scale); dummy.rotation.y=hash(i,5)*Math.PI*2; dummy.updateMatrix(); crowns.setMatrixAt(treeCount,dummy.matrix);
  treeCount++;
}
trunks.count=treeCount; crowns.count=treeCount;
trunks.castShadow=true; crowns.castShadow=true; scene.add(trunks,crowns);

// Distant ridgelines dissolve into the Scottish Highland haze.
const farMat=new THREE.MeshStandardMaterial({color:0x77878a,roughness:1});
for(let i=0;i<13;i++){
  const x=-650+i*108;
  const ridge=new THREE.Mesh(new THREE.ConeGeometry(100+hash(i,2)*55,190+hash(i,3)*110,7,4),farMat);
  ridge.position.set(x,20,-560-hash(i,4)*120);
  ridge.scale.z=1.65; ridge.rotation.y=hash(i,8)*.5; scene.add(ridge);
}

// A canon-inspired castle silhouette is kept on the high rock shelf beyond the lake.
// The old block-built fallback is intentionally not drawn if the authored GLB loads.
const castleGroup=new THREE.Group();
castleGroup.position.set(0,0,-115);
scene.add(castleGroup);
buildHogwartsCastle(scene, terrainHeight(0,-115)-6);

// High overcast sky, sun disc and layered volumetric-looking cloud banks.
const skyGeo=new THREE.SphereGeometry(1800,32,18);
const skyMat=new THREE.ShaderMaterial({
  side:THREE.BackSide,
  vertexShader:`varying vec3 vPos; void main(){vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec3 vPos; void main(){float h=normalize(vPos).y; vec3 low=vec3(.40,.49,.52); vec3 high=vec3(.12,.20,.25); float t=smoothstep(-.08,.72,h); vec3 c=mix(low,high,t); c+=vec3(.12,.09,.05)*pow(max(0.0,h),8.0); gl_FragColor=vec4(c,1.0);}`
});
scene.add(new THREE.Mesh(skyGeo,skyMat));
const cloudMat=new THREE.MeshStandardMaterial({color:0xc0c5c1,roughness:1,transparent:true,opacity:.22});
for(let i=0;i<22;i++){
  const cloud=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),cloudMat);
  cloud.position.set((hash(i,20)-.5)*900,170+hash(i,21)*65,-360-hash(i,22)*620);
  cloud.scale.set(75+hash(i,23)*90,8+hash(i,24)*16,35+hash(i,25)*70);
  scene.add(cloud);
}

// Atmospheric layers make the castle sit inside the landscape instead of on top of it.
const mistMat=new THREE.MeshBasicMaterial({color:0xc2cbca,transparent:true,opacity:.075,depthWrite:false});
for(let i=0;i<8;i++){
  const mist=new THREE.Mesh(new THREE.PlaneGeometry(620,65),mistMat);
  mist.position.set((i-4)*75,18+i*9,-70-i*52);
  mist.rotation.x=-Math.PI/2; mist.rotation.z=(i%2?-.035:.035); scene.add(mist);
}

const points=[
  {id:'castle',name:'黑湖与霍格沃茨',desc:'从湖面望向高踞悬崖的古老城堡。',pos:[10,74,300],target:[0,45,-100]},
  {id:'shore',name:'黑湖东岸',desc:'沿着湖岸的石滩与林缘缓缓前行。',pos:[-170,24,115],target:[0,35,-100]},
  {id:'cliff',name:'悬崖与城堡',desc:'近看城堡所在的岩壁、山脊与高塔。',pos:[180,100,10],target:[0,55,-120]},
  {id:'forest',name:'禁林边缘',desc:'高地森林沿着山坡延伸进雾气深处。',pos:[-310,55,-80],target:[0,42,-120]}
];
function goto(id){
 const p=points.find(x=>x.id===id)||points[0];
 document.querySelector('#scene-name').textContent=p.name;
 document.querySelector('#location-title').textContent='霍格沃茨 · '+p.name;
 document.querySelector('#location-description').textContent=p.desc;
 controls.target.set(...p.target);
 camera.position.set(...p.pos);
 controls.update();
 document.querySelector('#intro').style.display='none';
 document.querySelector('#map-panel').classList.remove('open');
}
document.querySelector('#enter-button').addEventListener('click',()=>goto('castle'));
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();goto('castle');});
document.querySelector('#map-button').addEventListener('click',()=>document.querySelector('#map-panel').classList.toggle('open'));
document.querySelector('#close-map').addEventListener('click',()=>document.querySelector('#map-panel').classList.remove('open'));
document.querySelector('#walk-button').style.display='none';
document.querySelectorAll('[data-place]').forEach((button,i)=>{
  const ids=['castle','hall','library','classroom','astronomy'];
  const map=['castle','shore','cliff','forest'];
  button.addEventListener('click',()=>goto(map[Math.min(i,3)]));
});
document.querySelector('#walk-hint').textContent='拖动环顾 · 滚轮缩放 · 点击地点切换视角';
document.querySelector('.version').innerHTML='SCENIC RECONSTRUCTION <b>0.4</b>';

const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);
 const t=clock.getElapsedTime();
 waterMat.uniforms.time.value=t;
 controls.update();
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{
 camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
});
setTimeout(()=>document.querySelector('#loading').classList.add('done'),1200);
