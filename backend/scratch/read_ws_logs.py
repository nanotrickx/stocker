import asyncio
import json
import websockets

async def get_logs():
    uri = "ws://localhost:8000/api/ws"
    print(f"Connecting to {uri}...")
    try:
        async with websockets.connect(uri) as websocket:
            print("Connected! Waiting for logs...")
            # Receive one message
            message = await websocket.recv()
            data = json.loads(message)
            print("\n================ SYSTEM STATUS & ENGINE LOGS ================")
            print(f"Engine Status   : {data.get('engine_status')}")
            print(f"Paper Running   : {data.get('is_paper_running')}")
            print(f"Live Running    : {data.get('is_live_running')}")
            print(f"Spot Price      : {data.get('spot_price')}")
            print("\nStrategy Logs:")
            logs = data.get("strategy_logs", [])
            if not logs:
                print("No recent strategy logs in memory.")
            for log in logs:
                print(f"[{log.get('timestamp')}] {log.get('strategy_name')}: {log.get('message')}")
            print("==============================================================\n")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(get_logs())
