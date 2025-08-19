// API Configuration - use relative URLs when served through nginx, fallback to direct API for development
const API_BASE_URL = window.location.hostname === 'localhost' && window.location.port === '3000' 
    ? 'http://localhost:3002/api'  // Direct API access for development
    : '/api';  // Proxied through nginx for production

// Update the last updated timestamp
function updateTimestamp() {
    const now = new Date();
    const timeString = now.toLocaleTimeString();
    document.getElementById('lastUpdate').textContent = timeString;
}

// Fetch real data from API
async function fetchSystemData() {
    try {
        const response = await fetch(`${API_BASE_URL}/system`);
        if (!response.ok) throw new Error('Failed to fetch system data');
        return await response.json();
    } catch (error) {
        console.error('System data error:', error);
        return null;
    }
}

async function fetchDockerData() {
    try {
        const response = await fetch(`${API_BASE_URL}/docker`);
        if (!response.ok) throw new Error('Failed to fetch Docker data');
        return await response.json();
    } catch (error) {
        console.error('Docker data error:', error);
        return null;
    }
}

async function fetchNetworkData() {
    try {
        const response = await fetch(`${API_BASE_URL}/network`);
        if (!response.ok) throw new Error('Failed to fetch network data');
        return await response.json();
    } catch (error) {
        console.error('Network data error:', error);
        return null;
    }
}

// Update dashboard with real data
async function updateDashboardData() {
    try {
        // Show loading state
        const cards = document.querySelectorAll('.card .status');
        cards.forEach(status => {
            status.textContent = 'Loading...';
            status.className = 'status';
        });

        // Fetch all data in parallel
        const [systemData, dockerData, networkData] = await Promise.all([
            fetchSystemData(),
            fetchDockerData(),
            fetchNetworkData()
        ]);

        // Update Unraid Server card
        const unraidCard = document.querySelectorAll('.card')[0];
        const unraidStatus = unraidCard.querySelector('.status');
        const unraidInfo = unraidCard.querySelector('p');
        
        if (systemData) {
            unraidStatus.textContent = 'Online';
            unraidStatus.className = 'status online';
            unraidInfo.innerHTML = `Uptime: ${systemData.uptime}<br>Memory: ${systemData.memory.percentage}<br>Load: ${systemData.load['1min']}`;
        } else {
            unraidStatus.textContent = 'Offline';
            unraidStatus.className = 'status offline';
            unraidInfo.textContent = 'Unable to fetch system data';
        }

        // Update Docker containers card (replacing Plex)
        const dockerCard = document.querySelectorAll('.card')[2];
        const dockerStatus = dockerCard.querySelector('.status');
        const dockerInfo = dockerCard.querySelector('p');
        dockerCard.querySelector('h3').textContent = '🐳 Docker Containers';
        
        if (dockerData) {
            dockerStatus.textContent = 'Running';
            dockerStatus.className = 'status online';
            dockerInfo.textContent = `Running: ${dockerData.running}/${dockerData.total} containers`;
        } else {
            dockerStatus.textContent = 'Unknown';
            dockerStatus.className = 'status warning';
            dockerInfo.textContent = 'Unable to fetch Docker data';
        }

        // Update Network card
        const networkCard = document.querySelectorAll('.card')[3];
        const networkStatus = networkCard.querySelector('.status');
        const networkInfo = networkCard.querySelector('p');
        
        if (networkData) {
            networkStatus.textContent = networkData.status === 'healthy' ? 'Healthy' : 'Warning';
            networkStatus.className = `status ${networkData.status === 'healthy' ? 'online' : 'warning'}`;
            networkInfo.innerHTML = `Connected devices: ${networkData.connectedDevices}<br>Interface: ${networkData.primaryInterface}`;
        } else {
            networkStatus.textContent = 'Unknown';
            networkStatus.className = 'status warning';
            networkInfo.textContent = 'Unable to fetch network data';
        }

        // Keep AdGuard as simulated for now (could be replaced with Pi-hole API later)
        const adguardCard = document.querySelectorAll('.card')[1];
        const adguardInfo = adguardCard.querySelector('p');
        const blockedAds = Math.floor(Math.random() * 500) + 1000;
        adguardInfo.textContent = `Blocked today: ${blockedAds.toLocaleString()} ads`;

        updateTimestamp();
        console.log('📊 Dashboard data updated successfully');

    } catch (error) {
        console.error('Failed to update dashboard:', error);
        
        // Show error state
        const cards = document.querySelectorAll('.card .status');
        cards.forEach(status => {
            if (status.textContent === 'Loading...') {
                status.textContent = 'Error';
                status.className = 'status offline';
            }
        });
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    // Initial data load
    updateDashboardData();
    
    // Update data every 30 seconds
    setInterval(updateDashboardData, 30000);
    
    console.log('🏠 Home Lab Dashboard loaded with real-time data!');
    
    // Add click handlers for interactivity
    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('click', function() {
            console.log('Card clicked:', this.querySelector('h3').textContent);
            // Force refresh data for clicked card
            updateDashboardData();
        });
    });
});
