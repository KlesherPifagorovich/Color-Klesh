// ================= ПСЕВДО-3D ПРОЕКЦИЯ, ВВОД И СИНХРОНИЗАЦИЯ =================
const canvas = document.getElementById('arena');
const ctx = canvas.getContext('2d');

const TOP_SCALE = 0.76;
const MARGIN_TOP = 34;
const MARGIN_BOT = 12;

let pointerX = -100;
let pointerY = -100;
let pointerActive = false;
let isTouchDragging = false;

let lastRenderedBluePct = -1;
let lastRenderedTimerStr = '';
let lastRenderedOvertime = null;

// ================= ЗАПРЕТ ЗУМА НА ТЕЛЕФОНАХ И FULLSCREEN =================
document.addEventListener('dblclick', (e) => {
  e.preventDefault();
}, { passive: false });

document.addEventListener('gesturestart', (e) => {
  e.preventDefault();
});

let lastTouchEndTime = 0;
document.addEventListener('touchend', (e) => {
  const now = performance.now();
  if (now - lastTouchEndTime <= 300) {
    e.preventDefault();
  }
  lastTouchEndTime = now;
}, { passive: false });

function toggleFullscreen() {
  const docEl = document.documentElement;
  if (!document.fullscreenElement && !document.webkitFullscreenElement) {
    if (docEl.requestFullscreen) {
      docEl.requestFullscreen().catch(() => {});
    } else if (docEl.webkitRequestFullscreen) {
      docEl.webkitRequestFullscreen();
    }
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  }
}

// ================= АДМИН-ПАНЕЛЬ ОТЛАДКИ (ТОЛЬКО С БОТОМ) =================
function toggleAdminPanel(e) {
  if (e) e.stopPropagation();
  if (!isBotMode) return;
  const panel = document.getElementById('adminPanel');
  if (!panel) return;
  const isOpen = panel.style.display === 'flex';
  panel.style.display = isOpen ? 'none' : 'flex';
  if (!isOpen) syncAdminCheckboxes();
}

function closeAdminPanel() {
  const panel = document.getElementById('adminPanel');
  if (panel) panel.style.display = 'none';
}

function syncAdminCheckboxes() {
  const cbHp = document.getElementById('chkDebugHp');
  const cbStats = document.getElementById('chkDebugStats');
  const cbElixir = document.getElementById('chkDebugElixir');
  const cbPause = document.getElementById('chkDebugPauseTimer');
  const cbNoBot = document.getElementById('chkDebugDisableBot');
  if (cbHp) cbHp.checked = Boolean(debugShowHp);
  if (cbStats) cbStats.checked = Boolean(debugShowStats);
  if (cbElixir) cbElixir.checked = Boolean(debugInfElixir);
  if (cbPause) cbPause.checked = Boolean(debugPauseTimer);
  if (cbNoBot) cbNoBot.checked = Boolean(debugDisableBot);
}

// Открытие админ-панели по тройному клику по таймеру (только с ботом)
let timerClickCount = 0;
let timerClickReset = null;
const timerBadgeEl = document.getElementById('timerText');
if (timerBadgeEl) {
  timerBadgeEl.addEventListener('click', () => {
    if (!isBotMode) return;
    timerClickCount++;
    clearTimeout(timerClickReset);
    timerClickReset = setTimeout(() => { timerClickCount = 0; }, 600);
    if (timerClickCount >= 3) {
      timerClickCount = 0;
      toggleAdminPanel();
    }
  });
}

// ================= КООРДИНАТЫ 2.5D =================
function toIso(x, y) {
  const t = clamp(y / H, 0, 1);
  const depthT = Math.pow(t, 1.15);
  const scale = TOP_SCALE + (1 - TOP_SCALE) * depthT;
  const isoY = MARGIN_TOP + depthT * (H - MARGIN_TOP - MARGIN_BOT);
  const isoX = W / 2 + (x - W / 2) * scale;
  return { x: isoX, y: isoY, scale };
}

function fromIso(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const canvasX = (clientX - rect.left) * (W / rect.width);
  const canvasY = (clientY - rect.top) * (H / rect.height);

  const usableH = H - MARGIN_TOP - MARGIN_BOT;
  const depthT = clamp((canvasY - MARGIN_TOP) / usableH, 0, 1);
  const t = Math.pow(depthT, 1 / 1.15);
  const y = t * H;

  const scale = TOP_SCALE + (1 - TOP_SCALE) * depthT;
  const x = W / 2 + (canvasX - W / 2) / scale;
  return { x, y, inside: canvasY >= MARGIN_TOP - 15 && canvasY <= H && x >= 0 && x <= W };
}

// ================= ИНИЦИАЛИЗАЦИЯ КАСТОМНЫХ SVG-ЭМОЦИЙ В МЕНЮ =================
function initEmotePicker() {
  const popup = document.getElementById('emotePickerPopup');
  if (!popup || typeof EMOTES === 'undefined') return;
  popup.innerHTML = '';
  Object.values(EMOTES).forEach((em) => {
    const btn = document.createElement('button');
    btn.title = em.label;
    btn.innerHTML = em.svg;
    btn.onclick = () => sendEmote(em.id);
    popup.appendChild(btn);
  });
}

