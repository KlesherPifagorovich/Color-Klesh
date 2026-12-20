// ================= СОСТОЯНИЕ ИГРЫ =================
let grid = [];
let entities = [];
let projectiles = [];
let waves = [];
let effects = [];

let elixir = 5;
let hand = [];
let drawQueue = [];
let selectedSlot = 0;

// Состояние ИИ-бота
let botElixir = 5;
let botDeck = [];
let botHand = [];
let botDrawQueue = [];
let botThinkTimer = 1.5;

let gameTime = 180;
let isOvertime = false;
let gameRunning = false;
let lastFrame = 0;
let netTimer = 0;

function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }

function initBotAI() {
  botElixir = 5;
  botThinkTimer = 1.2;
  const allIds = Object.keys(CARDS).sort(() => Math.random() - 0.5);
  botDeck = allIds.slice(0, 6);
  botHand = botDeck.slice(0, 4);
  botDrawQueue = botDeck.slice(4);
}

function updateBotAI(dt) {
  if (!isBotMode) return;
  const regenRate = isOvertime ? 1.5 : 0.75;
  botElixir = Math.min(10, botElixir + dt * regenRate);

  botThinkTimer -= dt;
  if (botThinkTimer > 0) return;
  botThinkTimer = 0.7 + Math.random() * 1.1;

  const playableIndices = botHand
    .map((cid, idx) => ({ cid, idx, cost: CARDS[cid].cost }))
    .filter(item => item.cost <= botElixir);

  if (playableIndices.length === 0) return;
  if (botElixir < 4 && Math.random() < 0.65) return;

  const pick = playableIndices[Math.floor(Math.random() * playableIndices.length)];
  const card = CARDS[pick.cid];

  for (let attempt = 0; attempt < 25; attempt++) {
    let rx, ry;
    if (card.type === 'spell_shield') {
      const allies = entities.filter(e => e.team === 2);
      if (allies.length === 0) return;
      const targetAlly = allies[Math.floor(Math.random() * allies.length)];
      rx = targetAlly.x;
      ry = targetAlly.y;
    } else {
      rx = (2 + Math.random() * (COLS - 4)) * CELL;
      ry = (2 + Math.random() * (ROWS * 0.65)) * CELL;
    }

    if (canPlaceCard(2, pick.cid, rx, ry)) {
      botElixir -= card.cost;
      botDrawQueue.push(pick.cid);
      botHand[pick.idx] = botDrawQueue.shift();
      handlePlayCard(2, pick.cid, rx, ry);
      break;
    }
  }
}

function getFootprintBounds(x, y, footprint) {
  const cx = Math.floor(x / CELL);
  const cy = Math.floor(y / CELL);
  const halfLow = Math.floor((footprint - 1) / 2);
  const c0 = cx - halfLow;
  const r0 = cy - halfLow;
  return { c0, r0, c1: c0 + footprint - 1, r1: r0 + footprint - 1 };
}

function canPlaceCard(team, cardId, x, y) {
  const c = CARDS[cardId];
  if (!c) return false;

  if (c.type === 'spell_shield') {
    const rPx = c.radiusCells * CELL;
    return entities.some(e => e.team === team && e.hp > 0 && Math.hypot(e.x - x, e.y - y) <= rPx);
  }

  if (c.footprint === 0) return true;

  const { c0, r0, c1, r1 } = getFootprintBounds(x, y, c.footprint);
  if (c0 < 0 || r0 < 0 || c1 >= COLS || r1 >= ROWS) return false;

  for (let r = r0; r <= r1; r++) {
    for (let col = c0; col <= c1; col++) {
      if (grid[r][col] !== team) return false;
    }
  }

  // Запрещаем пересечение со всеми существующими зданиями для построек И для Пилы (spell_saw)
  if (c.type === 'building_mortar' || c.type === 'building_cart' || c.type === 'spell_saw') {
    for (const e of entities) {
      if (e.isBuilding) {
        const b = e.c0 !== undefined
          ? { c0: e.c0, r0: e.r0, c1: e.c0 + e.footprint - 1, r1: e.r0 + e.footprint - 1 }
          : getFootprintBounds(e.x, e.y, e.footprint);
        const overlap = !(c1 < b.c0 || c0 > b.c1 || r1 < b.r0 || r0 > b.r1);
        if (overlap) return false;
      }
    }
  }
  return true;
}

