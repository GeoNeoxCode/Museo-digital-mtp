/**
 * ==========================================================================
 * COLEGIO 3D Y MUSEO - LÓGICA FRONT-END PRINCIPAL (VANILLA JS + PANNELLUM)
 * Especialidad: Mecatrónica y Visor Panorámico 360°
 * ==========================================================================
 */

'use strict';

// Variable global para acceder a la instancia activa de Pannellum
let pannellumViewer = null;
const STORAGE_KEY_BLUEPRINTS = 'colegio3d_uploaded_blueprints_v1';

const CATEGORY_LABELS = {
  mecanica: 'Mecánica & Engranajes',
  robotica: 'Robótica & Cinemática',
  electronica: 'Electrónica & Potencia',
  neumatica: 'Sistemas Neumáticos'
};

// --- 1. Base de Datos del Museo y Galería de Planos Técnicos CAD ---
const BLUEPRINTS_DATA = [
  {
    id: 'mec-01',
    category: 'mecanica',
    title: 'Tren de Engranajes Planetario Epicicloidal',
    code: 'PLANO: MEC-01A',
    scale: '1:2.5',
    format: 'A2 (420 × 594 mm)',
    author: 'Taller de Mecanizado',
    date: 'Octubre 2024',
    norm: 'ISO 53 / DIN 867',
    material: 'Acero AISI 4140 Recocido',
    tolerance: 'ISO 2768-m / H7-g6 (±0.05 mm)',
    projection: 'Primer Diedro (Método Europeo ISO-E)',
    image: 'assets/blueprint-gear.svg',
    description: 'Diseño geométrico de corona dentada y satélites con módulo normal m = 2.5 mm. Especificación de tolerancias dimensionales H7/g6 y tratamiento térmico superficial de nitrurado.',
    notes: [
      'Dureza superficial requerida tras temple: 52 - 56 HRC.',
      'Ángulo de presión normalizado de 20° según norma ISO 53.',
      'Rugosidad superficial en flancos de diente: Ra 0.8 µm.'
    ]
  },
  {
    id: 'rob-04',
    category: 'robotica',
    title: 'Cinemática de Brazo Articulado 4-DOF',
    code: 'PLANO: ROB-04X',
    scale: '1:5',
    format: 'A1 (594 × 841 mm)',
    author: 'Laboratorio de Robótica',
    date: 'Noviembre 2024',
    norm: 'Denavit-Hartenberg / ISO 9787',
    material: 'Duraluminio 7075-T6 Anodizado',
    tolerance: 'Repetibilidad ±0.15 mm',
    projection: 'Primer Diedro (Método Europeo ISO-E)',
    image: 'assets/blueprint-robot.svg',
    description: 'Envolvente de trabajo espacial y dimensionamiento estructural de eslabones en duraluminio 7075-T6. Incluye cálculo de momentos de inercia y pares motores en cada articulación.',
    notes: [
      'Actuadores: Servomotores NEMA 23 con reductor planetario 10:1.',
      'Alcance radial máximo verificado: R_MAX = 420 mm.',
      'Carga útil máxima admisible en el efector final: 1.80 kg.'
    ]
  },
  {
    id: 'elec-02',
    category: 'electronica',
    title: 'Etapa de Potencia Puente H MOSFET 48V',
    code: 'PLANO: ELEC-02C',
    scale: 'N/A (Esquemático)',
    format: 'A3 (297 × 420 mm)',
    author: 'Cátedra de Electrónica',
    date: 'Diciembre 2024',
    norm: 'IEEE Std 315 / IEC 60617',
    material: 'PCB Fibra de Vidrio FR-4 (2 oz Cu)',
    tolerance: 'Aislamiento galvánico 2.5 kVrms',
    projection: 'Diagrama Esquemático Unifilar',
    image: 'assets/blueprint-circuit.svg',
    description: 'Diagrama circuital para control bidireccional PWM de motores DC de alta corriente con aislamiento galvánico optoacoplado y protección térmica por termistor NTC.',
    notes: [
      'Alimentación lógica regulada a 3.3V / 5.0V DC desde MCU STM32/ESP32.',
      'Bus de potencia industrial 24V - 48V DC hasta 25A continuos.',
      'Tiempo muerto programable (Dead-Time): 250 ns para evitar shoot-through.'
    ]
  },
  {
    id: 'pneu-03',
    category: 'neumatica',
    title: 'Circuito Electroneumático Cilindro 5/2',
    code: 'PLANO: PNEU-03',
    scale: '1:1',
    format: 'A4 (210 × 297 mm)',
    author: 'Bancos de Neumática',
    date: 'Septiembre 2024',
    norm: 'ISO 1219-1 / CETOP',
    material: 'Tubo Poliuretano Ø6 mm / Aluminio',
    tolerance: 'Presión nominal 6.0 bar (4 - 8 bar)',
    projection: 'Esquema Funcional ISO 1219',
    image: 'assets/blueprint-pneumatic.svg',
    description: 'Esquema de conexiones de aire comprimido con unidad de mantenimiento FRL, válvula biestable pilotada 24V DC y amortiguación neumática de fin de carrera regulable.',
    notes: [
      'Cilindro de doble efecto: carrera 150 mm y diámetro de émbolo 32 mm.',
      'Electroválvula 5/2 biestable con bobinas Y1 / Y2 a 24V DC.',
      'Requiere aire comprimido seco y filtrado a 5 µm desde unidad FRL.'
    ]
  }
];

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getUploadedBlueprints() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BLUEPRINTS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function saveUploadedBlueprints(list) {
  localStorage.setItem(STORAGE_KEY_BLUEPRINTS, JSON.stringify(list));
}

