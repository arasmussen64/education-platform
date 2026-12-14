"""The shop's basket store: what shop-baskets and the lab's checks share.

Lab scenery for csa.ds.partitioning (the learner runs shop-baskets and never
reads this). A basket is two keys in a Valkey cluster, named by the machine's
/etc/shop/baskets.conf; the shop's customers, stores and baskets are
arithmetic on the customer's number, so every check can work the truth out.
"""

import os
import re
import socket
import sys
import time

CONF = "/etc/shop/baskets.conf"
LAST = "/var/lib/shop/names.last"
# How many visits the service has counted since the story began, written
# by the service about once a second, for the checks.
SERVED = "/var/lib/shop/served"
CUSTOMERS = 2400
STORES = 40
SLOTS = 16384


def store_of(c):
    # Half of all customers shop at store 1, the online store; the rest are
    # spread over the 39 high-street stores.
    return 1 if c % 2 == 0 else 2 + (c // 2) % (STORES - 1)


def total_of(c):
    return 500 + (c * 37) % 9000


def items_of(c):
    return sorted({"sku-%d" % (1000 + (c * k) % 500) for k in (3, 7, 11)})


def read_conf(path=CONF):
    conf = {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.split("#", 1)[0].strip()
            if "=" in line:
                k, v = line.split("=", 1)
                conf[k.strip()] = v.strip()
    for k in ("basket_key", "items_key"):
        v = conf.get(k, "")
        if not v:
            sys.exit("%s: %s has no name yet" % (path, k))
        if "<customer>" not in v:
            sys.exit("%s: %s must hold <customer>, or two customers would share a basket" % (path, k))
        if re.search(r"\s", v):
            sys.exit("%s: %s must not hold a space" % (path, k))
    if conf["basket_key"] == conf["items_key"]:
        sys.exit("%s: basket_key and items_key are the same name" % path)
    try:
        conf["visit_counters"] = int(conf.get("visit_counters", "1"))
        assert 1 <= conf["visit_counters"] <= 64
    except (ValueError, AssertionError):
        sys.exit("%s: visit_counters must be a whole number from 1 to 64" % path)
    conf["nodes"] = [n.strip() for n in conf.get("nodes", "").split(",") if n.strip()]
    if not conf["nodes"]:
        sys.exit("%s: nodes is empty" % path)
    return conf


def names(conf, c):
    s = str(store_of(c))
    return tuple(conf[k].replace("<store>", s).replace("<customer>", str(c)) for k in ("basket_key", "items_key"))


def counter_names(conf):
    n = conf["visit_counters"]
    return ["stats:visits"] if n == 1 else ["stats:visits:%d" % i for i in range(n)]


def served():
    try:
        with open(SERVED, encoding="utf-8") as f:
            return int(f.read().strip() or 0)
    except (OSError, ValueError):
        return 0


def remember(conf_path=CONF):
    """Keeps a copy of the names the store's baskets are now written under."""
    os.makedirs(os.path.dirname(LAST), exist_ok=True)
    with open(conf_path, encoding="utf-8") as f:
        text = f.read()
    with open(LAST, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


# --- The store's own key-to-slot rule: CRC16 of the key, or of its hash tag ---


def crc16(data):
    crc = 0
    for b in data:
        crc ^= b << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021) & 0xFFFF if crc & 0x8000 else (crc << 1) & 0xFFFF
    return crc


def keyslot(key):
    k = key.encode()
    a = k.find(b"{")
    if a != -1:
        b = k.find(b"}", a + 1)
        if b != -1 and b != a + 1:
            k = k[a + 1 : b]
    return crc16(k) % SLOTS


# --- A small cluster client: follows MOVED and ASK as a real one does ---


class Err(Exception):
    pass


class Conn:
    def __init__(self, addr):
        host, port = addr.rsplit(":", 1)
        self.s = socket.create_connection((host, int(port)), timeout=3)
        self.f = self.s.makefile("rb")

    def call(self, *args):
        out = b"*%d\r\n" % len(args)
        for a in args:
            a = str(a).encode()
            out += b"$%d\r\n%s\r\n" % (len(a), a)
        self.s.sendall(out)
        return self.read()

    def read(self):
        line = self.f.readline()
        if not line:
            raise OSError("connection closed")
        t, rest = line[:1], line[1:-2]
        if t == b"+":
            return rest.decode()
        if t == b"-":
            raise Err(rest.decode())
        if t == b":":
            return int(rest)
        if t == b"$":
            n = int(rest)
            if n < 0:
                return None
            return self.f.read(n + 2)[:-2].decode()
        if t == b"*":
            n = int(rest)
            return None if n < 0 else [self.read() for _ in range(n)]
        raise OSError("unexpected reply %r" % line)


class Cluster:
    def __init__(self, seeds):
        self.seeds, self.conns, self.map = seeds, {}, None

    def conn(self, addr):
        if addr not in self.conns:
            self.conns[addr] = Conn(addr)
        return self.conns[addr]

    def drop(self, addr):
        c = self.conns.pop(addr, None)
        if c:
            c.s.close()

    def load_map(self):
        last = None
        for addr in list(self.conns) + self.seeds:
            try:
                ranges = self.conn(addr).call("CLUSTER", "SLOTS")
                m = [None] * SLOTS
                for r in ranges:
                    node = "%s:%d" % (r[2][0] or addr.rsplit(":", 1)[0], r[2][1])
                    for s in range(r[0], r[1] + 1):
                        m[s] = node
                self.map = m
                return m
            except (OSError, Err) as e:
                self.drop(addr)
                last = e
        raise OSError("no node of the store answers (%s)" % last)

    def owners(self):
        return sorted(set(a for a in (self.map or self.load_map()) if a))

    def call(self, *args, key=None):
        key = key if key is not None else args[1]
        slot = keyslot(key)
        if self.map is None:
            self.load_map()
        addr, asking = self.map[slot], False
        if addr is None:
            # The store may have become a cluster since the map was read.
            self.load_map()
            addr = self.map[slot]
        for _ in range(12):
            if addr is None:
                raise Err("CLUSTERDOWN no node holds slot %d" % slot)
            try:
                c = self.conn(addr)
                if asking:
                    c.call("ASKING")
                return c.call(*args)
            except Err as e:
                word = str(e).split(" ", 1)[0]
                if word == "MOVED":
                    addr, asking = str(e).split()[2], False
                    self.map[slot] = addr
                elif word == "ASK":
                    addr, asking = str(e).split()[2], True
                elif word == "TRYAGAIN":
                    time.sleep(0.05)
                    asking = False
                    addr = self.map[slot]
                else:
                    raise
            except OSError:
                self.drop(addr)
                time.sleep(0.2)
                self.load_map()
                addr = self.map[slot]
        raise Err("too many redirections for %s" % key)

    def each_node(self, *args):
        self.load_map()
        return {a: self.conn(a).call(*args) for a in self.owners()}


def all_visits(cl):
    total = 0
    for addr in cl.owners():
        for k in cl.conn(addr).call("KEYS", "stats:visits*"):
            total += int(cl.call("GET", k) or 0)
    return total