function paintCell(col, row, team) {
  if (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
    grid[row][col] = team;
  }
}

function paintRadius(x, y, radiusCells, team) {
  const cx = x / CELL;
  const cy = y / CELL;
  const rCeil = Math.ceil(radiusCells);
  const baseC = Math.floor(cx);
  const baseR = Math.floor(cy);
  let changed = 0;
  for (let dr = -rCeil; dr <= rCeil; dr++) {
    for (let dc = -rCeil; dc <= rCeil; dc++) {
      const nr = baseR + dr;
      const nc = baseC + dc;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
        const dist = Math.hypot((nc + 0.5) - cx, (nr + 0.5) - cy);
        if (dist <= radiusCells && grid[nr][nc] !== team) {
          grid[nr][nc] = team;
          changed++;
        }
      }
    }
  }
  return changed;
}

function applyDamage(target, amount, pierceShield = false) {
  if (pierceShield || !target.shield || target.shield <= 0) {
    target.hp -= amount;
  } else {
    if (target.shield >= amount) {
      target.shield -= amount;
    } else {
      const rem = amount - target.shield;
      target.shield = 0;
      target.hp -= rem;
    }
  }
}

// ================= ВЫСАДКА КАРТ (НА ХОСТЕ) =================
function handlePlayCard(team, cardId, x, y) {
  if (!canPlaceCard(team, cardId, x, y)) return false;
  const c = CARDS[cardId];

  let spawnX = x, spawnY = y;
  let bounds = null;
  if (c.footprint > 0) {
    bounds = getFootprintBounds(x, y, c.footprint);
    spawnX = (bounds.c0 + c.footprint / 2) * CELL;
    spawnY = (bounds.r0 + c.footprint / 2) * CELL;
  }

  const onEnemyHalf = (team === 1 && spawnY < H / 2) || (team === 2 && spawnY >= H / 2);
  let dirY = team === 1 ? -1 : 1;
  if (onEnemyHalf) dirY = -dirY;

  const troopDirY = team === 1 ? -1 : 1;
  const troopForwardAngle = troopDirY === -1 ? -Math.PI / 2 : Math.PI / 2;

  if (c.type === 'building_cart') {
    entities.push({
      id: Math.random(), team, cardId, x: spawnX, y: spawnY,
      hp: c.hp, maxHp: c.hp, shield: 0, maxShield: 0,
      isBuilding: true, pushable: true, footprint: 3, radius: 1.45 * CELL,
      mass: c.mass || 10, flying: false, canHitAir: true,
      vx: 0, vy: troopDirY * c.initialSpeed,
      moveTimer: c.moveDuration,
      moveDuration: c.moveDuration,
      initialSpeed: c.initialSpeed,
      slideDirY: troopDirY,
      angle: troopForwardAngle,
      rotAccum: 0
    });
  } else if (c.type === 'unit_swarm') {
    for (let i = 0; i < 15; i++) {
      const ang = (i / 15) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const dist = (0.3 + (i % 3) * 0.55) * CELL;
      const mx = clamp(spawnX + Math.cos(ang) * dist, c.radius + 2, W - c.radius - 2);
      const my = clamp(spawnY + Math.sin(ang) * dist, c.radius + 2, H - c.radius - 2);
      entities.push({
        id: Math.random(), team, cardId, x: mx, y: my,
        hp: c.hp, maxHp: c.hp, shield: 0, maxShield: 0,
        isBuilding: false, radius: c.radius, mass: c.mass || 1,
        flying: false, canHitAir: false,
        vx: 0, vy: 0,
        targetId: null, isAttacking: false,
        angle: troopForwardAngle + (Math.random() - 0.5) * 0.4,
        wanderTimer: 0.8 + Math.random() * 1.2,
        atkCd: 1 / c.atkSpeed
      });
    }
  } else if (c.type === 'spell_shield') {
    const rPx = c.radiusCells * CELL;
    effects.push({ type: 'shield_wave', x: spawnX, y: spawnY, r: rPx, team, ttl: 0.4 });
    entities.forEach(e => {
      if (e.team === team && Math.hypot(e.x - spawnX, e.y - spawnY) <= rPx) {
        e.shield = c.shieldHp;
        e.maxShield = c.shieldHp;
      }
    });
  } else if (c.type === 'building_mortar') {
    // Сохраняем точные границы предпросмотра (c0, r0) и геометрический центр (c0 + 2, r0 + 2)
    const fixedX = (bounds.c0 + 2) * CELL;
    const fixedY = (bounds.r0 + 2) * CELL;
    entities.push({
      id: Math.random(), team, cardId,
      x: fixedX, y: fixedY,
      fixedX, fixedY,
      c0: bounds.c0, r0: bounds.r0,
      hp: c.hp, maxHp: c.hp, shield: 0, maxShield: 0,
      isBuilding: true, pushable: false, footprint: 4, radius: 2 * CELL,
      mass: Infinity, flying: false, canHitAir: true,
      vx: 0, vy: 0,
      dirY, atkCd: 1.2
    });
  } else if (c.type === 'unit' || c.type === 'unit_dragon') {
    entities.push({
      id: Math.random(), team, cardId, x: spawnX, y: spawnY,
      hp: c.hp, maxHp: c.hp, shield: 0, maxShield: 0,
      isBuilding: false, radius: c.radius, mass: c.mass || 2,
      flying: c.flying, canHitAir: c.canHitAir !== false,
      vx: 0, vy: 0,
      targetId: null, isAttacking: false,
      angle: troopForwardAngle + (Math.random() - 0.5) * 0.4,
      wanderTimer: 1.0 + Math.random() * 1.4,
      atkCd: c.firstShotDelay || (1 / c.atkSpeed)
    });
  } else if (c.type === 'spell_saw') {
    const targetX = W / 2;
    const targetY = team === 1 ? (3 * CELL) : (H - 3 * CELL);
    const ang = Math.atan2(targetY - spawnY, targetX - spawnX);

    projectiles.push({
      type: 'saw', team, x: spawnX, y: spawnY,
      vx: Math.cos(ang) * c.speed,
      vy: Math.sin(ang) * c.speed,
      hp: c.hp, maxHp: c.hp, radius: c.radius,
      lastCol: -1, lastRow: -1, hitCooldowns: {}
    });
  } else if (c.type === 'spell_rockets') {
    const { c0, r0, r1 } = getFootprintBounds(spawnX, spawnY, 5);
    const leftX = (c0 - 0.5) * CELL;
    const centerX = (c0 + 2.5) * CELL;
    const rightX = (c0 + 5.5) * CELL;

    const rocketDirY = dirY;
    const yFront = rocketDirY === -1 ? ((r0 + 0.5) * CELL) : ((r1 + 0.5) * CELL);
    const yBack = rocketDirY === -1 ? ((r1 + 0.5) * CELL) : ((r0 + 0.5) * CELL);

    const rocketsData = [
      { x: centerX, y: yFront },
      { x: leftX, y: yBack },
      { x: rightX, y: yBack }
    ];

    rocketsData.forEach(rd => {
      if (rd.x < 0 || rd.x > W || rd.y < 0 || rd.y > H) return;
      projectiles.push({
        type: 'rocket', team, x: rd.x, y: rd.y,
        vx: 0, vy: rocketDirY * c.speed, dmg: c.dmg, splashCells: c.splashCells
      });
    });
  }
  return true;
}

