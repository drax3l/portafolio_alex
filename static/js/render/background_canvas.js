/**
 * ══════════════════════════════════════════════════════════════════════════════
 *  background_canvas.js — Campo Vectorial con Ruido de Perlin
 * ══════════════════════════════════════════════════════════════════════════════
 *
 *  Renderiza un campo de flujo (flow field) basado en el módulo PerlinNoise.
 *  Cada partícula sigue la dirección del gradiente del campo escalar generado
 *  por el ruido, creando un movimiento orgánico y visualmente hipnótico.
 *
 *  Matemática aplicada:
 *    θ(x,y) = PerlinNoise(x·escala, y·escala) × 2π
 *    vx = cos(θ),  vy = sin(θ)
 *
 *  Autor: Alex — Investigación Cálculo 2 (Perlin Noise)
 * ══════════════════════════════════════════════════════════════════════════════
 */

(function () {
  'use strict';

  /* ───────── Configuración ───────── */
  const CONFIG = {
    particleCount: 1800,
    noiseScale: 0.003,
    speed: 1.2,
    fadeAlpha: 0.04,
    particleLifeMin: 80,
    particleLifeMax: 280,
    lineWidth: 1.2,
    colorHueBase: 197,        // Cian/azul (HSL)
    colorHueRange: 40,
    colorSaturation: 85,
    colorLightnessMin: 55,
    colorLightnessMax: 78,
    colorAlpha: 0.6,
    octaves: 4,
    persistence: 0.5,
    lacunarity: 2.0,
    timeSpeed: 0.0003,        // Velocidad de evolución temporal del campo
    canvasOpacity: 0.35,
  };

  /* ───────── Estado del módulo ───────── */
  let canvas = null;
  let ctx = null;
  let particles = [];
  let animationId = null;
  let timeOffset = 0;
  let cameraOffset = { x: 0, y: 0 };

  /**
   * Estructura de una partícula del campo vectorial.
   * @typedef {Object} Particle
   * @property {number} x        - Posición X actual
   * @property {number} y        - Posición Y actual
   * @property {number} prevX    - Posición X anterior (para trazar líneas)
   * @property {number} prevY    - Posición Y anterior
   * @property {number} life     - Frames restantes de vida
   * @property {number} maxLife  - Vida total (para calcular alpha)
   * @property {number} hue      - Tono HSL asignado
   */

  /**
   * Crea una partícula en una posición aleatoria del canvas.
   * @returns {Particle}
   */
  function createParticle() {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const life = CONFIG.particleLifeMin +
      Math.random() * (CONFIG.particleLifeMax - CONFIG.particleLifeMin);
    return {
      x: x,
      y: y,
      prevX: x,
      prevY: y,
      life: life,
      maxLife: life,
      hue: CONFIG.colorHueBase +
        (Math.random() - 0.5) * CONFIG.colorHueRange,
    };
  }

  /**
   * Reinicia una partícula que agotó su vida o salió del viewport.
   * @param {Particle} p
   */
  function resetParticle(p) {
    p.x = Math.random() * canvas.width;
    p.y = Math.random() * canvas.height;
    p.prevX = p.x;
    p.prevY = p.y;
    p.life = CONFIG.particleLifeMin +
      Math.random() * (CONFIG.particleLifeMax - CONFIG.particleLifeMin);
    p.maxLife = p.life;
    p.hue = CONFIG.colorHueBase +
      (Math.random() - 0.5) * CONFIG.colorHueRange;
  }

  /**
   * Inicializa el array de partículas.
   */
  function initParticles() {
    particles = [];
    for (let i = 0; i < CONFIG.particleCount; i++) {
      particles.push(createParticle());
    }
  }

  /**
   * Calcula el ángulo del campo vectorial en (x, y) usando ruido Perlin.
   *
   * Fórmula:
   *   θ = octavePerlin2D(x·scale + cameraX, y·scale + cameraY, octaves, persistence, lacunarity) × 2π
   *
   * El offset temporal permite que el campo evolucione suavemente.
   *
   * @param {number} x - Coordenada X en píxeles
   * @param {number} y - Coordenada Y en píxeles
   * @returns {number} Ángulo en radianes [0, 2π]
   */
  function getFieldAngle(x, y) {
    if (!window.PerlinNoise) return 0;

    const nx = (x + cameraOffset.x) * CONFIG.noiseScale + timeOffset;
    const ny = (y + cameraOffset.y) * CONFIG.noiseScale + timeOffset * 0.7;

    const noise = window.PerlinNoise.octavePerlin2D(
      nx, ny,
      CONFIG.octaves,
      CONFIG.persistence,
      CONFIG.lacunarity
    );

    // Mapear [-1, 1] → [0, 2π]
    return (noise + 1) * Math.PI;
  }

  /**
   * Bucle principal de actualización y renderizado.
   * - Aplica un rectángulo semi-transparente para crear efecto de "trail".
   * - Actualiza posiciones usando el campo vectorial.
   * - Dibuja segmentos de línea entre posiciones consecutivas.
   */
  function animate() {
    if (!ctx) return;

    // Efecto de desvanecimiento (trail)
    ctx.fillStyle = `rgba(7, 17, 28, ${CONFIG.fadeAlpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Avance temporal del campo
    timeOffset += CONFIG.timeSpeed;

    ctx.lineWidth = CONFIG.lineWidth;
    ctx.lineCap = 'round';

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      // Guardar posición anterior
      p.prevX = p.x;
      p.prevY = p.y;

      // Obtener dirección del campo vectorial
      const angle = getFieldAngle(p.x, p.y);
      const vx = Math.cos(angle) * CONFIG.speed;
      const vy = Math.sin(angle) * CONFIG.speed;

      // Integración de Euler: x(t+1) = x(t) + v·dt
      p.x += vx;
      p.y += vy;
      p.life--;

      // Alpha basado en vida restante (fade in/out)
      const lifeRatio = p.life / p.maxLife;
      const fadeInOut = lifeRatio > 0.9
        ? (1 - lifeRatio) * 10
        : lifeRatio < 0.1
          ? lifeRatio * 10
          : 1;

      const alpha = fadeInOut * CONFIG.colorAlpha;
      const lightness = CONFIG.colorLightnessMin +
        (CONFIG.colorLightnessMax - CONFIG.colorLightnessMin) * lifeRatio;

      // Dibujar segmento
      ctx.beginPath();
      ctx.moveTo(p.prevX, p.prevY);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = `hsla(${p.hue}, ${CONFIG.colorSaturation}%, ${lightness}%, ${alpha})`;
      ctx.stroke();

      // Reiniciar si fuera de pantalla o sin vida
      if (p.life <= 0 ||
          p.x < -10 || p.x > canvas.width + 10 ||
          p.y < -10 || p.y > canvas.height + 10) {
        resetParticle(p);
      }
    }

    animationId = requestAnimationFrame(animate);
  }

  /**
   * Ajusta el canvas al tamaño del viewport.
   * Usa devicePixelRatio para pantallas HiDPI.
   */
  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.scale(dpr, dpr);

    // Re-limpiar y reiniciar partículas en resize
    ctx.fillStyle = '#07111c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    initParticles();
  }

  /**
   * Crea e inserta el elemento <canvas> en el DOM.
   */
  function createCanvas() {
    canvas = document.createElement('canvas');
    canvas.id = 'perlin-field-canvas';
    canvas.setAttribute('aria-hidden', 'true');

    Object.assign(canvas.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100vw',
      height: '100vh',
      zIndex: '-1',
      opacity: String(CONFIG.canvasOpacity),
      pointerEvents: 'none',
    });

    document.body.insertBefore(canvas, document.body.firstChild);
    ctx = canvas.getContext('2d');
  }

  /**
   * Punto de entrada: crea el canvas, inicializa partículas e inicia la animación.
   */
  function init() {
    createCanvas();
    resizeCanvas();
    initParticles();

    // Debounce del resize para evitar recálculos excesivos
    let resizeTimeout;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(resizeCanvas, 200);
    });

    // Arrancar el loop de animación
    animate();
  }

  /* ───────── API Pública ───────── */
  window.BackgroundCanvas = {
    /**
     * Inicializa el canvas de fondo. Llamar una vez al cargar el DOM.
     */
    init: init,

    /**
     * Actualiza el offset de cámara cuando el usuario navega por el mapa 2D.
     * Esto desplaza el campo vectorial creando la sensación de movimiento espacial.
     *
     * @param {number} x - Offset X en píxeles
     * @param {number} y - Offset Y en píxeles
     */
    setCameraOffset: function (x, y) {
      cameraOffset.x = x;
      cameraOffset.y = y;
    },

    /**
     * Pausa la animación del campo.
     */
    pause: function () {
      if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
      }
    },

    /**
     * Reanuda la animación del campo.
     */
    resume: function () {
      if (!animationId) {
        animate();
      }
    },

    /**
     * Modifica la configuración en caliente.
     * @param {Object} overrides - Propiedades de CONFIG a sobrescribir
     */
    configure: function (overrides) {
      Object.assign(CONFIG, overrides);
      if (overrides.particleCount !== undefined) {
        initParticles();
      }
    },
  };

  /* ───────── Arranque automático ───────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