// ================= СТАРТ И ЦИКЛ МАТЧА =================
function startMatch() {
  showScreen('gameScreen');
  initEmotePicker();
  if (typeof resetDebugOptions === 'function') resetDebugOptions();

  const exitBtn = document.getElementById('botExitBtn');
  if (exitBtn) {
    exitBtn.style.display = isBotMode ? 'inline-block' : 'none';
  }

  const adminBtn = document.getElementById('adminToggleBtn');
  if (adminBtn) {
    adminBtn.style.display = isBotMode ? 'flex' : 'none';
  }

  grid = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, () => (r >= ROWS / 2 ? 1 : 2))
  );
  entities = [];
  projectiles = [];
  waves = [];
  effects = [];
  damagePopups = [];
  delayedSpawns = [];

  lastRenderedBluePct = -1;
  lastRenderedTimerStr = '';
  lastRenderedOvertime = null;
  const now = performance.now();
  lastHostPacketTime = now;
  lastClientPacketTime = now;

  if (isBotMode) initBotAI();

  elixir = debugInfElixir ? 10 : 5;
  gameTime = 180;
  isOvertime = false;
  selectedSlot = 0;

  const shuffled = [...myDeck].sort(() => Math.random() - 0.5);
  hand = shuffled.slice(0, 4);
  drawQueue = shuffled.slice(4);
  renderHand();

  gameRunning = true;
  lastFrame = performance.now();
  requestAnimationFrame(gameLoop);
}

function renderHand() {
  const container = document.getElementById('handContainer');
  container.innerHTML = '';
  hand.forEach((cid, idx) => {
    const c = CARDS[cid];
    const div = document.createElement('div');
    div.className =
      'hand-card' +
      (idx === selectedSlot ? ' active' : '') +
      (elixir < c.cost ? ' disabled' : '');
    div.innerHTML = `
      <div class="cost">${c.cost}</div>
      <div class="hotkey">${idx + 1}</div>
      <div class="icon">${c.icon}</div>
      <div class="name">${c.name}</div>
    `;
    div.onclick = () => {
      selectedSlot = selectedSlot === idx ? -1 : idx;
      renderHand();
    };
    container.appendChild(div);
  });

  const nextC = CARDS[drawQueue[0]];
  if (nextC) {
    document.getElementById('nextCardIcon').innerText = nextC.icon;
    document.getElementById('nextCardName').innerText = nextC.name;
    document.getElementById('nextCardCost').innerText = `💧 ${nextC.cost}`;
  }
}

function tryDeploySelectedCard(x, y) {
  if (!gameRunning || selectedSlot < 0) return;
  const cardId = hand[selectedSlot];
  const card = CARDS[cardId];
  if (!card || elixir < card.cost) return;
  if (!canPlaceCard(myTeam, cardId, x, y)) return;

  if (isHost) {
    const ok = handlePlayCard(1, cardId, x, y);
    if (!ok) return;
  } else {
    sendNet({ type: 'PLAY_CARD', cardId, x, y });
  }

  if (!debugInfElixir) {
    elixir -= card.cost;
  } else {
    elixir = 10;
  }
  drawQueue.push(cardId);
  hand[selectedSlot] = drawQueue.shift();
  renderHand();
}

window.addEventListener('keydown', (e) => {
  if (!gameRunning) return;
  if (e.key === '`' || e.key === '~' || e.key === 'ё' || e.key === 'Ё') {
    if (isBotMode) {
      e.preventDefault();
      toggleAdminPanel();
    }
    return;
  }
  if (e.key >= '1' && e.key <= '4') {
    selectedSlot = parseInt(e.key, 10) - 1;
    renderHand();
  } else if (e.key === 'Escape') {
    selectedSlot = -1;
    renderHand();
    closeEmoteMenu();
    closeAdminPanel();
  }
});

canvas.addEventListener('mousemove', (e) => {
  const pos = fromIso(e.clientX, e.clientY);
  pointerX = pos.x;
  pointerY = pos.y;
  pointerActive = pos.inside;
});

canvas.addEventListener('mouseleave', () => {
  pointerActive = false;
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  selectedSlot = -1;
  renderHand();
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  const pos = fromIso(e.clientX, e.clientY);
  if (pos.inside) tryDeploySelectedCard(pos.x, pos.y);
});

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (e.touches.length === 0) return;
  const touch = e.touches[0];
  const pos = fromIso(touch.clientX, touch.clientY);
  pointerX = pos.x;
  pointerY = pos.y;
  pointerActive = pos.inside;
  isTouchDragging = true;
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  if (!isTouchDragging || e.touches.length === 0) return;
  const touch = e.touches[0];
  const pos = fromIso(touch.clientX, touch.clientY);
  pointerX = pos.x;
  pointerY = pos.y;
  pointerActive = pos.inside;
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  if (isTouchDragging && pointerActive) {
    tryDeploySelectedCard(pointerX, pointerY);
  }
  isTouchDragging = false;
  pointerActive = false;
}, { passive: false });

