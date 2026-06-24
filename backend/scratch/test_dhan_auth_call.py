import os
import sys
import requests
import time

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app.brokers.dhan import get_totp

client_id = "1111880648"
pin = "076089"
totp_secret = "HKDSZIBX3N7RSVIF74PLXLZ5LYXBJBSE"

print("Generating TOTP...")
totp_code = get_totp(totp_secret)
print(f"TOTP Code: {totp_code}")

url = f"https://auth.dhan.co/app/generateAccessToken?dhanClientId={client_id}&pin={pin}&totp={totp_code}"
print("Sending request to Dhan authentication endpoint...")
try:
    start_time = time.time()
    resp = requests.post(url, timeout=10)
    print(f"Completed in {time.time() - start_time:.2f} seconds")
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.text}")
except Exception as e:
    print(f"Error: {e}")
