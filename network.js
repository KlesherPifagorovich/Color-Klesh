// ================= КОНСТАНТЫ АРЕНЫ (24 x 48 клеток) =================
const COLS = 24;
const ROWS = 48;
const CELL = 15; // Логический размер клетки -> 360 x 720 px
const W = COLS * CELL;
const H = ROWS * CELL;

const BASE_CART_HP = 3000;
const BASE_MINION_HP = 450;

// ================= КАСТОМНЫЕ SVG-ЭМОЦИИ =================
const EMOTES = {
  '37': {
    id: '37',
    label: '37',
    svg: `<svg viewBox="0 0 64 64" width="38" height="38">
      <defs>
        <linearGradient id="g37" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ff9f43"/>
          <stop offset="100%" stop-color="#ee5253"/>
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#g37)" stroke="#fff" stroke-width="3"/>
      <text x="32" y="42" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-weight="900" font-size="28" fill="#fff" stroke="#1e272e" stroke-width="2" paint-order="stroke">37</text>
      <circle cx="50" cy="14" r="4" fill="#ffeaa7"/>
    </svg>`
  },
  'rock': {
    id: 'rock',
    label: 'Взгляд Скалы',
    svg: `<svg viewBox="0 0 64 64" width="38" height="38">
      <circle cx="32" cy="32" r="28" fill="#f6b93b" stroke="#fff" stroke-width="3"/>
      <path d="M13 24 Q20 22 26 25" stroke="#1e272e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M36 17 Q44 10 52 18" stroke="#1e272e" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="20" cy="31" rx="4.5" ry="3" fill="#fff"/>
      <circle cx="20" cy="31" r="2" fill="#1e272e"/>
      <circle cx="44" cy="29" r="6" fill="#fff"/>
      <circle cx="44" cy="29" r="3" fill="#1e272e"/>
      <path d="M23 47 Q33 44 42 46" stroke="#1e272e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  'king_laugh': {
    id: 'king_laugh',
    label: 'Смеющийся король',
    svg: `<svg viewBox="0 0 64 64" width="38" height="38">
      <circle cx="32" cy="35" r="25" fill="#ffbe76" stroke="#fff" stroke-width="2.5"/>
      <polygon points="14,16 20,6 27,14 32,4 37,14 44,6 50,16" fill="#f9ca24" stroke="#e58e26" stroke-width="1.5"/>
      <path d="M16 30 Q22 24 27 30" stroke="#1e272e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M37 30 Q42 24 48 30" stroke="#1e272e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M12 33 Q7 40 12 44 Q16 40 12 33 Z" fill="#00d2d3"/>
      <path d="M52 33 Q57 40 52 44 Q48 40 52 33 Z" fill="#00d2d3"/>
      <path d="M19 39 Q32 56 45 39 Z" fill="#eb4d4b" stroke="#1e272e" stroke-width="2"/>
      <path d="M21 40 Q32 44 43 40" stroke="#fff" stroke-width="3" fill="none"/>
      <path d="M16 42 Q22 54 32 54 Q42 54 48 42" stroke="#6c5ce7" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  'rage': {
    id: 'rage',
    label: 'Злость',
    svg: `<svg viewBox="0 0 64 64" width="38" height="38">
      <circle cx="32" cy="32" r="28" fill="#ff4757" stroke="#fff" stroke-width="3"/>
      <path d="M14 22 L27 28" stroke="#1e272e" stroke-width="4" stroke-linecap="round"/>
      <path d="M50 22 L37 28" stroke="#1e272e" stroke-width="4" stroke-linecap="round"/>
      <circle cx="21" cy="32" r="3.5" fill="#fff"/>
      <circle cx="43" cy="32" r="3.5" fill="#fff"/>
      <rect x="20" y="42" width="24" height="9" rx="3" fill="#fff" stroke="#1e272e" stroke-width="2"/>
      <line x1="26" y1="42" x2="26" y2="51" stroke="#1e272e" stroke-width="2"/>
      <line x1="32" y1="42" x2="32" y2="51" stroke="#1e272e" stroke-width="2"/>
      <line x1="38" y1="42" x2="38" y2="51" stroke="#1e272e" stroke-width="2"/>
    </svg>`
  }
};

// ================= БАЗА КАРТ =================
const CARDS = {
  cart: {
    id: 'cart', name: 'Тележка', cost: 2, icon: '🛒', type: 'building_cart',
    footprint: 3, mass: 10,
    desc: 'Рывок вперёд и торможение 6 сек, 2 пушки с шипами (135 урона)',
    hp: BASE_CART_HP, dmg: 135, rotSpeed: Math.PI,
    shootStep: Math.PI / 8,
    initialSpeed: 13.5 * CELL,
    moveDuration: 6.0
  },
  minions: {
    id: 'minions', name: 'Армия миньонов', cost: 3, icon: '👾', type: 'unit_swarm',
    footprint: 3, mass: 1, canHitAir: false,
    desc: '15 наземных миньонов, разбегаются в стороны и атакуют землю',
    hp: BASE_MINION_HP, dmg: Math.round(BASE_MINION_HP * 0.225),
    speed: 4.5 * CELL, range: 1.3 * CELL, atkSpeed: 2.0,
    radius: 0.72 * CELL, flying: false
  },
  wrap: {
    id: 'wrap', name: 'Обёртка', cost: 3, icon: '🌯', type: 'spell_shield',
    footprint: 0,
    desc: 'Щит (65% HP Тележки) в радиусе 5.5 кл, только на союзников',
    shieldHp: Math.round(BASE_CART_HP * 0.65), radiusCells: 5.5
  },
  monomet: {
    id: 'monomet', name: 'Мономёт', cost: 3, icon: '🔫', type: 'building_mortar',
    footprint: 4, mass: Infinity, canHitAir: true,
    desc: 'Мортира 4×4: бьёт на 20 кл, x4 по воздуху и урон волной краски',
    hp: Math.round(BASE_CART_HP * 1.55), dmg: 420, airMult: 4,
    rangeCells: 20, atkSpeed: 0.35
  },
  cupid: {
    id: 'cupid', name: 'Купидон', cost: 3, icon: '💘', type: 'unit',
    footprint: 3, mass: 2, canHitAir: true,
    desc: 'Наземный стрелок: самонаводящиеся стрелы, x1.5 урона по воздуху',
    hp: Math.round(BASE_CART_HP * 1.1),
    dmg: Math.round(BASE_CART_HP * 1.1 * 0.21),
    airMult: 1.5, speed: 5 * CELL, range: 8 * CELL, atkSpeed: 1.0,
    firstShotDelay: 1.0, radius: 0.7 * CELL, flying: false
  },
  saw: {
    id: 'saw', name: 'Пила', cost: 3, icon: '⚙️', type: 'spell_saw',
    footprint: 3,
    desc: 'Пила 3×3: красит круг диаметром 3 клетки и рикошетит в тыл',
    hp: Math.round(BASE_CART_HP * 1.2),
    paintCost: 50, speed: 27 * CELL, radius: 1.5 * CELL
  },
  pyro: {
    id: 'pyro', name: 'Пиромеханика', cost: 5, icon: '🐉', type: 'unit_dragon',
    footprint: 3, mass: 4, canHitAir: true,
    desc: 'Меха-дракон: пускает огненные шары по прямой, сплэш 2.5 кл',
    hp: Math.round(BASE_CART_HP * 1.55),
    dmg: Math.round(BASE_MINION_HP * 0.92),
    speed: 4.1 * CELL, range: 10 * CELL, atkSpeed: 1.0, splashCells: 2.5,
    fireballSpeed: 15 * CELL,
    radius: 1.2 * CELL, flying: true
  },
  rockets: {
    id: 'rockets', name: 'Три ракеты', cost: 2, icon: '🚀', type: 'spell_rockets',
    footprint: 5,
    desc: '3 сверхбыстрые ракеты: летят над своими, бьют x11 от миньона',
    dmg: BASE_MINION_HP * 11, speed: 24 * CELL, splashCells: 2.5
  }
};

// ================= СЕТЕВОЙ СЛОЙ (MQTT) И БОТ =================
let client = null;
let roomTopic = '';
let isHost = false;
let isBotMode = false;
let myTeam = 1;
let myClientId = 'p_' + Math.random().toString(36).substr(2, 9);
let myDeck = [];
let myReady = false;
let oppReady = false;

let roomPhase = 'idle'; // 'idle' | 'lobby' | 'draft' | 'playing' | 'ended'
let myRematch = false;
let oppRematch = false;
let oppLeftMatch = false;
let lastHostPacketTime = 0;

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let res = '';
  for (let i = 0; i < 4; i++) res += chars[Math.floor(Math.random() * chars.length)];
  return res;
}

