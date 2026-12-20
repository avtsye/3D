export function createPisa(THREE, scene) {
  const marble = new THREE.MeshStandardMaterial({ color: 0xd8cfb9, roughness: 0.78 });
  const shadow = new THREE.MeshStandardMaterial({ color: 0x918875, roughness: 0.88 });
  const floor = new THREE.MeshStandardMaterial({ color: 0xb8ad96, roughness: 0.9 });
  const tower = new THREE.Group();
  tower.rotation.z = -0.075;
  const groups = {
    foundation: new THREE.Group(),
    arcade: new THREE.Group(),
    columns: new THREE.Group(),
    upper: new THREE.Group()
  };
  const labels = {
    foundation: 'יסודות ובסיס',
    arcade: 'קומת הקשתות התחתונה',
    columns: 'שכבות העמודים והגלריות',
    upper: 'קומת הפעמונים והגג'
  };
  Object.values(groups).forEach(group => tower.add(group));
  scene.add(tower);

  function cylinder(group, radiusTop, radiusBottom, height, y, material = marble, radial = 48) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radial),
      material
    );
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  function beam(group, a, b, radius = 0.12, material = marble) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const direction = new THREE.Vector3().subVectors(end, start);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 10), material);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    mesh.castShadow = true;
    group.add(mesh);
  }
  function ring(group, y, radius, tube = 0.16, material = shadow) {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 64), material);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = y;
    mesh.castShadow = true;
    group.add(mesh);
  }

  // A simplified, dimensionally illustrative reconstruction of the eight-storey campanile.
  cylinder(groups.foundation, 5.25, 5.5, 0.8, 0.4, shadow);
  cylinder(groups.foundation, 5.0, 5.15, 1.05, 1.25, marble);
  ring(groups.foundation, 1.8, 4.98, 0.2);

  cylinder(groups.arcade, 4.55, 4.8, 3.0, 3.9, marble);
  cylinder(groups.arcade, 4.72, 4.72, 0.32, 2.35, floor);
  ring(groups.arcade, 5.35, 4.58, 0.18);
  ring(groups.arcade, 2.55, 4.78, 0.16);
  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * Math.PI * 2;
    const x = Math.cos(angle), z = Math.sin(angle);
    const a = [x * 4.48, 2.65, z * 4.48];
    const b = [x * 4.48, 5.25, z * 4.48];
    beam(groups.arcade, a, b, 0.13);
    const mid = [x * 4.48, 4.0, z * 4.48];
    const tangent = [-z, 0, x];
    beam(groups.arcade,
      [mid[0] - tangent[0] * 0.46, mid[1], mid[2] - tangent[2] * 0.46],
      [mid[0] + tangent[0] * 0.46, mid[1], mid[2] + tangent[2] * 0.46],
      0.1);
  }

  const galleryLevels = [7.0, 11.0, 15.0, 19.0, 23.0, 27.0];
  galleryLevels.forEach((y, index) => {
    const radius = 4.35 - index * 0.035;
    cylinder(groups.columns, radius - 0.14, radius, 0.34, y, floor);
    ring(groups.columns, y + 0.22, radius - 0.08, 0.12);
    ring(groups.columns, y - 0.22, radius - 0.08, 0.11);
    const count = 18;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const x = Math.cos(angle), z = Math.sin(angle);
      beam(groups.columns,
        [x * (radius - 0.12), y - 0.18, z * (radius - 0.12)],
        [x * (radius - 0.12), y + 0.18, z * (radius - 0.12)],
        0.105);
    }
    // Recessed-looking dark arcade band behind the outer columns.
    cylinder(groups.columns, radius - 0.32, radius - 0.32, 0.24, y, shadow);
    cylinder(groups.columns, radius - 0.4, radius - 0.4, 0.16, y + 0.03, marble);
  });

  cylinder(groups.upper, 3.95, 4.0, 2.8, 30.4, marble);
  ring(groups.upper, 31.9, 3.96, 0.2);
  cylinder(groups.upper, 3.45, 3.85, 1.0, 32.3, floor);
  cylinder(groups.upper, 2.75, 3.15, 2.5, 34.0, marble);
  ring(groups.upper, 35.2, 2.8, 0.18);
  cylinder(groups.upper, 2.25, 2.65, 1.2, 35.8, floor);
  cylinder(groups.upper, 1.55, 2.0, 1.0, 36.9, marble);
  cylinder(groups.upper, 0.35, 1.55, 0.7, 37.7, shadow);

  return {
    layers: Object.fromEntries(Object.entries(groups).map(([key, object]) => [key, { label: labels[key], object }])),
    setWireframe(value) {
      Object.values(groups).forEach(group => group.traverse(object => {
        if (object.isMesh) {
          if (Array.isArray(object.material)) object.material.forEach(material => material.wireframe = value);
          else object.material.wireframe = value;
        }
      }));
    },
    dispose() {
      Object.values(groups).forEach(group => {
        group.traverse(object => object.geometry?.dispose());
        tower.remove(group);
      });
      scene.remove(tower);
    }
  };
}
