import './style.css';
import { actor, BossPlayback, clips, loadState, phases } from './boss.js';
import { attacksFor, BossCombat } from './combat.js';
import { Scene } from './scene.js';

const byId = (id) => document.getElementById(id);
const phaseField = byId('phase');
const clipField = byId('animation');
const speedField = byId('speed');
const frameField = byId('frame');
const timelineLabel = byId('timeline-label');
const time = byId('time');
const status = byId('animation-status');
const play = byId('play');
const playText = byId('play-text');
const replay = byId('replay');
const attackField = byId('attack');
const autoField = byId('auto-attack');
const stopButton = byId('stop-attack');
const hitCount = byId('hit-count');

byId('boss-name').textContent = actor.name;
phaseField.replaceChildren(...phases.map(({ id, label }) => new Option(label, id)));
clipField.replaceChildren(...clips.map(({ id, label }) => new Option(label, id)));
frameField.max = actor.frames - 1;

const boss = new BossPlayback();
const combat = new BossCombat();
const scene = new Scene(byId('scene'), document.querySelectorAll('[data-move]'), boss, combat, () => {
  const error = byId('stage-error');
  error.textContent = '背景加载失败，请刷新页面。';
  error.hidden = false;
});

phaseField.addEventListener('change', () => {
  combat.cancel();
  boss.selectPhase(phaseField.value);
});
clipField.addEventListener('change', () => {
  combat.cancel();
  boss.selectClip(clipField.value);
});
speedField.addEventListener('change', () => { boss.speed = Number(speedField.value); });
frameField.addEventListener('input', () => {
  const frame = Number(frameField.value);
  if (combat.active) {
    boss.pause();
    combat.seek(frame / actor.fps);
  } else {
    boss.seek(frame);
  }
});
play.addEventListener('click', () => boss.toggle());
replay.addEventListener('click', () => {
  if (combat.active) combat.seek(0);
  boss.restart();
});
byId('cast').addEventListener('click', () => {
  const phase = boss.phase;
  if (combat.cast(attackField.value, phase, scene.playerX) && !boss.live) {
    boss.selectPhase(phase);
  }
});
autoField.addEventListener('change', () => {
  combat.auto = autoField.checked;
  if (combat.auto && !boss.live) boss.selectPhase(boss.phase);
});
stopButton.addEventListener('click', stopCombat);
byId('reset').addEventListener('click', () => {
  stopCombat();
  scene.reset();
  boss.speed = 1;
  speedField.value = '1';
  boss.selectPhase(phases[0].id);
});

boss.selectPhase(phases[0].id);

function stopCombat() {
  combat.cancel();
  combat.auto = autoField.checked = false;
}

let lastRender = performance.now();
let lastControlState = '';
let lastTimeline = '';
let lastAttackPhase = '';
let lastAttack = null;
let lastHits = -1;

function syncControls() {
  const take = boss.take;
  const phase = boss.phase;
  if (phase !== lastAttackPhase) {
    lastAttackPhase = phase;
    attackField.replaceChildren(...attacksFor(phase).map(({ id, label }) => new Option(label, id)));
  }
  const active = combat.active;
  if (active && active !== lastAttack && combat.auto && document.activeElement !== attackField) {
    attackField.value = active.id;
  }
  lastAttack = active;
  stopButton.disabled = !active && !combat.auto;
  if (lastHits !== scene.hits) {
    lastHits = scene.hits;
    hitCount.value = `受击 ${lastHits} 次`;
  }
  const signature = `${phase}/${take.clip.id}/${take.status}/${take.playing}`;
  if (lastControlState !== signature) {
    lastControlState = signature;
    phaseField.value = phase;
    clipField.value = take.clip.id;
    const ready = take.status === loadState.ready;
    const failed = take.status === loadState.error;
    play.disabled = !ready;
    replay.disabled = !ready && !failed;
    frameField.disabled = !ready;
    play.dataset.playing = take.playing;
    playText.textContent = take.playing ? '暂停' : '播放';
    play.setAttribute('aria-label', take.playing ? '暂停动画' : '播放动画');
    replay.textContent = failed ? '重试' : '重播';
    replay.setAttribute('aria-label', failed ? '重试加载动画' : '重播动画');
    status.hidden = ready;
    status.dataset.level = take.status;
    status.textContent = failed ? '动画加载失败，可重试。' : '正在载入动画…';
  }

  const duration = active?.duration ?? actor.duration;
  const max = active ? Math.ceil(duration * actor.fps) : actor.frames - 1;
  const clock = active ? combat.time : take.time;
  const frame = active
    ? Math.min(max, clock >= duration ? max : Math.floor(clock * actor.fps + 1e-7))
    : boss.frame;
  const shown = clock >= duration ? duration : frame / actor.fps;
  const timeline = `${active?.id}/${frame}/${shown}`;
  if (lastTimeline !== timeline) {
    lastTimeline = timeline;
    const label = active ? '招式进度' : '动画进度';
    if (timelineLabel.textContent !== label) timelineLabel.textContent = label;
    if (Number(frameField.max) !== max) frameField.max = max;
    frameField.value = frame;
    time.value = `${shown.toFixed(2)} / ${duration.toFixed(2)} 秒`;
    frameField.setAttribute('aria-valuetext', `第 ${frame + 1} 帧，共 ${max + 1} 帧`);
  }
}

function render(now) {
  const seconds = Math.min(0.05, (now - lastRender) / 1000);
  lastRender = now;
  const transforming = boss.take.playing && !boss.take.clip.loop;
  boss.step(seconds);
  if (combat.auto && transforming && boss.take.time >= actor.duration) boss.selectPhase(boss.phase);
  scene.step(seconds);
  scene.render();
  syncControls();
  requestAnimationFrame(render);
}

requestAnimationFrame(render);