// ================= ОСНОВНОЙ ЦИКЛ СИМУЛЯЦИИ ХОСТА =================
function updateHost(dt) {
  gameTime -= dt;
  if (gameTime <= 0) {
    if (!isOvertime) {
      isOvertime = true;
      gameTime = 30;
    } else {
      gameTime = 0;
      finishMatch();
      return;
    }
  }

  updateBotAI(dt);

  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i];
    if (e.hp <= 0) { entities.splice(i, 1); continue; }
    const spec = CARDS[e.cardId];
    if (e.atkCd > 0) e.atkCd -= dt;

    // 1. ТЕЛЕЖКА
    if (spec.type === 'building_cart') {
      if (e.moveTimer > 0) {
        const prevTimer = e.moveTimer;
        e.moveTimer = Math.max(0, e.moveTimer - dt);
        const curSpeed = Math.hypot(e.vx, e.vy);
        if (curSpeed > 0.01 && prevTimer > 0) {
          const ratio = Math.pow(e.moveTimer / prevTimer, 1.85);
          e.vx *= ratio;
          e.vy *= ratio;
        } else if (e.moveTimer > 0) {
          const factor = Math.pow(e.moveTimer / (e.moveDuration || 6.0), 1.85);
          e.vx = 0;
          e.vy = e.slideDirY * (e.initialSpeed || 13.5 * CELL) * factor;
        }
      } else {
        e.vx = 0;
        e.vy = 0;
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;

      if (e.x < e.radius) { e.x = e.radius; e.vx = Math.abs(e.vx); }
      if (e.x > W - e.radius) { e.x = W - e.radius; e.vx = -Math.abs(e.vx); }
      if (e.y < e.radius) { e.y = e.radius; e.vy = Math.abs(e.vy); e.slideDirY = 1; }
      if (e.y > H - e.radius) { e.y = H - e.radius; e.vy = -Math.abs(e.vy); e.slideDirY = -1; }

      const dAng = spec.rotSpeed * dt;
      e.angle += dAng;
      e.rotAccum += dAng;
      if (e.rotAccum >= spec.shootStep) {
        e.rotAccum -= spec.shootStep;
        const snappedAng = Math.round(e.angle / spec.shootStep) * spec.shootStep;
        [snappedAng, snappedAng + Math.PI].forEach(gunAng => {
          projectiles.push({
            type: 'spike', team: e.team,
            x: e.x + Math.cos(gunAng) * e.radius,
            y: e.y + Math.sin(gunAng) * e.radius,
            vx: Math.cos(gunAng) * 14 * CELL,
            vy: Math.sin(gunAng) * 14 * CELL,
            dmg: spec.dmg
          });
        });
      }
    }
    // 2. МОНОМЁТ: строго на координатах (c0 + 2, r0 + 2)
    else if (spec.type === 'building_mortar') {
      const fixedX = e.c0 !== undefined ? (e.c0 + 2) * CELL : (e.fixedX !== undefined ? e.fixedX : e.x);
      const fixedY = e.r0 !== undefined ? (e.r0 + 2) * CELL : (e.fixedY !== undefined ? e.fixedY : e.y);
      e.x = fixedX;
      e.y = fixedY;
      e.vx = 0;
      e.vy = 0;

      if (e.atkCd <= 0) {
        e.atkCd = 1 / spec.atkSpeed;
        const targetY = clamp(fixedY + e.dirY * spec.rangeCells * CELL, CELL, H - CELL);
        projectiles.push({
          type: 'mortar_shell', team: e.team,
          sx: fixedX, sy: fixedY, x: fixedX, y: fixedY,
          tx: fixedX, ty: targetY,
          vx: 0, vy: 0,
          t: 0, duration: 1.2, dmg: spec.dmg, airMult: spec.airMult
        });
      }
    }
    // 3. ПОДВИЖНЫЕ ЮНИТЫ: фиксация цели targetId, гистерезис дальности и задержка первого удара
    else {
      const canHitAir = e.flying || e.canHitAir === true || spec.canHitAir === true;
      let target = null;

      // Проверяем, жива ли и доступна ли текущая зафиксированная цель
      if (e.targetId !== null && e.targetId !== undefined) {
        const existing = entities.find(other => other.id === e.targetId);
        if (existing && existing.hp > 0 && existing.team !== e.team && (!existing.flying || canHitAir)) {
          target = existing;
        } else {
          e.targetId = null;
          e.isAttacking = false;
        }
      }

      // Ищем нового ближайшего врага только если старой цели нет или она уничтожена/недоступна
      if (!target) {
        target = findNearestEnemy(e, 9999);
        if (target) {
          e.targetId = target.id;
          e.isAttacking = false;
          const windup = spec.firstShotDelay || (1 / spec.atkSpeed);
          e.atkCd = Math.max(e.atkCd, windup);
        }
      }

      if (target) {
        const dist = Math.hypot(target.x - e.x, target.y - e.y);
        const attackRange = spec.range + target.radius;
        // Буфер +0.6 клетки: если цель отошла на пару пикселей, юнит не дёргается и доводит замах
        const disengageRange = attackRange + 0.6 * CELL;
        const inCombatRange = e.isAttacking ? (dist <= disengageRange) : (dist <= attackRange);

        if (inCombatRange) {
          // В момент перехода из бега в стойку боя — ставим задержку замаха перед первым ударом
          if (!e.isAttacking) {
            e.isAttacking = true;
            const windup = spec.firstShotDelay || (1 / spec.atkSpeed);
            e.atkCd = Math.max(e.atkCd, windup);
          }

          e.vx = 0;
          e.vy = 0;

          if (e.atkCd <= 0) {
            e.atkCd = 1 / spec.atkSpeed;
            e.angle += (Math.random() - 0.5) * 2 * (10 * Math.PI / 180);

            if (spec.id === 'cupid') {
              projectiles.push({
                type: 'homing_arrow', team: e.team, x: e.x, y: e.y, targetId: target.id,
                vx: 0, vy: 0,
                speed: 14 * CELL, dmg: spec.dmg, airMult: spec.airMult
              });
            } else if (spec.id === 'pyro') {
              const tx = target.x;
              const ty = target.y;
              const ang = Math.atan2(ty - e.y, tx - e.x);
              const fbSpeed = spec.fireballSpeed || (15 * CELL);
              projectiles.push({
                type: 'fireball', team: e.team,
                x: e.x, y: e.y,
                tx, ty,
                vx: Math.cos(ang) * fbSpeed,
                vy: Math.sin(ang) * fbSpeed,
                speed: fbSpeed,
                dmg: spec.dmg,
                splashCells: spec.splashCells
              });
            } else {
              applyDamage(target, spec.dmg, false);
            }
          }
        } else {
          // Цель вышла за пределы буфера — преследуем её
          e.isAttacking = false;
          const toEnemy = Math.atan2(target.y - e.y, target.x - e.x);
          e.angle = toEnemy;
          e.vx = Math.cos(e.angle) * spec.speed;
          e.vy = Math.sin(e.angle) * spec.speed;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        }
      } else {
        e.isAttacking = false;
        e.wanderTimer -= dt;
        if (e.wanderTimer <= 0) {
          e.wanderTimer = 1.0 + Math.random() * 1.8;
          e.angle = Math.random() * Math.PI * 2;
        }
        let vx = Math.cos(e.angle) * spec.speed;
        let vy = Math.sin(e.angle) * spec.speed;
        e.x += vx * dt;
        e.y += vy * dt;

        if (e.x < e.radius) { e.x = e.radius; vx = Math.abs(vx); e.angle = Math.atan2(vy, vx); }
        if (e.x > W - e.radius) { e.x = W - e.radius; vx = -Math.abs(vx); e.angle = Math.atan2(vy, vx); }
        if (e.y < e.radius) { e.y = e.radius; vy = Math.abs(vy); e.angle = Math.atan2(vy, vx); }
        if (e.y > H - e.radius) { e.y = H - e.radius; vy = -Math.abs(vy); e.angle = Math.atan2(vy, vx); }
        e.vx = vx;
        e.vy = vy;
      }
    }
  }

  resolveCollisions();
  updateProjectiles(dt);
  updateWaves(dt);

  const { blueCells, redCells } = calcCellCounts();
  const totalCells = ROWS * COLS;
  if (blueCells >= totalCells - 16 || redCells >= totalCells - 16) {
    finishMatch();
  }
}

