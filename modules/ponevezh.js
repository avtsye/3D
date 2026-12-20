export function createPonevezh(THREE, scene) {
  // Visual reconstruction from publicly available exterior photographs.
  // All dimensions are proportional modeling units, not verified survey measurements.
  const stone = new THREE.MeshStandardMaterial({ color: 0xb9ad96, roughness: 0.92 });
  const lightStone = new THREE.MeshStandardMaterial({ color: 0xd0c4ad, roughness: 0.88 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8f8574, roughness: 0.9 });
  const recess = new THREE.MeshStandardMaterial({ color: 0x343b3b, roughness: 0.96 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x53616a, roughness: 0.52, metalness: 0.18 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x343b3e, roughness: 0.68, metalness: 0.45 });
  const paving = new THREE.MeshStandardMaterial({ color: 0x817967, roughness: 1 });
  const green = new THREE.MeshStandardMaterial({ color: 0x53684a, roughness: 1 });

  const root = new THREE.Group();
  const groups = {
    terrain: new THREE.Group(),
    mainMass: new THREE.Group(),
    wings: new THREE.Group(),
    interior: new THREE.Group(),
    portico: new THREE.Group(),
    balcony: new THREE.Group(),
    facade: new THREE.Group(),
    roof: new THREE.Group()
  };
  const labels = {
    terrain: 'רחבת הכניסה והמדרגות',
    mainMass: 'האגף המרכזי ובית המדרש',
    wings: 'שני אגפים צדדיים לחדרי לימוד ושירות',
    interior: 'חללי פנים – המחשה רעיונית',
    portico: 'עמודי המבואה המקורה',
    balcony: 'המרפסת הקמורה והמעקה',
    facade: 'חלונות, פתחים ופרטי חזית',
    roof: 'גג, מעקות ופרטי גמר'
  };
  Object.values(groups).forEach(group => root.add(group));
  scene.add(root);

  function box(group, x, y, z, sx, sy, sz, material = stone, bevel = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  function beam(group, a, b, radius = 0.12, material = trim, radial = 8) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const direction = new THREE.Vector3().subVectors(end, start);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), radial), material);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  function arch(group, cx, baseY, z, width, height, material = lightStone, radius = 0.095) {
    const spring = baseY + height * 0.66;
    beam(group, [cx - width / 2, baseY, z], [cx - width / 2, spring, z], radius, material);
    beam(group, [cx + width / 2, baseY, z], [cx + width / 2, spring, z], radius, material);
    const points = [];
    for (let i = 0; i <= 16; i++) {
      const angle = Math.PI - (Math.PI * i / 16);
      points.push([cx + Math.cos(angle) * width / 2, spring + Math.sin(angle) * (height - height * 0.66), z]);
    }
    for (let i = 0; i < points.length - 1; i++) beam(group, points[i], points[i + 1], radius, material);
  }
  function frontWindow(x, y, z, width, height, arched = false) {
    box(groups.facade, x, y, z - 0.035, width, height, 0.08, recess);
    if (arched) {
      arch(groups.facade, x, y - height / 2, z + 0.08, width + 0.18, height, lightStone, 0.105);
    } else {
      box(groups.facade, x - width / 2 - 0.1, y, z + 0.08, 0.18, height + 0.22, 0.16, lightStone);
      box(groups.facade, x + width / 2 + 0.1, y, z + 0.08, 0.18, height + 0.22, 0.16, lightStone);
      box(groups.facade, x, y + height / 2 + 0.1, z + 0.08, width + 0.38, 0.18, 0.16, lightStone);
      box(groups.facade, x, y - height / 2 - 0.1, z + 0.08, width + 0.38, 0.18, 0.16, lightStone);
    }
    box(groups.facade, x, y, z + 0.11, 0.055, height * 0.92, 0.08, metal);
  }

  // Main central mass: broad, monumental and approximately symmetrical.
  box(groups.mainMass, 0, 2.8, 0, 31, 5.6, 13.5, stone);
  box(groups.mainMass, 0, 9.1, 0, 31, 7.0, 13.5, lightStone);
  box(groups.mainMass, 0, 13.3, 0, 27.5, 1.8, 12.6, stone);
  box(groups.mainMass, 0, 5.75, 0, 31.5, 0.42, 13.9, trim);
  box(groups.mainMass, 0, 12.65, 0, 31.7, 0.34, 14.0, trim);

  // Two side wings flare backwards from the central block, following the
  // documented bird-with-spread-wings plan. Their exact dimensions remain inferred.
  const wingTransforms = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 12.8, 0, -4.0);
    wing.rotation.y = side * -0.43;
    groups.wings.add(wing);
    wingTransforms.push({ side, position: wing.position.clone(), rotation: wing.rotation.y });
    box(wing, side * 3.2, 2.8, -3.2, 15.2, 5.6, 9.2, stone);
    box(wing, side * 3.2, 8.1, -3.2, 15.2, 5.0, 9.2, lightStone);
    box(wing, side * 3.2, 10.75, -3.2, 14.8, 0.35, 9.0, trim);
    box(wing, side * 3.2, 13.1, -3.2, 14.2, 0.7, 8.5, stone);
    const outerX = side * 10.7;
    for (let i = 0; i < 5; i++) {
      const z = -6.7 + i * 1.75;
      box(wing, outerX, 7.8, z, 0.12, 2.7, 0.95, recess);
      box(wing, outerX + side * 0.12, 7.8, z - 0.57, 0.18, 2.95, 0.12, lightStone);
      box(wing, outerX + side * 0.12, 7.8, z + 0.57, 0.18, 2.95, 0.12, lightStone);
    }
  }

  // Tall entrance portico: columns follow the shallow curved front edge.
  const arcPoints = [];
  const nCols = 13;
  for (let i = 0; i <= nCols; i++) {
    const t = Math.PI * i / nCols;
    const x = -14.0 * Math.cos(t);
    const z = 6.6 + 3.0 * Math.sin(t);
    arcPoints.push([x, z]);
  }
  for (let i = 0; i < arcPoints.length; i++) {
    const [x, z] = arcPoints[i];
    // The colonnade is kept open between columns, as in the reference photographs.
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 5.2, 16), lightStone);
    col.position.set(x, 2.95, z);
    col.castShadow = true;
    col.receiveShadow = true;
    groups.portico.add(col);
    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.48, 0.34, 16), trim);
    capital.position.set(x, 5.55, z);
    groups.portico.add(capital);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.28, 16), trim);
    base.position.set(x, 0.48, z);
    groups.portico.add(base);
  }

  // Curved balcony slab and continuous railing.
  for (let i = 0; i < arcPoints.length - 1; i++) {
    const [x1, z1] = arcPoints[i];
    const [x2, z2] = arcPoints[i + 1];
    const dx = x2 - x1, dz = z2 - z1;
    const length = Math.hypot(dx, dz);
    const slab = box(groups.balcony, (x1 + x2) / 2, 5.85, (z1 + z2) / 2, length + 0.12, 0.5, 1.05, lightStone);
    slab.rotation.y = Math.atan2(dx, dz);
    beam(groups.balcony, [x1, 6.25, z1 + 0.45], [x2, 6.25, z2 + 0.45], 0.09, trim);
    for (let j = 1; j <= 3; j++) {
      const f = j / 4;
      const x = x1 + dx * f, z = z1 + dz * f + 0.45;
      beam(groups.balcony, [x, 6.0, z], [x, 6.25, z], 0.045, metal);
    }
  }

  // Front wall fenestration: repeated arched openings below, narrow vertical windows above.
  const lowerXs = [-12.0, -8.0, -4.0, 4.0, 8.0, 12.0];
  lowerXs.forEach(x => frontWindow(x, 8.9, 6.83, 1.55, 3.0, true));
  const upperXs = [-11.6, -8.6, -5.6, -2.6, 2.6, 5.6, 8.6, 11.6];
  upperXs.forEach(x => frontWindow(x, 13.25, 6.82, 1.05, 2.0, false));

  // Entrance doors and a recessed central portal.
  box(groups.facade, 0, 2.65, 6.88, 4.0, 4.4, 0.18, recess);
  box(groups.facade, -1.0, 2.45, 7.02, 1.55, 3.8, 0.12, metal);
  box(groups.facade, 1.0, 2.45, 7.02, 1.55, 3.8, 0.12, metal);
  box(groups.facade, 0, 4.95, 7.05, 4.7, 0.24, 0.32, lightStone);

  // Horizontal stone courses and engraved-looking façade divisions.
  for (let y = 1.0; y < 15.5; y += 1.05) {
    beam(groups.facade, [-15.3, y, 6.86], [15.3, y, 6.86], 0.025, trim, 6);
  }
  for (let x = -14; x <= 14; x += 2.0) {
    beam(groups.facade, [x, 6.2, 6.88], [x, 15.8, 6.88], 0.018, trim, 6);
  }

  // Roof parapets and modest rooftop service structures.
  box(groups.roof, 0, 14.35, 0, 28.0, 0.35, 12.8, trim);
  box(groups.roof, 0, 15.05, -0.6, 9.0, 1.1, 5.4, stone);
  for (let x = -13.4; x <= 13.4; x += 0.65) {
    beam(groups.roof, [x, 13.8, 6.8], [x, 14.2, 6.8], 0.035, metal);
  }
  beam(groups.roof, [-14.0, 14.2, 6.8], [14.0, 14.2, 6.8], 0.07, metal);

  // Side-wing interior rooms: open corridors connect them to the central hall.
  for (const wingData of wingTransforms) {
    const wingInterior = new THREE.Group();
    wingInterior.position.copy(wingData.position);
    wingInterior.rotation.y = wingData.rotation;
    groups.interior.add(wingInterior);
    box(wingInterior, wingData.side * 3.2, 0.0, -3.2, 14.6, 0.25, 8.7, paving);
    box(wingInterior, wingData.side * 10.45, 4.2, -3.2, 0.3, 8.4, 8.8, lightStone);
    box(wingInterior, wingData.side * 3.2, 4.2, -7.45, 14.6, 8.4, 0.3, lightStone);
    for (const x of [wingData.side * 0.2, wingData.side * 6.2]) {
      // Partition walls are split into two segments, leaving a door opening.
      box(wingInterior, x, 3.9, -6.15, 0.22, 7.8, 2.5, lightStone);
      box(wingInterior, x, 3.9, -0.25, 0.22, 7.8, 2.0, lightStone);
    }
    for (let i = 0; i < 4; i++) {
      const z = -6.0 + i * 1.8;
      box(wingInterior, wingData.side * 9.9, 3.0, z, 0.16, 1.0, 0.9, trim);
    }
  }

  // Simplified interior mode: the opaque exterior shell is hidden while this
  // non-survey interior illustration is shown. The entry is intentionally open.
  const interiorFloor = new THREE.Mesh(new THREE.BoxGeometry(25.5, 0.35, 11.5), paving);
  interiorFloor.position.set(0, 0.15, -0.1);
  interiorFloor.receiveShadow = true;
  groups.interior.add(interiorFloor);
  box(groups.interior, -12.55, 7.4, -0.1, 0.35, 14.5, 11.2, lightStone);
  box(groups.interior, 12.55, 7.4, -0.1, 0.35, 14.5, 11.2, lightStone);
  box(groups.interior, 0, 7.4, -5.55, 25.2, 14.5, 0.35, lightStone);
  box(groups.interior, 0, 14.45, -0.1, 25.2, 0.3, 11.2, trim);
  // Interior piers and repeated study benches provide scale and depth cues.
  for (const x of [-9, -4.5, 0, 4.5, 9]) {
    box(groups.interior, x, 6.9, -0.1, 0.42, 13.5, 0.42, trim);
  }
  for (let row = 0; row < 5; row++) {
    const z = 3.7 - row * 1.85;
    for (const x of [-7.5, -3.8, 0, 3.8, 7.5]) {
      box(groups.interior, x, 1.15, z, 2.65, 0.18, 0.72, stone);
      box(groups.interior, x, 0.62, z + 0.38, 2.45, 0.16, 0.18, trim);
      box(groups.interior, x - 1.05, 0.62, z, 0.16, 0.9, 0.16, trim);
      box(groups.interior, x + 1.05, 0.62, z, 0.16, 0.9, 0.16, trim);
    }
  }
  box(groups.interior, 0, 2.2, -4.7, 5.2, 3.8, 0.45, stone);
  box(groups.interior, 0, 4.25, -4.42, 4.4, 0.18, 0.18, trim);

  // Long approach stairs, raised forecourt and restrained planting.
  box(groups.terrain, 0, -0.42, 12.0, 37, 0.55, 25, paving);
  for (let i = 0; i < 9; i++) {
    const y = -0.08 + i * 0.18;
    const z = 22.0 - i * 1.25;
    box(groups.terrain, 0, y, z, 11.5 + i * 0.25, 0.22, 1.35, lightStone);
  }
  for (const side of [-1, 1]) {
    box(groups.terrain, side * 11.5, 0.15, 14.0, 3.2, 0.55, 5.2, green);
    for (let i = 0; i < 4; i++) {
      const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85 + (i % 2) * 0.22, 1), green);
      shrub.position.set(side * (10.7 + (i % 2) * 1.1), 0.75, 12.6 + i * 1.0);
      shrub.scale.y = 0.7;
      shrub.castShadow = true;
      groups.terrain.add(shrub);
    }
  }

  let interiorMode = false;
  const exteriorGroups = ['mainMass', 'wings', 'portico', 'balcony', 'facade', 'roof'];
  function setInterior(value) {
    interiorMode = Boolean(value);
    exteriorGroups.forEach(key => { groups[key].visible = !interiorMode; });
    groups.interior.visible = interiorMode;
  }
  setInterior(false);

  return {
    canEnter: true,
    enterPosition: new THREE.Vector3(0, 1.7, 4.7),
    enterTarget: new THREE.Vector3(0, 1.7, -4.5),
    layers: Object.fromEntries(Object.entries(groups).map(([key, object]) => [key, { label: labels[key], object }])),
    setInterior,
    setWireframe(value) {
      Object.values(groups).forEach(group => group.traverse(object => {
        if (object.isMesh && object.material) {
          if (Array.isArray(object.material)) object.material.forEach(material => material.wireframe = value);
          else object.material.wireframe = value;
        }
      }));
    },
    dispose() {
      Object.values(groups).forEach(group => {
        group.traverse(object => object.geometry?.dispose());
        root.remove(group);
      });
      scene.remove(root);
    }
  };
}
