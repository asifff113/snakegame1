// ===== GAME CONFIGURATION =====
const CONFIG = {
    cellSize: 20,
    gridWidth: 30,
    gridHeight: 20,
    speeds: {
        easy: 150,
        normal: 100,
        hard: 70,
        extreme: 40
    },
    colors: {
        snake: '#00ffff',
        snakeHead: '#ff00ff',
        food: '#ff00ff',
        grid: 'rgba(0, 255, 255, 0.1)',
        background: '#0f0f1e',
        powerups: {
            speed: '#ffff00',
            slow: '#00ff00',
            invincible: '#ffd700',
            double: '#ff6600',
            magnet: '#ff0099'
        }
    },
    powerupDuration: 5000
};

// ===== GAME STATE =====
let canvas, ctx;
let snake = [];
let food = null;
let powerups = [];
let obstacles = [];
let particles = [];
let trailParticles = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let gameLoop = null;
let lastUpdateTime = 0;
let moveTimer = 0;
let score = 0;
let level = 1;
let combo = 0;
let comboTimer = null;
let gameStarted = false;
let isPaused = false;
let gameMode = 'classic';
let difficulty = 'normal';
let currentSpeed = CONFIG.speeds.normal;
let activePowerup = null;
let powerupEndTime = 0;
let gameStartTime = 0;
let gameTime = 0;

// Modern features
let screenShake = { x: 0, y: 0, intensity: 0 };
let cameraZoom = 1;
let targetZoom = 1;
let flashEffect = 0;
let freezeFrame = 0;
let snakeInterpolation = 0; // For smooth movement
let lastSnakePositions = [];

// ===== SETTINGS =====
let settings = {
    sound: true,
    particles: true,
    grid: true,
    trails: true
};

// ===== STATISTICS =====
let stats = {
    totalGames: 0,
    totalScore: 0,
    totalFood: 0,
    totalTime: 0,
    highestCombo: 1,
    longestSnake: 3
};

// ===== ACHIEVEMENTS =====
const ACHIEVEMENTS = [
    { id: 'first_meal', name: 'First Meal', desc: 'Eat your first food', icon: '🍎', unlocked: false, check: () => stats.totalFood >= 1 },
    { id: 'speed_demon', name: 'Speed Demon', desc: 'Complete a game on Extreme difficulty', icon: '⚡', unlocked: false },
    { id: 'big_snake', name: 'Big Snake', desc: 'Reach length 20', icon: '🐍', unlocked: false },
    { id: 'century', name: 'Century', desc: 'Score 100 points', icon: '💯', unlocked: false },
    { id: 'combo_master', name: 'Combo Master', desc: 'Achieve a 5x combo', icon: '🔥', unlocked: false },
    { id: 'survivor', name: 'Survivor', desc: 'Survive for 3 minutes', icon: '⏱️', unlocked: false },
    { id: 'arcade_legend', name: 'Arcade Legend', desc: 'Score 200 in Arcade mode', icon: '🎮', unlocked: false },
    { id: 'perfectionist', name: 'Perfectionist', desc: 'Reach level 10', icon: '👑', unlocked: false },
    { id: 'dedicated', name: 'Dedicated Player', desc: 'Play 50 games', icon: '🎯', unlocked: false },
    { id: 'power_user', name: 'Power User', desc: 'Collect 10 power-ups', icon: '💪', unlocked: false }
];

let achievements = [...ACHIEVEMENTS];
let powerupsCollected = 0;

// ===== INITIALIZATION =====
function init() {
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');
    
    // Set canvas size
    canvas.width = CONFIG.cellSize * CONFIG.gridWidth;
    canvas.height = CONFIG.cellSize * CONFIG.gridHeight;
    
    // Load saved data
    loadGameData();
    
    // Update UI
    updateStatisticsDisplay();
    updateAchievementsDisplay();
    
    // Event listeners
    setupEventListeners();
    
    // Check for mobile
    if (window.innerWidth <= 768) {
        document.getElementById('mobile-controls').classList.remove('hidden');
    }
    
    // Start render loop
    render();
}

function setupEventListeners() {
    // Keyboard controls
    document.addEventListener('keydown', handleKeyPress);
    
    // Start button
    document.getElementById('start-btn').addEventListener('click', startGame);
    
    // Restart button
    document.getElementById('restart-btn').addEventListener('click', restartGame);
    
    // Menu buttons
    document.getElementById('menu-btn').addEventListener('click', returnToMenu);
    document.getElementById('pause-menu-btn').addEventListener('click', () => {
        isPaused = false;
        returnToMenu();
    });
    
    // Pause/Resume
    document.getElementById('resume-btn').addEventListener('click', () => {
        isPaused = false;
        document.getElementById('pause-screen').classList.add('hidden');
    });
    
    // Game mode selection
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            gameMode = e.currentTarget.dataset.mode;
        });
    });
    
    // Difficulty selection
    document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            difficulty = e.currentTarget.dataset.speed;
            currentSpeed = CONFIG.speeds[difficulty];
        });
    });
    
    // Modal buttons
    document.getElementById('stats-btn').addEventListener('click', () => {
        document.getElementById('stats-screen').classList.remove('hidden');
    });
    
    document.getElementById('achievements-btn').addEventListener('click', () => {
        document.getElementById('achievements-screen').classList.remove('hidden');
    });
    
    document.getElementById('settings-btn').addEventListener('click', () => {
        document.getElementById('settings-screen').classList.remove('hidden');
    });
    
    // Close buttons
    document.getElementById('close-stats').addEventListener('click', () => {
        document.getElementById('stats-screen').classList.add('hidden');
    });
    
    document.getElementById('close-achievements').addEventListener('click', () => {
        document.getElementById('achievements-screen').classList.add('hidden');
    });
    
    document.getElementById('close-settings').addEventListener('click', () => {
        document.getElementById('settings-screen').classList.add('hidden');
    });
    
    // Settings
    document.getElementById('setting-sound').addEventListener('change', (e) => {
        settings.sound = e.target.checked;
        saveGameData();
    });
    
    document.getElementById('setting-particles').addEventListener('change', (e) => {
        settings.particles = e.target.checked;
        saveGameData();
    });
    
    document.getElementById('setting-grid').addEventListener('change', (e) => {
        settings.grid = e.target.checked;
        saveGameData();
    });
    
    document.getElementById('setting-trails').addEventListener('change', (e) => {
        settings.trails = e.target.checked;
        saveGameData();
    });
    
    document.getElementById('reset-data-btn').addEventListener('click', () => {
        if (confirm('Are you sure you want to reset all data? This cannot be undone!')) {
            resetAllData();
        }
    });
    
    // Mobile controls
    document.querySelectorAll('.dpad-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const dir = e.currentTarget.dataset.dir;
            handleMobileDirection(dir);
        });
    });
    
    document.getElementById('mobile-pause').addEventListener('click', () => {
        if (gameStarted) {
            isPaused = !isPaused;
            document.getElementById('pause-screen').classList.toggle('hidden', !isPaused);
        }
    });
}

