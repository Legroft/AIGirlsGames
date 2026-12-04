import { clamp } from '../arena.js';
import { field, frameAt, moves, phases, stageGround } from './choreography.js';

export const mode = Object.freeze({ preview: 'preview', fight: 'fight' });
export const result = Object.freeze({ win: 'win', loss: 'loss', ended: 'ended' });
export const cue = Object.freeze({ land: 'land', hit: 'hit', strike: 'strike', leak: 'leak', jump: 'jump' });

const motion = Object.freeze({
  speed: 347, jump: 643, gravity: 1640, stun: 0.82, push: 235,
  reach: 173, strikeCooldown: 0.31, damage: 9,
});
const emptyInput = Object.freeze({ direction: 0, jump: false, strike: false });

function freshPlayer(x, frame) {
  return {
    x, y: stageGround(x, frame), vy: 0, push: 0, facing: 1, grounded: true,
    hurt: 0, swing: 0, cooldown: 0, lives: field.maxLives, hits: 0,
  };
}

/** 自动挑战、手动演示和时间轴预览共用同一套阶段逻辑。 */
export class CastleBattle {
  mode = mode.preview;
  phase = 0;
  pressure = phases[0].maxPressure;
  speed = 1;
  auto = false;
  paused = false;
  result = null;
  active = null;
  last = null;
  elapsed = 0;
  idleTime = 0;
  player;
  frame;

  #rest = 0.64;
  #round = 0;
  #transitionQueued = false;
  #events = [];

  constructor() {
    this.reset();
  }

  get phaseData() { return phases[this.phase]; }
  get clip() { return this.active ?? this.last; }

  reset(phase = 0, nextMode = mode.preview) {
    this.mode = nextMode;
    this.phase = phase;
    this.pressure = this.phaseData.maxPressure;
    this.speed = 1;
    this.auto = nextMode === mode.fight;
    this.paused = false;
    this.result = null;
    this.active = null;
    this.last = null;
    this.elapsed = 0;
    this.idleTime = 0;
    this.#rest = 0.64;
    this.#round = 0;
    this.#transitionQueued = false;
    this.#events.length = 0;
    this.#sample();
    this.player = freshPlayer(phase === 0 ? field.spawn : this.phaseData.weakX - 110, this.frame);
  }

  cast(id) {
    const { loop, cut } = this.phaseData;
    if (!loop.includes(id) && id !== cut) return false;
    const move = moves[id];
    const target = this.mode === mode.preview ? (move.previewTarget ?? this.player.x) : this.player.x;
    this.active = { ...move, phase: this.phase, target };
    this.last = this.active;
    this.result = null;
    this.paused = false;
    this.elapsed = 0;
    this.#sample();
    return true;
  }

  replay() {
    const clip = this.clip;
    if (!clip || this.mode !== mode.preview) return false;
    if (clip.phase !== this.phase) {
      const { auto, speed } = this;
      this.reset(clip.phase);
      this.auto = auto;
      this.speed = speed;
    }
    this.cast(clip.id);
    this.active.target = clip.target;
    this.#sample();
    return true;
  }

  seek(seconds) {
    const clip = this.clip;
    if (!clip || this.mode !== mode.preview) return;
    if (!this.active) this.replay();
    this.paused = true;
    this.elapsed = clamp(seconds, 0, clip.duration);
    this.#sample();
    if (this.player.grounded) this.player.y = stageGround(this.player.x, this.frame);
  }

  setAuto(enabled) {
    this.auto = enabled;
    if (enabled && this.result) {
      const speed = this.speed;
      this.reset();
      this.auto = true;
      this.speed = speed;
    }
  }