function sendNet(payload) {
  if (isBotMode) return;
  if (client && client.connected && roomTopic) {
    payload.sender = myClientId;
    payload.fromHost = isHost;
    client.publish(roomTopic, JSON.stringify(payload));
  }
}

function encodeGrid(gridArr) {
  let str = '';
  for (let r = 0; r < ROWS; r++) {
    const row = gridArr[r];
    for (let c = 0; c < COLS; c++) {
      str += row[c] === 1 ? '1' : '2';
    }
  }
  return str;
}

function startBotMatch() {
  isBotMode = true;
  isHost = true;
  myTeam = 1;
  roomPhase = 'draft';
  initDraft();
  showScreen('draftScreen');
}

function connectBroker(code, asHost) {
  isBotMode = false;
  isHost = asHost;
  myTeam = asHost ? 1 : 2;
  roomTopic = 'colorclash1v1/room/' + code;
  roomPhase = 'lobby';
  oppLeftMatch = false;
  lastHostPacketTime = performance.now();

  if (typeof mqtt === 'undefined') {
    document.getElementById('connError').innerText = 'Библиотека связи ещё загружается, нажми ещё раз через пару секунд.';
    document.getElementById('createBtn').disabled = false;
    document.getElementById('joinBtn').disabled = false;
    return;
  }

  if (client) {
    try { client.end(true); } catch (e) {}
  }

  const brokerUrl = 'wss://' + 'broker.' + 'hivemq.com' + ':8884/mqtt';
  client = mqtt.connect(brokerUrl);

  client.on('connect', () => {
    document.getElementById('connError').innerText = '';
    client.subscribe(roomTopic, (err) => {
      if (err) {
        document.getElementById('connError').innerText = 'Ошибка подписки на комнату';
        return;
      }
      if (isHost) {
        document.getElementById('hostStatus').innerText = 'Ожидание подключения друга...';
      } else {
        sendNet({ type: 'JOIN_HELLO' });
      }
    });
  });

  client.on('message', (topic, message) => {
    if (topic !== roomTopic) return;
    let data;
    try { data = JSON.parse(message.toString()); } catch (e) { return; }
    if (data.sender === myClientId) return;

    if (!isHost && data.fromHost) {
      lastHostPacketTime = performance.now();
    }

    if (data.type === 'JOIN_HELLO' && isHost) {
      if (roomPhase !== 'lobby' || oppLeftMatch) {
        sendNet({ type: 'ROOM_BUSY', target: data.sender });
        return;
      }
      roomPhase = 'draft';
      sendNet({ type: 'HOST_WELCOME' });
      initDraft();
      showScreen('draftScreen');
    } else if (data.type === 'ROOM_BUSY' && !isHost) {
      if (data.target && data.target !== myClientId) return;
      document.getElementById('connError').innerText = 'Матч уже идёт или завершён. Создай новую комнату.';
      document.getElementById('joinBtn').disabled = false;
      try { client.end(true); } catch (e) {}
      client = null;
    } else if (data.type === 'HOST_WELCOME' && !isHost) {
      if (roomPhase !== 'lobby') return;
      roomPhase = 'draft';
      lastHostPacketTime = performance.now();
      initDraft();
      showScreen('draftScreen');
    } else if (data.type === 'READY') {
      oppReady = true;
      checkBothReady();
    } else if (data.type === 'START_MATCH' && !isHost) {
      roomPhase = 'playing';
      lastHostPacketTime = performance.now();
      startMatch();
    } else if (data.type === 'PLAY_CARD' && isHost) {
      if (roomPhase === 'playing') {
        handlePlayCard(2, data.cardId, W - data.x, H - data.y);
      }
    } else if (data.type === 'STATE' && !isHost) {
      if (roomPhase === 'playing') {
        lastHostPacketTime = performance.now();
        applyClientState(data.state);
      }
    } else if (data.type === 'EMOTE') {
      showEmotePopup(data.emoteId || data.emoji, true);
    } else if (data.type === 'GAME_OVER' && !isHost) {
      roomPhase = 'ended';
      showGameOver(data.bluePct, data.redPct);
    } else if (data.type === 'REMATCH_VOTE') {
      if (oppLeftMatch) return;
      oppRematch = true;
      updateEndScreenStatus();
      checkBothRematch();
    } else if (data.type === 'START_REMATCH' && !isHost) {
      roomPhase = 'draft';
      initDraft();
      showScreen('draftScreen');
    } else if (data.type === 'PLAYER_LEFT') {
      handleOpponentLeft(Boolean(data.fromHost));
    }
  });

  // Если брокер разорвал соединение во время матча/драфта у клиента — завершаем бой
  client.on('close', () => {
    if (!isBotMode && !isHost && (roomPhase === 'playing' || roomPhase === 'draft')) {
      handleOpponentLeft(true);
    }
  });

  client.on('offline', () => {
    if (!isBotMode && !isHost && (roomPhase === 'playing' || roomPhase === 'draft')) {
      handleOpponentLeft(true);
    }
  });

  client.on('error', () => {
    document.getElementById('connError').innerText = 'Ошибка соединения с брокером. Проверь интернет.';
  });
}

