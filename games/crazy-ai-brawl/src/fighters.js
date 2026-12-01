"use strict";

const BrawlerArt = (() => {
  const { Move, Strike, clamp } = Arena;
  const Ink = "#151929";
  const Outfit=Object.freeze({Maid:"maid",Dragon:"dragon",Scholar:"scholar",Cat:"cat",Moon:"moon",Fan:"fan"});
  const Tones = Object.freeze({
    deepseek: { hair: "#29477e", shade: "#1b315c", glint: "#607eb6", coat: "#314b81", fabric: "#f3f4eb", eye: "#428bce", skin: "#ffdcc0", kind: Outfit.Maid },
    gpt: { hair: "#eee5ff", shade: "#b9addb", glint: "#fff8ff", coat: "#b9a9e6", fabric: "#fbf7ff", eye: "#ae78cc", skin: "#ffe4d6", kind: Outfit.Dragon },
    claude: { hair: "#c95b35", shade: "#873c2f", glint: "#fc8c51", coat: "#743934", fabric: "#ffe6be", eye: "#806040", skin: "#ffdabd", kind: Outfit.Scholar },
    gemini: { hair: "#7b61d6", shade: "#453b95", glint: "#b28cff", coat: "#473c93", fabric: "#edcefc", eye: "#e2a841", skin: "#ffe0d9", kind: Outfit.Cat },
    kimi: { hair:"#e9e1f6", shade:"#b1a6ca", glint:"#fff5ff", coat:"#293353", fabric:"#f8ecdf", eye:"#788bd0", skin:"#ffe2ca", kind:Outfit.Moon },
    qwen: { hair:"#8294dd", shade:"#474d9d", glint:"#bfc0f4", coat:"#414b92", fabric:"#f7eddf", eye:"#7487cc", skin:"#ffe1d0", kind:Outfit.Fan },
  });

  function shape(ctx, fill, draw, line = 2.8) {
    ctx.beginPath();
    draw(ctx);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (line) {
      ctx.strokeStyle = Ink;
      ctx.lineWidth = line;
      ctx.stroke();
    }
  }

  function polygon(ctx, fill, points, line) {
    shape(ctx, fill, (path) => points.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y)), line);
  }

  function oval(ctx, x, y, rx, ry, fill, line = 0) {
    shape(ctx, fill, (path) => path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), line);
  }

  function star(ctx, x, y, r, color) {
    polygon(ctx, color, [[x, y - r], [x + r * .25, y - r * .25], [x + r, y], [x + r * .25, y + r * .25],
      [x, y + r], [x - r * .25, y + r * .25], [x - r, y], [x - r * .25, y - r * .25]], 1.6);
  }

  function drawTrail(ctx, spec, sway) {
    const { kind, coat, shade, hair, fabric } = spec;
    if (kind === Outfit.Maid) {
      shape(ctx, coat, (p) => {
        p.moveTo(-19,-37); p.quadraticCurveTo(-44,-24,-53,-38 + sway);
        p.quadraticCurveTo(-73,-39 + sway,-70,-55 + sway);
        p.quadraticCurveTo(-61,-52 + sway,-57,-46 + sway);
        p.quadraticCurveTo(-53,-59 + sway,-43,-59 + sway);
        p.quadraticCurveTo(-41,-47 + sway,-48,-41 + sway);
        p.quadraticCurveTo(-41,-31,-22,-43);
      });
    } else if (kind === Outfit.Dragon) {
      shape(ctx, coat, (p) => {
        p.moveTo(-13,-47); p.quadraticCurveTo(-46,-62,-54,-83 + sway);
        p.quadraticCurveTo(-61,-73 + sway,-51,-55 + sway);
        p.lineTo(-34,-58); p.quadraticCurveTo(-46,-42,-47,-36); p.quadraticCurveTo(-29,-44,-19,-35);
      });
      shape(ctx, fabric, (p) => {
        p.moveTo(-15,-25); p.quadraticCurveTo(-43,-10,-56,-22 + sway);
        p.quadraticCurveTo(-64,-32 + sway,-55,-35 + sway);
        p.lineTo(-48,-31 + sway); p.quadraticCurveTo(-59,-26 + sway,-46,-23 + sway);
        p.quadraticCurveTo(-34,-21,-19,-33);
      });
    } else if (kind === Outfit.Scholar) {
      shape(ctx, shade, (p) => {
        p.moveTo(-15,-58); p.quadraticCurveTo(-28,-44,-56,-22 + sway);
        p.quadraticCurveTo(-38,-18,-43,-11 + sway);
        p.quadraticCurveTo(-23,-21,-9,-17); p.lineTo(1,-51);
      });
    } else if(kind===Outfit.Moon||kind===Outfit.Fan){
      shape(ctx,coat,p=>{
        p.moveTo(-19,-56); p.quadraticCurveTo(-39,-43,-51,-15+sway); p.lineTo(-15,-17);
        p.quadraticCurveTo(-7,-32,-7,-57);
      });
      if(kind===Outfit.Moon) star(ctx,-30,-31+sway*.5,5,"#e7cf80");
    } else {
      shape(ctx, shade, (p) => {
        p.moveTo(-20,-26); p.quadraticCurveTo(-47,-14,-49,-32 + sway);
        p.quadraticCurveTo(-51,-46 + sway,-59,-43 + sway);
        p.quadraticCurveTo(-58,-62 + sway,-46,-51 + sway);
        p.quadraticCurveTo(-34,-42 + sway,-39,-35 + sway);
        p.quadraticCurveTo(-40,-24,-20,-32);
      });
      star(ctx, -57, -46 + sway, 8, hair);
    }
  }

  function drawBoot(ctx, x, y, angle, spec) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    shape(ctx, spec.fabric, (p) => {
      p.moveTo(-8,-17); p.lineTo(8,-17); p.lineTo(6,-5); p.quadraticCurveTo(22,-5,20,3); p.lineTo(-9,3);
    });
    ctx.fillStyle = spec.coat;
    ctx.fillRect(-7,-1,25,3);
    ctx.restore();
  }

  function drawHand(ctx, startX, startY, x, y, spec, punch = false) {
    ctx.lineCap = "round";
    ctx.lineWidth = 13;
    ctx.strokeStyle = Ink;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo((startX + x) / 2, y + 8, x, y);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.strokeStyle = spec.coat;
    ctx.stroke();
    oval(ctx,x,y,punch ? 12 : 9,punch ? 8 : 9,spec.fabric,2.5);
    if (punch) {
      ctx.strokeStyle = Ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x+4,y-5); ctx.lineTo(x+7,y-1);
      ctx.moveTo(x+1,y-5); ctx.lineTo(x+3,y-2);
      ctx.stroke();
    }
  }

  function drawBook(ctx, x, y) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(-.27);
    polygon(ctx,"#a75b34",[[-11,-14],[9,-14],[10,12],[-10,12]],2.8);
    polygon(ctx,"#feedc4",[[7,-12],[12,-9],[12,13],[-8,14],[-7,10],[8,9]],1.6);
    ctx.fillStyle = "#f5b751";
    ctx.fillRect(-4,-8,8,3);
    ctx.restore();
  }

  function drawBody(ctx, spec) {
    shape(ctx, spec.coat, (p) => {
      p.moveTo(-14,-56); p.quadraticCurveTo(-23,-50,-19,-33);
      p.quadraticCurveTo(-27,-24,-32,-15); p.quadraticCurveTo(-5,-7,28,-17);
      p.quadraticCurveTo(24,-26,16,-36); p.quadraticCurveTo(20,-51,11,-56);
    });
    shape(ctx, spec.fabric, (p) => {
      p.moveTo(-8,-51); p.quadraticCurveTo(1,-42,11,-51); p.lineTo(12,-36);
      p.quadraticCurveTo(11,-29,19,-19); p.quadraticCurveTo(4,-13,-11,-18); p.quadraticCurveTo(-6,-28,-8,-51);
    }, 1.8);
    if (spec.kind === Outfit.Maid) {
      polygon(ctx,"#233659",[[-10,-49],[-2,-44],[5,-49],[5,-39],[-10,-40]],1.2);
      oval(ctx,16,-22,4,2,"#335489");
    } else if (spec.kind === Outfit.Dragon) {
      oval(ctx,5,-36,4,4,"#a482db",1.3);
    } else if (spec.kind === Outfit.Scholar) {
      polygon(ctx,"#6d3027",[[-15,-42],[15,-43],[14,-35],[-16,-36]],1.6);
      oval(ctx,3,-39,3,2,"#f8bf65");
    } else {
      star(ctx,4,-35,5,"#ecd473");
    }
  }

  function drawHead(ctx, spec, hurt, blink) {
    shape(ctx, spec.shade, (p) => {
      p.moveTo(-32,-75); p.bezierCurveTo(-35,-105,-15,-118,10,-113);
      p.bezierCurveTo(36,-113,40,-93,31,-71); p.lineTo(36,-55);
      p.quadraticCurveTo(24,-48,14,-59); p.quadraticCurveTo(-6,-45,-36,-55); p.quadraticCurveTo(-32,-65,-32,-75);
    });
    if (spec.kind === Outfit.Cat) {
      polygon(ctx, spec.hair, [[-31,-92],[-36,-121],[-11,-107],[17,-107],[37,-122],[36,-94]]);
      polygon(ctx,"#f2b4e4",[[-32,-116],[-24,-104],[-14,-108]],1.4);
      polygon(ctx,"#f2b4e4",[[33,-117],[24,-107],[33,-101]],1.4);
    }
    if (spec.kind === Outfit.Dragon) {
      shape(ctx,"#eee7d7",(p) => {
        p.moveTo(-28,-100); p.quadraticCurveTo(-44,-119,-35,-132);
        p.quadraticCurveTo(-27,-120,-16,-113);
        p.lineTo(-11,-104);
      });
      shape(ctx,"#eee7d7",(p) => {
        p.moveTo(18,-106); p.quadraticCurveTo(28,-122,25,-130);
        p.quadraticCurveTo(40,-124,35,-109); p.lineTo(31,-100);
      });
    }
    if (spec.kind === Outfit.Maid) {
      polygon(ctx,spec.hair,[[-27,-87],[-47,-92],[-36,-69],[-28,-72]],2.3);
    }

    shape(ctx, spec.skin, (p) => {
      p.moveTo(-22,-91); p.bezierCurveTo(-20,-106,20,-108,29,-91);
      p.quadraticCurveTo(31,-83,29,-77); p.quadraticCurveTo(39,-72,31,-68);
      p.quadraticCurveTo(18,-55,2,-57); p.quadraticCurveTo(-22,-55,-26,-73); p.quadraticCurveTo(-28,-87,-22,-91);
    });
    shape(ctx, spec.hair, (p) => {
      p.moveTo(-33,-76); p.bezierCurveTo(-43,-102,-18,-119,1,-116);
      p.bezierCurveTo(25,-118,40,-104,34,-87);
      p.quadraticCurveTo(22,-87,12,-102); p.quadraticCurveTo(10,-87,-4,-87);
      p.lineTo(-4,-96); p.quadraticCurveTo(-13,-82,-20,-86); p.quadraticCurveTo(-18,-67,-36,-65); p.lineTo(-33,-76);
    },2.45);
    ctx.strokeStyle = spec.glint;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-24,-99); ctx.quadraticCurveTo(-18,-108,-9,-110);
    ctx.moveTo(14,-110); ctx.quadraticCurveTo(24,-108,29,-103); ctx.stroke();

    for(const x of [-4, 20]) {
      if (hurt || blink) {
        ctx.strokeStyle = Ink;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x-5,-77);
        ctx.lineTo(x+3,hurt ? -81 : -76);
        ctx.stroke();
      } else {
        oval(ctx,x,-77,6.7,9.2,"#fff5ed",1.5);
        oval(ctx,x+1.6,-76,4.2,7,spec.eye,.9);
        oval(ctx,x+2,-75,2.05,4,Ink);
        oval(ctx,x+.2,-79,1.9,2.1,"#fff9ef");
      }
    }
    oval(ctx,-11,-68,5,2,"#eca09a");
    oval(ctx,23,-69,5,2,"#eca09a");
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#692f3a";
    ctx.beginPath();
    ctx.moveTo(9,-65); ctx.quadraticCurveTo(13,hurt ? -70 : -61,18,-65); ctx.stroke();

    if (spec.kind === Outfit.Maid) {
      shape(ctx,spec.fabric,(p) => {
        p.moveTo(-22,-106); p.quadraticCurveTo(-20,-116,-14,-115);
        p.quadraticCurveTo(-13,-122,-7,-120); p.quadraticCurveTo(-4,-127,1,-121);
        p.quadraticCurveTo(5,-125,10,-119); p.quadraticCurveTo(15,-121,20,-111);
        p.quadraticCurveTo(0,-117,-22,-106);
      },2.1);
    } else if (spec.kind === Outfit.Scholar) {
      for(let k=0;k<5;k++) {
        const rot=k*Math.PI*.4;
        oval(ctx,-19+Math.cos(rot)*4,-100+Math.sin(rot)*4,3,3,"#f9c267",.7);
      }
      oval(ctx,-19,-100,2.5,2.5,"#a64634");
    } else if (spec.kind === Outfit.Cat) {
      star(ctx,-20,-97,9,"#e9d47e");
    } else if(spec.kind===Outfit.Moon){
      oval(ctx,-20,-105,9,9,"#303758",1.9);
      oval(ctx,-22,-105,6,6,"#f7dd9c");
      oval(ctx,-19,-107,5,5,"#303758");
    } else if(spec.kind===Outfit.Fan){
      oval(ctx,-22,-103,9,7,"#3b477e",1.9);
      star(ctx,-20,-105,6,"#ffe7a3");
      shape(ctx,spec.hair,p=>{
        p.moveTo(-21,-81); p.quadraticCurveTo(-18,-61,-24,-49);
        p.quadraticCurveTo(-10,-48,-15,-80);
      },2);
    } else {
      oval(ctx,-17,-94,5,5,"#b08cd6",1.1);
    }
  }

  /** 角色共用可动骨架，发型、服饰、尾巴和道具由各自人设决定。 */
  function draw(ctx, fighter, time, scale = 1) {
    const spec = Tones[fighter.model.id];
    const tick = Math.floor(time * 30) / 30;
    const attack = fighter.strike;
    const hurting = fighter.hitFlash > 0;
    const airborne = !fighter.grounded;
    const running = !airborne && Math.abs(fighter.vx) > 38 && !fighter.crouched && !fighter.guard;
    const walk = running ? Math.sin(tick * 25 + fighter.index) : 0;
    const mo = Math.sin(tick * 4 + fighter.index);
    const windup = attack && !attack.fired;
    const move = attack?.move;
    const progress = attack ? clamp((attack.age - Strike[move].windup) / (Strike[move].duration - Strike[move].windup), 0, 1) : 0;
    const thrust = attack?.fired ? Math.pow(1 - progress, .66) : 0;
    const upward = move === Move.Uppercut || !!Strike[move]?.rise;
    const frontX = fighter.guard ? 35 : hurting ? 39 : windup ? 16 : 28 + thrust * (Strike[move]?.fist && !upward ? 37 : 20) + walk * 6;
    const frontY = fighter.guard ? -60 : hurting ? -68 : upward && !windup ? -101 : windup ? -46 : -38 - thrust * 17 - walk * 4;
    ctx.save();
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(fighter.facing * scale, scale);
    ctx.lineJoin = "round";
    ctx.rotate(fighter.dodgeTime>0 ? -.39 : hurting ? -.25 : attack ? (windup ? -.10 : thrust*.17) : running ? .105 : 0);
    if(fighter.dodgeTime>0) ctx.scale(1.13,.71);
    if (fighter.crouched) ctx.scale(1.16, .66);
    if (fighter.invulnerable > 0 && Math.floor(tick * 12) % 2) ctx.globalAlpha *= .45;

    drawTrail(ctx,spec,mo*3-walk*4);
    const footY = airborne ? -8 : 0;
    drawBoot(ctx,-17-walk*11,footY-(airborne ? 9 : Math.max(0,walk)*9),-.23-walk*.32,spec);
    drawHand(ctx,-17,-41,hurting ? -41 : -27-walk*7,airborne ? -48 : -30+walk*5,spec);
    drawBoot(ctx,12+walk*13,footY-(airborne ? 0 : Math.max(0,-walk)*9),.13+walk*.34,spec);
    ctx.translate(0,running ? -Math.abs(walk)*3 : mo*1.4);
    drawBody(ctx,spec);
    ctx.save();
    ctx.translate(running ? 3 : 0,airborne ? -1.7 : 0);
    ctx.rotate(walk*.042);
    drawHead(ctx,spec,hurting,!attack && (tick + fighter.index*.37)%3.3 < .065);
    ctx.restore();
    drawHand(ctx,14,-44,frontX,frontY,spec,thrust>.18);
    if (spec.kind === Outfit.Scholar) {
      if (move === Move.Quill || move === Move.QuillRise) {
        const length = upward ? -39 : 2;
        polygon(ctx,"#ffcd87",[[frontX-5,frontY+5],[frontX+3,frontY-5],[frontX+26,frontY+length],[frontX+9,frontY+6]],2);
      } else {
        drawBook(ctx,frontX+4,frontY-4);
      }
    }
    if(spec.kind===Outfit.Dragon&&(move===Move.Pulse||move===Move.Comet)&&windup) oval(ctx,frontX+5,frontY-6,8,8,"#cfb7ef",2);
    if(spec.kind===Outfit.Moon&&move===Move.Moonbeam&&windup) star(ctx,frontX+5,frontY-8,10,"#dcedff");
    if(spec.kind===Outfit.Fan){
      polygon(ctx,"#5362a6",[[frontX-4,frontY+8],[frontX-15,frontY-13],[frontX+1,frontY-28],
        [frontX+20,frontY-24],[frontX+25,frontY-15]],2.4);
      ctx.strokeStyle="#ecd18e";ctx.lineWidth=1.4;
      for(const [x,y] of [[-8,-15],[0,-23],[10,-24],[19,-21]]){
        ctx.beginPath();ctx.moveTo(frontX-4,frontY+7);ctx.lineTo(frontX+x,frontY+y);ctx.stroke();
      }
    }
    ctx.restore();
  }

  function portrait(fighter) {
    const canvas = document.createElement("canvas");
    canvas.width = 151;
    canvas.height = 151;
    draw(canvas.getContext("2d"), { x: 73, y: 144, model: fighter, facing: 1, grounded: true, index: 0, vx: 0 }, 1.04);
    return canvas.toDataURL("image/png");
  }

  return { draw, portrait, star };
})();