// ================= ПЛАВНАЯ ИНТЕРПОЛЯЦИЯ НА СТОРОНЕ КЛИЕНТА (60 FPS) =================
function applyClientState(st) {
  if (typeof st.g === 'string' && st.g.length === ROWS * COLS) {
    const str = st.g;
    const total = ROWS * COLS;
    for (let r = 0; r < ROWS; r++) {
      const rowArr = grid[r];
      const baseIdx = total - 1 - r * COLS;
      for (let c = 0; c < COLS; c++) {
        const val = str.charCodeAt(baseIdx - c) === 49 ? 1 : 2;
        if (rowArr[c] !== val) {
          rowArr[c] = val;
        }
      }
    }
  } else if (st.grid && st.grid.length === ROWS) {
    for (let r = 0; r < ROWS; r++) {
      const srcRow = st.grid[ROWS - 1 - r];
      if (!srcRow) continue;
      for (let c = 0; c < COLS; c++) {
        const val = srcRow[COLS - 1 - c];
        if (grid[r][c] !== val) grid[r][c] = val;
      }
    }
  }

  const prevMap = new Map();
  for (const e of entities) {
    if (e.id !== undefined) prevMap.set(e.id, e);
  }

  entities = st.entities.map((e) => {
    const targetX = W - e.x;
    const targetY = H - e.y;
    const targetAngle = e.angle !== undefined ? e.angle + Math.PI : 0;
    const vx = e.vx !== undefined ? -e.vx : 0;
    const vy = e.vy !== undefined ? -e.vy : 0;

    const c0 = e.c0 !== undefined ? COLS - e.c0 - e.footprint : undefined;
    const r0 = e.r0 !== undefined ? ROWS - e.r0 - e.footprint : undefined;

    const prev = prevMap.get(e.id);
    if (prev && Math.hypot(targetX - prev.x, targetY - prev.y) < 120) {
      return {
        ...e,
        c0,
        r0,
        x: prev.x,
        y: prev.y,
        angle: prev.angle !== undefined ? prev.angle : targetAngle,
        targetX,
        targetY,
        targetAngle,
        vx,
        vy
      };
    }

    return {
      ...e,
      c0,
      r0,
      x: targetX,
      y: targetY,
      angle: targetAngle,
      targetX,
      targetY,
      targetAngle,
      vx,
      vy
    };
  });

  projectiles = st.projectiles.map((p, idx) => {
    const targetX = p.x !== undefined ? W - p.x : undefined;
    const targetY = p.y !== undefined ? H - p.y : undefined;
    const vx = p.vx !== undefined ? -p.vx : 0;
    const vy = p.vy !== undefined ? -p.vy : 0;

    const prev = projectiles[idx];
    if (prev && prev.type === p.type && targetX !== undefined && Math.hypot(targetX - prev.x, targetY - prev.y) < 140) {
      return {
        ...p,
        x: prev.x,
        y: prev.y,
        tx: p.tx !== undefined ? W - p.tx : undefined,
        ty: p.ty !== undefined ? H - p.ty : undefined,
        targetX,
        targetY,
        vx,
        vy
      };
    }

    return {
      ...p,
      x: targetX,
      y: targetY,
      tx: p.tx !== undefined ? W - p.tx : undefined,
      ty: p.ty !== undefined ? H - p.ty : undefined,
      targetX,
      targetY,
      vx,
      vy
    };
  });

  if (Array.isArray(st.damagePopups)) {
    damagePopups = st.damagePopups.map((dp) => ({
      ...dp,
      x: W - dp.x,
      y: H - dp.y
    }));
  }

  gameTime = st.gameTime;
  isOvertime = st.isOvertime;
}

function updateClientInterpolation(dt) {
  const blend = 1 - Math.exp(-24 * dt);

  for (const e of entities) {
    if (e.targetX === undefined) continue;
    const spec = CARDS[e.cardId];

    e.targetX = clamp(e.targetX + (e.vx || 0) * dt, 0, W);
    e.targetY = clamp(e.targetY + (e.vy || 0) * dt, 0, H);

    e.x += (e.targetX - e.x) * blend;
    e.y += (e.targetY - e.y) * blend;

    if (spec && spec.type === 'building_cart' && e.targetAngle !== undefined) {
      e.targetAngle += (spec.rotSpeed || ((Math.PI * 2) / 2.5)) * dt;
    }

    if (e.targetAngle !== undefined) {
      let diff = e.targetAngle - (e.angle || 0);
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      e.angle = (e.angle || 0) + diff * blend;
    }
  }

  for (const p of projectiles) {
    if (p.x === undefined || p.targetX === undefined) continue;
    p.targetX += (p.vx || 0) * dt;
    p.targetY += (p.vy || 0) * dt;
    p.x += (p.targetX - p.x) * blend;
    p.y += (p.targetY - p.y) * blend;
  }

  updateDamagePopups(dt);

  if (gameTime > 0) {
    gameTime = Math.max(0, gameTime - dt);
  }
}

function gameLoop(now) {
  if (!gameRunning || roomPhase === 'ended' || oppLeftMatch) return;
  const rawDt = (now - lastFrame) / 1000;
  const dt = Math.min(0.05, rawDt);
  lastFrame = now;

  const timeoutMs = typeof HEARTBEAT_TIMEOUT_MS !== 'undefined' ? HEARTBEAT_TIMEOUT_MS : 12000;

  if (!isHost && !isBotMode && lastHostPacketTime > 0 && (now - lastHostPacketTime) > timeoutMs) {
    sendNet({ type: 'PLAYER_LEFT' });
    handleOpponentLeft(true);
    return;
  }

  if (isHost && !isBotMode && lastClientPacketTime > 0 && (now - lastClientPacketTime) > timeoutMs) {
    handleOpponentLeft(false);
    return;
  }

  const regenRate = isOvertime ? 1.5 : 0.75;
  if (debugInfElixir) {
    elixir = 10;
  } else if (elixir < 10) {
    elixir = Math.min(10, elixir + rawDt * regenRate);
  }
  const fillEl = document.getElementById('elixirFill');
  fillEl.style.width = elixir * 10 + '%';
  fillEl.classList.toggle('x2', isOvertime);
  document.getElementById('elixirText').innerText =
    `Эликсир: ${Math.floor(elixir)} / 10` + (debugInfElixir ? ' (∞)' : (isOvertime ? ' (x2!)' : ''));

  const cardsDom = document.querySelectorAll('.hand-card');
  hand.forEach((cid, i) => {
    if (cardsDom[i]) cardsDom[i].classList.toggle('disabled', elixir < CARDS[cid].cost);
  });

  if (isHost) {
    updateHost(dt);
    if (!isBotMode) {
      netTimer += dt;
      if (netTimer >= 0.04) {
        netTimer = 0;
        sendNet({
          type: 'STATE',
          state: { g: encodeGrid(grid), entities, projectiles, damagePopups, gameTime, isOvertime }
        });
      }
    }
  } else {
    updateClientInterpolation(dt);
  }

  renderArena(dt);
  requestAnimationFrame(gameLoop);
}