function createRoom() {
  const code = generateCode();
  document.getElementById('createBtn').disabled = true;
  document.getElementById('hostInfo').style.display = 'block';
  document.getElementById('roomCodeDisplay').innerText = code;
  connectBroker(code, true);
}

function joinRoom() {
  const code = document.getElementById('joinCodeInput').value.trim().toUpperCase();
  if (code.length < 4) return;
  document.getElementById('joinBtn').disabled = true;
  document.getElementById('connError').innerText = 'Подключение...';
  connectBroker(code, false);
}

// ================= ДРАФТ КОЛОДЫ =================
function initDraft() {
  myDeck = [];
  myReady = false;
  oppReady = false;
  document.getElementById('readyBtn').disabled = true;
  document.getElementById('readyStatus').innerText = '';
  document.getElementById('draftCounter').innerText = 'Выбрано: 0 / 6';

  const gridEl = document.getElementById('allCardsGrid');
  gridEl.innerHTML = '';
  Object.values(CARDS).forEach(card => {
    const el = document.createElement('div');
    el.className = 'draft-card';
    const sizeText = card.footprint > 0 ? `${card.footprint}×${card.footprint}` : 'Везде';
    el.innerHTML = `
      <div class="cost">${card.cost}</div>
      <div class="size-tag">${sizeText}</div>
      <div class="icon">${card.icon}</div>
      <div class="name">${card.name}</div>
      <div class="desc">${card.desc}</div>
    `;
    el.onclick = () => {
      if (myReady) return;
      const idx = myDeck.indexOf(card.id);
      if (idx > -1) {
        myDeck.splice(idx, 1);
        el.classList.remove('selected');
      } else if (myDeck.length < 6) {
        myDeck.push(card.id);
        el.classList.add('selected');
      }
      document.getElementById('draftCounter').innerText = `Выбрано: ${myDeck.length} / 6`;
      document.getElementById('readyBtn').disabled = myDeck.length !== 6;
    };
    gridEl.appendChild(el);
  });
}

