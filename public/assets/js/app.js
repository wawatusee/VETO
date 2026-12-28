import { createImageView, createPanoramaView } from './panorama.js';
import { createSphere360View } from './sphere360.js';

const indexUrl = new URL('./content/lieux/demo/index.json', document.baseURI);
const menu = document.querySelector('#view-menu');
const statusElement = document.querySelector('#status');
const container = document.querySelector('#view-container');

let placeIndex = null;
const viewEntries = new Map();
const mediaCache = new Map();
let currentController = null;
let currentViewId = null;
let requestSequence = 0;

async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} pour ${url.pathname}`);
  return response.json();
}

function setStatus(message, isError = false) {
  statusElement.textContent = message;
  statusElement.dataset.error = String(isError);
}

async function loadMedia(mediaId) {
  if (mediaCache.has(mediaId)) return mediaCache.get(mediaId);
  const entry = placeIndex.media.find(item => item.id === mediaId);
  if (!entry) throw new Error(`Média inconnu : ${mediaId}`);
  const mediaUrl = new URL(entry.path, indexUrl);
  const data = await fetchJSON(mediaUrl);
  const result = { data, sourceUrl: new URL(data.source, mediaUrl) };
  mediaCache.set(mediaId, result);
  return result;
}

function buildMenu() {
  menu.replaceChildren();
  for (const entry of placeIndex.views) {
    const view = viewEntries.get(entry.id);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = view.data.title;
    button.dataset.viewId = entry.id;
    button.addEventListener('click', () => loadView(entry.id));
    menu.append(button);
  }
}

function updateMenu() {
  for (const button of menu.querySelectorAll('button')) {
    if (button.dataset.viewId === currentViewId) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
}

async function loadView(viewId) {
  const sequence = ++requestSequence;
  const entry = viewEntries.get(viewId);
  if (!entry) return;
  currentViewId = viewId;
  updateMenu();
  setStatus('Chargement de la vue…');
  if (currentController) {
    currentController.dispose();
    currentController = null;
  }
  container.replaceChildren();
  let controller = null;
  try {
    const view = entry.data;
    const media = await loadMedia(view.presentation.media);
    if (sequence !== requestSequence) return;
    if (view.presentation.mode === 'image') {
      controller = createImageView(container, media.sourceUrl.href, media.data.alt || '');
    } else if (view.presentation.mode === 'panorama') {
      controller = createPanoramaView(container, media.sourceUrl.href, media.data.alt || '', view.presentation.arrival?.x ?? 0.5);
    } else if (view.presentation.mode === 'panorama360') {
      controller = createSphere360View(container, media.sourceUrl.href, view.presentation.orientation);
    } else {
      throw new Error(`Mode de vue non supporté : ${view.presentation.mode}`);
    }
    currentController = controller;
    await controller.ready;
    if (sequence !== requestSequence) return;
    setStatus('');
  } catch (error) {
    if (controller) controller.dispose();
    if (currentController === controller) currentController = null;
    if (sequence !== requestSequence) return;
    setStatus(`Erreur de chargement : ${error.message}`, true);
    const message = document.createElement('p');
    message.className = 'view-error';
    message.textContent = 'Cette vue ne peut pas être affichée. Choisissez une autre vue dans le menu.';
    container.replaceChildren(message);
  }
}

async function init() {
  try {
    setStatus('Chargement du lieu…');
    placeIndex = await fetchJSON(indexUrl);
    const viewData = await Promise.all(placeIndex.views.map(async entry => {
      const data = await fetchJSON(new URL(entry.path, indexUrl));
      return [entry.id, { entry, data }];
    }));
    for (const [id, value] of viewData) viewEntries.set(id, value);
    buildMenu();
    if (placeIndex.views.length > 0) await loadView(placeIndex.views[0].id);
  } catch (error) {
    setStatus(`Erreur : ${error.message}`, true);
  }
}

init();
