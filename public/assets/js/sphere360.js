import * as THREE from '../vendor/three.module.js';

export function createSphere360View(container, src, orientation = { yaw: 0, pitch: 0 }) {
  const viewport = document.createElement('div');
  viewport.className = 'sphere-viewport';
  container.append(viewport);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
  camera.rotation.order = 'YXZ';
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  viewport.append(renderer.domElement);
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Vue 360 degrés. Glissez ou utilisez les flèches pour orienter la caméra.');
  let disposed = false;
  let geometry = null;
  let material = null;
  let texture = null;
  let yaw = THREE.MathUtils.degToRad(orientation?.yaw ?? 0);
  let pitch = THREE.MathUtils.degToRad(orientation?.pitch ?? 0);
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let startYaw = 0;
  let startPitch = 0;
  let resolveReady;
  let rejectReady;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });

  function clampPitch(value) {
    const limit = Math.PI / 2 - 0.01;
    return Math.max(-limit, Math.min(limit, value));
  }

  function render() {
    camera.rotation.y = yaw;
    camera.rotation.x = clampPitch(pitch);
    renderer.render(scene, camera);
  }

  function resize() {
    const width = viewport.clientWidth || 1;
    const height = viewport.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  }

  function onPointerDown(event) {
    event.preventDefault();
    renderer.domElement.focus({ preventScroll: true });
    dragging = true;
    startX = event.clientX;
    startY = event.clientY;
    startYaw = yaw;
    startPitch = pitch;
    renderer.domElement.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    yaw = startYaw - (event.clientX - startX) * 0.005;
    pitch = startPitch - (event.clientY - startY) * 0.005;
    render();
  }

  function onPointerUp(event) {
    dragging = false;
    if (renderer.domElement.hasPointerCapture(event.pointerId)) renderer.domElement.releasePointerCapture(event.pointerId);
  }

  function onKeydown(event) {
    const step = 0.05;
    if (event.key === 'ArrowLeft') yaw += step;
    else if (event.key === 'ArrowRight') yaw -= step;
    else if (event.key === 'ArrowUp') pitch += step;
    else if (event.key === 'ArrowDown') pitch -= step;
    else return;
    event.preventDefault();
    render();
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointercancel', onPointerUp);
  renderer.domElement.addEventListener('keydown', onKeydown);
  window.addEventListener('resize', resize);
  resize();

  const loader = new THREE.TextureLoader();
  loader.load(src, loadedTexture => {
    if (disposed) {
      loadedTexture.dispose();
      return;
    }
    texture = loadedTexture;
    texture.colorSpace = THREE.SRGBColorSpace;
    geometry = new THREE.SphereGeometry(50, 60, 40);
    material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide });
    const sphere = new THREE.Mesh(geometry, material);
    scene.add(sphere);
    resize();
    resolveReady();
  }, undefined, () => {
    if (!disposed) rejectReady(new Error(`Image 360 introuvable : ${src}`));
  });

  return {
    ready,
    dispose() {
      if (disposed) return;
      disposed = true;
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('keydown', onKeydown);
      if (geometry) geometry.dispose();
      if (material) material.dispose();
      if (texture) texture.dispose();
      renderer.dispose();
      viewport.remove();
    }
  };
}