function confirmDeck() {
  if (myDeck.length !== 6) return;
  myReady = true;
  document.getElementById('readyBtn').disabled = true;
  if (isBotMode) {
    oppReady = true;
    checkBothReady();
    return;
  }
  document.getElementById('readyStatus').innerText = 'Ждём, пока друг соберёт колоду...';
  sendNet({ type: 'READY' });
  checkBothReady();
}

function checkBothReady() {
  if (myReady && oppReady && isHost) {
    roomPhase = 'playing';
    sendNet({ type: 'START_MATCH' });
    startMatch();
  }
}

// ================= КОНЕЦ МАТЧА И ОТКЛЮЧЕНИЕ ХОСТА / СОПЕРНИКА =================
function handleOpponentLeft(wasHost = false) {
  if (oppLeftMatch) return;
  oppLeftMatch = true;
  myRematch = false;
  oppRematch = false;

  const leaveMsg = (wasHost || !isHost)
    ? 'Создатель комнаты покинул игру'
    : 'Соперник покинул игру';

  if (gameRunning || roomPhase === 'playing' || roomPhase === 'draft') {
    gameRunning = false;
    roomPhase = 'ended';
    if (typeof closeEmoteMenu === 'function') closeEmoteMenu();
    resetEndScreenUI();
    showScreen('endScreen');
    const title = document.getElementById('winnerTitle');
    title.innerText = '🚪 ' + leaveMsg;
    title.style.color = '#ffa502';
    const { blueExact } = calcExactScore();
    const bluePct = Math.round(blueExact);
    document.getElementById('finalScoreText').innerText = `Синие: ${bluePct}% — Красные: ${100 - bluePct}%`;
  }
  updateEndScreenStatus(leaveMsg);
}

function resetEndScreenUI() {
  myRematch = false;
  oppRematch = false;
  const rematchBtn = document.getElementById('rematchBtn');
  const statusEl = document.getElementById('rematchStatus');
  if (rematchBtn) {
    rematchBtn.style.display = oppLeftMatch ? 'none' : 'inline-block';
    rematchBtn.disabled = false;
    rematchBtn.innerText = '🔄 Играть ещё';
  }
  if (statusEl) {
    statusEl.innerText = oppLeftMatch ? 'Создатель комнаты покинул игру.' : '';
    statusEl.style.color = oppLeftMatch ? '#ff6b81' : '#a4b0be';
  }
}

