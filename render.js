// ================= ОТРИСОВКА, ВВОД И СИНХРОНИЗАЦИЯ =================
const canvas = document.getElementById('arena');
const ctx = canvas.getContext('2d');

let mouseX = -100;
let mouseY = -100;
let mouseOnCanvas = false;

// Запуск матча
function startMatch() {
  showScreen('gameScreen');
  // Нижняя половина (строки 24..47) — Синий (1), верхняя (0..23) — Красный (2)
  grid = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, () => (r >= ROWS / 2 ? 1 : 2))
  );
  entities = [];
  projectiles = [];
  waves = [];
  spawnQueue = [];
  effects = [];

  elixir = 5;
  gameTime = 180; // 3 минуты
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

// Отрисовка карт в руке и следующей карты сбоку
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

// Горячие клавиши 1-4 и Esc
window.addEventListener('keydown', (e) => {
  if (!gameRunning) return;
  if (e.key >= '1' && e.key <= '4') {
    selectedSlot = parseInt(e.key, 10) - 1;
    renderHand();
  } else if (e.key === 'Escape') {
    selectedSlot = -1;
    renderHand();
  }
});

// Отслеживание курсора для предпросмотра площадки
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = e.clientX - rect.left;
  mouseY = e.clientY - rect.top;
  mouseOnCanvas = true;
});

canvas.addEventListener('mouseleave', () => {
  mouseOnCanvas = false;
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  selectedSlot = -1;
  renderHand();
});

// Высадка карты кликом по арене
canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || !gameRunning || selectedSlot < 0) return;
  const rect = canvas.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clickY = e.clientY - rect.top;

  const cardId = hand[selectedSlot];
  const card = CARDS[cardId];
  if (!card || elixir < card.cost) return;

  // Игрок всегда видит свою территорию снизу (myTeam=1 у Хоста, myTeam=2 у Гостя после зеркалирования)
  if (!canPlaceCard(myTeam, cardId, clickX, clickY)) return;

  elixir -= card.cost;
  drawQueue.push(cardId);
  hand[selectedSlot] = drawQueue.shift();
  renderHand();

  if (isHost) {
    handlePlayCard(1, cardId, clickX, clickY);
  } else {
    sendNet({ type: 'PLAY_CARD', cardId, x: clickX, y: clickY });
  }
});

// Приём состояния от Хоста (для Гостя, с переворотом поля, чтобы играть снизу вверх)
function applyClientState(st) {
  grid = st.grid.slice().reverse().map((row) => row.slice().reverse());
  entities = st.entities.map((e) => ({
    ...e,
    x: W - e.x,
    y: H - e.y,
    angle: e.angle !== undefined ? e.angle + Math.PI : 0
  }));
  projectiles = st.projectiles.map((p) => ({
    ...p,
    x: p.x !== undefined ? W - p.x : undefined,
    y: p.y !== undefined ? H - p.y : undefined,
    tx: p.tx !== undefined ? W - p.tx : undefined,
    ty: p.ty !== undefined ? H - p.ty : undefined
  }));
  gameTime = st.gameTime;
  isOvertime = st.isOvertime;
}

// Главный цикл кадров
function gameLoop(now) {
  if (!gameRunning) return;
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  // Реген эликсира (в овертайме x2 скорость)
  const regenRate = isOvertime ? 1.5 : 0.75;
  if (elixir < 10) {
    elixir = Math.min(10, elixir + dt * regenRate);
  }
  const fillEl = document.getElementById('elixirFill');
  fillEl.style.width = elixir * 10 + '%';
  fillEl.classList.toggle('x2', isOvertime);
  document.getElementById('elixirText').innerText =
    `Эликсир: ${Math.floor(elixir)} / 10` + (isOvertime ? ' (x2!)' : '');

  const cardsDom = document.querySelectorAll('.hand-card');
  hand.forEach((cid, i) => {
    if (cardsDom[i]) cardsDom[i].classList.toggle('disabled', elixir < CARDS[cid].cost);
  });

  if (isHost) {
    updateHost(dt);
    netTimer += dt;
    if (netTimer >= 0.055) {
      netTimer = 0;
      sendNet({
        type: 'STATE',
        state: { grid, entities, projectiles, gameTime, isOvertime }
      });
    }
  }

  renderArena(dt);
  requestAnimationFrame(gameLoop);
}

