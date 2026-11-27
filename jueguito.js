
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const bestText = document.getElementById("best");
const levelText = document.getElementById("level");
const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const pauseLabel = document.getElementById("pauseLabel");

let score = 0;
let best = Number(localStorage.getItem("neonBest")) || 0;
let level = 1;
let running = false;
let paused = false;
let animation;
let frames = 0;
let obstacles = [];
let particles = [];
let stars = [];
let energy = [];
let playerBullets = [];
let enemies = [];
let enemyBullets = [];
let keys = {};
let shotCooldown = 0;

const player = {
    x: 400,
    y: 425,
    width: 32,
    height: 38,
    speed: 6
};

bestText.textContent = String(best).padStart(4, "0");

function createStars() {
    stars = Array.from({ length: 90 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2,
        speed: Math.random() * 2 + 0.5
    }));
}

function drawBackground() {
    ctx.fillStyle = "#080b19";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    stars.forEach(star => {
        ctx.fillStyle = "#a5cfff";
        ctx.globalAlpha = Math.random() * 0.5 + 0.3;
        ctx.fillRect(star.x, star.y, star.size, star.size);

        if (running && !paused) {
            star.y += star.speed;

            if (star.y > canvas.height) {
                star.y = 0;
                star.x = Math.random() * canvas.width;
            }
        }
    });

    ctx.globalAlpha = 1;

    ctx.strokeStyle = "#1a2540";
    ctx.lineWidth = 1;

    for (let x = 0; x < canvas.width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
}

function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);

    ctx.shadowBlur = 20;
    ctx.shadowColor = "#00eaff";

    ctx.fillStyle = "#00eaff";
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(17, 16);
    ctx.lineTo(0, 9);
    ctx.lineTo(-17, 16);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 12;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(6, 5);
    ctx.lineTo(-6, 5);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ff9d00";
    ctx.fillStyle = "#ff9d00";

    ctx.beginPath();
    ctx.moveTo(-6, 13);
    ctx.lineTo(0, 25 + Math.random() * 8);
    ctx.lineTo(6, 13);
    ctx.fill();

    ctx.restore();
}

function drawObstacles() {
    obstacles.forEach(obstacle => {
        ctx.save();
        ctx.shadowBlur = 18;
        ctx.shadowColor = "#ff315d";

        const gradient = ctx.createRadialGradient(
            obstacle.x - 5, obstacle.y - 5, 2,
            obstacle.x, obstacle.y, obstacle.size
        );

        gradient.addColorStop(0, "#ff9c85");
        gradient.addColorStop(1, "#a51e49");

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(obstacle.x, obstacle.y, obstacle.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    });
}

function drawEnergy() {
    energy.forEach(item => {
        ctx.save();
        ctx.shadowBlur = 20;
        ctx.shadowColor = "#00ffae";
        ctx.fillStyle = "#00ffae";

        ctx.translate(item.x, item.y);
        ctx.rotate(frames * 0.04);

        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(9, 0);
        ctx.lineTo(0, 12);
        ctx.lineTo(-9, 0);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    });
}

function drawEnemies() {
    enemies.forEach(enemy => {
        ctx.save();
        ctx.translate(enemy.x, enemy.y);
        ctx.shadowBlur = 16;
        ctx.shadowColor = "#ff315d";
        ctx.fillStyle = "#ff315d";
        ctx.beginPath();
        ctx.moveTo(0, 18);
        ctx.lineTo(18, -12);
        ctx.lineTo(6, -7);
        ctx.lineTo(0, -15);
        ctx.lineTo(-6, -7);
        ctx.lineTo(-18, -12);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#ffd1dc";
        ctx.fillRect(-3, -5, 6, 8);
        ctx.restore();
    });
}

function drawProjectiles() {
    playerBullets.forEach(bullet => {
        ctx.save();
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#00eaff";
        ctx.fillStyle = "#b9fbff";
        ctx.fillRect(bullet.x - 2, bullet.y - 8, 4, 12);
        ctx.restore();
    });

    enemyBullets.forEach(bullet => {
        ctx.save();
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#ff315d";
        ctx.fillStyle = "#ffb2c2";
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 12; i++) {
        particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 7,
            vy: (Math.random() - 0.5) * 7,
            life: 30,
            color
        });
    }
}

function drawParticles() {
    particles.forEach(p => {
        ctx.globalAlpha = p.life / 30;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 4, 4);

        if (running && !paused) {
            p.x += p.vx;
            p.y += p.vy;
            p.life--;
        }
    });

    particles = particles.filter(p => p.life > 0);
    ctx.globalAlpha = 1;
}

