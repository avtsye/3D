import { PONEVEZH_FOOTPRINT, PONEVEZH_FOOTPRINT_BOUNDS } from './ponevezh-footprint.js';

export function createPonevezh(THREE, scene) {
  // Evidence-led visual reconstruction. Coordinates are proportional, not surveyed.
  // Verified program: central entrance/beit midrash block + north/south wings.
  // The wings are represented as three occupied levels; exact room dimensions remain unknown.
  const mat = {
    stone: new THREE.MeshStandardMaterial({ color: 0xb8ad9c, roughness: 0.94 }),
    pale: new THREE.MeshStandardMaterial({ color: 0xd0c6b6, roughness: 0.9 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x8e8374, roughness: 0.92 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x343b3c, roughness: 0.95 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x465b67, roughness: 0.55, metalness: 0.12 }),
    rail: new THREE.MeshStandardMaterial({ color: 0x4c4a45, roughness: 0.7, metalness: 0.35 }),
    floor: new THREE.MeshStandardMaterial({ color: 0xaaa18f, roughness: 0.98 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x79583a, roughness: 0.88 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xa98235, metalness: 0.55, roughness: 0.34 }),
    green: new THREE.MeshStandardMaterial({ color: 0x53684a, roughness: 1 })
  };
  const root = new THREE.Group();
  const groups = Object.fromEntries(['terrain','osmFootprint','central','wings','portico','balcony','facade','roof','interior'].map(k => [k,new THREE.Group()]));
  const labels = {
    terrain:'הגבעה, רחבת הכניסה והמדרגות',
    osmFootprint:'קווי מתאר מדויקים לפי OpenStreetMap',
    central:'הגוש המרכזי – מבואה והיכל בית המדרש',
    wings:'אגפי הצפון והדרום – שלוש קומות',
    portico:'עמודי המבואה',
    balcony:'המרפסת המערבית והמעקה',
    facade:'חלונות, קשתות וחלוקות חזית',
    roof:'גג ומעקות',
    interior:'חללי פנים – היכל, עזרת נשים ואגפים'
  };
  Object.values(groups).forEach(g => root.add(g));

  // The OSM polygon is imported once by the maintainer-side generator and bundled
  // locally. No network request is made by the viewer. The shape is fitted uniformly
  // to the model's working scale while preserving the surveyed outline proportions.
  if (PONEVEZH_FOOTPRINT.length >= 4) {
    const spanX = PONEVEZH_FOOTPRINT_BOUNDS.maxEast - PONEVEZH_FOOTPRINT_BOUNDS.minEast;
    const spanZ = PONEVEZH_FOOTPRINT_BOUNDS.maxNorth - PONEVEZH_FOOTPRINT_BOUNDS.minNorth;
    const fit = Math.min(58 / Math.max(spanX, 0.001), 34 / Math.max(spanZ, 0.001));
    const shape = new THREE.Shape();
    PONEVEZH_FOOTPRINT.forEach(([east, north], index) => {
      const x = east * fit;
      const z = -north * fit;
      if (index === 0) shape.moveTo(x, z);
      else shape.lineTo(x, z);
    });
    const plate = new THREE.Mesh(
      new THREE.ShapeGeometry(shape),
      new THREE.MeshStandardMaterial({ color: 0x9b907e, roughness: 0.98, side: THREE.DoubleSide })
    );
    plate.rotation.x = -Math.PI / 2;
    plate.position.y = 0.16;
    plate.receiveShadow = true;
    groups.osmFootprint.add(plate);

    const outlinePoints = PONEVEZH_FOOTPRINT.map(([east, north]) =>
      new THREE.Vector3(east * fit, 0.24, -north * fit)
    );
    const outline = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(outlinePoints),
      new THREE.LineBasicMaterial({ color: 0x5c4a31 })
    );
    groups.osmFootprint.add(outline);
  }
  scene.add(root);

  function box(g,x,y,z,sx,sy,sz,m=mat.stone) {
    const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);
    o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; g.add(o); return o;
  }
  function beam(g,a,b,r=.06,m=mat.trim) {
    const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b), d=B.clone().sub(A);
    const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),m);
    o.position.copy(A).add(B).multiplyScalar(.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    o.castShadow=true; g.add(o); return o;
  }
  function arch(g,x,y,z,w,h,m=mat.pale,r=.09) {
    const spring=y+h*.66;
    beam(g,[x-w/2,y,z],[x-w/2,spring,z],r,m);
    beam(g,[x+w/2,y,z],[x+w/2,spring,z],r,m);
    for(let i=0;i<20;i++){
      const a=Math.PI-i*Math.PI/20, b=Math.PI-(i+1)*Math.PI/20;
      beam(g,[x+Math.cos(a)*w/2,spring+Math.sin(a)*h*.34,z],
             [x+Math.cos(b)*w/2,spring+Math.sin(b)*h*.34,z],r,m);
    }
  }
  function windowFront(g,x,y,z,w,h,arched=false) {
    box(g,x,y,z-.055,w,h,.09,mat.dark);
    box(g,x-.045,y,z+.005,.045,h*.92,.06,mat.rail);
    if(arched) arch(g,x,y-h/2,z+.09,w+.22,h,mat.pale,.085);
    else {
      box(g,x-w/2-.09,y,z+.08,.16,h+.18,.15,mat.pale);
      box(g,x+w/2+.09,y,z+.08,.16,h+.18,.15,mat.pale);
      box(g,x,y+h/2+.08,z+.08,w+.34,.15,.15,mat.pale);
      box(g,x,y-h/2-.08,z+.08,w+.34,.15,.15,mat.pale);
    }
  }
  function wingWindow(g,x,y,z,w=1.05,h=1.75) {
    box(g,x,y,z,w,h,.1,mat.dark);
    box(g,x-w/2-.07,y,z,.12,h+.16,.16,mat.pale);
    box(g,x+w/2+.07,y,z,.12,h+.16,.16,mat.pale);
    box(g,x,y+h/2+.07,z,w+.26,.14,.16,mat.pale);
    box(g,x,y-h/2-.07,z,w+.26,.14,.16,mat.pale);
  }

  // Central monumental block: the hall is the dominant volume; lower entrance level
  // and upper hall mass are kept distinct rather than treated as one generic box.
  box(groups.central,0,2.05,0,30,4.1,20,mat.stone);
  box(groups.central,0,8.0,-1.0,30,7.8,18,mat.pale);
  box(groups.central,0,12.1,-1.0,27.5,.42,16.2,mat.trim);
  box(groups.central,0,13.15,-1.0,27.2,1.65,15.8,mat.stone);
  box(groups.central,0,4.15,0,30.5,.35,20.5,mat.trim);
  box(groups.central,0,11.95,-1,30.6,.28,18.6,mat.trim);

  // Side wings: north and south wings meet the central block and angle outward/back.
  // Each has three distinct floor bands; exact bay spacing is inferred from photographs.
  const wingInfo=[];
  for(const side of [-1,1]) {
    const wg=new THREE.Group();
    wg.position.set(side*12.2,0,-5.2);
    wg.rotation.y=side*-.30;
    groups.wings.add(wg);
    wingInfo.push({side,position:wg.position.clone(),rotation:wg.rotation.y});
    const cx=side*5.4, cz=-2.0;
    box(wg,cx,1.9,cz,16.8,3.8,11.6,mat.stone);
    box(wg,cx,5.85,cz,16.8,3.8,11.6,mat.pale);
    box(wg,cx,9.8,cz,16.8,3.8,11.6,mat.stone);
    for(const y of [3.85,7.8,11.75]) box(wg,cx,y,cz,17,.22,11.8,mat.trim);
    box(wg,cx,12.0,cz,17.2,.38,12,mat.trim);
    // Repeated openings along the outward-facing long elevation.
    for(let floor=0;floor<3;floor++) {
      const y=1.95+floor*3.95;
      for(let i=0;i<6;i++) {
        const z=cz-4.5+i*1.8;
        wingWindow(wg,side*13.75,y,z,.92,1.65);
      }
      // Windows on the end wall make the wings read as real rooms, not solid blocks.
      for(let i=0;i<3;i++) wingWindow(wg,cx-5.0+i*4.8,y,cz+5.82,.95,1.6);
    }
  }

  // Western entrance face: a restrained open colonnade and broad balcony.
  const arc=[];
  for(let i=0;i<=16;i++){
    const a=Math.PI*i/16;
    arc.push([-14.3*Math.cos(a),7.8+2.35*Math.sin(a)]);
  }
  for(const [x,z] of arc) {
    const col=new THREE.Mesh(new THREE.CylinderGeometry(.34,.42,4.15,16),mat.pale);
    col.position.set(x,2.1,z); col.castShadow=true; groups.portico.add(col);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.48,.4,.24,16),mat.trim);
    cap.position.set(x,4.23,z); groups.portico.add(cap);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.48,.5,.2,16),mat.trim);
    base.position.set(x,.12,z); groups.portico.add(base);
  }
  for(let i=0;i<arc.length-1;i++){
    const [x1,z1]=arc[i],[x2,z2]=arc[i+1],dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);
    const slab=box(groups.balcony,(x1+x2)/2,4.45,(z1+z2)/2,len+.08,.34,.85,mat.pale);
    slab.rotation.y=Math.atan2(dx,dz);
    beam(groups.balcony,[x1,4.95,z1+.35],[x2,4.95,z2+.35],.065,mat.rail);
    for(let j=1;j<4;j++){const f=j/4;beam(groups.balcony,[x1+dx*f,4.62,z1+dz*f+.35],[x1+dx*f,4.95,z1+dz*f+.35],.035,mat.rail);}
  }
  // Symmetric arched lower windows and narrow upper windows.
  for(const x of [-12,-8,-4,4,8,12]) windowFront(groups.facade,x,7.75,8.12,1.45,2.7,true);
  for(const x of [-12,-9,-6,-3,3,6,9,12]) windowFront(groups.facade,x,12.55,8.12,1.0,1.75,false);
  box(groups.facade,0,2.05,10.12,4.8,3.55,.2,mat.dark);
  box(groups.facade,-1.05,1.9,10.25,1.55,3.15,.12,mat.rail);
  box(groups.facade,1.05,1.9,10.25,1.55,3.15,.12,mat.rail);
  // Recessed horizontal courses and vertical bays evoke the scored plaster/stonework.
  for(let y=.75;y<14;y+=1.0) beam(groups.facade,[-14.8,y,10.13],[14.8,y,10.13],.018,mat.trim);
  for(let x=-14;x<=14;x+=2.0) beam(groups.facade,[x,5.5,10.14],[x,14.0,10.14],.014,mat.trim);

  // Roof edges, parapet and rooftop utility volume.
  box(groups.roof,0,14.05,-1,28.3,.35,16.8,mat.trim);
  box(groups.roof,0,14.75,-2,7.4,1.05,4.6,mat.stone);
  for(let x=-13.5;x<=13.5;x+=.7) beam(groups.roof,[x,13.75,8.05],[x,14.15,8.05],.028,mat.rail);
  beam(groups.roof,[-14,14.15,8.05],[14,14.15,8.05],.06,mat.rail);

  // Interior: only documented principal spaces are represented. Room partitions in
  // the wings are explicitly schematic; three floor levels are supported by the source.
  box(groups.interior,0,.0,-.6,27.5,.3,18.0,mat.floor);
  // Hall enclosure (kept visually open in cutaway mode).
  for(const x of [-13.55,13.55]) box(groups.interior,x,5.6,-.6,.28,11.2,18,mat.pale);
  box(groups.interior,0,5.6,-9.45,27.2,11.2,.28,mat.pale);
  box(groups.interior,0,11.15,-.6,27.2,.25,18,mat.trim);
  // Long rows of study tables/benches and a broad central aisle.
  for(let row=0;row<7;row++){
    const z=6.7-row*2.15;
    for(const x of [-9,-5.4,5.4,9]){
      box(groups.interior,x,.95,z,3.0,.16,.72,mat.wood);
      box(groups.interior,x,.48,z+.4,2.8,.12,.16,mat.trim);
      for(const dx of [-1.25,1.25]) box(groups.interior,x+dx,.5,z,.12,.85,.12,mat.trim);
    }
  }
  // Ark at the end of the hall: broad central cabinet with layered architectural frame.
  box(groups.interior,0,2.7,-8.65,5.0,5.0,.65,mat.gold);
  box(groups.interior,0,5.35,-8.25,5.7,.28,.9,mat.gold);
  box(groups.interior,0,1.0,-8.22,6.0,.28,.9,mat.gold);
  for(const x of [-2.15,-1.25,1.25,2.15]) box(groups.interior,x,2.8,-8.15,.18,4.0,.42,mat.gold);
  // Gallery / women's section above the main hall, with side and rear railings.
  box(groups.interior,0,6.0,4.5,24.5,.35,5.4,mat.floor);
  for(const x of [-12.1,12.1]) beam(groups.interior,[x,6.2,1.8],[x,6.2,7.2],.075,mat.rail);
  beam(groups.interior,[-12.1,6.2,7.2],[12.1,6.2,7.2],.075,mat.rail);
  for(let x=-12;x<=12;x+=.7) beam(groups.interior,[x,6.0,7.2],[x,6.2,7.2],.028,mat.rail);
  // Stair runs on both sides provide access to the upper gallery.
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      const step=box(groups.interior,side*(10.5-i*.28),.22+i*.22,1.0+i*.38,2.0,.22,.42,mat.pale);
      step.rotation.x=-.04;
    }
  }
  // A small attached chamber with an internal viewing window is included as a
  // spatial cue from the written description; its exact location/size is unverified.
  box(groups.interior,-11.5,2.0,-1.8,3.4,3.6,4.0,mat.pale);
  box(groups.interior,-9.75,2.3,.25,.08,1.0,.85,mat.dark);

  // Wing interiors: three storeys, corridor, repeated room bays. Layout is illustrative.
  for(const data of wingInfo){
    const g=new THREE.Group();g.position.copy(data.position);g.rotation.y=data.rotation;groups.interior.add(g);
    const cx=data.side*5.4,cz=-2;
    for(let floor=0;floor<3;floor++){
      const y=.15+floor*3.95;
      box(g,cx,y,cz,16.0,.22,10.8,mat.floor);
      box(g,cx,y+1.65,cz-5.25,16.0,3.3,.22,mat.pale);
      // Repeated room dividers leave doorway-width gaps toward the corridor.
      for(let i=0;i<5;i++){
        const x=cx-data.side*7.2+i*data.side*2.9;
        box(g,x,y+1.55,cz+2.6,.16,3.1,5.1,mat.pale);
      }
      box(g,cx,y+3.35,cz,16.0,.18,10.8,mat.trim);
    }
  }

  // Hill and long approach stair; these are deliberately a terrain context, not a survey.
  box(groups.terrain,0,-.65,13,42,.5,31,mat.floor);
  for(let i=0;i<13;i++){
    const z=28-i*1.35,y=-.42+i*.13;
    box(groups.terrain,0,y,z,12.5+i*.25,.2,1.4,mat.pale);
  }
  for(const side of [-1,1]){
    box(groups.terrain,side*14,-.25,15,4,.35,7,mat.green);
    for(let i=0;i<4;i++){
      const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.8+(i%2)*.2,1),mat.green);
      shrub.position.set(side*(13.5+(i%2)),.2,13+i);shrub.scale.y=.7;groups.terrain.add(shrub);
    }
  }

  let interiorMode=false;
  const exterior=['central','wings','portico','balcony','facade','roof'];
  function setInterior(value){
    interiorMode=Boolean(value);
    exterior.forEach(k=>groups[k].visible=!interiorMode);
    groups.interior.visible=interiorMode;
  }
  setInterior(false);
  return {
    canEnter:true,
    enterPosition:new THREE.Vector3(0,1.65,7.0),
    enterTarget:new THREE.Vector3(0,1.65,-5.5),
    layers:Object.fromEntries(Object.entries(groups).map(([k,o])=>[k,{label:labels[k],object:o}])),
    setInterior,
    setWireframe(value){
      Object.values(groups).forEach(g=>g.traverse(o=>{
        if(o.isMesh&&o.material){
          if(Array.isArray(o.material))o.material.forEach(m=>m.wireframe=value);
          else o.material.wireframe=value;
        }
      }));
    },
    dispose(){
      Object.values(groups).forEach(g=>{g.traverse(o=>o.geometry?.dispose());root.remove(g);});
      scene.remove(root);
    }
  };
}