// ================= СИСТЕМА МАССЫ И УПРУГИХ СТОЛКНОВЕНИЙ =================
function resolveCollisions() {
  for (let i = 0; i < entities.length; i++) {
    for (let j = i + 1; j < entities.length; j++) {
      const a = entities[i];
      const b = entities[j];
      if (a.flying !== b.flying) continue;

      if ((a.isBuilding && !a.pushable) || (b.isBuilding && !b.pushable)) {
        const bld = (a.isBuilding && !a.pushable) ? a : b;
        const unit = bld === a ? b : a;
        if (unit.isBuilding && !unit.pushable) continue;

        const bounds = bld.c0 !== undefined
          ? { c0: bld.c0, r0: bld.r0, c1: bld.c0 + bld.footprint - 1, r1: bld.r0 + bld.footprint - 1 }
          : getFootprintBounds(bld.x, bld.y, bld.footprint);
        const minX = bounds.c0 * CELL, maxX = (bounds.c1 + 1) * CELL;
        const minY = bounds.r0 * CELL, maxY = (bounds.r1 + 1) * CELL;

        const closestX = clamp(unit.x, minX, maxX);
        const closestY = clamp(unit.y, minY, maxY);
        const dx = unit.x - closestX;
        const dy = unit.y - closestY;
        const dist = Math.hypot(dx, dy);

        if (dist < unit.radius) {
          const push = unit.radius - dist + 1.0;
          let nx = 0, ny = 0;
          if (dist > 0.001) {
            nx = dx / dist;
            ny = dy / dist;
          } else {
            const dLeft = Math.abs(unit.x - minX);
            const dRight = Math.abs(maxX - unit.x);
            const dTop = Math.abs(unit.y - minY);
            const dBot = Math.abs(maxY - unit.y);
            const m = Math.min(dLeft, dRight, dTop, dBot);
            if (m === dLeft) nx = -1;
            else if (m === dRight) nx = 1;
            else if (m === dTop) ny = -1;
            else ny = 1;
          }

          unit.x = clamp(unit.x + nx * push, unit.radius, W - unit.radius);
          unit.y = clamp(unit.y + ny * push, unit.radius, H - unit.radius);

          if (unit.pushable) {
            const dot = unit.vx * nx + unit.vy * ny;
            if (dot < 0) {
              unit.vx -= 2 * dot * nx;
              unit.vy -= 2 * dot * ny;
              if (Math.abs(ny) > 0.3) {
                unit.slideDirY = unit.vy >= 0 ? 1 : -1;
              }
            }
          }
        }
        continue;
      }

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;
      if (dist < minDist && dist > 0.001) {
        const overlap = minDist - dist;
        const nx = dx / dist;
        const ny = dy / dist;

        if (a.pushable && b.pushable) {
          a.x = clamp(a.x - nx * (overlap * 0.5 + 0.5), a.radius, W - a.radius);
          a.y = clamp(a.y - ny * (overlap * 0.5 + 0.5), a.radius, H - a.radius);
          b.x = clamp(b.x + nx * (overlap * 0.5 + 0.5), b.radius, W - b.radius);
          b.y = clamp(b.y + ny * (overlap * 0.5 + 0.5), b.radius, H - b.radius);

          const speedA = Math.hypot(a.vx, a.vy);
          const speedB = Math.hypot(b.vx, b.vy);
          const relVx = a.vx - b.vx;
          const relVy = a.vy - b.vy;
          const closingSpeed = relVx * nx + relVy * ny;

          if (closingSpeed > 0) {
            if (speedA >= speedB) {
              b.vx = a.vx;
              b.vy = a.vy;
              b.moveTimer = Math.max(b.moveTimer || 0, a.moveTimer || 0);
              b.slideDirY = b.vy >= 0 ? 1 : -1;

              a.vx = 0;
              a.vy = 0;
              a.moveTimer = 0;
            } else {
              a.vx = b.vx;
              a.vy = b.vy;
              a.moveTimer = Math.max(a.moveTimer || 0, b.moveTimer || 0);
              a.slideDirY = a.vy >= 0 ? 1 : -1;

              b.vx = 0;
              b.vy = 0;
              b.moveTimer = 0;
            }
          }
          continue;
        }

        const invMassA = 1 / (a.mass || 1);
        const invMassB = 1 / (b.mass || 1);
        const invSum = invMassA + invMassB;

        a.x = clamp(a.x - nx * overlap * (invMassA / invSum), a.radius, W - a.radius);
        a.y = clamp(a.y - ny * overlap * (invMassA / invSum), a.radius, H - a.radius);
        b.x = clamp(b.x + nx * overlap * (invMassB / invSum), b.radius, W - b.radius);
        b.y = clamp(b.y + ny * overlap * (invMassB / invSum), b.radius, H - b.radius);
      }
    }
  }
}

