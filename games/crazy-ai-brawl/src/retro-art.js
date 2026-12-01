const RetroFlashArt = (() => {
  const { Move, Strike, Width, Height } = Arena;
  const StageId = "deck";
  const FighterId = "deepseek";
  const Pose = Object.freeze({ Idle: 0, RunA: 1, RunB: 2, Jump: 3, Punch: 4, Rise: 5 });

  // 图集裁剪包含抗锯齿边缘。锚点对准身体中心和脚底，尾巴与出拳不拉动角色原点。
  const Frames = [
    { rect: [48, 6, 393, 504], pivotX: 267, footY: 501 },
    { rect: [525, 11, 435, 493], pivotX: 261, footY: 490 },
    { rect: [1047, 12, 432, 495], pivotX: 259, footY: 492 },
    { rect: [38, 523, 404, 491], pivotX: 274, footY: 488 },
    { rect: [519, 526, 467, 496], pivotX: 274, footY: 493 },
    { rect: [1037, 517, 427, 507], pivotX: 277, footY: 505 },
  ];
  const Platforms = {
    main: { rect: [32, 336, 1472, 171], height: 100 },
    floating: { rect: [521, 703, 494, 101], height: 34 },
  };
  let atlas;
  let sky;
  let platformAtlas;

  /** 离线构建将 PNG 内嵌到页面。解码完成后再绘制地图缩略图。 */
  async function preload() {
    [atlas, sky, platformAtlas] = await Promise.all(RetroFlashSources.map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    }));
  }

  function paintSky(ctx, stage) {
    if (stage.id !== StageId) return false;
    ctx.drawImage(sky, 0, 0, Width, Height);
    return true;
  }

  function paintPlatform(ctx, platform, stage) {
    if (stage.id !== StageId) return false;
    const { rect, height } = platform.primary ? Platforms.main : Platforms.floating;
    ctx.drawImage(platformAtlas, ...rect, platform.x, platform.y, platform.w, height);
    return true;
  }

  function poseFor(fighter, time) {
    const attack = fighter.strike;
    if (attack?.fired && attack.age < Strike[attack.move].duration * .88) {
      return attack.move === Move.Uppercut || Strike[attack.move].rise ? Pose.Rise : Pose.Punch;
    }
    if (!fighter.grounded || fighter.guard || fighter.dodgeTime > 0 || fighter.hitFlash > 0) return Pose.Jump;
    if (Math.abs(fighter.vx) > 38 && !fighter.crouched && !attack) {
      return Math.floor(time * 12 + fighter.index) % 2 === 0 ? Pose.RunA : Pose.RunB;
    }
    return Pose.Idle;
  }

  /** 读取已有招式状态切换图集姿势。缩放和翻面只影响绘制。 */
  function paintFighter(ctx, fighter, time, scale) {
    if (fighter.model.id !== FighterId) return false;
    const pose = poseFor(fighter, time);
    const { rect, pivotX, footY } = Frames[pose];
    const size = scale * 128 / Frames[Pose.Idle].footY;
    ctx.save();
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(fighter.facing, 1);
    if (fighter.dodgeTime > 0) {
      ctx.rotate(-.3);
      ctx.scale(1.14, .70);
    } else if (fighter.hitFlash > 0) {
      ctx.rotate(-.24);
    } else if (fighter.crouched || fighter.guard) {
      ctx.scale(1.05, fighter.crouched ? .65 : .85);
    } else if (fighter.strike && !fighter.strike.fired) {
      ctx.rotate(-.10);
      ctx.scale(1.03, .94);
    } else if (pose === Pose.Idle) {
      ctx.scale(1, Math.floor(time * 4 + fighter.index) % 2 ? .986 : 1);
    }
    if (fighter.invulnerable > 0 && Math.floor(time * 12) % 2) ctx.globalAlpha *= .45;
    ctx.drawImage(atlas, ...rect, -pivotX * size, -footY * size, rect[2] * size, rect[3] * size);
    ctx.restore();
    return true;
  }

  return { preload, paintSky, paintPlatform, paintFighter };
})();
globalThis.RetroFlashArt = RetroFlashArt;
