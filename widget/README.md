# Stocker macOS Menu Bar Widget

A lightweight native macOS menu bar app that shows your Stocker trading engine status at a glance — no browser tab needed.

## What it shows

| Icon in menu bar | Meaning |
|---|---|
| `▶ STK` | Engine **RUNNING** |
| `⏸ STK` | Engine **PAUSED** |
| `⏹ STK` | Engine **STOPPED** |
| `⏹ STK ⚡` | Running with **live routing** active |
| `▶ STK 🧪` | Running with **paper sandbox** active |
| `▶ STK 📊3` | 3 open positions |
| `🔴 STK` | Backend **offline** |

## Dropdown menu items

- 💚 **Health** — backend online/offline
- ⚙️ **Engine** — RUNNING / PAUSED / STOPPED
- 🧪 **Paper** — sandbox active or idle
- ⚡ **Live** — live routing active or idle
- 📊 **Positions** — open trades count
- 🔄 **Refreshed** — last poll timestamp
- **⏸ Pause / ▶ Resume / ⏹ Stop Engine** — direct controls with confirmation
- 🌐 **Open Stocker UI** — opens `http://localhost:3000` in browser
- **Quit Widget**

## Quick start

```bash
cd widget/
./launch.sh
```

The script:
1. Creates a Python venv in `widget/.venv/`
2. Installs `rumps` and `requests`
3. Launches the widget (menu bar icon appears top-right)

## Run at Login (optional)

Copy the included LaunchAgent plist to register it as a macOS login item:

```bash
cp com.nanotrickx.stocker.widget.plist ~/Library/LaunchAgents/
launchctl load ~/Library/LaunchAgents/com.nanotrickx.stocker.widget.plist
```

To remove:
```bash
launchctl unload ~/Library/LaunchAgents/com.nanotrickx.stocker.widget.plist
rm ~/Library/LaunchAgents/com.nanotrickx.stocker.widget.plist
```

## Configuration

Edit the top of `stocker_widget.py` to change:
```python
API_BASE      = "http://localhost:8000"   # Stocker backend URL
FRONTEND_URL  = "http://localhost:3000"   # Web UI URL (for "Open" button)
POLL_INTERVAL = 5                          # Seconds between status polls
```

## Requirements

- macOS 11+ (Big Sur or newer recommended)
- Python 3.9+
- `rumps` — macOS menu bar library
- `requests` — HTTP client
