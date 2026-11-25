/**
 * ==========================================================================
 * COLEGIO 3D Y MUSEO - LÓGICA FRONT-END PRINCIPAL (VANILLA JS + PANNELLUM)
 * Especialidad: Mecatrónica y Visor Panorámico 360°
 * ==========================================================================
 */

'use strict';

// Variable global para acceder a la instancia activa de Pannellum
let pannellumViewer = null;

// --- 1. Base de Datos del Museo de Planos Técnicos CAD ---
const BLUEPRINTS_DATA = [
  {
    id: 'mec-01',
    category: 'mecanica',
    title: 'Tren de Engranajes Planetario Epicicloidal',
    code: 'PLANO: MEC-01A',
    scale: '1:2.5',
    author: 'Taller de Mecanizado',
    date: 'Octubre 2024',
    norm: 'ISO 53 / DIN 867',
    image: 'assets/blueprint-gear.svg',
    description: 'Diseño geométrico de corona dentada y satélites con módulo normal m = 2.5 mm. Especificación de tolerancias dimensionales H7/g6 y tratamiento térmico superficial de nitrurado.'
  },
  {
    id: 'rob-04',
    category: 'robotica',
    title: 'Cinemática de Brazo Articulado 4-DOF',
    code: 'PLANO: ROB-04X',
    scale: '1:5',
    author: 'Laboratorio de Robótica',
    date: 'Noviembre 2024',
    norm: 'Denavit-Hartenberg / ISO 9787',
    image: 'assets/blueprint-robot.svg',
    description: 'Envolvente de trabajo espacial y dimensionamiento estructural de eslabones en duraluminio 7075-T6. Incluye cálculo de momentos de inercia y pares motores en cada articulación.'
  },
  {
    id: 'elec-02',
    category: 'electronica',
    title: 'Etapa de Potencia Puente H MOSFET 48V',
    code: 'PLANO: ELEC-02C',
    scale: 'N/A (Esquemático)',
    author: 'Cátedra de Electrónica',
    date: 'Diciembre 2024',
    norm: 'IEEE Std 315 / IEC 60617',
    image: 'assets/blueprint-circuit.svg',
    description: 'Diagrama circuital para control bidireccional PWM de motores DC de alta corriente con aislamiento galvánico optoacoplado y protección térmica por termistor NTC.'
  },
  {
    id: 'pneu-03',
    category: 'neumatica',
    title: 'Circuito Electroneumático Cilindro 5/2',
    code: 'PLANO: PNEU-03',
    scale: '1:1',
    author: 'Bancos de Neumática',
    date: 'Septiembre 2024',
    norm: 'ISO 1219-1 / CETOP',
    image: 'assets/blueprint-pneumatic.svg',
    description: 'Esquema de conexiones de aire comprimido con unidad de mantenimiento FRL, válvula biestable pilotada 24V DC y amortiguación neumática de fin de carrera regulable.'
  }
];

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
    if (!hash || !['inicio', 'colegio-3d', 'nosotros'].includes(hash)) {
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

// --- 3. Inicialización e Integración de Pannellum 360 Viewer ---
function initPannellumViewer() {
  const panoramaContainer = document.getElementById('panorama-360');
  if (!panoramaContainer) return;

  // Detectar si el usuario abrió el proyecto mediante el protocolo file://
  const isFileProtocol = window.location.protocol === 'file:';
  const corsNotice = document.getElementById('cors-notice');
  if (isFileProtocol && corsNotice) {
    corsNotice.style.display = 'flex';
  }

  // Comprobar que la librería Pannellum esté disponible vía CDN
  if (typeof pannellum === 'undefined') {
    console.error('Error: La librería Pannellum no se cargó correctamente desde el CDN.');
    showToast('Error cargando el motor 360. Verifica tu conexión a Internet.');
    return;
  }

  try {
    /**
     * Configuración del visor 360 Pannellum:
     * - Panorama: assets/panoramas/cuarto.jpg
     * - Puntos de interés (Hotspots) interactivos con coordenadas de pitch y yaw
     * - Al hacer clic en un hotspot, se abre la ventana modal con información de Dibujo Técnico
     */
    pannellumViewer = pannellum.viewer('panorama-360', {
      type: 'equirectangular',
      panorama: 'assets/panoramas/cuarto.jpg',
      autoLoad: true,
      autoRotate: -0.6,
      compass: true,
      showZoomCtrl: false,        // Conectado a los botones técnicos del HUD
      showFullscreenCtrl: false,  // Conectado al botón técnico del HUD
      mouseZoom: true,
      touchPan: true,
      hfov: 100,
      minHfov: 45,
      maxHfov: 120,
      pitch: 0,
      yaw: 0,
      hotSpotDebug: false,
      hotSpots: [
        {
          id: 'hs-formatos-iso',
          pitch: -2.0,
          yaw: 18.0,
          type: 'info',
          text: 'Estación 01: Normas ISO y Formatos Normalizados (A4)',
          clickHandlerFunc: function (evt, args) {
            if (evt && evt.stopPropagation) evt.stopPropagation();
            openTechnicalDrawingModal('tab-formatos');
          },
          clickHandlerArgs: 'tab-formatos',
          cssClass: 'custom-tech-hotspot'
        },
        {
          id: 'hs-acotacion-iso',
          pitch: 4.5,
          yaw: -60.0,
          type: 'info',
          text: 'Estación 02: Sistemas de Acotación y Tolerancias (ISO 129)',
          clickHandlerFunc: function (evt, args) {
            if (evt && evt.stopPropagation) evt.stopPropagation();
            openTechnicalDrawingModal('tab-acotacion');
          },
          clickHandlerArgs: 'tab-acotacion',
          cssClass: 'custom-tech-hotspot'
        },
        {
          id: 'hs-lineas-iso',
          pitch: -6.0,
          yaw: 135.0,
          type: 'info',
          text: 'Estación 03: Tipos de Líneas y Proyección Diédrica (ISO 128)',
          clickHandlerFunc: function (evt, args) {
            if (evt && evt.stopPropagation) evt.stopPropagation();
            openTechnicalDrawingModal('tab-lineas');
          },
          clickHandlerArgs: 'tab-lineas',
          cssClass: 'custom-tech-hotspot'
        }
      ]
    });

    // Control de eventos de Pannellum
    pannellumViewer.on('load', () => {
      if (corsNotice) corsNotice.style.display = 'none';
      showToast('Panorama 360° cargado con éxito');
    });

    pannellumViewer.on('error', (err) => {
      console.warn('Pannellum error de carga de textura:', err);
      if (corsNotice) corsNotice.style.display = 'flex';
    });

    // Conectar botones de la barra de herramientas del HUD
    setupViewerControls();

    // Iniciar bucle de telemetría de coordenadas (Yaw, Pitch, Hfov)
    startTelemetryLoop();

    // Delegación adicional de eventos para asegurar el clic sobre tooltips en dispositivos táctiles
    panoramaContainer.addEventListener('click', (e) => {
      const tooltip = e.target.closest('.pnlm-tooltip, .pnlm-hotspot');
      if (tooltip) {
        openTechnicalDrawingModal('tab-formatos');
      }
    });

  } catch (err) {
    console.error('Error inicializando Pannellum:', err);
  }
}

// Configuración de los botones de interacción con el visor Pannellum
function setupViewerControls() {
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnReset = document.getElementById('btn-reset-view');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const btnAutoRotate = document.getElementById('btn-autorotate');

  let isAutoRotating = true;

  if (btnZoomIn) {
    btnZoomIn.addEventListener('click', () => {
      if (!pannellumViewer) return;
      const currentHfov = pannellumViewer.getHfov();
      pannellumViewer.setHfov(Math.max(45, currentHfov - 12));
    });
  }

  if (btnZoomOut) {
    btnZoomOut.addEventListener('click', () => {
      if (!pannellumViewer) return;
      const currentHfov = pannellumViewer.getHfov();
      pannellumViewer.setHfov(Math.min(120, currentHfov + 12));
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      if (!pannellumViewer) return;
      pannellumViewer.lookAt(0, 0, 100, 1000);
      showToast('Orientación 360° reiniciada');
    });
  }

  if (btnAutoRotate) {
    btnAutoRotate.addEventListener('click', () => {
      if (!pannellumViewer) return;
      if (isAutoRotating) {
        pannellumViewer.stopAutoRotate();
        btnAutoRotate.classList.remove('active');
        showToast('Rotación automática pausada');
      } else {
        pannellumViewer.startAutoRotate(-0.8);
        btnAutoRotate.classList.add('active');
        showToast('Rotación automática activa');
      }
      isAutoRotating = !isAutoRotating;
    });
  }

  if (btnFullscreen) {
    btnFullscreen.addEventListener('click', () => {
      if (!pannellumViewer) return;
      pannellumViewer.toggleFullscreen();
    });
  }

  // Botones de enfoque rápido a las estaciones de dibujo técnico
  const lookButtons = document.querySelectorAll('[data-look]');
  lookButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetLook = btn.getAttribute('data-look');
      lookButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      if (!pannellumViewer) return;

      switch (targetLook) {
        case 'formatos':
          pannellumViewer.lookAt(-2.0, 18.0, 85, 1200);
          showToast('Enfocando: Estación de Formatos A4');
          break;
        case 'acotacion':
          pannellumViewer.lookAt(4.5, -60.0, 85, 1200);
          showToast('Enfocando: Estación de Acotación');
          break;
        case 'lineas':
          pannellumViewer.lookAt(-6.0, 135.0, 85, 1200);
          showToast('Enfocando: Estación de Líneas y Vistas');
          break;
        case 'general':
          pannellumViewer.lookAt(0, 0, 100, 1200);
          showToast('Vista panorámica general');
          break;
      }
    });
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

