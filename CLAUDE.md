# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Structure

This is a homelab dashboard project with a full-stack architecture:

```
homelab-dashboard/
├── frontend/           # Static web application
│   ├── index.html     # Main dashboard page
│   ├── script.js      # Client-side JavaScript with API integration
│   └── style.css      # Styling and responsive design
├── backend/           # Node.js API server
│   ├── server.js      # Express server with SSH-based data fetching
│   ├── package.json   # Node.js dependencies
│   ├── Dockerfile     # Container configuration
│   └── .env.example   # Environment configuration template
├── docker/            # Deployment configuration
│   └── nginx.conf     # Nginx proxy configuration
├── docker-compose.yml # Multi-container deployment
└── README.md          # Deployment and setup guide
```

## Architecture Overview

**Full-Stack Architecture**: Real-time homelab dashboard with Node.js backend that fetches live data from Unraid server via SSH.

**Backend Architecture**:
- Node.js Express server (`backend/server.js`)
- SSH-based data collection using `node-ssh` library
- RESTful API endpoints for system, Docker, and network data
- Connection pooling and error handling for SSH connections
- Docker containerization with health checks

**Frontend Architecture**:
- Pure HTML5/CSS3/JavaScript (no frameworks or build tools)
- Responsive CSS Grid layout for service status cards
- Fetch API for consuming backend REST endpoints
- Real-time data updates every 30 seconds
- Service cards for: Unraid Server, AdGuard DNS, Docker Containers, Network status

**Key Components**:
- `backend/server.js:20-35`: SSH connection management and command execution
- `backend/server.js:40-85`: System info endpoint with uptime/memory/load parsing
- `backend/server.js:87-105`: Docker container status endpoint
- `backend/server.js:107-125`: Network information endpoint
- `frontend/script.js:12-43`: API data fetching functions
- `frontend/script.js:46-129`: Real data integration and DOM updates
- `docker-compose.yml`: Multi-container deployment with nginx proxy

## Development Workflow

**Backend Development**:
```bash
cd backend
npm install
npm run dev  # Uses nodemon for auto-reload
```

**Frontend Development**:
```bash
cd frontend
python3 -m http.server 3000  # or npx serve . -l 3000
```

**Production Deployment**:
```bash
# Set up environment
cp .env.example .env
# Edit .env with Unraid credentials

# Deploy with Docker
docker-compose up -d

# Access dashboard at http://localhost:8080
```

**Testing API Endpoints**:
- Health check: `GET /health`
- System info: `GET /api/system`
- Docker status: `GET /api/docker`  
- Network info: `GET /api/network`

## SSH Requirements

The backend requires SSH access to the Unraid server (10.0.0.27:22) with root credentials. Key commands used:
- `uptime` - System uptime and load
- `cat /proc/meminfo` - Memory usage
- `df -h /` - Disk usage
- `docker ps` - Container status
- `arp -a | wc -l` - Connected device count