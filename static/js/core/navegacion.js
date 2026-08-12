/**
 * ══════════════════════════════════════════════════════════════════════════════
 *  navegacion.js — Sistema de Navegación Espacial 2D
 * ══════════════════════════════════════════════════════════════════════════════
 *
 *  Controla la "cámara" del portafolio 2D. El usuario empieza en el nodo
 *  central (0,0) y navega a nodos cardinales:
 *
 *    Norte (0,-1): Investigación   |   Sur (0,1): Contacto
 *    Oeste (-1,0): Intereses       |   Este (1,0): Proyectos
 *
 *  La transición usa CSS transforms (translateX/Y) sobre el contenedor
 *  #spatial-world, lo que permite una navegación suave sin scroll.
 *
 *  Autor: Alex — Portafolio SSG
 * ══════════════════════════════════════════════════════════════════════════════
 */

(function () {
  'use strict';

  /* ───────── Configuración ───────── */
  const DIRECTIONS = {
    north:  { x: 0,  y: -1, node: 'node-north' },
    south:  { x: 0,  y: 1,  node: 'node-south' },
    east:   { x: 1,  y: 0,  node: 'node-east'  },
    west:   { x: -1, y: 0,  node: 'node-west'  },
    center: { x: 0,  y: 0,  node: 'node-center' },
  };

  const TRANSITION_DURATION = 800; // ms

  /* ───────── Estado ───────── */
  let currentNode = 'node-center';
  let currentX = 0;
  let currentY = 0;
  let isTransitioning = false;
  
  // Touch events state
  let touchStartX = 0;
  let touchStartY = 0;
  let touchEndX = 0;
  let touchEndY = 0;
  const SWIPE_THRESHOLD = 50;

  /* ───────── Elementos del DOM ───────── */
  let viewport = null;
  let world = null;

  /**
   * Navega a un nodo específico aplicando una transformación CSS.
   * @param {string} targetNodeId - ID del nodo destino
   */
  function navigateTo(targetNodeId) {
    if (isTransitioning || targetNodeId === currentNode) return;

    const targetEl = document.getElementById(targetNodeId);
    if (!targetEl) return;

    isTransitioning = true;

    const targetX = parseInt(targetEl.dataset.x, 10) || 0;
    const targetY = parseInt(targetEl.dataset.y, 10) || 0;

    // Desactivar nodo actual
    const currentEl = document.getElementById(currentNode);
    if (currentEl) {
      currentEl.classList.remove('active');
      currentEl.classList.add('leaving');
    }

    // Calcular desplazamiento de la cámara
    // La cámara se mueve en dirección OPUESTA al nodo para "revelar" la sección
    const translateX = -targetX * 100;
    const translateY = -targetY * 100;

    world.style.transform =
      `translate(${translateX}vw, ${translateY}vh)`;

    // Actualizar el canvas de fondo (si existe)
    if (window.BackgroundCanvas) {
      window.BackgroundCanvas.setCameraOffset(targetX * 500, targetY * 500);
    }

    // Activar nodo destino tras la transición
    setTimeout(function () {
      if (currentEl) currentEl.classList.remove('leaving');
      targetEl.classList.add('active');

      // Disparar animaciones fade-in de los hijos
      const fadeElements = targetEl.querySelectorAll('.fade-in');
      fadeElements.forEach(function (el, i) {
        el.style.animationDelay = (i * 0.1) + 's';
        el.classList.remove('fade-in');
        // Force reflow para reiniciar animación
        void el.offsetHeight;
        el.classList.add('fade-in');
      });

      currentNode = targetNodeId;
      currentX = targetX;
      currentY = targetY;
      isTransitioning = false;

      // Actualizar minimapa
      updateMinimap();

      // Actualizar HUD (deshabilitar botones sin destino)
      updateHUD();

    }, TRANSITION_DURATION);
  }

  /**
   * Actualiza el punto activo del minimapa.
   */
  function updateMinimap() {
    var points = document.querySelectorAll('.minimapa__point');
    points.forEach(function (point) {
      point.classList.remove('minimapa__point--active');
      if (point.dataset.target === currentNode) {
        point.classList.add('minimapa__point--active');
      }
    });
  }

  /**
   * Actualiza el estado visual del HUD según la posición actual.
   */
  function updateHUD() {
    var buttons = document.querySelectorAll('.nav-hud__btn');
    buttons.forEach(function (btn) {
      var dir = btn.dataset.direction;
      var dirData = DIRECTIONS[dir];

      if (!dirData) return;

      // Si ya estamos en esa dirección, desactivar
      if (dirData.x === currentX && dirData.y === currentY) {
        btn.classList.add('nav-hud__btn--current');
      } else {
        btn.classList.remove('nav-hud__btn--current');
      }
    });
  }

  /**
   * Maneja la navegación por teclado (flechas + Escape).
   * @param {KeyboardEvent} e
   */
  function handleKeyboard(e) {
    var keyMap = {
      ArrowUp:    'north',
      ArrowDown:  'south',
      ArrowLeft:  'west',
      ArrowRight: 'east',
      Escape:     'center',
    };

    var direction = keyMap[e.key];
    if (!direction) return;

    e.preventDefault();
    var target = DIRECTIONS[direction];
    if (target) {
      navigateTo(target.node);
    }
  }

  /**
   * Maneja los eventos de touch para navegación táctil (Swipe)
   */
  function handleTouchStart(e) {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
  }

  function handleTouchMove(e) {
    // Si queremos prevenir el scroll vertical estándar al hacer swipe horizontal
    // podemos hacerlo aquí, pero mejor dejar que el usuario haga scroll en los nodos
  }

  function handleTouchEnd(e) {
    touchEndX = e.changedTouches[0].screenX;
    touchEndY = e.changedTouches[0].screenY;
    handleSwipe();
  }

  function handleSwipe() {
    const diffX = touchEndX - touchStartX;
    const diffY = touchEndY - touchStartY;
    
    // Check if the swipe is significant enough
    if (Math.abs(diffX) < SWIPE_THRESHOLD && Math.abs(diffY) < SWIPE_THRESHOLD) return;
    
    // We only want to detect swipes if the target isn't horizontally scrolling (like code blocks)
    // and ideally if we aren't at the top/bottom of a scrolling container for vertical swipes.
    // For simplicity, horizontal swipe overrides.

    if (Math.abs(diffX) > Math.abs(diffY)) {
      // Horizontal swipe
      if (diffX > 0) {
        // Swipe Right -> Move West
        if (DIRECTIONS.west) navigateTo(DIRECTIONS.west.node);
      } else {
        // Swipe Left -> Move East
        if (DIRECTIONS.east) navigateTo(DIRECTIONS.east.node);
      }
    } else {
      // Vertical swipe - Only trigger if near top/bottom to not break scrolling
      if (diffY > 0) {
        // Swipe Down -> Move North
        if (DIRECTIONS.north) navigateTo(DIRECTIONS.north.node);
      } else {
        // Swipe Up -> Move South
        if (DIRECTIONS.south) navigateTo(DIRECTIONS.south.node);
      }
    }
  }

  /**
   * Inicialización: conecta todos los event listeners.
   */
  function init() {
    viewport = document.getElementById('spatial-viewport');
    world = document.getElementById('spatial-world');

    if (!viewport || !world) {
      console.warn('[Navegación] Contenedores espaciales no encontrados.');
      return;
    }

    // HUD de navegación (botones cardinales)
    var hudButtons = document.querySelectorAll('.nav-hud__btn');
    hudButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dir = btn.dataset.direction;
        var target = DIRECTIONS[dir];
        if (target) navigateTo(target.node);
      });
    });

    // Botones de retorno dentro de nodos
    var returnButtons = document.querySelectorAll('.nav-return');
    returnButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.dataset.target || 'node-center';
        navigateTo(target);
      });
    });

    // Clicks del minimapa
    var minimapPoints = document.querySelectorAll('.minimapa__point');
    minimapPoints.forEach(function (point) {
      point.addEventListener('click', function () {
        var target = point.dataset.target;
        if (target) navigateTo(target);
      });
    });

    // Navegación por teclado
    document.addEventListener('keydown', handleKeyboard);

    // Navegación por swipe táctil
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });

    // Estado inicial
    updateMinimap();
    updateHUD();

    console.log('[Navegación] Sistema espacial 2D inicializado.');
  }

  /* ───────── Arranque ───────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* ───────── API Pública ───────── */
  window.SpatialNav = {
    navigateTo: navigateTo,
    getCurrentNode: function () { return currentNode; },
    getPosition: function () { return { x: currentX, y: currentY }; },
  };
})();
