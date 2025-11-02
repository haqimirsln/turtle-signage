// Global variables
let nestingChart;
let chartData = [];
let videoPlaylist = [];
let currentVideoIndex = 0;

// Main initialization function
document.addEventListener('DOMContentLoaded', () => {
    initializeDashboard();
    setupEventListeners();
});

// Initialize dashboard components
async function initializeDashboard() {
    try {
        showLoading();
        await Promise.all([
            loadSummaryData(),
            loadChartData(),
            loadStatistics(),
            loadVideosFromDatabase(),
            loadWeatherData()
        ]);
        hideLoading();
        initializeVideoPlayer();
    } catch (error) {
        console.error('Error initializing dashboard:', error);
        showError('Failed to load dashboard data. Please refresh the page.');
        hideLoading();
    }
}

// Setup event listeners
function setupEventListeners() {
    // Auto-refresh every 5 minutes for data updates
    setInterval(refreshData, 5 * 60 * 1000);
    
    // Refresh weather every 10 minutes
    setInterval(loadWeatherData, 10 * 60 * 1000);
    
    // Handle window resize for chart responsiveness
    window.addEventListener('resize', () => {
        if (nestingChart) {
            nestingChart.resize();
        }
    });
}

// Load videos from database
async function loadVideosFromDatabase() {
    try {
        const response = await fetch('/api/videos');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const videos = await response.json();
        
        // Convert database format to playlist format
        videoPlaylist = videos.map(video => ({
            src: `videos/${video.filename}`,
            title: video.caption || video.title
        }));
        
        console.log(`Loaded ${videoPlaylist.length} videos from database:`, videoPlaylist);
    } catch (error) {
        console.error('Error loading videos:', error);
        // Fallback to empty playlist if database fails
        videoPlaylist = [];
    }
}

