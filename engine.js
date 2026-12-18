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

let gameTime = 180; // 3 минуты основного времени
let isOvertime = false;
let gameRunning = false;
let lastFrame = 0;
let netTimer = 0;

function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }

function getFootprintBounds(x, y, footprint) {
  const cx = Math.floor(x / CELL);
  const cy = Math.floor(y / CELL);
  const halfLow = Math.floor((footprint - 1) / 2);
  const c0 = cx - halfLow;
  const r0 = cy - halfLow;
  return { c0, r0, c1: c0 + footprint - 1, r1: r0 + footprint - 1 };
}

// Проверка: можно ли поставить карту в точку (x, y) для команды team
function canPlaceCard(team, cardId, x, y) {
  const c = CARDS[cardId];
  if (!c) return false;
  if (c.footprint === 0) return true; // Обёртка ставится везде

  const { c0, r0, c1, r1 } = getFootprintBounds(x, y, c.footprint);
  if (c0 < 0 || r0 < 0 || c1 >= COLS || r1 >= ROWS) return false;

  // Все клетки под площадкой должны быть закрашены цветом команды
  for (let r = r0; r <= r1; r++) {
    for (let col = c0; col <= c1; col++) {
      if (grid[r][col] !== team) return false;
    }
  }

  // Если ставим здание, проверяем, не заняты ли клетки другим неподвижным зданием
  if (c.type === 'building_mortar' || c.type === 'building_cart') {
    for (const e of entities) {
      if (e.isBuilding) {
        const b = getFootprintBounds(e.x, e.y, e.footprint);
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
  for (let dr = -rCeil; dr <= rCeil; dr++) {
    for (let dc = -rCeil; dc <= rCeil; dc++) {
      const nr = baseR + dr;
      const nc = baseC + dc;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
        const dist = Math.hypot((nc + 0.5) - cx, (nr + 0.5) - cy);
        if (dist <= radiusCells) {
          grid[nr][nc] = team;
        }
      }
    }
  }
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
  if (!canPlaceCard(team, cardId, x, y)) return;
  const c = CARDS[cardId];

  // Выравниваем центр площадки по сетке
  let spawnX = x, spawnY = y;
  if (c.footprint > 0) {
    const { c0, r0 } = getFootprintBounds(x, y, c.footprint);
    spawnX = (c0 + c.footprint / 2) * CELL;
    spawnY = (r0 + c.footprint / 2) * CELL;
  }

  // Если карта ставится на вражеской половине поля — она разворачивается к нашей базе
  const onEnemyHalf = (team === 1 && spawnY < H / 2) || (team === 2 && spawnY >= H / 2);
  let dirY = team === 1 ? -1 : 1;
  if (onEnemyHalf) dirY = -dirY;
  const forwardAngle = dirY === -1 ? -Math.PI / 2 : Math.PI / 2;

  if (c.type === 'building_cart') {
    entities.push({
      id: Math.random(), team, cardId, x: spawnX, y: spawnY,
      hp: c.hp, maxHp: c.hp, shield: 0, maxShield: 0,
      isBuilding: true, pushable: true, footprint: 3, radius: 1.45 * CELL, flying: false,
      vx: 0, vy: 0,
      slideDistLeft: H * 0.50, // катится на 50% длины арены
      slideDirY: dirY,
      angle: forwardAngle, // спавнится дулом ровно вперёд
      rotAccum: 0
    });
  } else if (c.type === 'unit_swarm') {
    // 15 миньонов моментально в виде 3 волн по 5 штук
    for (let w = 0; w < 3; w++) {
      const rowOffset = (w - 1) * 0.85 * CELL * (-dirY);
      for (let k = 0; k < 5; k++) {
        const spreadW = ((k / 4) - 0.5) * 8.0 * CELL + (Math.random() - 0.5) * 1.4 * CELL;
        const spreadH = (Math.random() - 0.5) * 0.5 * CELL;
        const mx = clamp(spawnX + spreadW, c.radius + 2, W - c.radius - 2);
        const my = clamp(spawnY + rowOffset + spreadH, c.radius + 2, H - c.radius - 2);
        entities.push({
          id: Math.random(), team, cardId, x: mx, y: my,
          hp: c.hp, maxHp: c.hp, shield: 0, maxShield: 0,
          isBuilding: false, radius: c.radius, flying: false,
          angle: forwardAngle + (Math.random() - 0.5) * 0.4,
          wanderTimer: 0.8 + Math.random() * 1.2, atkCd: 0.2
        });
      }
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
    entities.push({
      id: Math.random(), team, cardId, x: spawnX, y: spawnY,
      hp: c.hp, maxHp: c.hp, shield: 0, maxShield: 0,
      isBuilding: true, pushable: false, footprint: 4, radius: 2 * CELL, flying: false,
      dirY, atkCd: 1.2, lifeTime: c.lifeTime
    });
  } else if (c.type === 'unit' || c.type === 'unit_dragon') {
    entities.push({
      id: Math.random(), team, cardId, x: spawnX, y: spawnY,
      hp: c.hp, maxHp: c.hp, shield: 0, maxShield: 0,
      isBuilding: false, radius: c.radius, flying: c.flying,
      angle: forwardAngle + (Math.random() - 0.5) * 0.4,
      wanderTimer: 1.0 + Math.random() * 1.4,
      atkCd: c.firstShotDelay || 0.3
    });
  } else if (c.type === 'spell_saw') {
    // Пила летит из точки запуска в точку в 3 клетках от конца вражеского поля по центру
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
    // Центральная на 5-й клетке (сверху площадки), боковые вылазят на 1 клетку наружу в самом низу площадки
    const { c0, r0, r1 } = getFootprintBounds(spawnX, spawnY, 5);
    const leftX = (c0 - 0.5) * CELL;   // на 1 клетку левее площадки 5x5
    const centerX = (c0 + 2.5) * CELL; // по центру площадки 5x5
    const rightX = (c0 + 5.5) * CELL;  // на 1 клетку правее площадки 5x5

    const yFront = team === 1 ? ((r0 + 0.5) * CELL) : ((r1 + 0.5) * CELL);
    const yBack = team === 1 ? ((r1 + 0.5) * CELL) : ((r0 + 0.5) * CELL);
    const rocketDirY = team === 1 ? -1 : 1;

    const rocketsData = [
      { x: centerX, y: yFront },
      { x: leftX, y: yBack },
      { x: rightX, y: yBack }
    ];

    rocketsData.forEach(rd => {
      // Если боковая ракета вышла за пределы арены — просто пропадает
      if (rd.x < 0 || rd.x > W || rd.y < 0 || rd.y > H) return;
      projectiles.push({
        type: 'rocket', team, x: rd.x, y: rd.y,
        vy: rocketDirY * c.speed, dmg: c.dmg, splashCells: c.splashCells
      });
    });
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

  // Обновление юнитов и строений
  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i];
    if (e.hp <= 0) { entities.splice(i, 1); continue; }
    const spec = CARDS[e.cardId];
    if (e.atkCd > 0) e.atkCd -= dt;

    // 1. ТЕЛЕЖКА (плавный нелинейный каток на 50% поля + упругий отскок от стен + 2 пушки каждые 22.5°)
    if (spec.type === 'building_cart') {
      if (e.slideDistLeft > 0) {
        // Скорость пропорциональна остатку пути -> в начале быстро, в конце плавно замедляется
        const speed = Math.max(25, e.slideDistLeft * 3.8);
        const step = Math.min(e.slideDistLeft, speed * dt);
        e.slideDistLeft -= step;
        e.vy = e.slideDirY * (step / dt);
      } else {
        // Затухание импульса от столкновений
        e.vx *= Math.pow(0.05, dt);
        e.vy *= Math.pow(0.05, dt);
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;

      // Упругий отскок от стен
      if (e.x < e.radius) { e.x = e.radius; e.vx = Math.abs(e.vx); }
      if (e.x > W - e.radius) { e.x = W - e.radius; e.vx = -Math.abs(e.vx); }
      if (e.y < e.radius) { e.y = e.radius; e.vy = Math.abs(e.vy); e.slideDirY = 1; }
      if (e.y > H - e.radius) { e.y = H - e.radius; e.vy = -Math.abs(e.vy); e.slideDirY = -1; }

      if (Math.hypot(e.vx, e.vy) > 15) {
        paintRadius(e.x, e.y, 1.4, e.team);
      }

      // Вращение и стрельба с двух противоположных сторон ровно на шагах 22.5°
      const dAng = spec.rotSpeed * dt;
      e.angle += dAng;
      e.rotAccum += dAng;
      if (e.rotAccum >= spec.shootStep) {
        e.rotAccum -= spec.shootStep;
        // Округляем угол до ближайших 22.5 градусов (PI/8)
        const snappedAng = Math.round(e.angle / spec.shootStep) * spec.shootStep;
        [snappedAng, snappedAng + Math.PI].forEach(gunAng => {
          projectiles.push({
            type: 'spike', team: e.team,
            x: e.x + Math.cos(gunAng) * e.radius,
            y: e.y + Math.sin(gunAng) * e.radius,
            vx: Math.cos(gunAng) * 14 * CELL,
            vy: Math.sin(gunAng) * 14 * CELL,
            dmg: spec.dmg, life: 1.2
          });
        });
      }
    }
    // 2. МОНОМЁТ
    else if (spec.type === 'building_mortar') {
      e.hp -= (spec.hp / spec.lifeTime) * dt;
      if (e.hp <= 0) { entities.splice(i, 1); continue; }
      if (e.atkCd <= 0) {
        e.atkCd = 1 / spec.atkSpeed;
        const targetY = clamp(e.y + e.dirY * spec.rangeCells * CELL, CELL, H - CELL);
        projectiles.push({
          type: 'mortar_shell', team: e.team,
          sx: e.x, sy: e.y, tx: e.x, ty: targetY,
          t: 0, duration: 1.2, dmg: spec.dmg, airMult: spec.airMult
        });
      }
    }
    // 3. ПОДВИЖНЫЕ ЮНИТЫ (Армия миньонов, Купидон, Пиромеханика)
    else {
      // Наземные юниты (включая миньонов и купидона) красят клетки под собой
      if (!e.flying) {
        paintCell(Math.floor(e.x / CELL), Math.floor(e.y / CELL), e.team);
      }

      // Ищем врага по всей арене: если враги есть — идём на ближайшего, если нет — блуждаем
      const target = findNearestEnemy(e, 9999);
      if (target) {
        const dist = Math.hypot(target.x - e.x, target.y - e.y);
        if (dist <= spec.range + target.radius) {
          if (e.atkCd <= 0) {
            e.atkCd = 1 / spec.atkSpeed;
            // После атаки слегка меняем курс (максимум на 10 градусов)
            e.angle += (Math.random() - 0.5) * 2 * (10 * Math.PI / 180);

            if (spec.id === 'cupid') {
              projectiles.push({
                type: 'homing_arrow', team: e.team, x: e.x, y: e.y, targetId: target.id,
                speed: 14 * CELL, dmg: spec.dmg, airMult: spec.airMult
              });
            } else if (spec.id === 'pyro') {
              effects.push({ type: 'fire_boom', x: target.x, y: target.y, r: spec.splashCells * CELL, team: e.team, ttl: 0.3 });
              paintRadius(target.x, target.y, spec.splashCells, e.team);
              entities.forEach(other => {
                if (other.team !== e.team && Math.hypot(other.x - target.x, other.y - target.y) <= spec.splashCells * CELL + other.radius) {
                  applyDamage(other, spec.dmg, false);
                }
              });
            } else {
              applyDamage(target, spec.dmg, false);
            }
          }
        } else {
          // Идём в сторону врага
          const toEnemy = Math.atan2(target.y - e.y, target.x - e.x);
          e.angle = toEnemy;
          e.x += Math.cos(e.angle) * spec.speed * dt;
          e.y += Math.sin(e.angle) * spec.speed * dt;
        }
      } else {
        // Врагов на карте нет — идём в рандомную сторону с отражением от стен как луч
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
      }
    }
  }

  resolveCollisions();
  updateProjectiles(dt);
  updateWaves(dt);

  // Победа присуждается автоматически, когда у одной из сторон остаётся <= 16 незакрашенных клеток
  const { blueCells, redCells } = calcCellCounts();
  const totalCells = ROWS * COLS;
  if (blueCells >= totalCells - 16 || redCells >= totalCells - 16) {
    finishMatch();
  }
}

// Коллизии между объектами (включая идеально упругий обмен импульсом между Тележками)
function resolveCollisions() {
  for (let i = 0; i < entities.length; i++) {
    for (let j = i + 1; j < entities.length; j++) {
      const a = entities[i];
      const b = entities[j];
      if (a.flying !== b.flying) continue;

      // Неподвижное здание (Мономёт) — квадратная коллизия
      if ((a.isBuilding && !a.pushable) || (b.isBuilding && !b.pushable)) {
        const bld = (a.isBuilding && !a.pushable) ? a : b;
        const unit = bld === a ? b : a;
        if (unit.isBuilding && !unit.pushable) continue;

        const bounds = getFootprintBounds(bld.x, bld.y, bld.footprint);
        const minX = bounds.c0 * CELL, maxX = (bounds.c1 + 1) * CELL;
        const minY = bounds.r0 * CELL, maxY = (bounds.r1 + 1) * CELL;

        const closestX = clamp(unit.x, minX, maxX);
        const closestY = clamp(unit.y, minY, maxY);
        const dx = unit.x - closestX;
        const dy = unit.y - closestY;
        const dist = Math.hypot(dx, dy);

        if (dist < unit.radius) {
          const push = unit.radius - dist + 0.5;
          const ang = dist > 0.001 ? Math.atan2(dy, dx) : 0;
          unit.x = clamp(unit.x + Math.cos(ang) * push, unit.radius, W - unit.radius);
          unit.y = clamp(unit.y + Math.sin(ang) * push, unit.radius, H - unit.radius);
          if (unit.pushable) {
            // Упругий отскок тележки от здания
            const nx = Math.cos(ang), ny = Math.sin(ang);
            const dot = unit.vx * nx + unit.vy * ny;
            if (dot < 0) {
              unit.vx -= 2 * dot * nx;
              unit.vy -= 2 * dot * ny;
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

        // Если обе сущности — Тележки: идеально упругий удар (передача скорости вдоль оси столкновения)
        if (a.pushable && b.pushable) {
          a.x = clamp(a.x - nx * overlap * 0.5, a.radius, W - a.radius);
          a.y = clamp(a.y - ny * overlap * 0.5, a.radius, H - a.radius);
          b.x = clamp(b.x + nx * overlap * 0.5, b.radius, W - b.radius);
          b.y = clamp(b.y + ny * overlap * 0.5, b.radius, H - b.radius);

          const vA_n = a.vx * nx + a.vy * ny;
          const vB_n = b.vx * nx + b.vy * ny;
          if (vA_n - vB_n > 0) {
            const diff = vA_n - vB_n;
            a.vx -= diff * nx;
            a.vy -= diff * ny;
            b.vx += diff * nx;
            b.vy += diff * ny;
            a.slideDistLeft = 0;
            b.slideDistLeft = 0;
          }
          continue;
        }

        const wA = a.pushable ? 0.25 : 0.5;
        const wB = b.pushable ? 0.25 : 0.5;
        const sum = wA + wB;

        a.x = clamp(a.x - nx * overlap * (wA / sum), a.radius, W - a.radius);
        a.y = clamp(a.y - ny * overlap * (wA / sum), a.radius, H - a.radius);
        b.x = clamp(b.x + nx * overlap * (wB / sum), b.radius, W - b.radius);
        b.y = clamp(b.y + ny * overlap * (wB / sum), b.radius, H - b.radius);
      }
    }
  }
}

// Снаряды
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

      const col = Math.floor(p.x / CELL);
      const row = Math.floor(p.y / CELL);
      if (col !== p.lastCol || row !== p.lastRow) {
        p.lastCol = col;
        p.lastRow = row;
        if (row >= 0 && row < ROWS && col >= 0 && col < COLS && grid[row][col] !== p.team) {
          grid[row][col] = p.team;
          p.hp -= CARDS.saw.paintCost;
        }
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

          // Пила слабо толкает Тележку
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

      // Ракеты пролетают над своими картами и срабатывают только на врагов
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
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0 || p.x < 0 || p.x > W || p.y < 0 || p.y > H) {
        projectiles.splice(i, 1);
        continue;
      }

      // Если пулька Тележки налетает на не закрашенную своим цветом клетку — красит её и пропадает
      const col = Math.floor(p.x / CELL);
      const row = Math.floor(p.y / CELL);
      if (row >= 0 && row < ROWS && col >= 0 && col < COLS && grid[row][col] !== p.team) {
        grid[row][col] = p.team;
        projectiles.splice(i, 1);
        continue;
      }

      for (const e of entities) {
        if (e.team !== p.team && Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + 4) {
          applyDamage(e, p.dmg, true); // пробивает щит, но не насквозь
          projectiles.splice(i, 1);
          break;
        }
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
        p.x += (dx / dist) * p.speed * dt;
        p.y += (dy / dist) * p.speed * dt;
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

      // В воздухе бьёт по воздушным целям с x4 уроном
      if (height > 0.35) {
        for (const e of entities) {
          if (e.team !== p.team && e.flying && Math.hypot(e.x - curX, e.y - curY) <= e.radius + 8) {
            applyDamage(e, Math.round(p.dmg * (p.airMult || 4)), false);
            projectiles.splice(i, 1);
            break;
          }
        }
      }

      if (p.t >= 1) {
        entities.forEach(e => {
          if (e.team !== p.team && !e.flying && Math.hypot(e.x - p.tx, e.y - p.ty) <= 1.5 * CELL + e.radius) {
            applyDamage(e, p.dmg, false);
          }
        });
        waves.push({
          team: p.team,
          cx: Math.floor(p.tx / CELL),
          cy: Math.floor(p.ty / CELL),
          step: 0,
          maxRadius: 6,
          timer: 0,
          blockedAngles: []
        });
        projectiles.splice(i, 1);
      }
    }
  }
}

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
        const hitUnit = entities.some(e => !e.flying && Math.hypot(e.x - cellX, e.y - cellY) < e.radius + 4);
        if (hitUnit) {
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
  for (const other of entities) {
    if (other.team === me.team) continue;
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
  const { blueExact } = calcExactScore();
  const bluePct = Math.round(blueExact);
  const redPct = 100 - bluePct;
  sendNet({ type: 'GAME_OVER', bluePct, redPct });
  showGameOver(bluePct, redPct);
}
