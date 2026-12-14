import * as THREE from 'three';

export function buildHogwartsCastle(scene, baseY) {
  const root = new THREE.Group();
  root.position.set(0, baseY, -115);
  scene.add(root);

  const loader = new THREE.TextureLoader();
  const base = import.meta.env.BASE_URL + 'assets/materials/';
  const stoneMap = loader.load(base + 'stone_wall_04_diff_2k.jpg');
  const stoneNormal = loader.load(base + 'stone_wall_04_nor_gl_2k.jpg');
  const stoneRough = loader.load(base + 'stone_wall_04_rough_2k.jpg');
  const slateMap = loader.load(base + 'roof_slates_02_diff_2k.jpg');
  const slateNormal = loader.load(base + 'roof_slates_02_nor_gl_2k.jpg');
  const slateRough = loader.load(base + 'roof_slates_02_rough_2k.jpg');
  for (const t of [stoneMap, stoneNormal, stoneRough, slateMap, slateNormal, slateRough]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  stoneMap.colorSpace = THREE.SRGBColorSpace;
  slateMap.colorSpace = THREE.SRGBColorSpace;

  const stone = new THREE.MeshStandardMaterial({
    map: stoneMap, normalMap: stoneNormal, roughnessMap: stoneRough,
    color: 0xb7b0a0, roughness: 0.96, normalScale: new THREE.Vector2(0.8, 0.8)
  });
  const darkStone = new THREE.MeshStandardMaterial({ map: stoneMap, normalMap: stoneNormal,
    roughnessMap: stoneRough, color: 0x777b79, roughness: 1 });
  const roof = new THREE.MeshStandardMaterial({ map: slateMap, normalMap: slateNormal,
    roughnessMap: slateRough, color: 0x59636a, roughness: 0.9 });
  const shadow = new THREE.MeshStandardMaterial({ color: 0x171c20, roughness: 1 });
  const warmGlass = new THREE.MeshStandardMaterial({ color: 0xb58a50, emissive: 0x9a632b, emissiveIntensity: 0.42, roughness: 0.35 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8c887d, roughness: 0.9 });

  function box(w,h,d,x,y,z,mat=stone, bevel=0) {
    const g = new THREE.BoxGeometry(w,h,d, Math.max(1,Math.round(w/7)), Math.max(1,Math.round(h/7)), 1);
    const m = new THREE.Mesh(g,mat);
    m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true;
    root.add(m);
    if (bevel) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(w+bevel,h+bevel,d+bevel), trim);
      edge.position.set(x,y-h/2,z); edge.scale.y=.035; edge.castShadow=true; root.add(edge);
    }
    return m;
  }
  function cylinder(rt,rb,h,x,y,z,mat=stone,segments=16) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments,4),mat);
    m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; root.add(m); return m;
  }
  function cone(r,h,x,y,z,mat=roof,segments=16) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r,h,segments,5),mat);
    m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; root.add(m); return m;
  }
  function archWindow(x,y,z,width=2.2,height=5,front=true,glow=false) {
    const shape = new THREE.Shape();
    const w=width/2, spring=height-width/2;
    shape.moveTo(-w,0); shape.lineTo(-w,spring);
    shape.absarc(0,spring,w,Math.PI,0,true);
    shape.lineTo(w,0); shape.closePath();
    const geo = new THREE.ShapeGeometry(shape,12);
    const mesh = new THREE.Mesh(geo,glow?warmGlass:shadow);
    mesh.position.set(x,y,z + (front?0.16:-0.16));
    mesh.castShadow=false; root.add(mesh);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(width+.5,height+.55,.38),trim);
    frame.position.set(x,y+height/2,z+(front?0.02:-0.02));
    frame.scale.set(1,1,.15); root.add(frame);
    const pane = new THREE.Mesh(geo,glow?warmGlass:shadow);
    pane.position.set(x,y,z+(front?0.22:-0.22)); root.add(pane);
  }
  function tower(x,z,h,r=7,offset=0) {
    const y=offset;
    cylinder(r*.92,r,h,x,y+h*.48,z,stone,20);
    cylinder(r*1.05,r*.96,1.8,x,y+h*.08,z,darkStone,20);
    cylinder(r*1.08,r*.94,1.1,x,y+h*.82,z,darkStone,20);
    cone(r*1.48,h*.34,x,y+h*1.02,z,roof,20);
    cone(r*.09,h*.08,x,y+h*1.21,z,trim,8);
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2;
      const wx=x+Math.cos(a)*(r+.12), wz=z+Math.sin(a)*(r+.12);
      const win=new THREE.Mesh(new THREE.BoxGeometry(1.15,3.7,.18),shadow);
      win.position.set(wx,y+h*.42,wz); win.lookAt(x,y+h*.42,z); root.add(win);
    }
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6;
      const merlon=new THREE.Mesh(new THREE.BoxGeometry(1.1,2.3,1.1),stone);
      merlon.position.set(x+Math.cos(a)*r*.94,y+h*.84,z+Math.sin(a)*r*.94);
      merlon.castShadow=true; root.add(merlon);
    }
  }
  function wing(x,z,w,d,h,roofHeight,rotation=0) {
    const g=new THREE.Group(); root.add(g); g.position.set(x,0,z); g.rotation.y=rotation;
    const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d,Math.max(2,Math.floor(w/8)),Math.max(2,Math.floor(h/8)),2),stone);
    body.position.y=h/2; body.castShadow=true; body.receiveShadow=true; g.add(body);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(w+2,1.8,d+2),darkStone);
    cap.position.y=h; cap.castShadow=true; g.add(cap);
    const roofShape=new THREE.Shape();
    roofShape.moveTo(-w/2-1,0); roofShape.lineTo(0,roofHeight); roofShape.lineTo(w/2+1,0); roofShape.closePath();
    const roofGeo=new THREE.ExtrudeGeometry(roofShape,{depth:d+3,bevelEnabled:false});
    const roofMesh=new THREE.Mesh(roofGeo,roof); roofMesh.rotation.y=Math.PI/2;
    roofMesh.position.set(-w/2-1,h,d/2+1.5); roofMesh.castShadow=true; roofMesh.receiveShadow=true; g.add(roofMesh);
    const count=Math.max(3,Math.floor(w/7));
    for(let i=0;i<count;i++){
      const xx=-w/2+((i+.5)/count)*w;
      const ww=2.0, hh=Math.min(5.2,h*.45);
      const win=new THREE.Mesh(new THREE.PlaneGeometry(ww,hh),shadow);
      win.position.set(xx,h*.38,d/2+.08); g.add(win);
      const mullion=new THREE.Mesh(new THREE.BoxGeometry(.16,hh,.22),trim);
      mullion.position.set(xx,h*.38,d/2+.2); g.add(mullion);
      const win2=win.clone(); win2.position.z=-d/2-.08; win2.rotation.y=Math.PI; g.add(win2);
    }
    return g;
  }

  // The keep is a layered, irregular medieval complex, not a symmetrical template.
  wing(0,0,46,34,44,20,0);
  wing(-42,8,38,28,31,15,-.12);
  wing(43,10,34,30,36,17,.10);
  wing(-12,-35,30,25,58,25,-.04);
  wing(35,-31,25,24,49,20,.16);
  wing(-58,-24,23,21,43,18,-.25);
  wing(7,34,36,22,28,13,.04);

  // A high central hall and stepped roofs establish a distinctive skyline.
  box(26,60,28,0,30,-12,stone);
  box(31,2.2,33,0,60,-12,darkStone);
  cone(19,18,0,72,-12,roof,4);
  tower(-14,-13,68,7,8);
  tower(16,-13,78,7.5,8);
  tower(-37,9,51,6,0);
  tower(38,7,62,6.5,0);
  tower(-23,-49,72,6,-3);
  tower(25,-49,64,6,-3);
  tower(0,47,42,5,0);
  tower(-70,-23,54,5,0);
  tower(65,-19,49,5,0);
  tower(-5,-65,45,4.6,0);

  // Deep-set lancet windows across the visible front elevation.
  for(let row=0;row<3;row++){
    for(let i=0;i<11;i++){
      const x=-42+i*8.4;
      const y=9+row*10;
      const z=17.18;
      archWindow(x,y,z,2.25,5.6,true,(i+row)%5===0);
    }
  }
  for(let i=0;i<6;i++){
    archWindow(-12+i*4.8,24, -26.8,2.0,7,true,i===2);
  }

  // Buttresses and projecting stone piers break up long flat walls.
  for(const x of [-52,-35,-18,0,18,36,53]){
    const butt=new THREE.Mesh(new THREE.BoxGeometry(3.4,27,4.5),darkStone);
    butt.position.set(x,14,17); butt.castShadow=true; root.add(butt);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(2.7,5,4),stone);
    cap.position.set(x,29,17); cap.rotation.y=Math.PI/4; root.add(cap);
  }

  // Small roof dormers, parapets and attached chapels.
  for(let i=0;i<18;i++){
    const x=-49+i*5.8;
    const dormer=new THREE.Mesh(new THREE.BoxGeometry(2.8,5,3.1),stone);
    dormer.position.set(x,53,-1+Math.sin(i*.7)*12); dormer.castShadow=true; root.add(dormer);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(2.2,4,4),roof);
    cap.position.set(x,57,-1+Math.sin(i*.7)*12); cap.rotation.y=Math.PI/4; root.add(cap);
  }

  // The castle sits on a broken, exposed bedrock crown.
  const rockMat=new THREE.MeshStandardMaterial({color:0x5c5d59,roughness:1});
  for(let i=0;i<34;i++){
    const a=i/34*Math.PI*2, r=76+(i%4)*4;
    const boulder=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),rockMat);
    boulder.position.set(Math.cos(a)*r,-5+Math.sin(i*2)*4,Math.sin(a)*58-6);
    boulder.scale.set(8+(i%3)*3,5+(i%4)*2,9+(i%5)*2);
    boulder.rotation.set(i*.21,i*.31,i*.17); boulder.castShadow=true; boulder.receiveShadow=true; root.add(boulder);
  }
  return root;
}
