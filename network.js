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
    footprint: 3,
    desc: 'Катится на 50% поля, крутится с 2 пушками и стреляет каждые 22.5°',
    hp: BASE_CART_HP, dmg: 95, rotSpeed: Math.PI,
    shootStep: Math.PI / 8
  },
  minions: {
    id: 'minions', name: 'Армия миньонов', cost: 3, icon: '👾', type: 'unit_swarm',
    footprint: 3,
    desc: '15 миньонов появляются кучно и разбегаются в стороны, идут на врагов',
    hp: BASE_MINION_HP, dmg: Math.round(BASE_MINION_HP * 0.225),
    speed: 4.5 * CELL, range: 1.3 * CELL, atkSpeed: 2.0,
    radius: 0.85 * CELL, // Увеличенный хитбокс расталкивает миньонов при спавне
    flying: false
  },
  wrap: {
    id: 'wrap', name: 'Обёртка', cost: 3, icon: '🌯', type: 'spell_shield',
    footprint: 0,
    desc: 'Щит (~0.65 от HP Тележки) в радиусе 5.5 клеток, обновляется',
    shieldHp: Math.round(BASE_CART_HP * 0.65), // 1950 HP (нерф в ~1.5 раза)
    radiusCells: 5.5
  },
  monomet: {
    id: 'monomet', name: 'Мономёт', cost: 3, icon: '🔫', type: 'building_mortar',
    footprint: 4,
    desc: 'Стреляет навесом из центра на 20 клеток, x4 урон по воздуху и волна краски',
    hp: Math.round(BASE_CART_HP * 1.55), dmg: 420, airMult: 4,
    rangeCells: 20, atkSpeed: 0.35, lifeTime: 35
  },
  cupid: {
    id: 'cupid', name: 'Купидон', cost: 3, icon: '💘', type: 'unit',
    footprint: 3,
    desc: 'Наземный стрелок: самонаводящиеся стрелы, x1.5 урона по воздуху',
    hp: Math.round(BASE_CART_HP * 1.1),
    dmg: Math.round(BASE_CART_HP * 1.1 * 0.21),
    airMult: 1.5, speed: 5 * CELL, range: 8 * CELL, atkSpeed: 1.0,
    firstShotDelay: 1.0, radius: 0.7 * CELL, flying: false
  },
  saw: {
    id: 'saw', name: 'Пила', cost: 3, icon: '⚙️', type: 'spell_saw',
    footprint: 3,
    desc: 'Быстрая циркулярная пила: летит в центр вражеского тыла и рикошетит',
    hp: Math.round(BASE_CART_HP * 1.2),
    paintCost: 50, speed: 27 * CELL, radius: 1.1 * CELL
  },
  pyro: {
    id: 'pyro', name: 'Пиромеханика', cost: 5, icon: '🐉', type: 'unit_dragon',
    footprint: 3,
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
let myRematchReady = false;
let oppRematchReady = false;
let oppLeftMatch = false;

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}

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

function resetLobbyUI() {
  document.getElementById('createBtn').disabled = false;
  document.getElementById('joinBtn').disabled = false;
  document.getElementById('hostInfo').style.display = 'none';
  document.getElementById('connError').innerText = '';
  document.getElementById('joinCodeInput').value = '';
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
    } else if (data.type === 'REMATCH_READY') {
      oppRematchReady = true;
      checkBothRematch();
    } else if (data.type === 'REMATCH_START' && !isHost) {
      initDraft();
      showScreen('draftScreen');
    } else if (data.type === 'PLAYER_LEFT') {
      handleOpponentLeft();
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
function requestRematch() {
  if (oppLeftMatch) return;
  if (isBotMode) {
    initDraft();
    showScreen('draftScreen');
    return;
  }
  myRematchReady = true;
  const btn = document.getElementById('rematchBtn');
  btn.disabled = true;
  btn.innerText = '⏳ Ожидание второго игрока...';
  document.getElementById('endStatusText').innerText = 'Ожидание второго игрока...';
  sendNet({ type: 'REMATCH_READY' });
  checkBothRematch();
}

function checkBothRematch() {
  if (myRematchReady && oppRematchReady) {
    if (isHost) {
      sendNet({ type: 'REMATCH_START' });
      initDraft();
      showScreen('draftScreen');
    }
  } else if (oppRematchReady && !myRematchReady) {
    document.getElementById('endStatusText').innerText = 'Соперник хочет сыграть ещё!';
  }
}

function handleOpponentLeft() {
  oppLeftMatch = true;
  myRematchReady = false;
  oppRematchReady = false;
  const rematchBtn = document.getElementById('rematchBtn');
  rematchBtn.style.display = 'none';
  rematchBtn.disabled = false;
  document.getElementById('endStatusText').innerText = 'Соперник покинул игру';
}

function leaveMatch() {
  if (!isBotMode) {
    sendNet({ type: 'PLAYER_LEFT' });
    if (client) {
      try { client.end(true); } catch (e) {}
      client = null;
    }
  }
  gameRunning = false;
  isBotMode = false;
  myRematchReady = false;
  oppRematchReady = false;
  oppLeftMatch = false;
  resetLobbyUI();
  showScreen('lobbyScreen');
}

function sendEmote(emoji) {
  showEmotePopup(emoji, false);
  sendNet({ type: 'EMOTE', emoji });
}

function showEmotePopup(emoji, isOpponent) {
  const wrap = document.getElementById('arenaWrap');
  const div = document.createElement('div');
  div.className = 'emote-popup';
  div.innerText = emoji;
  div.style.top = isOpponent ? '12%' : '78%';
  wrap.appendChild(div);
  setTimeout(() => div.remove(), 2200);
}