function handleKeyPress(e) {
    if (!gameStarted) return;
    
    if (e.code === 'Space') {
        e.preventDefault();
        isPaused = !isPaused;
        document.getElementById('pause-screen').classList.toggle('hidden', !isPaused);
        return;
    }
    
    if (isPaused) return;
    
    switch (e.code) {
        case 'ArrowUp':
        case 'KeyW':
            if (direction.y !== 1) nextDirection = { x: 0, y: -1 };
            break;
        case 'ArrowDown':
        case 'KeyS':
            if (direction.y !== -1) nextDirection = { x: 0, y: 1 };
            break;
        case 'ArrowLeft':
        case 'KeyA':
            if (direction.x !== 1) nextDirection = { x: -1, y: 0 };
            break;
        case 'ArrowRight':
        case 'KeyD':
            if (direction.x !== -1) nextDirection = { x: 1, y: 0 };
            break;
    }
}

function handleMobileDirection(dir) {
    if (!gameStarted || isPaused) return;
    
    switch (dir) {
        case 'up':
            if (direction.y !== 1) nextDirection = { x: 0, y: -1 };
            break;
        case 'down':
            if (direction.y !== -1) nextDirection = { x: 0, y: 1 };
            break;
        case 'left':
            if (direction.x !== 1) nextDirection = { x: -1, y: 0 };
            break;
        case 'right':
            if (direction.x !== -1) nextDirection = { x: 1, y: 0 };
            break;
    }
}

// ===== GAME LOGIC =====
function startGame() {
    document.getElementById('start-screen').style.display = 'none';
    initGame();
}

