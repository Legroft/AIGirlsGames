"use strict";

const RetroFlashArt = (() => {
  const { Move, Strike, Width, Height } = Arena;
  const AssetFolder = "assets/retro-flash/";
  const PlatformFile = "deck-platforms.png";
  const PropFile = "combat-props.png";
  const Pose = Object.freeze({ Idle: 0, RunA: 1, RunB: 2, Jump: 3, Punch: 4, Uppercut: 5, Special: 6, Rise: 7 });
  const PlatformFrames = {
    main: [32, 336, 1472, 171],
    floating: [521, 703, 494, 101],
  };
  const StageArt = {
    deck: { background: "deck-background.png", heights: [100, 34] },
    radiator: { background: "radiator-background.png", heights: [74, 39], tint: "#b86f3c73" },
    relay: { background: "relay-background.png", heights: [95, 36], tint: "#8f67be74" },
    shuttle: { background: "shuttle-background.png", heights: [78, 33], tint: "#3477906e" },
  };
  const images = new Map();
  const plates = new Map();

  /** 加载离线内嵌或目录中的同一套素材。平台配色只预处理一次。 */
  async function preload() {
    const embedded = typeof EmbeddedArtSources === "undefined" ? {} : EmbeddedArtSources;
    const files = [
      ...Object.values(BattleArtFrames.fighters).map(({ file }) => file),
      ...Object.values(StageArt).map(({ background }) => background),
      PlatformFile, PropFile,
    ];
    await Promise.all(files.map(async (file) => {
      const image = new Image();
      image.src = embedded[file] ?? AssetFolder + file;
      await image.decode();
      images.set(file, image);
    }));

    const source = images.get(PlatformFile);
    for (const [id, { tint }] of Object.entries(StageArt)) {
      if (!tint) {
        plates.set(id, source);
        continue;
      }
      const canvas = document.createElement("canvas");
      canvas.width = source.naturalWidth;
      canvas.height = source.naturalHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(source, 0, 0);
      // 正片叠底给平台换色，同时保留原图的深色描边。
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(source, 0, 0);
      plates.set(id, canvas);
    }
  }

  function paintSky(ctx, stage) {
    ctx.drawImage(images.get(StageArt[stage.id].background), 0, 0, Width, Height);
  }

  function paintPlatform(ctx, platform, stage) {
    const rect = platform.primary ? PlatformFrames.main : PlatformFrames.floating;
    const height = StageArt[stage.id].heights[platform.primary ? 0 : 1];
    ctx.drawImage(plates.get(stage.id), ...rect, platform.x, platform.y, platform.w, height);
  }

  function poseFor(fighter, time) {
    const attack = fighter.strike;
    if (attack && attack.age < Strike[attack.move].duration * .88) {
      if (attack.move === fighter.model.rise) {
        if (attack.fired || attack.age >= Strike[attack.move].windup * .46) return Pose.Rise;
      } else if (attack.move === fighter.model.special) {
        if (attack.fired || attack.age >= Strike[attack.move].windup * .46) return Pose.Special;
      } else if (attack.fired) {
        return attack.move === Move.Uppercut ? Pose.Uppercut : Pose.Punch;
      }
    }
    if (!fighter.grounded || fighter.guard || fighter.dodgeTime > 0 || fighter.hitFlash > 0) return Pose.Jump;
    if (Math.abs(fighter.vx) > 38 && !fighter.crouched && !attack) {
      return Math.floor(time * 12 + fighter.index) % 2 === 0 ? Pose.RunA : Pose.RunB;
    }
    return Pose.Idle;
  }

  /** 攻击、位移和受击使用对战已有状态。脚底锚点与判定原点保持对齐。 */
  function paintFighter(ctx, fighter, time, scale) {
    const { file, frames } = BattleArtFrames.fighters[fighter.model.id];
    const pose = poseFor(fighter, time);
    const [sx, sy, width, height, pivot, foot] = frames[pose];
    const size = scale * 128 / frames[Pose.Idle][5];
    const attack = fighter.strike;
    const throwingBack = attack?.move === Move.BackThrow && attack.fired;
    ctx.save();
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(throwingBack ? -fighter.facing : fighter.facing, 1);
    if (fighter.dodgeTime > 0) {
      ctx.rotate(-.3);
      ctx.scale(1.14, .70);
    } else if (fighter.hitFlash > 0) {
      ctx.rotate(-.24);
    } else if (fighter.crouched || fighter.guard) {
      ctx.scale(1.05, fighter.crouched ? .65 : .85);
    } else if (attack && !attack.fired && pose === Pose.Idle) {
      ctx.rotate(-.10);
      ctx.scale(1.03, .94);
    } else if (pose === Pose.Punch && (attack?.move === Move.AirPunch || attack?.move === Move.RunPunch)) {
      ctx.rotate(.12);
    } else if (pose === Pose.Idle) {
      ctx.scale(1, Math.floor(time * 4 + fighter.index) % 2 ? .986 : 1);
    }
    if (fighter.invulnerable > 0 && Math.floor(time * 12) % 2) ctx.globalAlpha *= .45;
    ctx.drawImage(images.get(file), sx, sy, width, height, -pivot * size, -foot * size, width * size, height * size);
    ctx.restore();
  }

  /** 选人、队伍槽与战斗 HUD 共用待机图。直接绘制到 Canvas，支持 file:// 打开。 */
  function paintPortrait(canvas, id) {
    const { file, frames } = BattleArtFrames.fighters[id];
    const [sx, sy, width, height] = frames[Pose.Idle];
    const scale = Math.min(canvas.width / width, canvas.height / height) * .94;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(images.get(file), sx, sy, width, height,
      (canvas.width - width * scale) / 2, (canvas.height - height * scale) / 2, width * scale, height * scale);
  }

  function paintProp(ctx, id, x, y, scale = 1) {
    const { rect, size: [width, height] } = BattleArtFrames.props[id];
    const w = width * scale, h = height * scale;
    ctx.drawImage(images.get(PropFile), ...rect, x - w / 2, y - h / 2, w, h);
  }

  return { preload, paintSky, paintPlatform, paintFighter, paintPortrait, paintProp };
})();
