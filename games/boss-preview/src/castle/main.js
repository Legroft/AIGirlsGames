import './style.css';
import { CastleBattle, cue, mode, result } from './battle.js';
import { field, moves, phases } from './choreography.js';
import { CastleRenderer, conceptUrl, loadCastleArt } from './art.js';
import { CastleFilm, reelUrl } from './film.js';

const action = Object.freeze({ left: 'left', right: 'right', jump: 'jump', strike: 'strike' });
const keys = new Map([
  ['KeyA', action.left], ['ArrowLeft', action.left], ['KeyD', action.right], ['ArrowRight', action.right],
  ['Space', action.jump], ['KeyW', action.jump], ['ArrowUp', action.jump], ['KeyJ', action.strike],
]);

const one = (id) => document.getElementById(id);
const ui = {
  canvas: one('game-canvas'), phaseName: one('phase-name'), pressure: one('pressure'), lives: one('lives'),
  dialogue: one('dialogue'), result: one('result'), start: one('start-fight'), hint: one('weak-hint'),
  error: one('load-error'), phase: one('phase'), move: one('move'), speed: one('speed'), cast: one('cast'),
  pause: one('pause'), replay: one('replay'), auto: one('auto'), reset: one('reset'), time: one('time'), timeline: one('timeline'),
};
one('concept-link').href = conceptUrl;
if (reelUrl) {
  one('reel-link').href = reelUrl;
  one('reel-link').hidden = false;
}

function inputFor(canvas) {
  const held = new Set();
  const fingers = new Map();
  let jump = false;
  let strike = false;
  let nudge = 0;
  const clear = () => {
    held.clear();
    fingers.clear();
    jump = false;
    strike = false;
    nudge = 0;
  };
  const activate = (input) => {
    if (input === action.jump) jump = true;
    if (input === action.strike) strike = true;
  };
  canvas.addEventListener('pointerdown', () => canvas.focus({ preventScroll: true }));
  window.addEventListener('keydown', (event) => {
    const input = keys.get(event.code);
    if (!input || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target.closest?.('input, select, textarea, [contenteditable]')) return;
    if (event.code === 'Space' && event.target.closest?.('a, button, summary')) return;
    event.preventDefault();
    held.add(event.code);
    if (!event.repeat) activate(input);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', clear);
  document.querySelectorAll('[data-action]').forEach((button) => {
    const input = button.dataset.action;
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      button.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, input);
      activate(input);
    });
    const release = (event) => fingers.delete(event.pointerId);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, release);
    button.addEventListener('click', (event) => {
      if (event.detail !== 0) return;
      activate(input);
      if (input === action.left || input === action.right) nudge = input === action.left ? -1 : 1;
    });
  });

  return {
    clear,
    read() {
      const active = new Set([...Array.from(held, (key) => keys.get(key)), ...fingers.values()]);
      const direction = Number(active.has(action.right)) - Number(active.has(action.left));
      const commands = { direction: direction || nudge, jump, strike: strike || active.has(action.strike) };
      jump = false;
      strike = false;
      nudge = 0;
      return commands;
    },
  };
}

const tones = Object.freeze({
  [cue.land]: [119, 42, 0.18, 0.095, 'sine'],
  [cue.hit]: [244, 86, 0.17, 0.063, 'triangle'],
  [cue.strike]: [420, 790, 0.11, 0.068, 'triangle'],
  [cue.leak]: [410, 77, 0.31, 0.04, 'triangle'],
  [cue.jump]: [180, 310, 0.09, 0.03, 'sine'],
});

/** 音效随舞台动作触发，首次操作后才开启浏览器音频。 */
function stageAudio() {
  let audio;
  return {
    enable() {
      if (!window.AudioContext) return;
      audio ??= new AudioContext();
      if (audio.state === 'suspended') void audio.resume().catch(() => {});
    },
    play(events) {
      if (audio?.state !== 'running') return;
      for (const event of events) {
        const [from, to, duration, volume, type] = tones[event];
        const sample = audio.createOscillator();
        const gain = audio.createGain();
        const now = audio.currentTime;
        sample.type = type;
        sample.frequency.setValueAtTime(from, now);
        sample.frequency.exponentialRampToValueAtTime(to, now + duration);
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        sample.connect(gain).connect(audio.destination);
        sample.start(now);
        sample.stop(now + duration + 0.02);
      }
    },
  };
}

