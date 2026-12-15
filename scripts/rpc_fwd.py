#!/usr/bin/env python3
"""Local forwarder: stellar CLI (no env-proxy support) -> public testnet RPC
via curl (honors *_proxy env vars)."""
import subprocess, sys
from http.server import BaseHTTPRequestHandler, HTTPServer

UPSTREAM = sys.argv[1] if len(sys.argv) > 1 else "https://soroban-rpc.testnet.stellar.gateway.fm"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 18080

class H(BaseHTTPRequestHandler):
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        data, code = b'{"error":"forwarder failed"}', 502
        for _ in range(3):
            p = subprocess.run(
                ["curl", "-s", "--max-time", "60", "-w", "\n%{http_code}",
                 "-X", "POST", UPSTREAM, "-H", "Content-Type: application/json",
                 "--data-binary", "@-"],
                input=body, capture_output=True)
            if p.returncode == 0 and p.stdout:
                raw, _, code_s = p.stdout.rpartition(b"\n")
                data, code = raw, int(code_s or 502)
                break
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def log_message(self, *a):
        pass

HTTPServer(("127.0.0.1", PORT), H).serve_forever()