// ================= ОТРИСОВКА =================
function drawIsoRect(c0, r0, c1, r1, fill, stroke, lineWidth = 1) {
  const p1 = toIso(c0 * CELL, r0 * CELL);
  const p2 = toIso((c1 + 1) * CELL, r0 * CELL);
  const p3 = toIso((c1 + 1) * CELL, (r1 + 1) * CELL);
  const p4 = toIso(c0 * CELL, (r1 + 1) * CELL);

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.lineTo(p4.x, p4.y);
  ctx.closePath();

  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawCartPathPreview(spawnX, spawnY, valid) {
  // В экранных координатах оба игрока видят свою базу снизу, поэтому «вперёд» всегда вверх (previewDirY = -1)
  const previewDirY = -1;
  const travelDist = H * 0.50;
  const endY = clamp(spawnY + previewDirY * travelDist, 1.45 * CELL, H - 1.45 * CELL);
  const halfW = 1.45 * CELL;

  const pStartL = toIso(spawnX - halfW, spawnY);
  const pStartR = toIso(spawnX + halfW, spawnY);
  const pEndR = toIso(spawnX + halfW, endY);
  const pEndL = toIso(spawnX - halfW, endY);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pStartL.x, pStartL.y);
  ctx.lineTo(pStartR.x, pStartR.y);
  ctx.lineTo(pEndR.x, pEndR.y);
  ctx.lineTo(pEndL.x, pEndL.y);
  ctx.closePath();
  ctx.fillStyle = valid ? 'rgba(46, 213, 115, 0.16)' : 'rgba(255, 71, 87, 0.14)';
  ctx.fill();

  const pStartC = toIso(spawnX, spawnY);
  const pEndC = toIso(spawnX, endY);
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(pStartC.x, pStartC.y);
  ctx.lineTo(pEndC.x, pEndC.y);
  ctx.strokeStyle = valid ? 'rgba(46, 213, 115, 0.85)' : 'rgba(255, 71, 87, 0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawSawTrajectoryPreview(spawnX, spawnY, valid) {
  const speed = CARDS.saw.speed;
  const r = CARDS.saw.radius;
  const vel = getSawLaunchVelocity(myTeam, spawnX, speed);
  let vx = vel.vx;
  let vy = vel.vy;

  const pts = [{ x: spawnX, y: spawnY }];
  let curX = spawnX;
  let curY = spawnY;
  let remDist = H * 0.85;

  for (let bounce = 0; bounce < 2 && remDist > 1; bounce++) {
    let tHit = remDist / speed;
    let hitSide = false;

    if (vx < -0.01) {
      const tx = (r - curX) / vx;
      if (tx > 0 && tx < tHit) { tHit = tx; hitSide = true; }
    } else if (vx > 0.01) {
      const tx = (W - r - curX) / vx;
      if (tx > 0 && tx < tHit) { tHit = tx; hitSide = true; }
    }

    if (vy < -0.01) {
      const ty = (r - curY) / vy;
      if (ty > 0 && ty < tHit) { tHit = ty; hitSide = false; }
    } else if (vy > 0.01) {
      const ty = (H - r - curY) / vy;
      if (ty > 0 && ty < tHit) { tHit = ty; hitSide = false; }
    }

    curX += vx * tHit;
    curY += vy * tHit;
    pts.push({ x: curX, y: curY });
    remDist -= speed * tHit;

    if (hitSide) {
      vx = -vx;
    } else {
      break;
    }
  }

  ctx.save();
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    const iso = toIso(pt.x, pt.y);
    if (idx === 0) ctx.moveTo(iso.x, iso.y);
    else ctx.lineTo(iso.x, iso.y);
  });
  ctx.strokeStyle = valid ? '#ffa502' : 'rgba(255, 71, 87, 0.8)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const lastPt = pts[pts.length - 1];
  const lastIso = toIso(lastPt.x, lastPt.y);
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(lastIso.x, lastIso.y, 4.5 * lastIso.scale, 0, Math.PI * 2);
  ctx.fillStyle = valid ? '#ffa502' : '#ff4757';
  ctx.fill();
  ctx.restore();
}

