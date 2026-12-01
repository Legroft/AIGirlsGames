"use strict";

const Arena = (() => {
  const Width = 1200;
  const Height = 800;
  const StockCount = 5;
  const Stages = Object.freeze([
    {
      id: "deck", name: "主控甲板",
      platforms: [{x: 141, y: 505, w: 918, primary: true}, {x: 231, y: 363, w: 205, motion:[64, 20, 7.5]}, {x: 566, y: 283, w: 195}, {x: 843, y: 395, w: 140}],
      spawns: [[346, 505], [854, 505], [338, 363], [911, 395]], core: [665, 245],
    },
    {
      id: "radiator", name: "散热外环",
      platforms: [{x: 335, y: 512, w: 527, primary: true}, {x: 114, y: 402, w: 204}, {x: 882, y: 389, w: 197, motion:[68, 34, 6.7]}, {x: 409, y: 297, w: 218}],
      spawns: [[448, 512], [751, 512], [212, 402], [966, 389]], core: [520, 257],
    },
    {
      id: "relay", name: "中继井", tone: "violet",
      platforms: [{x:159,y:542,w:882,primary:true},{x:166,y:358,w:170},{x:493,y:376,w:224,motion:[104,28,6.8]},{x:863,y:351,w:170}],
      spawns:[[322,542],[879,542],[243,358],[941,351]], core:[601,335],
      zones:[{x:548,y:542,width:104,period:8,phase:1}],
    },
    {
      id: "shuttle", name: "接驳舱", tone: "amber",
      platforms: [{x:279,y:517,w:641,primary:true},{x:124,y:393,w:172,motion:[64,12,6.4]},{x:906,y:393,w:169,motion:[-64,12,6.4]},{x:535,y:291,w:149}],
      spawns:[[412,517],[780,517],[208,393],[997,393]], core:[607,249],
      walls:[{x:116,y:342,h:198},{x:1084,y:342,h:198}],
    },
  ]);
  const Rule = Object.freeze({ Stock:"stock", Time:"time", Endurance:"endurance", Practice:"practice", Tutorial:"tutorial" });
  const ItemKind = Object.freeze({ Bomb:"bomb", Mine:"mine" });
  const ItemState = Object.freeze({ Ready:"ready", Flying:"flying", Armed:"armed" });
  const Mode = Object.freeze({ Playing: "playing", Over: "over" });
  const Move = Object.freeze({
    Jab: "jab", RunPunch: "run-punch", AirPunch: "air-punch", Uppercut: "uppercut", BackThrow: "back-throw",
    Packet: "packet", PacketBurst: "packet-burst", Pulse: "pulse", Comet: "comet",
    Quill: "quill", QuillRise: "quill-rise", Orb: "orb", Arc: "arc", Core: "core",
    Moonbeam:"moonbeam", MoonRise:"moon-rise", Fan:"fan", FanRise:"fan-rise",
    Bomb:"bomb", Mine:"mine", Hazard:"hazard",
  });
  const Projectile = Object.freeze({ Packet: "packet", Shard: "shard", Pulse: "pulse", Comet: "comet", Quill: "quill", Orb: "orb", Fan:"fan" });
  const Effect = Object.freeze({ Hit: "hit", Block: "block", Cast: "cast", Jump: "jump", Land: "land", KO: "ko", Pickup: "pickup", Drop: "drop", Explode: "explode", Count: "count", Go: "go", Dodge:"dodge", Toss:"toss", Wave:"wave" });
  const SeatColors = Object.freeze(["#ff9c75", "#81c9ff", "#a9db7c", "#ffd46e"]);

  // 招式的判定、动画与音效以同一动作标识串联，玩家和电脑使用相同的战斗参数。
  const Fighters = Object.freeze([
    { id: "deepseek", name: "DeepSeek", color: "#7bc7ff", reference: "TrashLock", skill: "抛数据包", upSkill: "鲸潮散射", special: Move.Packet, rise: Move.PacketBurst, weight: 1.15, speed: 360 },
    { id: "gpt", name: "GPT", color: "#e5ccff", reference: "PeachLock", skill: "龙息脉冲", upSkill: "弧光爆弹", special: Move.Pulse, rise: Move.Comet, weight: 1.01, speed: 390 },
    { id: "claude", name: "Claude", color: "#ffab77", reference: "AubergineLock", skill: "投注释笔", upSkill: "长笔升斩", special: Move.Quill, rise: Move.QuillRise, weight: 1.06, speed: 375 },
    { id: "gemini", name: "Gemini", color: "#bd9cff", reference: "BallLock", skill: "星电球", upSkill: "星雷上升", special: Move.Orb, rise: Move.Arc, weight: .98, speed: 425 },
    { id: "kimi", name: "Kimi", color: "#b4d7fa", reference: "StrawberryLock", skill: "月弧光束", upSkill: "跃月", special: Move.Moonbeam, rise: Move.MoonRise, weight: 1.02, speed: 389 },
    { id: "qwen", name: "通义千问", color: "#8fdfdd", reference: "CoffeeLock", skill: "折扇风刃", upSkill: "云扇冲升", special: Move.Fan, rise: Move.FanRise, weight: 1.03, speed: 414 },
  ]);
  const Strike = Object.freeze({
    [Move.Jab]: { damage: 5, force: 285, lift: 345, windup: .055, active: .082, duration: .25, range: 86, height: 57, fist: true },
    [Move.RunPunch]: { damage: 5, force: 318, lift: 370, windup: .060, active: .090, duration: .30, range: 101, height: 58, fist: true, lunge: 510 },
    [Move.AirPunch]: { damage: 10, force: 206, lift: 575, windup: .074, active: .100, duration: .30, range: 91, height: 67, fist: true },
    [Move.Uppercut]: { damage: 10, force: 85, lift: 700, windup: .095, active: .110, duration: .34, range: 72, height: 105, offsetY: -44, fist: true, around: true },
    [Move.BackThrow]: { damage: 15, force: 416, lift: 338, windup: .17, active: .040, duration: .36, range: 105, height: 68 },
    [Move.Packet]: { damage: 7, force: 290, lift: 350, windup: .165, duration: .39, cooldown: .44, projectile: Projectile.Packet },
    [Move.PacketBurst]: { damage: 9, force: 295, lift: 402, windup: .22, duration: .56, rise: 1330, carry: 235, projectile: Projectile.Shard, count: 10 },
    [Move.Pulse]: { damage: 10, force: 286, lift: 345, windup: .11, duration: .31, cooldown: .35, projectile: Projectile.Pulse },
    [Move.Comet]: { damage: 19, force: 375, lift: 433, windup: .34, duration: .63, rise: 1230, carry: 169, preLift: 880, projectile: Projectile.Comet },
    [Move.Quill]: { damage: 20, force: 337, lift: 419, windup: .22, duration: .48, cooldown: .59, projectile: Projectile.Quill },
    [Move.QuillRise]: { damage: 20, force: 123, lift: 685, windup: .19, active: .17, duration: .46, rise: 1500, carry: 171, range: 82, height: 85, offsetY: -69, around: true },
    [Move.Orb]: { damage: 8, force: 265, lift: 338, windup: .22, duration: .43, cooldown: .47, projectile: Projectile.Orb, shock: .22, range: 62, height: 47, active: .075 },
    [Move.Arc]: { damage: 20, force: 343, lift: 462, windup: .27, active: .15, duration: .54, rise: 1350, carry: 199, range: 115, height: 98, offsetY: -34, around: true, shock: .37 },
    [Move.Core]: { damage: 27, force: 444, lift: 475, windup: .10, active: .10, duration: .40, range: 198, height: 118, around: true },
    [Move.Moonbeam]: { damage: 22, force: 408, lift: 453, windup: .26, active: .17, duration: .54, cooldown:.66, range:344, height:42, beam:true },
    [Move.MoonRise]: { damage: 20, force: 319, lift: 465, windup: .10, active: .15, duration: .42, rise:1450, carry:175, range:96, height:83, offsetY:-23, around:true },
    [Move.Fan]: { damage: 15, force: 309, lift: 373, windup: .19, duration: .45, cooldown:.55, projectile:Projectile.Fan },
    [Move.FanRise]: { damage: 20, force: 354, lift: 434, windup: .09, active: .15, duration: .40, rise:1460, carry:246, range:104, height:80, around:true },
    [Move.Bomb]: { damage: 23, force: 466, lift: 535 },
    [Move.Mine]: { damage: 19, force: 414, lift: 516 },
    [Move.Hazard]: { damage: 18, force: 407, lift: 502 },
  });

  // 投射物的轨迹独立于角色的重力，便于调节慢抛、直射、散射以及墙面反弹。
  const Flight = Object.freeze({
    [Projectile.Packet]: { speed: 550, vertical: -197, gravity: 780, life: 1.48, radius: 17 },
    [Projectile.Shard]: { speed: 550, vertical: 0, gravity: 535, life: .89, radius: 16 },
    [Projectile.Pulse]: { speed: 1040, vertical: 0, gravity: 0, life: .80, radius: 17 },
    [Projectile.Comet]: { speed: 590, vertical: 265, gravity: 720, life: 1.72, radius: 26, splash: 105 },
    [Projectile.Quill]: { speed: 690, vertical: 0, gravity: 0, life: 1.28, radius: 21 },
    [Projectile.Orb]: { speed: 413, vertical: 0, gravity: 0, life: 2.0, radius: 26, weave: 23, reflect: true },
    [Projectile.Fan]: { speed: 724, vertical: 0, gravity: 0, life: 1.18, radius:23 },
  });
  const Gravity = 4950;
  const NoInput = Object.freeze({ direction: 0, up: false, down: false, jump: false, jab: false, special: false, shield: false, dodge: false });
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const toward = (delta) => Math.sign(delta) || 1;
  const isActive = (fighter) => fighter.stocks > 0 && fighter.respawn <= 0;

  function placeFighter(fighter, spawn) {
    const [x, y] = spawn;
    Object.assign(fighter, {
      x, y, facing: x < Width / 2 ? 1 : -1, vx: 0, vy: 0, damage: 0, grounded: true, jumpStock: 2,
      respawn: 0, recoveryUsed: false, guard: false, guardEnergy: 1, guardLock: 0, crouched: false,
      stun: 0, hitFlash: 0, shock: 0, strike: null, cooldown: 0, specialCooldown: 0, dropTime: 0, coreTime: 0,
      jumpBuffer: 0, jabBuffer: 0, jabUp: false, specialBuffer: 0, specialUp: false,
      platform: -1, dodgeTime: 0, dodgeDir: 0, combo: 0, launched: false, lastHit: null, item: null, hazardCooldown:0,
    });
  }

  function createFighter({fighterId,seat,level},index,stocks,stage) {
    const model = Fighters.find(entry=>entry.id===fighterId);
    const fighter = { model, seat, index, level:level??7, stocks, invulnerable:0, nextDecision:0, jumpDelay:0, plan:NoInput,
      knockouts:0, deaths:0, selfDestructs:0, deathOrder:-1 };
    placeFighter(fighter,stage.spawns[index]);
    fighter.platform=stage.platforms.findIndex(p=>p.y===fighter.y && fighter.x>=p.x && fighter.x<=p.x+p.w);
    return fighter;
  }

  function randomOpponent(random, previous) {
    const pool=Fighters.filter(fighter=>fighter.id!==previous);
    return pool[Math.floor(random()*pool.length)].id;
  }

  /** 赛制决定续命和排名。场地定义保持只读，移动中的平台保存在每一局的状态中。 */
  function create(slots, { stage=Stages[0], stocks=StockCount, practice=false, rule=practice?Rule.Practice:Rule.Stock,
    duration=180, itemFrequency=3, random=Math.random }={}) {
    const training = rule===Rule.Practice || rule===Rule.Tutorial;
    const entrants = rule===Rule.Endurance ? [slots[0],{fighterId:randomOpponent(random,slots[0].fighterId),seat:0,level:1}] : slots;
    const fighters = entrants.map((slot,index)=>createFighter(slot,index,rule===Rule.Endurance&&index===1?1:stocks,stage));
    const frequency = training ? 0 : itemFrequency;
    return {
      fighters, stage, stocks, practice:training, rule, duration, itemFrequency:frequency, random, elapsed:training?0:-5, clock:0, freeze:0,
      platforms:stage.platforms.map(p=>({...p})), status:Mode.Playing, projectiles:[], items:[], events:[], result:null,
      core:null, nextCore:frequency?17*3/frequency:Infinity, nextItem:frequency?5*3/frequency:Infinity,
      wave:1, defeated:0, elimination:0,
    };
  }

  function emit(match, kind, x, y, options = {}) {
    match.events.push({ kind, x, y, ...options });
  }

  function startMove(fighter, move) {
    fighter.strike = { move, age: 0, fired: false, hits: new Set() };
    fighter.cooldown = Strike[move].duration;
    if (move === Move.Core) fighter.coreTime = 0;
    const spec = Strike[move];
    if (spec.cooldown) {
      fighter.specialCooldown = spec.cooldown;
      if (fighter.grounded) fighter.vx = 0;
    }
  }

  function takeHit(match, target, attacker, move, push, scale=1) {
    if (!isActive(target) || target.invulnerable > 0 || target.dodgeTime > .055) return;
    const strike = Strike[move];
    const x = target.x;
    const y = target.y - (target.crouched ? 29 : 54);
    if (target.guard) {
      target.guardEnergy = Math.max(0, target.guardEnergy - strike.damage / 47);
      if (target.guardEnergy === 0) {
        target.guard = false;
        target.guardLock = 1.25;
        target.stun = Math.max(target.stun, .46);
      }
      target.vx += push * 117;
      match.freeze = Math.max(match.freeze, .024);
      emit(match, Effect.Block, x, y, { color: target.model.color, direction: push });
      return;
    }

    const comboMultiplier=1+Math.min(5,target.combo)*.5;
    const applied=Math.max(1,Math.floor(strike.damage*scale*comboMultiplier));
    target.damage=Math.min(999,target.damage+applied);
    target.combo++;
    target.launched=true;
    target.recoveryUsed=false;
    if(attacker && attacker!==target) target.lastHit=attacker;
    // 伤害累积决定横向飞行距离与滞空，体重只微调同一招式的击退。
    const power = Math.min(4.15, 1 + target.damage * .0088 + target.damage ** 2 * .000012) / target.model.weight;
    const forceScale=scale*(1+Math.min(5,target.combo-1)*.09);
    target.vx = push * strike.force * power * forceScale;
    target.vy = -strike.lift * Math.min(power, 2.72) * forceScale;
    target.stun = Math.max(strike.shock ?? 0, Math.min(.45, .072 + power * .092));
    target.shock = strike.shock ?? 0;
    target.hitFlash = .155;
    target.grounded = false;
    target.jumpStock = Math.min(1, target.jumpStock);
    target.strike = null;
    target.crouched = false;
    const heavy = strike.damage >= 19 || power > 2.4;
    match.freeze = Math.max(match.freeze, heavy ? .052 : .035);
    emit(match, Effect.Hit, x, y, { color: attacker?.model.color ?? "#ffd260", direction: push, heavy, fighter:target, attacker, combo:target.combo, damage:applied });
  }

  function updateStrike(match, fighter, dt) {
    const attack = fighter.strike;
    if (!attack) return;
    const { move } = attack;
    const spec = Strike[move];
    attack.age += dt;
    if (!attack.fired && spec.preLift && !attack.hopped && attack.age >= .13) {
      attack.hopped = true;
      fighter.vy = -spec.preLift;
      fighter.grounded = false;
    }
    if (attack.age < spec.windup) return;
    const attackY = fighter.y - (fighter.crouched ? 32 : 54) + (spec.offsetY ?? 0);
    if (move === Move.BackThrow) {
      const target = attack.victim;
      if (!isActive(target) || Math.abs(target.x - fighter.x) > 114 || Math.abs(target.y - fighter.y) > 77) {
        fighter.strike = null;
        return;
      }
      if (!attack.fired) {
        attack.fired = true;
        emit(match, Effect.Cast, fighter.x, attackY, { color: fighter.model.color, direction: -fighter.facing, move });
        takeHit(match, target, fighter, move, -fighter.facing);
      }
      if (attack.age >= spec.duration) fighter.strike = null;
      return;
    }
    if (!attack.fired) {
      if (move === Move.Jab || move === Move.RunPunch) {
        const victim = match.fighters.find((other) => other !== fighter && isActive(other) && other.invulnerable === 0 &&
          !other.guard && Math.abs(other.y - fighter.y) < 41 &&
          (other.x - fighter.x) * fighter.facing < 0 && Math.abs(other.x - fighter.x) < 44);
        if (victim) {
          startMove(fighter, Move.BackThrow);
          fighter.strike.victim = victim;
          victim.stun = Math.max(victim.stun, .20);
          victim.strike = null;
          victim.vx = 0;
          return;
        }
      }
      if (spec.lunge) fighter.vx = fighter.facing * spec.lunge;
      attack.fired = true;
      emit(match, Effect.Cast, fighter.x, attackY, { color: fighter.model.color, direction: fighter.facing, move, fighter });
      if (spec.rise) {
        fighter.recoveryUsed = true;
        fighter.grounded = false;
        fighter.vy = -spec.rise;
        fighter.vx = fighter.facing * spec.carry;
      }
      if (spec.projectile) spawnProjectiles(match, fighter, attack, attackY);
    }
    if (spec.range && attack.age <= spec.windup + spec.active) {
      for (const target of match.fighters) {
        if (target === fighter || !isActive(target) || attack.hits.has(target.index)) continue;
        const dx = target.x - fighter.x;
        const height = Math.abs(target.y - (target.crouched ? 29 : 54) - attackY);
        if (Math.abs(dx) > spec.range || height > spec.height || (!spec.around && dx * fighter.facing < -14)) continue;
        if ((move === Move.QuillRise && target.y > fighter.y - 28) || (spec.beam && Math.abs(dx)<24)) continue;
        attack.hits.add(target.index);
        const scale=spec.beam?clamp(1-Math.abs(dx)/386,.23,1):1;
        takeHit(match, target, fighter, move, spec.around ? toward(dx) : fighter.facing, scale);
      }
    }
    if (attack.age >= spec.duration) fighter.strike = null;
  }

  function spawnProjectiles(match, owner, attack, y) {
    const spec = Strike[attack.move];
    const kind = spec.projectile;
    const flight = Flight[kind];
    const count = spec.count ?? 1;
    for (let i=0; i<count; i++) {
      const angle = count === 1 ? 0 : i * Math.PI * 2 / count;
      const spread = count === 1 ? owner.facing : Math.cos(angle);
      match.projectiles.push({
        owner, kind, move: attack.move, age: 0, life: flight.life,
        x: owner.x + (count === 1 ? 36 : 26) * spread, y: y + Math.sin(angle) * 21,
        vx: flight.speed * spread, vy: flight.vertical + Math.sin(angle) * flight.speed,
        hits: attack.hits,
      });
    }
  }

  function explode(match, shot, radius) {
    emit(match, Effect.Explode, shot.x, shot.y, { color: shot.owner.model.color });
    for (const target of match.fighters) {
      if (target === shot.owner || !isActive(target) || shot.hits.has(target.index)) continue;
      if (Math.hypot(target.x - shot.x, target.y - 49 - shot.y) > radius) continue;
      shot.hits.add(target.index);
      takeHit(match, target, shot.owner, shot.move, toward(target.x - shot.x));
    }
  }

  function crossWall(walls, oldX, x, y) {
    return walls?.find(wall=>y>=wall.y && y<=wall.y+wall.h &&
      ((oldX<wall.x && x>=wall.x)||(oldX>wall.x&&x<=wall.x)));
  }

  function contactWithDeck(match, oldX, oldY, shot) {
    const wall=crossWall(match.stage.walls,oldX,shot.x,shot.y);
    if(wall) return {x:wall.x,y:shot.y,side:true,platform:-1};
    for (const [platform,{x,y,w,primary}] of match.platforms.entries()) {
      const within=shot.x>=x && shot.x<=x+w;
      if (within && oldY<=y && shot.y>y) return { x:shot.x, y, side:false, platform };
      if (shot.y<=y+2 || shot.y>y+(primary?66:24)) continue;
      if (oldX<x && shot.x>=x) return {x,y:shot.y,side:true,platform};
      if (oldX>x+w && shot.x<=x+w) return {x:x+w,y:shot.y,side:true,platform};
    }
    return null;
  }

  function updateProjectiles(match, dt) {
    for (const shot of match.projectiles) {
      const flight = Flight[shot.kind];
      const oldX = shot.x, oldY = shot.y;
      const weave = flight.weave ?? 0;
      shot.age += dt;
      shot.x += shot.vx * dt;
      shot.vy += flight.gravity * dt;
      shot.y += shot.vy * dt + weave * (Math.sin(shot.age * 13) - Math.sin((shot.age - dt) * 13));

      const dx = shot.x - oldX, dy = shot.y - oldY;
      const distance = dx**2 + dy**2;
      const deck = contactWithDeck(match, oldX, oldY, shot);
      if (deck) {
        shot.x = deck.x;
        shot.y = deck.y;
        if (flight.reflect && deck.side) {
          shot.vx *= -1;
          shot.x += Math.sign(shot.vx) * 2;
          emit(match, Effect.Block, shot.x, shot.y, { color: shot.owner.model.color });
          continue;
        }
        if (flight.splash) explode(match, shot, flight.splash);
        shot.age = shot.life;
        continue;
      }

      for (const target of match.fighters) {
        if (target === shot.owner || !isActive(target) || target.invulnerable > 0 || shot.hits.has(target.index)) continue;
        const tx = target.x - oldX, ty = target.y - (target.crouched ? 28 : 54) - oldY;
        const along = clamp((tx*dx + ty*dy) / (distance || 1), 0, 1);
        if (Math.hypot(tx-dx*along,ty-dy*along) > flight.radius + 15) continue;
        if (flight.splash) {
          explode(match, shot, flight.splash);
        } else {
          shot.hits.add(target.index);
          takeHit(match, target, shot.owner, shot.move, toward(shot.vx));
        }
        shot.age = shot.life;
        break;
      }
    }
    match.projectiles = match.projectiles.filter((shot) => shot.age < shot.life && shot.y < Height + 170 &&
      shot.x > -190 && shot.x < Width + 190 && shot.y > -400);
  }

  function botInput(match, fighter, dt) {
    fighter.nextDecision -= dt;
    fighter.jumpDelay -= dt;
    const others = match.fighters.filter((other) => other !== fighter && isActive(other));
    if (!others.length) return NoInput;
    if (fighter.nextDecision > 0) return { ...fighter.plan, jump: false, jab: false, special: false };

    const target = others.reduce((near, other) =>
      Math.hypot(near.x - fighter.x, (near.y - fighter.y) * .8) < Math.hypot(other.x - fighter.x, (other.y - fighter.y) * .8) ? near : other);
    const base = match.platforms[0];
    const affordable = match.platforms.filter(({ y }) => fighter.y - y < 153 || y === base.y);
    const landable = affordable.reduce((near, platform) =>
      Math.abs(platform.x + platform.w / 2 - fighter.x) < Math.abs(near.x + near.w / 2 - fighter.x) ? platform : near, base);
    const outside = fighter.x < base.x + 28 || fighter.x > base.x + base.w - 28;
    const isRecovering = !fighter.grounded && (fighter.y > base.y + 17 || (outside && fighter.y > landable.y - 15));
    const goal = isRecovering ? clamp(fighter.x, landable.x + 43, landable.x + landable.w - 43) : clamp(target.x, 150, Width - 150);
    const dx = goal - fighter.x;
    const dy = target.y - fighter.y;
    const distance = Math.abs(target.x - fighter.x);
    const roll = match.random();
    const dangerous = target.strike && distance < 115 && Math.abs(dy) < 70;
    const canJump = canJumpNow(fighter) && fighter.jumpDelay <= 0;
    const shouldJump = canJump && (isRecovering ? fighter.vy > -58 && fighter.y > landable.y - 28 :
      (dy < -62 && (fighter.grounded || fighter.vy > 82)) || (fighter.grounded && outside && distance > 156 && roll > .44));
    const shouldRecover = isRecovering && fighter.y > landable.y + 28 && fighter.jumpStock === 0 && !fighter.recoveryUsed && fighter.vy > -135;
    const towardTarget = toward(target.x - fighter.x);
    const attacksAbove = !isRecovering && dy < -50 && dy > -180 && distance < 105 && !fighter.recoveryUsed && roll > .63;
    const special = shouldRecover || attacksAbove || (!isRecovering && Math.abs(dy) < 66 && fighter.specialCooldown === 0 &&
      distance < 420 && (distance > 83 || !target.grounded) && roll > .63 - fighter.level * .056);
    const xDirection = Math.abs(dx) > (isRecovering ? 27 : 66) ? toward(dx) : 0;
    const input = {
      direction: xDirection || (!isRecovering && distance < 135 && fighter.facing !== towardTarget ? towardTarget : 0),
      up: shouldRecover || attacksAbove,
      down: !isRecovering && dy > 90 && fighter.grounded && fighter.y < base.y && Math.abs(dx) < 54,
      jump: shouldJump,
      special,
      jab: !isRecovering && (fighter.item ? distance<270 : distance<(fighter.coreTime>0?175:82)) && Math.abs(dy)<64 && roll>.46-fighter.level*.026,
      shield: !isRecovering && !!dangerous && fighter.grounded && fighter.guardEnergy>.23 && roll<fighter.level*.023,
      dodge: !!dangerous && fighter.level>=8 && roll<.16,
    };
    if (shouldJump) fighter.jumpDelay = .23;
    fighter.plan = input;
    fighter.nextDecision = isRecovering ? .042 : Math.max(.035,.26-fighter.level*.012)+match.random()*.085;
    return input;
  }

  function bufferInput(fighter, input) {
    if (input.jump) fighter.jumpBuffer = .100;
    if (input.jab) {
      fighter.jabBuffer = .12;
      fighter.jabUp = input.up;
    }
    if (input.special) {
      fighter.specialBuffer = .12;
      fighter.specialUp = input.up;
    }
  }

  function canJumpNow(fighter) {
    return fighter.jumpStock===2 || (fighter.jumpStock===1 && fighter.vy>=-130);
  }

  function updateFighter(match, fighter, input, dt) {
    fighter.invulnerable = Math.max(0, fighter.invulnerable - dt);
    fighter.hitFlash = Math.max(0, fighter.hitFlash - dt);
    fighter.shock = Math.max(0, fighter.shock - dt);
    fighter.dodgeTime = Math.max(0,fighter.dodgeTime-dt);
    fighter.hazardCooldown = Math.max(0,fighter.hazardCooldown-dt);
    fighter.stun = Math.max(0, fighter.stun - dt);
    fighter.cooldown = Math.max(0, fighter.cooldown - dt);
    fighter.specialCooldown = Math.max(0, fighter.specialCooldown - dt);
    fighter.coreTime = Math.max(0, fighter.coreTime - dt);
    fighter.dropTime = Math.max(0, fighter.dropTime - dt);
    fighter.guardLock = Math.max(0, fighter.guardLock - dt);
    fighter.jumpBuffer = Math.max(0, fighter.jumpBuffer - dt);
    fighter.jabBuffer = Math.max(0, fighter.jabBuffer - dt);
    fighter.specialBuffer = Math.max(0, fighter.specialBuffer - dt);

    if (fighter.stocks <= 0) return;
    if (fighter.respawn > 0) {
      fighter.respawn -= dt;
      if (fighter.respawn <= 0) {
        placeFighter(fighter, match.stage.spawns[fighter.index]);
        fighter.invulnerable=3;
      }
      return;
    }

    const canGuard=fighter.grounded&&!fighter.strike&&fighter.stun===0&&fighter.guardLock===0&&fighter.guardEnergy>0;
    if(input.shield && canGuard && input.dodge && input.direction && fighter.dodgeTime===0 && fighter.guardEnergy>=.19) {
      fighter.dodgeTime=.28;
      fighter.dodgeDir=input.direction;
      fighter.guardEnergy-=.19;
      emit(match,Effect.Dodge,fighter.x,fighter.y-35,{fighter,color:fighter.model.color,direction:fighter.dodgeDir});
    }
    fighter.guard=input.shield&&canGuard&&fighter.dodgeTime===0;
    fighter.guardEnergy = clamp(fighter.guardEnergy + (fighter.guard ? -.36 : .45) * dt, 0, 1);
    if (fighter.guard && fighter.guardEnergy === 0) {
      fighter.guard = false;
      fighter.guardLock = 1.05;
    }

    const currentDeck=fighter.grounded&&match.platforms.find(p=>Math.abs(fighter.y-p.y)<1.5&&fighter.x>=p.x-9&&fighter.x<=p.x+p.w+9);
    fighter.crouched = !!(input.down && currentDeck?.primary && !fighter.guard && fighter.stun === 0);
    if(fighter.dodgeTime>0) {
      fighter.vx=fighter.dodgeDir*(fighter.dodgeTime>.06?580:190);
    } else if (fighter.stun === 0 && !fighter.guard) {
      const dashing = fighter.strike?.fired && fighter.strike.move === Move.RunPunch && fighter.strike.age < .143;
      const recovering = fighter.strike?.fired && !!Strike[fighter.strike.move].rise;
      if (input.direction && !fighter.strike && !fighter.crouched) fighter.facing = input.direction;
      if (!dashing && !recovering) {
        const speed = fighter.model.speed * (fighter.crouched ? .12 : fighter.strike && fighter.grounded ? .26 : 1);
        const target = input.direction * speed;
        const maxChange = (fighter.grounded ? 9400 : 2770) * dt;
        fighter.vx += clamp(target - fighter.vx, -maxChange, maxChange);
      }
      if (input.down && currentDeck && !currentDeck.primary) {
        fighter.dropTime = .17;
        fighter.grounded = false;
        fighter.y += 3;
      } else if (fighter.jumpBuffer > 0 && canJumpNow(fighter) && !recovering && !fighter.crouched) {
        fighter.jumpBuffer = 0;
        fighter.grounded = false;
        fighter.vy = fighter.jumpStock === 2 ? -1780 : -1350;
        fighter.jumpStock -= 1;
        emit(match, Effect.Jump, fighter.x, fighter.y, { color:fighter.model.color, fighter, double:fighter.jumpStock===0 });
      }
      if (input.down && !fighter.grounded && fighter.vy > 65 && !recovering) fighter.vy = Math.max(fighter.vy, 955);
      if (fighter.cooldown === 0) {
        if (fighter.specialBuffer > 0 && fighter.specialUp && !fighter.recoveryUsed) {
          startMove(fighter, fighter.model.rise);
          fighter.specialBuffer = 0;
        } else if (fighter.specialBuffer > 0 && fighter.specialCooldown === 0) {
          startMove(fighter, fighter.model.special);
          fighter.specialBuffer = 0;
        } else if (fighter.jabBuffer > 0) {
          const moving = Math.abs(fighter.vx) > 65;
          const normal = !fighter.grounded ? Move.AirPunch : moving ? Move.RunPunch : fighter.jabUp ? Move.Uppercut : Move.Jab;
          if (!useItem(match,fighter,fighter.jabUp,input.down)) startMove(fighter,fighter.coreTime>0?Move.Core:normal);
          fighter.jabBuffer = 0;
        }
      }
    } else if (fighter.guard) {
      fighter.vx *= 1 - Math.min(1, 24 * dt);
    } else {
      fighter.vx *= 1 - .27 * dt;
    }

    const beforeY = fighter.y;
    const wasGrounded = fighter.grounded;
    const oldX=fighter.x;
    fighter.x+=fighter.vx*dt;
    const wall=crossWall(match.stage.walls,oldX,fighter.x,fighter.y-47);
    if(wall){
      fighter.x=wall.x+Math.sign(oldX-wall.x)*2;
      if(fighter.launched){
        fighter.vx*=-.80;
        emit(match,Effect.Block,fighter.x,fighter.y-45,{fighter,color:fighter.model.color});
      }else fighter.vx=0;
    }
    fighter.vy = Math.min(1870, fighter.vy + Gravity * dt);
    fighter.y += fighter.vy * dt;
    fighter.grounded = false;
    fighter.platform=-1;

    // 脚底在下降时越过平台上缘才落地，小平台允许从下方跳过。
    if (fighter.vy >= 0) {
      for (const [index,platform] of match.platforms.entries()) {
        if ((!platform.primary && fighter.dropTime > 0) || fighter.x < platform.x - 9 || fighter.x > platform.x + platform.w + 9 ||
            beforeY > platform.y + 1 || fighter.y < platform.y) continue;
        if (!wasGrounded && fighter.vy > 290) emit(match, Effect.Land, fighter.x, platform.y, { color: fighter.model.color });
        fighter.y = platform.y;
        fighter.vy = 0;
        fighter.grounded = true;
        fighter.platform=index;
        fighter.jumpStock = 2;
        fighter.recoveryUsed = false;
        fighter.combo=0;
        fighter.launched=false;
        fighter.lastHit=null;
        break;
      }
    }
    if (!fighter.grounded && (wasGrounded || fighter.dropTime > 0)) fighter.jumpStock = Math.min(1, fighter.jumpStock);

    if (fighter.x < -125 || fighter.x > Width + 125 || fighter.y > Height + 40 || fighter.y < -337) {
      eliminate(match,fighter);
    }
  }

  function updateCore(match) {
    if (!match.core && match.elapsed >= match.nextCore) {
      const [x, y] = match.stage.core;
      match.core = { x, y, expiry: match.elapsed + 12 };
      match.nextCore=match.itemFrequency?match.elapsed+26*3/match.itemFrequency:Infinity;
      emit(match, Effect.Drop, x, y, { color: "#ffd260" });
    }
    if (!match.core) return;
    if (match.elapsed >= match.core.expiry) {
      match.core = null;
      return;
    }
    for (const fighter of match.fighters) {
      if (!isActive(fighter) || Math.hypot(fighter.x - match.core.x, fighter.y - 44 - match.core.y) > 43) continue;
      fighter.coreTime = 14;
      emit(match, Effect.Pickup, match.core.x, match.core.y, { fighter, color: "#ffd260" });
      match.core = null;
      break;
    }
  }

  /** 放置可拾取的道具，平台索引用于让道具随平台移动。 */
  function placeItem(match,kind,x,y,platform=-1,lifetime=12) {
    match.items.push({kind,state:ItemState.Ready,x,y,platform,dx:platform<0?0:x-match.platforms[platform].x,
      dy:platform<0?0:y-match.platforms[platform].y,life:lifetime,age:0});
    emit(match,Effect.Drop,x,y,{color:"#ffc379",item:kind});
  }

  function useItem(match,fighter,up,down) {
    if(fighter.item){
      const kind=fighter.item;
      const vx=up?fighter.vx*.15:fighter.facing*(down?200:635)+fighter.vx*.16;
      const vy=up?-1080:down?520:-279;
      match.items.push({kind,state:ItemState.Flying,x:fighter.x+(up?0:39*fighter.facing),y:fighter.y-52,
        vx,vy,age:0,life:3.4,owner:fighter,platform:-1,hit:new Set()});
      fighter.item=null;
      fighter.cooldown=.26;
      emit(match,Effect.Toss,fighter.x,fighter.y-50,{fighter,item:kind,color:"#ffc379",direction:fighter.facing});
      return true;
    }
    const index=match.items.findIndex(item=>item.state===ItemState.Ready&&Math.hypot(item.x-fighter.x,item.y-fighter.y+31)<68);
    if(index<0) return false;
    const [item]=match.items.splice(index,1);
    fighter.item=item.kind;
    fighter.cooldown=.20;
    emit(match,Effect.Pickup,item.x,item.y,{fighter,item:item.kind,color:"#ffc379"});
    return true;
  }

  function itemBlast(match,item) {
    const radius=item.kind===ItemKind.Bomb?122:100;
    const attack=item.kind===ItemKind.Bomb?Move.Bomb:Move.Mine;
    emit(match,Effect.Explode,item.x,item.y,{color:"#ffc379",fighter:item.owner,item:item.kind});
    for(const target of match.fighters) if(isActive(target)&&Math.hypot(target.x-item.x,target.y-44-item.y)<radius) {
      takeHit(match,target,item.owner,attack,toward(target.x-item.x));
    }
    item.age=item.life;
  }

  function updateItems(match,dt) {
    if(match.elapsed>=match.nextItem){
      const platform=Math.floor(match.random()*match.platforms.length);
      const p=match.platforms[platform];
      const x=p.x+32+(p.w-64)*match.random();
      placeItem(match,match.random()<.55?ItemKind.Bomb:ItemKind.Mine,x,p.y-20,platform);
      match.nextItem=match.elapsed+(6+match.random()*5)*3/match.itemFrequency;
    }
    for(const item of match.items){
      item.age+=dt;
      if(item.state!==ItemState.Flying){
        if(item.platform>=0){
          const p=match.platforms[item.platform];
          item.x=p.x+item.dx;
          item.y=p.y+item.dy;
        }
        if(item.state===ItemState.Armed&&item.age>=1&&match.fighters.some(fighter=>isActive(fighter)&&
          Math.hypot(fighter.x-item.x,fighter.y-36-item.y)<55)){
          itemBlast(match,item);
        }
        continue;
      }
      const oldX=item.x,oldY=item.y;
      item.vy+=1090*dt;
      item.x+=item.vx*dt;
      item.y+=item.vy*dt;
      const deck=contactWithDeck(match,oldX,oldY,item);
      if(deck){
        item.x=deck.x;
        item.y=deck.y-(deck.side?0:9);
        if(item.kind===ItemKind.Bomb){
          itemBlast(match,item);
        }else{
          item.state=ItemState.Armed;
          item.age=0;
          item.life=17;
          item.platform=deck.platform;
          if(deck.platform>=0){
            item.dx=item.x-match.platforms[deck.platform].x;
            item.dy=item.y-match.platforms[deck.platform].y;
          }
        }
        continue;
      }
      for(const fighter of match.fighters){
        if(fighter===item.owner||!isActive(fighter)||fighter.invulnerable>0||
          item.hit.has(fighter.index)||Math.hypot(fighter.x-item.x,fighter.y-50-item.y)>34) continue;
        if(item.kind===ItemKind.Bomb){
          itemBlast(match,item);
          break;
        }
        item.hit.add(fighter.index);
        takeHit(match,fighter,item.owner,Move.Mine,toward(item.vx),.65);
        item.vx*=.59;
        item.vy=-163;
      }
    }
    match.items=match.items.filter(item=>item.age<item.life&&item.x>-190&&item.x<Width+190&&item.y<Height+150);
  }

  function updatePlatforms(match) {
    for(const [index,p] of match.platforms.entries()){
      if(!p.motion) continue;
      const [ampX,ampY,period]=p.motion;
      const base=match.stage.platforms[index];
      const phase=Math.max(0,match.elapsed)*Math.PI*2/period;
      const dx=base.x+Math.sin(phase)*ampX-p.x;
      const dy=base.y+Math.sin(phase)*ampY-p.y;
      for(const fighter of match.fighters){
        if(isActive(fighter)&&fighter.grounded&&fighter.platform===index&&Math.abs(fighter.y-p.y)<1.5){
          fighter.x+=dx;
          fighter.y+=dy;
        }
      }
      p.x+=dx;
      p.y+=dy;
    }
  }

  function zonePhase(zone,time) {
    return ((time+zone.phase)%zone.period)/zone.period;
  }

  function updateZones(match) {
    for(const zone of match.stage.zones??[]){
      const phase=zonePhase(zone,match.elapsed);
      if(phase<.78||phase>=.90) continue;
      for(const fighter of match.fighters){
        if(!isActive(fighter)||fighter.hazardCooldown>0||Math.abs(fighter.x-zone.x)>zone.width/2||
          Math.abs(fighter.y-zone.y)>78) continue;
        fighter.hazardCooldown=1;
        takeHit(match,fighter,null,Move.Hazard,toward(fighter.x-zone.x));
        emit(match,Effect.Explode,zone.x,zone.y-25,{color:"#ffc477"});
      }
    }
  }

  function eliminate(match,fighter) {
    const attacker=fighter.lastHit;
    fighter.deaths++;
    if(attacker&&attacker!==fighter) attacker.knockouts++;
    else fighter.selfDestructs++;
    if(!match.practice&&match.rule!==Rule.Time) fighter.stocks--;
    fighter.respawn=.91;
    fighter.strike=null;
    fighter.item=null;
    if(!fighter.stocks) fighter.deathOrder=match.elimination++;
    emit(match,Effect.KO,clamp(fighter.x,19,Width-19),clamp(fighter.y-47,21,Height-22),{
      color:SeatColors[fighter.index],fighter,attacker});
  }

  function adjustEndurance(match) {
    const [player,enemy]=match.fighters;
    if(!player.stocks||enemy.stocks>0) return;
    match.defeated++;
    match.wave++;
    const slot={fighterId:randomOpponent(match.random,enemy.model.id),seat:0,level:Math.min(20,match.wave)};
    const next=createFighter(slot,1,1,match.stage);
    next.respawn=1.15;
    match.fighters[1]=next;
    match.projectiles=match.projectiles.filter(shot=>shot.owner!==enemy);
    emit(match,Effect.Wave,next.x,next.y,{fighter:next,wave:match.wave,color:next.model.color});
  }

  function checkResult(match) {
    if(match.practice) return;
    if(match.rule===Rule.Endurance) adjustEndurance(match);
    const living=match.fighters.filter(fighter=>fighter.stocks>0);
    if(match.rule===Rule.Time){
      if(!match.duration||match.clock<match.duration) return;
    }else if(match.rule===Rule.Endurance ? match.fighters[0].stocks>0 : living.length>1) return;

    const score=fighter=>fighter.knockouts-fighter.deaths;
    const compare=match.rule===Rule.Time
      ? (left,right)=>score(right)-score(left)
      : (left,right)=>right.stocks-left.stocks||right.deathOrder-left.deathOrder;
    const sorted=[...match.fighters].sort(compare);
    let place=0;
    const ranks=sorted.map((fighter,index)=>{
      if(!index||compare(sorted[index-1],fighter)!==0) place=index+1;
      return {fighter,rank:place,score:score(fighter)};
    });
    const winner=match.rule===Rule.Time ? (ranks[1]?.rank===1?null:sorted[0]) : living[0]??null;
    match.result={winner,ranks,time:match.clock,defeated:match.defeated};
    match.status=Mode.Over;
  }

  /** 推进固定时长的战斗。命中停顿期间冻结模拟，但保存玩家已经按下的动作。 */
  function step(match, commands, dt) {
    if (match.status === Mode.Over) return;
    for (const fighter of match.fighters) {
      if (fighter.seat > 0 && commands[fighter.seat - 1]) bufferInput(fighter, commands[fighter.seat - 1]);
    }
    if(match.elapsed>=0) match.clock+=dt;
    if (match.freeze > 0) {
      match.freeze = Math.max(0, match.freeze - dt);
      checkResult(match);
      return;
    }

    const previous = match.elapsed;
    match.elapsed += dt;
    if (previous < 0) {
      if (Math.ceil(-previous) !== Math.ceil(-match.elapsed)) emit(match, match.elapsed >= 0 ? Effect.Go : Effect.Count, Width / 2, Height / 2);
      for (const fighter of match.fighters) fighter.jumpBuffer = fighter.jabBuffer = fighter.specialBuffer = 0;
    }
    if (match.elapsed < 0) return;
    updatePlatforms(match);

    for (const fighter of match.fighters) {
      const input = fighter.seat > 0 ? commands[fighter.seat - 1] ?? NoInput : match.practice ? NoInput : botInput(match, fighter, dt);
      if (fighter.seat === 0) bufferInput(fighter, input);
      updateFighter(match, fighter, input, dt);
    }
    for (const fighter of match.fighters) {
      if (isActive(fighter)) updateStrike(match, fighter, dt);
    }
    updateProjectiles(match,dt);
    updateItems(match,dt);
    if(!match.practice) {
      updateCore(match);
      updateZones(match);
    }
    checkResult(match);
  }

  return { Width, Height, StockCount, Stages, Fighters, Strike, SeatColors, Mode, Rule, ItemKind, ItemState, Move, Projectile, Effect,
    clamp, create, step, isActive, zonePhase, placeItem };
})();