// Load weather data for Chagar Hutang with more details
async function loadWeatherData() {
    try {
        // Chagar Hutang, Terengganu coordinates
        const lat = 5.3833;
        const lon = 103.1333;
        
        // Using Open-Meteo API with more parameters
        const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m&timezone=Asia/Kuala_Lumpur`
        );
        
        if (!response.ok) {
            throw new Error('Weather API request failed');
        }
        
        const data = await response.json();
        updateWeatherDisplay(data.current, data.current_units);
        
    } catch (error) {
        console.error('Error loading weather data:', error);
        // Show fallback weather info
        document.getElementById('weatherTemp').textContent = '--°C';
        document.getElementById('weatherHumidity').textContent = '--%';
        document.getElementById('weatherWind').textContent = '-- km/h';
        document.getElementById('weatherIcon').textContent = '🌡️';
    }
}

// Update weather display with detailed information
function updateWeatherDisplay(weather, units) {
    const tempElement = document.getElementById('weatherTemp');
    const humidityElement = document.getElementById('weatherHumidity');
    const windElement = document.getElementById('weatherWind');
    const iconElement = document.getElementById('weatherIcon');
    
    if (!weather) return;
    
    // Update temperature
    const temp = Math.round(weather.temperature_2m);
    if (tempElement) {
        tempElement.textContent = `${temp}°C`;
    }
    
    // Update humidity
    const humidity = Math.round(weather.relative_humidity_2m);
    if (humidityElement) {
        humidityElement.textContent = `${humidity}%`;
    }
    
    // Update wind speed
    const windSpeed = Math.round(weather.wind_speed_10m);
    if (windElement) {
        windElement.textContent = `${windSpeed} km/h`;
    }
    
    // Get weather condition and icon based on WMO Weather interpretation codes
    const weatherCode = weather.weather_code;
    const cloudCover = weather.cloud_cover;
    const precipitation = weather.precipitation;
    
    let icon = '🌤️';
    
    // Detailed weather code interpretation
    if (weatherCode === 0) {
        icon = cloudCover < 20 ? '☀️' : '🌤️';
    } else if (weatherCode === 1) {
        icon = '🌤️';
    } else if (weatherCode === 2) {
        icon = '⛅';
    } else if (weatherCode === 3) {
        icon = '☁️';
    } else if (weatherCode === 45 || weatherCode === 48) {
        icon = '🌫️';
    } else if (weatherCode === 51 || weatherCode === 53 || weatherCode === 55) {
        icon = '🌦️';
    } else if (weatherCode === 56 || weatherCode === 57) {
        icon = '🌧️';
    } else if (weatherCode === 61 || weatherCode === 63 || weatherCode === 65) {
        icon = precipitation > 5 ? '🌧️' : '🌦️';
    } else if (weatherCode === 66 || weatherCode === 67) {
        icon = '🌧️';
    } else if (weatherCode === 71 || weatherCode === 73 || weatherCode === 75) {
        icon = '❄️';
    } else if (weatherCode === 77) {
        icon = '🌨️';
    } else if (weatherCode === 80 || weatherCode === 81 || weatherCode === 82) {
        icon = '🌧️';
    } else if (weatherCode === 85 || weatherCode === 86) {
        icon = '🌨️';
    } else if (weatherCode === 95) {
        icon = '⛈️';
    } else if (weatherCode === 96 || weatherCode === 99) {
        icon = '⛈️';
    }
    
    if (iconElement) {
        iconElement.textContent = icon;
    }
    
    console.log(`Weather updated: ${temp}°C, ${humidity}% humidity, ${windSpeed} km/h wind`);
}

// Initialize video player
function initializeVideoPlayer() {
    const video = document.getElementById('mainVideo');
    const totalVideosSpan = document.getElementById('total-videos');
    
    if (!video) {
        console.error('Video element not found');
        return;
    }
    
    if (videoPlaylist.length === 0) {
        console.warn('No videos configured');
        if (totalVideosSpan) totalVideosSpan.textContent = '0';
        const titleSpan = document.getElementById('current-video-title');
        if (titleSpan) titleSpan.textContent = 'No videos available';
        return;
    }
    
    // IMPORTANT: Remove the loop attribute so videos don't loop
    video.removeAttribute('loop');
    
    // Set total videos
    if (totalVideosSpan) {
        totalVideosSpan.textContent = videoPlaylist.length;
    }
    
    // Load first video
    loadVideo(0);
    
    // Setup video ended event to play next video
    video.addEventListener('ended', playNextVideo);
    
    // Setup error handling
    video.addEventListener('error', (e) => {
        console.error('Video error:', e);
        console.log('Failed video:', videoPlaylist[currentVideoIndex]);
        // Try next video on error
        setTimeout(playNextVideo, 2000);
    });
    
    // Start playing
    video.play().catch(err => {
        console.log('Autoplay prevented:', err);
        // Try again after a short delay
        setTimeout(() => video.play(), 1000);
    });
}

// Load specific video
function loadVideo(index) {
    const video = document.getElementById('mainVideo');
    const currentIndexSpan = document.getElementById('current-video-index');
    const titleSpan = document.getElementById('current-video-title');
    
    if (videoPlaylist.length === 0) {
        console.warn('No videos in playlist');
        return;
    }
    
    if (index >= videoPlaylist.length) {
        index = 0; // Loop back to first video
    }
    
    currentVideoIndex = index;
    const currentVideo = videoPlaylist[index];
    
    console.log(`Loading video ${index + 1}/${videoPlaylist.length}:`, currentVideo.title);
    
    // Update video source
    video.src = currentVideo.src;
    
    // Update UI
    if (currentIndexSpan) {
        currentIndexSpan.textContent = index + 1;
    }
    if (titleSpan) {
        titleSpan.textContent = currentVideo.title;
    }
    
    // Load and play
    video.load();
    video.play().catch(err => {
        console.error('Error playing video:', err);
    });
}

// Play next video in playlist
function playNextVideo() {
    if (videoPlaylist.length === 0) return;
    
    currentVideoIndex = (currentVideoIndex + 1) % videoPlaylist.length;
    console.log(`Moving to next video: ${currentVideoIndex + 1}/${videoPlaylist.length}`);
    loadVideo(currentVideoIndex);
}

// Load summary data for turtle cards
async function loadSummaryData() {
    try {
        const response = await fetch('/api/summary');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        updateSummaryCards(data);
    } catch (error) {
        console.error('Error loading summary data:', error);
        showError('Failed to load summary data');
    }
}

// Update summary cards with data
function updateSummaryCards(data) {
    // Initialize default values
    let greenData = { total_nesting: 0, total_eggs: 0 };
    let hawksbillData = { total_nesting: 0, total_eggs: 0 };
    
    // Process the data
    data.forEach(item => {
        if (item.species === 'Green Turtle') {
            greenData = item;
        } else if (item.species === 'Hawksbill Turtle') {
            hawksbillData = item;
        }
    });
    
    // Update Green Turtle section
    const greenNesting = document.getElementById('green-nesting');
    const greenEggs = document.getElementById('green-eggs');
    if (greenNesting) greenNesting.textContent = formatNumber(greenData.total_nesting);
    if (greenEggs) greenEggs.textContent = formatNumber(greenData.total_eggs);
    
    // Update Hawksbill Turtle section
    const hawksbillNesting = document.getElementById('hawksbill-nesting');
    const hawksbillEggs = document.getElementById('hawksbill-eggs');
    if (hawksbillNesting) hawksbillNesting.textContent = formatNumber(hawksbillData.total_nesting);
    if (hawksbillEggs) hawksbillEggs.textContent = formatNumber(hawksbillData.total_eggs);
    
    // Add animation effect for digital signage
    animateCounters();
}

// Load and display chart data
async function loadChartData() {
    try {
        const response = await fetch('/api/yearly-data');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        chartData = data;
        createChart(data);
    } catch (error) {
        console.error('Error loading chart data:', error);
        showError('Failed to load chart data');
    }
}

// Create the nesting chart optimized for digital signage
function createChart(data) {
    const ctx = document.getElementById('nestingChart');
    if (!ctx) {
        console.error('Chart canvas not found');
        return;
    }
    
    // Destroy existing chart if it exists
    if (nestingChart) {
        nestingChart.destroy();
    }
    
    // Prepare data for chart
    const labels = data.map(item => item.year.toString());
    const nestingData = data.map(item => parseInt(item.total_nesting) || 0);
    
    // Find max value for gradient scaling
    const maxValue = Math.max(...nestingData);
    
    // Create dynamic gradient colors based on value
    const backgroundColors = nestingData.map((value, index) => {
        const canvas = document.createElement('canvas');
        const tempCtx = canvas.getContext('2d');
        const gradient = tempCtx.createLinearGradient(0, 0, 0, 400);
        
        // Color intensity based on value
        const intensity = value / maxValue;
        if (intensity > 0.7) {
            // High values - Green gradient
            gradient.addColorStop(0, 'rgba(46, 204, 113, 0.95)');
            gradient.addColorStop(1, 'rgba(39, 174, 96, 0.5)');
        } else if (intensity > 0.4) {
            // Medium values - Blue gradient
            gradient.addColorStop(0, 'rgba(52, 152, 219, 0.95)');
            gradient.addColorStop(1, 'rgba(41, 128, 185, 0.5)');
        } else {
            // Low values - Orange gradient
            gradient.addColorStop(0, 'rgba(230, 126, 34, 0.95)');
            gradient.addColorStop(1, 'rgba(211, 84, 0, 0.5)');
        }
        
        return gradient;
    });
    
    // Border colors based on intensity
    const borderColors = nestingData.map(value => {
        const intensity = value / maxValue;
        if (intensity > 0.7) return 'rgba(39, 174, 96, 1)';
        if (intensity > 0.4) return 'rgba(52, 152, 219, 1)';
        return 'rgba(230, 126, 34, 1)';
    });
    
    nestingChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Total Nestings',
                data: nestingData,
                backgroundColor: backgroundColors,
                borderColor: borderColors,
                borderWidth: 2,
                borderRadius: 8,
                borderSkipped: false,
                hoverBackgroundColor: backgroundColors.map(c => c),
                hoverBorderWidth: 3,
                hoverBorderColor: borderColors
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: {
                    top: 20,
                    bottom: 10
                }
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    enabled: true,
                    backgroundColor: 'rgba(44, 62, 80, 0.95)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    titleFont: {
                        size: 14,
                        weight: 'bold'
                    },
                    bodyFont: {
                        size: 13
                    },
                    padding: 12,
                    cornerRadius: 8,
                    displayColors: false,
                    callbacks: {
                        title: function(context) {
                            return 'Year ' + context[0].label;
                        },
                        label: function(context) {
                            return formatNumber(context.parsed.y) + ' nestings';
                        }
                    }
                },
                datalabels: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(149, 165, 166, 0.2)',
                        lineWidth: 1,
                        drawBorder: false
                    },
                    border: {
                        display: false
                    },
                    ticks: {
                        font: {
                            size: 13,
                            weight: '600'
                        },
                        color: '#34495e',
                        padding: 8,
                        callback: function(value) {
                            if (value >= 1000) {
                                return (value / 1000).toFixed(1) + 'k';
                            }
                            return formatNumber(value);
                        }
                    },
                    title: {
                        display: true,
                        text: '🐢 Number of Nestings',
                        font: {
                            size: 15,
                            weight: 'bold'
                        },
                        color: '#2c3e50',
                        padding: { top: 10, bottom: 10 }
                    }
                },
                x: {
                    grid: {
                        display: false,
                        drawBorder: false
                    },
                    border: {
                        display: false
                    },
                    ticks: {
                        font: {
                            size: 12,
                            weight: '600'
                        },
                        color: '#34495e',
                        maxRotation: 45,
                        minRotation: 0,
                        padding: 8
                    },
                    title: {
                        display: true,
                        text: '📅 Year',
                        font: {
                            size: 15,
                            weight: 'bold'
                        },
                        color: '#2c3e50',
                        padding: { top: 10, bottom: 5 }
                    }
                }
            },
            animation: {
                duration: 2000,
                easing: 'easeInOutQuart',
                onComplete: function() {
                    const chart = this;
                    const ctx = chart.ctx;
                    
                    ctx.font = 'bold 11px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'bottom';
                    
                    chart.data.datasets.forEach(function(dataset, i) {
                        const meta = chart.getDatasetMeta(i);
                        meta.data.forEach(function(bar, index) {
                            const data = dataset.data[index];
                            if (data > 0) {
                                const intensity = data / maxValue;
                                ctx.fillStyle = intensity > 0.7 ? '#27ae60' : 
                                               intensity > 0.4 ? '#3498db' : '#e67e22';
                                
                                let displayValue = data >= 1000 ? 
                                    (data / 1000).toFixed(1) + 'k' : 
                                    formatNumber(data);
                                
                                ctx.fillText(displayValue, bar.x, bar.y - 5);
                            }
                        });
                    });
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
}

// Load and display statistics
async function loadStatistics() {
    try {
        const [summaryResponse, yearlyResponse] = await Promise.all([
            fetch('/api/summary'),
            fetch('/api/yearly-data')
        ]);
        
        if (!summaryResponse.ok || !yearlyResponse.ok) {
            throw new Error('Failed to fetch statistics data');
        }
        
        const summaryData = await summaryResponse.json();
        const yearlyData = await yearlyResponse.json();
        
        updateStatistics(summaryData, yearlyData);
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

// Update statistics display
function updateStatistics(summaryData, yearlyData) {
    const totalYears = yearlyData.length;
    const totalNesting = yearlyData.reduce((sum, item) => sum + parseInt(item.total_nesting), 0);
    
    const peakYear = yearlyData.reduce((max, item) => {
        return parseInt(item.total_nesting) > parseInt(max.total_nesting) ? item : max;
    }, yearlyData[0] || { year: '-', total_nesting: 0 });
    
    const firstYear = yearlyData.length > 0 ? Math.min(...yearlyData.map(d => d.year)) : '-';
    
    updateElement('total-years', totalYears);
    updateElement('peak-year', peakYear.year);
    updateElement('total-nesting', formatNumber(totalNesting));
    updateElement('since-year', `Since ${firstYear}`);
}

function updateElement(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value;
    }
}

function formatNumber(num) {
    if (num === null || num === undefined || isNaN(num)) {
        return '0';
    }
    return parseInt(num).toLocaleString();
}

function showLoading() {
    const loading = document.getElementById('loading');
    const content = document.getElementById('content');
    if (loading) loading.style.display = 'flex';
    if (content) content.style.display = 'none';
}

function hideLoading() {
    const loading = document.getElementById('loading');
    const content = document.getElementById('content');
    if (loading) loading.style.display = 'none';
    if (content) content.style.display = 'flex';
}

function showError(message) {
    console.error(message);
    
    let errorDiv = document.getElementById('error-overlay');
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.id = 'error-overlay';
        errorDiv.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(231, 76, 60, 0.9);
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 2rem;
            font-weight: bold;
            z-index: 9999;
            text-align: center;
            padding: 2rem;
        `;
        document.body.appendChild(errorDiv);
    }
    errorDiv.innerHTML = `
        <div>
            <div style="font-size: 4rem; margin-bottom: 1rem;">⚠️</div>
            <div>Connection Error</div>
            <div style="font-size: 1rem; margin-top: 1rem; opacity: 0.8;">
                The page will automatically refresh in 30 seconds
            </div>
        </div>
    `;
    errorDiv.style.display = 'flex';
    
    setTimeout(() => {
        window.location.reload();
    }, 30000);
}

