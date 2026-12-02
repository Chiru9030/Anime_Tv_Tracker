#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/opt/anime-tv-tracker"
sudo mkdir -p "$APP_DIR/data"
sudo cp -r backend frontend .env.example "$APP_DIR/"
cd "$APP_DIR/backend"
npm ci --omit=dev
cd "$APP_DIR/frontend"
npm ci && npm run build

if [ ! -f "$APP_DIR/backend/.env" ]; then
  cp "$APP_DIR/.env.example" "$APP_DIR/backend/.env"
  echo "JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")" >> "$APP_DIR/backend/.env"
fi

sudo tee /etc/systemd/system/anime-tracker.service >/dev/null <<'EOF'
[Unit]
Description=Anime TV Tracker API & React SPA
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/anime-tv-tracker/backend
EnvironmentFile=/opt/anime-tv-tracker/backend/.env
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now anime-tracker.service
