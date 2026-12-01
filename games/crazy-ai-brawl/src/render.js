"use strict";

const StationArt = (() => {
  const { Width, Height, SeatColors, Effect, Move, Projectile, ItemState, isActive, clamp } = Arena;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const Ink = "#18162c";
  const Cream = "#fff1cb";
  const particles = [];
  let shake = 0;

  function surface(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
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

  function spark(ctx, x, y, size, color) {
    polygon(ctx, [[x,y-size],[x+size*.26,y-size*.26],[x+size,y],
      [x+size*.26,y+size*.26],[x,y+size],[x-size*.26,y+size*.26],
      [x-size,y],[x-size*.26,y-size*.26]], color, Ink, 2.4);
  }

  function impact(ctx, size, color) {
    const points = Array.from({ length: 16 }, (_, index) => {
      const angle = index * Math.PI / 8;
      const radius = index % 2 ? size * .39 : size * (index % 4 ? .69 : 1);
      return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    });
    polygon(ctx, points, color, Ink, 4);
    spark(ctx, 0, 0, size * .36, Cream);
  }

  function drawBrawler(ctx, fighter, time, emphasize) {
    const { x, y, guard, grounded, coreTime, index, seat } = fighter;
    const color = SeatColors[index];
    if (grounded) {
      ctx.save();
      ctx.scale(1, .26);
      circle(ctx,x,(y+3)/.26,37,"#1218269e");
      ctx.restore();
    }
    RetroFlashArt.paintFighter(ctx, fighter, time, .84);
    if(fighter.item) drawItem(ctx,{kind:fighter.item,state:ItemState.Ready,x:x+fighter.facing*43,y:y-44},time,.66);
    if (fighter.shock > 0) {
      const drift = Math.sin(time * 32) * 7;
      spark(ctx,x+36+drift,y-65,12,"#fce591");
      spark(ctx,x-32-drift,y-38,9,"#dfc2ff");
    }
    if (guard) {
      polygon(ctx,[[x-54,y-76],[x-31,y-103],[x+31,y-103],[x+54,y-76],
        [x+54,y-20],[x+31,y+6],[x-31,y+6],[x-54,y-20]],color+"48",Ink,4);
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x,y-48,59,-Math.PI/2,-Math.PI/2+Math.PI*2*fighter.guardEnergy);
      ctx.stroke();
    }
    if (coreTime > 0) spark(ctx,x+Math.cos(time*4)*47,y-58+Math.sin(time*4)*21,9,"#ffd260");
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
    RetroFlashArt.paintProp(ctx, Move.Core, core.x, y);
    if (!reduceMotion) spark(ctx, core.x+19, y-15, 5+Math.sin(time*10)*2, Cream);
  }

  function drawShot(ctx, shot) {
    const direction = Math.sign(shot.vx) || 1;
    ctx.save();
    ctx.translate(shot.x, shot.y);
    switch (shot.kind) {
      case Projectile.Packet:
      case Projectile.Shard:
        ctx.rotate(shot.age*12*direction);
        RetroFlashArt.paintProp(ctx, Projectile.Packet, 0, 0, shot.kind === Projectile.Shard ? .70 : 1);
        break;
      case Projectile.Comet:
        ctx.rotate(Math.atan2(shot.vy, shot.vx));
        RetroFlashArt.paintProp(ctx, shot.kind, -10, 0);
        break;
      case Projectile.Orb:
        RetroFlashArt.paintProp(ctx, shot.kind, 0, 0);
        spark(ctx, 25*Math.cos(shot.age*13), 18*Math.sin(shot.age*13), 5, Cream);
        break;
      default:
        ctx.scale(direction, 1);
        RetroFlashArt.paintProp(ctx, shot.kind, shot.kind === Projectile.Pulse ? -22 : 0, 0);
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
          impact(ctx, width*.86, p.color);
        } else if (p.move === Move.Moonbeam) {
          const length = 346;
          polygon(ctx, [[24,0],[55,-19],[116,-11],[length,-8],[length+10,0],
            [length,8],[116,11],[55,19]], "#9dcaf5", Ink, 4);
          polygon(ctx, [[44,0],[73,-8],[length,0],[73,8]], Cream);
        } else if (p.move === Move.Arc) {
          polygon(ctx, [[-width*.72,20],[-width*.36,-width*.52],[0,-width*.08],
            [width*.31,-width*.71],[width*.73,-width*.40],[width*.28,width*.14],
            [-width*.08,0],[-width*.42,width*.58]], "#e3aaff", Ink, 4);
          spark(ctx, width*.22, -width*.20, width*.22, Cream);
        } else if (Arena.Strike[p.move]?.fist || p.move === Move.BackThrow ||
                   p.move === Move.QuillRise || p.move === Move.FanRise) {
          const rising = p.move === Move.Uppercut || Arena.Strike[p.move]?.rise;
          if (rising) ctx.rotate(-Math.PI*.34);
          const start = rising ? 0 : 23;
          polygon(ctx, [[start,-width*.49],[start+width*.67,-width*.33],
            [start+width,0],[start+width*.41,width*.53],[start+width*.57,width*.10],
            [start+width*.45,-width*.14]], p.color, Ink, 3.5);
          spark(ctx, start+width*.73, 0, width*.15, Cream);
        } else if (p.kind === Effect.Block || p.kind === Effect.Pickup || p.kind === Effect.Drop) {
          spark(ctx, 0, 0, width*.45, p.color);
          spark(ctx, -width*.38, -width*.34, width*.16, Cream);
        } else {
          ctx.lineWidth = (1-age)*7+2;
          ctx.strokeStyle = Ink;
          ctx.beginPath();
          ctx.ellipse(0,0,width,width*(Arena.Strike[p.move]?.rise ? 1.2 : .59),0,0,Math.PI*2);
          ctx.stroke();
          ctx.strokeStyle = p.color;
          ctx.lineWidth *= .54;
          ctx.stroke();
        }
      } else {
        p.x += p.vx*dt;
        p.y += p.vy*dt;
        ctx.rotate(p.age*12);
        spark(ctx, 0, 0, p.size, p.color);
      }
      ctx.restore();
    }
  }

  function drawItem(ctx, item, time, scale = 1) {
    const { x, y, state } = item;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (state === ItemState.Flying) ctx.rotate(time*14);
    RetroFlashArt.paintProp(ctx, item.kind, 0, 0);
    if (state === ItemState.Armed && item.age >= 1 && (reduceMotion || Math.floor(time*7)%2)) {
      spark(ctx, 0, -11, 7, "#ff8b68");
    }
    if (state === ItemState.Ready) polygon(ctx, [[-6,-27],[6,-27],[0,-20]], Cream, Ink, 2.3);
    ctx.restore();
  }

  function drawStageFeatures(ctx, stage, time) {
    for (const { x, y, h } of stage.walls ?? []) {
      polygon(ctx, [[x-10,y],[x+10,y],[x+10,y+h],[x-10,y+h]], "#426478", Ink, 4);
      ctx.fillStyle = "#ffc56c";
      for (const offset of [10, h-26]) ctx.fillRect(x-7, y+offset, 14, 16);
      ctx.fillStyle = "#83cbd9";
      ctx.fillRect(x-3, y+43, 6, h-86);
    }
    for (const zone of stage.zones ?? []) {
      const phase = Arena.zonePhase(zone, time);
      const x = zone.x-zone.width/2, y = zone.y;
      const warning = phase >= .59 && phase < .78;
      const hot = phase >= .78 && phase < .90;
      const edge = x+zone.width;
      const color = hot ? "#ff9d60" : warning ? "#ffcf69" : "#9694a0";
      polygon(ctx, [[x,y-5],[edge,y-5],[edge-3,y+13],[x+3,y+13]], color, Ink, 3);
      if (warning) spark(ctx, zone.x, y-25, 12, color);
      if (hot) {
        polygon(ctx, [[x+3,y-5],[x+18,y-60],[x+37,y-42],[zone.x,y-77],
          [edge-29,y-42],[edge-15,y-60],[edge-3,y-5]], color, Ink, 4);
        polygon(ctx, [[x+24,y-5],[zone.x,y-45],[edge-23,y-5]], Cream);
      }
    }
  }

  function paintStage(canvas, stage) {
    const layer = surface(Width,Height);
    const ctx = layer.getContext("2d");
    RetroFlashArt.paintSky(ctx, stage);
    stage.platforms.forEach(platform => RetroFlashArt.paintPlatform(ctx, platform, stage));
    drawStageFeatures(ctx,stage,0);
    canvas.getContext("2d").drawImage(layer,0,0,canvas.width,canvas.height);
  }

  function paintMenu(canvas, stage) {
    const ctx = canvas.getContext("2d");
    RetroFlashArt.paintSky(ctx, stage);
    RetroFlashArt.paintPlatform(ctx, { x:546, y:601, w:654, primary:true }, stage);
    const picks = [Arena.Fighters[2], Arena.Fighters[0], Arena.Fighters[1]];
    picks.forEach((model,i)=> RetroFlashArt.paintFighter(ctx, {
      x: 676+i*184, y: 599, index:i, grounded:true, vx:i%2 ? 0 : 80, model, facing:i===2 ? -1 : 1,
    }, .61+i*.1, i===1 ? 1.75 : 1.42));
  }

  /** 镜头跟随存活斗士的包围盒，场外选手的方位提示和 HUD 仍处于屏幕空间。 */
  function run(canvas, stage) {
    const sky = surface(Width, Height);
    RetroFlashArt.paintSky(sky.getContext("2d"), stage);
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
      match.platforms.forEach(platform => RetroFlashArt.paintPlatform(ctx, platform, stage));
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

  return { paintStage, paintMenu, run, addEffect, clearEffects };
})();
