// ================= КОНСТАНТЫ АРЕНЫ (24 x 48 клеток) =================
const COLS = 24;
const ROWS = 48;
const CELL = 15; // 15px на клетку -> 360 x 720 px
const W = COLS * CELL;
const H = ROWS * CELL;

// Базовая прочность Тележки = 3000 HP (от неё считаются пропорции остальных карт)
const BASE_CART_HP = 3000;
const BASE_MINION_HP = 450;

// ================= БАЗА КАРТ =================
const CARDS = {
  cart: {
    id: 'cart', name: 'Тележка', cost: 2, icon: '🛒', type: 'building_cart',
    footprint: 3, // 3x3 клетки
    desc: 'Едет вперёд на 30% арены, крутится и стреляет шипами (пробивают щит)',
    hp: BASE_CART_HP, dmg: 95, atkSpeed: 1.5, rotSpeed: Math.PI, // 180 град/сек
    shootStep: Math.PI / 8 // 22.5 градуса
  },
  minions: {
    id: 'minions', name: 'Армия миньонов', cost: 3, icon: '👾', type: 'unit_swarm',
    footprint: 3, // нужно 3x3 клетки для высадки
    desc: '3 волны по 5 миньонов (всего 15), бьют 2 раза/сек',
    hp: BASE_MINION_HP, dmg: Math.round(BASE_MINION_HP * 0.225), // 0.225 от хп
    speed: 4.5 * CELL, range: 1.3 * CELL, atkSpeed: 2.0, radius: 0.45 * CELL, flying: false
  },
  wrap: {
    id: 'wrap', name: 'Обёртка', cost: 3, icon: '🌯', type: 'spell_shield',
    footprint: 0, // не требует места
    desc: 'Щит (прочность как у Тележки) в радиусе 5.5 клеток, обновляется',
    shieldHp: BASE_CART_HP, radiusCells: 5.5
  },
  monomet: {
    id: 'monomet', name: 'Мономёт', cost: 3, icon: '🔫', type: 'building_mortar',
    footprint: 4, // 4x4 клетки
    desc: 'Стреляет навесом на 20 клеток вперёд, пускает волну краски до 6 клеток',
    hp: Math.round(BASE_CART_HP * 1.55), dmg: 420, rangeCells: 20, atkSpeed: 0.35, lifeTime: 35
  },
  cupid: {
    id: 'cupid', name: 'Купидон', cost: 3, icon: '💘', type: 'unit',
    footprint: 3, // 3x3 клетки
    desc: 'Летающий: самонаводящиеся стрелы, x1.5 урона по воздуху, 5 кл/с',
    hp: Math.round(BASE_CART_HP * 1.1), // +10% от тележки
    dmg: Math.round(BASE_CART_HP * 1.1 * 0.21), // чуть больше 1/5 своего хп
    airMult: 1.5, speed: 5 * CELL, range: 8 * CELL, atkSpeed: 1.0,
    firstShotDelay: 1.0, radius: 0.7 * CELL, flying: true
  },
  saw: {
    id: 'saw', name: 'Пила', cost: 3, icon: '🪚', type: 'spell_saw',
    footprint: 3, // нужно 3x3 клетки
    desc: 'Рикошетит от стен и врагов, тратит 50 HP за клетку пока не сломается',
    hp: Math.round(BASE_CART_HP * 1.2), // ~3600 HP
    paintCost: 50, speed: 9 * CELL, radius: 1.1 * CELL
  },
  pyro: {
    id: 'pyro', name: 'Пиромеханика', cost: 5, icon: '🐉', type: 'unit_dragon',
    footprint: 3, // 3x3 для спавна
    desc: 'Меха-дракон: летающий, дальность 10 кл, сплэш и краска 2.5 кл',
    hp: Math.round(BASE_CART_HP * 1.55), // как у мономёта
    dmg: Math.round(BASE_MINION_HP * 0.92), // чуть меньше хп миньона
    speed: 4.1 * CELL, range: 10 * CELL, atkSpeed: 1.0, splashCells: 2.5,
    visualW: 7 * CELL, visualH: 6 * CELL, radius: 1.2 * CELL, flying: true
  },
  rockets: {
    id: 'rockets', name: 'Три ракеты', cost: 2, icon: '🚀', type: 'spell_rockets',
    footprint: 5, // 5x5 клеток для запуска
    desc: '3 ракеты веером: сносят x11 от хп миньона и взрываются на 2.5 кл',
    dmg: BASE_MINION_HP * 11, speed: 12 * CELL, splashCells: 2.5
  }
};

// ================= СЕТЕВОЙ СЛОЙ (MQTT) =================
const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081'
];
let brokerIdx = 0;
let client = null;
let roomTopic = '';
let isHost = false;
let myTeam = 1;
let myClientId = 'p_' + Math.random().toString(36).substr(2, 9);
let myDeck = [];
let myReady = false;
let oppReady = false;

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
  if (client && client.connected) {
    payload.sender = myClientId;
    client.publish(roomTopic, JSON.stringify(payload));
  }
}

function connectBroker(code, asHost) {
  isHost = asHost;
  myTeam = asHost ? 1 : 2;
  roomTopic = 'colorclash1v1/v3/room/' + code;

  if (typeof mqtt === 'undefined') {
    document.getElementById('connError').innerText = 'Не загрузилась библиотека MQTT.';
    return;
  }

  const url = BROKERS[brokerIdx];
  let connectedFlag = false;
  client = mqtt.connect(url, { connectTimeout: 4000, reconnectPeriod: 0 });

  const fallbackTimer = setTimeout(() => {
    if (!connectedFlag) {
      client.end(true);
      if (brokerIdx + 1 < BROKERS.length) {
        brokerIdx++;
        document.getElementById('connError').innerText = 'Пробую резервный сервер...';
        connectBroker(code, asHost);
      } else {
        document.getElementById('connError').innerText = 'Серверы недоступны. Проверь интернет или VPN.';
        document.getElementById('createBtn').disabled = false;
        document.getElementById('joinBtn').disabled = false;
      }
    }
  }, 4500);

  client.on('connect', () => {
    connectedFlag = true;
    clearTimeout(fallbackTimer);
    document.getElementById('connError').innerText = '';
    client.subscribe(roomTopic, () => {
      if (isHost) {
        document.getElementById('hostStatus').innerText = 'Сервер подключён! Ожидание друга...';
        document.getElementById('hostStatus').style.color = '#2ed573';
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
      // Гость играет снизу, хост зеркалит координаты
      handlePlayCard(2, data.cardId, W - data.x, H - data.y);
    } else if (data.type === 'STATE' && !isHost) {
      applyClientState(data.state);
    } else if (data.type === 'EMOTE') {
      showEmotePopup(data.emoji, true);
    } else if (data.type === 'GAME_OVER' && !isHost) {
      showGameOver(data.bluePct, data.redPct);
    } else if (data.type === 'REMATCH') {
      initDraft();
      showScreen('draftScreen');
    }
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

function backToDraft() {
  sendNet({ type: 'REMATCH' });
  initDraft();
  showScreen('draftScreen');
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
  div.style.top = isOpponent ? '60px' : '580px';
  wrap.appendChild(div);
  setTimeout(() => div.remove(), 2200);
}
