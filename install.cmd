: << 'WIN_EOF'
@echo off
chcp 65001 >nul
set "GPP_FILE=%~f0"
set "GPP_ARGS=%*"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$raw = Get-Content -Raw -Encoding UTF8 $env:GPP_FILE; $s = '#WIN_' + 'PS_BEGIN'; $e = '#WIN_' + 'PS_END'; $a = $raw.IndexOf($s) + $s.Length; $b = $raw.IndexOf($e); $code = $raw.Substring($a, $b - $a); $argArr = @(); if ($env:GPP_ARGS) { $argArr = $env:GPP_ARGS.Trim() -split '\s+' }; & ([scriptblock]::Create($code)) $env:GPP_FILE $argArr"
exit /b %ERRORLEVEL%
WIN_EOF
# ==============================================================================
# Google Photos Plus - Zero-Dependency Installer (Windows & Linux)
# Auto-updates automatically on launch whenever a newer GitHub release exists.
#   Windows : double-click install.cmd
#   Linux   : sh install.cmd
#   Remove  : install.cmd --uninstall  /  sh install.cmd --uninstall
# ==============================================================================
set -eu

APP_NAME="Google Photos Plus"
APP_URL="https://photos.google.com/"
GITHUB_REPO="furcy75/Google_Photos_Plus"

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
SOURCE_EXT_DIR="$SCRIPT_DIR/extension"
SOURCE_PNG="$SOURCE_EXT_DIR/icons/icon128.png"
INSTALL_ROOT="${XDG_DATA_HOME:-$HOME/.local/share}/google-photos-plus"
DEST_EXT_DIR="$INSTALL_ROOT/extension"

UNINSTALL=0
NO_OPEN=0
LANG_CODE=""

for arg in "$@"; do
  case "$arg" in
    --uninstall) UNINSTALL=1 ;;
    --no-open) NO_OPEN=1 ;;
    --lang=fr) LANG_CODE="fr" ;;
    --lang=en) LANG_CODE="en" ;;
    -h|--help)
      printf '%s - Zero-Dependency Installer (Windows & Linux)\n' "$APP_NAME"
      printf 'Usage:\n'
      printf '  sh install.cmd              Install %s (with auto-update on launch)\n' "$APP_NAME"
      printf '  sh install.cmd --uninstall  Remove installed files and shortcuts\n'
      printf '  sh install.cmd --no-open    Do not open chrome://extensions/\n'
      exit 0
      ;;
  esac
done

if [ -z "$LANG_CODE" ]; then
  case "${LC_ALL:-${LANG:-}}" in
    fr*|FR*) LANG_CODE="fr" ;;
    *) LANG_CODE="en" ;;
  esac
fi

get_desktop_dir() {
  if command -v xdg-user-dir >/dev/null 2>&1; then
    d="$(xdg-user-dir DESKTOP 2>/dev/null || true)"
    if [ -n "$d" ] && [ "$d" != "$HOME" ] && [ -d "$d" ]; then
      printf '%s\n' "$d"
      return 0
    fi
  fi
  if [ -d "$HOME/Desktop" ]; then
    printf '%s\n' "$HOME/Desktop"
    return 0
  fi
  if [ -d "$HOME/Bureau" ]; then
    printf '%s\n' "$HOME/Bureau"
    return 0
  fi
  return 1
}

# --- LINUX UNINSTALL MODE ---
if [ "$UNINSTALL" -eq 1 ]; then
  printf '\n==========================================================\n'
  if [ "$LANG_CODE" = "fr" ]; then
    printf '  Google Photos Plus - Desinstallation (Linux)\n'
  else
    printf '  Google Photos Plus - Uninstaller (Linux)\n'
  fi
  printf '==========================================================\n\n'

  rm -rf "$INSTALL_ROOT"
  APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
  rm -f "$APPS_DIR/google-photos-plus.desktop" "$APPS_DIR/google-photos-plus-update.desktop" "$APPS_DIR/tri-google-photos.desktop"
  DESK_DIR="$(get_desktop_dir || true)"
  if [ -n "$DESK_DIR" ]; then
    rm -f "$DESK_DIR/google-photos-plus.desktop" "$DESK_DIR/tri-google-photos.desktop"
  fi

  if [ "$LANG_CODE" = "fr" ]; then
    printf '[OK] Les fichiers et raccourcis Google Photos Plus ont ete supprimes.\n'
    printf '[INFO] Pensez aussi a retirer "Google Photos Plus" dans chrome://extensions/.\n'
  else
    printf '[OK] Google Photos Plus files and shortcuts have been removed.\n'
    printf '[INFO] Remember to also remove "Google Photos Plus" from chrome://extensions/.\n'
  fi
  exit 0
