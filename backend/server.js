const express = require('express');
const cors = require('cors');
const { NodeSSH } = require('node-ssh');
const { exec } = require('child_process');
const util = require('util');
require('dotenv').config();

// Promisify exec for async/await usage
const execAsync = util.promisify(exec);

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json());

// SSH connection configuration
// Since we're using host networking, connect to localhost instead of 10.0.0.27
const sshConfig = {
  host: process.env.UNRAID_HOST || '127.0.0.1',  // Use localhost with host networking
  port: process.env.UNRAID_SSH_PORT || 22,
  username: process.env.UNRAID_USERNAME || 'root',
  password: process.env.UNRAID_PASSWORD,
  // privateKey: process.env.UNRAID_PRIVATE_KEY_PATH ? require('fs').readFileSync(process.env.UNRAID_PRIVATE_KEY_PATH) : undefined
  
  // Auto-accept unknown host keys and configure timeouts
  hostVerifier: () => true,  // Accept any host key (bypass verification)
  readyTimeout: 20000,
  keepaliveInterval: 1000,
  keepaliveCountMax: 3
};

// SSH connection pool
let sshConnection = null;

// Helper function to execute commands (try local first, fallback to SSH)
async function executeCommand(command) {
  // First try local execution since we're using host networking
  try {
    console.log(`🖥️ Executing local command: ${command}`);
    const { stdout, stderr } = await execAsync(command);
    if (stderr && stderr.trim()) {
      console.warn(`Command warning: ${stderr.trim()}`);
    }
    return stdout.trim();
  } catch (localError) {
    console.log(`❌ Local command failed: ${localError.message}`);
    console.log(`🔐 Falling back to SSH for: ${command}`);
    
    // Fallback to SSH
    try {
      if (!sshConnection) {
        console.log(`🔐 Attempting SSH connection to ${sshConfig.host}:${sshConfig.port} as ${sshConfig.username}`);
        sshConnection = new NodeSSH();
        await sshConnection.connect(sshConfig);
        console.log('✅ SSH connection successful!');
      }
      
      const result = await sshConnection.execCommand(command);
      if (result.code !== 0) {
        throw new Error(`Command failed: ${result.stderr}`);
      }
      return result.stdout.trim();
    } catch (sshError) {
      console.error(`SSH command error: ${sshError.message}`);
      // Reset connection on error
      if (sshConnection) {
        sshConnection.dispose();
        sshConnection = null;
      }
      throw sshError;
    }
  }
}

// Helper function to parse uptime
function parseUptime(uptimeStr) {
  const match = uptimeStr.match(/up\s+(.+?),/);
  if (!match) return 'Unknown';
  return match[1].trim();
}

// Helper function to parse memory info
function parseMemInfo(memStr) {
  const lines = memStr.split('\n');
  const memInfo = {};
  
  lines.forEach(line => {
    const [key, value] = line.split(':').map(s => s.trim());
    if (key && value) {
      memInfo[key] = parseInt(value.replace(/\s*kB$/, '')) * 1024; // Convert to bytes
    }
  });
  
  return {
    total: memInfo.MemTotal || 0,
    available: memInfo.MemAvailable || 0,
    used: (memInfo.MemTotal || 0) - (memInfo.MemAvailable || 0),
    percentage: memInfo.MemTotal ? Math.round(((memInfo.MemTotal - memInfo.MemAvailable) / memInfo.MemTotal) * 100) : 0
  };
}

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// System information
app.get('/api/system', async (req, res) => {
  try {
    const [uptime, loadavg, meminfo, diskUsage] = await Promise.all([
      executeCommand('uptime'),
      executeCommand('cat /proc/loadavg'),
      executeCommand('cat /proc/meminfo | head -10'),
      executeCommand('df -h / | tail -1')
    ]);

    // Parse load average
    const loadParts = loadavg.split(' ');
    const load1min = parseFloat(loadParts[0]) || 0;
    const load5min = parseFloat(loadParts[1]) || 0;
    const load15min = parseFloat(loadParts[2]) || 0;

    // Parse memory
    const memory = parseMemInfo(meminfo);

    // Parse disk usage
    const diskParts = diskUsage.split(/\s+/);
    const diskInfo = {
      filesystem: diskParts[0],
      size: diskParts[1],
      used: diskParts[2],
      available: diskParts[3],
      percentage: diskParts[4]
    };

    res.json({
      uptime: parseUptime(uptime),
      load: {
        '1min': load1min,
        '5min': load5min,
        '15min': load15min
      },
      memory: {
        total: (memory.total / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
        used: (memory.used / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
        available: (memory.available / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
        percentage: memory.percentage + '%'
      },
      disk: diskInfo,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('System info error:', error);
    res.status(500).json({ error: 'Failed to fetch system information' });
  }
});

// Docker containers
app.get('/api/docker', async (req, res) => {
  try {
    const dockerPs = await executeCommand('docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | tail -n +2');
    
    const containers = dockerPs.split('\n').filter(line => line.trim()).map(line => {
      const parts = line.split('\t');
      return {
        name: parts[0]?.trim() || 'Unknown',
        status: parts[1]?.trim() || 'Unknown',
        ports: parts[2]?.trim() || 'None'
      };
    });

    // Get container count
    const totalContainers = await executeCommand('docker ps -a --format "{{.Names}}" | wc -l');
    const runningContainers = containers.length;

    res.json({
      running: runningContainers,
      total: parseInt(totalContainers.trim()) || 0,
      containers: containers,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Docker info error:', error);
    res.status(500).json({ error: 'Failed to fetch Docker information' });
  }
});

// Network information
app.get('/api/network', async (req, res) => {
  try {
    const [arpTable, interfaces] = await Promise.all([
      executeCommand('arp -a | wc -l'),
      executeCommand('ip -4 addr show | grep -E "inet.*brd" | wc -l')
    ]);

    const connectedDevices = parseInt(arpTable.trim()) || 0;
    const activeInterfaces = parseInt(interfaces.trim()) || 0;

    // Get primary interface info
    const primaryInterface = await executeCommand('ip route | grep default | head -1');
    const interfaceMatch = primaryInterface.match(/dev (\w+)/);
    const interfaceName = interfaceMatch ? interfaceMatch[1] : 'unknown';

    res.json({
      connectedDevices: connectedDevices,
      activeInterfaces: activeInterfaces,
      primaryInterface: interfaceName,
      status: connectedDevices > 0 ? 'healthy' : 'warning',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Network info error:', error);
    res.status(500).json({ error: 'Failed to fetch network information' });
  }
});

// Combined dashboard data
app.get('/api/dashboard', async (req, res) => {
  try {
    const [system, docker, network] = await Promise.all([
      fetch(`http://localhost:${PORT}/api/system`).then(r => r.json()).catch(() => null),
      fetch(`http://localhost:${PORT}/api/docker`).then(r => r.json()).catch(() => null),
      fetch(`http://localhost:${PORT}/api/network`).then(r => r.json()).catch(() => null)
    ]);

    res.json({
      system,
      docker,
      network,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    console.error('Dashboard data error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  if (sshConnection) {
    sshConnection.dispose();
  }
  process.exit(0);
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Homelab Dashboard API running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
});