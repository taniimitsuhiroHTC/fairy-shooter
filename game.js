"use strict";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const heartsEl = document.getElementById("hearts");
const magicEl = document.getElementById("magic");
const startPanel = document.getElementById("startPanel");
const startButton = document.getElementById("startButton");
const howButton = document.getElementById("howButton");
const controlsText = document.getElementById("controlsText");
const shootButton = document.getElementById("shootButton");
const magicButton = document.getElementById("magicButton");

const world = {
  width: 1280,
  height: 720,
  dpr: 1,
  time: 0,
  speed: 210,
  running: false,
  gameOver: false,
  shake: 0,
  score: 0,
  magic: 0,
  spawn: 0,
  sparkleSpawn: 0,
  clouds: [],
  bullets: [],
  enemies: [],
  prizes: [],
  particles: [],
  keys: new Set(),
  pointerDown: false,
  autoFire: false,
};

const player = {
  x: 180,
  y: 360,
  r: 28,
  lives: 3,
  cooldown: 0,
  invincible: 0,
  targetX: 180,
  targetY: 360,
};

function resize() {
  world.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * world.dpr);
  canvas.height = Math.floor(window.innerHeight * world.dpr);
  ctx.setTransform(world.dpr, 0, 0, world.dpr, 0, 0);
  world.width = window.innerWidth;
  world.height = window.innerHeight;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function setupClouds() {
  world.clouds = Array.from({ length: 24 }, (_, i) => ({
    x: rand(0, world.width) + i * 40,
    y: rand(70, world.height * 0.7),
    s: rand(0.45, 1.4),
    speed: rand(10, 42),
    tint: Math.random() > 0.5 ? "#ffffff" : "#ffeef7",
  }));
}

function startGame() {
  world.running = true;
  world.gameOver = false;
  world.time = 0;
  world.score = 0;
  world.magic = 20;
  world.spawn = 0;
  world.sparkleSpawn = 0;
  world.bullets = [];
  world.enemies = [];
  world.prizes = [];
  world.particles = [];
  player.x = 180;
  player.y = world.height * 0.5;
  player.targetX = player.x;
  player.targetY = player.y;
  player.lives = 3;
  player.cooldown = 0;
  player.invincible = 1.2;
  startPanel.classList.add("hidden");
  updateHud();
}

function endGame() {
  world.running = false;
  world.gameOver = true;
  startPanel.classList.remove("hidden");
  startButton.textContent = "Retry";
  document.querySelector(".copy").textContent = `スコア ${world.score}。もう一度、星のかけらを集めに行こう。`;
}

function updateHud() {
  scoreEl.textContent = String(world.score);
  magicEl.textContent = String(Math.floor(world.magic));
  heartsEl.textContent = "♡ ".repeat(player.lives).trim();
}

function shoot() {
  if (!world.running || player.cooldown > 0) return;
  player.cooldown = 0.17;
  world.bullets.push({
    x: player.x + 28,
    y: player.y - 7,
    vx: 620,
    r: 8,
    kind: "star",
  });
  world.bullets.push({
    x: player.x + 22,
    y: player.y + 12,
    vx: 560,
    r: 6,
    kind: "heart",
  });
}

function castMagic() {
  if (!world.running || world.magic < 35) return;
  world.magic -= 35;
  world.shake = 0.2;
  for (const enemy of world.enemies) {
    burst(enemy.x, enemy.y, "#ffd56d", 16);
    world.score += 25;
  }
  world.enemies = [];
  updateHud();
}

function spawnEnemy() {
  const type = Math.random() > 0.68 ? "thorn" : "cloud";
  const y = rand(95, world.height - 95);
  const size = type === "thorn" ? rand(28, 38) : rand(30, 48);
  world.enemies.push({
    type,
    x: world.width + size + 20,
    y,
    baseY: y,
    r: size,
    vx: rand(135, 225) + world.time * 2,
    wave: rand(1.2, 2.5),
    phase: rand(0, Math.PI * 2),
    hp: type === "thorn" ? 2 : 1,
  });
}

function spawnPrize(x, y) {
  world.prizes.push({
    x,
    y,
    r: 12,
    vx: -110,
    spin: rand(0, Math.PI * 2),
  });
}

