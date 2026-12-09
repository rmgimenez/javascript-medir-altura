import { describe, it, expect } from 'vitest';
import {
  clampAngleDeg,
  trigHeight,
  computeHeight,
  twoTapAngle,
  movingAverage,
  createAngleSmoother,
  DEFAULT_CAMERA_HEIGHT,
} from '../js/measure.js';

describe('clampAngleDeg', () => {
  it('mantém ângulos positivos', () => {
    expect(clampAngleDeg(45)).toBe(45);
  });

  it('trava ângulos negativos em 0', () => {
    expect(clampAngleDeg(-10)).toBe(0);
    expect(clampAngleDeg(-90)).toBe(0);
  });

  it('trata valores inválidos como 0', () => {
    expect(clampAngleDeg(NaN)).toBe(0);
    expect(clampAngleDeg(undefined)).toBe(0);
  });
});

describe('trigHeight', () => {
  it('45° a 10 m dá 10 m acima da câmera', () => {
    expect(trigHeight(45, 10)).toBeCloseTo(10, 6);
  });

  it('0° dá 0 (mirando na horizontal)', () => {
    expect(trigHeight(0, 10)).toBe(0);
  });

  it('ângulo negativo é travado em 0', () => {
    expect(trigHeight(-30, 10)).toBe(0);
  });
});

describe('computeHeight', () => {
  it('soma a altura da câmera ao resultado', () => {
    // 45° a 10 m = 10 m acima da câmera, + 1,6 m da câmera ao chão.
    expect(computeHeight({ angleDeg: 45, distance: 10, cameraHeight: 1.6 })).toBeCloseTo(11.6, 6);
  });

  it('com ângulo 0, a altura é só a altura da câmera', () => {
    expect(computeHeight({ angleDeg: 0, distance: 20, cameraHeight: 1.6 })).toBe(1.6);
  });

  it('sem altura da câmera, mantém o comportamento antigo', () => {
    expect(computeHeight({ angleDeg: 45, distance: 10, cameraHeight: 0 })).toBeCloseTo(10, 6);
  });

  it('o fator de calibração multiplica só a parte trigonométrica', () => {
    // 10 m trigonométricos × 1,1 + 1,6 m da câmera = 12,6 m.
    expect(
      computeHeight({ angleDeg: 45, distance: 10, cameraHeight: 1.6, calibrationFactor: 1.1 })
    ).toBeCloseTo(12.6, 6);
  });

  it('a altura padrão da câmera é 1,6 m', () => {
    expect(DEFAULT_CAMERA_HEIGHT).toBe(1.6);
  });
});

describe('twoTapAngle', () => {
  it('diferença entre topo e base', () => {
    expect(twoTapAngle(10, 30)).toBe(20);
  });

  it('topo abaixo da base trava em 0', () => {
    expect(twoTapAngle(30, 10)).toBe(0);
  });

  it('base e topo iguais dão 0', () => {
    expect(twoTapAngle(15, 15)).toBe(0);
  });
});

describe('movingAverage', () => {
  it('média simples', () => {
    expect(movingAverage([10, 20, 30])).toBe(20);
  });

  it('lista vazia dá 0', () => {
    expect(movingAverage([])).toBe(0);
  });
});

describe('createAngleSmoother', () => {
  it('suaviza tremidas com média móvel', () => {
    const smoother = createAngleSmoother(3);
    smoother.push(10);
    smoother.push(12);
    expect(smoother.push(11)).toBeCloseTo(11, 6);
  });

  it('descarta leituras fora da janela', () => {
    const smoother = createAngleSmoother(3);
    smoother.push(0);
    smoother.push(30);
    smoother.push(30);
    smoother.push(30);
    // Janela agora é [30, 30, 30]; o 0 inicial já saiu.
    expect(smoother.value()).toBe(30);
  });

  it('trava ângulos negativos em 0 antes de mediar', () => {
    const smoother = createAngleSmoother(2);
    smoother.push(-20);
    expect(smoother.push(10)).toBe(5);
  });

  it('reset limpa as amostras', () => {
    const smoother = createAngleSmoother(3);
    smoother.push(30);
    smoother.reset();
    expect(smoother.value()).toBe(0);
    expect(smoother.push(10)).toBe(10);
  });
});