function spawnObjects() {
    const speed = 3 + level * 0.5;

    if (frames % Math.max(15, 55 - level * 3) === 0) {
        obstacles.push({
            x: Math.random() * (canvas.width - 50) + 25,
            y: -30,
            size: Math.random() * 12 + 14,
            speed: speed + Math.random() * 2
        });
    }

    if (frames % 110 === 0) {
        energy.push({
            x: Math.random() * (canvas.width - 50) + 25,
            y: -20,
            speed: speed * 0.75
        });
    }

    if (frames % Math.max(75, 170 - level * 8) === 0) {
        enemies.push({
            x: Math.random() * (canvas.width - 60) + 30,
            y: -25,
            speed: 1.5 + level * 0.15,
            vx: (Math.random() - 0.5) * 2,
            fireCooldown: 45 + Math.random() * 45
        });
    }
}

function updateObjects() {
    obstacles.forEach(o => o.y += o.speed);
    energy.forEach(e => e.y += e.speed);

    obstacles = obstacles.filter(o => o.y < canvas.height + 40);
    energy = energy.filter(e => e.y < canvas.height + 30);

    obstacles.forEach(o => {
        const dx = player.x - o.x;
        const dy = player.y - o.y;

        if (Math.sqrt(dx * dx + dy * dy) < o.size + 15) {
            createExplosion(player.x, player.y, "#ff315d");
            endGame();
        }
    });

    energy = energy.filter(e => {
        const dx = player.x - e.x;
        const dy = player.y - e.y;

        if (Math.sqrt(dx * dx + dy * dy) < 28) {
            score += 50;
            createExplosion(e.x, e.y, "#00ffae");
            updateStats();
            return false;
        }

        return true;
    });
}

function updateStats() {
    scoreText.textContent = String(score).padStart(4, "0");

    level = Math.floor(score / 250) + 1;
    levelText.textContent = String(level).padStart(2, "0");
}

function movePlayer() {
    if (keys["ArrowLeft"] || keys["a"] || keys["A"]) {
        player.x -= player.speed;
    }

    if (keys["ArrowRight"] || keys["d"] || keys["D"]) {
        player.x += player.speed;
    }

    if (keys["ArrowUp"] || keys["w"] || keys["W"]) {
        player.y -= player.speed;
    }

    if (keys["ArrowDown"] || keys["s"] || keys["S"]) {
        player.y += player.speed;
    }

    player.x = Math.max(20, Math.min(canvas.width - 20, player.x));
    player.y = Math.max(30, Math.min(canvas.height - 35, player.y));
}

function updateCombat() {
    if (shotCooldown > 0) shotCooldown--;

    if ((keys[" "] || keys["Space"] || touchShooting || buttonShooting) && shotCooldown === 0) {
        playerBullets.push({
            x: player.x,
            y: player.y - 20,
            speed: 9
        });
        shotCooldown = 12;
    }

    enemies.forEach(enemy => {
        enemy.x += enemy.vx;
        enemy.y += enemy.speed;

        if (enemy.x < 22 || enemy.x > canvas.width - 22) {
            enemy.vx *= -1;
            enemy.x = Math.max(22, Math.min(canvas.width - 22, enemy.x));
        }

        enemy.fireCooldown--;
        if (enemy.fireCooldown <= 0) {
            const dx = player.x - enemy.x;
            const dy = player.y - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy) || 1;
            const bulletSpeed = 3 + level * 0.15;

            enemyBullets.push({
                x: enemy.x,
                y: enemy.y + 12,
                vx: dx / distance * bulletSpeed,
                vy: dy / distance * bulletSpeed
            });
            enemy.fireCooldown = Math.max(38, 90 - level * 3);
        }
    });

    enemies = enemies.filter(enemy => enemy.y < canvas.height + 30);

    for (let i = playerBullets.length - 1; i >= 0; i--) {
        const bullet = playerBullets[i];
        bullet.y -= bullet.speed;

        if (bullet.y < -15) {
            playerBullets.splice(i, 1);
            continue;
        }

        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            const dx = bullet.x - enemy.x;
            const dy = bullet.y - enemy.y;

            if (dx * dx + dy * dy < 22 * 22) {
                playerBullets.splice(i, 1);
                enemies.splice(j, 1);
                score += 100;
                createExplosion(enemy.x, enemy.y, "#ff315d");
                updateStats();
                break;
            }
        }
    }

    enemyBullets = enemyBullets.filter(bullet => {
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;

        const dx = player.x - bullet.x;
        const dy = player.y - bullet.y;
        if (dx * dx + dy * dy < 18 * 18) {
            createExplosion(player.x, player.y, "#ff315d");
            endGame();
            return false;
        }

        return bullet.x > -10 && bullet.x < canvas.width + 10 &&
            bullet.y > -10 && bullet.y < canvas.height + 10;
    });

    if (enemies.some(enemy => {
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        return dx * dx + dy * dy < 28 * 28;
    })) {
        createExplosion(player.x, player.y, "#ff315d");
        endGame();
    }
}

