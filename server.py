#!/usr/bin/env python3
"""
Simple HTTP Server for Notion Clone
Run: python server.py
Access: http://localhost:8000
"""

import http.server
import socketserver
import os
import sys

PORT = 8000
os.chdir(os.path.dirname(__file__))

class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()

    def log_message(self, format, *args):
        print(f"[{self.log_date_time_string()}] {format % args}")

try:
    with socketserver.TCPServer(("", PORT), MyHTTPRequestHandler) as httpd:
        print(f"Server running at http://localhost:{PORT}/")
        print("Press Ctrl+C to stop the server")
        httpd.serve_forever()
except KeyboardInterrupt:
    print("\nServer stopped")
    sys.exit(0)
except OSError as e:
    print(f"Error: {e}")
    sys.exit(1)
