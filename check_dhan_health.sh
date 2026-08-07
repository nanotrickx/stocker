#!/bin/bash

# Ensure Homebrew and standard binary paths are in PATH for cron compatibility
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"

# Stocker Unified Health Checker & Self-Healing Script
# Scheduled to run via cron (Mon-Fri at 8:50 AM IST) or executed manually.

WORKSPACE="/Users/shady/Content/Nanotricks/Stocker"
LOG_FILE="$WORKSPACE/dhan_health_check.log"
BACKEND_URL="http://localhost:8000"
FRONTEND_URL="http://localhost:5173"
PROXY_URL="http://localhost:9000"
NGROK_ADMIN="http://localhost:4041"

echo "==================================================" >> "$LOG_FILE"
echo "$(date): Running Stocker System & Dhan API Health Checks..." >> "$LOG_FILE"

# Helper to check if a port is listening using lsof
is_port_listening() {
  lsof -i :"$1" -sTCP:LISTEN -t >/dev/null 2>&1
}

# 1. Evaluate individual service status
BACKEND_OK=0
FRONTEND_OK=0
PROXY_OK=0
NGROK_OK=0
PAPER_TRADE_OK=0

# A. Backend FastAPI API Health check
if curl -s --max-time 5 "$BACKEND_URL/api/health" | grep -q '"status"' ; then
  BACKEND_OK=1
fi

# B. Frontend Next.js dev server check
if curl -s --max-time 5 "$FRONTEND_URL" > /dev/null; then
  FRONTEND_OK=1
fi

# C. Proxy check (listening on port 9000)
if is_port_listening 9000; then
  PROXY_OK=1
fi

# D. ngrok admin endpoint check
if curl -s --max-time 5 "$NGROK_ADMIN/api/tunnels" | grep -q '"tunnels"' ; then
  NGROK_OK=1
fi

# E. Background Paper Trade engine status check
if [ $BACKEND_OK -eq 1 ]; then
  ENGINE_STATUS=$(curl -s --max-time 5 "$BACKEND_URL/api/engine/status")
  if [[ "$ENGINE_STATUS" == *"\"status\":\"RUNNING\""* ]] && [[ "$ENGINE_STATUS" == *"\"is_paper_running\":true"* ]]; then
    PAPER_TRADE_OK=1
  else
    echo "$(date): Engine is not running or paper trade is not active. Attempting to resume engine..." >> "$LOG_FILE"
    curl -s -X POST "$BACKEND_URL/api/engine/resume" > /dev/null
    sleep 3
    ENGINE_STATUS=$(curl -s --max-time 5 "$BACKEND_URL/api/engine/status")
    if [[ "$ENGINE_STATUS" == *"\"status\":\"RUNNING\""* ]] && [[ "$ENGINE_STATUS" == *"\"is_paper_running\":true"* ]]; then
      PAPER_TRADE_OK=1
      echo "$(date): Engine successfully resumed." >> "$LOG_FILE"
    else
      echo "$(date): Engine resume failed or paper trade is inactive. Engine Status: $ENGINE_STATUS" >> "$LOG_FILE"
    fi
  fi
fi

echo "$(date): Health status check results:" >> "$LOG_FILE"
echo "  - Backend (port 8000): $([ $BACKEND_OK -eq 1 ] && echo 'RUNNING' || echo 'DOWN')" >> "$LOG_FILE"
echo "  - Frontend (port 5173): $([ $FRONTEND_OK -eq 1 ] && echo 'RUNNING' || echo 'DOWN')" >> "$LOG_FILE"
echo "  - Proxy (port 9000): $([ $PROXY_OK -eq 1 ] && echo 'RUNNING' || echo 'DOWN')" >> "$LOG_FILE"
echo "  - ngrok (port 4041): $([ $NGROK_OK -eq 1 ] && echo 'RUNNING' || echo 'DOWN')" >> "$LOG_FILE"
echo "  - Paper Trading Engine: $([ $PAPER_TRADE_OK -eq 1 ] && echo 'RUNNING' || echo 'DOWN')" >> "$LOG_FILE"

