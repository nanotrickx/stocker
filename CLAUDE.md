# 🚀 Stocker - Algorithmic Options Trading Platform

Stocker is a professional-grade algorithmic options trading engine designed for the Indian stock markets (NSE/NFO). Built with a modern decoupled architecture (FastAPI backend + Next.js frontend + PySide6 desktop widget), it enables traders to backtest, paper-trade, and live-trade stateful options strategies with real-time risk controls and Telegram notifications.

---

## 📁 Project Structure

```text
Stocker/
├── CLAUDE.md                     # Claude AI workspace guidelines & system documentation
├── README.md                     # Public overview, features, and setup instructions
├── start.sh                      # Unified shell script to launch backend & frontend concurrently
├── check_dhan_health.sh          # Background health monitor for Dhan API connection & alerts
├── ngrok-tunnel.sh               # Tunnel setup script for external access / webhooks
├── ngrok_stocker.yml             # Ngrok configuration file
├── proxy.js                      # HTTP proxy server utility
├── stocker.db                    # Root SQLite database instance (also synced in backend/)
│
├── backend/                      # Python FastAPI Backend System
│   ├── app/                      # Core Backend Application Package
│   │   ├── main.py               # FastAPI entry point, REST routes, and API endpoints
│   │   ├── engine.py             # ExecutionEngine, real-time tick loops, health monitor & alerts
│   │   ├── market_data.py        # Dhan & Kite historical candle providers (DhanMarketDataProvider)
│   │   ├── broker_manager.py     # Centralized broker session lifecycle & unified margin manager
│   │   ├── database.py           # SQLModel database schemas (Strategy, Trade, Credentials, SystemState)
│   │   ├── orb_strategy.py       # Refined 1-minute Opening Range Breakout (ORB) strategy engine
│   │   ├── orb_strategy_v1.py    # V1 reference ORB strategy logic
│   │   ├── telegram_bot.py       # Telegram notification client for instant trade & health alerts
│   │   ├── analytics.py          # Performance metrics, win rates, drawdown & analytics engine
│   │   └── brokers/              # Broker Integration Drivers
│   │       ├── base.py           # BaseBroker abstract class definition
│   │       ├── dhan.py           # DhanHQ v2 Options API client (TOTP auto-renewal, quote cache)
│   │       ├── kite.py           # Zerodha Kite Connect v3 broker client
│   │       ├── aliceblue.py      # Alice Blue broker client
│   │       ├── shoonya.py        # Finvasia Shoonya broker client driver
│   │       └── paper.py          # High-fidelity Paper Trading Sandbox simulator
│   ├── data/                     # CSV datasets and market data cache
│   ├── scratch/                  # Utility scripts & backtest scratchpad runners
│   ├── requirements.txt          # Python backend dependencies
│   ├── test_dhan_connection.py   # CLI tester for Dhan HQ auth, margins & Data API (DH-902)
│   ├── test_kite_connection.py   # CLI tester for Zerodha Kite Connect session
│   └── test_alice_connection.py  # CLI tester for Alice Blue connection
│
├── frontend/                     # Next.js 14 + React + TypeScript Frontend UI
│   ├── app/                      # Next.js App Router root
│   │   ├── page.tsx              # Main dashboard view & section switcher
│   │   ├── layout.tsx            # Global app layout wrapper
│   │   ├── globals.css           # Vanilla CSS design system, dark theme tokens & glassmorphism
│   │   ├── config.ts             # API base URL configuration & client constants
│   │   ├── types.ts              # TypeScript interfaces (Strategy, Trade, Position, MarketQuote)
│   │   ├── hooks/                # Custom React hooks (e.g., toast notification hooks)
│   │   └── components/           # UI Component Library
│   │       ├── ActiveAlgorithms.tsx # Live strategy instance control grid (Start/Stop/Kill-switch)
│   │       ├── ActivePositions.tsx  # Live open option positions table
│   │       ├── BacktestPage.tsx     # Historical backtest simulator, candle chart & ledger
│   │       ├── CustomBuilder.tsx    # Visual strategy builder interface
│   │       ├── OptionChain.tsx      # Interactive option chain strike viewer & LTP stream
│   │       ├── SettingsPage.tsx     # Broker credentials configuration & API connection status
│   │       ├── TradeLedger.tsx      # Comprehensive execution ledger with search & export
│   │       ├── Watchlist.tsx        # Real-time symbol watchlist monitor
│   │       ├── PortfolioPage.tsx    # Cash ledger, margins, and holdings overview
│   │       ├── HistoricalChart.tsx  # Candlestick chart component
│   │       ├── Header.tsx           # Dashboard top nav bar with status indicators
│   │       ├── ActivationModal.tsx  # Strategy instance deployment modal
│   │       └── SettingsModal.tsx    # Modal overlay for quick setting edits
│   ├── package.json              # Frontend npm package dependencies & scripts
│   └── tsconfig.json             # TypeScript compiler settings
│
├── widget/                       # Desktop Widget Subsystem (macOS)
│   ├── stocker_widget.py         # PySide6 desktop floating widget for real-time PnL monitoring
│   ├── launch.sh                 # Widget launcher script
│   ├── README.md                 # Widget documentation
│   └── com.nanotrickx.stocker.widget.plist # macOS launchd daemon configuration
│
└── docs/                         # System documentation and architecture diagrams
```

---

## 🛠️ Essential Development Commands

### Backend Commands
```bash
cd backend
source venv/bin/activate

# Start backend FastAPI server (with auto-reload)
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# Test Broker Connections via CLI
python test_dhan_connection.py     # DhanHQ API credentials & Data API verification
python test_kite_connection.py     # Zerodha Kite Connect verification
python test_alice_connection.py    # Alice Blue verification
```

### Frontend Commands
```bash
cd frontend

# Install dependencies
npm install

# Run Next.js development server
npm run dev

# Build production bundle
npm run build
```

### Unified Launcher & Health Monitor
```bash
# Launch both backend and frontend concurrently
./start.sh

# Run Dhan broker health check script
./check_dhan_health.sh
```

---

## 🧠 Key System Components

1. **`ExecutionEngine` (`backend/app/engine.py`)**:
   Central asynchronous engine managing active strategy instances, tick loops, market data resolution, order placement, health checks, and Telegram notification dispatches.

2. **`DhanMarketDataProvider` & `DhanBroker` (`backend/app/market_data.py`, `backend/app/brokers/dhan.py`)**:
   DhanHQ v2 options API driver with automatic TOTP login renewal, rate-limit safe live quote caching, and proactive **DH-902** Data API subscription verification.

3. **ORB Engine (`backend/app/orb_strategy.py`)**:
   Automated 1-minute Opening Range Breakout options strategy incorporating double breakout validation (Index Spot + Option Chart), ₹100–₹200 premium filtering, invalidation traps, and re-entry target boosts.

4. **Next.js Dashboard (`frontend/app/`)**:
   Responsive, glassmorphic dark-theme Web UI built using pure CSS tokens and React components for real-time strategy management, backtesting, trade inspection, and settings configuration.