fi

# --- LINUX INSTALL MODE ---
printf '\n==========================================================\n'
if [ "$LANG_CODE" = "fr" ]; then
  printf '  Google Photos Plus - Installateur Linux (0 dependance)\n'
else
  printf '  Google Photos Plus - Linux Installer (Zero Dependencies)\n'
fi
printf '==========================================================\n\n'

if [ ! -f "$SOURCE_EXT_DIR/manifest.json" ]; then
  if [ "$LANG_CODE" = "fr" ]; then
    printf '[ERREUR] Fichier extension/manifest.json introuvable a cote de install.cmd.\n' >&2
  else
    printf '[ERROR] extension/manifest.json not found next to install.cmd.\n' >&2
  fi
  exit 1
fi

BROWSER_MODE=""
BROWSER_BIN=""
for candidate in google-chrome google-chrome-stable chromium chromium-browser brave-browser microsoft-edge microsoft-edge-stable; do
  if command -v "$candidate" >/dev/null 2>&1; then
    BROWSER_MODE="bin"
    BROWSER_BIN="$(command -v "$candidate")"
    break
  fi
done

if [ -z "$BROWSER_MODE" ] && command -v flatpak >/dev/null 2>&1; then
  for app_id in com.google.Chrome org.chromium.Chromium com.brave.Browser; do
    if flatpak info "$app_id" >/dev/null 2>&1; then
      BROWSER_MODE="flatpak"
      BROWSER_BIN="$app_id"
      break
    fi
  done
fi

if [ -z "$BROWSER_MODE" ]; then
  if [ "$LANG_CODE" = "fr" ]; then
    printf '[ERREUR] Aucun navigateur compatible trouve (Google Chrome, Chromium, Brave ou Edge).\n' >&2
  else
    printf '[ERROR] No supported browser found (Google Chrome, Chromium, Brave, or Edge).\n' >&2
  fi
  exit 1
fi

if [ "$LANG_CODE" = "fr" ]; then
  printf '[OK] Navigateur detecte : %s\n' "$BROWSER_BIN"
else
  printf '[OK] Browser detected: %s\n' "$BROWSER_BIN"
fi

# 1. Copy extension files permanently
mkdir -p "$INSTALL_ROOT"
rm -rf "$DEST_EXT_DIR" "$INSTALL_ROOT/update.cmd"
cp -R "$SOURCE_EXT_DIR" "$DEST_EXT_DIR"
if [ -f "$SOURCE_PNG" ]; then
  cp "$SOURCE_PNG" "$INSTALL_ROOT/icon128.png"
fi

if [ "$LANG_CODE" = "fr" ]; then
  printf '[OK] Fichiers de l extension copies durablement dans :\n     %s\n' "$DEST_EXT_DIR"
else
  printf '[OK] Extension files copied permanently to:\n     %s\n' "$DEST_EXT_DIR"
fi

# 2. Generate launcher with automatic update check on launch (3s timeout, never blocks Chrome)
LAUNCHER_SH="$INSTALL_ROOT/launch.sh"
cat > "$LAUNCHER_SH" <<EOF
#!/usr/bin/env sh
INSTALL_ROOT="$INSTALL_ROOT"
DEST_EXT="\$INSTALL_ROOT/extension"
LATEST_API="https://api.github.com/repos/$GITHUB_REPO/releases/latest"

