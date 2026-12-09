import { describe, it, expect, beforeEach } from 'vitest';
import {
  createHistoryStore,
  formatMeasurement,
  measurementsToCSV,
  measurementsToJSON,
} from '../js/history.js';

// Storage em memória, no lugar do localStorage (indisponível no Node).
function memoryStorage() {
  const data = {};
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
  };
}

const sample = {
  height: 3.2,
  distance: 10,
  angle: 17.9,
  mode: 'gyroscope',
  cameraHeight: 1.6,
  date: '2026-12-09T09:00:00.000Z',
};

describe('createHistoryStore', () => {
  let store;
  beforeEach(() => {
    store = createHistoryStore(memoryStorage());
  });

  it('começa vazio', () => {
    expect(store.list()).toEqual([]);
  });

  it('salva e lista a medição mais recente primeiro', () => {
    store.add(sample);
    store.add({ ...sample, height: 5.0 });
    const items = store.list();
    expect(items).toHaveLength(2);
    expect(items[0].height).toBe(5.0);
    expect(items[1].height).toBe(3.2);
  });

  it('remove um item pelo id', () => {
    const item = store.add(sample);
    store.add({ ...sample, height: 9.9 });
    store.remove(item.id);
    const items = store.list();
    expect(items).toHaveLength(1);
    expect(items[0].height).toBe(9.9);
  });

  it('limpa todo o histórico', () => {
    store.add(sample);
    store.clear();
    expect(store.list()).toEqual([]);
  });

  it('limita a 100 itens', () => {
    for (let i = 0; i < 105; i++) store.add({ ...sample, height: i });
    expect(store.list()).toHaveLength(100);
  });
});

describe('formatMeasurement', () => {
  it('inclui altura, distância, ângulo e modo', () => {
    const text = formatMeasurement(sample);
    expect(text).toContain('3.2 m');
    expect(text).toContain('10 m');
    expect(text).toContain('17.9°');
    expect(text).toContain('gyroscope');
  });
});

describe('measurementsToCSV', () => {
  it('gera cabeçalho e uma linha por medição', () => {
    const csv = measurementsToCSV([sample]);
    const lines = csv.split('\n');
    expect(lines[0]).toBe('data,altura_m,distancia_m,angulo_graus,modo,altura_camera_m');
    expect(lines[1]).toContain('3.20,10,17.9,gyroscope,1.6');
  });

  it('lista vazia gera só o cabeçalho', () => {
    expect(measurementsToCSV([]).split('\n')).toHaveLength(1);
  });
});

describe('measurementsToJSON', () => {
  it('serializa e desserializa as medições', () => {
    const parsed = JSON.parse(measurementsToJSON([sample]));
    expect(parsed[0].height).toBe(3.2);
    expect(parsed[0].mode).toBe('gyroscope');
  });
});
