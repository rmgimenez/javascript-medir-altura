import { state } from './state.js';
import { DEFAULT_CAMERA_HEIGHT } from './measure.js';

var KEY = 'medir-altura-camera-height';
var MIN = 0;
var MAX = 3;

function parseCameraHeight(saved) {
  var v = saved === null || saved === undefined ? DEFAULT_CAMERA_HEIGHT : parseFloat(saved);
  if (!Number.isFinite(v) || v < MIN || v > MAX) return DEFAULT_CAMERA_HEIGHT;
  return Math.round(v * 100) / 100;
}

export function loadCameraHeight() {
  try {
    state.cameraHeight = parseCameraHeight(localStorage.getItem(KEY));
  } catch (e) {
    state.cameraHeight = DEFAULT_CAMERA_HEIGHT;
  }
}

export function saveCameraHeight(value) {
  try {
    localStorage.setItem(KEY, String(value));
  } catch (e) {
    /* armazenamento indisponível, o valor vale só para a sessão */
  }
}

export function setCameraHeight(value) {
  var v = Math.round(parseCameraHeight(value) * 100) / 100;
  state.cameraHeight = v;
  saveCameraHeight(v);
  return v;
}
