#!/usr/bin/env python3
"""
Stocker macOS Menu Bar Widget
------------------------------------------------------------------------
Displays real-time Stocker engine status in the macOS menu bar.

Rules:
  - UI reads/writes only happen on the AppKit main thread (via rumps.Timer).
  - Blocking I/O (kill, spawn, health-wait) runs in a daemon thread.
  - A fast-polling watcher timer bridges the two safely.

Install:  pip install rumps requests
Run:      python stocker_widget.py
"""

import os
import signal
import socket
import subprocess
import threading
import time
import warnings
import webbrowser
from datetime import datetime
from pathlib import Path

import requests
import rumps

warnings.filterwarnings("ignore", message=".*NotOpenSSLWarning.*")

# ── Configuration ─────────────────────────────────────────────────────────────
API_BASE      = "http://localhost:8000"
FRONTEND_URL  = "http://localhost:5173"
POLL_INTERVAL = 5

STOCKER_ROOT    = Path(__file__).resolve().parent.parent
BACKEND_DIR     = STOCKER_ROOT / "backend"
FRONTEND_DIR    = STOCKER_ROOT / "frontend"
SERVER_PID_FILE = BACKEND_DIR / "server.pid"
SERVER_LOG      = BACKEND_DIR / "server.log"
FRONTEND_PORT   = 5173
FRONTEND_LOG    = Path(__file__).resolve().parent / "frontend.log"


# ── Safe HTTP helpers ─────────────────────────────────────────────────────────
def _get(url: str, timeout: float = 3):
    try:
        return requests.get(url, timeout=timeout)
    except Exception:
        return None


def _post(url: str, timeout: float = 5):
    try:
        return requests.post(url, timeout=timeout)
    except Exception:
        return None