semver_gt() {
  v1="\$(printf '%s' "\$1" | sed 's/^[vV]//')"
  v2="\$(printf '%s' "\$2" | sed 's/^[vV]//')"
  a1="\$(printf '%s' "\$v1" | cut -d. -f1 | tr -cd '0-9')"; a1="\${a1:-0}"
  a2="\$(printf '%s' "\$v1" | cut -d. -f2 | tr -cd '0-9')"; a2="\${a2:-0}"
  a3="\$(printf '%s' "\$v1" | cut -d. -f3 | tr -cd '0-9')"; a3="\${a3:-0}"
  b1="\$(printf '%s' "\$v2" | cut -d. -f1 | tr -cd '0-9')"; b1="\${b1:-0}"
  b2="\$(printf '%s' "\$v2" | cut -d. -f2 | tr -cd '0-9')"; b2="\${b2:-0}"
  b3="\$(printf '%s' "\$v2" | cut -d. -f3 | tr -cd '0-9')"; b3="\${b3:-0}"
  [ "\$a1" -gt "\$b1" ] && return 0
  [ "\$a1" -lt "\$b1" ] && return 1
  [ "\$a2" -gt "\$b2" ] && return 0
  [ "\$a2" -lt "\$b2" ] && return 1
  [ "\$a3" -gt "\$b3" ] && return 0
  return 1
}

