/**
 * 《奶蛙异常区》M1 核心引擎：Three.js 单上下文离屏实时 3D 骨骼渲染器
 *  - 全局严格仅创建 1 个共享离屏 WebGLRenderer（零上下文泄漏、支持 contextlost 自愈）
 *  - 加载 Blender 导出的 4 个真实绑骨 .glb（hero_naiwa / hero_naishu / hero_naidan / hero_naikang）
 *  - 实时驱动 12 条独立骨骼动画剪辑（Idle / Walk / Run / Dash / Attack / Reload / Swim / Hit / Ult / Laugh / Think / Glimpse）
 *  - 实时切换 3D 表情组（Face_Normal / Laugh / Think / Glimpse / Hit）与 3D 皮肤挂件（Skin_*）
 *  - 严格对齐 isoMath.js 34° 等距视角与 360° 世界朝向转向
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { COS_Y, SIN_Y, SIN_P, COS_P } from './isoMath.js';
import { createWeapon3DSet } from './weapon3DMeshes.js';

const RENDER_RES = 320;
const MODEL_IDS = ['naiwa', 'naishu', 'naidan', 'naikang'];

let renderer = null;
let scene = null;
let camera = null;
let stageRoot = null;
let fallbackTimer = null;
let contextLost = false;
let webglUnavailable = false;
let preloadStarted = false;

const loader = new GLTFLoader();
const modelStore = new Map(); // charId -> { status, root, mixer, clips, actions, faceNodes, skinNodes, boneNames }
const activeInstances = {
  game: { charId: null, currentClip: '', currentFace: '', currentSkin: '', currentYaw: 0, initialized: false },
  roster: { charId: null, currentClip: '', currentFace: '', currentSkin: '', lastTickMs: 0 },
};

// Also cache cloned runtime state for roster if roster shows a different char or pose simultaneously
const rosterStore = new Map();

function ensureRenderer() {
  if (webglUnavailable) return false;
  if (renderer) return !contextLost;

  try {
    const offCanvas = document.createElement('canvas');
    renderer = new THREE.WebGLRenderer({
      canvas: offCanvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(RENDER_RES, RENDER_RES, false);
    renderer.setClearColor(0x000000, 0);
    // Preserve authentic soft-vinyl mango-yellow (#EDB226) & cream belly (#F7E4C0) with zero ACES washout!
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    offCanvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      contextLost = true;
    });
    offCanvas.addEventListener('webglcontextrestored', () => {
      contextLost = false;
    });

    scene = new THREE.Scene();
    stageRoot = new THREE.Group();
    scene.add(stageRoot);

    // Calibrated 3-point warm softbox lighting compensating Three.js PBR 1/pi attenuation -> bright #EDB226!
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0xffd278, 1.85);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffcf4, 2.05);
    key.position.set(-1.8, 3.2, 3.4);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xffe6a8, 0.95);
    fill.position.set(2.4, 1.8, 2.6);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xfff0c4, 0.80);
    rim.position.set(0.4, 2.6, -2.8);
    scene.add(rim);

    camera = new THREE.OrthographicCamera(-0.82, 0.82, 0.82, -0.82, 0.1, 20);
    setCameraMode('game', 0, 0);

    fallbackTimer = new THREE.Timer();
    fallbackTimer.connect(document);

    exposeDebugProbe();
    return true;
  } catch (err) {
    webglUnavailable = true;
    renderer = null;
    console.warn('[hero3D] WebGL unavailable, falling back to 2D .webp sprites:', err);
    return false;
  }
}

function setCameraMode(mode, orbitYaw = 0, orbitPitch = 0) {
  if (!camera) return;
  const radius = 5.5;
  if (mode === 'roster') {
    const ext = 0.78;
    camera.left = -ext; camera.right = ext; camera.top = ext; camera.bottom = -ext;
    camera.updateProjectionMatrix();
    const pitch = Math.max(-0.22, Math.min(0.68, 0.24 + orbitPitch));
    const py = Math.sin(pitch) * radius;
    const horiz = Math.cos(pitch) * radius;
    camera.position.set(Math.sin(orbitYaw) * horiz, 0.54 + py, Math.cos(orbitYaw) * horiz);
    camera.lookAt(0, 0.54, 0);
  } else {
    const ext = 1.04;
    camera.left = -ext; camera.right = ext; camera.top = ext; camera.bottom = -ext;
    camera.updateProjectionMatrix();
    camera.position.set(0, 0.52 + SIN_P * radius, COS_P * radius);
    camera.lookAt(0, 0.52, 0);
  }
}

function setupRigInstance(gltfScene, clips) {
  const root = gltfScene;
  const mixer = new THREE.AnimationMixer(root);
  const actions = new Map();
  const faceNodes = [];
  const skinNodes = [];
  const boneNames = new Set();
  const bones = {};

  root.traverse((node) => {
    if (node.isBone) {
      boneNames.add(node.name);
      bones[node.name] = node;
    }
    if (node.name && node.name.startsWith('Face_')) {
      faceNodes.push(node);
    } else if (node.name && node.name.startsWith('Skin_')) {
      skinNodes.push(node);
    }
    if (node.isMesh && node.material) {
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      const hasColorAttr = Boolean(node.geometry?.attributes?.color);
      for (const m of mats) {
        if (hasColorAttr) m.vertexColors = true;
        m.needsUpdate = true;
      }
      node.frustumCulled = false;
    }
  });

  for (const clip of clips) {
    const act = mixer.clipAction(clip);
    // One-shot burst clips play once & clamp unless looped intentionally (Dash/Attack/Hit/Ult/Glimpse)
    if (['Attack', 'Hit', 'Ult', 'Glimpse'].includes(clip.name)) {
      act.setLoop(THREE.LoopOnce, 1);
      act.clampWhenFinished = true;
    } else {
      act.setLoop(THREE.LoopRepeat, Infinity);
    }
    actions.set(clip.name, act);
  }

  const weaponMount = new THREE.Group();
  const weaponRig = createWeapon3DSet();
  weaponMount.add(weaponRig.root);
  weaponMount.visible = false;
  root.add(weaponMount);

  return { root, mixer, clips, actions, faceNodes, skinNodes, boneNames, bones, weaponMount, weaponRig };
}

function applyFaceAndSkinVisibility(entry, faceMode, skinId) {
  const fPrefix = `Face_${faceMode}_`;
  for (const n of entry.faceNodes) {
    n.visible = n.name.startsWith(fPrefix);
  }
  const sPrefix = skinId ? `Skin_${skinId}_` : '__none__';
  for (const n of entry.skinNodes) {
    n.visible = n.name.startsWith(sPrefix);
  }
}

function playClipSmooth(entry, instState, clipName, fadeSec = 0.12, timeScale = 1.0, forceRestart = false) {
  const nextAct = entry.actions.get(clipName) || entry.actions.get('Idle');
  if (!nextAct) return;

  const actualName = nextAct.getClip().name;
  nextAct.setEffectiveTimeScale(timeScale);

  if (instState.currentClip === actualName && !forceRestart) {
    return;
  }

  const prevAct = instState.currentClip ? entry.actions.get(instState.currentClip) : null;
  nextAct.reset();
  nextAct.setEffectiveWeight(1);
  nextAct.enabled = true;
  nextAct.play();

  if (prevAct && prevAct !== nextAct) {
    prevAct.crossFadeTo(nextAct, fadeSec, false);
  }
  instState.currentClip = actualName;
}

function shortestAngleDiff(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function loadCharacterGLB(charId) {
  if (modelStore.has(charId)) return modelStore.get(charId);
  const record = { status: 'loading', gltf: null, entry: null };
  modelStore.set(charId, record);

  loader.load(
    `./assets/models/hero_${charId}.glb`,
    (gltf) => {
      record.status = 'ready';
      record.gltf = gltf;
      record.entry = setupRigInstance(gltf.scene, gltf.animations || []);
      // Activate Idle immediately so first render is already in natural rest pose
      const idle = record.entry.actions.get('Idle');
      if (idle) idle.play();
      exposeDebugProbe();
    },
    undefined,
    (err) => {
      record.status = 'error';
      console.warn(`[hero3D] Failed to load hero_${charId}.glb:`, err);
    }
  );
  return record;
}

export function preloadHero3DModels() {
  if (preloadStarted) return;
  preloadStarted = true;
  ensureRenderer();
  for (const id of MODEL_IDS) {
    loadCharacterGLB(id);
  }
}

function attachOnlyRoot(root) {
  if (!stageRoot) return;
  for (let i = stageRoot.children.length - 1; i >= 0; i--) {
    if (stageRoot.children[i] !== root) {
      stageRoot.remove(stageRoot.children[i]);
    }
  }
  if (root.parent !== stageRoot) {
    stageRoot.add(root);
  }
}

function exposeDebugProbe() {
  if (typeof window === 'undefined') return;
  const loaded = {};
  for (const [id, rec] of modelStore.entries()) {
    if (rec.status === 'ready' && rec.entry) {
      loaded[id] = {
        clips: Array.from(rec.entry.actions.keys()),
        bones: rec.entry.boneNames.size,
        faces: rec.entry.faceNodes.length,
        skins: rec.entry.skinNodes.length,
      };
    }
  }
  window.__hero3D = {
    ready: Object.keys(loaded).length > 0 && !webglUnavailable && !contextLost,
    webglUnavailable,
    contextLost,
    loadedChars: Object.keys(loaded),
    details: loaded,
    currentChar: activeInstances.game.charId || activeInstances.roster.charId || 'naiwa',
    currentClip: activeInstances.game.currentClip || activeInstances.roster.currentClip || 'Idle',
    currentFace: activeInstances.game.currentFace || 'Normal',
    currentSkin: activeInstances.game.currentSkin || 'default',
    currentYawDeg: Math.round((activeInstances.game.currentYaw * 180) / Math.PI),
    drawCalls: renderer ? renderer.info.render.calls : 0,
  };
}

/**
 * 局内主角真 3D 骨骼动作与 360° 朝向实时渲染接口（每帧返回透明底 Canvas，未就绪返回 null）
 */