function drawMortarTrajectoryPreview(spawnX, spawnY, valid) {
  const onEnemyHalf = (myTeam === 1 && spawnY < H / 2) || (myTeam === 2 && spawnY >= H / 2);
  let dirY = myTeam === 1 ? -1 : 1;
  if (onEnemyHalf) dirY = -dirY;

  const targetX = spawnX;
  const targetY = clamp(spawnY + dirY * CARDS.monomet.rangeCells * CELL, CELL, H - CELL);

  const pStart = toIso(spawnX, spawnY);
  const pEnd = toIso(targetX, targetY);

  ctx.save();
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(pStart.x, pStart.y);
  ctx.lineTo(pEnd.x, pEnd.y);
  ctx.strokeStyle = valid ? '#ffa502' : 'rgba(255, 71, 87, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.setLineDash([4, 4]);
  const waveRx = 6 * CELL * pEnd.scale;
  const waveRy = waveRx * 0.78;
  ctx.beginPath();
  ctx.ellipse(pEnd.x, pEnd.y, waveRx, waveRy, 0, 0, Math.PI * 2);
  ctx.strokeStyle = valid ? 'rgba(255, 165, 2, 0.45)' : 'rgba(255, 71, 87, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.setLineDash([]);
  const crossR = 6.5 * pEnd.scale;
  ctx.beginPath();
  ctx.moveTo(pEnd.x - crossR, pEnd.y - crossR);
  ctx.lineTo(pEnd.x + crossR, pEnd.y + crossR);
  ctx.moveTo(pEnd.x + crossR, pEnd.y - crossR);
  ctx.lineTo(pEnd.x - crossR, pEnd.y + crossR);
  ctx.strokeStyle = valid ? '#ffa502' : '#ff4757';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

function drawRocketsTrajectoryPreview(spawnX, spawnY, valid) {
  const { c0, r0, r1 } = getFootprintBounds(spawnX, spawnY, 5);
  const onEnemyHalf = (myTeam === 1 && spawnY < H / 2) || (myTeam === 2 && spawnY >= H / 2);
  let dirY = myTeam === 1 ? -1 : 1;
  if (onEnemyHalf) dirY = -dirY;

  const leftX = (c0 - 0.5) * CELL;
  const centerX = (c0 + 2.5) * CELL;
  const rightX = (c0 + 5.5) * CELL;

  const yFront = dirY === -1 ? ((r0 + 0.5) * CELL) : ((r1 + 0.5) * CELL);
  const yBack = dirY === -1 ? ((r1 + 0.5) * CELL) : ((r0 + 0.5) * CELL);
  const endY = dirY === -1 ? 4 : (H - 4);

  const rocketsData = [
    { x: centerX, y: yFront },
    { x: leftX, y: yBack },
    { x: rightX, y: yBack }
  ];

  ctx.save();
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = valid ? '#ffa502' : 'rgba(255, 71, 87, 0.85)';
  ctx.lineWidth = 2.2;

  rocketsData.forEach((rd) => {
    if (rd.x < 0 || rd.x > W || rd.y < 0 || rd.y > H) return;
    const pStart = toIso(rd.x, rd.y);
    const pEnd = toIso(rd.x, endY);
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y);
    ctx.lineTo(pEnd.x, pEnd.y);
    ctx.stroke();
  });

  ctx.restore();
}

