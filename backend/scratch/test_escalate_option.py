import os
import sys
import pandas as pd
from datetime import datetime, time

# Add backend to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.orb_strategy import ORBStrategyEngine, ORBState

class MockProvider:
    __class__ = type("DhanMarketDataProvider", (object,), {})
    def get_historical_data(self, *args, **kwargs):
        candles = []
        for m in range(15, 30):
            t_str = f"2026-06-30 09:{m:02d}:00"
            close_val = 10.0
            high_val = 10.0
            if m == 16: # breakout
                close_val = 12.0
                high_val = 12.0
            elif m == 17: # sl hit
                close_val = 8.0
                high_val = 8.0
            elif m == 18: # second breakout
                close_val = 12.0
                high_val = 12.0
            elif m == 19: # target check
                close_val = 11.2 # above 11.0 but below 11.5
                high_val = 11.2
            elif m == 20: # target hit for 15
                close_val = 11.6
                high_val = 11.6

            candles.append({
                "date": t_str,
                "open": 10.0,
                "high": high_val,
                "low": 8.0,
                "close": close_val,
                "volume": 100
            })
        return candles

def test_escalate(escalate_enabled, target_type="percentage", stop_loss_type="percentage"):
    # Setup mock index data
    # 09:15 to 09:30
    idx_closes = [95, 102, 94, 88, 88, 88, 88] # index spots
    idx_highs  = [100, 105, 96, 90, 90, 90, 90]
    idx_lows   = [90, 94, 91, 85, 85, 85, 85]
    
    dates = [pd.Timestamp(f"2026-06-30 09:{m:02d}:00") for m in range(15, 15 + len(idx_closes))]
    df = pd.DataFrame({
        "open": idx_closes,
        "high": idx_highs,
        "low": idx_lows,
        "close": idx_closes,
        "volume": [100]*len(idx_closes)
    }, index=dates)

    # If points, let's use 1.0 point for target and stop loss (1.0 point is entry + 1.0)
    # Entry premium is 10.0.
    # Target of 1.0 point -> 11.0. Stop loss of 1.0 point -> 9.0.
    target_val = 1.0 if target_type == "points" else 10.0
    sl_val = 1.0 if stop_loss_type == "points" else 10.0

    config = {
        "symbols": ["NSE:NIFTY 50"],
        "risk": {
            "target_pct": target_val,
            "target_type": target_type,
            "stop_loss_pct": sl_val,
            "stop_loss_type": stop_loss_type,
            "trigger_on_candle_high": False,
            "escalate_target_on_loss": escalate_enabled
        },
        "option_selection": {
            "premium_min": 5,
            "premium_max": 20
        },
        "action": {
            "quantity": 50
        }
    }

    engine = ORBStrategyEngine(config)
    provider = MockProvider()
    result = engine.run_backtest(
        df=df,
        initial_capital=100000.0,
        provider=provider,
        expiry_date="2026-06-30"
    )

    print(f"\n--- Testing with target_type={target_type}, escalate_target_on_loss={escalate_enabled} ---")
    for t in result.get("trades", []):
        print(f"Trade {t['symbol']} ({t['instrument_type']}):")
        print(f"  Entry: {t['entry_time']} @ ₹{t['entry_price']:.2f}")
        print(f"  Exit: {t['exit_time']} @ ₹{t['exit_price']:.2f} ({t['exit_reason']})")
        print(f"  PnL: ₹{t['pnl']:.2f} ({t['pnl_pct']:.2f}%)")

if __name__ == "__main__":
    print("=== PERCENTAGE TESTS ===")
    test_escalate(escalate_enabled=True, target_type="percentage")
    test_escalate(escalate_enabled=False, target_type="percentage")
    
    print("\n=== POINTS TESTS ===")
    test_escalate(escalate_enabled=True, target_type="points", stop_loss_type="points")
    test_escalate(escalate_enabled=False, target_type="points", stop_loss_type="points")
