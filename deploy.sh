#!/bin/bash

# Deploy homelab-dashboard: sync files and rebuild containers
# Usage: ./deploy.sh

LOCAL_DIR="/Users/charlesrose/Development/homelab-dashboard/"
REMOTE_USER="root"
REMOTE_HOST="unraid"
REMOTE_DIR="/mnt/rocket/development/homelab-dashboard/"

echo "🔄 Syncing files to Unraid..."

# Create remote directory if it doesn't exist
ssh $REMOTE_USER@$REMOTE_HOST "mkdir -p $REMOTE_DIR"

# Sync files
rsync -avz --delete \
  --exclude='.DS_Store' \
  --exclude='node_modules/' \
  --exclude='.git/' \
  --progress \
  "$LOCAL_DIR" \
  "$REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR"

echo "✅ Files synced!"
echo "🐳 Rebuilding containers on Unraid..."

# Deploy on remote server
ssh $REMOTE_USER@$REMOTE_HOST "cd $REMOTE_DIR && docker-compose down && docker-compose up --build -d"

echo "🚀 Deployment complete!"
echo "📊 Dashboard: http://unraid:8081"
echo "🔍 API Health: http://unraid:3002/health"