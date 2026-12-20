// Bnei Brak city-scale model. All geometry is built from local GeoJSON;
// no remote map, CDN, or runtime API calls are made by this module.
export function createBneiBrak(THREE, scene) {
  const root = new THREE.Group();
  const buildings = new THREE.Group();
  const ground = new THREE.Group();
  root.add(ground, buildings);
  scene.add(root);
  const labels = { buildings: 'מבנים (טביעות רגל מ־OpenStreetMap)', ground: 'משטח עירוני' };
  const status = document.querySelector('#sceneLabel');
  const setStatus = value => { if (status) status.textContent = value; };
  const emptyGround = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({ color: 0x68746f, roughness: 1 }));
  emptyGround.rotation.x = -Math.PI / 2;
  ground.add(emptyGround);
  const buildingMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.92, metalness: 0.02 });

  function polygonsOf(geometry) {
    if (!geometry) return [];
    if (geometry.type === 'Polygon') return [geometry.coordinates];
    if (geometry.type === 'MultiPolygon') return geometry.coordinates;
    return [];
  }
  function parseHeight(properties) {
    const raw = String(properties.height || '').replace(',', '.').match(/[0-9]+(?:\.[0-9]+)?/);
    if (raw) {
      const n = Number(raw[0]);
      if (Number.isFinite(n) && n >= 2 && n <= 250) return { value: n, estimated: false };
    }
    const levels = Number.parseInt(properties['building:levels'] || properties.levels || '', 10);
    if (Number.isFinite(levels) && levels > 0 && levels <= 80) return { value: levels * 3.15, estimated: false };
    return { value: 8, estimated: true };
  }
  function localPoint(lon, lat, originLon, originLat) {
    return [(lon-originLon)*111320*Math.cos(originLat*Math.PI/180), -(lat-originLat)*110540];
  }
  function makeShape(ring, originLon, originLat) {
    const points = [];
    for (const coord of ring) {
      const p = localPoint(coord[0], coord[1], originLon, originLat);
      if (Number.isFinite(p[0]) && Number.isFinite(p[1])) points.push(p);
    }
    if (points.length < 4) return null;
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], -points[0][1]);
    for (let i=1;i<points.length;i++) shape.lineTo(points[i][0], -points[i][1]);
    shape.closePath();
    return shape;
  }
  async function loadBuildings() {
    setStatus('טוען נתוני מבנים מקומיים…');
    const response = await fetch('./data/bnei-brak/vectors/buildings-osm.geojson');
    if (!response.ok) throw new Error('קובץ buildings-osm.geojson לא נמצא. יש להריץ תחילה את סקריפט ההורדה.');
    const data = await response.json();
    const features = data.features || [];
    if (!features.length) throw new Error('קובץ המבנים קיים אך אינו מכיל מבנים.');
    let minLon=Infinity,maxLon=-Infinity,minLat=Infinity,maxLat=-Infinity;
    for (const feature of features) for (const polygon of polygonsOf(feature.geometry))
      for (const coord of polygon[0] || []) {
        minLon=Math.min(minLon,coord[0]); maxLon=Math.max(maxLon,coord[0]);
        minLat=Math.min(minLat,coord[1]); maxLat=Math.max(maxLat,coord[1]);
      }
    if (!Number.isFinite(minLon)) throw new Error('לא נמצאו קואורדינטות תקינות בקובץ המבנים.');
    const originLon=(minLon+maxLon)/2, originLat=(minLat+maxLat)/2;
    const width=(maxLon-minLon)*111320*Math.cos(originLat*Math.PI/180), depth=(maxLat-minLat)*110540;
    emptyGround.geometry.dispose();
    emptyGround.geometry=new THREE.PlaneGeometry(Math.max(width*1.08,100),Math.max(depth*1.08,100));
    emptyGround.position.set(0,-0.2,0);
    const mergedPositions=[], mergedColors=[], mergedIndices=[];
    let vertexOffset=0,built=0,estimated=0,skipped=0;
    for (let index=0;index<features.length;index++) {
      const feature=features[index], props=feature.properties||{}, height=parseHeight(props);
      if(height.estimated) estimated++;
      let added=false;
      for(const polygon of polygonsOf(feature.geometry)) {
        const shape=makeShape(polygon[0]||[],originLon,originLat);
        if(!shape) continue;
        try {
          const geometry=new THREE.ExtrudeGeometry(shape,{depth:height.value,bevelEnabled:false,curveSegments:1,steps:1});
          geometry.rotateX(-Math.PI/2);
          const position=geometry.getAttribute('position'), indexAttr=geometry.getIndex();
          for(let i=0;i<position.count;i++) { mergedPositions.push(position.getX(i),position.getY(i),position.getZ(i)); const shade=height.estimated?[0.72,0.48,0.31]:[0.79,0.78,0.72]; mergedColors.push(shade[0],shade[1],shade[2]); }
          if(indexAttr) for(let i=0;i<indexAttr.count;i++) mergedIndices.push(indexAttr.getX(i)+vertexOffset);
          vertexOffset+=position.count; geometry.dispose(); added=true;
        } catch { skipped++; }
      }
      if(added) built++; else skipped++;
      if(index%1000===0) {
        setStatus('מכין מודלים: '+index.toLocaleString('he-IL')+' / '+features.length.toLocaleString('he-IL'));
        await new Promise(resolve=>setTimeout(resolve,0));
      }
    }
    if(!mergedPositions.length) throw new Error('לא ניתן היה ליצור גאומטריה מקובצי המבנים.');
    const combined=new THREE.BufferGeometry();
    combined.setAttribute('position',new THREE.Float32BufferAttribute(mergedPositions,3));
    combined.setAttribute('color',new THREE.Float32BufferAttribute(mergedColors,3));
    combined.setIndex(mergedIndices); combined.computeVertexNormals();
    const mesh=new THREE.Mesh(combined,buildingMaterial); mesh.castShadow=true; mesh.receiveShadow=true;
    buildings.add(mesh);
    setStatus(built.toLocaleString('he-IL')+' מבנים · גובה ידוע: אפור בהיר · גובה משוער: חום · '+estimated.toLocaleString('he-IL')+' משוערים');
  }
  loadBuildings().catch(error=>{
    console.error('Bnei Brak local model:',error);
    setStatus('לא ניתן לטעון את נתוני העיר: '+error.message);
  });
  return {
    ownsGround:true,
    cameraPosition:new THREE.Vector3(0,2600,3100),
    cameraTarget:new THREE.Vector3(0,0,0),
    minDistance:80,maxDistance:10000,cameraFar:30000,cameraSpan:3000,fogNear:5000,fogFar:18000,canEnter:false,
    layers:{
      buildings:{label:labels.buildings,object:buildings},
      ground:{label:labels.ground,object:ground}
    },
    setWireframe(value){buildingMaterial.wireframe=Boolean(value);},
    dispose(){
      buildings.traverse(object=>{if(object.geometry)object.geometry.dispose();});
      ground.traverse(object=>{if(object.geometry)object.geometry.dispose();});
      buildingMaterial.dispose();scene.remove(root);
    }
  };
}
