"use strict";

const StationArt = (() => {
  const { Width, Height, SeatColors, Effect, Move, Projectile, ItemKind, ItemState, isActive, clamp } = Arena;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sprites = new Map();
  const particles = [];
  let shake = 0;

  function surface(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  // 只把原画上与外边缘连通的浅底抠掉，保留浅色服饰和高光；原始图像数据不改写。
  async function loadPortraits(fighters, sources) {
    await Promise.all(fighters.map(async ({ id }) => {
      const image = new Image();
      image.src = sources[id];
      await image.decode();
      const height = 650;
      const width = Math.round(image.naturalWidth / image.naturalHeight * height);
      const canvas = surface(width, height);
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(image, 0, 0, width, height);
      const pixels = context.getImageData(0, 0, width, height);
      const data = pixels.data;
      const mask = new Uint8Array(width * height);
      const queue = new Uint32Array(width * height);
      let head = 0;
      let end = 0;

      function enqueue(index) {
        if (mask[index]) return;
        const start = index * 4;
        const [red, green, blue] = [data[start], data[start + 1], data[start + 2]];
        const min = Math.min(red, green, blue);
        mask[index] = 1;
        if (min >= 226 && Math.max(red, green, blue) - min <= 18) queue[end++] = index;
      }

      for (let x = 0; x < width; x++) {
        enqueue(x);
        enqueue((height - 1) * width + x);
      }
      for (let y = 0; y < height; y++) {
        enqueue(y * width);
        enqueue(y * width + width - 1);
      }
      while (head < end) {
        const index = queue[head++];
        const x = index % width;
        data[index * 4 + 3] = 0;
        if (x > 0) enqueue(index - 1);
        if (x + 1 < width) enqueue(index + 1);
        if (index >= width) enqueue(index - width);
        if (index < (height - 1) * width) enqueue(index + width);
      }
      context.putImageData(pixels, 0, 0);
      let left = width;
      let right = 0;
      let top = height;
      let bottom = 0;
      for (let index = 0; index < mask.length; index++) {
        if (!data[index * 4 + 3]) continue;
        const x = index % width;
        const y = Math.floor(index / width);
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
      const cutout = surface(right - left + 1, bottom - top + 1);
      cutout.getContext("2d").drawImage(canvas, left, top, cutout.width, cutout.height, 0, 0, cutout.width, cutout.height);
      sprites.set(id, { canvas: cutout, url: cutout.toDataURL("image/webp", .91) });
    }));
  }


  function randomStream(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function polygon(ctx, points, fill, stroke = null, line = 4) {
    ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = line;
      ctx.lineJoin = "round";
      ctx.stroke();
    }
  }

  function circle(ctx, x, y, radius, fill) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function paintSky(canvas, stage) {
    const ctx = canvas.getContext("2d");
    if (globalThis.RetroFlashArt?.paintSky(ctx, stage)) return;
    const random = randomStream(120131);
    const outer = stage.id === "radiator";
    const horizon=stage.tone==="amber"?"#59413e":stage.tone==="violet"?"#44375d":outer?"#2c3152":"#2c535d";
    const gradient = ctx.createLinearGradient(0, 0, 0, Height);
    gradient.addColorStop(0, "#0d1630");
    gradient.addColorStop(.69, "#17253a");
    gradient.addColorStop(1, horizon);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, Width, Height);

    for (let i = 0; i < 76; i++) {
      const x = random() * Width;
      const y = random() * Height;
      const size = 1 + random() * 2.1;
      const tone = i % 6 === 0 ? "#f1dcb0" : "#738ba5";
      ctx.fillStyle = tone;
      ctx.fillRect(x,y,size,size);
      if (i % 13 === 0) {
        ctx.fillRect(x - 4, y + .8, 11,1);
        ctx.fillRect(x + .8,y - 4,1,11);
      }
    }

    const planetX = outer ? 324 : 881;
    const planetY = outer ? 254 : 278;
    const r = outer ? 169 : 192;
    circle(ctx, planetX, planetY, r + 6, outer ? "#7686a4" : "#598fa0");
    circle(ctx, planetX, planetY, r, outer ? "#617094" : "#41697d");
    ctx.save();
    ctx.beginPath();
    ctx.arc(planetX, planetY, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(planetX,planetY);
    ctx.rotate(-.26);
    for (const [i, y] of [-176,-129,-91,-31,29,77,124].entries()) {
      const c = i % 3 === 0 ? "#293957" : i % 2 === 1 ? "#91a4bc55" : "#d0d7d04a";
      ctx.beginPath();
      ctx.moveTo(-r,y-14); ctx.quadraticCurveTo(0,y+32,r,y-32);
      ctx.lineTo(r,y+5); ctx.quadraticCurveTo(0,y+54,-r,y+5);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.translate(planetX,planetY);
    ctx.rotate(-.225);
    ctx.strokeStyle = outer ? "#a9b1bd88" : "#abc2c2a1";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(0,0,r*1.64,r*.30,0,-.22,Math.PI+.18);
    ctx.stroke();
    ctx.strokeStyle = "#192841a0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0,0,r*1.76,r*.36,0,-.17,Math.PI+.18);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < 13; i++) {
      const x = i * 103 - 50;
      const y = Height - 98 - Math.floor(random() * (i % 3 === 0 ? 130 : 81));
      const w = 31 + Math.floor(random() * 52);
      polygon(ctx,[[x,y+13],[x+12,y],[x+w,y],[x+w,Height],[x,Height]], i % 3 === 0 ? "#273848" : "#203043");
      ctx.fillStyle = "#182838";
      ctx.fillRect(x + 12,y + 17,w - 19,Height);
      for (let j = y + 27; j < Height - 8; j += 18) {
        ctx.fillStyle = random() > .24 ? "#607987" : "#b1bd976b";
        ctx.fillRect(x + 15,j,w * .42,2);
      }
    }
  }

  function drawPlatform(ctx, platform, stage, time) {
    if (globalThis.RetroFlashArt?.paintPlatform(ctx, platform, stage)) return;
    const { x, y, w, primary } = platform;
    const edge = "#0f1828";
    const height = primary ? 95 : 35;
    const orange = stage.id === "radiator";
    const body = orange ? "#65515a" : "#384e5e";
    const accent = orange ? "#f6b97d" : "#95dbc9";
    polygon(ctx, [[x,y],[x+w,y],[x+w-13,y+height*.56],[x+w-38,y+height],[x+34,y+height],[x+12,y+height*.66]], body,edge,5);
    polygon(ctx, [[x,y],[x+w,y],[x+w-5,y+16],[x+6,y+16]], "#b8c5ba",edge,4);
    ctx.fillStyle = "#e2e5cf";
    ctx.fillRect(x+9,y+3,w-18,3);
    ctx.fillStyle = "#293c4b";
    ctx.fillRect(x+14,y+25,w-28,Math.max(5,height-38));

    if (primary) {
      polygon(ctx,[[x+88,y+height],[x+147,y+height+33],[x+w-110,y+height+33],[x+w-54,y+height]],body,edge,4);
      for (let i = 0; i < 5; i++) {
        const ox = x+26+i*(w-52)/5;
        const bw = (w-52)/5-8;
        polygon(ctx,[[ox,y+28],[ox+bw,y+28],[ox+bw-4,y+65],[ox+7,y+65]], orange ? "#4a3944" : "#243c48",edge,3);
        ctx.fillStyle = "#91a29a";
        for (let j = 0; j < 3; j++) ctx.fillRect(ox+8,y+36+j*8,bw*.54,2);
        ctx.fillStyle = !reduceMotion && Math.floor(time*2+i)%5 === 0 ? "#f9b76c" : accent;
        ctx.fillRect(ox+bw-16,y+38,7,5);
        ctx.fillRect(ox+bw-16,y+50,7,3);
      }
      ctx.fillStyle = accent;
      ctx.fillRect(x+160,y+height+22,w-295,3);
    } else {
      ctx.fillStyle = accent;
      ctx.fillRect(x+15,y+25,w-30,4);
    }
    for(let i=0;i<3;i++) {
      ctx.strokeStyle="#d99b53"; ctx.lineWidth=3;
      ctx.beginPath();
      ctx.moveTo(x+14+i*9,y+14);
      ctx.lineTo(x+19+i*9,y+4);
      ctx.stroke();
    }
  }

  function spriteFor(id) {
    return sprites.get(id);
  }

  function drawFighterBody(ctx, fighter, time, scale) {
    if (!globalThis.RetroFlashArt?.paintFighter(ctx, fighter, time, scale)) {
      BrawlerArt.draw(ctx, fighter, time, scale);
    }
  }

  function drawBrawler(ctx, fighter, time, emphasize) {
    const { x, y, model, guard, grounded, coreTime, index, seat } = fighter;
    const color = SeatColors[index];
    if (grounded) {
      ctx.save();
      ctx.scale(1, .26);
      circle(ctx,x,(y+3)/.26,37,"#1218269e");
      ctx.restore();
    }
    drawFighterBody(ctx, fighter, time, .84);
    if(fighter.item) drawItem(ctx,{kind:fighter.item,state:ItemState.Ready,x:x+fighter.facing*43,y:y-44},time,.66);
    if (fighter.shock > 0) {
      const drift = Math.sin(time * 32) * 7;
      BrawlerArt.star(ctx,x+36+drift,y-65,12,"#fce591");
      BrawlerArt.star(ctx,x-32-drift,y-38,9,"#dfc2ff");
    }
    if (guard) {
      circle(ctx,x,y-48,59,color+"42");
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x,y-48,59,-Math.PI/2,-Math.PI/2+Math.PI*2*fighter.guardEnergy);
      ctx.stroke();
    }
    if (coreTime > 0) BrawlerArt.star(ctx,x+Math.cos(time*4)*47,y-58+Math.sin(time*4)*21,9,"#ffd260");
    if (emphasize) {
      ctx.textAlign="center";
      ctx.font="900 19px Arcade, system-ui";
      ctx.strokeStyle="#141a29"; ctx.lineWidth=4;
      const label = seat ? seat+"P" : "CPU";
      ctx.strokeText(label,x,y-126);
      ctx.fillStyle=color; ctx.fillText(label,x,y-126);
      polygon(ctx,[[x-8,y-119],[x+8,y-119],[x,y-107]],color,"#141a29",2);
    }
  }

  function drawCore(ctx, core, time) {
    const y = core.y + Math.sin(time * 5) * 6;
    polygon(ctx, [[core.x-13,y],[core.x-6,y-13],[core.x+7,y-13],[core.x+14,y],[core.x+7,y+13],[core.x-6,y+13]], "#ffcd60","#302035",3);
    BrawlerArt.star(ctx,core.x,y,9,"#fff7b4");
  }

  function drawShot(ctx, shot) {
    const color = shot.owner.model.color;
    const direction = Math.sign(shot.vx) || 1;
    ctx.save();
    ctx.translate(shot.x, shot.y);
    switch (shot.kind) {
      case Projectile.Packet:
      case Projectile.Shard: {
        const size = shot.kind === Projectile.Shard ? 10 : 15;
        ctx.rotate(shot.age*12*direction);
        polygon(ctx,[[-size,-size*.72],[size,-size*.72],[size,size*.72],[-size,size*.72]],color,"#1f2941",3);
        ctx.fillStyle="#f0f0e4";
        ctx.fillRect(-size*.66,-size*.30,size*1.23,3);
        ctx.fillRect(-size*.66,size*.04,size*.70,3);
        break;
      }
      case Projectile.Pulse:
        ctx.scale(direction,1);
        polygon(ctx,[[-71,0],[-25,-8],[14,-8],[27,0],[12,8],[-23,8]],color,"#2d2444",3);
        polygon(ctx,[[-35,0],[14,-4],[19,0],[12,4]],"#fff3da");
        break;
      case Projectile.Comet:
        ctx.rotate(Math.atan2(shot.vy,shot.vx));
        polygon(ctx,[[-46,0],[-18,-9],[-3,-8],[-3,8],[-18,9]],"#ffca82");
        polygon(ctx,[[-14,-11],[8,-12],[24,0],[8,12],[-14,11]],color,"#27223d",4);
        polygon(ctx,[[-7,-5],[9,-6],[17,0],[8,6],[-7,5]],"#fff2d6");
        break;
      case Projectile.Quill:
        ctx.scale(direction,1);
        polygon(ctx,[[-33,-7],[18,-4],[29,0],[18,5],[-33,7],[-24,0]],"#ffdcaa","#3d2732",3);
        polygon(ctx,[[-33,0],[-22,-12],[-7,-11],[-17,-2],[-7,9],[-26,11]],color,"#3d2732",2);
        break;
      case Projectile.Fan:
        ctx.scale(direction,1);
        polygon(ctx,[[-25,-23],[16,-12],[29,0],[15,12],[-25,23],[-7,0]],color,"#243954",3);
        polygon(ctx,[[-18,-13],[14,0],[-18,13],[-4,0]],"#e9f8dc");
        break;
      case Projectile.Orb:
        circle(ctx,0,0,23,"#514a9c");
        circle(ctx,0,0,17,color);
        circle(ctx,0,0,12,"#ffeed7");
        BrawlerArt.star(ctx,2,0,17,"#ffe094");
        BrawlerArt.star(ctx,24*Math.cos(shot.age*13),19*Math.sin(shot.age*13),7,color);
        break;
    }
    ctx.restore();
  }

  function addEffect(event) {
    const { kind, x, y, color, heavy, move } = event;
    if(kind===Effect.Hit&&event.combo>1){
      particles.push({x,y:y-48,color:"#ffebbd",text:event.combo+" 连击",age:0,life:.59});
    }
    if (kind === Effect.Count || kind === Effect.Go) return;
    if (!reduceMotion && kind === Effect.Hit) shake = Math.max(shake, heavy ? 10 : 5);
    if (!reduceMotion && kind === Effect.KO) shake = 13;
    if (kind !== Effect.Jump && kind !== Effect.Land) {
      const radius = kind === Effect.KO ? 142 : move === Move.Core ? 165 : move === Move.PacketBurst || kind === Effect.Explode ? 127 : kind === Effect.Hit ? (heavy ? 67 : 49) : 69;
      particles.push({ x, y, age: 0, life: kind === Effect.KO ? .48 : .20, radius, color, kind, move, direction: event.direction ?? 1 });
    }
    const count = kind === Effect.KO ? 19 : kind === Effect.Hit ? 10 : kind === Effect.Jump || kind === Effect.Land ? 5 : 0;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * (kind === Effect.KO ? 410 : 190);
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0,
        life: .16 + Math.random() * .23, size: 2 + Math.random() * 4, color });
    }
  }

  function drawEffects(ctx, dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      const age = p.age / p.life;
      if (age >= 1) {
        particles.splice(i,1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - age)*2.5);
      ctx.translate(p.x,p.y);
      if(p.text){
        ctx.font='900 24px Arcade, "Microsoft YaHei UI", sans-serif';
        ctx.textAlign="center";ctx.lineWidth=5;ctx.strokeStyle="#182334";ctx.fillStyle=p.color;
        ctx.strokeText(p.text,0,-age*28);ctx.fillText(p.text,0,-age*28);
      }else if (p.radius) {
        ctx.scale(p.direction,1);
        const width = 11 + p.radius*Math.sqrt(age);
        if (p.kind === Effect.Hit || p.kind === Effect.KO || p.kind === Effect.Explode) {
          BrawlerArt.star(ctx, 0, 0, width*.72, p.color);
          BrawlerArt.star(ctx, 0, 0, width*.45, "#fff3ca");
        } else if (p.move===Move.Moonbeam){
          const length=346;
          polygon(ctx,[[24,-5],[73,-19],[length,-7],[length+10,0],[length,8],[83,18],[24,5]],"#9dcaf5","#485280",3);
          polygon(ctx,[[43,0],[length*.84,-5],[length,0],[length*.82,5]],"#fff1df");
        } else if (Arena.Strike[p.move]?.fist || p.move === Move.BackThrow || p.move === Move.QuillRise) {
          const x = p.move === Move.Uppercut ? 0 : 27;
          polygon(ctx, [[x,-width*.50],[x+width*.72,-width*.26],[x+width,0],[x+width*.50,width*.48],[x+width*.62,0]],p.color);
        } else {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = (1-age)*7+2;
          ctx.beginPath();
          ctx.ellipse(0,0,width,width*(Arena.Strike[p.move]?.rise ? 1.2 : .64),0,0,Math.PI*2);
          ctx.stroke();
        }
      } else {
        p.x += p.vx*dt;
        p.y += p.vy*dt;
        ctx.rotate(p.age*12);
        ctx.fillStyle = p.color;
        ctx.fillRect(0,0,p.size,p.size);
      }
      ctx.restore();
    }
  }

  function drawItem(ctx,item,time,scale=1){
    const {x,y,state}=item;
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    if(state===ItemState.Flying) ctx.rotate(time*14);
    const bomb=item.kind===ItemKind.Bomb;
    const active=state===ItemState.Armed&&item.age>=1;
    if(bomb){
      polygon(ctx,[[-12,-13],[8,-13],[15,-4],[11,11],[-12,10],[-16,0]],"#ffb792","#412d49",3);
      circle(ctx,2,-1,6,"#fcdf96");
      ctx.fillStyle="#fad196";ctx.fillRect(-5,-18,9,5);
    }else{
      polygon(ctx,[[-17,4],[-10,-11],[10,-11],[17,4],[8,8],[-8,8]],"#9cc7dd","#293754",3);
      circle(ctx,0,-2,4,active&&Math.floor(time*7)%2?"#ff9b6b":"#dcf2d2");
    }
    if(state===ItemState.Ready) polygon(ctx,[[-5,-24],[5,-24],[0,-17]],"#ffdf9e","#382d39",1.8);
    ctx.restore();
  }

  function drawStageFeatures(ctx,stage,time){
    for(const wall of stage.walls??[]){
      polygon(ctx,[[wall.x-10,wall.y],[wall.x+10,wall.y],[wall.x+10,wall.y+wall.h],[wall.x-10,wall.y+wall.h]],"#abb8c6","#242d47",4);
      ctx.fillStyle="#89dcca";ctx.fillRect(wall.x-3,wall.y+7,6,wall.h-14);
    }
    for(const zone of stage.zones??[]){
      const phase=Arena.zonePhase(zone,time);
      const x=zone.x-zone.width/2;
      const warning=phase>=.59&&phase<.78;
      const hot=phase>=.78&&phase<.90;
      ctx.fillStyle=hot?"#ff9d60":warning?"#ffcf69":"#9694a0";
      ctx.fillRect(x,zone.y-5,zone.width,5);
      if(warning||hot){
        ctx.fillStyle=hot?"#ff835a81":"#ffc35534";
        ctx.fillRect(x,zone.y-(hot?77:48),zone.width,hot?72:43);
      }
    }
  }

  function paintStage(canvas, stage) {
    const layer = surface(Width,Height);
    paintSky(layer,stage);
    const ctx = layer.getContext("2d");
    stage.platforms.forEach((platform)=> drawPlatform(ctx,platform,stage,0));
    drawStageFeatures(ctx,stage,0);
    canvas.getContext("2d").drawImage(layer,0,0,canvas.width,canvas.height);
  }

  function paintMenu(canvas, stage) {
    paintSky(canvas,stage);
    const ctx = canvas.getContext("2d");
    drawPlatform(ctx,{x:546,y:601,w:654,primary:true},stage,0);
    const picks = [Arena.Fighters[2], Arena.Fighters[0], Arena.Fighters[1]];
    picks.forEach((model,i)=> drawFighterBody(ctx, {
      x: 676+i*184, y: 599, index:i, grounded:true, vx:i%2 ? 0 : 80, model, facing:i===2 ? -1 : 1,
    }, .61+i*.1, i===1 ? 1.75 : 1.42));
  }

  /** 镜头跟随存活斗士的包围盒，场外选手的方位提示和 HUD 仍处于屏幕空间。 */
  function run(canvas, stage) {
    const sky = surface(Width, Height);
    paintSky(sky,stage);
    const ctx = canvas.getContext("2d");
    const camera = { x: Width / 2, y: 388, zoom: 1 };
    return (match, dt) => {
      const fighters = match.fighters.filter(isActive);
      const cameraFighters = fighters.filter(({x,y})=> x > -10 && x < Width+10 && y > -55 && y < Height-85);
      if (cameraFighters.length) {
        const xs = cameraFighters.map(({x})=>x);
        const ys = cameraFighters.map(({y})=>y);
        const minX = Math.min(...xs), maxX = Math.max(...xs);
        const minY = Math.min(...ys), maxY = Math.max(...ys);
        const zoom = clamp(Math.min(Width/(maxX-minX+675),Height/(maxY-minY+436)),.70,1.53);
        const factor = dt===0 ? 1 : 1-Math.exp(-7.2*dt);
        camera.zoom += (zoom-camera.zoom)*factor;
        camera.x += ((minX+maxX)/2-camera.x)*factor;
        camera.y += ((minY+maxY)/2-23-camera.y)*factor;
      }
      const time = Math.max(0, match.elapsed);
      const centerX = Width*.5;
      const centerY = Height*.52;
      const dx = centerX - camera.x*camera.zoom;
      const dy = centerY - camera.y*camera.zoom;
      ctx.drawImage(sky,0,0);
      ctx.save();
      if (shake>.05) {
        ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake*.65);
        shake *= Math.exp(-19*dt);
      }
      ctx.translate(dx,dy);
      ctx.scale(camera.zoom,camera.zoom);
      match.platforms.forEach(platform=>drawPlatform(ctx,platform,stage,time));
      drawStageFeatures(ctx,stage,time);
      if(match.core) drawCore(ctx,match.core,time);
      match.items.forEach(item=>drawItem(ctx,item,time));
      match.projectiles.forEach(shot=>drawShot(ctx,shot));
      const ordered = fighters.toSorted((a,b)=>Number(a.seat>0)-Number(b.seat>0));
      ordered.forEach((fighter)=>{
        const sameModel = fighters.some(other=>other!==fighter && other.model===fighter.model);
        drawBrawler(ctx,fighter,time,match.elapsed<.65 || fighter.invulnerable>.78 || sameModel);
      });
      drawEffects(ctx,dt);
      ctx.restore();

      for (const fighter of fighters) {
        const x = fighter.x*camera.zoom + dx;
        const y = (fighter.y-46)*camera.zoom + dy;
        if (x>=21 && x<=Width-21 && y>=22 && y<=Height-22) continue;
        const bx = clamp(x,24,Width-24), by=clamp(y,24,Height-24);
        circle(ctx,bx,by,20,SeatColors[fighter.index]);
        ctx.fillStyle = "#172333";
        ctx.font = "900 17px Arcade, system-ui";
        ctx.textAlign = "center";
        ctx.fillText(x<21 ? "◀" : x>Width-21 ? "▶" : y<22 ? "▲" : "▼",bx,by+6);
      }

      if (!match.practice && match.elapsed < .62) {
        const text = match.elapsed < 0 ? String(Math.ceil(-match.elapsed)) : "开打！";
        ctx.save();
        ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.lineJoin="round";
        ctx.font='900 128px Arcade,"Microsoft YaHei UI",sans-serif';
        ctx.strokeStyle="#222036"; ctx.lineWidth=14; ctx.strokeText(text,Width/2,Height*.42);
        ctx.fillStyle=match.elapsed<0 ? "#ffd260" : "#fff2bb";
        ctx.fillText(text,Width/2,Height*.42);
        ctx.restore();
      }
    };
  }

  function clearEffects() {
    particles.length = 0;
    shake = 0;
  }

  return { loadPortraits, paintStage, paintMenu, spriteFor, run, addEffect, clearEffects };
})();