function updateEndScreenStatus(customLeaveMsg) {
  const rematchBtn = document.getElementById('rematchBtn');
  const statusEl = document.getElementById('rematchStatus');
  if (!rematchBtn || !statusEl) return;

  if (oppLeftMatch) {
    rematchBtn.style.display = 'none';
    statusEl.style.color = '#ff6b81';
    statusEl.innerText = customLeaveMsg || (!isHost ? 'Создатель комнаты покинул игру.' : 'Соперник покинул игру.');
    return;
  }

  if (myRematch && !oppRematch) {
    rematchBtn.disabled = true;
    rematchBtn.innerText = '⏳ Ожидание второго игрока...';
    statusEl.style.color = '#ffa502';
    statusEl.innerText = 'Ожидание второго игрока...';
  } else if (!myRematch && oppRematch) {
    statusEl.style.color = '#2ed573';
    statusEl.innerText = 'Соперник хочет сыграть ещё!';
  }
}

function requestRematch() {
  if (oppLeftMatch) return;
  if (isBotMode) {
    roomPhase = 'draft';
    initDraft();
    showScreen('draftScreen');
    return;
  }
  myRematch = true;
  updateEndScreenStatus();
  sendNet({ type: 'REMATCH_VOTE' });
  checkBothRematch();
}

function checkBothRematch() {
  if (myRematch && oppRematch && isHost && !oppLeftMatch) {
    roomPhase = 'draft';
    sendNet({ type: 'START_REMATCH' });
    initDraft();
    showScreen('draftScreen');
  }
}

function leaveMatchToMenu() {
  gameRunning = false;
  roomPhase = 'idle';
  if (!isBotMode) {
    sendNet({ type: 'PLAYER_LEFT' });
    if (client) {
      try { client.end(true); } catch (e) {}
      client = null;
    }
  }
  isBotMode = false;
  isHost = false;
  oppLeftMatch = false;
  roomTopic = '';

  const createBtn = document.getElementById('createBtn');
  const joinBtn = document.getElementById('joinBtn');
  const hostInfo = document.getElementById('hostInfo');
  const connErr = document.getElementById('connError');
  if (createBtn) createBtn.disabled = false;
  if (joinBtn) joinBtn.disabled = false;
  if (hostInfo) hostInfo.style.display = 'none';
  if (connErr) connErr.innerText = '';
  showScreen('lobbyScreen');
}

// Уведомляем соперника при закрытии/перезагрузке вкладки
window.addEventListener('beforeunload', () => {
  if (!isBotMode && client && client.connected && roomTopic && roomPhase !== 'idle') {
    sendNet({ type: 'PLAYER_LEFT' });
  }
});

// ================= МЕНЮ КАСТОМНЫХ ЭМОЦИЙ =================
function toggleEmoteMenu(e) {
  if (e) e.stopPropagation();
  const popup = document.getElementById('emotePickerPopup');
  if (!popup) return;
  popup.style.display = popup.style.display === 'flex' ? 'none' : 'flex';
}

function closeEmoteMenu() {
  const popup = document.getElementById('emotePickerPopup');
  if (popup) popup.style.display = 'none';
}

document.addEventListener('click', (e) => {
  const popup = document.getElementById('emotePickerPopup');
  const toggleBtn = document.getElementById('emoteToggleBtn');
  if (!popup || popup.style.display !== 'flex') return;
  if (!popup.contains(e.target) && (!toggleBtn || !toggleBtn.contains(e.target))) {
    popup.style.display = 'none';
  }
});

function sendEmote(emoteId) {
  closeEmoteMenu();
  showEmotePopup(emoteId, false);
  sendNet({ type: 'EMOTE', emoteId });
}

function showEmotePopup(emoteId, isOpponent) {
  const wrap = document.getElementById('arenaWrap');
  if (!wrap) return;
  const div = document.createElement('div');
  div.className = 'emote-popup';
  const em = EMOTES[emoteId];
  if (em) {
    div.innerHTML = em.svg;
  } else {
    div.innerText = emoteId;
  }
  div.style.top = isOpponent ? '54px' : 'auto';
  div.style.bottom = isOpponent ? 'auto' : '18px';
  wrap.appendChild(div);
  setTimeout(() => div.remove(), 2000);
}
