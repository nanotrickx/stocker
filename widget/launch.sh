#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
#  Stocker Widget — Launcher
#  Installs dependencies (once) and launches the macOS menu bar widget.
# ─────────────────────────────────────────────────────────────────────────────

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WIDGET="$SCRIPT_DIR/stocker_widget.py"
VENV="$SCRIPT_DIR/.venv"

echo "╔══════════════════════════════════════════╗"
echo "║   STOCKER macOS Menu Bar Widget          ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# ── Create or reuse a dedicated venv ─────────────────────────────────────────
if [ ! -d "$VENV" ]; then
  echo "→ Creating Python virtual environment..."
  python3 -m venv "$VENV"
fi

source "$VENV/bin/activate"

# ── Install / upgrade dependencies ───────────────────────────────────────────
echo "→ Installing dependencies..."
pip install --quiet --upgrade pip
pip install --quiet rumps requests

echo ""
echo "→ Launching Stocker Widget in the menu bar..."
echo "  (The ▶ STK icon will appear in your macOS menu bar at the top-right)"
echo "  Press Ctrl+C here or click 'Quit Widget' in the menu bar to exit."
echo ""

# Launch the widget (blocks until quit)
python3 "$WIDGET"
