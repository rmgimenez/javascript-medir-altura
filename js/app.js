import { els, state, cacheElements } from './state.js';
import { loadCalibration, updateCalibrationUI, openCalibrationModal, closeCalibrationModal, confirmCalibration, resetCalibration, updateCalibrationMeasured } from './calibration.js';
import { startCamera, startGyroscope, resetAngleSmoother } from './camera.js';
import { onModeChange, changeDistance, onAngleSliderChange, onLockBase, onLockTop, onResetTwoTap, updateUI, calculateHeight } from './measurement.js';
import { drawOverlay } from './overlay.js';
import { capturePhoto, renderGallery } from './gallery.js';
import { loadCameraHeight, setCameraHeight } from './cameraHeight.js';
import {
  openHistoryModal,
  closeHistoryModal,
  saveCurrentMeasurement,
  shareCurrentMeasurement,
  copyText,
  formatMeasurement,
  currentMeasurement,
  exportHistoryCSV,
  exportHistoryJSON,
  clearHistory,
} from './history.js';

function registerSW() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      // Detecta SW novo e força reload para pegar a versão atualizada.
      reg.addEventListener('updatefound', function () {
        var sw = reg.installing;
        if (!sw) return;
        sw.addEventListener('statechange', function () {
          if (sw.state === 'installed' && navigator.serviceWorker.controller) {
            // SW novo instalado. Mostra um toast discreto e oferece recarregar.
            showUpdateToast();
          }
        });
      });
    }).catch(function () { /* SW falhou, app continua sem offline */ });
  }
}

function showUpdateToast() {
  if (document.getElementById('updateToast')) return;
  var toast = document.createElement('div');
  toast.id = 'updateToast';
  toast.className = 'update-toast';
  toast.innerHTML =
    '<span>Atualização disponível.</span>' +
    '<button type="button" id="updateToastBtn">Recarregar</button>';
  document.body.appendChild(toast);
  document.getElementById('updateToastBtn').addEventListener('click', function () {
    window.location.reload();
  });
  // Auto-recarrega depois de 30s se o usuário não interagir
  setTimeout(function () { window.location.reload(); }, 30000);
}

function main() {
  cacheElements();
  loadCalibration();
  loadCameraHeight();
  els.cameraHeightInput.value = state.cameraHeight;

  els.modeSelect.addEventListener('change', function () {
    resetAngleSmoother();
    onModeChange();
  });
  els.angleSlider.addEventListener('input', onAngleSliderChange);
  els.distBtns = document.querySelectorAll('.dist-btn');
  els.distBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      changeDistance(parseInt(this.dataset.step));
    });
  });
  els.btnLockBase.addEventListener('click', onLockBase);
  els.btnLockTop.addEventListener('click', onLockTop);
  els.btnReset.addEventListener('click', onResetTwoTap);

  els.btnCalibrate.addEventListener('click', openCalibrationModal);
  els.calibrationClose.addEventListener('click', closeCalibrationModal);
  els.btnConfirmCalibration.addEventListener('click', confirmCalibration);
  els.btnResetCalibration.addEventListener('click', resetCalibration);
  els.calibrationKnownInput.addEventListener('input', updateCalibrationMeasured);
  els.btnCapture.addEventListener('click', capturePhoto);

  els.cameraHeightInput.addEventListener('input', function () {
    var v = setCameraHeight(parseFloat(this.value));
    this.value = v;
    calculateHeight();
  });

  els.btnHistory.addEventListener('click', openHistoryModal);
  els.historyClose.addEventListener('click', closeHistoryModal);
  els.historyModal.addEventListener('click', function (e) {
    if (e.target === els.historyModal) closeHistoryModal();
  });
  els.btnSaveMeasurement.addEventListener('click', function () {
    if (saveCurrentMeasurement()) openHistoryModal();
  });
  els.btnCopyResult.addEventListener('click', function () {
    copyText(formatMeasurement(Object.assign(currentMeasurement(), { date: new Date().toISOString() })));
  });
  els.btnShareResult.addEventListener('click', shareCurrentMeasurement);
  els.btnExportCSV.addEventListener('click', exportHistoryCSV);
  els.btnExportJSON.addEventListener('click', exportHistoryJSON);
  els.btnClearHistory.addEventListener('click', function () {
    if (window.confirm('Excluir todo o histórico de medições?')) clearHistory();
  });

  startCamera();
  startGyroscope();

  onModeChange();
  updateCalibrationUI();
  renderGallery();
  calculateHeight();
  registerSW();
}

main();

window.addEventListener('resize', function () {
  drawOverlay();
});
