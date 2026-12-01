#!/usr/bin/env bash
set -euo pipefail

# Install the built CompanyOS fork of T3 Code directly into Martin's existing
# T3 Code installation (/home/martin/Applications/T3-Code/squashfs-root),
# preserving ~/.t3/userdata (all chats, projects, logins, MCPs, skills) and
# keeping an intact rollback backup of the original T3 Code build.
#
# Usage:
#   ./scripts/install-local.sh            # install (fails safely if T3 is open)
#   ./scripts/install-local.sh --wait     # wait until you close T3 Code, then install & reopen
#   ./scripts/install-local.sh --no-launch # install without reopening T3 Code

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET_BASE="${T3_INSTALL_DIR:-$HOME/Applications/T3-Code}"
TARGET_DIR="$TARGET_BASE/squashfs-root"
ORIGINAL_BACKUP="$TARGET_BASE/squashfs-root.bak-original"
PREV_BACKUP="$TARGET_BASE/squashfs-root.bak-prev"
STAGE_DIR="$TARGET_BASE/squashfs-root.new"
DESKTOP_FILE="$HOME/.local/share/applications/t3code.desktop"

WAIT_FOR_CLOSE=false
AUTO_LAUNCH=true

for arg in "$@"; do
  case "$arg" in
    --wait) WAIT_FOR_CLOSE=true ;;
    --no-launch) AUTO_LAUNCH=false ;;
    -h|--help)
      sed -n '3,14p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

is_t3_running() {
  pgrep -f "$TARGET_DIR/t3code" >/dev/null 2>&1
}

if is_t3_running; then
  if [[ "$WAIT_FOR_CLOSE" == "true" ]]; then
    echo "Esperando a que cierres T3 Code..."
    while is_t3_running; do
      sleep 1
    done
    sleep 1
  else
    echo "T3 Code todavía está abierto." >&2
    echo "Ciérralo primero y vuelve a correr este comando (o pásale --wait)." >&2
    exit 1
  fi
fi

# Find latest built AppImage or pre-extracted staging folder
PREEXTRACTED="$ROOT_DIR/release/squashfs-root"
APPIMAGE="$(ls -t "$ROOT_DIR"/release/*.AppImage 2>/dev/null | head -n 1 || true)"

if [[ -z "$APPIMAGE" && ! -x "$PREEXTRACTED/AppRun" ]]; then
  echo "No se encontró ningún .AppImage en $ROOT_DIR/release/." >&2
  echo "Compila primero con: source \"\$HOME/.config/vite-plus/env\" && vp run dist:desktop:linux" >&2
  exit 1
fi

mkdir -p "$TARGET_BASE"
rm -rf "$STAGE_DIR"

if [[ -x "$PREEXTRACTED/AppRun" && ( -z "$APPIMAGE" || "$PREEXTRACTED/AppRun" -nt "$APPIMAGE" ) ]]; then
  echo "==> Copiando build pre-extraído desde $PREEXTRACTED..."
  cp -a "$PREEXTRACTED" "$STAGE_DIR"
else
  echo "==> Extrayendo $(basename "$APPIMAGE")..."
  TMP_EXTRACT="$(mktemp -d "$TARGET_BASE/.extract-XXXXXX")"
  trap 'rm -rf "$TMP_EXTRACT" "$STAGE_DIR"' EXIT
  chmod +x "$APPIMAGE"
  (cd "$TMP_EXTRACT" && "$APPIMAGE" --appimage-extract >/dev/null)
  mv "$TMP_EXTRACT/squashfs-root" "$STAGE_DIR"
  rm -rf "$TMP_EXTRACT"
  trap - EXIT
fi

if [[ ! -x "$STAGE_DIR/t3code" || ! -x "$STAGE_DIR/AppRun" ]]; then
  echo "Error: el paquete extraído no contiene t3code/AppRun válidos." >&2
  rm -rf "$STAGE_DIR"
  exit 1
fi

echo "==> Guardando backup y aplicando la nueva versión..."
if [[ -d "$TARGET_DIR" ]]; then
  if [[ ! -d "$ORIGINAL_BACKUP" ]]; then
    mv "$TARGET_DIR" "$ORIGINAL_BACKUP"
    echo "    Backup original guardado en: $ORIGINAL_BACKUP"
  else
    rm -rf "$PREV_BACKUP"
    mv "$TARGET_DIR" "$PREV_BACKUP"
    echo "    Backup de versión anterior guardado en: $PREV_BACKUP"
  fi
fi

mv "$STAGE_DIR" "$TARGET_DIR"

# Keep existing telemetry flags and disable official auto-update so upstream
# cannot accidentally overwrite the CompanyOS fork.
if [[ -f "$DESKTOP_FILE" ]]; then
  if ! grep -q "T3CODE_DISABLE_AUTO_UPDATE=true" "$DESKTOP_FILE"; then
    if grep -q '^Exec=env ' "$DESKTOP_FILE"; then
      sed -i 's|^Exec=env |Exec=env T3CODE_DISABLE_AUTO_UPDATE=true |' "$DESKTOP_FILE"
    else
      sed -i 's|^Exec=|Exec=env T3CODE_DISABLE_AUTO_UPDATE=true |' "$DESKTOP_FILE"
    fi
  fi
  FORK_VERSION="$(grep -m1 '"version"' "$ROOT_DIR/apps/desktop/package.json" | sed -E 's/.*"version"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/' || echo '0.1.13')"
  if grep -q '^X-AppImage-Version=' "$DESKTOP_FILE"; then
    sed -i "s|^X-AppImage-Version=.*|X-AppImage-Version=${FORK_VERSION}-companyos|" "$DESKTOP_FILE"
  fi
fi

echo ""
echo "Listo: T3 Code (CompanyOS Studio) instalado en $TARGET_DIR"
echo "Tus datos en ~/.t3/userdata y ~/.companyos siguen 100% intactos."
echo "Rollback inmediato si algún día lo necesitas: $ROOT_DIR/scripts/rollback-local.sh"

if [[ "$AUTO_LAUNCH" == "true" ]]; then
  echo "==> Abriendo T3 Code..."
  setsid env T3CODE_DISABLE_AUTO_UPDATE=true T3CODE_TELEMETRY_ENABLED=false T3CODE_OTEL_SDK_DISABLED=true \
    "$TARGET_DIR/AppRun" >/dev/null 2>&1 < /dev/null &
fi
