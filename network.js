// ================= КОНСТАНТЫ АРЕНЫ (24 x 48 клеток) =================
const COLS = 24;
const ROWS = 48;
const CELL = 15; // Логический размер клетки -> 360 x 720 px
const W = COLS * CELL;
const H = ROWS * CELL;

const BASE_CART_HP = 3000;
const BASE_MINION_HP = 450;

// ================= БАЗА КАРТ =================
const CARDS = {
  cart: {
    id: 'cart', name: 'Тележка', cost: 2, icon: '🛒', type: 'building_cart',
    footprint: 3, mass: 10,
    desc: 'Плавно катится 6 сек, крутится с 2 пушками и упруго толкает всё на пути',
    hp: BASE_CART_HP, dmg: 95, rotSpeed: Math.PI,
    shootStep: Math.PI / 8,
    initialSpeed: 8.5 * CELL,
    moveDuration: 6.0
  },
  minions: {
    id: 'minions', name: 'Армия миньонов', cost: 3, icon: '👾', type: 'unit_swarm',
    footprint: 3, mass: 1, canHitAir: false,
    desc: '15 наземных миньонов, сразу разбегаются в стороны и атакуют землю',
    hp: BASE_MINION_HP, dmg: Math.round(BASE_MINION_HP * 0.225),
    speed: 4.5 * CELL, range: 1.3 * CELL, atkSpeed: 2.0,
    radius: 0.72 * CELL, flying: false
  },
  wrap: {
    id: 'wrap', name: 'Обёртка', cost: 3, icon: '🌯', type: 'spell_shield',
    footprint: 0,
    desc: 'Щит (65% HP Тележки) в радиусе 5.5 клеток, ставится только на союзников',
    shieldHp: Math.round(BASE_CART_HP * 0.65), radiusCells: 5.5
  },
  monomet: {
    id: 'monomet', name: 'Мономёт', cost: 3, icon: '🔫', type: 'building_mortar',
    footprint: 4, mass: Infinity, canHitAir: true,
    desc: 'Бессрочная мортира: бьёт на 20 клеток, x4 урон по воздуху и волна краски',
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
    desc: 'Крупная пила (3 клетки): летит в тыл врага и рикошетит',
    hp: Math.round(BASE_CART_HP * 1.2),
    paintCost: 50, speed: 27 * CELL, radius: 1.5 * CELL
  },
  pyro: {
    id: 'pyro', name: 'Пиромеханика', cost: 5, icon: '🐉', type: 'unit_dragon',
    footprint: 3, mass: 4, canHitAir: true,
    desc: 'Меха-дракон: летающий, дальность 10 кл, сплэш и краска 2.5 кл',
    hp: Math.round(BASE_CART_HP * 1.55),
    dmg: Math.round(BASE_MINION_HP * 0.92),
    speed: 4.1 * CELL, range: 10 * CELL, atkSpeed: 1.0, splashCells: 2.5,
    radius: 1.2 * CELL, flying: true
  },
  rockets: {
    id: 'rockets', name: 'Три ракеты', cost: 2, icon: '🚀', type: 'spell_rockets',
    footprint: 5,
    desc: '3 ракеты из зоны сброса: летят над своими, бьют x11 от миньона',
    dmg: BASE_MINION_HP * 11, speed: 12 * CELL, splashCells: 2.5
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

// Состояние реванша в конце матча
let myRematch = false;
let oppRematch = false;
let oppLeftMatch = false;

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
  if (client && client.connected) {
    payload.sender = myClientId;
    client.publish(roomTopic, JSON.stringify(payload));
  }
}

function startBotMatch() {
  isBotMode = true;
  isHost = true;
  myTeam = 1;
  initDraft();
  showScreen('draftScreen');
}

function connectBroker(code, asHost) {
  isBotMode = false;
  isHost = asHost;
  myTeam = asHost ? 1 : 2;
  roomTopic = 'colorclash1v1/room/' + code;

  if (typeof mqtt === 'undefined') {
    document.getElementById('connError').innerText = 'Библиотека связи ещё загружается, нажми ещё раз через пару секунд.';
    document.getElementById('createBtn').disabled = false;
    document.getElementById('joinBtn').disabled = false;
    return;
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

    if (data.type === 'JOIN_HELLO' && isHost) {
      sendNet({ type: 'HOST_WELCOME' });
      initDraft();
      showScreen('draftScreen');
    } else if (data.type === 'HOST_WELCOME' && !isHost) {
      initDraft();
      showScreen('draftScreen');
    } else if (data.type === 'READY') {
      oppReady = true;
      checkBothReady();
    } else if (data.type === 'START_MATCH' && !isHost) {
      startMatch();
    } else if (data.type === 'PLAY_CARD' && isHost) {
      handlePlayCard(2, data.cardId, W - data.x, H - data.y);
    } else if (data.type === 'STATE' && !isHost) {
      applyClientState(data.state);
    } else if (data.type === 'EMOTE') {
      showEmotePopup(data.emoji, true);
    } else if (data.type === 'GAME_OVER' && !isHost) {
      showGameOver(data.bluePct, data.redPct);
    } else if (data.type === 'REMATCH_VOTE') {
      if (oppLeftMatch) return;
      oppRematch = true;
      updateEndScreenStatus();
      checkBothRematch();
    } else if (data.type === 'START_REMATCH' && !isHost) {
      initDraft();
      showScreen('draftScreen');
    } else if (data.type === 'PLAYER_LEFT') {
      oppLeftMatch = true;
      myRematch = false;
      oppRematch = false;
      updateEndScreenStatus();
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
    sendNet({ type: 'START_MATCH' });
    startMatch();
  }
}

// ================= КОНЕЦ МАТЧА: РЕВАНШ И ВЫХОД =================
function resetEndScreenUI() {
  myRematch = false;
  oppRematch = false;
  oppLeftMatch = false;
  const rematchBtn = document.getElementById('rematchBtn');
  const statusEl = document.getElementById('rematchStatus');
  if (rematchBtn) {
    rematchBtn.style.display = 'inline-block';
    rematchBtn.disabled = false;
    rematchBtn.innerText = '🔄 Играть ещё';
  }
  if (statusEl) {
    statusEl.innerText = '';
    statusEl.style.color = '#a4b0be';
  }
}

function updateEndScreenStatus() {
  const rematchBtn = document.getElementById('rematchBtn');
  const statusEl = document.getElementById('rematchStatus');
  if (!rematchBtn || !statusEl) return;

  if (oppLeftMatch) {
    rematchBtn.style.display = 'none';
    statusEl.style.color = '#ff6b81';
    statusEl.innerText = 'Соперник покинул игру.';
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
    sendNet({ type: 'START_REMATCH' });
    initDraft();
    showScreen('draftScreen');
  }
}

function leaveMatchToMenu() {
  gameRunning = false;
  if (!isBotMode) {
    sendNet({ type: 'PLAYER_LEFT' });
    if (client) {
      try { client.end(true); } catch (e) {}
      client = null;
    }
  }
  isBotMode = false;
  isHost = false;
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

// ================= МЕНЮ ЭМОЦИЙ =================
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

function sendEmote(emoji) {
  closeEmoteMenu();
  showEmotePopup(emoji, false);
  sendNet({ type: 'EMOTE', emoji });
}

function showEmotePopup(emoji, isOpponent) {
  const wrap = document.getElementById('arenaWrap');
  if (!wrap) return;
  const div = document.createElement('div');
  div.className = 'emote-popup';
  div.innerText = emoji;
  div.style.top = isOpponent ? '54px' : 'auto';
  div.style.bottom = isOpponent ? 'auto' : '18px';
  wrap.appendChild(div);
  setTimeout(() => div.remove(), 2000);
}