auto_update_on_launch() {
  LOCAL_VER="0.0.0"
  if [ -f "\$DEST_EXT/manifest.json" ]; then
    LOCAL_VER="\$(sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\\([^"]*\\)".*/\\1/p' "\$DEST_EXT/manifest.json" | head -n 1)"
    LOCAL_VER="\${LOCAL_VER:-0.0.0}"
  fi
  JSON=""
  if command -v curl >/dev/null 2>&1; then
    JSON="\$(curl -fsSL --max-time 3 -H "User-Agent: GooglePhotosPlus" -H "Accept: application/vnd.github+json" "\$LATEST_API" 2>/dev/null || true)"
  elif command -v wget >/dev/null 2>&1; then
    JSON="\$(wget -qO- --timeout=3 --header="User-Agent: GooglePhotosPlus" --header="Accept: application/vnd.github+json" "\$LATEST_API" 2>/dev/null || true)"
  fi
  [ -z "\$JSON" ] && return 0
  REMOTE_TAG="\$(printf '%s\\n' "\$JSON" | sed -n 's/.*"tag_name"[[:space:]]*:[[:space:]]*"\\([^"]*\\)".*/\\1/p' | head -n 1)"
  TARBALL_URL="\$(printf '%s\\n' "\$JSON" | sed -n 's/.*"tarball_url"[[:space:]]*:[[:space:]]*"\\([^"]*\\)".*/\\1/p' | head -n 1)"
  REMOTE_VER="\$(printf '%s' "\$REMOTE_TAG" | sed 's/^[vV]//')"
  [ -z "\$REMOTE_VER" ] || [ -z "\$TARBALL_URL" ] && return 0
  semver_gt "\$REMOTE_VER" "\$LOCAL_VER" || return 0

  TMP_DIR="\$(mktemp -d)"
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL --max-time 15 -H "User-Agent: GooglePhotosPlus" -o "\$TMP_DIR/release.tar.gz" "\$TARBALL_URL" 2>/dev/null || { rm -rf "\$TMP_DIR"; return 0; }
  else
    wget -qO "\$TMP_DIR/release.tar.gz" --timeout=15 --header="User-Agent: GooglePhotosPlus" "\$TARBALL_URL" 2>/dev/null || { rm -rf "\$TMP_DIR"; return 0; }
  fi
  tar -xzf "\$TMP_DIR/release.tar.gz" -C "\$TMP_DIR" 2>/dev/null || { rm -rf "\$TMP_DIR"; return 0; }
  NEW_MANIFEST="\$(find "\$TMP_DIR" -maxdepth 3 -path '*/extension/manifest.json' | head -n 1)"
  if [ -n "\$NEW_MANIFEST" ]; then
    NEW_EXT="\$(dirname "\$NEW_MANIFEST")"
    rm -rf "\$DEST_EXT"
    cp -R "\$NEW_EXT" "\$DEST_EXT"
    [ -f "\$NEW_EXT/icons/icon128.png" ] && cp "\$NEW_EXT/icons/icon128.png" "\$INSTALL_ROOT/icon128.png"
  fi
  rm -rf "\$TMP_DIR"
}

auto_update_on_launch || true
EOF

if [ "$BROWSER_MODE" = "flatpak" ]; then
  printf 'nohup flatpak run "%s" "--app=%s" >/dev/null 2>&1 &\n' "$BROWSER_BIN" "$APP_URL" >> "$LAUNCHER_SH"
else
  printf 'nohup "%s" "--app=%s" >/dev/null 2>&1 &\n' "$BROWSER_BIN" "$APP_URL" >> "$LAUNCHER_SH"
fi
chmod +x "$LAUNCHER_SH"

# 3. Create single .desktop entry (remove any legacy separate updater shortcut)
APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$APPS_DIR"
rm -f "$APPS_DIR/tri-google-photos.desktop" "$APPS_DIR/google-photos-plus-update.desktop"
DESKTOP_ENTRY="$APPS_DIR/google-photos-plus.desktop"

cat > "$DESKTOP_ENTRY" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=$APP_NAME
Comment=Fast, minimalist photo triage, Verified badge & auto-resume for Google Photos
Exec=/usr/bin/env sh "$LAUNCHER_SH"
Icon=$INSTALL_ROOT/icon128.png
Terminal=false
Categories=Graphics;Photography;Utility;
StartupNotify=true
EOF
chmod +x "$DESKTOP_ENTRY"

if [ "$LANG_CODE" = "fr" ]; then
  printf '[OK] Raccourci ajoute au menu Applications (mise a jour auto au lancement)\n'
else
  printf '[OK] Application menu entry created (auto-updates on launch)\n'
fi

DESK_DIR="$(get_desktop_dir || true)"
if [ -n "$DESK_DIR" ]; then
  rm -f "$DESK_DIR/tri-google-photos.desktop"
  cp "$DESKTOP_ENTRY" "$DESK_DIR/google-photos-plus.desktop"
  chmod +x "$DESK_DIR/google-photos-plus.desktop"
  if command -v gio >/dev/null 2>&1; then
    gio set "$DESK_DIR/google-photos-plus.desktop" metadata::trusted true 2>/dev/null || true
  fi
  if [ "$LANG_CODE" = "fr" ]; then
    printf '[OK] Raccourci cree sur le Bureau : %s/google-photos-plus.desktop\n' "$DESK_DIR"
  else
    printf '[OK] Desktop shortcut created: %s/google-photos-plus.desktop\n' "$DESK_DIR"
  fi
fi

# 4. Copy extension folder path to clipboard if tool available
COPIED=0
if [ -n "${WAYLAND_DISPLAY:-}" ] && command -v wl-copy >/dev/null 2>&1; then
  printf '%s' "$DEST_EXT_DIR" | wl-copy && COPIED=1
elif [ -n "${DISPLAY:-}" ] && command -v xclip >/dev/null 2>&1; then
  printf '%s' "$DEST_EXT_DIR" | xclip -selection clipboard && COPIED=1
elif [ -n "${DISPLAY:-}" ] && command -v xsel >/dev/null 2>&1; then
  printf '%s' "$DEST_EXT_DIR" | xsel --clipboard --input && COPIED=1
fi

if [ "$COPIED" -eq 1 ]; then
  if [ "$LANG_CODE" = "fr" ]; then
    printf '[OK] Chemin du dossier d extension copie dans le presse-papiers !\n'
  else
    printf '[OK] Extension folder path copied to clipboard!\n'
  fi
else
  if [ "$LANG_CODE" = "fr" ]; then
    printf '[INFO] Chemin a selectionner dans Chrome :\n       %s\n' "$DEST_EXT_DIR"
  else
    printf '[INFO] Folder path to select in Chrome:\n       %s\n' "$DEST_EXT_DIR"
  fi
fi

if [ "$LANG_CODE" = "fr" ]; then
  printf '\nDerniere etape dans Chrome (10 secondes, une seule fois) :\n'
  printf '  1. Dans chrome://extensions/, activez "Mode developpeur" (en haut a droite).\n'
  printf '  2. Cliquez sur "Charger l extension non empaquetee" (en haut a gauche).\n'
  printf '  3. Selectionnez (ou faites Ctrl+V) : %s\n\n' "$DEST_EXT_DIR"
  printf 'Lancez ensuite "Google Photos Plus" : les mises a jour se feront automatiquement au lancement !\n\n'
else
  printf '\nFinal step in Chrome (10 seconds, one time only):\n'
  printf '  1. In chrome://extensions/, enable "Developer mode" (top-right).\n'
  printf '  2. Click "Load unpacked" (top-left).\n'
  printf '  3. Select (or press Ctrl+V): %s\n\n' "$DEST_EXT_DIR"
  printf 'Then launch "Google Photos Plus" — updates will install automatically on launch!\n\n'
fi

if [ "$NO_OPEN" -eq 0 ]; then
  if [ "$BROWSER_MODE" = "flatpak" ]; then
    nohup flatpak run "$BROWSER_BIN" "chrome://extensions/" >/dev/null 2>&1 &
  else
    nohup "$BROWSER_BIN" "chrome://extensions/" >/dev/null 2>&1 &
  fi
fi

exit 0

#WIN_PS_BEGIN
param(
    [string]$ScriptPath,
    [string[]]$CliArgs
)
$ErrorActionPreference = 'Stop'

$ScriptDir = Split-Path -Parent $ScriptPath
$AppName = 'Google Photos Plus'
$AppUrl = 'https://photos.google.com/'
$GithubRepo = 'furcy75/Google_Photos_Plus'
$SourceExt = Join-Path $ScriptDir 'extension'
$SourceIco = Join-Path $ScriptDir 'app.ico'
$SourcePng = Join-Path $SourceExt 'icons\icon128.png'
$InstallRoot = Join-Path $env:LOCALAPPDATA 'GooglePhotosPlus'
$DestExt = Join-Path $InstallRoot 'extension'

$Uninstall = $false
$NoOpen = $false
$NoPause = $false
$Lang = if ((Get-Culture).TwoLetterISOLanguageName -eq 'fr') { 'fr' } else { 'en' }

foreach ($a in $CliArgs) {
    if ($a -eq '--uninstall') { $Uninstall = $true }
    elseif ($a -eq '--no-open') { $NoOpen = $true }
    elseif ($a -eq '--no-pause') { $NoPause = $true }
    elseif ($a -eq '--lang=fr') { $Lang = 'fr' }
    elseif ($a -eq '--lang=en') { $Lang = 'en' }
    elseif ($a -eq '-h' -or $a -eq '--help') {
        Write-Host "$AppName - Zero-Dependency Installer (Windows & Linux)"
        Write-Host "Usage:"
        Write-Host "  install.cmd              Install $AppName (with auto-update on launch)"
        Write-Host "  install.cmd --uninstall  Remove installed files and shortcuts"
        Write-Host "  install.cmd --no-open    Do not open chrome://extensions/"
        exit 0
    }
}

function Pause-IfNeeded {
    if (-not $NoPause) {
        Write-Host ""
        if ($Lang -eq 'fr') {
            Read-Host "Appuyez sur Entree pour fermer"
        } else {
            Read-Host "Press Enter to close"
        }
    }
}

# --- WINDOWS UNINSTALL MODE ---
if ($Uninstall) {
    Write-Host ""
    Write-Host "==========================================================" -ForegroundColor Cyan
    if ($Lang -eq 'fr') {
        Write-Host "  Google Photos Plus - Desinstallation (Windows)" -ForegroundColor Cyan
    } else {
        Write-Host "  Google Photos Plus - Uninstaller (Windows)" -ForegroundColor Cyan
    }
    Write-Host "==========================================================" -ForegroundColor Cyan
    Write-Host ""

    if (Test-Path $InstallRoot) {
        Remove-Item -Recurse -Force $InstallRoot
    }
    $Desktop = [Environment]::GetFolderPath('Desktop')
    $Programs = [Environment]::GetFolderPath('Programs')
    @(
        (Join-Path $Desktop "$AppName.lnk"),
        (Join-Path $Desktop 'Tri Google Photos.lnk'),
        (Join-Path $Programs "$AppName.lnk"),
        (Join-Path $Programs "$AppName - Mettre a jour.lnk"),
        (Join-Path $Programs "$AppName - Update.lnk")
    ) | ForEach-Object {
        if (Test-Path $_) { Remove-Item -Force $_ }
    }

    if ($Lang -eq 'fr') {
        Write-Host "[OK] Les fichiers et raccourcis Google Photos Plus ont ete supprimes." -ForegroundColor Green
        Write-Host "[INFO] Pensez aussi a retirer 'Google Photos Plus' dans chrome://extensions/." -ForegroundColor Yellow
    } else {
        Write-Host "[OK] Google Photos Plus files and shortcuts have been removed." -ForegroundColor Green
        Write-Host "[INFO] Remember to also remove 'Google Photos Plus' from chrome://extensions/." -ForegroundColor Yellow
    }
    Pause-IfNeeded
    exit 0
}

# --- WINDOWS INSTALL MODE ---
Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
if ($Lang -eq 'fr') {
    Write-Host "  Google Photos Plus - Installateur Windows (0 dependance)" -ForegroundColor Cyan
} else {
    Write-Host "  Google Photos Plus - Windows Installer (Zero Dependencies)" -ForegroundColor Cyan
}
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path (Join-Path $SourceExt 'manifest.json'))) {
    if ($Lang -eq 'fr') {
        Write-Host "[ERREUR] Fichier extension\manifest.json introuvable a cote de install.cmd." -ForegroundColor Red
    } else {
        Write-Host "[ERROR] extension\manifest.json not found next to install.cmd." -ForegroundColor Red
    }
    Pause-IfNeeded
    exit 1
}

$BrowserCandidates = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LocalAppData\Google\Chrome\Application\chrome.exe",
    "$env:ProgramFiles\BraveSoftware\Brave-Browser\Application\brave.exe",
    "$env:LocalAppData\BraveSoftware\Brave-Browser\Application\brave.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:LocalAppData\Chromium\Application\chrome.exe"
)
$BrowserExe = $BrowserCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $BrowserExe) {
    if ($Lang -eq 'fr') {
        Write-Host "[ERREUR] Aucun navigateur compatible trouve (Google Chrome, Chromium, Brave ou Edge)." -ForegroundColor Red
    } else {
        Write-Host "[ERROR] No supported browser found (Google Chrome, Chromium, Brave, or Edge)." -ForegroundColor Red
    }
    Pause-IfNeeded
    exit 1
}