function initGame() {
    // Reset game state
    snake = [
        { x: 5, y: 10 },
        { x: 4, y: 10 },
        { x: 3, y: 10 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    level = 1;
    combo = 0;
    particles = [];
    trailParticles = [];
    powerups = [];
    obstacles = [];
    activePowerup = null;
    gameStarted = true;
    isPaused = false;
    gameStartTime = Date.now();
    lastUpdateTime = 0; // Will be initialized on first frame
    moveTimer = 0;
    snakeInterpolation = 0;
    lastSnakePositions = [];
    screenShake = { x: 0, y: 0, intensity: 0 };
    cameraZoom = 1;
    targetZoom = 1;
    flashEffect = 0;
    freezeFrame = 0;
    
    // Store initial positions for interpolation
    storeSnakePositions();
    
    // Spawn initial food
    spawnFood();
    
    // Start game loop with requestAnimationFrame for smooth movement
    if (gameLoop) cancelAnimationFrame(gameLoop);
    gameLoop = requestAnimationFrame(smoothGameLoop);
    
    updateUI();
}

function storeSnakePositions() {
    lastSnakePositions = snake.map(segment => ({ ...segment }));
}

// New smooth game loop using requestAnimationFrame
function smoothGameLoop(currentTime) {
    if (!gameStarted) {
        return;
    }
    
    // Initialize lastUpdateTime on first frame
    if (lastUpdateTime === 0) {
        lastUpdateTime = currentTime;
        gameLoop = requestAnimationFrame(smoothGameLoop);
        return; // Skip first frame to avoid huge deltaTime
    }
    
    const deltaTime = currentTime - lastUpdateTime;
    lastUpdateTime = currentTime;
    
    if (!isPaused && freezeFrame <= 0) {
        moveTimer += deltaTime;
        snakeInterpolation = Math.min(moveTimer / currentSpeed, 1);
        
        // Update game logic when timer reaches speed threshold
        if (moveTimer >= currentSpeed) {
            moveTimer -= currentSpeed;
            snakeInterpolation = 0;
            storeSnakePositions(); // Store positions before move
            update();
        }
        
        // Spawn trail particles
        if (settings.particles && Math.random() < 0.3) {
            createTrailParticle();
        }
    }
    
    // Update effects even when paused
    updateScreenEffects();
    
    // Continue loop
    if (gameStarted) {
        gameLoop = requestAnimationFrame(smoothGameLoop);
    }
}

function update() {
    if (isPaused || !gameStarted) return;
    
    gameTime = Math.floor((Date.now() - gameStartTime) / 1000);
    
    // Update direction
    direction = { ...nextDirection };
    
    // Move snake
    const head = { ...snake[0] };
    head.x += direction.x;
    head.y += direction.y;
    
    // Check wall collision
    if (activePowerup !== 'invincible') {
        if (head.x < 0 || head.x >= CONFIG.gridWidth || head.y < 0 || head.y >= CONFIG.gridHeight) {
            gameOver();
            return;
        }
        
        // Check self collision
        for (let i = 1; i < snake.length; i++) {
            if (head.x === snake[i].x && head.y === snake[i].y) {
                gameOver();
                return;
            }
        }
        
        // Check obstacle collision
        for (let obstacle of obstacles) {
            if (head.x === obstacle.x && head.y === obstacle.y) {
                gameOver();
                return;
            }
        }
    } else {
        // Wrap around walls with invincibility
        if (head.x < 0) head.x = CONFIG.gridWidth - 1;
        if (head.x >= CONFIG.gridWidth) head.x = 0;
        if (head.y < 0) head.y = CONFIG.gridHeight - 1;
        if (head.y >= CONFIG.gridHeight) head.y = 0;
    }
    
    // Add new head
    snake.unshift(head);
    
    // Check food collision
    if (head.x === food.x && head.y === food.y) {
        eatFood();
    } else {
        snake.pop();
    }
    
    // Check powerup collision
    for (let i = powerups.length - 1; i >= 0; i--) {
        const powerup = powerups[i];
        const distance = Math.abs(head.x - powerup.x) + Math.abs(head.y - powerup.y);
        
        if ((activePowerup === 'magnet' && distance <= 2) || (head.x === powerup.x && head.y === powerup.y)) {
            collectPowerup(powerup);
            powerups.splice(i, 1);
        }
    }
    
    // Update powerup timer
    if (activePowerup && Date.now() >= powerupEndTime) {
        deactivatePowerup();
    }
    
    // Update powerup display
    if (activePowerup) {
        const remaining = Math.ceil((powerupEndTime - Date.now()) / 1000);
        document.getElementById('powerup-timer').textContent = remaining;
    }
    
    // Check for level up
    const newLevel = Math.floor(score / 50) + 1;
    if (newLevel > level) {
        level = newLevel;
        levelUp();
    }
    
    updateUI();
    checkAchievements();
}

function updateScreenEffects() {
    // Update screen shake
    if (screenShake.intensity > 0) {
        screenShake.x = (Math.random() - 0.5) * screenShake.intensity;
        screenShake.y = (Math.random() - 0.5) * screenShake.intensity;
        screenShake.intensity *= 0.9;
        if (screenShake.intensity < 0.1) {
            screenShake.intensity = 0;
            screenShake.x = 0;
            screenShake.y = 0;
        }
    }
    
    // Update camera zoom
    cameraZoom += (targetZoom - cameraZoom) * 0.1;
    
    // Update flash effect
    if (flashEffect > 0) {
        flashEffect -= 0.05;
    }
    
    // Update freeze frame
    if (freezeFrame > 0) {
        freezeFrame--;
    }
}

function eatFood() {
    const basePoints = 10;
    const comboMultiplier = Math.min(combo + 1, 5);
    const points = basePoints * comboMultiplier * (activePowerup === 'double' ? 2 : 1);
    
    score += points;
    combo++;
    stats.totalFood++;
    
    // Modern effects
    triggerScreenShake(5);
    triggerFlash(0.3);
    freezeFrame = 2;
    targetZoom = 1.05;
    setTimeout(() => targetZoom = 1, 100);
    
    // Show combo
    if (combo > 1) {
        showCombo();
    }
    
    // Reset combo timer
    if (comboTimer) clearTimeout(comboTimer);
    comboTimer = setTimeout(() => {
        combo = 0;
        document.getElementById('combo-display').classList.add('hidden');
    }, 3000);
    
    // Create enhanced particles
    if (settings.particles) {
        createParticles(food.x, food.y, CONFIG.colors.food, 30);
        createExplosionRing(food.x, food.y, CONFIG.colors.food);
    }
    
    // Spawn new food
    spawnFood();
    
    // Spawn powerup in arcade mode
    if (gameMode === 'arcade' && Math.random() < 0.2) {
        spawnPowerup();
    }
    
    // Spawn obstacles as game progresses
    if (level > 2 && obstacles.length < level - 1 && Math.random() < 0.15) {
        spawnObstacle();
    }
    
    // Update stats
    if (snake.length > stats.longestSnake) {
        stats.longestSnake = snake.length;
    }
    if (combo > stats.highestCombo) {
        stats.highestCombo = combo;
    }
}

function spawnFood() {
    let validPosition = false;
    let newFood;
    
    while (!validPosition) {
        newFood = {
            x: Math.floor(Math.random() * CONFIG.gridWidth),
            y: Math.floor(Math.random() * CONFIG.gridHeight)
        };
        
        validPosition = !snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
        validPosition = validPosition && !powerups.some(p => p.x === newFood.x && p.y === newFood.y);
    }
    
    food = newFood;
}

function spawnPowerup() {
    if (powerups.length >= 3) return;
    
    let validPosition = false;
    let newPowerup;
    
    const types = ['speed', 'slow', 'invincible', 'double', 'magnet'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    while (!validPosition) {
        newPowerup = {
            x: Math.floor(Math.random() * CONFIG.gridWidth),
            y: Math.floor(Math.random() * CONFIG.gridHeight),
            type: type
        };
        
        validPosition = !snake.some(segment => segment.x === newPowerup.x && segment.y === newPowerup.y);
        validPosition = validPosition && (food.x !== newPowerup.x || food.y !== newPowerup.y);
        validPosition = validPosition && !powerups.some(p => p.x === newPowerup.x && p.y === newPowerup.y);
    }
    
    powerups.push(newPowerup);
}

function collectPowerup(powerup) {
    activatePowerup(powerup.type);
    powerupsCollected++;
    
    if (settings.particles) {
        createParticles(powerup.x, powerup.y, CONFIG.colors.powerups[powerup.type]);
    }
}

function activatePowerup(type) {
    // Deactivate current powerup
    if (activePowerup === 'speed') {
        currentSpeed = CONFIG.speeds[difficulty];
    } else if (activePowerup === 'slow') {
        currentSpeed = CONFIG.speeds[difficulty];
    }
    
    activePowerup = type;
    powerupEndTime = Date.now() + CONFIG.powerupDuration;
    
    // Apply powerup effects
    switch (type) {
        case 'speed':
            currentSpeed = Math.max(20, currentSpeed / 2);
            document.getElementById('powerup-icon').textContent = '⚡';
            break;
        case 'slow':
            currentSpeed = currentSpeed * 2;
            document.getElementById('powerup-icon').textContent = '🐢';
            break;
        case 'invincible':
            document.getElementById('powerup-icon').textContent = '🛡️';
            break;
        case 'double':
            document.getElementById('powerup-icon').textContent = '💰';
            break;
        case 'magnet':
            document.getElementById('powerup-icon').textContent = '🧲';
            break;
    }
    
    document.getElementById('powerup-display').classList.remove('hidden');
    
    // Visual effect
    triggerScreenShake(3);
    triggerFlash(0.2);
}

function deactivatePowerup() {
    if (activePowerup === 'speed' || activePowerup === 'slow') {
        currentSpeed = CONFIG.speeds[difficulty];
    }
    
    activePowerup = null;
    document.getElementById('powerup-display').classList.add('hidden');
}

function showCombo() {
    const comboDisplay = document.getElementById('combo-display');
    const comboValue = document.getElementById('combo-value');
    
    comboValue.textContent = `x${Math.min(combo, 5)}`;
    comboDisplay.classList.remove('hidden');
}

function levelUp() {
    // Increase difficulty in survival mode
    if (gameMode === 'survival') {
        currentSpeed = Math.max(30, currentSpeed - 5);
    }
}

function createParticles(x, y, color, count = 15) {
    const centerX = x * CONFIG.cellSize + CONFIG.cellSize / 2;
    const centerY = y * CONFIG.cellSize + CONFIG.cellSize / 2;
    
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 / count) * i;
        const speed = 3 + Math.random() * 5;
        particles.push({
            x: centerX,
            y: centerY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            size: 3 + Math.random() * 3,
            color: color
        });
    }
}

function createExplosionRing(x, y, color) {
    const centerX = x * CONFIG.cellSize + CONFIG.cellSize / 2;
    const centerY = y * CONFIG.cellSize + CONFIG.cellSize / 2;
    
    particles.push({
        x: centerX,
        y: centerY,
        isRing: true,
        radius: 5,
        maxRadius: CONFIG.cellSize * 1.5,
        life: 1,
        color: color
    });
}

function createTrailParticle() {
    if (snake.length === 0) return;
    
    const head = snake[0];
    const centerX = head.x * CONFIG.cellSize + CONFIG.cellSize / 2;
    const centerY = head.y * CONFIG.cellSize + CONFIG.cellSize / 2;
    
    trailParticles.push({
        x: centerX + (Math.random() - 0.5) * CONFIG.cellSize * 0.5,
        y: centerY + (Math.random() - 0.5) * CONFIG.cellSize * 0.5,
        vx: (Math.random() - 0.5) * 1,
        vy: (Math.random() - 0.5) * 1,
        life: 0.8,
        size: 2 + Math.random() * 2,
        color: activePowerup ? CONFIG.colors.powerups[activePowerup] : CONFIG.colors.snake
    });
}

function triggerScreenShake(intensity) {
    screenShake.intensity = intensity;
}

function triggerFlash(intensity) {
    flashEffect = Math.min(1, intensity);
}

function spawnObstacle() {
    let validPosition = false;
    let newObstacle;
    let attempts = 0;
    
    while (!validPosition && attempts < 50) {
        newObstacle = {
            x: Math.floor(Math.random() * CONFIG.gridWidth),
            y: Math.floor(Math.random() * CONFIG.gridHeight)
        };
        
        // Check if position is valid (not on snake, food, or other obstacles)
        validPosition = !snake.some(segment => segment.x === newObstacle.x && segment.y === newObstacle.y);
        validPosition = validPosition && (food.x !== newObstacle.x || food.y !== newObstacle.y);
        validPosition = validPosition && !obstacles.some(obs => obs.x === newObstacle.x && obs.y === newObstacle.y);
        validPosition = validPosition && !powerups.some(p => p.x === newObstacle.x && p.y === newObstacle.y);
        
        // Keep obstacles away from snake head
        const distToHead = Math.abs(newObstacle.x - snake[0].x) + Math.abs(newObstacle.y - snake[0].y);
        if (distToHead < 5) validPosition = false;
        
        attempts++;
    }
    
    if (validPosition) {
        newObstacle.spawnTime = Date.now();
        obstacles.push(newObstacle);
    }
}

function updateParticles() {
    // Update explosion particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        
        if (p.isRing) {
            // Expanding ring
            p.radius += (p.maxRadius - p.radius) * 0.15;
            p.life -= 0.03;
        } else {
            // Regular particles
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.98;
            p.vy *= 0.98;
            p.life -= 0.02;
        }
        
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
    
    // Update trail particles
    for (let i = trailParticles.length - 1; i >= 0; i--) {
        const p = trailParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.03;
        p.size *= 0.96;
        
        if (p.life <= 0) {
            trailParticles.splice(i, 1);
        }
    }
}

function gameOver() {
    gameStarted = false;
    if (gameLoop) cancelAnimationFrame(gameLoop);
    
    // Dramatic effects
    triggerScreenShake(20);
    triggerFlash(0.8);
    freezeFrame = 10;
    targetZoom = 0.95;
    
    // Explosion at death location
    if (settings.particles && snake.length > 0) {
        const head = snake[0];
        createParticles(head.x, head.y, CONFIG.colors.snakeHead, 50);
        createExplosionRing(head.x, head.y, '#ff0000');
    }
    
    // Update stats
    stats.totalGames++;
    stats.totalScore += score;
    stats.totalTime += gameTime;
    
    // Check for new high score
    const highScore = parseInt(localStorage.getItem('snakeHighScore') || '0');
    if (score > highScore) {
        localStorage.setItem('snakeHighScore', score);
    }
    
    // Check achievements
    checkAchievements();
    const newAchievements = achievements.filter(a => a.justUnlocked);
    
    // Save data
    saveGameData();
    
    // Show game over screen with delay for effect
    setTimeout(() => {
        document.getElementById('final-score').textContent = score;
        document.getElementById('final-length').textContent = snake.length;
        document.getElementById('final-level').textContent = level;
        document.getElementById('final-time').textContent = formatTime(gameTime);
        
        if (newAchievements.length > 0) {
            const achievementsList = document.getElementById('new-achievements-list');
            achievementsList.innerHTML = '';
            newAchievements.forEach(a => {
                const div = document.createElement('div');
                div.className = 'new-achievement-item';
                div.textContent = `${a.icon} ${a.name}`;
                achievementsList.appendChild(div);
                a.justUnlocked = false;
            });
            document.getElementById('new-achievements').classList.remove('hidden');
        } else {
            document.getElementById('new-achievements').classList.add('hidden');
        }
        
        document.getElementById('game-over-screen').classList.remove('hidden');
        targetZoom = 1;
    }, 500);
}

function restartGame() {
    document.getElementById('game-over-screen').classList.add('hidden');
    initGame();
}

function returnToMenu() {
    gameStarted = false;
    if (gameLoop) cancelAnimationFrame(gameLoop);
    document.getElementById('game-over-screen').classList.add('hidden');
    document.getElementById('pause-screen').classList.add('hidden');
    document.getElementById('start-screen').style.display = 'flex';
    
    // Reset camera effects
    screenShake = { x: 0, y: 0, intensity: 0 };
    cameraZoom = 1;
    targetZoom = 1;
    flashEffect = 0;
    
    // Clear canvas
    ctx.fillStyle = CONFIG.colors.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// ===== DRAWING FUNCTIONS =====
function drawHexagonPattern() {
    const hexSize = 30;
    const time = Date.now() / 5000;
    
    ctx.globalAlpha = 0.05;
    for (let y = 0; y < canvas.height + hexSize * 2; y += hexSize * 1.5) {
        for (let x = 0; x < canvas.width + hexSize * 2; x += hexSize * Math.sqrt(3)) {
            const offsetX = (Math.floor(y / (hexSize * 1.5)) % 2) * hexSize * Math.sqrt(3) / 2;
            const distance = Math.sqrt(
                Math.pow(x + offsetX - canvas.width / 2, 2) + 
                Math.pow(y - canvas.height / 2, 2)
            );
            const wave = Math.sin(time + distance * 0.01) * 0.5 + 0.5;
            
            ctx.strokeStyle = `rgba(0, 255, 255, ${wave})`;
            ctx.lineWidth = 1;
            drawHexagon(x + offsetX, y, hexSize);
        }
    }
    ctx.globalAlpha = 1;
}

function drawHexagon(x, y, size) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i;
        const hx = x + size * Math.cos(angle);
        const hy = y + size * Math.sin(angle);
        if (i === 0) {
            ctx.moveTo(hx, hy);
        } else {
            ctx.lineTo(hx, hy);
        }
    }
    ctx.closePath();
    ctx.stroke();
}