function burst(x, y, color, amount = 10) {
  for (let i = 0; i < amount; i += 1) {
    world.particles.push({
      x,
      y,
      vx: rand(-160, 210),
      vy: rand(-150, 150),
      life: rand(0.35, 0.85),
      maxLife: 0.85,
      color,
      r: rand(2, 6),
    });
  }
}

function hitPlayer() {
  if (player.invincible > 0) return;
  player.lives -= 1;
  player.invincible = 1.4;
  world.shake = 0.25;
  burst(player.x, player.y, "#ff76a8", 18);
  updateHud();
  if (player.lives <= 0) endGame();
}

function update(dt) {
  world.time += dt;

  for (const cloud of world.clouds) {
    cloud.x -= cloud.speed * dt;
    if (cloud.x < -180) {
      cloud.x = world.width + rand(40, 260);
      cloud.y = rand(70, world.height * 0.7);
    }
  }

  if (!world.running) return;

  player.cooldown = Math.max(0, player.cooldown - dt);
  player.invincible = Math.max(0, player.invincible - dt);
  world.shake = Math.max(0, world.shake - dt);
  world.magic = clamp(world.magic + dt * 2.5, 0, 100);

  const move = { x: 0, y: 0 };
  if (world.keys.has("ArrowLeft") || world.keys.has("a")) move.x -= 1;
  if (world.keys.has("ArrowRight") || world.keys.has("d")) move.x += 1;
  if (world.keys.has("ArrowUp") || world.keys.has("w")) move.y -= 1;
  if (world.keys.has("ArrowDown") || world.keys.has("s")) move.y += 1;

  if (move.x || move.y) {
    const len = Math.hypot(move.x, move.y) || 1;
    player.x += (move.x / len) * 360 * dt;
    player.y += (move.y / len) * 360 * dt;
    player.targetX = player.x;
    player.targetY = player.y;
  } else if (world.pointerDown) {
    player.x += (player.targetX - player.x) * Math.min(1, dt * 9);
    player.y += (player.targetY - player.y) * Math.min(1, dt * 9);
  }

  player.x = clamp(player.x, 55, world.width * 0.58);
  player.y = clamp(player.y, 75, world.height - 72);

  if (world.keys.has(" ") || world.autoFire) shoot();
  if (world.keys.has("Shift")) castMagic();

  world.spawn -= dt;
  if (world.spawn <= 0) {
    spawnEnemy();
    world.spawn = Math.max(0.45, 1.15 - world.time * 0.012);
  }

  world.sparkleSpawn -= dt;
  if (world.sparkleSpawn <= 0) {
    spawnPrize(world.width + 30, rand(85, world.height - 90));
    world.sparkleSpawn = rand(1.8, 3.4);
  }

  for (const bullet of world.bullets) bullet.x += bullet.vx * dt;
  world.bullets = world.bullets.filter((b) => b.x < world.width + 80);

  for (const enemy of world.enemies) {
    enemy.x -= enemy.vx * dt;
    enemy.y = enemy.baseY + Math.sin(world.time * enemy.wave + enemy.phase) * 26;
  }
  world.enemies = world.enemies.filter((e) => e.x > -90);

  for (const prize of world.prizes) {
    prize.x += prize.vx * dt;
    prize.spin += dt * 4;
  }
  world.prizes = world.prizes.filter((p) => p.x > -40);

  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 90 * dt;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  for (const bullet of world.bullets) {
    for (const enemy of world.enemies) {
      if (distance(bullet, enemy) < bullet.r + enemy.r * 0.72) {
        bullet.dead = true;
        enemy.hp -= 1;
        burst(bullet.x, bullet.y, "#fff1a6", 6);
        if (enemy.hp <= 0) {
          enemy.dead = true;
          world.score += enemy.type === "thorn" ? 40 : 25;
          world.magic = clamp(world.magic + 6, 0, 100);
          burst(enemy.x, enemy.y, enemy.type === "thorn" ? "#9de7d7" : "#ffb3d0", 14);
          if (Math.random() > 0.48) spawnPrize(enemy.x, enemy.y);
        }
      }
    }
  }
  world.bullets = world.bullets.filter((b) => !b.dead);
  world.enemies = world.enemies.filter((e) => !e.dead);

  for (const enemy of world.enemies) {
    if (distance(player, enemy) < player.r + enemy.r * 0.62) {
      enemy.dead = true;
      hitPlayer();
    }
  }

  for (const prize of world.prizes) {
    if (distance(player, prize) < player.r + prize.r + 6) {
      prize.dead = true;
      world.score += 10;
      world.magic = clamp(world.magic + 9, 0, 100);
      burst(prize.x, prize.y, "#ffd56d", 9);
    }
  }
  world.prizes = world.prizes.filter((p) => !p.dead);
  updateHud();
}