function getAllBlueprints() {
  return [...getUploadedBlueprints(), ...BLUEPRINTS_DATA];
}

// --- 2. Enrutador SPA y Navegación Móvil ---
class AppRouter {
  constructor() {
    this.navLinks = document.querySelectorAll('.nav-link');
    this.viewSections = document.querySelectorAll('.view-section');
    this.mobileMenu = document.getElementById('nav-menu');
    this.hamburgerBtn = document.getElementById('hamburger-btn');
    this.navBackdrop = document.getElementById('nav-backdrop');

    this.init();
  }

  init() {
    // Escuchar cambios de hash en la barra de direcciones
    window.addEventListener('hashchange', () => this.handleHashChange());

    // Clic en enlaces de navegación
    this.navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        const targetView = link.getAttribute('data-view');
        if (targetView) {
          e.preventDefault();
          window.location.hash = targetView;
        }
      });
    });

    // Control de botones de llamada a la acción con [data-navigate]
    document.addEventListener('click', (e) => {
      const navTrigger = e.target.closest('[data-navigate]');
      if (navTrigger) {
        e.preventDefault();
        const dest = navTrigger.getAttribute('data-navigate');
        window.location.hash = dest;
      }
    });

    // Botón de menú hamburguesa móvil
    if (this.hamburgerBtn) {
      this.hamburgerBtn.addEventListener('click', () => this.toggleMobileMenu());
    }

    if (this.navBackdrop) {
      this.navBackdrop.addEventListener('click', () => this.closeMobileMenu());
    }

    // Tecla Escape para cerrar menús abiertos
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeMobileMenu();
      }
    });

    // Cargar vista inicial
    this.handleHashChange();
  }

  handleHashChange() {
    let hash = window.location.hash.replace('#', '').trim();
    if (!hash || !['inicio', 'colegio-3d', 'galeria', 'nosotros'].includes(hash)) {
      hash = 'inicio';
    }

    this.switchView(hash);
    this.closeMobileMenu();
  }

  switchView(viewId) {
    this.viewSections.forEach(section => {
      if (section.id === viewId) {
        section.classList.add('active-view');
      } else {
        section.classList.remove('active-view');
      }
    });

    this.navLinks.forEach(link => {
      if (link.getAttribute('data-view') === viewId) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });

    const titles = {
      'inicio': 'Inicio • Colegio 3D y Museo',
      'colegio-3d': 'Recorrido 360° y Museo Técnico • Colegio 3D',
      'galeria': 'Galería de Planos CAD • Colegio 3D y Museo',
      'nosotros': 'Nosotros y Equipo Mecatrónica • Colegio 3D'
    };
    document.title = titles[viewId] || 'Colegio 3D y Museo';

    // Al ingresar a la vista 3D, redimensionar Pannellum para recalcular WebGL
    if (viewId === 'colegio-3d' && pannellumViewer && typeof pannellumViewer.resize === 'function') {
      setTimeout(() => {
        pannellumViewer.resize();
      }, 100);
    }
  }

  toggleMobileMenu() {
    const isExpanded = this.hamburgerBtn.getAttribute('aria-expanded') === 'true';
    if (isExpanded) {
      this.closeMobileMenu();
    } else {
      this.openMobileMenu();
    }
  }

  openMobileMenu() {
    this.hamburgerBtn.setAttribute('aria-expanded', 'true');
    this.mobileMenu.classList.add('nav-open');
    if (this.navBackdrop) this.navBackdrop.classList.add('nav-open');
    document.body.style.overflow = 'hidden';
  }

  closeMobileMenu() {
    this.hamburgerBtn.setAttribute('aria-expanded', 'false');
    this.mobileMenu.classList.remove('nav-open');
    if (this.navBackdrop) this.navBackdrop.classList.remove('nav-open');
    document.body.style.overflow = '';
  }
}

// --- 3. Inicialización e Integración de Pannellum (Recorrido Parcial 180°) ---
let currentSalaId = null;
let currentEscenaId = null;
let isDebugMode = false;
let lastCapturedSnippet = '';

