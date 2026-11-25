# Colegio 3D y Museo • Recorrido Virtual y Museo Técnico de Mecatrónica

Plataforma web fundacional e interactiva desarrollada con **HTML5 Semántico**, **CSS3 Moderno** (estética industrial mecatrónica), **Vanilla JavaScript (ES6+)** y el visor panorámico **Pannellum (vía CDN)**.

---

## 📁 Estructura del Proyecto

```plaintext
Museo digital/
│
├── index.html                  # Estructura semántica principal, vistas SPA y modales
├── css/
│   └── style.css               # Sistema de diseño, HUD, temas Pannellum y responsividad
├── js/
│   └── app.js                  # Enrutador de vistas, visor Pannellum 360°, hotspots y audioguía
├── assets/
│   ├── panoramas/
│   │   └── cuarto.jpg          # Imagen panorámica equirrectangular 360° para prueba local
│   ├── logo.svg                # Insignia mecatrónica institucional
│   ├── blueprint-gear.svg      # Plano técnico: Tren de engranes planetario
│   ├── blueprint-robot.svg     # Plano técnico: Brazo robótico articulado 4-DOF
│   ├── blueprint-circuit.svg   # Plano técnico: Etapa de potencia puente H MOSFET
│   └── blueprint-pneumatic.svg # Plano técnico: Circuito electroneumático 5/2
└── README.md                   # Instrucciones de ejecución y documentación técnica
```

---

## 🚀 Cómo Ejecutar el Proyecto Localmente

> [!IMPORTANT]
> **Nota de Seguridad del Navegador (CORS en WebGL):**  
> Pannellum utiliza WebGL para renderizar la textura 360° de `assets/panoramas/cuarto.jpg`. Todos los navegadores modernos (Chrome, Edge, Firefox) restringen la carga de texturas locales si se abre directamente con doble clic bajo el protocolo `file:///`.  
> Por ello, se recomienda ejecutarlo a través de un servidor local ligero.

### Opción 1: Con la extensión Live Server de VS Code (Recomendada)
1. Abre la carpeta `c:\Users\George\Documents\Museo digital` en **Visual Studio Code**.
2. Haz clic derecho sobre el archivo **`index.html`** y selecciona **"Open with Live Server"** (o presiona **Go Live** en la barra de estado inferior).
3. Tu navegador se abrirá automáticamente en `http://127.0.0.1:5500`.

---

### Opción 2: Con Python
Si tienes Python instalado:
```powershell
cd "c:\Users\George\Documents\Museo digital"
python -m http.server 8000
```
Luego abre tu navegador en: **`http://localhost:8000`**

---

### Opción 3: Con Node.js (`serve`)
Si tienes Node.js instalado:
```powershell
cd "c:\Users\George\Documents\Museo digital"
npx serve .
```

---

### Opción 4: Con Google Chrome / Microsoft Edge (Vía CLI permitiendo archivos locales)
Si deseas abrirlo sin instalar ningún servidor:
```powershell
# En Windows (Cerrando previamente instancias de Chrome/Edge):
chrome.exe --allow-file-access-from-files "c:\Users\George\Documents\Museo digital\index.html"
# O con Microsoft Edge:
msedge.exe --allow-file-access-from-files "c:\Users\George\Documents\Museo digital\index.html"
```

---

## 🛠️ Novedades del Visor 360° con Pannellum

1. **Integración de Pannellum vía CDN**:
   - Estilos: `https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css`
   - Script: `https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js`
   - Textura objetivo: `assets/panoramas/cuarto.jpg`.

2. **Hotspots Interactivos con Coordenadas (Pitch y Yaw)**:
   - **Estación 01 (Pitch: -2.0°, Yaw: 18.0°)**: *Normas ISO y Formatos Normalizados (A4)*.
   - **Estación 02 (Pitch: 4.5°, Yaw: -60.0°)**: *Sistemas de Acotación y Tolerancias (ISO 129)*.
   - **Estación 03 (Pitch: -6.0°, Yaw: 135.0°)**: *Tipos de Líneas y Proyección Diédrica (ISO 128)*.

3. **Modal Técnico Responsivo de Dibujo Técnico**:
   - Al pulsar cualquier baliza interactiva en la vista 360°, se despliega una ventana modal con pestañas:
     - 📐 **Formatos ISO 216 / A4**: Regla de doblado ($1 : \sqrt{2}$), tabla comparativa completa de formatos de lámina (A0 a A4 con fila destacada para A4) y márgenes de archivo.
     - 📏 **Acotación ISO 129-1**: Líneas de cota, flechas normalizadas, cifras de cota y símbolos universales ($\varnothing, R, \square, S\varnothing$).
     - ✏️ **Líneas y Proyección ISO 128**: Línea continua gruesa, trazos finos, trazo y punto, y sistema de proyección europeo en primer diedro (ISO-E).
     - 🏷️ **Cajetín ISO 7200**: Campos obligatorios, tolerancias generales y método de escala.
   - Cuenta con sintetizador de **Audioguía Técnica** con Web Audio API y botón para saltar al plano vectorial correspondiente en el Museo CAD.

4. **HUD de Telemetría Dinámico**:
   - Lectura en tiempo real de ángulos de inclinación (Pitch), azimut (Yaw) y campo visual (HFOV).
   - Botones de enfoque rápido para orientar la cámara hacia cada estación de dibujo técnico con animaciones suaves de transición.