function drawBackground() {
  const grd = ctx.createLinearGradient(0, 0, 0, world.height);
  grd.addColorStop(0, "#bee9ff");
  grd.addColorStop(0.45, "#ffe1ef");
  grd.addColorStop(1, "#fff8ee");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, world.width, world.height);

  ctx.save();
  for (const cloud of world.clouds) drawSoftCloud(cloud.x, cloud.y, cloud.s, cloud.tint);
  ctx.restore();

  const scroll = (world.time * world.speed * 0.35) % 520;
  for (let i = -1; i < Math.ceil(world.width / 520) + 2; i += 1) {
    drawCastle(i * 520 - scroll, world.height - 245);
  }

  drawHills(world.time * 32, "#bcead7", world.height - 92, 0.8);
  drawHills(world.time * 52, "#8edfc9", world.height - 44, 1.1);
  drawFlowers();
}

function drawSoftCloud(x, y, s, tint) {
  ctx.fillStyle = tint;
  ctx.globalAlpha = 0.74;
  ctx.beginPath();
  ctx.arc(x, y, 34 * s, 0, Math.PI * 2);
  ctx.arc(x + 34 * s, y + 4 * s, 44 * s, 0, Math.PI * 2);
  ctx.arc(x + 78 * s, y, 30 * s, 0, Math.PI * 2);
  ctx.arc(x + 48 * s, y - 22 * s, 32 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawCastle(x, y) {
  ctx.save();
  ctx.globalAlpha = 0.38;
  ctx.fillStyle = "#b99ae5";
  ctx.fillRect(x + 112, y + 55, 190, 160);
  ctx.fillRect(x + 145, y + 18, 42, 198);
  ctx.fillRect(x + 230, y + 8, 48, 208);
  ctx.fillStyle = "#f789b6";
  triangle(x + 166, y - 38, x + 126, y + 20, x + 206, y + 20);
  triangle(x + 254, y - 52, x + 212, y + 12, x + 296, y + 12);
  ctx.fillStyle = "#fff8ee";
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(x + 132 + i * 38, y + 92, 18, 28);
  }
  ctx.restore();
}

function drawHills(offset, color, baseY, amp) {
  const scroll = offset % 420;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, world.height);
  for (let x = -40; x <= world.width + 80; x += 24) {
    const y = baseY - Math.sin((x - scroll) / 92) * 24 * amp - Math.cos((x - scroll) / 151) * 16 * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(world.width, world.height);
  ctx.closePath();
  ctx.fill();
}

function drawFlowers() {
  const scroll = (world.time * 86) % 90;
  for (let x = -40; x < world.width + 90; x += 90) {
    const fx = x - scroll;
    const fy = world.height - 34 - Math.sin((x + world.time * 120) / 40) * 5;
    ctx.strokeStyle = "#5ebc9e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 16);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    ctx.fillStyle = x % 180 === 0 ? "#ff76a8" : "#ffd56d";
    for (let i = 0; i < 5; i += 1) {
      const a = (Math.PI * 2 * i) / 5;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(a) * 7, fy + Math.sin(a) * 7, 5, 8, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff8ee";
    ctx.beginPath();
    ctx.arc(fx, fy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function triangle(x1, y1, x2, y2, x3, y3) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.invincible > 0 && Math.floor(world.time * 18) % 2 === 0) ctx.globalAlpha = 0.48;

  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.beginPath();
  ctx.ellipse(-13, -20, 28, 17, -0.7, 0, Math.PI * 2);
  ctx.ellipse(-14, 20, 27, 16, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,118,168,0.42)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#ff9ac1";
  ctx.beginPath();
  ctx.ellipse(1, 0, 25, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff8ee";
  ctx.beginPath();
  ctx.arc(15, -2, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6d4ba3";
  ctx.beginPath();
  ctx.arc(20, -5, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c93f76";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(22, 1, 5, 0.2, 1.5);
  ctx.stroke();

  ctx.fillStyle = "#ff76a8";
  ctx.beginPath();
  ctx.moveTo(-18, -20);
  ctx.lineTo(-38, -32);
  ctx.lineTo(-32, -9);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-18, -20);
  ctx.lineTo(-31, -38);
  ctx.lineTo(-6, -30);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffd56d";
  star(32, -10, 9, 4, 5);
  ctx.restore();
}

function drawBullet(bullet) {
  ctx.save();
  ctx.translate(bullet.x, bullet.y);
  ctx.rotate(world.time * 9);
  ctx.fillStyle = bullet.kind === "heart" ? "#ff76a8" : "#ffd56d";
  if (bullet.kind === "heart") drawHeart(0, 0, bullet.r);
  else star(0, 0, bullet.r + 3, bullet.r * 0.45, 5);
  ctx.restore();
}

function drawEnemy(enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  if (enemy.type === "cloud") {
    ctx.fillStyle = "#7c6a95";
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(-20, 5, enemy.r * 0.58, 0, Math.PI * 2);
    ctx.arc(4, -5, enemy.r * 0.72, 0, Math.PI * 2);
    ctx.arc(30, 6, enemy.r * 0.54, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#ffd56d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-5, enemy.r * 0.55);
    ctx.lineTo(-18, enemy.r * 1.05);
    ctx.lineTo(1, enemy.r * 0.94);
    ctx.lineTo(-10, enemy.r * 1.45);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#6d4ba3";
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = (Math.PI * 2 * i) / 5 + world.time;
      const px = Math.cos(a) * enemy.r;
      const py = Math.sin(a) * enemy.r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = "#9de7d7";
    star(0, 0, enemy.r * 0.72, enemy.r * 0.32, 5);
  }
  ctx.restore();
}

function drawPrize(prize) {
  ctx.save();
  ctx.translate(prize.x, prize.y);
  ctx.rotate(prize.spin);
  ctx.fillStyle = "#ffd56d";
  star(0, 0, 17, 7, 5);
  ctx.fillStyle = "#fff8ee";
  star(0, 0, 8, 3, 5);
  ctx.restore();
}

function drawParticles() {
  for (const p of world.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHeart(x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.55);
  ctx.bezierCurveTo(x - size * 1.7, y - size * 0.45, x - size * 0.65, y - size * 1.28, x, y - size * 0.5);
  ctx.bezierCurveTo(x + size * 0.65, y - size * 1.28, x + size * 1.7, y - size * 0.45, x, y + size * 0.55);
  ctx.fill();
}

function star(x, y, outer, inner, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function render() {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate(rand(-5, 5) * world.shake * 4, rand(-5, 5) * world.shake * 4);
  }
  drawBackground();
  for (const prize of world.prizes) drawPrize(prize);
  for (const bullet of world.bullets) drawBullet(bullet);
  for (const enemy of world.enemies) drawEnemy(enemy);
  drawPlayer();
  drawParticles();
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

function pointerToCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

window.addEventListener("resize", () => {
  resize();
  setupClouds();
});

window.addEventListener("keydown", (event) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Shift"].includes(event.key)) {
    event.preventDefault();
  }
  if (!world.running && (event.key === "Enter" || event.key === " ")) startGame();
  world.keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
});

window.addEventListener("keyup", (event) => {
  world.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
});

canvas.addEventListener("pointerdown", (event) => {
  if (!world.running) return;
  world.pointerDown = true;
  world.autoFire = true;
  const p = pointerToCanvas(event);
  player.targetX = p.x;
  player.targetY = p.y;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (!world.pointerDown) return;
  const p = pointerToCanvas(event);
  player.targetX = p.x;
  player.targetY = p.y;
});

canvas.addEventListener("pointerup", () => {
  world.pointerDown = false;
  world.autoFire = false;
});

startButton.addEventListener("click", startGame);
howButton.addEventListener("click", () => {
  const show = !controlsText.classList.contains("show");
  controlsText.classList.toggle("show", show);
  howButton.setAttribute("aria-expanded", String(show));
});

shootButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  world.autoFire = true;
  shoot();
});
shootButton.addEventListener("pointerup", () => {
  world.autoFire = false;
});
magicButton.addEventListener("click", castMagic);

resize();
setupClouds();
updateHud();
requestAnimationFrame(frame);