function drawSnake() {
    for (let i = snake.length - 1; i >= 0; i--) {
        const segment = snake[i];
        let x = segment.x * CONFIG.cellSize;
        let y = segment.y * CONFIG.cellSize;
        
        // Apply smooth interpolation
        if (lastSnakePositions[i]) {
            const lastX = lastSnakePositions[i].x * CONFIG.cellSize;
            const lastY = lastSnakePositions[i].y * CONFIG.cellSize;
            x = lastX + (x - lastX) * snakeInterpolation;
            y = lastY + (y - lastY) * snakeInterpolation;
        }
        
        if (i === 0) {
            // Draw snake head
            drawSnakeHead(x, y);
        } else {
            // Draw body segment
            drawSnakeBody(x, y, i);
        }
    }
}

function drawSnakeHead(x, y) {
    const centerX = x + CONFIG.cellSize / 2;
    const centerY = y + CONFIG.cellSize / 2;
    const size = CONFIG.cellSize * 0.9;
    
    // Head gradient
    const headGradient = ctx.createRadialGradient(
        centerX, centerY, 0,
        centerX, centerY, size / 2
    );
    headGradient.addColorStop(0, '#ff00ff');
    headGradient.addColorStop(0.6, '#cc00cc');
    headGradient.addColorStop(1, '#990099');
    
    // Main head shape
    ctx.fillStyle = headGradient;
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#ff00ff';
    ctx.beginPath();
    ctx.arc(centerX, centerY, size / 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Head shine/highlight
    const shineGradient = ctx.createRadialGradient(
        centerX - size * 0.15, centerY - size * 0.15, 0,
        centerX - size * 0.15, centerY - size * 0.15, size * 0.3
    );
    shineGradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
    shineGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = shineGradient;
    ctx.beginPath();
    ctx.arc(centerX - size * 0.15, centerY - size * 0.15, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
    
    // Eyes
    const eyeSize = size * 0.15;
    const eyeOffset = size * 0.25;
    
    // Determine eye direction based on movement
    let eyeAngle = 0;
    if (direction.x === 1) eyeAngle = 0;
    else if (direction.x === -1) eyeAngle = Math.PI;
    else if (direction.y === -1) eyeAngle = -Math.PI / 2;
    else if (direction.y === 1) eyeAngle = Math.PI / 2;
    
    const eyeDirectionX = Math.cos(eyeAngle) * size * 0.15;
    const eyeDirectionY = Math.sin(eyeAngle) * size * 0.15;
    
    // Left eye
    ctx.fillStyle = '#ffffff';
    ctx.shadowBlur = 5;
    ctx.shadowColor = '#ffffff';
    ctx.beginPath();
    ctx.arc(
        centerX + eyeDirectionX - eyeOffset * Math.sin(eyeAngle),
        centerY + eyeDirectionY + eyeOffset * Math.cos(eyeAngle),
        eyeSize,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // Right eye
    ctx.beginPath();
    ctx.arc(
        centerX + eyeDirectionX + eyeOffset * Math.sin(eyeAngle),
        centerY + eyeDirectionY - eyeOffset * Math.cos(eyeAngle),
        eyeSize,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // Pupils
    ctx.fillStyle = '#000000';
    ctx.shadowBlur = 0;
    const pupilSize = eyeSize * 0.5;
    
    ctx.beginPath();
    ctx.arc(
        centerX + eyeDirectionX - eyeOffset * Math.sin(eyeAngle) + eyeDirectionX * 0.3,
        centerY + eyeDirectionY + eyeOffset * Math.cos(eyeAngle) + eyeDirectionY * 0.3,
        pupilSize,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(
        centerX + eyeDirectionX + eyeOffset * Math.sin(eyeAngle) + eyeDirectionX * 0.3,
        centerY + eyeDirectionY - eyeOffset * Math.cos(eyeAngle) + eyeDirectionY * 0.3,
        pupilSize,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    ctx.shadowBlur = 0;
}

function drawSnakeBody(x, y, index) {
    const centerX = x + CONFIG.cellSize / 2;
    const centerY = y + CONFIG.cellSize / 2;
    const size = CONFIG.cellSize * 0.85;
    const progress = index / snake.length;
    
    // Body gradient - cyan to magenta
    const bodyGradient = ctx.createRadialGradient(
        centerX, centerY, 0,
        centerX, centerY, size / 2
    );
    
    const r1 = Math.floor(0 + progress * 255);
    const g1 = Math.floor(255 - progress * 255);
    const b1 = 255;
    
    bodyGradient.addColorStop(0, `rgb(${r1}, ${g1}, ${b1})`);
    bodyGradient.addColorStop(0.6, `rgba(${r1 * 0.8}, ${g1 * 0.8}, ${b1 * 0.8}, 0.9)`);
    bodyGradient.addColorStop(1, `rgba(${r1 * 0.6}, ${g1 * 0.6}, ${b1 * 0.6}, 0.8)`);
    
    // Main body
    ctx.fillStyle = bodyGradient;
    ctx.shadowBlur = 15;
    ctx.shadowColor = `rgba(${r1}, ${g1}, ${b1}, 0.6)`;
    ctx.beginPath();
    ctx.arc(centerX, centerY, size / 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Body shine
    const shineGradient = ctx.createRadialGradient(
        centerX - size * 0.1, centerY - size * 0.1, 0,
        centerX - size * 0.1, centerY - size * 0.1, size * 0.25
    );
    shineGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
    shineGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = shineGradient;
    ctx.beginPath();
    ctx.arc(centerX - size * 0.1, centerY - size * 0.1, size * 0.25, 0, Math.PI * 2);
    ctx.fill();
    
    // Scale/pattern detail
    const time = Date.now() / 1000;
    const scaleWave = Math.sin(time + index * 0.5) * 0.1 + 0.9;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.2 * scaleWave})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, size / 3, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.shadowBlur = 0;
}

function drawFood(gridX, gridY) {
    const centerX = gridX * CONFIG.cellSize + CONFIG.cellSize / 2;
    const centerY = gridY * CONFIG.cellSize + CONFIG.cellSize / 2;
    const time = Date.now() / 200;
    const pulse = Math.sin(time) * 0.15 + 1;
    const size = CONFIG.cellSize * 0.7 * pulse;
    const rotation = time * 0.5;
    
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(rotation);
    
    // Apple body - main circle
    const appleGradient = ctx.createRadialGradient(
        -size * 0.1, -size * 0.1, 0,
        0, 0, size / 2
    );
    appleGradient.addColorStop(0, '#ff66ff');
    appleGradient.addColorStop(0.5, '#ff00ff');
    appleGradient.addColorStop(1, '#cc00cc');
    
    ctx.fillStyle = appleGradient;
    ctx.shadowBlur = 25;
    ctx.shadowColor = '#ff00ff';
    ctx.beginPath();
    ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Apple highlight
    const highlightGradient = ctx.createRadialGradient(
        -size * 0.15, -size * 0.15, 0,
        -size * 0.15, -size * 0.15, size * 0.3
    );
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = highlightGradient;
    ctx.beginPath();
    ctx.arc(-size * 0.15, -size * 0.15, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
    
    // Stem
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 3;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#00ff88';
    ctx.beginPath();
    ctx.moveTo(0, -size / 2);
    ctx.quadraticCurveTo(size * 0.2, -size * 0.7, size * 0.1, -size * 0.85);
    ctx.stroke();
    
    // Leaf
    ctx.fillStyle = '#00ff88';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#00ff88';
    ctx.beginPath();
    ctx.ellipse(size * 0.2, -size * 0.75, size * 0.15, size * 0.08, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Sparkles around food
    for (let i = 0; i < 4; i++) {
        const angle = (Math.PI / 2) * i + time;
        const sparkleX = Math.cos(angle) * size * 0.7;
        const sparkleY = Math.sin(angle) * size * 0.7;
        const sparkleSize = 2 + Math.sin(time * 2 + i) * 1;
        
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#ffffff';
        ctx.beginPath();
        ctx.arc(sparkleX, sparkleY, sparkleSize, 0, Math.PI * 2);
        ctx.fill();
    }
    
    ctx.shadowBlur = 0;
    ctx.restore();
}

function drawPowerup(powerup) {
    const centerX = powerup.x * CONFIG.cellSize + CONFIG.cellSize / 2;
    const centerY = powerup.y * CONFIG.cellSize + CONFIG.cellSize / 2;
    const time = Date.now() / 300;
    const pulse = Math.sin(time) * 0.2 + 1;
    const size = CONFIG.cellSize * 0.75 * pulse;
    const rotation = time;
    const color = CONFIG.colors.powerups[powerup.type];
    
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(rotation);
    
    // Outer glow ring
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.shadowBlur = 20;
    ctx.shadowColor = color;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.65, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    
    // Main powerup body - star/diamond shape
    const points = 8;
    const outerRadius = size * 0.45;
    const innerRadius = size * 0.25;
    
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, outerRadius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.7, color);
    gradient.addColorStop(1, color + '88');
    
    ctx.fillStyle = gradient;
    ctx.shadowBlur = 25;
    ctx.shadowColor = color;
    
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = (Math.PI / points) * i;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }
    ctx.closePath();
    ctx.fill();
    
    // Inner core
    const coreGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, innerRadius);
    coreGradient.addColorStop(0, '#ffffff');
    coreGradient.addColorStop(0.5, color);
    coreGradient.addColorStop(1, color);
    
    ctx.fillStyle = coreGradient;
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, innerRadius * 0.8, 0, Math.PI * 2);
    ctx.fill();
    
    // Sparkle particles
    const sparkleCount = 6;
    for (let i = 0; i < sparkleCount; i++) {
        const angle = (Math.PI * 2 / sparkleCount) * i + time * 2;
        const distance = outerRadius * 1.3;
        const sparkleX = Math.cos(angle) * distance;
        const sparkleY = Math.sin(angle) * distance;
        const sparkleSize = 2 + Math.sin(time * 3 + i) * 1;
        
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = color;
        ctx.beginPath();
        ctx.arc(sparkleX, sparkleY, sparkleSize, 0, Math.PI * 2);
        ctx.fill();
    }
    
    ctx.shadowBlur = 0;
    ctx.restore();
}

// ===== RENDERING =====
function render() {
    // Save context for camera effects
    ctx.save();
    
    // Apply camera shake
    ctx.translate(screenShake.x, screenShake.y);
    
    // Apply camera zoom
    const zoomOffsetX = canvas.width / 2 * (1 - cameraZoom);
    const zoomOffsetY = canvas.height / 2 * (1 - cameraZoom);
    ctx.translate(zoomOffsetX, zoomOffsetY);
    ctx.scale(cameraZoom, cameraZoom);
    
    // Clear canvas with gradient background
    const bgGradient = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 0,
        canvas.width / 2, canvas.height / 2, canvas.width / 2
    );
    bgGradient.addColorStop(0, '#1a1a2e');
    bgGradient.addColorStop(1, '#0a0a15');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw animated grid pattern
    if (settings.grid) {
        const time = Date.now() / 2000;
        ctx.strokeStyle = CONFIG.colors.grid;
        ctx.lineWidth = 1;
        
        for (let x = 0; x <= CONFIG.gridWidth; x++) {
            const wave = Math.sin(time + x * 0.2) * 0.05;
            ctx.globalAlpha = 0.3 + wave;
            ctx.beginPath();
            ctx.moveTo(x * CONFIG.cellSize, 0);
            ctx.lineTo(x * CONFIG.cellSize, canvas.height);
            ctx.stroke();
        }
        for (let y = 0; y <= CONFIG.gridHeight; y++) {
            const wave = Math.sin(time + y * 0.2) * 0.05;
            ctx.globalAlpha = 0.3 + wave;
            ctx.beginPath();
            ctx.moveTo(0, y * CONFIG.cellSize);
            ctx.lineTo(canvas.width, y * CONFIG.cellSize);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }
    
    // Draw hexagonal pattern overlay
    drawHexagonPattern();
    
    // Draw trails
    if (settings.trails && gameStarted) {
        snake.forEach((segment, index) => {
            const alpha = 0.1 * (1 - index / snake.length);
            ctx.fillStyle = `rgba(0, 255, 255, ${alpha})`;
            ctx.fillRect(
                segment.x * CONFIG.cellSize + CONFIG.cellSize * 0.1,
                segment.y * CONFIG.cellSize + CONFIG.cellSize * 0.1,
                CONFIG.cellSize * 0.8,
                CONFIG.cellSize * 0.8
            );
        });
    }
    
    // Draw food with realistic apple/fruit design
    if (food && gameStarted) {
        drawFood(food.x, food.y);
    }
    
    // Draw powerups with detailed designs
    powerups.forEach(powerup => {
        drawPowerup(powerup);
    });
    
    // Draw snake with realistic design
    if (gameStarted) {
        drawSnake();
    }
    
    // Draw obstacles
    obstacles.forEach(obstacle => {
        drawObstacle(obstacle);
    });
    
    // Draw trail particles
    if (settings.particles) {
        trailParticles.forEach(p => {
            ctx.globalAlpha = p.life * 0.6;
            ctx.fillStyle = p.color;
            ctx.shadowBlur = 5;
            ctx.shadowColor = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
    }
    
    // Draw particles
    if (settings.particles) {
        particles.forEach(p => {
            if (p.isRing) {
                // Draw expanding ring
                ctx.globalAlpha = p.life;
                ctx.strokeStyle = p.color;
                ctx.lineWidth = 4;
                ctx.shadowBlur = 15;
                ctx.shadowColor = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.shadowBlur = 0;
            } else {
                // Draw regular particle
                ctx.globalAlpha = p.life;
                ctx.fillStyle = p.color;
                ctx.shadowBlur = 8;
                ctx.shadowColor = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size || 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
            }
        });
        ctx.globalAlpha = 1;
        
        updateParticles();
    }
    
    // Restore context after camera effects
    ctx.restore();
    
    // Apply flash effect (after restore, so it covers whole screen)
    if (flashEffect > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${flashEffect})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    
    requestAnimationFrame(render);
}

function drawObstacle(obstacle) {
    const x = obstacle.x * CONFIG.cellSize;
    const y = obstacle.y * CONFIG.cellSize;
    const time = Date.now() / 1000;
    const age = (Date.now() - (obstacle.spawnTime || 0)) / 1000;
    
    // Spawn animation
    const spawnScale = Math.min(age / 0.3, 1);
    const size = CONFIG.cellSize * 0.9 * spawnScale;
    const offset = (CONFIG.cellSize - size) / 2;
    
    // Draw obstacle with crystal/rock appearance
    const centerX = x + CONFIG.cellSize / 2;
    const centerY = y + CONFIG.cellSize / 2;
    
    // Outer glow
    const glowGradient = ctx.createRadialGradient(
        centerX, centerY, 0,
        centerX, centerY, size / 2 + 10
    );
    glowGradient.addColorStop(0, 'rgba(255, 50, 50, 0.3)');
    glowGradient.addColorStop(1, 'rgba(255, 50, 50, 0)');
    ctx.fillStyle = glowGradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, size / 2 + 10, 0, Math.PI * 2);
    ctx.fill();
    
    // Main obstacle - hexagonal shape
    const points = 6;
    const gradient = ctx.createRadialGradient(
        centerX - size * 0.2, centerY - size * 0.2, 0,
        centerX, centerY, size / 2
    );
    gradient.addColorStop(0, '#ff6666');
    gradient.addColorStop(0.5, '#cc0000');
    gradient.addColorStop(1, '#880000');
    
    ctx.fillStyle = gradient;
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#ff0000';
    
    ctx.beginPath();
    for (let i = 0; i < points; i++) {
        const angle = (Math.PI / 3) * i + time;
        const px = centerX + Math.cos(angle) * (size / 2);
        const py = centerY + Math.sin(angle) * (size / 2);
        if (i === 0) {
            ctx.moveTo(px, py);
        } else {
            ctx.lineTo(px, py);
        }
    }
    ctx.closePath();
    ctx.fill();
    
    // Inner highlight
    const highlightGradient = ctx.createRadialGradient(
        centerX - size * 0.15, centerY - size * 0.15, 0,
        centerX - size * 0.15, centerY - size * 0.15, size * 0.25
    );
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
    highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = highlightGradient;
    ctx.beginPath();
    ctx.arc(centerX - size * 0.15, centerY - size * 0.15, size * 0.25, 0, Math.PI * 2);
    ctx.fill();
    
    // Pulsing outline
    const pulse = Math.sin(time * 3) * 0.3 + 0.7;
    ctx.strokeStyle = `rgba(255, 100, 100, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < points; i++) {
        const angle = (Math.PI / 3) * i + time;
        const px = centerX + Math.cos(angle) * (size / 2);
        const py = centerY + Math.sin(angle) * (size / 2);
        if (i === 0) {
            ctx.moveTo(px, py);
        } else {
            ctx.lineTo(px, py);
        }
    }
    ctx.closePath();
    ctx.stroke();
    
    ctx.shadowBlur = 0;
}

// ===== UI UPDATES =====
function updateUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('length').textContent = snake.length;
    document.getElementById('level').textContent = level;
    
    const highScore = parseInt(localStorage.getItem('snakeHighScore') || '0');
    document.getElementById('highscore').textContent = highScore;
}

function updateStatisticsDisplay() {
    document.getElementById('stat-games').textContent = stats.totalGames;
    document.getElementById('stat-total-score').textContent = stats.totalScore;
    document.getElementById('stat-food').textContent = stats.totalFood;
    document.getElementById('stat-time').textContent = formatTime(stats.totalTime);
    document.getElementById('stat-combo').textContent = `x${stats.highestCombo}`;
    document.getElementById('stat-length').textContent = stats.longestSnake;
}

function updateAchievementsDisplay() {
    const list = document.getElementById('achievements-list');
    list.innerHTML = '';
    
    achievements.forEach(achievement => {
        const div = document.createElement('div');
        div.className = 'achievement-item' + (achievement.unlocked ? ' unlocked' : '');
        
        div.innerHTML = `
            <span class="achievement-icon">${achievement.icon}</span>
            <div class="achievement-info">
                <div class="achievement-name">${achievement.name}</div>
                <div class="achievement-desc">${achievement.desc}</div>
            </div>
        `;
        
        list.appendChild(div);
    });
}

// ===== ACHIEVEMENTS =====
function checkAchievements() {
    achievements.forEach(achievement => {
        if (achievement.unlocked) return;
        
        let unlock = false;
        
        switch (achievement.id) {
            case 'first_meal':
                unlock = stats.totalFood >= 1;
                break;
            case 'speed_demon':
                unlock = difficulty === 'extreme' && !gameStarted;
                break;
            case 'big_snake':
                unlock = snake.length >= 20;
                break;
            case 'century':
                unlock = score >= 100;
                break;
            case 'combo_master':
                unlock = combo >= 5;
                break;
            case 'survivor':
                unlock = gameTime >= 180;
                break;
            case 'arcade_legend':
                unlock = gameMode === 'arcade' && score >= 200;
                break;
            case 'perfectionist':
                unlock = level >= 10;
                break;
            case 'dedicated':
                unlock = stats.totalGames >= 50;
                break;
            case 'power_user':
                unlock = powerupsCollected >= 10;
                break;
        }
        
        if (unlock) {
            achievement.unlocked = true;
            achievement.justUnlocked = true;
        }
    });
    
    updateAchievementsDisplay();
}

// ===== DATA MANAGEMENT =====
function saveGameData() {
    localStorage.setItem('snakeStats', JSON.stringify(stats));
    localStorage.setItem('snakeAchievements', JSON.stringify(achievements));
    localStorage.setItem('snakeSettings', JSON.stringify(settings));
    localStorage.setItem('snakePowerupsCollected', powerupsCollected);
}

function loadGameData() {
    // Load stats
    const savedStats = localStorage.getItem('snakeStats');
    if (savedStats) {
        stats = JSON.parse(savedStats);
    }
    
    // Load achievements
    const savedAchievements = localStorage.getItem('snakeAchievements');
    if (savedAchievements) {
        const saved = JSON.parse(savedAchievements);
        achievements = achievements.map(a => {
            const savedAch = saved.find(s => s.id === a.id);
            return savedAch ? { ...a, unlocked: savedAch.unlocked } : a;
        });
    }
    
    // Load settings
    const savedSettings = localStorage.getItem('snakeSettings');
    if (savedSettings) {
        settings = JSON.parse(savedSettings);
        document.getElementById('setting-sound').checked = settings.sound;
        document.getElementById('setting-particles').checked = settings.particles;
        document.getElementById('setting-grid').checked = settings.grid;
        document.getElementById('setting-trails').checked = settings.trails;
    }
    
    // Load powerups collected
    const savedPowerups = localStorage.getItem('snakePowerupsCollected');
    if (savedPowerups) {
        powerupsCollected = parseInt(savedPowerups);
    }
}

function resetAllData() {
    localStorage.clear();
    stats = {
        totalGames: 0,
        totalScore: 0,
        totalFood: 0,
        totalTime: 0,
        highestCombo: 1,
        longestSnake: 3
    };
    achievements = achievements.map(a => ({ ...a, unlocked: false, justUnlocked: false }));
    powerupsCollected = 0;
    updateStatisticsDisplay();
    updateAchievementsDisplay();
    alert('All data has been reset!');
}

// ===== UTILITY =====
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// ===== START =====
window.addEventListener('DOMContentLoaded', init);
