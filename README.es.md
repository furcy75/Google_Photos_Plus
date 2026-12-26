<div align="center">

<img src="extension/icons/icon128.png" alt="Google Photos Plus" width="88" height="88" />

# Google Photos Plus

**Herramienta minimalista y ultrarrápida para ordenar Google Photos en Windows y Linux.**

[![Version](https://img.shields.io/badge/version-2.2.0-2563eb?style=flat-square)](CHANGELOG.md)
[![Manifest V3](https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-16a34a?style=flat-square)](extension/manifest.json)
[![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20Linux-4f46e5?style=flat-square)](#instalación-un-solo-archivo-cero-dependencias)
[![License: MIT](https://img.shields.io/badge/license-MIT-64748b?style=flat-square)](LICENSE)

<p align="center">
  <a href="README.md"><img src="docs/flags/en.svg" width="20" height="14" alt="EN" /> English</a> &nbsp;·&nbsp;
  <a href="README.fr.md"><img src="docs/flags/fr.svg" width="20" height="14" alt="FR" /> Français</a> &nbsp;·&nbsp;
  <a href="README.es.md"><img src="docs/flags/es.svg" width="20" height="14" alt="ES" /> <b>Español</b></a> &nbsp;·&nbsp;
  <a href="README.de.md"><img src="docs/flags/de.svg" width="20" height="14" alt="DE" /> Deutsch</a> &nbsp;·&nbsp;
  <a href="README.it.md"><img src="docs/flags/it.svg" width="20" height="14" alt="IT" /> Italiano</a> &nbsp;·&nbsp;
  <a href="README.pt.md"><img src="docs/flags/pt.svg" width="20" height="14" alt="PT" /> Português</a>
</p>

</div>

---

## 🎯 ¿Para qué sirve?

Ordenar miles de fotos en Google Photos desde el navegador resulta lento: cada eliminación pide confirmación, pierdes el punto donde dejaste de revisar, no puedes marcar/desmarcar fotos verificadas ni filtrar solo las pendientes, y Google cerró el acceso completo a la biblioteca en su API en 2025.

**Google Photos Plus** abre Google Photos en su propia ventana de aplicación (`--app`) con una extensión Manifest V3 100 % local, ligera y sin lag.

---

## ✨ Ventajas clave

- **⚡ Minimalista y sin lag**: barra de control ultracompacta (`Fecha · Ant. / Borrar / Sig. · ⚙️ / Minimizar`), sin desenfoques pesados de GPU.
- **🔒 100 % local y privado**: sin servidores externos, sin telemetría, usando directamente tu sesión habitual de Google.
- **🛡️ Eliminación segura**: siempre envía a la **Papelera de Google Photos** (60 días) y nunca confirma borrados permanentes automáticamente.
- **💻 Windows y Linux, 0 dependencias**: un único instalador ([`install.cmd`](install.cmd)) sin Python ni Node.js.
- **☁️ Sincronización y copia JSON**: sincroniza tu último punto de parada entre PCs mediante Chrome Sync + exportar/importar JSON con fusión inteligente.

---

## 🛠️ Funciones y opciones configurables

### Controles compactos siempre discretos
- **📅 Fecha de la foto** visible directamente en la barra inferior.
- **🗑️ Eliminación en 1 clic (`Supr`, `S` o `X`)** hacia la papelera y avance automático.
- **✅ Indicador verde «✓ Vérifié» abajo a la derecha (`V`)**: haz clic o pulsa **`V`** en cualquier momento para **validar o desvalidar** la foto que estás viendo.

### Todas las demás funciones en `⚙️ Opciones`
- **🔍 Filtro «Solo no verificadas» (`F`)**: atenúa las verificadas en la cuadrícula y las salta automáticamente al navegar con `→` / `←`.
- **🔖 Marcadores independientes (`B`)**: hasta 200 marcadores con notas personalizadas.
- **📍 Reanudación automática, parada manual (`M`) e historial**.
- **💾 Copia de seguridad y restauración JSON** (fusión sin pérdidas o reemplazo completo).
- **🔄 Actualización automática al iniciar**: comprueba GitHub al abrir la aplicación e instala las actualizaciones automáticamente, con botón **`↻ Recharger`** dentro de **`⚙️ Options`**.
- **🎛️ Preferencias configurables**: confirmación directa de borrado, validación automática al avanzar (`→` / `Espacio`), mostrar fecha, mostrar indicador verde, o mostrar botones extra en la barra (desactivado por defecto).

---

## 🚀 Instalación (un solo archivo, cero dependencias)

- **Windows**: haz doble clic en **`install.cmd`**.
- **Linux**: ejecuta `sh install.cmd` en una terminal.

`install.cmd` copia permanentemente la extensión, crea los accesos directos **`Google Photos Plus`**, copia la ruta al portapapeles y abre `chrome://extensions/`. Luego activa **Modo de desarrollador → Cargar descomprimida → `Ctrl+V` → Confirmar** (una sola vez).

- **Desinstalar**: `install.cmd --uninstall` (Windows) / `sh install.cmd --uninstall` (Linux).

---

## ⌨️ Atajos de teclado

| Tecla | Acción |
|---|---|
| `→` o `Espacio` | Foto siguiente *(valida si está activo; `Espacio` pausa vídeos)* |
| `←` | Foto anterior |
| `Supr`, `S` o `X` | Enviar a la papelera en 1 clic |
| `V` | Validar / Desvalidar la foto actual |
| `F` | Activar / desactivar filtro **Solo no verificadas** |
| `B` | Añadir / quitar **Marcador** 🔖 |
| `M` | Fijar / quitar **Parada manual** 📌 |
| `H` | Minimizar / mostrar la barra |
| `Esc` | Cerrar el panel de opciones |

Licencia [MIT](LICENSE).