function initPannellumViewer() {
  const panoramaContainer = document.getElementById('panorama-360');
  if (!panoramaContainer) return;

  // Detectar si el usuario abrió el proyecto mediante el protocolo file://
  const isFileProtocol = window.location.protocol === 'file:';
  const corsNotice = document.getElementById('cors-notice');
  if (isFileProtocol && corsNotice) {
    corsNotice.style.display = 'flex';
  }

  if (typeof pannellum === 'undefined') {
    console.error('Error: La librería Pannellum no se cargó correctamente desde el CDN.');
    showToast('Error cargando el motor Pannellum. Verifica tu conexión a Internet.');
    return;
  }

  if (!window.TOUR_CONFIG || !window.TOUR_CONFIG.salas) {
    console.error('Error: No se encontró la configuración en js/tour-data.js.');
    return;
  }

  const config = window.TOUR_CONFIG;
  const limites = config.limitesVista;
  currentSalaId = config.salaInicial;
  const salaActual = config.salas[currentSalaId];
  currentEscenaId = config.escenaInicial;

  if (!salaActual || !salaActual.escenas) {
    console.error('Error: La sala configurada no existe en TOUR_CONFIG.');
    return;
  }

  // Construir el diccionario de escenas para Pannellum desde tour-data.js
  const pannellumScenes = {};
  Object.keys(salaActual.escenas).forEach((escenaId) => {
    const escena = salaActual.escenas[escenaId];

    // Convertir los hotspots legibles de tour-data.js al formato de Pannellum
    const mappedHotspots = (escena.hotspots || []).map((hs, index) => {
      let cssClass = 'custom-tech-hotspot';
      if (hs.tipo === 'avance') {
        cssClass = 'hotspot-avance';
      } else if (hs.tipo === 'giro') {
        cssClass = hs.direccion === 'izquierda'
          ? 'hotspot-giro hotspot-giro-izquierda'
          : 'hotspot-giro hotspot-giro-derecha';
      }

      return {
        id: `${escenaId}-hs-${index}`,
        pitch: hs.pitch,
        yaw: hs.yaw,
        type: 'info',
        cssClass: cssClass,
        createTooltipFunc: function (hotSpotDiv, args) {
          const visual = document.createElement('span');
          visual.className = 'hotspot-visual-core';

          const tip = document.createElement('span');
          tip.className = 'hotspot-pill-tip';
          tip.textContent = args.texto;

          hotSpotDiv.appendChild(visual);
          hotSpotDiv.appendChild(tip);
        },
        createTooltipArgs: { texto: hs.texto },
        clickHandlerFunc: function (evt) {
          if (evt && evt.stopPropagation) evt.stopPropagation();
          if (hs.destino && salaActual.escenas[hs.destino]) {
            goToTourScene(
              hs.destino,
              typeof hs.targetPitch === 'number' ? hs.targetPitch : 0,
              typeof hs.targetYaw === 'number' ? hs.targetYaw : 0
            );
          }
        }
      };
    });

    pannellumScenes[escenaId] = {
      type: 'equirectangular',
      panorama: escena.imagen,
      // Límites estrictos para panorámica parcial de ~180° (evita bordes/techo/suelo)
      haov: limites.haov,
      vaov: limites.vaov,
      minYaw: limites.minYaw,
      maxYaw: limites.maxYaw,
      minPitch: limites.minPitch,
      maxPitch: limites.maxPitch,
      hfov: limites.hfovInicial,
      minHfov: limites.minHfov,
      maxHfov: limites.maxHfov,
      pitch: escena.pitchInicial || 0,
      yaw: escena.yawInicial || 0,
      hotSpots: mappedHotspots
    };
  });

  try {
    pannellumViewer = pannellum.viewer('panorama-360', {
      default: {
        firstScene: currentEscenaId,
        autoLoad: true,
        sceneFadeDuration: 450,
        compass: false,
        showZoomCtrl: false,
        showFullscreenCtrl: false,
        mouseZoom: true,
        touchPan: true,
        autoRotate: 0
      },
      scenes: pannellumScenes
    });

    pannellumViewer.on('load', () => {
      if (corsNotice) corsNotice.style.display = 'none';
      updateTourHUD();
    });

    pannellumViewer.on('scenechange', (newSceneId) => {
      currentEscenaId = newSceneId;
      updateTourHUD();
    });

    pannellumViewer.on('error', (err) => {
      console.warn('Pannellum error de carga de textura:', err);
      if (corsNotice) corsNotice.style.display = 'flex';
    });

    updateTourHUD();
    setupViewerControls();
    setupDebugMode(panoramaContainer);
    startTelemetryLoop();
  } catch (err) {
    console.error('Error inicializando Pannellum:', err);
  }
}

function goToTourScene(escenaId, targetPitch = 0, targetYaw = 0) {
  if (!pannellumViewer) return;
  const sala = window.TOUR_CONFIG.salas[currentSalaId];
  const escena = sala && sala.escenas[escenaId];
  if (!escena) return;

  currentEscenaId = escenaId;
  playTechTone(720, 0.08, 'triangle');
  pannellumViewer.loadScene(escenaId, targetPitch, targetYaw, window.TOUR_CONFIG.limitesVista.hfovInicial);
  updateTourHUD();
}

function updateTourHUD() {
  const sala = window.TOUR_CONFIG && window.TOUR_CONFIG.salas[currentSalaId];
  const escena = sala && sala.escenas[currentEscenaId];
  if (!sala || !escena) return;

  const badgeEl = document.getElementById('hud-scene-badge');
  const nameEl = document.getElementById('hud-scene-name');
  if (badgeEl) badgeEl.textContent = sala.etiqueta;
  if (nameEl) nameEl.textContent = escena.titulo;

  // Resaltar el punto activo en la barra inferior
  const pointButtons = document.querySelectorAll('#tour-points-bar [data-point]');
  pointButtons.forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-point') === escena.puntoId);
  });
}