// --- 5. Gestor de la Galería del Museo de Planos CAD ---
class BlueprintMuseumManager {
  constructor() {
    this.grid = document.getElementById('blueprint-grid');
    this.filterButtons = document.querySelectorAll('.filter-pill');
    this.currentFilter = 'all';

    this.init();
  }

  init() {
    this.renderBlueprints();

    this.filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-filter');
        this.filterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentFilter = cat;
        this.renderBlueprints();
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

  renderBlueprints() {
    if (!this.grid) return;
    this.grid.innerHTML = '';

    const filtered = this.currentFilter === 'all'
      ? BLUEPRINTS_DATA
      : BLUEPRINTS_DATA.filter(item => item.category === this.currentFilter);

    filtered.forEach(bp => {
      const card = document.createElement('article');
      card.className = 'blueprint-card corner-frame';
      card.innerHTML = `
        <div class="blueprint-preview-box">
          <img src="${bp.image}" alt="${bp.title}" loading="lazy">
          <div class="blueprint-badge-layer">
            <span class="badge-tech">${bp.code}</span>
            <span class="badge-tech badge-amber">${bp.scale}</span>
          </div>
        </div>
        <div class="blueprint-info">
          <h3 class="blueprint-title">${bp.title}</h3>
          <div class="blueprint-meta">
            <div><strong>NORMA:</strong> ${bp.norm}</div>
            <div><strong>ÁREA:</strong> ${bp.author}</div>
          </div>
          <p class="blueprint-desc">${bp.description}</p>
          <button class="btn btn-secondary btn-sm" style="margin-top:auto;" onclick="openBlueprintModal('${bp.id}')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>
            </svg>
            Inspeccionar Cotas y Detalles
          </button>
        </div>
      `;
      this.grid.appendChild(card);
    });
  }
}

// Modal de Inspección de Planos a Pantalla Completa
function openBlueprintModal(blueprintId) {
  playTechTone(900, 0.12, 'sine');
  const bp = BLUEPRINTS_DATA.find(b => b.id === blueprintId);
  if (!bp) return;

  const modal = document.getElementById('modal-blueprint');
  if (!modal) return;

  document.getElementById('modal-bp-title').textContent = bp.title;
  document.getElementById('modal-bp-code').textContent = bp.code;
  const img = document.getElementById('modal-bp-image');
  img.src = bp.image;
  img.className = '';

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
  showToast('Iniciando descarga del archivo vectorial SVG...');
  setTimeout(() => {
    showToast('Archivo técnico guardado en su dispositivo');
  }, 1200);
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

  // Inicializar museo de planos CAD
  window.blueprintMuseum = new BlueprintMuseumManager();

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
