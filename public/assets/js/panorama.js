export function createImageView(container, src, alt) {
  const wrapper = document.createElement('div');
  wrapper.className = 'image-view';
  const img = document.createElement('img');
  img.alt = alt;
  wrapper.append(img);
  container.append(wrapper);
  let disposed = false;
  let resolveReady;
  let rejectReady;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  img.addEventListener('load', () => {
    if (!disposed) resolveReady();
  }, { once: true });
  img.addEventListener('error', () => {
    if (!disposed) rejectReady(new Error(`Image introuvable : ${src}`));
  }, { once: true });
  img.src = src;
  return {
    ready,
    dispose() {
      if (disposed) return;
      disposed = true;
      img.removeAttribute('src');
      wrapper.remove();
    }
  };
}

export function createPanoramaView(container, src, alt, arrivalX = 0.5) {
  const viewport = document.createElement('div');
  viewport.className = 'panorama-viewport';
  viewport.tabIndex = 0;
  viewport.setAttribute('role', 'region');
  viewport.setAttribute('aria-label', `${alt || 'Panorama'}. Utilisez les flèches gauche et droite ou glissez pour vous déplacer.`);
  const img = document.createElement('img');
  img.alt = alt;
  img.draggable = false;
  viewport.append(img);
  container.append(viewport);
  let disposed = false;
  let initialised = false;
  let offset = 0;
  let minOffset = 0;
  let maxOffset = 0;
  let dragging = false;
  let startX = 0;
  let startOffset = 0;
  let resolveReady;
  let rejectReady;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });

  function applyOffset() {
    img.style.transform = `translateX(${offset}px)`;
  }

  function clampValue(value) {
    return Math.min(maxOffset, Math.max(minOffset, value));
  }

  function measure() {
    const viewportWidth = viewport.clientWidth;
    const imageWidth = img.getBoundingClientRect().width;
    if (imageWidth <= viewportWidth) {
      minOffset = 0;
      maxOffset = 0;
      offset = (viewportWidth - imageWidth) / 2;
    } else {
      minOffset = viewportWidth - imageWidth;
      maxOffset = 0;
      offset = clampValue(offset);
    }
    applyOffset();
  }

  function moveBy(delta) {
    if (minOffset === maxOffset) return;
    offset = clampValue(offset + delta);
    applyOffset();
  }

  function onKeydown(event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      moveBy(40);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      moveBy(-40);
    } else if (event.key === 'Home') {
      event.preventDefault();
      offset = maxOffset;
      applyOffset();
    } else if (event.key === 'End') {
      event.preventDefault();
      offset = minOffset;
      applyOffset();
    }
  }

  function onPointerDown(event) {
    event.preventDefault();
    viewport.focus({ preventScroll: true });
    if (minOffset === maxOffset) return;
    dragging = true;
    startX = event.clientX;
    startOffset = offset;
    viewport.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    offset = clampValue(startOffset + event.clientX - startX);
    applyOffset();
  }

  function onPointerUp(event) {
    dragging = false;
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
  }

  function onLoad() {
    if (disposed) return;
    measure();
    if (!initialised) {
      if (minOffset !== maxOffset) offset = maxOffset + arrivalX * (minOffset - maxOffset);
      initialised = true;
      applyOffset();
    }
    resolveReady();
  }

  function onError() {
    if (!disposed) rejectReady(new Error(`Image introuvable : ${src}`));
  }

  img.addEventListener('load', onLoad, { once: true });
  img.addEventListener('error', onError, { once: true });
  viewport.addEventListener('keydown', onKeydown);
  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointermove', onPointerMove);
  viewport.addEventListener('pointerup', onPointerUp);
  viewport.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('resize', measure);
  img.src = src;

  return {
    ready,
    dispose() {
      if (disposed) return;
      disposed = true;
      window.removeEventListener('resize', measure);
      viewport.removeEventListener('keydown', onKeydown);
      viewport.removeEventListener('pointerdown', onPointerDown);
      viewport.removeEventListener('pointermove', onPointerMove);
      viewport.removeEventListener('pointerup', onPointerUp);
      viewport.removeEventListener('pointercancel', onPointerUp);
      img.removeAttribute('src');
      viewport.remove();
    }
  };
}
