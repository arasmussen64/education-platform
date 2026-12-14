"""The shop's API: scenery the learner never reads (csa.ds.concurrency).

Gunicorn runs it (shop-api, beside it, starts Gunicorn with the settings in
the machine's /etc/shop/api.conf). Each path stands for one kind of work:

/order      waits (does not compute) for a random time whose mean is
            SHOP_MEAN_MS, exponentially distributed: the stand-in for "ask
            the stock service and wait for its answer".
/wait/MS    waits exactly MS milliseconds (the nightly job's requests, and
            the checks' "how many at once").
/order-db   opens a database connection (SHOP_DSN) at the start, as many
            web programs do for each request; waits SHOP_WORK_MS (default 0:
            the order's other work, such as asking the stock service); runs
            one query that takes SHOP_DB_MS on the database; and closes the
            connection. A database (or pooler) that refuses the connection
            is a 503 with its own words.
/report     computes (keeps a core busy) for SHOP_MEAN_MS.
/livez      answers at once.

Every answer is one write, so it leaves in one piece.
"""

import os
import random
import time

MEAN = float(os.environ.get("SHOP_MEAN_MS", "50")) / 1000.0
DB_MS = float(os.environ.get("SHOP_DB_MS", "50"))
WORK_MS = float(os.environ.get("SHOP_WORK_MS", "0"))
DSN = os.environ.get("SHOP_DSN", "")


def order_db():
    """A connection held for the whole order, other work, then one query.

    Returns the status and body: the error's first line if refused.
    """
    import psycopg2

    try:
        conn = psycopg2.connect(DSN, connect_timeout=5)
        # One query, one transaction: a pooler in transaction mode can hand
        # the server connection on as soon as it ends.
        conn.autocommit = True
        try:
            time.sleep(WORK_MS / 1000.0)
            cur = conn.cursor()
            cur.execute("select pg_sleep(%s)", (DB_MS / 1000.0,))
            cur.fetchall()
        finally:
            conn.close()
    except Exception as error:
        first = (str(error).strip().splitlines() or ["error"])[0]
        return "503 Service Unavailable", first.encode() + b"\n"
    return "200 OK", b"ok\n"


def app(environ, start_response):
    path = environ.get("PATH_INFO", "/")
    status, body = "200 OK", b"ok\n"
    if path == "/order":
        time.sleep(random.expovariate(1.0 / MEAN))
    elif path.startswith("/wait/"):
        try:
            time.sleep(float(path.rsplit("/", 1)[1]) / 1000.0)
        except ValueError:
            status, body = "404 Not Found", b"not found\n"
    elif path == "/order-db":
        status, body = order_db()
    elif path == "/report":
        end = time.perf_counter() + MEAN
        while time.perf_counter() < end:
            pass
    elif path != "/livez":
        status, body = "404 Not Found", b"not found\n"
    start_response(
        status,
        [("Content-Type", "text/plain"), ("Content-Length", str(len(body)))],
    )
    return [body]