// Отрисовка всей арены
function renderArena(dt) {
  ctx.clearRect(0, 0, W, H);

  // 1. Сетка 24 x 48 клеток
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      ctx.fillStyle = grid[r][c] === 1 ? '#293578' : '#782632';
      ctx.fillRect(c * CELL, r * CELL, CELL - 0.5, CELL - 0.5);
    }
  }

  // 2. Предпросмотр площадки при наведении мыши
  if (mouseOnCanvas && selectedSlot >= 0 && hand[selectedSlot]) {
    const card = CARDS[hand[selectedSlot]];
    const valid = canPlaceCard(myTeam, card.id, mouseX, mouseY) && elixir >= card.cost;

    if (card.footprint > 0) {
      const { c0, r0 } = getFootprintBounds(mouseX, mouseY, card.footprint);
      ctx.fillStyle = valid ? 'rgba(46, 213, 115, 0.35)' : 'rgba(255, 71, 87, 0.4)';
      ctx.strokeStyle = valid ? '#2ed573' : '#ff4757';
      ctx.lineWidth = 2;
      ctx.fillRect(c0 * CELL, r0 * CELL, card.footprint * CELL, card.footprint * CELL);
      ctx.strokeRect(c0 * CELL, r0 * CELL, card.footprint * CELL, card.footprint * CELL);
    } else if (card.radiusCells) {
      // Круглый предпросмотр для Обёртки (5.5 клеток)
      ctx.beginPath();
      ctx.arc(mouseX, mouseY, card.radiusCells * CELL, 0, Math.PI * 2);
      ctx.fillStyle = valid ? 'rgba(46, 213, 115, 0.22)' : 'rgba(255, 71, 87, 0.25)';
      ctx.strokeStyle = valid ? '#2ed573' : '#ff4757';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
    }
  }

  // 3. Визуальные эффекты (щит Обёртки, взрывы)
  for (let i = effects.length - 1; i >= 0; i--) {
    const ef = effects[i];
    ef.ttl -= dt;
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2);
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

  // 4. Наземные здания и юниты (сначала земля, потом воздух)
  const sortedEntities = [...entities].sort((a, b) => (a.flying === b.flying ? 0 : a.flying ? 1 : -1));

  sortedEntities.forEach((e) => {
    const spec = CARDS[e.cardId];
    const isBlue = e.team === 1;
    const baseColor = isBlue ? '#3742fa' : '#ff4757';

    // Если юнит летающий — рисуем тень на арене (куда бьют наземные/куда падает тень)
    if (e.flying) {
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 18, e.radius * 0.9, e.radius * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.fill();
    }

    // Отрисовка формы объекта
    if (e.isBuilding && !e.pushable) {
      // Неподвижное здание 4x4 (Мономёт)
      const b = getFootprintBounds(e.x, e.y, e.footprint);
      ctx.fillStyle = baseColor;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.fillRect(b.c0 * CELL + 2, b.r0 * CELL + 2, e.footprint * CELL - 4, e.footprint * CELL - 4);
      ctx.strokeRect(b.c0 * CELL + 2, b.r0 * CELL + 2, e.footprint * CELL - 4, e.footprint * CELL - 4);
    } else if (spec.id === 'pyro') {
      // Пиромеханика: крупный визуальный корпус 7x6 клеток
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.fillStyle = isBlue ? 'rgba(55, 66, 250, 0.75)' : 'rgba(255, 71, 87, 0.75)';
      ctx.strokeStyle = '#ffa502';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, spec.visualW / 2, spec.visualH / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // Круглые юниты и вращающаяся Тележка
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
      ctx.fillStyle = baseColor;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff';
      ctx.stroke();

      // Указатель направления вращения у Тележки
      if (spec.type === 'building_cart') {
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + Math.cos(e.angle) * (e.radius + 6), e.y + Math.sin(e.angle) * (e.radius + 6));
        ctx.strokeStyle = '#ffa502';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    // Ореол щита от Обёртки
    if (e.shield && e.shield > 0) {
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius + 4, 0, Math.PI * 2);
      ctx.strokeStyle = '#00d2d3';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Иконка
    ctx.font = spec.id === 'minions' ? '11px sans-serif' : spec.id === 'pyro' ? '34px sans-serif' : '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.icon, e.x, e.y);

    // Полоска HP и полоска Щита
    const barW = Math.max(18, e.radius * 1.6);
    const barY = e.y - e.radius - 8;
    ctx.fillStyle = '#000';
    ctx.fillRect(e.x - barW / 2, barY, barW, 4);
    ctx.fillStyle = '#2ed573';
    ctx.fillRect(e.x - barW / 2, barY, barW * clamp(e.hp / e.maxHp, 0, 1), 4);

    if (e.shield && e.shield > 0 && e.maxShield > 0) {
      ctx.fillStyle = '#00d2d3';
      ctx.fillRect(e.x - barW / 2, barY - 4, barW * clamp(e.shield / e.maxShield, 0, 1), 3);
    }
  });

  // 5. Снаряды (Пила, Ракеты, Шипы, Стрелы, Параболическое ядро Мономёта)
  projectiles.forEach((p) => {
    if (p.type === 'saw') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(performance.now() / 60);
      ctx.font = '26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🪚', 0, 0);
      ctx.restore();
    } else if (p.type === 'rocket') {
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚀', p.x, p.y);
    } else if (p.type === 'spike') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffa502';
      ctx.fill();
    } else if (p.type === 'homing_arrow') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ff6b81';
      ctx.fill();
    } else if (p.type === 'mortar_shell') {
      const hOffset = (p.height || 0) * 45;
      const scale = 1 + (p.height || 0) * 0.8;
      // Тень ядра на земле
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fill();
      // Само ядро в воздухе
      ctx.beginPath();
      ctx.arc(p.x, p.y - hOffset, 6 * scale, 0, Math.PI * 2);
      ctx.fillStyle = p.team === 1 ? '#5352ed' : '#ff4757';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  });

  // 6. Обновление счёта (целыми процентами) и таймера
  const { blueExact } = calcExactScore();
  const bluePct = Math.round(blueExact);
  const redPct = 100 - bluePct;
  document.getElementById('bluePctText').innerText = `Синие: ${bluePct}%`;
  document.getElementById('redPctText').innerText = `Красные: ${redPct}%`;
  document.getElementById('scoreFill').style.width = bluePct + '%';

  const timerEl = document.getElementById('timerText');
  timerEl.classList.toggle('overtime', isOvertime);
  const mins = Math.floor(gameTime / 60);
  const secs = Math.floor(gameTime % 60).toString().padStart(2, '0');
  timerEl.innerText = (isOvertime ? '⚡ ' : '') + `${mins}:${secs}`;
}

function showGameOver(bluePct, redPct) {
  gameRunning = false;
  showScreen('endScreen');
  const title = document.getElementById('winnerTitle');
  if (bluePct === redPct) {
    title.innerText = 'Ничья!';
    title.style.color = '#fff';
  } else {
    const blueWon = bluePct > redPct;
    const iWon = (myTeam === 1 && blueWon) || (myTeam === 2 && !blueWon);
    title.innerText = iWon ? '🎉 Ты победил!' : '💀 Победил друг!';
    title.style.color = iWon ? '#2ed573' : '#ff4757';
  }
  document.getElementById('finalScoreText').innerText = `Синие: ${bluePct}% — Красные: ${redPct}%`;
}