class StockerWidget(rumps.App):

    def __init__(self):
        super().__init__(name="Stocker", title="🔴 STK", quit_button=None)

        # Restart state — written by bg thread, read by watcher timer on main thread
        self._restarting     = False
        self._restart_result = None   # None | "ok" | "ok_full" | "ok_backend_only" | "timeout" | "error:..."
        self._restart_mode   = None   # "backend" | "full"
        self._watcher_timer  = None

        # Menu items
        self._item_status    = rumps.MenuItem("Connecting to backend...")
        self._item_health    = rumps.MenuItem("   Health:    --")
        self._item_engine    = rumps.MenuItem("   Engine:    --")
        self._item_paper     = rumps.MenuItem("   Paper:     --")
        self._item_live      = rumps.MenuItem("   Live:      --")
        self._item_positions = rumps.MenuItem("   Positions: --")
        self._item_refresh   = rumps.MenuItem("Last poll: --")
        self._item_pause     = rumps.MenuItem("Pause Engine",      callback=None)
        self._item_resume    = rumps.MenuItem("Resume Engine",     callback=None)
        self._item_stop      = rumps.MenuItem("Stop Engine",       callback=None)
        self._item_restart   = rumps.MenuItem("Restart Backend",   callback=self._restart_server)
        self._item_restart_full = rumps.MenuItem("Restart Full App",  callback=self._restart_full_app)
        self._item_open_ui   = rumps.MenuItem("Open Stocker UI",   callback=self._open_ui)
        self._item_quit      = rumps.MenuItem("Quit Widget",        callback=self._quit)

        self.menu = [
            self._item_status,
            rumps.separator,
            self._item_health,
            self._item_engine,
            self._item_paper,
            self._item_live,
            self._item_positions,
            self._item_refresh,
            rumps.separator,
            self._item_pause,
            self._item_resume,
            self._item_stop,
            rumps.separator,
            self._item_restart,
            self._item_restart_full,
            rumps.separator,
            self._item_open_ui,
            rumps.separator,
            self._item_quit,
        ]

        # Normal poll timer — runs on AppKit main thread
        self._poll_timer = rumps.Timer(self._poll, POLL_INTERVAL)
        self._poll_timer.start()
        self._poll(None)

    # ── Normal status poll ────────────────────────────────────────────────────

    def _poll(self, sender):
        if self._restarting:
            return

        resp = _get(f"{API_BASE}/api/health")
        if not resp or resp.status_code != 200:
            self._show_offline()
            return

        eng = {}
        r = _get(f"{API_BASE}/api/engine/status")
        if r:
            try:
                eng = r.json()
            except Exception:
                pass

        open_count = 0
        r2 = _get(f"{API_BASE}/api/trades")
        if r2:
            try:
                open_count = sum(1 for t in r2.json() if t.get("status") == "OPEN")
            except Exception:
                pass

        self._show_online(
            engine_status  = eng.get("status", "UNKNOWN"),
            paper_running  = eng.get("is_paper_running", False),
            live_running   = eng.get("is_live_running",  False),
            open_positions = open_count,
        )

    # ── UI state ──────────────────────────────────────────────────────────────

    def _show_offline(self):
        self.title                 = "🔴 STK"
        self._item_status.title    = "Backend Offline"
        self._item_health.title    = "   Health:    OFFLINE"
        self._item_engine.title    = "   Engine:    --"
        self._item_paper.title     = "   Paper:     --"
        self._item_live.title      = "   Live:      --"
        self._item_positions.title = "   Positions: --"
        self._item_refresh.title   = f"Last poll: {datetime.now().strftime('%H:%M:%S')}"
        self._item_pause.set_callback(None)
        self._item_resume.set_callback(None)
        self._item_stop.set_callback(None)

    def _show_online(self, engine_status, paper_running, live_running, open_positions):
        eng_icon = {"RUNNING": "▶", "PAUSED": "⏸", "STOPPED": "⏹"}.get(engine_status, "?")
        badges = ""
        if live_running:   badges += " ⚡"
        if paper_running:  badges += " 🧪"
        if open_positions: badges += f" 📊{open_positions}"
        self.title = f"{eng_icon} STK{badges}"

        self._item_status.title = f"Stocker Engine — {engine_status}"
        self._item_health.title = "   Health:    ONLINE"
        eng_label = {"RUNNING": "▶ RUNNING", "PAUSED": "⏸ PAUSED", "STOPPED": "⏹ STOPPED"}.get(engine_status, engine_status)
        self._item_engine.title    = f"   Engine:    {eng_label}"
        self._item_paper.title     = f"   Paper:     {'ACTIVE' if paper_running else 'IDLE'}"
        self._item_live.title      = f"   Live:      {'ROUTING' if live_running else 'IDLE'}"
        self._item_positions.title = f"   Positions: {str(open_positions) + ' Open' if open_positions else 'None'}"
        self._item_refresh.title   = f"Last poll: {datetime.now().strftime('%H:%M:%S')}"

        if engine_status == "RUNNING":
            self._item_pause.set_callback(self._pause_engine)
            self._item_resume.set_callback(None)
            self._item_stop.set_callback(self._stop_engine)
        elif engine_status == "PAUSED":
            self._item_pause.set_callback(None)
            self._item_resume.set_callback(self._resume_engine)
            self._item_stop.set_callback(self._stop_engine)
        else:
            self._item_pause.set_callback(None)
            self._item_resume.set_callback(self._resume_engine)
            self._item_stop.set_callback(None)

    # ── Engine controls ───────────────────────────────────────────────────────

    def _post_engine(self, endpoint):
        r = _post(f"{API_BASE}/api/engine/{endpoint}")
        if not r:
            rumps.alert(title="Stocker Widget", message=f"Could not reach backend.")
        self._poll(None)

    def _pause_engine(self, sender=None):  self._post_engine("pause")
    def _resume_engine(self, sender=None): self._post_engine("resume")

    def _stop_engine(self, sender=None):
        if rumps.alert(title="Stop Engine?",
                       message="Stop the Stocker execution engine? All active strategies will halt.",
                       ok="Stop Engine", cancel="Cancel"):
            self._post_engine("stop")

    # ── Restart entry points ──────────────────────────────────────────────────

    def _restart_server(self, sender=None):
        self._begin_restart(
            title="Restart Backend Server?",
            ok_btn="Restart Server",
            confirm_msg=(
                "This will stop and immediately restart the Stocker FastAPI backend.\n\n"
                "Active trades will NOT be force-exited — the engine resumes from its "
                "persisted state on next startup."
            ),
            mode="backend",
        )

    def _restart_full_app(self, sender=None):
        self._begin_restart(
            title="Restart Full App?",
            ok_btn="Restart Full App",
            confirm_msg=(
                "This will restart both the FastAPI backend AND the Next.js frontend.\n\n"
                "The Stocker UI will be temporarily unavailable (~15-20 seconds)."
            ),
            mode="full",
        )

    def _begin_restart(self, title, ok_btn, confirm_msg, mode):
        """Always runs on main thread. Confirms, then hands off to bg thread."""
        if self._restarting:
            return

        if not rumps.alert(title=title, message=confirm_msg, ok=ok_btn, cancel="Cancel"):
            return

        self._restarting     = True
        self._restart_result = None
        self._restart_mode   = mode

        # Disable both buttons while in-flight
        self._item_restart.set_callback(None)
        self._item_restart_full.set_callback(None)
        self._item_restart.title      = "Restarting..."
        self._item_restart_full.title = "Restarting..."

        label = "Full App" if mode == "full" else "Backend"
        self.title = "🔄 STK"
        self._item_status.title = f"Restarting {label}..."

        threading.Thread(target=self._do_restart_bg, daemon=True).start()

        self._watcher_timer = rumps.Timer(self._check_restart_done, 1)
        self._watcher_timer.start()

    # ── Background restart work ───────────────────────────────────────────────

    def _do_restart_bg(self):
        """Runs in daemon thread — all blocking I/O here, NO UI calls."""
        mode = self._restart_mode
        try:
            if mode == "full":
                self._kill_port(FRONTEND_PORT)
                self._kill_port(8000)
                self._spawn_backend()
                backend_ok = self._wait_for_health(timeout=20)
                if backend_ok:
                    self._spawn_frontend()
                    frontend_ok = self._wait_for_port(FRONTEND_PORT, timeout=35)
                    self._restart_result = "ok_full" if frontend_ok else "ok_backend_only"
                else:
                    self._restart_result = "timeout"
            else:
                self._kill_port(8000)
                self._spawn_backend()
                ok = self._wait_for_health(timeout=20)
                self._restart_result = "ok" if ok else "timeout"
        except Exception as e:
            self._restart_result = f"error:{e}"

    # ── Watcher (main thread) ─────────────────────────────────────────────────

    def _check_restart_done(self, sender):
        """Called every 1s on AppKit main thread. Safe to update UI here."""
        n = int(time.time()) % 3
        self._item_status.title = "Waiting for server(s)" + "." * (n + 1)

        result = self._restart_result
        if result is None:
            return  # Still working

        # Teardown
        self._watcher_timer.stop()
        self._watcher_timer           = None
        self._restarting              = False
        self._restart_result          = None
        self._item_restart.title      = "Restart Backend"
        self._item_restart_full.title = "Restart Full App"
        self._item_restart.set_callback(self._restart_server)
        self._item_restart_full.set_callback(self._restart_full_app)

        if result == "ok":
            rumps.notification(title="Stocker", subtitle="Backend restarted",
                               message="FastAPI is back online.")
        elif result == "ok_full":
            rumps.notification(title="Stocker", subtitle="Full app restarted",
                               message="Backend + Frontend are both back online.")
        elif result == "ok_backend_only":
            rumps.notification(title="Stocker", subtitle="Backend online — Frontend warming up",
                               message=f"Frontend may need a few more seconds on port {FRONTEND_PORT}.")
        elif result == "timeout":
            rumps.alert(title="Restart Timeout",
                        message=f"Server(s) did not respond in time.\n\nBackend log: {SERVER_LOG}\nFrontend log: {FRONTEND_LOG}")
        else:
            rumps.alert(title="Restart Failed",
                        message=f"Could not restart:\n\n{result.replace('error:','',1)}")

        self._poll(None)

    # ── Process management (bg thread only) ───────────────────────────────────

    def _kill_port(self, port: int):
        """Kill every process bound to port and wait for it to fully release."""
        # Find all PIDs via lsof
        pids = set()
        try:
            r = subprocess.run(["lsof", "-ti", f"tcp:{port}"], capture_output=True, text=True)
            pids = {int(p) for p in r.stdout.split() if p.strip().isdigit()}
        except Exception:
            pass

        # SIGTERM
        for pid in pids:
            try: os.kill(pid, signal.SIGTERM)
            except Exception: pass

        # Wait for graceful exit, then SIGKILL
        deadline = time.time() + 4
        while time.time() < deadline:
            time.sleep(0.4)
            alive = set()
            for pid in pids:
                try:
                    os.kill(pid, 0)
                    alive.add(pid)
                except ProcessLookupError:
                    pass
            pids = alive
            if not pids:
                break
        for pid in pids:
            try: os.kill(pid, signal.SIGKILL)
            except Exception: pass

        # pkill sweep for workers that may have different command names
        if port == 8000:
            subprocess.run(["pkill", "-9", "-f", "uvicorn app.main"], capture_output=True)
        elif port == FRONTEND_PORT:
            subprocess.run(["pkill", "-9", "-f", f"next dev -p {FRONTEND_PORT}"], capture_output=True)

        # Spin until the port is actually free
        deadline = time.time() + 6
        while time.time() < deadline:
            try:
                s = socket.socket()
                s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
                s.bind(("127.0.0.1", port))
                s.close()
                return   # Free
            except OSError:
                time.sleep(0.3)

    def _spawn_backend(self):
        """Launch uvicorn via bash (activates venv), detached from widget process."""
        activate  = BACKEND_DIR / "venv" / "bin" / "activate"
        shell_cmd = f'source "{activate}" && python3 -m uvicorn app.main:app --host 127.0.0.1 --port 8000'
        log_fd = open(SERVER_LOG, "a")
        log_fd.write(f"\n{'='*60}\n[Widget restart] {datetime.now().isoformat()}\n{'='*60}\n")
        log_fd.flush()
        proc = subprocess.Popen(
            shell_cmd, shell=True, executable="/bin/bash",
            cwd=str(BACKEND_DIR), stdout=log_fd, stderr=log_fd,
            start_new_session=True, close_fds=True,
        )
        SERVER_PID_FILE.write_text(str(proc.pid))

    def _spawn_frontend(self):
        """Launch Next.js dev server, detached from widget process."""
        log_fd = open(FRONTEND_LOG, "a")
        log_fd.write(f"\n{'='*60}\n[Widget restart] {datetime.now().isoformat()}\n{'='*60}\n")
        log_fd.flush()
        subprocess.Popen(
            f"npx next dev -p {FRONTEND_PORT} -H 127.0.0.1",
            shell=True, executable="/bin/bash",
            cwd=str(FRONTEND_DIR), stdout=log_fd, stderr=log_fd,
            start_new_session=True, close_fds=True,
        )

    def _wait_for_health(self, timeout: int = 20) -> bool:
        deadline = time.time() + timeout
        while time.time() < deadline:
            r = _get(f"{API_BASE}/api/health", timeout=2)
            if r and r.status_code == 200:
                return True
            time.sleep(1)
        return False

    def _wait_for_port(self, port: int, timeout: int = 35) -> bool:
        """Block until something accepts connections on the given port."""
        deadline = time.time() + timeout
        while time.time() < deadline:
            try:
                s = socket.create_connection(("127.0.0.1", port), timeout=1)
                s.close()
                return True
            except Exception:
                time.sleep(1)
        return False

    # ── Misc ──────────────────────────────────────────────────────────────────

    def _open_ui(self, sender=None):
        webbrowser.open(FRONTEND_URL)

    def _quit(self, sender=None):
        rumps.quit_application()


if __name__ == "__main__":
    StockerWidget().run()
