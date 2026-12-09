import { state, els } from './state.js';

var KEY = 'medir-altura-history';
var MAX_ITEMS = 100;

// Uma medição salva: { id, height, distance, angle, mode, cameraHeight, date }
// `storage` é injetável para testes (qualquer objeto com getItem/setItem);
// sem ele, usa localStorage, e sem localStorage, memória da sessão.
export function createHistoryStore(storage) {
  var memory = null;
  var store = storage || null;

  function readRaw() {
    try {
      if (store) return store.getItem(KEY);
    } catch (e) {
      /* ignora e usa memória */
    }
    return memory;
  }

  function writeRaw(raw) {
    try {
      if (store) {
        store.setItem(KEY, raw);
        return;
      }
    } catch (e) {
      /* ignora e usa memória */
    }
    memory = raw;
  }

  return {
    list: function () {
      try {
        var items = JSON.parse(readRaw() || '[]');
        return Array.isArray(items) ? items : [];
      } catch (e) {
        return [];
      }
    },

    add: function (entry) {
      var items = this.list();
      var item = Object.assign(
        { id: Date.now() + '-' + Math.floor(Math.random() * 1000), date: new Date().toISOString() },
        entry
      );
      items.unshift(item);
      writeRaw(JSON.stringify(items.slice(0, MAX_ITEMS)));
      return item;
    },

    remove: function (id) {
      var items = this.list().filter(function (item) { return String(item.id) !== String(id); });
      writeRaw(JSON.stringify(items));
      return items;
    },

    clear: function () {
      writeRaw('[]');
    },
  };
}

export var historyStore = createHistoryStore(
  typeof localStorage !== 'undefined' ? localStorage : null
);

// Texto curto de uma medição, usado em copiar/compartilhar.
export function formatMeasurement(entry) {
  var date = new Date(entry.date).toLocaleString('pt-BR');
  return (
    'Altura: ' + entry.height.toFixed(1) + ' m' +
    ' · Distância: ' + entry.distance + ' m' +
    ' · Ângulo: ' + entry.angle.toFixed(1) + '°' +
    ' · Modo: ' + entry.mode +
    ' · ' + date
  );
}

export function measurementsToCSV(items) {
  var lines = ['data,altura_m,distancia_m,angulo_graus,modo,altura_camera_m'];
  items.forEach(function (item) {
    lines.push([
      item.date,
      item.height.toFixed(2),
      item.distance,
      item.angle.toFixed(1),
      item.mode,
      (item.cameraHeight === undefined || item.cameraHeight === null ? '' : item.cameraHeight),
    ].join(','));
  });
  return lines.join('\n');
}

export function measurementsToJSON(items) {
  return JSON.stringify(items, null, 2);
}

export function currentMeasurement() {
  return {
    height: state.height,
    distance: state.distance,
    angle: state.angle,
    mode: state.mode,
    cameraHeight: state.cameraHeight,
  };
}

// --- UI (histórico) ---

export function renderHistory() {
  var items = historyStore.list();
  els.historyEmpty.classList.toggle('hidden', items.length > 0);
  if (items.length === 0) {
    els.historyList.innerHTML = '';
    return;
  }
  var html = '';
  items.forEach(function (item) {
    html += '<div class="history-item" data-id="' + item.id + '">';
    html += '<div class="history-text">' + formatMeasurement(item) + '</div>';
    html += '<button type="button" class="history-copy" title="Copiar">Copiar</button>';
    html += '<button type="button" class="history-delete" title="Excluir">&times;</button>';
    html += '</div>';
  });
  els.historyList.innerHTML = html;

  els.historyList.querySelectorAll('.history-copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = this.parentElement.dataset.id;
      var item = historyStore.list().find(function (i) { return String(i.id) === String(id); });
      if (item) copyText(formatMeasurement(item));
    });
  });
  els.historyList.querySelectorAll('.history-delete').forEach(function (btn) {
    btn.addEventListener('click', function () {
      historyStore.remove(this.parentElement.dataset.id);
      renderHistory();
    });
  });
}

export function openHistoryModal() {
  renderHistory();
  els.historyModal.classList.remove('hidden');
}

export function closeHistoryModal() {
  els.historyModal.classList.add('hidden');
}

export function saveCurrentMeasurement() {
  if (!state.height && state.angle === 0) return null;
  var item = historyStore.add(currentMeasurement());
  renderHistory();
  return item;
}

export function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(function () {
      fallbackCopy(text);
    });
  }
  fallbackCopy(text);
  return Promise.resolve();
}

function fallbackCopy(text) {
  var ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch (e) {
    /* sem suporte a cópia */
  }
  document.body.removeChild(ta);
}

export function shareCurrentMeasurement() {
  var text = formatMeasurement(Object.assign(currentMeasurement(), { date: new Date().toISOString() }));
  if (navigator.share) {
    return navigator.share({ title: 'Medir Altura', text: text }).catch(function () {
      /* usuário cancelou o compartilhamento */
    });
  }
  return copyText(text);
}

function download(filename, content, mime) {
  var blob = new Blob([content], { type: mime });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportHistoryCSV() {
  download('medicoes.csv', measurementsToCSV(historyStore.list()), 'text/csv');
}

export function exportHistoryJSON() {
  download('medicoes.json', measurementsToJSON(historyStore.list()), 'application/json');
}

export function clearHistory() {
  historyStore.clear();
  renderHistory();
}
