const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score-val');
const finalScoreEl = document.getElementById('final-score');
const gameOverScreen = document.getElementById('game-over');

// Configuration
const RADIUS = 18;
const ROWS = 12;
const COLS = 10;
const COLORS = ['#FF3D00', '#00E676', '#2979FF', '#FFEA00', '#D500F9'];

let score = 0;
let grid = [];
let currentBubble = null;
let isShooting = false;
let mouse = { x: 0, y: 0 };

function init() {
    canvas.width = COLS * RADIUS * 2 + RADIUS;
    canvas.height = 600;
    createGrid();
    spawnBubble();
    requestAnimationFrame(gameLoop);
}

function createGrid() {
    grid = [];
    for (let r = 0; r < ROWS; r++) {
        grid[r] = [];
        for (let c = 0; c < COLS; c++) {
            // Shuruat mein 5 rows bhari hui
            if (r < 5) {
                grid[r][c] = { color: COLORS[Math.floor(Math.random() * COLORS.length)], active: true };
            } else {
                grid[r][c] = { color: null, active: false };
            }
        }
    }
}

function spawnBubble() {
    currentBubble = {
        x: canvas.width / 2,
        y: canvas.height - 40,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        vx: 0,
        vy: 0
    };
    isShooting = false;
}

function getPos(r, c) {
    let x = c * RADIUS * 2 + RADIUS + (r % 2 === 1 ? RADIUS : 0);
    let y = r * RADIUS * 1.7 + RADIUS;
    return { x, y };
}

function drawBubble(x, y, color) {
    ctx.beginPath();
    ctx.arc(x, y, RADIUS - 2, 0, Math.PI * 2);
    let grad = ctx.createRadialGradient(x - 5, y - 5, 2, x, y, RADIUS);
    grad.addColorStop(0, 'white');
    grad.addColorStop(1, color);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.closePath();
}

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw Grid
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (grid[r][c].active) {
                let pos = getPos(r, c);
                drawBubble(pos.x, pos.y, grid[r][c].color);
            }
        }
    }

    if (currentBubble) {
        if (isShooting) {
            currentBubble.x += currentBubble.vx;
            currentBubble.y += currentBubble.vy;

            // Wall Bounce
            if (currentBubble.x < RADIUS || currentBubble.x > canvas.width - RADIUS) currentBubble.vx *= -1;
            
            // Collision Detection
            checkCollision();
        } else {
            // Draw Aim Line
            ctx.beginPath();
            ctx.moveTo(currentBubble.x, currentBubble.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        drawBubble(currentBubble.x, currentBubble.y, currentBubble.color);
    }

    requestAnimationFrame(gameLoop);
}

function checkCollision() {
    // Top wall collision
    if (currentBubble.y < RADIUS) {
        snapToGrid();
        return;
    }

    // Grid collision
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (grid[r][c].active) {
                let pos = getPos(r, c);
                let dist = Math.hypot(currentBubble.x - pos.x, currentBubble.y - pos.y);
                if (dist < RADIUS * 1.5) {
                    snapToGrid();
                    return;
                }
            }
        }
    }
}

function snapToGrid() {
    isShooting = false;
    let bestR = Math.round((currentBubble.y - RADIUS) / (RADIUS * 1.7));
    let bestC = Math.round((currentBubble.x - RADIUS - (bestR % 2 === 1 ? RADIUS : 0)) / (RADIUS * 2));

    // Bounds checking
    bestR = Math.max(0, Math.min(ROWS - 1, bestR));
    bestC = Math.max(0, Math.min(COLS - 1, bestC));

    grid[bestR][bestC] = { color: currentBubble.color, active: true };
    
    // Match check (Simplified logic)
    handleMatches(bestR, bestC);
    
    if (bestR >= ROWS - 2) {
        gameOver();
    } else {
        spawnBubble();
    }
}

function handleMatches(r, c) {
    let targetColor = grid[r][c].color;
    let matches = [[r, c]];
    let stack = [[r, c]];
    let visited = new Set();
    visited.add(`${r},${c}`);

    while (stack.length > 0) {
        let [currR, currC] = stack.pop();
        let neighbors = getNeighbors(currR, currC);
        
        neighbors.forEach(([nr, nc]) => {
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                if (grid[nr][nc].active && grid[nr][nc].color === targetColor && !visited.has(`${nr},${nc}`)) {
                    visited.add(`${nr},${nc}`);
                    matches.push([nr, nc]);
                    stack.push([nr, nc]);
                }
            }
        });
    }

    if (matches.length >= 3) {
        matches.forEach(([mr, mc]) => {
            grid[mr][mc].active = false;
            score += 10;
        });
        scoreEl.innerText = score;
    }
}

function getNeighbors(r, c) {
    let offset = r % 2 === 1 ? 1 : 0;
    if (r % 2 === 0) {
        return [[r, c-1], [r, c+1], [r-1, c-1], [r-1, c], [r+1, c-1], [r+1, c]];
    } else {
        return [[r, c-1], [r, c+1], [r-1, c], [r-1, c+1], [r+1, c], [r+1, c+1]];
    }
}

canvas.addEventListener('mousemove', (e) => {
    let rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
});

canvas.addEventListener('click', () => {
    if (isShooting) return;
    let angle = Math.atan2(mouse.y - currentBubble.y, mouse.x - currentBubble.x);
    currentBubble.vx = Math.cos(angle) * 8;
    currentBubble.vy = Math.sin(angle) * 8;
    isShooting = true;
});

function gameOver() {
    finalScoreEl.innerText = score;
    gameOverScreen.style.display = 'flex';
}

function resetGame() {
    score = 0;
    scoreEl.innerText = 0;
    gameOverScreen.style.display = 'none';
    createGrid();
    spawnBubble();
}

init();