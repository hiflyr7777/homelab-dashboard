#!/bin/bash

# Sync homelab-dashboard from Mac to Unraid server
# Usage: ./sync.sh

LOCAL_DIR="/Users/charlesrose/Development/homelab-dashboard/"
REMOTE_USER="root"
REMOTE_HOST="unraid"
REMOTE_DIR="/mnt/rocket/development/homelab-dashboard/"

echo "🔄 Syncing homelab-dashboard to Unraid server..."

# Create remote directory if it doesn't exist
ssh $REMOTE_USER@$REMOTE_HOST "mkdir -p $REMOTE_DIR"

# Sync files with rsync (excludes .DS_Store and other Mac files)
rsync -avz --delete \
  --exclude='.DS_Store' \
  --exclude='node_modules/' \
  --exclude='.git/' \
  --progress \
  "$LOCAL_DIR" \
  "$REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR"

echo "✅ Sync complete!"
echo "📁 Files are now at: $REMOTE_HOST:$REMOTE_DIR"
echo ""
echo "🚀 To deploy on Unraid:"
echo "   ssh $REMOTE_USER@$REMOTE_HOST"
echo "   cd $REMOTE_DIR"
echo "   docker-compose down && docker-compose up --build -d"