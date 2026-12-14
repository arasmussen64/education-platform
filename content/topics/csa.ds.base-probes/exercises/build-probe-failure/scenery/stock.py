"""The stock service: scenery the learner never reads.

/stock/ID   waits SERVICE_MS (plus any stutter), then answers 200: the
            stand-in for "look the item up in the stock database".
/health     the same lookup, as a deep check of stock itself would make.
/livez      answers at once.
A stutter (stock-stutter) adds DELAY ms to every lookup until a time; a
blip (stock-blip) answers a share of lookups with 503 at once.
Each lookup that starts appends one byte to /run/shop/started and each one
that finishes one byte to /run/shop/done, so a watcher can count work.
"""
import os
import random
import time

SERVICE_MS = float(os.environ.get("SERVICE_MS", "20"))


def stutter_ms():
    try:
        with open("/run/shop/stutter") as f:
            until, ms = f.read().split()
        return float(ms) if time.time() < float(until) else 0.0
    except (OSError, ValueError):
        return 0.0


def blip_pct():
    try:
        with open("/run/shop/blip") as f:
            until, pct = f.read().split()
        return float(pct) if time.time() < float(until) else 0.0
    except (OSError, ValueError):
        return 0.0


def mark(name):
    with open("/run/shop/" + name, "ab") as f:
        f.write(b".")


def app(environ, start_response):
    path = environ.get("PATH_INFO", "/")
    if path.startswith("/stock/") and random.random() * 100 < blip_pct():
        status, body = "503 Service Unavailable", b"try again\n"
    elif path.startswith("/stock/") or path == "/health":
        mark("started")
        time.sleep((SERVICE_MS + stutter_ms()) / 1000.0)
        mark("done")
        body = b"in stock\n" if path != "/health" else b"healthy\n"
        status = "200 OK"
    elif path == "/livez":
        status, body = "200 OK", b"alive\n"
    else:
        status, body = "404 Not Found", b"not found\n"
    start_response(status, [("Content-Type", "text/plain"), ("Content-Length", str(len(body)))])
    return [body]
