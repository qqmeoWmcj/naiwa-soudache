/**
 * 《奶蛙异常区》M1 紧急增补：真 3D 手持武器模型组
 * - 统一本地原点约定：手掌握把中心 = (0, 0, 0)，枪口/掌面朝向 +Z，顶部朝向 +Y。
 * - 配合 hero3DRenderer.js 的骨骼手腕瞄准与后坐/扇掌动画，告别 2D 悬浮贴图。
 */

import * as THREE from 'three';

function makeMat(hex, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: opts.roughness ?? 0.48,
    metalness: opts.metalness ?? 0.08,
    emissive: new THREE.Color(opts.emissive ?? 0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity ?? 1,
  });
}

export function createWeapon3DSet() {
  const root = new THREE.Group();
  root.name = 'WeaponMountRig';

  const tierMat = makeMat('#2EE6A6', { roughness: 0.34, metalness: 0.18, emissive: '#1FD18D', emissiveIntensity: 0.25 });
  const inkMat = makeMat('#231E16', { roughness: 0.72, metalness: 0.04 });

  // Armless egg strap bracket (visible only for Naidan)
  const strapBracket = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16), makeMat('#7A562E', { roughness: 0.65 }));
  strapBracket.rotation.y = Math.PI * 0.5;
  strapBracket.position.set(0.02, 0.01, 0.04);
  strapBracket.visible = false;
  root.add(strapBracket);

  // 1. 脆皮啵啵泡枪 (bubble_pistol)
  const bubble = new THREE.Group();
  {
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.105, 0.058), inkMat);
    grip.position.set(0, -0.025, -0.01);
    grip.rotation.x = 0.22;
    bubble.add(grip);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.16, 6, 12), makeMat('#00D8F5', { roughness: 0.32 }));
    body.rotation.x = Math.PI * 0.5;
    body.position.set(0, 0.055, 0.09);
    bubble.add(body);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.036, 14), tierMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(0, 0.055, 0.13);
    bubble.add(collar);

    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), makeMat('#88F4FF', { roughness: 0.15, emissive: '#00C8EA', emissiveIntensity: 0.22, transparent: true, opacity: 0.88 }));
    tank.position.set(0, 0.118, 0.065);
    bubble.add(tank);

    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.046, 0.052, 14), makeMat('#FFFAE8', { roughness: 0.42 }));
    muzzle.rotation.x = Math.PI * 0.5;
    muzzle.position.set(0, 0.055, 0.215);
    bubble.add(muzzle);
  }

  // 2. 嘎嘎拍拍掌 (mega_slap)
  const slap = new THREE.Group();
  {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.20, 10), makeMat('#534E6E', { roughness: 0.55 }));
    shaft.rotation.x = Math.PI * 0.5;
    shaft.position.set(0, 0.015, 0.08);
    slap.add(shaft);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.068, 0.18), makeMat('#FFB608', { roughness: 0.38 }));
    palm.position.set(0, 0.02, 0.23);
    slap.add(palm);

    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.074, 0.045), tierMat);
    cuff.position.set(0, 0.02, 0.145);
    slap.add(cuff);

    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), tierMat);
    gem.scale.set(1, 0.55, 1);
    gem.position.set(0, 0.058, 0.23);
    slap.add(gem);

    const fGeo = new THREE.CapsuleGeometry(0.024, 0.075, 5, 8);
    const fMat = makeMat('#FFD166', { roughness: 0.36 });
    [[-0.082, 0.34, -0.24], [-0.028, 0.36, -0.07], [0.028, 0.36, 0.07], [0.082, 0.34, 0.24]].forEach(([fx, fz, ry]) => {
      const fg = new THREE.Mesh(fGeo, fMat);
      fg.rotation.x = Math.PI * 0.5;
      fg.rotation.z = ry;
      fg.position.set(fx, 0.02, fz);
      slap.add(fg);
    });
  }

  // 3. 马赛克吸管炮 (glitch_beam)
  const beam = new THREE.Group();
  {
    const rearGrip = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.10, 0.054), inkMat);
    rearGrip.position.set(0, -0.025, -0.005);
    rearGrip.rotation.x = 0.18;
    beam.add(rearGrip);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.38, 14), makeMat('#FF3B7F', { roughness: 0.32 }));
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.052, 0.15);
    beam.add(barrel);

    const bandMat = makeMat('#00E5FF', { roughness: 0.22, emissive: '#00E5FF', emissiveIntensity: 0.32 });
    for (const bz of [0.07, 0.21]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.034, 14), bandMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(0, 0.052, bz);
      beam.add(band);
    }

    const frontGrip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.095, 0.046), inkMat);
    frontGrip.position.set(0.01, -0.015, 0.175);
    beam.add(frontGrip);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.050, 0.068, 14), tierMat);
    nozzle.rotation.x = Math.PI * 0.5;
    nozzle.position.set(0, 0.052, 0.36);
    beam.add(nozzle);
  }

  // 4. 荔枝爆竹筒 (lychee_mortar)
  const mortar = new THREE.Group();
  {
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.10, 0.054), inkMat);
    grip.position.set(0, -0.025, 0);
    grip.rotation.x = 0.2;
    mortar.add(grip);

    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.34, 16), makeMat('#D64538', { roughness: 0.42 }));
    tube.rotation.x = Math.PI * 0.5;
    tube.position.set(0, 0.062, 0.14);
    mortar.add(tube);

    const bandMat = makeMat('#F6C647', { roughness: 0.28, metalness: 0.45 });
    for (const bz of [0.04, 0.16, 0.27]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.026, 16), bandMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.set(0, 0.062, bz);
      mortar.add(ring);
    }

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.016, 8, 16), tierMat);
    rim.position.set(0, 0.062, 0.312);
    mortar.add(rim);

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), makeMat('#FFE27A', { emissive: '#FF8A2B', emissiveIntensity: 0.4 }));
    core.position.set(0, 0.062, 0.305);
    mortar.add(core);
  }

  const map = {
    bubble_pistol: bubble,
    mega_slap: slap,
    glitch_beam: beam,
    lychee_mortar: mortar,
  };
  Object.values(map).forEach((g) => {
    g.visible = false;
    root.add(g);
  });

  return {
    root,
    setWeapon(id, tierColor = '#2EE6A6', showBracket = false) {
      strapBracket.visible = Boolean(showBracket);
      for (const [k, g] of Object.entries(map)) {
        g.visible = k === id;
      }
      if (!map[id]) bubble.visible = true;
      tierMat.color.set(tierColor || '#2EE6A6');
      tierMat.emissive.set(tierColor || '#2EE6A6');
    },
  };
}