function gameLoop() {
    if (!running || paused) return;

    frames++;

    drawBackground();
    movePlayer();
    spawnObjects();
    updateObjects();
    updateCombat();
    drawObstacles();
    drawEnergy();
    drawEnemies();
    drawProjectiles();
    drawPlayer();
    drawParticles();

    if (frames % 8 === 0) {
        score += 1;
        updateStats();
    }

    animation = requestAnimationFrame(gameLoop);
}

function endGame() {
    running = false;
    cancelAnimationFrame(animation);

    if (score > best) {
        best = score;
        localStorage.setItem("neonBest", best);
        bestText.textContent = String(best).padStart(4, "0");
    }

    overlay.style.display = "flex";
    document.getElementById("overlaySubtitle").textContent = "MISIÓN FINALIZADA";
    document.getElementById("overlayTitle").textContent = "GAME OVER";
    document.getElementById("overlayText").textContent =
        `Conseguiste ${score} puntos. ¿Puedes superar tu récord?`;

    startBtn.innerHTML = "VOLVER A JUGAR →";
}

function startGame() {
    cancelAnimationFrame(animation);

    score = 0;
    level = 1;
    frames = 0;

    obstacles = [];
    energy = [];
    particles = [];
    playerBullets = [];
    enemies = [];
    enemyBullets = [];
    shotCooldown = 0;

    player.x = canvas.width / 2;
    player.y = 425;

    updateStats();

    running = true;
    paused = false;

    overlay.style.display = "none";
    pauseLabel.style.display = "none";
    pauseBtn.textContent = "Ⅱ PAUSAR";

    gameLoop();
}

function togglePause() {
    if (!running) return;

    paused = !paused;

    if (paused) {
        cancelAnimationFrame(animation);
        pauseLabel.style.display = "block";
        pauseBtn.textContent = "▶ CONTINUAR";
    } else {
        pauseLabel.style.display = "none";
        pauseBtn.textContent = "Ⅱ PAUSAR";
        gameLoop();
    }
}

document.addEventListener("keydown", e => {
    keys[e.key] = true;

    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) {
        e.preventDefault();
    }

    if (e.key === "Escape") {
        togglePause();
    }
});

document.addEventListener("keyup", e => {
    keys[e.key] = false;
});

document.querySelectorAll(".touch-control").forEach(button => {
    const control = button.dataset.control;

    button.addEventListener("pointerdown", e => {
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        if (control === "shoot") {
            buttonShooting = true;
        } else {
            keys[control] = true;
        }
        button.classList.add("is-pressed");
    });

    const releaseControl = () => {
        if (control === "shoot") {
            buttonShooting = false;
        } else {
            keys[control] = false;
        }
        button.classList.remove("is-pressed");
    };

    button.addEventListener("pointerup", releaseControl);
    button.addEventListener("pointercancel", releaseControl);
    button.addEventListener("lostpointercapture", releaseControl);
});

let touchX = null;
let touchY = null;
let touchShooting = false;
let buttonShooting = false;

canvas.addEventListener("touchstart", e => {
    e.preventDefault();
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
    touchShooting = true;
}, { passive: false });

canvas.addEventListener("touchmove", e => {
    e.preventDefault();

    if (touchX === null || !running || paused) return;

    const newX = e.touches[0].clientX;
    const newY = e.touches[0].clientY;
    const rect = canvas.getBoundingClientRect();
    const movement = (newX - touchX) * canvas.width / rect.width;
    const movementY = (newY - touchY) * canvas.height / rect.height;

    player.x = Math.max(20, Math.min(canvas.width - 20, player.x + movement));
    player.y = Math.max(30, Math.min(canvas.height - 35, player.y + movementY));
    touchX = newX;
    touchY = newY;
}, { passive: false });

canvas.addEventListener("touchend", () => {
    touchX = null;
    touchY = null;
    touchShooting = false;
});

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", togglePause);

createStars();
drawBackground();
drawPlayer();