// Configuración de los botones de interacción con el visor Pannellum
function setupViewerControls() {
  const limites = window.TOUR_CONFIG.limitesVista;
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnReset = document.getElementById('btn-reset-view');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const btnFlip180 = document.getElementById('btn-flip-180');

  if (btnZoomIn) {
    btnZoomIn.addEventListener('click', () => {
      if (!pannellumViewer) return;
      const currentHfov = pannellumViewer.getHfov();
      pannellumViewer.setHfov(Math.max(limites.minHfov, currentHfov - 10));
    });
  }

  if (btnZoomOut) {
    btnZoomOut.addEventListener('click', () => {
      if (!pannellumViewer) return;
      const currentHfov = pannellumViewer.getHfov();
      pannellumViewer.setHfov(Math.min(limites.maxHfov, currentHfov + 10));
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      if (!pannellumViewer) return;
      pannellumViewer.lookAt(0, 0, limites.hfovInicial, 800);
      showToast('Vista centrada');
    });
  }

  if (btnFullscreen) {
    btnFullscreen.addEventListener('click', () => {
      if (!pannellumViewer) return;
      pannellumViewer.toggleFullscreen();
    });
  }

  if (btnFlip180) {
    btnFlip180.addEventListener('click', () => {
      const sala = window.TOUR_CONFIG.salas[currentSalaId];
      const escena = sala && sala.escenas[currentEscenaId];
      if (escena && escena.opuestoId) {
        goToTourScene(escena.opuestoId, 0, 0);
        showToast('Girando 180° al lado opuesto');
      }
    });
  }

  // Botones inferiores para saltar entre Punto 1, Punto 2 y Punto 3
  const pointButtons = document.querySelectorAll('#tour-points-bar [data-point]');
  pointButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const pointId = btn.getAttribute('data-point');
      const sala = window.TOUR_CONFIG.salas[currentSalaId];
      const punto = sala.puntosNavegacion.find(p => p.puntoId === pointId);
      if (!punto) return;

      const escenaActual = sala.escenas[currentEscenaId];
      const destino = (escenaActual && escenaActual.lado === 'atras')
        ? punto.escenaAtras
        : punto.escenaFrente;

      goToTourScene(destino, 0, 0);
      showToast(`Moviendo a ${punto.titulo}`);
    });
  });
}

// Modo Ayuda / Debug para leer pitch y yaw en consola y en pantalla al hacer clic
function setupDebugMode(panoramaContainer) {
  const btnDebug = document.getElementById('btn-debug-coords');
  const debugPanel = document.getElementById('debug-coords-panel');
  const debugCrosshair = document.getElementById('debug-crosshair');
  const centerReadout = document.getElementById('debug-center-readout');
  const clickReadout = document.getElementById('debug-click-readout');
  const btnCopy = document.getElementById('btn-copy-coords');

  if (btnDebug) {
    btnDebug.addEventListener('click', () => {
      isDebugMode = !isDebugMode;
      btnDebug.setAttribute('aria-pressed', String(isDebugMode));
      btnDebug.textContent = isDebugMode ? 'Modo Debug: ON' : 'Modo Debug: OFF';
      btnDebug.classList.toggle('btn-amber', isDebugMode);
      btnDebug.classList.toggle('btn-secondary', !isDebugMode);

      if (debugPanel) debugPanel.hidden = !isDebugMode;
      if (debugCrosshair) debugCrosshair.hidden = !isDebugMode;

      showToast(isDebugMode
        ? 'Modo Debug activo: haz clic en el visor para leer pitch y yaw'
        : 'Modo Debug desactivado');
    });
  }

  if (btnCopy) {
    btnCopy.addEventListener('click', async () => {
      if (!lastCapturedSnippet) return;
      try {
        await navigator.clipboard.writeText(lastCapturedSnippet);
        showToast(`Copiado: ${lastCapturedSnippet}`);
      } catch (err) {
        showToast(lastCapturedSnippet);
      }
    });
  }

  panoramaContainer.addEventListener('click', (e) => {
    if (!isDebugMode || !pannellumViewer) return;

    const centerPitch = Number(pannellumViewer.getPitch().toFixed(2));
    const centerYaw = Number(pannellumViewer.getYaw().toFixed(2));
    const clickCoords = pannellumViewer.mouseEventToCoords(e);
    const clickPitch = clickCoords ? Number(clickCoords[0].toFixed(2)) : centerPitch;
    const clickYaw = clickCoords ? Number(clickCoords[1].toFixed(2)) : centerYaw;

    lastCapturedSnippet = `pitch: ${centerPitch}, yaw: ${centerYaw}`;

    if (centerReadout) {
      centerReadout.innerHTML = `<strong>Centro pantalla:</strong> pitch: <code>${centerPitch}</code>, yaw: <code>${centerYaw}</code>`;
    }
    if (clickReadout) {
      clickReadout.innerHTML = `<strong>Punto clicado:</strong> pitch: <code>${clickPitch}</code>, yaw: <code>${clickYaw}</code> (Escena: <code>${currentEscenaId}</code>)`;
    }

    console.log(`[DEBUG ${currentEscenaId}] Centro pantalla -> pitch: ${centerPitch}, yaw: ${centerYaw} | Clic exacto -> pitch: ${clickPitch}, yaw: ${clickYaw}`);
  });
}

