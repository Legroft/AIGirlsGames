import { clamp } from './arena.js';
import { hostAttacks } from './host-attacks.js';
import { glitchAttacks } from './glitch-attacks.js';
import { overloadAttacks } from './overload-attacks.js';

export const attacks = [...hostAttacks, ...glitchAttacks, ...overloadAttacks];
export const attacksFor = (phase) => attacks.filter((attack) => attack.phase === phase);

const empty = Object.freeze({ body: null, fleet: {}, effects: [], hazards: [], walls: [], performance: null });
const gap = 0.88;

/** 同一个招式时钟驱动角色动画、部件、特效和命中。GM 拖帧时从时间点重建画面。 */
export class BossCombat {
  #active = null;
  #frame = empty;
  #remaining = 0.44;
  #next = 0;

  auto = false;

  get active() { return this.#active?.definition ?? null; }
  get time() { return this.#active?.time ?? 0; }
  get frame() { return this.#frame; }

  cancel() {
    this.#active = null;
    this.#frame = empty;
    this.#remaining = 0.44;
    this.#next = 0;
  }

  cast(id, phase, playerX) {
    const definition = attacksFor(phase).find((attack) => attack.id === id);
    if (!definition) return false;
    this.#active = { definition, time: 0, playerX };
    this.#sample();
    return true;
  }

  seek(seconds) {
    this.#active.time = clamp(seconds, 0, this.#active.definition.duration);
    this.#sample();
  }

  step(seconds, phase, playerX) {
    if (!seconds) return;
    if (this.#active) {
      this.#active.time += seconds;
      if (this.#active.time < this.#active.definition.duration) {
        this.#sample();
        return;
      }
      this.#active = null;
      this.#frame = empty;
      this.#remaining = gap;
      return;
    }

    if (!this.auto) return;
    this.#remaining -= seconds;
    if (this.#remaining > 0) return;
    const list = attacksFor(phase);
    this.cast(list[this.#next % list.length].id, phase, playerX);
    this.#next += 1;
  }

  #sample() {
    const { definition, time, playerX } = this.#active;
    const frame = {
      body: null, fleet: {}, effects: [], hazards: [], walls: [],
      performance: { id: definition.id, clock: time / definition.duration },
    };
    definition.sample(time, playerX, frame);
    this.#frame = frame;
  }
}