function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];

    if (p.type === 'saw') {
      for (const id in p.hitCooldowns) {
        p.hitCooldowns[id] -= dt;
        if (p.hitCooldowns[id] <= 0) delete p.hitCooldowns[id];
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x < p.radius) { p.x = p.radius; p.vx = Math.abs(p.vx); }
      if (p.x > W - p.radius) { p.x = W - p.radius; p.vx = -Math.abs(p.vx); }
      if (p.y < p.radius) { p.y = p.radius; p.vy = Math.abs(p.vy); }
      if (p.y > H - p.radius) { p.y = H - p.radius; p.vy = -Math.abs(p.vy); }

      const newlyPainted = paintRadius(p.x, p.y, 1.5, p.team);
      if (newlyPainted > 0) {
        p.hp -= newlyPainted * CARDS.saw.paintCost;
      }

      for (const e of entities) {
        if (e.flying || p.hitCooldowns[e.id]) continue;
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist < p.radius + e.radius) {
          p.hitCooldowns[e.id] = 0.25;
          const nx = dist > 0.001 ? dx / dist : 1;
          const ny = dist > 0.001 ? dy / dist : 0;
          const dot = p.vx * nx + p.vy * ny;
          if (dot < 0) {
            p.vx -= 2 * dot * nx;
            p.vy -= 2 * dot * ny;
          }

          if (e.pushable) {
            e.vx -= nx * 45;
            e.vy -= ny * 45;
          }

          if (e.team !== p.team) {
            const enemyTotalHp = e.hp + (e.shield || 0);
            if (enemyTotalHp < p.hp) {
              p.hp -= enemyTotalHp;
              e.hp = 0;
              e.shield = 0;
            } else {
              applyDamage(e, p.hp, false);
              if (!e.isBuilding) {
                e.x = clamp(e.x - nx * 18, e.radius, W - e.radius);
                e.y = clamp(e.y - ny * 18, e.radius, H - e.radius);
              }
              p.hp = 0;
            }
          }
          break;
        }
      }

      if (p.hp <= 0) projectiles.splice(i, 1);
    }
    else if (p.type === 'rocket') {
      p.y += p.vy * dt;
      paintCell(Math.floor(p.x / CELL), Math.floor(p.y / CELL), p.team);

      let exploded = false;
      if (p.y <= 4 || p.y >= H - 4) exploded = true;

      if (!exploded) {
        for (const e of entities) {
          if (e.team !== p.team && Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + 6) {
            applyDamage(e, p.dmg, false);
            exploded = true;
            break;
          }
        }
      }

      if (exploded) {
        paintRadius(p.x, p.y, p.splashCells, p.team);
        effects.push({ type: 'rocket_boom', x: p.x, y: p.y, r: p.splashCells * CELL, team: p.team, ttl: 0.35 });
        projectiles.splice(i, 1);
      }
    }
    else if (p.type === 'spike') {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) {
        projectiles.splice(i, 1);
        continue;
      }

      const col = Math.floor(p.x / CELL);
      const row = Math.floor(p.y / CELL);
      if (row >= 0 && row < ROWS && col >= 0 && col < COLS && grid[row][col] !== p.team) {
        grid[row][col] = p.team;
        projectiles.splice(i, 1);
        continue;
      }

      for (const e of entities) {
        if (e.team !== p.team && Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + 4) {
          // Шипы поглощаются щитом Обёртки (pierceShield = false)
          applyDamage(e, p.dmg, false);
          projectiles.splice(i, 1);
          break;
        }
      }
    }
    else if (p.type === 'fireball') {
      const remDist = Math.hypot(p.tx - p.x, p.ty - p.y);
      const step = p.speed * dt;
      let impacted = false;

      if (step >= remDist) {
        p.x = p.tx;
        p.y = p.ty;
        impacted = true;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      if (impacted) {
        effects.push({ type: 'fire_boom', x: p.x, y: p.y, r: p.splashCells * CELL, team: p.team, ttl: 0.3 });
        paintRadius(p.x, p.y, p.splashCells, p.team);
        entities.forEach(other => {
          if (other.team !== p.team && Math.hypot(other.x - p.x, other.y - p.y) <= p.splashCells * CELL + other.radius) {
            applyDamage(other, p.dmg, false);
          }
        });
        projectiles.splice(i, 1);
      }
    }
    else if (p.type === 'homing_arrow') {
      const target = entities.find(e => e.id === p.targetId);
      if (!target) { projectiles.splice(i, 1); continue; }
      const dx = target.x - p.x;
      const dy = target.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= target.radius + 5) {
        const finalDmg = target.flying ? Math.round(p.dmg * p.airMult) : p.dmg;
        applyDamage(target, finalDmg, false);
        projectiles.splice(i, 1);
      } else {
        p.vx = (dx / dist) * p.speed;
        p.vy = (dy / dist) * p.speed;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    else if (p.type === 'mortar_shell') {
      p.t += dt / p.duration;
      const curX = p.sx + (p.tx - p.sx) * p.t;
      const curY = p.sy + (p.ty - p.sy) * p.t;
      const height = 4 * p.t * (1 - p.t);
      p.x = curX;
      p.y = curY;
      p.height = height;

      if (height > 0.35) {
        for (const e of entities) {
          if (e.team !== p.team && e.flying && Math.hypot(e.x - curX, e.y - curY) <= e.radius + 8) {
            applyDamage(e, Math.round(p.dmg * (p.airMult || 4)), false);
            projectiles.splice(i, 1);
            break;
          }
        }
      }

      // При падении снаряд запускает волну трещин краски, которая наносит урон врагам на своём пути
      if (p.t >= 1) {
        waves.push({
          team: p.team,
          cx: Math.floor(p.tx / CELL),
          cy: Math.floor(p.ty / CELL),
          step: 0,
          maxRadius: 6,
          timer: 0,
          dmg: p.dmg,
          blockedAngles: [],
          hitEntities: []
        });
        projectiles.splice(i, 1);
      }
    }
  }
}