async function refreshData() {
    try {
        await Promise.all([
            loadSummaryData(),
            loadChartData(),
            loadStatistics(),
            loadVideosFromDatabase(),
            loadWeatherData()
        ]);
        console.log('Data refreshed successfully at', new Date().toLocaleTimeString());
    } catch (error) {
        console.error('Error refreshing data:', error);
    }
}

function animateCounters() {
    const counters = document.querySelectorAll('#green-nesting, #green-eggs, #hawksbill-nesting, #hawksbill-eggs');
    
    counters.forEach(counter => {
        const target = parseInt(counter.textContent.replace(/,/g, ''));
        if (target === 0) return;
        
        let current = 0;
        const increment = target / 60;
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                current = target;
                clearInterval(timer);
            }
            counter.textContent = formatNumber(Math.floor(current));
        }, 25);
    });
}

function enterFullscreen() {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
        elem.requestFullscreen();
    } else if (elem.webkitRequestFullscreen) {
        elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) {
        elem.msRequestFullscreen();
    }
}

document.addEventListener('keydown', (event) => {
    if (event.key === 'F11' || (event.key === 'f' && event.ctrlKey)) {
        event.preventDefault();
        enterFullscreen();
    }
    
    if (event.key === 'r' && event.ctrlKey) {
        event.preventDefault();
        refreshData();
    }
    
    if (event.key === 'ArrowRight') {
        playNextVideo();
    }
    
    if (event.key === 'ArrowLeft') {
        if (videoPlaylist.length > 0) {
            currentVideoIndex = (currentVideoIndex - 1 + videoPlaylist.length) % videoPlaylist.length;
            loadVideo(currentVideoIndex);
        }
    }
});

document.addEventListener('contextmenu', (event) => {
    event.preventDefault();
});

document.addEventListener('selectstart', (event) => {
    event.preventDefault();
});

window.addEventListener('online', () => {
    console.log('Connection restored');
    const errorOverlay = document.getElementById('error-overlay');
    if (errorOverlay) {
        errorOverlay.remove();
    }
    refreshData();
});

window.addEventListener('offline', () => {
    console.log('Connection lost');
    showError('No Internet Connection');
});