if ($Lang -eq 'fr') {
    Write-Host "[OK] Navigateur detecte : $BrowserExe" -ForegroundColor Green
} else {
    Write-Host "[OK] Browser detected: $BrowserExe" -ForegroundColor Green
}

# 1. Copy extension files permanently
New-Item -ItemType Directory -Force -Path $InstallRoot | Out-Null
if (Test-Path $DestExt) {
    Remove-Item -Recurse -Force $DestExt
}
Copy-Item -Recurse -Force $SourceExt $DestExt
if (Test-Path $SourceIco) {
    Copy-Item -Force $SourceIco (Join-Path $InstallRoot 'app.ico')
}
if (Test-Path $SourcePng) {
    Copy-Item -Force $SourcePng (Join-Path $InstallRoot 'icon128.png')
}
$OldUpdateCmd = Join-Path $InstallRoot 'update.cmd'
if (Test-Path $OldUpdateCmd) { Remove-Item -Force $OldUpdateCmd }

if ($Lang -eq 'fr') {
    Write-Host "[OK] Fichiers de l'extension copies durablement dans :" -ForegroundColor Green
    Write-Host "     $DestExt" -ForegroundColor Yellow
} else {
    Write-Host "[OK] Extension files copied permanently to:" -ForegroundColor Green
    Write-Host "     $DestExt" -ForegroundColor Yellow
}

