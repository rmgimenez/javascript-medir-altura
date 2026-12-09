// Matemática pura da medição — sem DOM, sem dependências.
// Coberta por testes automatizados em test/measure.test.js.
//
// Fórmula: altura = altura_da_câmera + tan(ângulo) × distância,
// com o fator de calibração aplicado só à parte trigonométrica
// (a altura da câmera é um valor medido diretamente, não estimado).

export const DEFAULT_CAMERA_HEIGHT = 1.6;
export const SMOOTHING_WINDOW = 5;

// Ângulos negativos não fazem sentido aqui (mirar abaixo da horizontal):
// trata como 0°. Valores inválidos também viram 0°.
export function clampAngleDeg(angleDeg) {
  if (!Number.isFinite(angleDeg)) return 0;
  return Math.max(0, angleDeg);
}

// Altura acima do nível da câmera, só com trigonometria.
export function trigHeight(angleDeg, distance) {
  var rad = (clampAngleDeg(angleDeg) * Math.PI) / 180;
  return Math.tan(rad) * distance;
}

// Altura total do objeto, somando a altura da câmera ao chão.
export function computeHeight({ angleDeg, distance, cameraHeight = 0, calibrationFactor = 1 }) {
  return cameraHeight + trigHeight(angleDeg, distance) * calibrationFactor;
}

// Modo Dois Toques: o ângulo real é a diferença entre topo e base.
export function twoTapAngle(baseDeg, topDeg) {
  return Math.max(0, topDeg - baseDeg);
}

export function movingAverage(values) {
  if (!values || values.length === 0) return 0;
  var sum = values.reduce(function (a, b) { return a + b; }, 0);
  return sum / values.length;
}

// Média móvel das últimas leituras do giroscópio, para estabilizar o ângulo.
// Uso: var smoother = createAngleSmoother(); state.angle = smoother.push(novoAngulo);
export function createAngleSmoother(windowSize = SMOOTHING_WINDOW) {
  var samples = [];
  return {
    push: function (angleDeg) {
      samples.push(clampAngleDeg(angleDeg));
      if (samples.length > windowSize) samples.shift();
      return movingAverage(samples);
    },
    value: function () {
      return movingAverage(samples);
    },
    reset: function () {
      samples = [];
    },
  };
}