const _tmpV1 = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _tmpV3 = new THREE.Vector3();
const _tmpQ1 = new THREE.Quaternion();
const _tmpQ2 = new THREE.Quaternion();
const _tmpQ3 = new THREE.Quaternion();

/**
 * Shortest-arc bone aiming: points `bone`'s +Y axis directly toward `targetInRoot`
 * (relative to `root` local coordinates), preserving organic limb twist!
 */
function aimBoneLocalYToRootPoint(bone, root, targetInRoot, blend = 1.0) {
  if (!bone || !root) return;
  root.updateMatrixWorld(true);
  _tmpV1.copy(targetInRoot).applyMatrix4(root.matrixWorld);
  _tmpV2.setFromMatrixPosition(bone.matrixWorld);
  _tmpV1.sub(_tmpV2);
  if (_tmpV1.lengthSq() < 1e-6) return;
  _tmpV1.normalize();

  bone.getWorldQuaternion(_tmpQ1);
  _tmpV3.set(0, 1, 0).applyQuaternion(_tmpQ1).normalize();
  _tmpQ2.setFromUnitVectors(_tmpV3, _tmpV1);
  if (blend < 0.999) {
    _tmpQ3.identity().slerp(_tmpQ2, blend);
    _tmpQ2.copy(_tmpQ3);
  }
  _tmpQ2.multiply(_tmpQ1); // desired world quaternion

  if (bone.parent) {
    bone.parent.getWorldQuaternion(_tmpQ3);
    _tmpQ3.invert().multiply(_tmpQ2);
    bone.quaternion.copy(_tmpQ3);
  } else {
    bone.quaternion.copy(_tmpQ2);
  }
  bone.updateMatrixWorld(true);
}