# 2. Generate silent auto-updating launcher (launch.ps1 + pure ASCII no-BOM launch.vbs)
$EscapedBrowser = $BrowserExe.Replace("'", "''")
$LaunchPs1Path = Join-Path $InstallRoot 'launch.ps1'
$LaunchPs1Content = @"
`$ErrorActionPreference = 'SilentlyContinue'
`$BrowserExe = '$EscapedBrowser'
`$AppUrl = '$AppUrl'
`$InstallRoot = Join-Path `$env:LOCALAPPDATA 'GooglePhotosPlus'
`$DestExt = Join-Path `$InstallRoot 'extension'
`$LatestApi = 'https://api.github.com/repos/$GithubRepo/releases/latest'

function Parse-Ver([string]`$v) {
    `$c = (`$v -replace '^[vV]', '').Trim()
    `$p = `$c.Split('.')
    `$a = if (`$p.Length -gt 0 -and `$p[0] -match '^\d+') { [int]`$matches[0] } else { 0 }
    `$b = if (`$p.Length -gt 1 -and `$p[1] -match '^\d+') { [int]`$matches[0] } else { 0 }
    `$d = if (`$p.Length -gt 2 -and `$p[2] -match '^\d+') { [int]`$matches[0] } else { 0 }
    return New-Object System.Version(`$a, `$b, `$d)
}

try {
    `$LocalVerStr = '0.0.0'
    `$LocalManifest = Join-Path `$DestExt 'manifest.json'
    if (Test-Path `$LocalManifest) {
        `$m = Get-Content -Raw -Encoding UTF8 `$LocalManifest | ConvertFrom-Json
        if (`$m.version) { `$LocalVerStr = [string]`$m.version }
    }

    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    `$Headers = @{ 'User-Agent' = 'GooglePhotosPlus'; 'Accept' = 'application/vnd.github+json' }
    `$Release = Invoke-RestMethod -Uri `$LatestApi -Headers `$Headers -TimeoutSec 3
    `$RemoteVerStr = ([string]`$Release.tag_name) -replace '^[vV]', ''
    `$ZipUrl = [string]`$Release.zipball_url

    if (`$RemoteVerStr -and `$ZipUrl -and (Parse-Ver `$RemoteVerStr) -gt (Parse-Ver `$LocalVerStr)) {
        `$TmpDir = Join-Path `$env:TEMP ('gpp-upd-' + [Guid]::NewGuid().ToString('N'))
        `$ZipFile = Join-Path `$TmpDir 'release.zip'
        `$ExtractDir = Join-Path `$TmpDir 'ext'
        New-Item -ItemType Directory -Force -Path `$ExtractDir | Out-Null
        try {
            Invoke-WebRequest -Uri `$ZipUrl -OutFile `$ZipFile -Headers `$Headers -UseBasicParsing -TimeoutSec 15
            Expand-Archive -Path `$ZipFile -DestinationPath `$ExtractDir -Force
            `$Found = Get-ChildItem -Path `$ExtractDir -Recurse -Filter 'manifest.json' |
                Where-Object { `$_.Directory.Name -eq 'extension' } | Select-Object -First 1
            if (`$Found) {
                if (Test-Path `$DestExt) { Remove-Item -Recurse -Force `$DestExt }
                Copy-Item -Recurse -Force `$Found.Directory.FullName `$DestExt
                `$NewIco = Join-Path `$Found.Directory.Parent.FullName 'app.ico'
                if (Test-Path `$NewIco) { Copy-Item -Force `$NewIco (Join-Path `$InstallRoot 'app.ico') }
            }
        } finally {
            if (Test-Path `$TmpDir) { Remove-Item -Recurse -Force `$TmpDir }
        }
    }
} catch {}

if (Test-Path `$BrowserExe) {
    Start-Process -FilePath `$BrowserExe -ArgumentList "--app=`$AppUrl"
}
"@
[System.IO.File]::WriteAllText($LaunchPs1Path, $LaunchPs1Content, (New-Object System.Text.UTF8Encoding($false)))

# Pure 7-bit ASCII VBScript (NO BOM!) so wscript.exe runs launch.ps1 with zero console flash
$VbsPath = Join-Path $InstallRoot 'launch.vbs'
$VbsContent = "Option Explicit`r`nDim sh, ps1`r`nSet sh = CreateObject(`"WScript.Shell`")`r`nps1 = sh.ExpandEnvironmentStrings(`"%LOCALAPPDATA%\GooglePhotosPlus\launch.ps1`")`r`nsh.Run `"powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"`"`" & ps1 & `"`"`"`", 0, False`r`n"
[System.IO.File]::WriteAllText($VbsPath, $VbsContent, [System.Text.Encoding]::ASCII)

# 3. Create Desktop & Start Menu shortcuts (ONLY the main app shortcut; remove any separate updater shortcut)
$Desktop = [Environment]::GetFolderPath('Desktop')
$Programs = [Environment]::GetFolderPath('Programs')
$IconPath = Join-Path $InstallRoot 'app.ico'
$WshShell = New-Object -ComObject WScript.Shell

foreach ($LnkPath in @((Join-Path $Desktop "$AppName.lnk"), (Join-Path $Programs "$AppName.lnk"))) {
    $Shortcut = $WshShell.CreateShortcut($LnkPath)
    $Shortcut.TargetPath = "$env:SystemRoot\System32\wscript.exe"
    $Shortcut.Arguments = "`"$VbsPath`""
    $Shortcut.WorkingDirectory = $InstallRoot
    $Shortcut.Description = $AppName
    if (Test-Path $IconPath) {
        $Shortcut.IconLocation = "$IconPath,0"
    }
    $Shortcut.Save()
}

