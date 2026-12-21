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
  'tigrets': {
    id: 'tigrets',
    label: 'Тигрец',
    svg: `<svg viewBox="0 0 64 64" width="38" height="38">
      <path d="M32 61 C12 48 5 36 5 25 C5 16 12 11 20 11 C25 11 29 14 32 18 C35 14 39 11 44 11 C52 11 59 16 59 25 C59 36 52 48 32 61 Z" fill="#ff3f6c" stroke="#fff" stroke-width="2.5"/>
      <polygon points="32,12 29,21 35,21" fill="#ffeaa7" stroke="#e1b12c" stroke-width="1"/>
      <polygon points="21,22 18,15 25,19" fill="#ffffff" stroke="#b2bec3" stroke-width="1"/>
      <polygon points="43,22 46,15 39,19" fill="#ffffff" stroke="#b2bec3" stroke-width="1"/>
      <circle cx="24" cy="21" r="5" fill="#d980fa"/>
      <circle cx="32" cy="19" r="5.5" fill="#fda7df"/>
      <circle cx="40" cy="21" r="5" fill="#be2edd"/>
      <circle cx="20" cy="28" r="4" fill="#fda7df"/>
      <circle cx="44" cy="28" r="4" fill="#d980fa"/>
      <ellipse cx="32" cy="30" rx="11" ry="9.5" fill="#ffffff" stroke="#dfe6e9" stroke-width="1"/>
      <ellipse cx="27.5" cy="30" rx="3" ry="3.8" fill="#1e272e"/>
      <circle cx="27.5" cy="30.5" r="2.2" fill="#2ed573"/>
      <circle cx="26.8" cy="28.8" r="1.1" fill="#fff"/>
      <ellipse cx="36.5" cy="30" rx="3" ry="3.8" fill="#1e272e"/>
      <circle cx="36.5" cy="30.5" r="2.2" fill="#2ed573"/>
      <circle cx="35.8" cy="28.8" r="1.1" fill="#fff"/>
      <path d="M29.5 34.5 Q32 37 34.5 34.5" stroke="#ff4757" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <rect x="17" y="34" width="6" height="10" rx="3" fill="#ffffff" stroke="#b2bec3" stroke-width="1" transform="rotate(-18 20 39)"/>
      <rect x="41" y="34" width="6" height="10" rx="3" fill="#ffffff" stroke="#b2bec3" stroke-width="1" transform="rotate(18 44 39)"/>
      <text x="32" y="11" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="13.5" fill="#ffeaa7" stroke="#1e272e" stroke-width="3" paint-order="stroke">Тигрец</text>
    </svg>`
  },
  'cry': {
    id: 'cry',
    label: 'Плач',
    svg: `<svg viewBox="0 0 64 64" width="38" height="38">
      <circle cx="32" cy="32" r="28" fill="#f6b93b" stroke="#fff" stroke-width="3"/>
      <path d="M18 32 L14 55 L23 55 L23 32 Z" fill="#00a8ff" opacity="0.88"/>
      <path d="M41 32 L41 55 L50 55 L46 32 Z" fill="#00a8ff" opacity="0.88"/>
      <path d="M13 24 Q18 19 25 22" stroke="#1e272e" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <path d="M51 24 Q46 19 39 22" stroke="#1e272e" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="20.5" cy="29.5" rx="4.2" ry="3.5" fill="#fff"/>
      <circle cx="20.5" cy="30" r="2" fill="#1e272e"/>
      <ellipse cx="43.5" cy="29.5" rx="4.2" ry="3.5" fill="#fff"/>
      <circle cx="43.5" cy="30" r="2" fill="#1e272e"/>
      <path d="M22 47 Q27 40 32 43 Q37 40 42 47" stroke="#1e272e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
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
    desc: 'Мощный рывок на 50% поля и плавное торможение 6 сек, 2 пушки',
    hp: BASE_CART_HP, dmg: 135, rotSpeed: (Math.PI * 2) / 2.5,
    shootStep: Math.PI / 8,
    slideDist: H * 0.50,
    moveDuration: 6.0
  },
  minions: {
    id: 'minions', name: 'Армия миньонов', cost: 3, icon: '👾', type: 'unit_swarm',
    footprint: 3, mass: 1, canHitAir: false,
    desc: '15 наземных миньонов (3 волны по 5), атакуют землю',
    hp: BASE_MINION_HP, dmg: 99,
    speed: 4.5 * CELL, range: 1.3 * CELL, atkSpeed: 2.0,
    radius: 0.72 * CELL, flying: false
  },
  wrap: {
    id: 'wrap', name: 'Обёртка', cost: 3, icon: '🌯', type: 'spell_shield',
    footprint: 0,
    desc: 'Щит 1950 HP (делится между одинаковыми юнитами в радиусе 5.5 кл)',
    shieldHp: 1950, radiusCells: 5.5
  },
  monomet: {
    id: 'monomet', name: 'Мономёт', cost: 3, icon: '🔫', type: 'building_mortar',
    footprint: 4, mass: Infinity, canHitAir: true,
    desc: 'Мортира 4×4: 1000 урона по земле и воздуху с волной краски',
    hp: Math.round(BASE_CART_HP * 1.55), dmg: 1000, airMult: 1,
    rangeCells: 20, atkSpeed: 0.35
  },
  cupid: {
    id: 'cupid', name: 'Купидон', cost: 3, icon: '💘', type: 'unit',
    footprint: 3, mass: 2, canHitAir: true,
    desc: 'Наземный стрелок: 500 урона (750 по воздуху), скорость 0.95/с',
    hp: 2850,
    dmg: 500,
    airMult: 1.5, speed: 5 * CELL, range: 8 * CELL, atkSpeed: 0.95,
    firstShotDelay: 1.0, radius: 0.7 * CELL, flying: false
  },
  saw: {
    id: 'saw', name: 'Пила', cost: 3, icon: '⚙️', type: 'spell_saw',
    footprint: 3,
    desc: 'Пила 3×3: летит вперёд с наклоном к центру (до 30° от края)',
    hp: Math.round(BASE_CART_HP * 1.2),
    paintCost: 50, speed: 27 * CELL, radius: 1.5 * CELL
  },
  pyro: {
    id: 'pyro', name: 'Пиромеханика', cost: 5, icon: '🐉', type: 'unit_dragon',
    footprint: 3, mass: 4, canHitAir: true,
    desc: 'Меха-дракон (3500 HP): огненные шары по 420 урона, сплэш 2.5 кл',
    hp: 3500,
    dmg: 420,
    speed: 4.1 * CELL, range: 10 * CELL, atkSpeed: 0.95, splashCells: 2.5,
    fireballSpeed: 15 * CELL,
    radius: 1.2 * CELL, flying: true
  },
  rockets: {
    id: 'rockets', name: 'Три ракеты', cost: 2, icon: '🚀', type: 'spell_rockets',
    footprint: 5,
    desc: '3 быстрые ракеты: бьют по земле и воздуху (1500 урона каждая)',
    dmg: 1500, speed: 30 * CELL, splashCells: 2.5
  }
};

// ================= СЕТЕВОЙ СЛОЙ (MQTT) И БОТ =================
let client = null;
let roomTopic = '';
let currentRoomCode = '';
let isHost = false;
let isBotMode = false;
let myTeam = 1;
let myClientId = 'p_' + Math.random().toString(36).substr(2, 9);
let myDeck = [];
let myReady = false;
let oppReady = false;

// Настройки драфта бота
let botRandomDeck = true;
let botCustomDeck = [];
let draftStep = 'player'; // 'player' | 'bot'

let roomPhase = 'idle'; // 'idle' | 'lobby' | 'draft' | 'playing' | 'ended'
let myRematch = false;
let oppRematch = false;
let oppLeftMatch = false;

// Двусторонний Heartbeat (PING / PONG)
const HEARTBEAT_TIMEOUT_MS = 12000;
let lastHostPacketTime = 0;
let lastClientPacketTime = 0;
let clientPingTimer = null;
let draftWatchdogTimer = null;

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

function copyRoomCode() {
  const codeEl = document.getElementById('roomCodeDisplay');
  const code = currentRoomCode || (codeEl ? codeEl.innerText.trim() : '');
  if (!code || code === '----') return;

  const showCopiedHint = () => {
    const hintEl = document.getElementById('copyCodeHint');
    if (!hintEl) return;
    hintEl.innerText = '✅ Код скопирован!';
    hintEl.style.color = '#2ed573';
    clearTimeout(hintEl._timer);
    hintEl._timer = setTimeout(() => {
      hintEl.innerText = 'Нажми на код, чтобы скопировать';
      hintEl.style.color = '#a4b0be';
    }, 1500);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(code).then(showCopiedHint).catch(() => {
      fallbackCopyText(code, showCopiedHint);
    });
  } else {
    fallbackCopyText(code, showCopiedHint);
  }
}

function fallbackCopyText(text, onSuccess) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try {
    if (document.execCommand('copy') && onSuccess) onSuccess();
  } catch (e) {}
  document.body.removeChild(ta);
}

function sendNet(payload) {
  if (isBotMode) return;
  if (client && client.connected && roomTopic) {
    payload.sender = myClientId;
    payload.fromHost = isHost;
    client.publish(roomTopic, JSON.stringify(payload));
  }
}

function startClientPingLoop() {
  stopClientPingLoop();
  if (isHost || isBotMode) return;
  clientPingTimer = setInterval(() => {
    if (!isHost && !isBotMode && client && client.connected && roomTopic && !oppLeftMatch && (roomPhase === 'draft' || roomPhase === 'playing')) {
      sendNet({ type: 'PING' });
    }
  }, 1500);
}

function stopClientPingLoop() {
  if (clientPingTimer) {
    clearInterval(clientPingTimer);
    clientPingTimer = null;
  }
}

function startDraftWatchdog() {
  stopDraftWatchdog();
  if (isBotMode) return;
  draftWatchdogTimer = setInterval(() => {
    if (isBotMode || oppLeftMatch || roomPhase !== 'draft') {
      if (roomPhase !== 'draft') stopDraftWatchdog();
      return;
    }
    const now = performance.now();
    if (isHost && lastClientPacketTime > 0 && (now - lastClientPacketTime) > HEARTBEAT_TIMEOUT_MS) {
      stopDraftWatchdog();
      handleOpponentLeft(false);
    } else if (!isHost && lastHostPacketTime > 0 && (now - lastHostPacketTime) > HEARTBEAT_TIMEOUT_MS) {
      stopDraftWatchdog();
      sendNet({ type: 'PLAYER_LEFT' });
      handleOpponentLeft(true);
    }
  }, 1000);
}

function stopDraftWatchdog() {
  if (draftWatchdogTimer) {
    clearInterval(draftWatchdogTimer);
    draftWatchdogTimer = null;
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
  oppLeftMatch = false;
  roomPhase = 'draft';
  initDraft();
  showScreen('draftScreen');
}

function connectBroker(code, asHost) {
  isBotMode = false;
  isHost = asHost;
  myTeam = asHost ? 1 : 2;
  currentRoomCode = code;
  roomTopic = 'colorclash1v1/room/' + code;
  roomPhase = 'lobby';
  oppLeftMatch = false;
  const now = performance.now();
  lastHostPacketTime = now;
  lastClientPacketTime = now;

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
    if (isHost && !data.fromHost) {
      lastClientPacketTime = performance.now();
    }

    if (data.type === 'PING' && isHost) {
      if (!oppLeftMatch && (roomPhase === 'draft' || roomPhase === 'playing')) {
        sendNet({ type: 'PONG' });
      }
      return;
    }
    if (data.type === 'PONG' && !isHost) {
      return;
    }

    if (data.type === 'JOIN_HELLO' && isHost) {
      if (roomPhase !== 'lobby' || oppLeftMatch) {
        sendNet({ type: 'ROOM_BUSY', target: data.sender });
        return;
      }
      roomPhase = 'draft';
      lastClientPacketTime = performance.now();
      sendNet({ type: 'HOST_WELCOME' });
      startDraftWatchdog();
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
      startClientPingLoop();
      startDraftWatchdog();
      initDraft();
      showScreen('draftScreen');
    } else if (data.type === 'READY') {
      oppReady = true;
      checkBothReady();
    } else if (data.type === 'START_MATCH' && !isHost) {
      stopDraftWatchdog();
      roomPhase = 'playing';
      lastHostPacketTime = performance.now();
      startClientPingLoop();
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
      stopClientPingLoop();
      showGameOver(data.bluePct, data.redPct);
    } else if (data.type === 'REMATCH_VOTE') {
      if (oppLeftMatch) return;
      oppRematch = true;
      updateEndScreenStatus();
      checkBothRematch();
    } else if (data.type === 'START_REMATCH' && !isHost) {
      roomPhase = 'draft';
      lastHostPacketTime = performance.now();
      startClientPingLoop();
      startDraftWatchdog();
      initDraft();
      showScreen('draftScreen');
    } else if (data.type === 'PLAYER_LEFT') {
      handleOpponentLeft(Boolean(data.fromHost));
    }
  });

  client.on('close', () => {
    stopClientPingLoop();
    stopDraftWatchdog();
    if (!isBotMode && (roomPhase === 'playing' || roomPhase === 'draft' || roomPhase === 'ended')) {
      if (isHost) {
        stopHostDueToDisconnect();
      } else {
        handleOpponentLeft(true);
      }
    }
  });

  client.on('offline', () => {
    stopClientPingLoop();
    stopDraftWatchdog();
    if (!isBotMode && (roomPhase === 'playing' || roomPhase === 'draft' || roomPhase === 'ended')) {
      if (isHost) {
        stopHostDueToDisconnect();
      } else {
        handleOpponentLeft(true);
      }
    }
  });

  client.on('error', () => {
    document.getElementById('connError').innerText = 'Ошибка соединения с брокером. Проверь интернет.';
  });
}

function createRoom() {
  const code = generateCode();
  currentRoomCode = code;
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

// ================= ДРАФТ КОЛОДЫ (ИГРОК И БОТ) =================
function onToggleBotRandomDeck(checked) {
  botRandomDeck = checked;
  const hintEl = document.getElementById('botDraftHint');
  const readyBtn = document.getElementById('readyBtn');

  if (botRandomDeck) {
    draftStep = 'player';
    botCustomDeck = [];
    if (hintEl) hintEl.innerText = 'Бот возьмёт 6 случайных карт перед началом боя.';
    if (readyBtn) readyBtn.innerText = 'В бой!';
    renderDraftCards();
  } else {
    if (hintEl) {
      hintEl.innerText = draftStep === 'player'
        ? 'Шаг 1: выбери свои 6 карт, затем нажми «Далее: колода бота».'
        : 'Шаг 2: выбери 6 карт для колоды бота.';
    }
    if (readyBtn) {
      readyBtn.innerText = draftStep === 'player' ? 'Далее: колода бота →' : 'В бой!';
    }
  }
}

function renderDraftCards() {
  const titleEl = document.getElementById('draftTitle');
  const counterEl = document.getElementById('draftCounter');
  const readyBtn = document.getElementById('readyBtn');
  const activeArr = draftStep === 'bot' ? botCustomDeck : myDeck;

  if (titleEl) {
    titleEl.innerText = draftStep === 'bot' ? '🤖 Колода бота' : 'Твоя колода';
    titleEl.style.color = draftStep === 'bot' ? '#ff6b81' : '#fff';
  }
  if (counterEl) {
    counterEl.innerText = `Выбрано: ${activeArr.length} / 6`;
  }
  if (readyBtn) {
    readyBtn.disabled = activeArr.length !== 6 || myReady;
    if (isBotMode && !botRandomDeck && draftStep === 'player') {
      readyBtn.innerText = 'Далее: колода бота →';
    } else {
      readyBtn.innerText = 'В бой!';
    }
  }

  const gridEl = document.getElementById('allCardsGrid');
  gridEl.innerHTML = '';
  Object.values(CARDS).forEach(card => {
    const el = document.createElement('div');
    el.className = 'draft-card' + (activeArr.includes(card.id) ? ' selected' : '');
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
      const targetArr = draftStep === 'bot' ? botCustomDeck : myDeck;
      const idx = targetArr.indexOf(card.id);
      if (idx > -1) {
        targetArr.splice(idx, 1);
        el.classList.remove('selected');
      } else if (targetArr.length < 6) {
        targetArr.push(card.id);
        el.classList.add('selected');
      }
      if (counterEl) counterEl.innerText = `Выбрано: ${targetArr.length} / 6`;
      if (readyBtn) readyBtn.disabled = targetArr.length !== 6;
    };
    gridEl.appendChild(el);
  });
}

function initDraft() {
  myDeck = [];
  myReady = false;
  oppReady = false;
  draftStep = 'player';
  if (!isBotMode) {
    botRandomDeck = true;
    botCustomDeck = [];
  } else if (botRandomDeck) {
    botCustomDeck = [];
  }

  const botBox = document.getElementById('botDraftBox');
  const chkBotRand = document.getElementById('chkBotRandomDeck');
  if (botBox) botBox.style.display = isBotMode ? 'flex' : 'none';
  if (chkBotRand) chkBotRand.checked = botRandomDeck;

  document.getElementById('readyStatus').innerText = '';
  onToggleBotRandomDeck(botRandomDeck);
  renderDraftCards();
}

function confirmDeck() {
  if (isBotMode && !botRandomDeck && draftStep === 'player') {
    if (myDeck.length !== 6) return;
    draftStep = 'bot';
    botCustomDeck = [];
    const hintEl = document.getElementById('botDraftHint');
    if (hintEl) hintEl.innerText = 'Шаг 2: выбери 6 карт для колоды бота.';
    renderDraftCards();
    return;
  }

  const activeArr = draftStep === 'bot' ? botCustomDeck : myDeck;
  if (activeArr.length !== 6) return;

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
    stopDraftWatchdog();
    roomPhase = 'playing';
    lastClientPacketTime = performance.now();
    sendNet({ type: 'START_MATCH' });
    startMatch();
  }
}

// ================= КОНЕЦ МАТЧА И ОТКЛЮЧЕНИЕ ХОСТА / СОПЕРНИКА =================
function resetDebugOptions() {
  if (typeof debugShowHp !== 'undefined') debugShowHp = false;
  if (typeof debugShowStats !== 'undefined') debugShowStats = false;
  if (typeof debugInfElixir !== 'undefined') debugInfElixir = false;
  if (typeof debugPauseTimer !== 'undefined') debugPauseTimer = false;
  if (typeof debugDisableBot !== 'undefined') debugDisableBot = false;
  if (typeof syncAdminCheckboxes === 'function') syncAdminCheckboxes();
  if (typeof closeAdminPanel === 'function') closeAdminPanel();
}

function stopHostDueToDisconnect() {
  if (roomPhase === 'ended' || roomPhase === 'idle') return;
  gameRunning = false;
  roomPhase = 'ended';
  oppLeftMatch = true;
  stopDraftWatchdog();
  resetDebugOptions();
  if (typeof closeEmoteMenu === 'function') closeEmoteMenu();
  resetEndScreenUI('Соперник покинул игру');
  showScreen('endScreen');
  const title = document.getElementById('winnerTitle');
  title.innerText = '🚪 Соперник покинул игру';
  title.style.color = '#ffa502';
  const { blueExact } = calcExactScore();
  const bluePct = Math.round(blueExact);
  document.getElementById('finalScoreText').innerText = `Синие: ${bluePct}% — Красные: ${100 - bluePct}%`;
}

function handleOpponentLeft(wasHost = false) {
  if (oppLeftMatch) return;
  oppLeftMatch = true;
  myRematch = false;
  oppRematch = false;
  stopClientPingLoop();
  stopDraftWatchdog();
  resetDebugOptions();

  const leaveMsg = 'Соперник покинул игру';

  if (gameRunning || roomPhase === 'playing' || roomPhase === 'draft') {
    gameRunning = false;
    roomPhase = 'ended';
    if (typeof closeEmoteMenu === 'function') closeEmoteMenu();
    resetEndScreenUI(leaveMsg);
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

function resetEndScreenUI(customLeaveMsg) {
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
    statusEl.innerText = oppLeftMatch ? (customLeaveMsg || 'Соперник покинул игру') : '';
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
    statusEl.innerText = customLeaveMsg || 'Соперник покинул игру';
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
    lastClientPacketTime = performance.now();
    sendNet({ type: 'START_REMATCH' });
    startDraftWatchdog();
    initDraft();
    showScreen('draftScreen');
  }
}

function leaveMatchToMenu() {
  gameRunning = false;
  roomPhase = 'idle';
  stopClientPingLoop();
  stopDraftWatchdog();
  resetDebugOptions();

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
  currentRoomCode = '';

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

// Защита от зависания при возврате во вкладку (visibilitychange) и закрытии страницы (beforeunload / pagehide)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (roomPhase === 'ended' || oppLeftMatch) {
      gameRunning = false;
    } else if (isHost && !isBotMode && (roomPhase === 'playing' || roomPhase === 'draft')) {
      if (lastClientPacketTime > 0 && (performance.now() - lastClientPacketTime) > HEARTBEAT_TIMEOUT_MS) {
        handleOpponentLeft(false);
      }
    } else if (!isHost && !isBotMode && (roomPhase === 'playing' || roomPhase === 'draft')) {
      if (lastHostPacketTime > 0 && (performance.now() - lastHostPacketTime) > HEARTBEAT_TIMEOUT_MS) {
        sendNet({ type: 'PLAYER_LEFT' });
        handleOpponentLeft(true);
      }
    }
  }
});

function notifyTabClosing() {
  if (!isBotMode && client && client.connected && roomTopic && roomPhase !== 'idle') {
    sendNet({ type: 'PLAYER_LEFT' });
  }
}

window.addEventListener('beforeunload', notifyTabClosing);
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) notifyTabClosing();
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