/**
 * Snap 3D hand bones + weaponMount socket to grip, brace, recoil, or swing any of the 4 weapons!
 */
function applyWeaponHoldAndPose(entry, charId, opts) {
  const wm = entry.weaponMount;
  const wr = entry.weaponRig;
  if (!wm || !wr) return;

  const emote = opts.activeEmote || 'idle';
  const showWeapon = Boolean(opts.weaponId)
    && emote === 'idle'
    && !opts.inWater
    && !opts.ultAirborne
    && !(opts.dashTimer > 0)
    && !(opts.hitFlash > 0.08);

  if (!showWeapon) {
    wm.visible = false;
    return;
  }

  wm.visible = true;
  const wid = opts.weaponId;
  const atk = Math.max(0, Math.min(1, opts.attackAnim || 0));
  const kick = atk > 0 ? Math.sin(atk * Math.PI) : 0;
  const swapPop = Math.max(0, Math.min(1, opts.weaponSwapPop || 0));
  const popScale = swapPop > 0.01 ? (1 + Math.sin(swapPop * Math.PI) * 0.28) : 1;

  wr.setWeapon(wid, opts.weaponTierColor || '#2EE6A6', charId === 'naidan');

  // Ensure root transform matches identity when computing root-space bone sockets
  entry.root.rotation.set(0, 0, 0);
  entry.root.updateMatrixWorld(true);

  if (charId === 'naidan') {
    // Armless egg hero: weapon rests snugly against side flank via bracket
    let wpRotX = -0.34 * kick + swapPop * 0.45;
    let wpRotY = 0;
    let wpPosX = -0.25;
    let wpPosY = 0.56;
    let wpPosZ = 0.12 - 0.07 * kick;
    if (wid === 'mega_slap' && atk > 0) {
      const prog = 1 - atk;
      const sw = Math.sin(Math.min(1, prog * 1.35) * Math.PI);
      const dir = (opts.slapCombo || 1) % 2 === 1 ? 1 : -1;
      wpPosX = -0.24 + sw * 0.28 * dir;
      wpPosZ = 0.18 + sw * 0.14;
      wpRotY = dir * (sw * 1.45 - 0.35);
    }
    wm.position.set(wpPosX, wpPosY, wpPosZ);
    wm.rotation.set(wpRotX, wpRotY, 0);
    wm.scale.setScalar(popScale * 0.94);
    return;
  }

  const uaR = entry.bones.UpperArm_R;
  const faR = entry.bones.Forearm_R;
  const uaL = entry.bones.UpperArm_L;
  const faL = entry.bones.Forearm_L;
  const chest = entry.bones.Chest;

  if (opts.reloadTimer > 0) {
    // Reload NLA clip already pulls hands together over chest; seat gun cleanly at right paw!
    if (faR) {
      _tmpV1.set(0, 0.132, 0).applyMatrix4(faR.matrixWorld);
      wm.position.copy(_tmpV1);
    } else {
      wm.position.set(-0.08, 0.56, 0.25);
    }
    wm.rotation.set(-0.22, 0.78, 0.42);
    wm.scale.setScalar(popScale);
    return;
  }

  let wpPitch = -0.32 * kick + swapPop * 0.55;
  let wpYaw = 0;
  let wpRoll = 0;

  if (wid === 'mega_slap') {
    if (atk > 0) {
      const prog = 1 - atk;
      const sw = Math.sin(Math.min(1, prog * 1.35) * Math.PI);
      const dir = (opts.slapCombo || 1) % 2 === 1 ? 1 : -1;
      if (chest) chest.rotation.y += dir * 0.34 * sw;
      if (uaR) aimBoneLocalYToRootPoint(uaR, entry.root, new THREE.Vector3(-0.27 + sw * 0.24 * dir, 0.67 - 0.10 * sw, 0.18 + 0.14 * sw));
      if (faR) aimBoneLocalYToRootPoint(faR, entry.root, new THREE.Vector3(-0.25 + sw * 0.42 * dir, 0.68 - 0.14 * sw, 0.34 + 0.12 * sw));
      wpYaw = dir * (-0.55 + sw * 1.55);
      wpRoll = -0.35 * dir;
      wpPitch = 0.14 * sw;
    } else {
      if (uaR) aimBoneLocalYToRootPoint(uaR, entry.root, new THREE.Vector3(-0.26, 0.68, 0.16));
      if (faR) aimBoneLocalYToRootPoint(faR, entry.root, new THREE.Vector3(-0.25, 0.75, 0.30));
      wpYaw = -0.25;
      wpRoll = -0.22;
      wpPitch = -0.18;
    }
  } else if (wid === 'glitch_beam' || wid === 'lychee_mortar') {
    // Two-handed heavy cannon hold: Right grips rear, Left reaches forward to brace barrel!
    if (uaR) aimBoneLocalYToRootPoint(uaR, entry.root, new THREE.Vector3(-0.22, 0.54, 0.19 - 0.03 * kick));
    if (faR) aimBoneLocalYToRootPoint(faR, entry.root, new THREE.Vector3(-0.15, 0.51 + 0.04 * kick, 0.35 - 0.09 * kick));
    if (uaL) aimBoneLocalYToRootPoint(uaL, entry.root, new THREE.Vector3(0.15, 0.53, 0.23 - 0.03 * kick));
    if (faL) aimBoneLocalYToRootPoint(faL, entry.root, new THREE.Vector3(-0.04, 0.51 + 0.03 * kick, 0.43 - 0.08 * kick));
    wpYaw = 0.16;
    wpPitch = -0.28 * kick + swapPop * 0.55;
  } else {
    // Bubble pistol single-hand extend & aim forward
    if (uaR) aimBoneLocalYToRootPoint(uaR, entry.root, new THREE.Vector3(-0.23, 0.56, 0.22 - 0.03 * kick));
    if (faR) aimBoneLocalYToRootPoint(faR, entry.root, new THREE.Vector3(-0.17, 0.54 + 0.04 * kick, 0.40 - 0.09 * kick));
    wpYaw = 0.05;
    wpPitch = -0.36 * kick + swapPop * 0.55;
  }

  if (faR) {
    _tmpV1.set(0, 0.132, 0).applyMatrix4(faR.matrixWorld);
    wm.position.copy(_tmpV1);
  } else {
    wm.position.set(-0.18, 0.54, 0.36);
  }
  wm.rotation.set(wpPitch, wpYaw, wpRoll);
  wm.scale.setScalar(popScale);
}