@(
    (Join-Path $Desktop 'Tri Google Photos.lnk'),
    (Join-Path $Programs "$AppName - Mettre a jour.lnk"),
    (Join-Path $Programs "$AppName - Update.lnk")
) | ForEach-Object {
    if (Test-Path $_) { Remove-Item -Force $_ }
}

if ($Lang -eq 'fr') {
    Write-Host "[OK] Raccourcis crees (Bureau & Menu Demarrer, mise a jour auto au lancement)" -ForegroundColor Green
} else {
    Write-Host "[OK] Shortcuts created (Desktop & Start Menu, auto-updates on launch)" -ForegroundColor Green
}

# 4. Copy installed extension folder path to clipboard
try {
    Set-Clipboard -Value $DestExt
    if ($Lang -eq 'fr') {
        Write-Host "[OK] Chemin du dossier d'extension copie dans le presse-papiers !" -ForegroundColor Green
    } else {
        Write-Host "[OK] Extension folder path copied to clipboard!" -ForegroundColor Green
    }
} catch {
    Write-Host "[INFO] $DestExt" -ForegroundColor Yellow
}

Write-Host ""
if ($Lang -eq 'fr') {
    Write-Host "Derniere etape dans Chrome (10 secondes, une seule fois) :" -ForegroundColor White
    Write-Host "  1. Dans la fenetre chrome://extensions/ qui s'ouvre, activez 'Mode developpeur' (haut droite)." -ForegroundColor White
    Write-Host "  2. Cliquez sur 'Charger l'extension non empaquetee' (haut gauche)." -ForegroundColor White
    Write-Host "  3. Faites Ctrl+V dans la fenetre de selection (le chemin est deja copie !) puis validez." -ForegroundColor White
    Write-Host "     Dossier : $DestExt" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Lancez ensuite '$AppName' : les mises a jour se feront automatiquement au lancement !" -ForegroundColor Green
} else {
    Write-Host "Final step in Chrome (10 seconds, one time only):" -ForegroundColor White
    Write-Host "  1. In chrome://extensions/, enable 'Developer mode' (top-right)." -ForegroundColor White
    Write-Host "  2. Click 'Load unpacked' (top-left)." -ForegroundColor White
    Write-Host "  3. Press Ctrl+V in the folder picker (the path is already copied!) and confirm." -ForegroundColor White
    Write-Host "     Folder: $DestExt" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Then launch '$AppName' — updates will install automatically on launch!" -ForegroundColor Green
}

if (-not $NoOpen) {
    Start-Process $BrowserExe "chrome://extensions/"
}

Pause-IfNeeded
exit 0
#WIN_PS_END