# 2. Trigger Self-Healing Restart if any core component or background trade engine is down
if [ $BACKEND_OK -eq 0 ] || [ $FRONTEND_OK -eq 0 ] || [ $PROXY_OK -eq 0 ] || [ $NGROK_OK -eq 0 ] || [ $PAPER_TRADE_OK -eq 0 ]; then
  echo "$(date): Health check FAILED! Initiating full service restart..." >> "$LOG_FILE"
  osascript -e 'display notification "Stocker detected service failure. Restarting all services..." with title "Stocker System Alert"'
  
  # A. Stop existing services cleanly
  echo "$(date): Stopping existing Stocker processes..." >> "$LOG_FILE"
  pkill -f "uvicorn app.main:app" 2>/dev/null
  pkill -f "next-server" 2>/dev/null
  pkill -f "next dev" 2>/dev/null
  pkill -f "node proxy.js" 2>/dev/null
  pkill -f "ngrok start" 2>/dev/null
  sleep 2
  
  # B. Force-kill any stubborn ports
  for PORT in 8000 5173 9000 4041; do
    PID=$(lsof -t -i:$PORT)
    if [ ! -z "$PID" ]; then
      echo "$(date): Force-killing PID $PID on port $PORT" >> "$LOG_FILE"
      kill -9 $PID 2>/dev/null
    fi
  done
  sleep 1
  
  # C. Launch services in the background using absolute directories
  echo "$(date): Launching Python Backend..." >> "$LOG_FILE"
  cd "$WORKSPACE/backend"
  rm -f server.pid
  nohup ./venv/bin/python3 -m uvicorn app.main:app --host 127.0.0.1 --port 8000 > server.log 2>&1 &
  echo $! > server.pid
  
  echo "$(date): Launching Frontend Dashboard..." >> "$LOG_FILE"
  cd "$WORKSPACE/frontend"
  rm -f next.pid
  nohup npx next dev -p 5173 -H 127.0.0.1 > next.log 2>&1 &
  echo $! > next.pid
  
  echo "$(date): Launching Unified Proxy..." >> "$LOG_FILE"
  cd "$WORKSPACE"
  rm -f proxy.pid
  nohup node proxy.js > proxy.log 2>&1 &
  echo $! > proxy.pid
  
  echo "$(date): Launching ngrok Tunnels..." >> "$LOG_FILE"
  rm -f ngrok.pid
  nohup ngrok start --config ngrok_stocker.yml --all > ngrok.log 2>&1 &
  echo $! > ngrok.pid
  
  # D. Wait and verify service boot-up (up to 60 seconds)
  echo "$(date): Waiting for services to initialize..." >> "$LOG_FILE"
  BACKEND_OK=0
  FRONTEND_OK=0
  PROXY_OK=0
  NGROK_OK=0
  PAPER_TRADE_OK=0
  
  for i in {1..30}; do
    if [ $BACKEND_OK -eq 0 ] && curl -s --max-time 2 "$BACKEND_URL/api/health" | grep -q '"status"'; then
      BACKEND_OK=1
    fi
    if [ $FRONTEND_OK -eq 0 ] && curl -s --max-time 2 "$FRONTEND_URL" > /dev/null; then
      FRONTEND_OK=1
    fi
    if [ $PROXY_OK -eq 0 ] && is_port_listening 9000; then
      PROXY_OK=1
    fi
    if [ $NGROK_OK -eq 0 ] && curl -s --max-time 2 "$NGROK_ADMIN/api/tunnels" | grep -q '"tunnels"'; then
      NGROK_OK=1
    fi
    
    if [ $BACKEND_OK -eq 1 ] && [ $FRONTEND_OK -eq 1 ] && [ $PROXY_OK -eq 1 ] && [ $NGROK_OK -eq 1 ]; then
      echo "$(date): All services are up after $((i * 2)) seconds." >> "$LOG_FILE"
      break
    fi
    sleep 2
  done
  
  if [ $BACKEND_OK -eq 1 ]; then
    # Check if the execution engine needs to be resumed
    ENGINE_STATUS=$(curl -s --max-time 5 "$BACKEND_URL/api/engine/status")
    if [[ "$ENGINE_STATUS" == *"\"status\":\"STOPPED\""* ]] || [[ "$ENGINE_STATUS" == *"\"status\":\"PAUSED\""* ]]; then
      echo "$(date): Engine is STOPPED/PAUSED on startup. Sending API resume request..." >> "$LOG_FILE"
      curl -s -X POST "$BACKEND_URL/api/engine/resume" > /dev/null
      sleep 2
    fi
    
    # Re-evaluate paper trade status
    ENGINE_STATUS=$(curl -s --max-time 5 "$BACKEND_URL/api/engine/status")
    if [[ "$ENGINE_STATUS" == *"\"status\":\"RUNNING\""* ]] && [[ "$ENGINE_STATUS" == *"\"is_paper_running\":true"* ]]; then
      PAPER_TRADE_OK=1
    fi
  fi
  
  if [ $BACKEND_OK -eq 1 ] && [ $PAPER_TRADE_OK -eq 1 ]; then
    echo "$(date): Recovery SUCCESSFUL. All services restarted and paper trading is active." >> "$LOG_FILE"
    osascript -e 'display notification "All services restarted. Paper trading is active." with title "Stocker System Recovered"'
  else
    echo "$(date): Recovery INCOMPLETE. Backend=$BACKEND_OK, Frontend=$FRONTEND_OK, Proxy=$PROXY_OK, ngrok=$NGROK_OK, PaperTrade=$PAPER_TRADE_OK" >> "$LOG_FILE"
    osascript -e 'display notification "Failed to auto-recover Stocker services!" with title "Stocker System CRITICAL"'
  fi