export function renderInGameHero3D(dtInput, state) {
  if (!ensureRenderer()) return null;
  const charId = state.charId || 'naiwa';
  const rec = loadCharacterGLB(charId);
  if (rec.status !== 'ready' || !rec.entry) return null;

  const entry = rec.entry;
  const st = activeInstances.game;
  if (st.charId !== charId) {
    st.charId = charId;
    st.currentClip = '';
    st.initialized = false;
  }

  let dt = dtInput;
  if (!Number.isFinite(dt) || dt <= 0) {
    fallbackTimer.update();
    dt = Math.min(0.05, Math.max(0.001, fallbackTimer.getDelta() || 0.016));
  } else {
    dt = Math.min(0.05, Math.max(0.001, dt));
  }

  // 1. Determine active animation clip & facial expression group by clear state priority
  const emote = state.activeEmote || 'idle';
  let targetClip = 'Idle';
  let faceMode = 'Normal';
  let timeScale = 1.0;
  let fadeSec = 0.11;

  if (state.ultAirborne) {
    targetClip = 'Ult';
    faceMode = 'Laugh';
  } else if (state.hitFlash > 0.08) {
    targetClip = 'Hit';
    faceMode = 'Hit';
    fadeSec = 0.06;
  } else if (state.dashTimer > 0) {
    targetClip = 'Dash';
    faceMode = charId === 'naidan' ? 'Normal' : 'Glimpse';
    fadeSec = 0.06;
  } else if (emote === 'laugh') {
    targetClip = 'Laugh';
    faceMode = 'Laugh';
  } else if (emote === 'think') {
    targetClip = 'Think';
    faceMode = 'Think';
  } else if (emote === 'glimpse') {
    targetClip = 'Glimpse';
    faceMode = 'Glimpse';
  } else if (state.inWater) {
    targetClip = 'Swim';
    faceMode = 'Normal';
    timeScale = state.moveSpeed > 0.4 ? 1.25 : 0.72;
  } else if (state.reloadTimer > 0) {
    targetClip = 'Reload';
    faceMode = 'Normal';
  } else if (state.moveSpeed > 0.4) {
    if (state.speedBoost || state.moveSpeed > 9.4) {
      targetClip = 'Run';
      timeScale = Math.max(0.9, Math.min(1.5, state.moveSpeed / 8.5));
    } else {
      targetClip = 'Walk';
      timeScale = Math.max(0.85, Math.min(1.45, state.moveSpeed / 6.2));
    }
  } else if (state.attackAnim > 0.15 && state.weaponId !== 'mega_slap') {
    targetClip = 'Idle';
    faceMode = 'Normal';
  }

  // 2. Apply visibility for faces + 3D skin props & play smooth skeletal animation
  if (st.currentFace !== faceMode || st.currentSkin !== (state.skinId || '')) {
    applyFaceAndSkinVisibility(entry, faceMode, state.skinId || '');
    st.currentFace = faceMode;
    st.currentSkin = state.skinId || '';
  }
  playClipSmooth(entry, st, targetClip, fadeSec, timeScale);
  entry.mixer.update(dt);

  // 2.5 Snap 3D arms & weaponMount to paw grip (true 3D occlusion + slap swing + recoil!)
  applyWeaponHoldAndPose(entry, charId, state);

  // 3. 360° Smooth World Yaw Orientation matching isoMath.js projection
  const facing = Number.isFinite(state.facing) ? state.facing : -Math.PI * 0.5;
  const dx = Math.cos(facing);
  const dz = Math.sin(facing);
  const camRight = dx * COS_Y - dz * SIN_Y;
  const camFront = dx * SIN_Y + dz * COS_Y;
  let targetYaw = Math.atan2(camRight, camFront);

  // Showcase poses face toward viewer slightly for maximum clarity
  if (emote === 'laugh' || emote === 'think') {
    targetYaw = 0.24;
  } else if (emote === 'glimpse') {
    targetYaw = 0.92; // Matches Glimpse bone twist so head snaps directly at camera!
  }

  if (!st.initialized) {
    st.currentYaw = targetYaw;
    st.initialized = true;
  } else {
    const diff = shortestAngleDiff(st.currentYaw, targetYaw);
    const alpha = 1 - Math.exp(-15 * dt);
    st.currentYaw += diff * alpha;
  }

  entry.root.rotation.set(0, st.currentYaw, 0);
  attachOnlyRoot(entry.root);
  setCameraMode('game');
  renderer.render(scene, camera);
  exposeDebugProbe();
  return renderer.domElement;
}