// ================= ВОЛНЫ КРАСКИ МОНОМЁТА (ТРЕЩИНЫ С ЗАТУХАЮЩИМ УРОНОМ) =================
function updateWaves(dt) {
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i];
    w.timer -= dt;
    if (w.timer > 0) continue;
    w.timer = 0.06;

    const r = w.step;
    let paintedAny = false;

    for (let dr = -r; dr <= r; dr++) {
      for (let dc = -r; dc <= r; dc++) {
        const dist = Math.hypot(dc, dr);
        if (Math.round(dist) !== r || dist > w.maxRadius) continue;

        const nr = w.cy + dr;
        const nc = w.cx + dc;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;

        const angBucket = Math.round(Math.atan2(dr, dc) * 6);
        if (w.blockedAngles.includes(angBucket)) continue;

        const cellX = (nc + 0.5) * CELL;
        const cellY = (nr + 0.5) * CELL;

        // Проверяем столкновение трещины с наземными юнитами и зданиями
        let blockedByUnit = false;
        for (const e of entities) {
          if (e.flying || e.hp <= 0) continue;

          let hit = false;
          if (e.isBuilding && !e.pushable) {
            const bounds = e.c0 !== undefined
              ? { c0: e.c0, r0: e.r0, c1: e.c0 + e.footprint - 1, r1: e.r0 + e.footprint - 1 }
              : getFootprintBounds(e.x, e.y, e.footprint);
            hit = (nc >= bounds.c0 && nc <= bounds.c1 && nr >= bounds.r0 && nr <= bounds.r1);
          } else {
            hit = Math.hypot(e.x - cellX, e.y - cellY) < e.radius + 4;
          }

          if (hit) {
            blockedByUnit = true;
            // Если это враг и он ещё не получал урон от этого взрыва — наносим урон с затуханием от центра
            if (e.team !== w.team && !w.hitEntities.includes(e.id)) {
              w.hitEntities.push(e.id);
              const falloff = 1 - 0.65 * (r / w.maxRadius);
              const scaledDmg = Math.round((w.dmg || 420) * falloff);
              applyDamage(e, scaledDmg, false);
            }
          }
        }

        if (blockedByUnit) {
          w.blockedAngles.push(angBucket);
          continue;
        }

        if (grid[nr][nc] !== w.team) {
          grid[nr][nc] = w.team;
          w.blockedAngles.push(angBucket);
          paintedAny = true;
        } else {
          paintedAny = true;
        }
      }
    }

    w.step++;
    if (w.step > w.maxRadius || (!paintedAny && w.step > 1)) {
      waves.splice(i, 1);
    }
  }
}

function findNearestEnemy(me, maxRange) {
  let best = null, bestDist = maxRange;
  const spec = CARDS[me.cardId];
  const canHitAir = me.flying || me.canHitAir === true || (spec && spec.canHitAir === true);

  for (const other of entities) {
    if (other.team === me.team) continue;
    if (other.flying && !canHitAir) continue;

    const d = Math.hypot(other.x - me.x, other.y - me.y);
    if (d < bestDist) { bestDist = d; best = other; }
  }
  return best;
}

function calcCellCounts() {
  let blueCells = 0;
  const total = ROWS * COLS;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c] === 1) blueCells++;
    }
  }
  return { blueCells, redCells: total - blueCells };
}

function calcExactScore() {
  const { blueCells } = calcCellCounts();
  const total = ROWS * COLS;
  const blueExact = (blueCells / total) * 100;
  return { blueExact, redExact: 100 - blueExact };
}

function finishMatch() {
  gameRunning = false;
  roomPhase = 'ended';
  const { blueExact } = calcExactScore();
  const bluePct = Math.round(blueExact);
  const redPct = 100 - bluePct;
  sendNet({ type: 'GAME_OVER', bluePct, redPct });
  showGameOver(bluePct, redPct);
}