else
  echo "$(date): All core services and background paper trade are healthy." >> "$LOG_FILE"
fi

# 3. Dhan Broker Connection Health Check (run only if backend is active)
if curl -s --max-time 5 "$BACKEND_URL/api/health" | grep -q '"status"' ; then
  # Determine the currently active broker from SQLite database
  ACTIVE_BROKER=$(python3 -c "
import sqlite3
conn = sqlite3.connect('$WORKSPACE/backend/stocker.db')
cursor = conn.cursor()
cursor.execute('SELECT broker_name FROM brokercredential WHERE active=1')
row = cursor.fetchone()
if row:
    print(row[0])
conn.close()
" 2>/dev/null)

  if [ "$ACTIVE_BROKER" = "dhan" ]; then
    echo "$(date): Dhan is configured as the active broker. Running Dhan health check..." >> "$LOG_FILE"
    
    DHAN_RESPONSE=$(curl -s -X POST "$BACKEND_URL/api/broker/test-connection")
    
    if [[ $DHAN_RESPONSE == *"\"healthy\":true"* ]]; then
      echo "$(date): Dhan connection is active and healthy." >> "$LOG_FILE"
    else
      echo "$(date): Dhan connection is UNHEALTHY! Response: $DHAN_RESPONSE" >> "$LOG_FILE"
      
      if [[ $DHAN_RESPONSE == *"DH-902"* || $DHAN_RESPONSE == *"not subscribed to Data APIs"* ]]; then
        echo "$(date): CRITICAL: Dhan Data API Subscription Error (DH-902) detected! User lacks Data API access." >> "$LOG_FILE"
        osascript -e 'display notification "Dhan API Error (DH-902): User has not subscribed to Data APIs! Please subscribe on Dhan portal." with title "Stocker CRITICAL"'
      else
        echo "$(date): Attempting auto-renewal..." >> "$LOG_FILE"
        
        # Extract Dhan credentials dynamically from SQLite database
        DHAN_CREDS=$(python3 -c "
import sqlite3, json
conn = sqlite3.connect('$WORKSPACE/backend/stocker.db')
cursor = conn.cursor()
cursor.execute('SELECT api_key, api_secret, totp_secret FROM brokercredential WHERE broker_name=\"dhan\"')
row = cursor.fetchone()
if row:
    print(json.dumps({'broker_name': 'dhan', 'api_key': row[0], 'api_secret': row[1], 'totp_secret': row[2]}))
conn.close()
" 2>/dev/null)

        if [ ! -z "$DHAN_CREDS" ]; then
          # Post credentials to save/renew connection
          RENEW_RESP=$(curl -s -H "Content-Type: application/json" -X POST -d "$DHAN_CREDS" "$BACKEND_URL/api/credentials")
          echo "$(date): Renew response: $RENEW_RESP" >> "$LOG_FILE"
        else
          echo "$(date): Error: Could not retrieve Dhan credentials from database." >> "$LOG_FILE"
        fi
        
        # Verify if health is restored
        DHAN_TEST_RESP=$(curl -s -X POST "$BACKEND_URL/api/broker/test-connection")
        
        if [[ $DHAN_TEST_RESP == *"\"healthy\":true"* ]]; then
          echo "$(date): Dhan connection successfully restored after auto-renewal." >> "$LOG_FILE"
          osascript -e 'display notification "Dhan API was unhealthy but has been successfully restored." with title "Stocker Alert"'
        elif [[ $DHAN_TEST_RESP == *"DH-902"* || $DHAN_TEST_RESP == *"not subscribed to Data APIs"* ]]; then
          echo "$(date): CRITICAL: Dhan Data API Subscription Error (DH-902)! User has not subscribed to Data APIs." >> "$LOG_FILE"
          osascript -e 'display notification "Dhan API Error (DH-902): User has not subscribed to Data APIs! Please subscribe on Dhan portal." with title "Stocker CRITICAL"'
        else
          echo "$(date): Dhan connection REMAINS UNHEALTHY after renewal attempt! Response: $DHAN_TEST_RESP" >> "$LOG_FILE"
          osascript -e 'display notification "Dhan API connection is UNHEALTHY! Please log in manually." with title "Stocker CRITICAL"'
        fi
      fi
    fi
  else
    echo "$(date): Active broker is '$ACTIVE_BROKER'. Skipping Dhan specific checks." >> "$LOG_FILE"
  fi
fi

echo "$(date): Health check run complete." >> "$LOG_FILE"