/**
 * 仓库「角色 / 皮肤」衣柜 360° 可拖拽旋转真 3D 展台渲染器（复用全局唯一离屏 WebGLRenderer）
 */
export function renderRosterHero3D(targetCanvas, dtInput, opts) {
  if (!targetCanvas || !ensureRenderer()) return false;
  const charId = opts?.charId || 'naiwa';
  const rec = loadCharacterGLB(charId);
  if (rec.status !== 'ready' || !rec.entry) return false;

  const entry = rec.entry;
  const st = activeInstances.roster;
  if (st.charId !== charId) {
    st.charId = charId;
    st.currentClip = '';
  }

  const dt = Math.min(0.05, Math.max(0.001, Number.isFinite(dtInput) ? dtInput : 0.016));
  const animKey = opts?.animName || 'Idle';
  const faceMap = {
    Idle: 'Normal',
    Walk: 'Normal',
    Run: 'Normal',
    Dash: charId === 'naidan' ? 'Normal' : 'Glimpse',
    Attack: 'Normal',
    Reload: 'Normal',
    Swim: 'Normal',
    Hit: 'Hit',
    Ult: 'Laugh',
    Laugh: 'Laugh',
    Think: 'Think',
    Glimpse: 'Glimpse',
  };
  const faceMode = faceMap[animKey] || 'Normal';
  const skinId = opts?.skinId || '';

  applyFaceAndSkinVisibility(entry, faceMode, skinId);
  const clipChanged = st.currentClip !== animKey;
  playClipSmooth(entry, st, animKey, 0.14, 1.0, clipChanged && ['Attack', 'Glimpse', 'Dash', 'Ult', 'Hit'].includes(animKey));
  entry.mixer.update(dt);
  if (animKey === 'Attack' || animKey === 'Reload') {
    applyWeaponHoldAndPose(entry, charId, {
      weaponId: animKey === 'Attack' ? 'bubble_pistol' : 'bubble_pistol',
      weaponTierColor: '#FFD166',
      attackAnim: animKey === 'Attack' ? 0.55 : 0,
      reloadTimer: animKey === 'Reload' ? 0.5 : 0,
      activeEmote: 'idle',
    });
  } else if (entry.weaponMount) {
    entry.weaponMount.visible = false;
  }

  // Wait for OneShot animations on roster preview to replay gracefully if looped manually or keep readable
  if (clipChanged) st.lastTickMs = performance.now();

  entry.root.rotation.set(0, 0, 0);
  attachOnlyRoot(entry.root);
  setCameraMode('roster', opts?.orbitYaw || 0, opts?.orbitPitch || 0);
  renderer.render(scene, camera);

  const ctx2d = targetCanvas.getContext('2d');
  if (ctx2d) {
    ctx2d.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx2d.drawImage(renderer.domElement, 0, 0, targetCanvas.width, targetCanvas.height);
  }
  exposeDebugProbe();
  return true;
}