  drainEvents() { return this.#events.splice(0); }

  step(seconds, input = emptyInput) {
    if (this.paused || this.result) return;
    this.idleTime += seconds * this.speed;
    this.#advanceClip(seconds * this.speed);
    this.#movePlayer(seconds, input);
    this.#hitPlayer();
    this.#tryStrike(input.strike);
  }

  #advanceClip(seconds) {
    const previously = this.frame;
    if (this.active) {
      this.elapsed = Math.min(this.active.duration, this.elapsed + seconds);
      if (this.elapsed >= this.active.duration) this.#finishClip();
    } else if (this.auto) {
      this.#rest -= seconds;
      if (this.#rest <= 0) this.#chooseMove();
    }
    this.#sample();
    if (this.frame.impact && !previously.impact) this.#events.push(cue.land);
    if (this.frame.hiss && !previously.hiss) this.#events.push(cue.leak);
  }

  #chooseMove() {
    const { loop, cut } = this.phaseData;
    const demonstrateChange = this.mode === mode.preview && this.#round >= loop.length;
    const change = this.#transitionQueued || demonstrateChange;
    this.cast(change ? cut : loop[this.#round % loop.length]);
    if (!change) this.#round += 1;
  }

  #finishClip() {
    const clip = this.active;
    this.active = null;
    this.#rest = 0.63;
    if (!clip.cut) return;
    if (this.phase + 1 < phases.length) {
      this.phase += 1;
      this.pressure = this.phaseData.maxPressure;
      this.#round = 0;
      this.#transitionQueued = false;
      this.#rest = 1.03;
      return;
    }
    this.pressure = 0;
    this.result = this.mode === mode.fight ? result.win : result.ended;
  }

  #sample() {
    const closingHeld = this.result === result.win || this.result === result.ended;
    this.frame = frameAt(this.phase, closingHeld ? this.last : this.active, this.elapsed, this.idleTime);
  }

  #movePlayer(seconds, { direction, jump }) {
    const player = this.player;
    player.hurt = Math.max(0, player.hurt - seconds);
    player.swing = Math.max(0, player.swing - seconds);
    player.cooldown = Math.max(0, player.cooldown - seconds);
    if (direction) player.facing = direction;
    player.x = clamp(player.x + (motion.speed * direction + player.push) * seconds, field.left, field.right);
    player.push *= Math.max(0, 1 - seconds * 7);
    const ground = stageGround(player.x, this.frame);

    if (player.grounded) {
      player.y = ground;
      if (!jump) return;
      player.grounded = false;
      player.vy = -motion.jump;
      this.#events.push(cue.jump);
    }
    player.vy += motion.gravity * seconds;
    player.y += player.vy * seconds;
    if (player.y >= ground && player.vy >= 0) {
      player.y = ground;
      player.vy = 0;
      player.grounded = true;
    }
  }

  #hitPlayer() {
    const player = this.player;
    if (player.hurt || this.result) return;
    const halfWidth = field.playerWidth / 2;
    const head = player.y - field.playerHeight;
    const touched = this.frame.zones.find(({ x0, x1, top, bottom }) =>
      player.x + halfWidth > x0 && player.x - halfWidth < x1 && player.y > top && head < bottom);
    if (!touched) return;
    player.hits += 1;
    if (this.mode === mode.fight) player.lives -= 1;
    player.hurt = motion.stun;
    player.push = Math.sign(player.x - (touched.x0 + touched.x1) / 2 || 1) * motion.push;
    player.vy = -218;
    player.grounded = false;
    this.#events.push(cue.hit);
    if (player.lives <= 0) this.result = result.loss;
  }

  #tryStrike(strike) {
    const player = this.player;
    if (!strike || player.cooldown || this.result) return;
    player.swing = 0.2;
    player.cooldown = motion.strikeCooldown;
    const distance = this.frame.weakX - player.x;
    const inReach = Math.abs(distance) <= motion.reach && (Math.abs(distance) < 54 || Math.sign(distance) === player.facing);
    if (!this.frame.vulnerable || !inReach || !player.grounded) return;
    this.#events.push(cue.strike);
    if (this.mode !== mode.fight || this.#transitionQueued) return;
    this.pressure = Math.max(this.phaseData.threshold, this.pressure - motion.damage);
    this.#transitionQueued = this.pressure === this.phaseData.threshold;
  }
}