function drawCircularSaw(p) {
  const iso = toIso(p.x, p.y);
  const r = p.radius * iso.scale;

  ctx.beginPath();
  ctx.ellipse(iso.x, iso.y + 4 * iso.scale, r * 0.95, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fill();

  ctx.save();
  ctx.translate(iso.x, iso.y);
  ctx.rotate(performance.now() / 45);

  const teeth = 14;
  const outerR = r;
  const innerR = r * 0.74;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / teeth;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = '#dfe4ea';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#2f3542';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = p.team === 1 ? '#3742fa' : '#ff4757';
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.restore();

  if (debugShowStats) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(iso.x, iso.y, r, r * 0.78, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#ff9ff3';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
  }

  if (p.hp !== undefined && p.maxHp) {
    const barW = 32 * iso.scale;
    const barY = iso.y - r - 8 * iso.scale;
    ctx.fillStyle = '#000';
    ctx.fillRect(iso.x - barW / 2, barY, barW, 4);
    ctx.fillStyle = '#ffa502';
    ctx.fillRect(iso.x - barW / 2, barY, barW * clamp(p.hp / p.maxHp, 0, 1), 4);

    if (debugShowHp) {
      ctx.save();
      ctx.font = `700 ${Math.max(9, Math.round(10 * iso.scale))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2.5;
      const hpTxt = `${Math.max(0, Math.round(p.hp))}/${p.maxHp}`;
      ctx.strokeText(hpTxt, iso.x, barY - 1);
      ctx.fillStyle = '#fff';
      ctx.fillText(hpTxt, iso.x, barY - 1);
      ctx.restore();
    }
  }
}

function drawDamagePopups() {
  if (!damagePopups || damagePopups.length === 0) return;

  const byTarget = new Map();
  for (const dp of damagePopups) {
    const key = dp.targetId || `${dp.x}_${dp.y}`;
    if (!byTarget.has(key)) byTarget.set(key, {});
    byTarget.get(key)[dp.kind] = dp;
  }

  byTarget.forEach((group) => {
    const ref = group.hp || group.shield;
    if (!ref) return;
    const iso = toIso(ref.x, ref.y);
    const sc = iso.scale;
    const progress = 1 - clamp(ref.ttl / 1.5, 0, 1);
    const floatUp = progress * 18 * sc;
    const alpha = ref.ttl < 0.35 ? clamp(ref.ttl / 0.35, 0, 1) : 1;

    let curY = iso.y - (ref.offsetTop || 20) * sc - floatUp;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (group.hp) {
      const dp = group.hp;
      const fontSize = Math.round(13 * sc * (dp.popScale || 1));
      ctx.font = `900 ${Math.max(10, fontSize)}px sans-serif`;
      const text = `-${dp.amount}`;
      ctx.strokeStyle = '#1e272e';
      ctx.lineWidth = 3;
      ctx.strokeText(text, iso.x, curY);
      ctx.fillStyle = '#ff6b4a';
      ctx.fillText(text, iso.x, curY);
      curY -= (fontSize + 2);
    }

    if (group.shield) {
      const dp = group.shield;
      const fontSize = Math.round(12 * sc * (dp.popScale || 1));
      ctx.font = `900 ${Math.max(10, fontSize)}px sans-serif`;
      const text = `🛡️-${dp.amount}`;
      ctx.strokeStyle = '#1e272e';
      ctx.lineWidth = 3;
      ctx.strokeText(text, iso.x, curY);
      ctx.fillStyle = '#00d2d3';
      ctx.fillText(text, iso.x, curY);
    }

    ctx.restore();
  });
}

function renderArena(dt) {
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = '#141722';
  ctx.fillRect(0, 0, W, H);

  const tl = toIso(0, 0);
  const tr = toIso(W, 0);
  const br = toIso(W, H);
  const bl = toIso(0, H);

  ctx.beginPath();
  ctx.moveTo(bl.x, bl.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(br.x, br.y + 10);
  ctx.lineTo(bl.x, bl.y + 10);
  ctx.closePath();
  ctx.fillStyle = '#18204a';
  ctx.fill();

  // 1. Перспективная сетка 24 x 48 клеток
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const isBlue = grid[r][c] === 1;
      const checker = (r + c) % 2 === 0;
      const fill = isBlue
        ? (checker ? '#2d3b87' : '#263275')
        : (checker ? '#852937' : '#75222f');
      drawIsoRect(c, r, c, r, fill, 'rgba(0,0,0,0.12)', 0.5);
    }
  }

  // Линия центра поля
  const midL = toIso(0, H / 2);
  const midR = toIso(W, H / 2);
  ctx.beginPath();
  ctx.moveTo(midL.x, midL.y);
  ctx.lineTo(midR.x, midR.y);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Внешняя рамка арены
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
  ctx.strokeStyle = '#4b5587';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Предпросмотр площадки, дорожки Тележки и траекторий Пилы / Мономёта / Ракет
  if (pointerActive && selectedSlot >= 0 && hand[selectedSlot]) {
    const card = CARDS[hand[selectedSlot]];
    const valid = canPlaceCard(myTeam, card.id, pointerX, pointerY) && elixir >= card.cost;

    if (card.footprint > 0) {
      const { c0, r0, c1, r1 } = getFootprintBounds(pointerX, pointerY, card.footprint);
      const spawnX = (c0 + card.footprint / 2) * CELL;
      const spawnY = (r0 + card.footprint / 2) * CELL;

      if (card.id === 'cart') {
        drawCartPathPreview(spawnX, spawnY, valid);
      } else if (card.id === 'saw') {
        drawSawTrajectoryPreview(spawnX, spawnY, valid);
      } else if (card.id === 'monomet') {
        drawMortarTrajectoryPreview(spawnX, spawnY, valid);
      } else if (card.id === 'rockets') {
        drawRocketsTrajectoryPreview(spawnX, spawnY, valid);
      }

      drawIsoRect(
        c0, r0, c1, r1,
        valid ? 'rgba(46, 213, 115, 0.38)' : 'rgba(255, 71, 87, 0.42)',
        valid ? '#2ed573' : '#ff4757',
        2
      );

      if (card.id === 'rockets') {
        const onEnemyHalf = (myTeam === 1 && spawnY < H / 2) || (myTeam === 2 && spawnY >= H / 2);
        let dirY = myTeam === 1 ? -1 : 1;
        if (onEnemyHalf) dirY = -dirY;
        const backRow = dirY === -1 ? r1 : r0;

        const sideFill = valid ? 'rgba(255, 165, 2, 0.48)' : 'rgba(255, 71, 87, 0.28)';
        if (c0 - 1 >= 0) drawIsoRect(c0 - 1, backRow, c0 - 1, backRow, sideFill, '#ffa502', 1.5);
        if (c0 + 5 < COLS) drawIsoRect(c0 + 5, backRow, c0 + 5, backRow, sideFill, '#ffa502', 1.5);
      }
    } else if (card.radiusCells) {
      const iso = toIso(pointerX, pointerY);
      const rx = card.radiusCells * CELL * iso.scale;
      const ry = rx * 0.78;
      ctx.beginPath();
      ctx.ellipse(iso.x, iso.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = valid ? 'rgba(46, 213, 115, 0.22)' : 'rgba(255, 71, 87, 0.25)';
      ctx.strokeStyle = valid ? '#2ed573' : '#ff4757';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
    }
  }

  // 3. Визуальные эффекты
  for (let i = effects.length - 1; i >= 0; i--) {
    const ef = effects[i];
    ef.ttl -= dt;
    const iso = toIso(ef.x, ef.y);
    const rx = ef.r * iso.scale;
    const ry = rx * 0.78;
    ctx.beginPath();
    ctx.ellipse(iso.x, iso.y, rx, ry, 0, 0, Math.PI * 2);
    if (ef.type === 'shield_wave') {
      ctx.fillStyle = 'rgba(112, 161, 255, 0.25)';
      ctx.strokeStyle = '#70a1ff';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = ef.team === 1 ? 'rgba(55, 66, 250, 0.35)' : 'rgba(255, 71, 87, 0.35)';
    }
    ctx.fill();
    if (ef.ttl <= 0) effects.splice(i, 1);
  }

  // 4. Юниты и строения
  const sortedEntities = [...entities].sort((a, b) => {
    if (a.flying !== b.flying) return a.flying ? 1 : -1;
    return a.y - b.y;
  });

  sortedEntities.forEach((e) => {
    const spec = CARDS[e.cardId];
    const isBlue = e.team === 1;
    const baseColor = isBlue ? '#3742fa' : '#ff4757';
    const darkSideColor = isBlue ? '#1e279e' : '#a82230';
    const iso = toIso(e.x, e.y);
    const sc = iso.scale;
    const r = e.radius * sc;

    if (debugShowStats) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(iso.x, iso.y, r, r * 0.78, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#1dd1a1';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const atkR = spec.range || (spec.rangeCells ? spec.rangeCells * CELL : 0);
      if (atkR > 0) {
        const rx = atkR * sc;
        ctx.beginPath();
        ctx.ellipse(iso.x, iso.y, rx, rx * 0.78, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 159, 67, 0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (e.flying) {
      ctx.beginPath();
      ctx.ellipse(iso.x, iso.y + 18 * sc, r * 1.1, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(iso.x, iso.y + r * 0.45, r * 1.05, r * 0.65, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fill();
    }

    const liftY = e.flying ? 14 * sc : 0;
    const drawY = iso.y - liftY;
    let iconX = iso.x;
    let iconY = drawY - (e.flying ? 0 : 5 * sc);

    if (e.isBuilding && !e.pushable) {
      const b = (e.c0 !== undefined && e.r0 !== undefined)
        ? { c0: e.c0, r0: e.r0, c1: e.c0 + e.footprint - 1, r1: e.r0 + e.footprint - 1 }
        : getFootprintBounds(e.x - 0.01, e.y - 0.01, e.footprint);

      const p1 = toIso(b.c0 * CELL + 2, b.r0 * CELL + 2);
      const p2 = toIso((b.c1 + 1) * CELL - 2, b.r0 * CELL + 2);
      const p3 = toIso((b.c1 + 1) * CELL - 2, (b.r1 + 1) * CELL - 2);
      const p4 = toIso(b.c0 * CELL + 2, (b.r1 + 1) * CELL - 2);
      const wallH = 14 * sc;

      ctx.beginPath();
      ctx.moveTo(p4.x, p4.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.lineTo(p3.x, p3.y - wallH);
      ctx.lineTo(p4.x, p4.y - wallH);
      ctx.closePath();
      ctx.fillStyle = darkSideColor;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y - wallH);
      ctx.lineTo(p2.x, p2.y - wallH);
      ctx.lineTo(p3.x, p3.y - wallH);
      ctx.lineTo(p4.x, p4.y - wallH);
      ctx.closePath();
      ctx.fillStyle = baseColor;
      ctx.fill();
      ctx.stroke();

      const centerIso = toIso((b.c0 + e.footprint / 2) * CELL, (b.r0 + e.footprint / 2) * CELL);
      iconX = centerIso.x;
      iconY = centerIso.y - wallH;

      ctx.beginPath();
      ctx.arc(iconX, iconY, 6 * sc, 0, Math.PI * 2);
      ctx.fillStyle = '#1e272e';
      ctx.fill();
      ctx.strokeStyle = '#ffa502';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (spec.id === 'pyro') {
      // Яркий командный индикатор для Пиромеханики (цветной ореол, кольцо на земле и хвостовая искра)
      const pulse = 1 + 0.08 * Math.sin(performance.now() / 160);
      ctx.save();

      // 1. Цветное кольцо-маркер на земле под драконом
      ctx.beginPath();
      ctx.ellipse(iso.x, iso.y + 18 * sc, r * 1.38 * pulse, r * 0.72 * pulse, 0, 0, Math.PI * 2);
      ctx.fillStyle = isBlue ? 'rgba(55, 66, 250, 0.28)' : 'rgba(255, 71, 87, 0.28)';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = isBlue ? '#70a1ff' : '#ff6b81';
      ctx.stroke();

      // 2. Светящаяся командная аура вокруг самого дракона
      const auraGrad = ctx.createRadialGradient(iconX, iconY, r * 0.2, iconX, iconY, r * 1.55);
      if (isBlue) {
        auraGrad.addColorStop(0, 'rgba(83, 82, 237, 0.55)');
        auraGrad.addColorStop(0.65, 'rgba(55, 66, 250, 0.25)');
        auraGrad.addColorStop(1, 'rgba(55, 66, 250, 0)');
      } else {
        auraGrad.addColorStop(0, 'rgba(255, 71, 87, 0.58)');
        auraGrad.addColorStop(0.65, 'rgba(255, 56, 56, 0.28)');
        auraGrad.addColorStop(1, 'rgba(255, 71, 87, 0)');
      }
      ctx.beginPath();
      ctx.arc(iconX, iconY, r * 1.55, 0, Math.PI * 2);
      ctx.fillStyle = auraGrad;
      ctx.fill();

      // 3. Цветной ободок команды вокруг дракона
      ctx.beginPath();
      ctx.arc(iconX, iconY, r * 1.18, 0, Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = isBlue ? '#5352ed' : '#ff4757';
      ctx.stroke();

      ctx.restore();
    } else {
      const cylH = (e.isBuilding ? 8 : 5) * sc;
      ctx.beginPath();
      ctx.arc(iso.x, drawY, r, 0, Math.PI * 2);
      ctx.fillStyle = darkSideColor;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(iso.x, drawY - cylH, r, 0, Math.PI * 2);
      ctx.fillStyle = baseColor;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff';
      ctx.stroke();

      if (spec.type === 'building_cart') {
        [e.angle, e.angle + Math.PI].forEach((gunAng) => {
          ctx.beginPath();
          ctx.moveTo(iso.x + Math.cos(gunAng) * (r * 0.5), (drawY - cylH) + Math.sin(gunAng) * (r * 0.5));
          ctx.lineTo(iso.x + Math.cos(gunAng) * (r + 7 * sc), (drawY - cylH) + Math.sin(gunAng) * (r + 7 * sc));
          ctx.strokeStyle = '#ffa502';
          ctx.lineWidth = 3.5 * sc;
          ctx.stroke();
        });
      }
    }

    if (e.shield && e.shield > 0) {
      ctx.beginPath();
      ctx.arc(iconX, iconY, r + 4 * sc, 0, Math.PI * 2);
      ctx.strokeStyle = '#00d2d3';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    const baseFont = spec.id === 'minions' ? 12 : spec.id === 'pyro' ? 54 : 18;
    ctx.font = `${Math.round(baseFont * sc)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.icon, iconX, iconY);

    const barW = (spec.id === 'pyro' ? 46 : Math.max(18, e.radius * 1.6)) * sc;
    const barY = iconY - (spec.id === 'pyro' ? 30 * sc : r + 8 * sc);
    ctx.fillStyle = '#000';
    ctx.fillRect(iconX - barW / 2, barY, barW, 4);
    ctx.fillStyle = '#2ed573';
    ctx.fillRect(iconX - barW / 2, barY, barW * clamp(e.hp / e.maxHp, 0, 1), 4);

    if (e.shield && e.shield > 0 && e.maxShield > 0) {
      ctx.fillStyle = '#00d2d3';
      ctx.fillRect(iconX - barW / 2, barY - 4, barW * clamp(e.shield / e.maxShield, 0, 1), 3);
    }

    if (debugShowHp) {
      ctx.save();
      const fSize = Math.max(9, Math.round(10 * sc));
      ctx.font = `800 ${fSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2.5;

      const topBarY = (e.shield && e.shield > 0) ? (barY - 5) : (barY - 1);
      const hpStr = `${Math.max(0, Math.round(e.hp))}/${e.maxHp}`;
      ctx.strokeText(hpStr, iconX, topBarY);
      ctx.fillStyle = '#fff';
      ctx.fillText(hpStr, iconX, topBarY);

      if (e.shield && e.shield > 0) {
        const shStr = `+${Math.round(e.shield)}`;
        ctx.strokeText(shStr, iconX, topBarY - fSize);
        ctx.fillStyle = '#00d2d3';
        ctx.fillText(shStr, iconX, topBarY - fSize);
      }
      ctx.restore();
    }

    if (debugShowStats) {
      ctx.save();
      const sSize = Math.max(8, Math.round(9 * sc));
      ctx.font = `700 ${sSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      const curSpd = Math.round(Math.hypot(e.vx || 0, e.vy || 0) / CELL * 10) / 10;
      const massTxt = e.mass === Infinity ? '∞' : (e.mass || 1);
      const infoStr = `⚔${spec.dmg || 0} 👟${curSpd} ⚖${massTxt}`;
      ctx.strokeText(infoStr, iconX, drawY + r * 0.65 + 2);
      ctx.fillStyle = '#ffeaa7';
      ctx.fillText(infoStr, iconX, drawY + r * 0.65 + 2);
      ctx.restore();
    }
  });

  // 5. Снаряды
  projectiles.forEach((p) => {
    const iso = toIso(p.x, p.y);
    const sc = iso.scale;

    if (p.type === 'saw') {
      drawCircularSaw(p);
    } else if (p.type === 'rocket') {
      ctx.font = `${Math.round(20 * sc)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚀', iso.x, iso.y - 10 * sc);
    } else if (p.type === 'spike') {
      const ang = Math.atan2(p.vy || 0, p.vx || 1);
      ctx.save();
      ctx.translate(iso.x, iso.y - 5 * sc);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(8 * sc, 0);
      ctx.lineTo(-5 * sc, -3.2 * sc);
      ctx.lineTo(-2.5 * sc, 0);
      ctx.lineTo(-5 * sc, 3.2 * sc);
      ctx.closePath();
      ctx.fillStyle = '#ffa502';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    } else if (p.type === 'fireball') {
      const fbR = 7 * sc;
      ctx.beginPath();
      ctx.arc(iso.x, iso.y + 8 * sc, fbR * 0.8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(iso.x, iso.y - 12 * sc, fbR, 0, Math.PI * 2);
      ctx.fillStyle = '#ff6b00';
      ctx.fill();
      ctx.strokeStyle = '#ffeaa7';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (p.type === 'homing_arrow') {
      ctx.beginPath();
      ctx.arc(iso.x, iso.y - 6 * sc, 4 * sc, 0, Math.PI * 2);
      ctx.fillStyle = '#ff6b81';
      ctx.fill();
    } else if (p.type === 'mortar_shell') {
      const hOffset = (p.height || 0) * 55 * sc;
      const shellScale = (1 + (p.height || 0) * 0.8) * sc;
      ctx.beginPath();
      ctx.arc(iso.x, iso.y, 5 * sc, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(iso.x, iso.y - hOffset, 6 * shellScale, 0, Math.PI * 2);
      ctx.fillStyle = p.team === 1 ? '#5352ed' : '#ff4757';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  });

  // 6. Всплывающие стаки урона поверх арены
  drawDamagePopups();

  // 7. Обновляем DOM-счёт и таймер только при изменении
  const { blueExact } = calcExactScore();
  const bluePct = Math.round(blueExact);
  if (bluePct !== lastRenderedBluePct) {
    lastRenderedBluePct = bluePct;
    const redPct = 100 - bluePct;
    document.getElementById('bluePctText').innerText = `Синие: ${bluePct}%`;
    document.getElementById('redPctText').innerText = `Красные: ${redPct}%`;
    document.getElementById('scoreFill').style.width = bluePct + '%';
  }

  const mins = Math.floor(gameTime / 60);
  const secs = Math.floor(gameTime % 60).toString().padStart(2, '0');
  const timerStr = (isOvertime ? '⚡ ' : '') + `${mins}:${secs}`;
  if (timerStr !== lastRenderedTimerStr || isOvertime !== lastRenderedOvertime) {
    lastRenderedTimerStr = timerStr;
    lastRenderedOvertime = isOvertime;
    const timerEl = document.getElementById('timerText');
    timerEl.classList.toggle('overtime', isOvertime);
    timerEl.innerText = timerStr;
  }
}

function showGameOver(bluePct, redPct) {
  gameRunning = false;
  closeEmoteMenu();
  if (typeof resetDebugOptions === 'function') resetDebugOptions();
  if (typeof resetEndScreenUI === 'function') resetEndScreenUI();
  showScreen('endScreen');
  const title = document.getElementById('winnerTitle');
  if (bluePct === redPct) {
    title.innerText = 'Ничья!';
    title.style.color = '#fff';
  } else {
    const blueWon = bluePct > redPct;
    const iWon = (myTeam === 1 && blueWon) || (myTeam === 2 && !blueWon);
    title.innerText = iWon ? '🎉 Ты победил!' : (isBotMode ? '🤖 Победил бот!' : '💀 Победил друг!');
    title.style.color = iWon ? '#2ed573' : '#ff4757';
  }
  document.getElementById('finalScoreText').innerText = `Синие: ${bluePct}% — Красные: ${redPct}%`;
}
