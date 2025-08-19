# 🏠 Homelab Dashboard

A real-time dashboard for monitoring your Unraid server and homelab infrastructure.

## Features

- **System Monitoring**: Real-time uptime, memory usage, and system load
- **Docker Container Status**: Monitor running containers and their status
- **Network Information**: Connected devices and interface status
- **Responsive Design**: Works on desktop and mobile devices
- **Auto-refresh**: Updates data every 30 seconds

## Quick Start

### 1. Set up environment variables

```bash
# Copy the example file
cp .env.example .env

# Edit with your Unraid credentials
nano .env
```

Add your Unraid root password:
```
UNRAID_PASSWORD=your_actual_password
```

### 2. Deploy with Docker Compose

```bash
# Build and start the services
docker-compose up -d

# View logs
docker-compose logs -f
```

The dashboard will be available at:
- **Web Interface**: http://your-server-ip:8080
- **API Health Check**: http://your-server-ip:8080/health

### 3. Development Setup

For local development:

```bash
# Install backend dependencies
cd backend
npm install

# Start the API server
npm run dev

# Serve frontend (in another terminal)
cd ../frontend
python3 -m http.server 3000
# or use: npx serve . -l 3000
```

## Configuration

### Unraid Server Settings

The system connects to your Unraid server via SSH. Ensure:

1. SSH is enabled on your Unraid server (Settings → SSH)
2. Root login is allowed (or create a dedicated user)
3. Your Unraid server is accessible at `10.0.0.27:22`

### Custom Configuration

Edit `backend/.env` or docker-compose environment variables:

```bash
UNRAID_HOST=10.0.0.27        # Your Unraid server IP
UNRAID_SSH_PORT=22           # SSH port (default: 22)
UNRAID_USERNAME=root         # SSH username
UNRAID_PASSWORD=password     # SSH password
PORT=3001                    # API server port
```

## API Endpoints

- `GET /health` - Health check
- `GET /api/system` - System information (uptime, memory, load)
- `GET /api/docker` - Docker container status
- `GET /api/network` - Network information

## Troubleshooting

### Connection Issues

1. **SSH Connection Failed**
   - Verify Unraid SSH is enabled
   - Check IP address and credentials
   - Test SSH manually: `ssh root@10.0.0.27`

2. **Docker Containers Not Found**
   - Ensure Docker is running on Unraid
   - Check if containers are accessible via SSH

3. **API Not Responding**
   - Check backend logs: `docker-compose logs homelab-dashboard-api`
   - Verify network connectivity

### View Container Logs

```bash
# API backend logs
docker-compose logs -f homelab-dashboard-api

# Web server logs  
docker-compose logs -f homelab-dashboard-web

# All services
docker-compose logs -f
```

## Security Notes

- Store SSH credentials securely using Docker secrets or environment variables
- Consider using SSH key authentication instead of passwords
- Run behind a reverse proxy (Traefik, nginx) for external access
- Enable firewall rules to restrict access to necessary ports

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Nginx Proxy    │    │   Node.js API   │
│   (Static HTML) │◄──►│   (Port 8080)    │◄──►│   (Port 3001)   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                                         │
                                                         ▼
                                               ┌─────────────────┐
                                               │  Unraid Server  │
                                               │  (SSH Commands) │
                                               └─────────────────┘
```