// Bucle de telemetría de coordenadas para el HUD
function startTelemetryLoop() {
  const hudYaw = document.getElementById('hud-yaw');
  const hudPitch = document.getElementById('hud-pitch');
  const hudZoom = document.getElementById('hud-zoom');

  function update() {
    if (pannellumViewer && typeof pannellumViewer.getYaw === 'function') {
      const yaw = Math.round(pannellumViewer.getYaw());
      const pitch = Math.round(pannellumViewer.getPitch());
      const hfov = Math.round(pannellumViewer.getHfov());

      if (hudYaw) hudYaw.textContent = `${yaw >= 0 ? '+' : ''}${yaw}°`;
      if (hudPitch) hudPitch.textContent = `${pitch >= 0 ? '+' : ''}${pitch}°`;
      if (hudZoom) hudZoom.textContent = `${hfov}°`;
    }
    requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

// --- 4. Gestión del Modal de Dibujo Técnico y Normas ISO ---
function openTechnicalDrawingModal(defaultTab = 'tab-formatos') {
  playTechTone(750, 0.12, 'triangle');
  const modal = document.getElementById('modal-technical-drawing');
  if (!modal) return;

  // Cambiar a la pestaña solicitada
  switchModalTab(defaultTab);

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeTechnicalDrawingModal() {
  const modal = document.getElementById('modal-technical-drawing');
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

function switchModalTab(tabId) {
  const tabButtons = document.querySelectorAll('.modal-tab-btn');
  const tabPanes = document.querySelectorAll('.modal-tab-pane');

  tabButtons.forEach(btn => {
    if (btn.getAttribute('data-tab') === tabId) {
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
    } else {
      btn.classList.remove('active');
      btn.setAttribute('aria-selected', 'false');
    }
  });

  tabPanes.forEach(pane => {
    if (pane.id === tabId) {
      pane.classList.add('active');
    } else {
      pane.classList.remove('active');
    }
  });
}

// --- 5. Gestor de la Galería de Planos, Carga y Museo CAD ---
class BlueprintMuseumManager {
  constructor() {
    this.museumGrid = document.getElementById('blueprint-grid');
    this.galleryGrid = document.getElementById('gallery-grid');
    this.galleryCount = document.getElementById('gallery-count');

    this.museumFilterButtons = document.querySelectorAll('#subview-museum .filter-pill');
    this.galleryFilterButtons = document.querySelectorAll('#gallery-filters .filter-pill');

    this.museumFilter = 'all';
    this.galleryFilter = 'all';

    this.init();
  }

  init() {
    this.renderAll();

    this.museumFilterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        this.museumFilterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.museumFilter = btn.getAttribute('data-filter');
        this.renderGrid(this.museumGrid, this.museumFilter);
      });
    });

    this.galleryFilterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        this.galleryFilterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.galleryFilter = btn.getAttribute('data-filter');
        this.renderGrid(this.galleryGrid, this.galleryFilter, true);
      });
    });

    // Conmutador entre subvista 360° y Museo de Planos
    const subnavButtons = document.querySelectorAll('.subnav-btn');
    const view360 = document.getElementById('subview-tour');
    const viewMuseum = document.getElementById('subview-museum');

    subnavButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-subview');
        subnavButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        if (target === 'tour') {
          if (view360) view360.style.display = 'block';
          if (viewMuseum) viewMuseum.classList.remove('active-subview');
          if (pannellumViewer && typeof pannellumViewer.resize === 'function') {
            setTimeout(() => pannellumViewer.resize(), 60);
          }
        } else {
          if (view360) view360.style.display = 'none';
          if (viewMuseum) viewMuseum.classList.add('active-subview');
        }
      });
    });
  }

  renderAll() {
    this.renderGrid(this.museumGrid, this.museumFilter, false);
    this.renderGrid(this.galleryGrid, this.galleryFilter, true);
  }

  renderGrid(container, activeFilter, isGallery = false) {
    if (!container) return;
    container.innerHTML = '';

    const allBlueprints = getAllBlueprints();
    const filtered = activeFilter === 'all'
      ? allBlueprints
      : allBlueprints.filter(item => item.category === activeFilter);

    if (isGallery && this.galleryCount) {
      this.galleryCount.textContent = String(filtered.length);
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="corner-frame" style="grid-column:1/-1; padding:2.5rem; text-align:center;">
          <p style="color:var(--text-secondary); font-size:0.95rem;">
            No hay planos registrados en esta categoría todavía. Usa el botón <strong>Subir Nuevo Plano</strong> para agregar uno.
          </p>
        </div>
      `;
      return;
    }

    filtered.forEach(bp => {
      const card = document.createElement('article');
      card.className = 'blueprint-card corner-frame';
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `Abrir especificaciones de ${bp.title}`);

      const safeTitle = escapeHtml(bp.title);
      const safeCode = escapeHtml(bp.code);
      const safeScale = escapeHtml(bp.scale);
      const safeNorm = escapeHtml(bp.norm);
      const safeAuthor = escapeHtml(bp.author);
      const safeFormat = escapeHtml(bp.format || 'A4 (210 × 297 mm)');

      card.innerHTML = `
        <div class="blueprint-preview-box">
          <img src="${bp.image}" alt="Vista previa de ${safeTitle}" loading="lazy">
          <div class="blueprint-badge-layer">
            <span class="badge-tech">${safeCode}</span>
            <span class="badge-tech badge-amber">${safeScale}</span>
          </div>
          <div class="blueprint-preview-overlay">
            <span class="preview-cta-pill">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              Abrir Especificaciones
            </span>
          </div>
        </div>
        <div class="blueprint-info">
          <h3 class="blueprint-title">${safeTitle}</h3>
          <div class="blueprint-meta">
            <div><strong>FORMATO:</strong> ${safeFormat}</div>
            <div><strong>NORMA:</strong> ${safeNorm}</div>
          </div>
          <p class="blueprint-desc" style="font-size:0.82rem; color:var(--text-muted);">
            Responsable: ${safeAuthor}
          </p>
        </div>
      `;

      // Al hacer clic en cualquier parte de la vista previa del plano se abre su ventana exclusiva
      card.addEventListener('click', () => openBlueprintModal(bp.id));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openBlueprintModal(bp.id);
        }
      });

      container.appendChild(card);
    });
  }
}

// Gestor del Formulario de Carga de Planos en la Galería
class GalleryUploadManager {
  constructor() {
    this.panel = document.getElementById('upload-blueprint-panel');
    this.btnToggle = document.getElementById('btn-toggle-upload');
    this.btnClose = document.getElementById('btn-close-upload');
    this.btnCancel = document.getElementById('btn-cancel-upload');
    this.form = document.getElementById('upload-blueprint-form');
    this.fileInput = document.getElementById('bp-file-input');
    this.dropzone = document.getElementById('bp-dropzone');
    this.previewImg = document.getElementById('bp-upload-preview');
    this.placeholder = document.getElementById('bp-dropzone-placeholder');
    this.fileNameLabel = document.getElementById('bp-file-name');

    this.uploadedImageDataUrl = '';

    if (this.form) {
      this.init();
    }
  }

  init() {
    if (this.btnToggle) {
      this.btnToggle.addEventListener('click', () => {
        const isHidden = this.panel.hasAttribute('hidden');
        this.setPanelVisible(isHidden);
      });
    }

    if (this.btnClose) {
      this.btnClose.addEventListener('click', () => this.setPanelVisible(false));
    }

    if (this.btnCancel) {
      this.btnCancel.addEventListener('click', () => {
        this.resetForm();
        this.setPanelVisible(false);
      });
    }

    if (this.fileInput) {
      this.fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) this.handleFile(file);
      });
    }

    if (this.dropzone) {
      ['dragenter', 'dragover'].forEach(evtName => {
        this.dropzone.addEventListener(evtName, (e) => {
          e.preventDefault();
          this.dropzone.classList.add('drag-over');
        });
      });

      ['dragleave', 'drop'].forEach(evtName => {
        this.dropzone.addEventListener(evtName, (e) => {
          e.preventDefault();
          this.dropzone.classList.remove('drag-over');
        });
      });

      this.dropzone.addEventListener('drop', (e) => {
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) {
          this.handleFile(file);
        }
      });
    }

    this.form.addEventListener('submit', (e) => this.handleSubmit(e));
  }

  setPanelVisible(visible) {
    if (!this.panel || !this.btnToggle) return;
    if (visible) {
      this.panel.removeAttribute('hidden');
      this.btnToggle.setAttribute('aria-expanded', 'true');
    } else {
      this.panel.setAttribute('hidden', '');
      this.btnToggle.setAttribute('aria-expanded', 'false');
    }
  }

  handleFile(file) {
    if (!file.type.startsWith('image/') && !file.name.toLowerCase().endsWith('.svg')) {
      showToast('Por favor selecciona una imagen válida (SVG, PNG, JPG o WEBP).');
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      showToast('El archivo supera 3 MB. Reduce su tamaño para guardarlo en el navegador.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      this.uploadedImageDataUrl = ev.target.result;
      if (this.previewImg) {
        this.previewImg.src = this.uploadedImageDataUrl;
        this.previewImg.hidden = false;
      }
      if (this.placeholder) {
        this.placeholder.style.display = 'none';
      }
      if (this.fileNameLabel) {
        this.fileNameLabel.textContent = `Archivo listo: ${file.name}`;
      }
    };
    reader.readAsDataURL(file);
  }

  handleSubmit(e) {
    e.preventDefault();

    if (!this.uploadedImageDataUrl) {
      showToast('Selecciona o arrastra la imagen del plano antes de guardar.');
      return;
    }

    const now = new Date();
    const formattedDate = now.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    const title = document.getElementById('bp-title').value.trim();
    const code = document.getElementById('bp-code').value.trim();
    const category = document.getElementById('bp-category').value;
    const scale = document.getElementById('bp-scale').value.trim();
    const format = document.getElementById('bp-format').value;
    const norm = document.getElementById('bp-norm').value.trim();
    const material = document.getElementById('bp-material').value.trim() || 'No especificado';
    const tolerance = document.getElementById('bp-tolerance').value.trim() || 'ISO 2768-m';
    const author = document.getElementById('bp-author').value.trim();
    const projection = document.getElementById('bp-projection').value.trim() || 'Primer Diedro (ISO-E)';
    const description = document.getElementById('bp-description').value.trim();

    const newBlueprint = {
      id: `user-bp-${Date.now()}`,
      isCustom: true,
      category,
      title,
      code,
      scale,
      format,
      author,
      date: formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1),
      norm,
      material,
      tolerance,
      projection,
      image: this.uploadedImageDataUrl,
      description,
      notes: [
        `Plano subido a la galería institucional (${formattedDate}).`,
        `Sistema de proyección registrado: ${projection}.`,
        `Tolerancia aplicada: ${tolerance}.`
      ]
    };

    try {
      const currentList = getUploadedBlueprints();
      currentList.unshift(newBlueprint);
      saveUploadedBlueprints(currentList);
    } catch (err) {
      showToast('No se pudo guardar en almacenamiento local (límite de espacio excedido).');
      return;
    }

    playTechTone(880, 0.16, 'triangle');
    if (window.blueprintMuseum) {
      window.blueprintMuseum.renderAll();
    }

    this.resetForm();
    this.setPanelVisible(false);
    showToast(`Plano "${title}" publicado en la Galería`);
  }

  resetForm() {
    this.form.reset();
    this.uploadedImageDataUrl = '';
    if (this.previewImg) {
      this.previewImg.src = '';
      this.previewImg.hidden = true;
    }
    if (this.placeholder) {
      this.placeholder.style.display = 'flex';
    }
    if (this.fileNameLabel) {
      this.fileNameLabel.textContent = 'Ningún archivo seleccionado';
    }
  }
}

// Estado activo de la ventana exclusiva del plano
let activeModalBlueprint = null;
let currentBlueprintZoom = 1;

// Modal Exclusivo del Plano con Vista Previa y Especificaciones Completas
function openBlueprintModal(blueprintId) {
  playTechTone(900, 0.12, 'sine');
  const bp = getAllBlueprints().find(b => b.id === blueprintId);
  if (!bp) return;

  const modal = document.getElementById('modal-blueprint');
  if (!modal) return;

  activeModalBlueprint = bp;
  currentBlueprintZoom = 1;

  document.getElementById('modal-bp-title').textContent = bp.title;
  document.getElementById('modal-bp-code').textContent = bp.code;
  document.getElementById('modal-bp-category-badge').textContent = CATEGORY_LABELS[bp.category] || bp.category;
  document.getElementById('modal-bp-desc').textContent = bp.description;
  document.getElementById('modal-bp-footer-norm').textContent =
    `NORMA: ${bp.norm} // ${(bp.projection || 'PRIMER DIEDRO (ISO-E)').toUpperCase()}`;

  const img = document.getElementById('modal-bp-image');
  img.src = bp.image;
  img.alt = `Plano técnico: ${bp.title}`;
  img.className = '';
  applyBlueprintZoom();

  // Rellenar cuadrícula completa de especificaciones
  const specsGrid = document.getElementById('modal-bp-specs-grid');
  const specRows = [
    { label: 'Código de Registro', value: bp.code },
    { label: 'Especialidad', value: CATEGORY_LABELS[bp.category] || bp.category },
    { label: 'Escala Principal', value: bp.scale },
    { label: 'Formato de Lámina', value: bp.format || 'A4 (210 × 297 mm)' },
    { label: 'Normativa Aplicada', value: bp.norm },
    { label: 'Material / Medio', value: bp.material || 'Especificado en plano' },
    { label: 'Tolerancia General', value: bp.tolerance || 'ISO 2768-m' },
    { label: 'Sistema de Proyección', value: bp.projection || 'Primer Diedro (ISO-E)' },
    { label: 'Autor / Departamento', value: bp.author },
    { label: 'Fecha de Registro', value: bp.date || '2026' }
  ];

  specsGrid.innerHTML = specRows.map(row => `
    <div class="bp-spec-item">
      <span class="bp-spec-label">${escapeHtml(row.label)}</span>
      <span class="bp-spec-val">${escapeHtml(row.value)}</span>
    </div>
  `).join('');

  // Rellenar notas de ingeniería
  const notesBox = document.getElementById('modal-bp-notes-box');
  const notesList = document.getElementById('modal-bp-notes-list');
  const notes = Array.isArray(bp.notes) && bp.notes.length > 0
    ? bp.notes
    : ['Plano técnico verificado para consulta académica en el Museo Digital.'];

  notesList.innerHTML = notes.map(n => `<li>${escapeHtml(n)}</li>`).join('');
  notesBox.style.display = 'block';

  // Botón de eliminar disponible solo para planos subidos por el usuario
  const btnDelete = document.getElementById('btn-delete-bp');
  if (btnDelete) {
    btnDelete.style.display = bp.isCustom ? 'inline-flex' : 'none';
  }

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeBlueprintModal() {
  const modal = document.getElementById('modal-blueprint');
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

function zoomBlueprint(delta) {
  currentBlueprintZoom = Math.max(0.6, Math.min(2.6, +(currentBlueprintZoom + delta).toFixed(2)));
  applyBlueprintZoom();
}

function resetBlueprintZoom() {
  currentBlueprintZoom = 1;
  applyBlueprintZoom();
}

function applyBlueprintZoom() {
  const img = document.getElementById('modal-bp-image');
  const label = document.getElementById('modal-bp-zoom-label');
  if (img) {
    img.style.transform = `scale(${currentBlueprintZoom})`;
  }
  if (label) {
    label.textContent = `${Math.round(currentBlueprintZoom * 100)}%`;
  }
}

function deleteCurrentBlueprint() {
  if (!activeModalBlueprint || !activeModalBlueprint.isCustom) return;
  const remaining = getUploadedBlueprints().filter(b => b.id !== activeModalBlueprint.id);
  saveUploadedBlueprints(remaining);
  closeBlueprintModal();
  if (window.blueprintMuseum) {
    window.blueprintMuseum.renderAll();
  }
  showToast('Plano eliminado de la galería');
}

function setBlueprintMode(mode) {
  const img = document.getElementById('modal-bp-image');
  if (!img) return;
  img.className = '';
  if (mode === 'cad') {
    img.classList.add('blueprint-mode-cad');
    showToast('Modo de Alto Contraste CAD activado');
  } else if (mode === 'light') {
    img.classList.add('blueprint-mode-light');
    showToast('Modo Impresión Normalizada activado');
  } else {
    showToast('Modo Blueprint Clásico activado');
  }
}

function triggerDownload() {
  playTechTone(1100, 0.15, 'triangle');
  if (!activeModalBlueprint || !activeModalBlueprint.image) {
    showToast('No hay archivo disponible para descargar');
    return;
  }

  const link = document.createElement('a');
  link.href = activeModalBlueprint.image;
  const safeSlug = (activeModalBlueprint.title || 'plano-tecnico')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  const isSvg = activeModalBlueprint.image.endsWith('.svg') || activeModalBlueprint.image.startsWith('data:image/svg');
  link.download = `${safeSlug}.${isSvg ? 'svg' : 'png'}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showToast(`Descargando: ${activeModalBlueprint.title}`);
}

// Modal auxiliar de Hotspot General
function closeHotspotModal() {
  const modal = document.getElementById('modal-hotspot');
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

// --- 6. Sintetizador de Sonido Web Audio API ---
let audioCtx = null;

function playTechTone(freq = 880, duration = 0.15, type = 'sine') {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (err) {
    // Silencio seguro si Web Audio no está disponible
  }
}

// Sistema de Notificaciones Flotantes (Toast)
let toastTimeout = null;
function showToast(message) {
  const toast = document.getElementById('toast-msg');
  if (!toast) return;

  toast.querySelector('.toast-text').textContent = message;
  toast.classList.add('show');

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}

// --- 7. Inicialización General al Cargar el DOM ---
document.addEventListener('DOMContentLoaded', () => {
  // Inicializar enrutador SPA
  window.appRouter = new AppRouter();

  // Inicializar visor 360 con Pannellum
  initPannellumViewer();

  // Inicializar museo y galería de planos CAD
  window.blueprintMuseum = new BlueprintMuseumManager();

  // Inicializar gestor de carga de nuevos planos
  window.galleryUpload = new GalleryUploadManager();

  // Escuchar selector de pestañas en el modal de dibujo técnico
  const modalTabButtons = document.querySelectorAll('.modal-tab-btn');
  modalTabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabTarget = btn.getAttribute('data-tab');
      switchModalTab(tabTarget);
    });
  });

  // Botón de audioguía técnica en el modal
  const btnAudioGuideTd = document.getElementById('btn-audio-guide-td');
  if (btnAudioGuideTd) {
    btnAudioGuideTd.addEventListener('click', () => {
      playTechTone(523, 0.15, 'triangle');
      setTimeout(() => playTechTone(659, 0.15, 'triangle'), 150);
      setTimeout(() => playTechTone(784, 0.22, 'triangle'), 300);
      showToast('Sintetizando audioguía técnica: Normas ISO y Formatos A4...');
    });
  }

  // Formulario de contacto institucional
  const contactForm = document.getElementById('institutional-contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      playTechTone(880, 0.2, 'sine');
      showToast('¡Mensaje enviado con éxito al departamento de mecatrónica!');
      contactForm.reset();
    });
  }

  // Cierre de modales al hacer clic en el fondo oscuro
  document.querySelectorAll('.modal-backdrop').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  });

  // Cierre con la tecla Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeTechnicalDrawingModal();
      closeBlueprintModal();
      closeHotspotModal();
    }
  });
});