const resultText = Object.freeze({ [result.win]: '挑战成功', [result.loss]: '挑战结束', [result.ended]: '演示结束' });
const setText = (node, value) => { if (node.textContent !== value) node.textContent = value; };

async function boot() {
  const battle = new CastleBattle();
  const renderer = new CastleRenderer(ui.canvas, await loadCastleArt(), new CastleFilm());
  const input = inputFor(ui.canvas);
  const audio = stageAudio();
  let listedPhase = -1;
  let listedClip;
  let lastTimestamp;
  ui.phase.replaceChildren(...phases.map((data, index) => new Option(data.name, String(index))));
  const focus = () => ui.canvas.focus({ preventScroll: true });

  ui.start.addEventListener('click', () => {
    input.clear();
    audio.enable();
    battle.reset(0, mode.fight);
    focus();
  });
  ui.reset.addEventListener('click', () => {
    input.clear();
    battle.reset();
    focus();
  });
  ui.phase.addEventListener('change', () => {
    const { speed, auto } = battle;
    battle.reset(Number(ui.phase.value));
    battle.speed = speed;
    battle.auto = auto;
  });
  ui.cast.addEventListener('click', () => {
    audio.enable();
    battle.cast(ui.move.value);
    focus();
  });
  ui.replay.addEventListener('click', () => {
    audio.enable();
    battle.replay();
  });
  ui.pause.addEventListener('click', () => {
    battle.paused = !battle.paused;
    if (!battle.paused) audio.enable();
  });
  ui.timeline.addEventListener('input', () => battle.seek(Number(ui.timeline.value) / 1000));
  ui.speed.addEventListener('change', () => { battle.speed = Number(ui.speed.value); });
  ui.auto.addEventListener('change', () => {
    if (ui.auto.checked) audio.enable();
    battle.setAuto(ui.auto.checked);
    battle.paused = false;
  });

  function syncPanel() {
    const { phase, phaseData, clip, active } = battle;
    const training = battle.mode === mode.preview;
    if (phase !== listedPhase) {
      listedPhase = phase;
      ui.phase.value = String(phase);
      const ids = [...phaseData.loop, phaseData.cut];
      ui.move.replaceChildren(...ids.map((id) => new Option(moves[id].name, id)));
    }
    if (active !== listedClip) {
      listedClip = active;
      if (active) ui.move.value = active.id;
    }

    ui.start.disabled = false;
    ui.reset.disabled = false;
    ui.phase.disabled = !training;
    ui.move.disabled = !training;
    ui.speed.disabled = !training;
    ui.auto.disabled = !training;
    ui.cast.disabled = !training;
    ui.replay.disabled = !training || !clip;
    ui.pause.disabled = (!clip && !battle.auto) || Boolean(battle.result);
    ui.timeline.disabled = !training || !clip;
    ui.timeline.max = String(clip ? Math.round(clip.duration * 1000) : 1);
    ui.timeline.value = String(Math.round(battle.elapsed * 1000));
    ui.speed.value = String(battle.speed);
    ui.auto.checked = battle.auto;
    const readout = `${battle.elapsed.toFixed(2)} / ${(clip?.duration ?? 0).toFixed(2)} 秒`;
    ui.timeline.setAttribute('aria-valuetext', readout);
    setText(ui.time, readout);
    setText(ui.pause, battle.paused ? '继续' : '暂停');
    setText(ui.start, training ? '开始挑战' : '重新挑战');
    setText(ui.phaseName, phaseData.name);
    ui.pressure.value = battle.pressure;
    setText(ui.lives, training ? `受击 ${battle.player.hits} 次` : '●'.repeat(battle.player.lives) + '○'.repeat(field.maxLives - battle.player.lives));
    ui.lives.setAttribute('aria-label', training ? '演示受击次数' : `剩余体力 ${battle.player.lives} 格`);
    ui.hint.hidden = training || Boolean(battle.result);
    const line = battle.frame.line;
    ui.dialogue.hidden = !line;
    setText(ui.dialogue, line);
    ui.result.hidden = !battle.result;
    setText(ui.result, resultText[battle.result] ?? '');
  }

  function tick(timestamp) {
    const delta = Math.min(0.042, (timestamp - (lastTimestamp ?? timestamp)) / 1000);
    lastTimestamp = timestamp;
    battle.step(delta, input.read());
    audio.play(battle.drainEvents());
    renderer.paint(battle);
    syncPanel();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

boot().catch((error) => {
  ui.error.textContent = '场景素材加载失败，请刷新后重试。';
  ui.error.hidden = false;
  console.error(error);
});
