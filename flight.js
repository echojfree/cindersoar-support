"use strict";
const el = selector => document.querySelector(selector);
const skies = Array.from(document.querySelectorAll('.sky img'));
const choices = Array.from(document.querySelectorAll('.choices button'));
choices.forEach((button, index) => {
  button.addEventListener('click', () => {
    choices.forEach((tab, i) => tab.setAttribute('aria-pressed', i === index ? 'true' : 'false'));
    skies.forEach((image, i) => image.classList.toggle('active', i === index));
    el('#hook').textContent = button.dataset.line;
  });
});
const movie = el('video');
const modal = el('dialog');
el('#watch').onclick = () => {
  modal.showModal();
  movie.play().catch(() => {});
};
el('#close').onclick = () => modal.close();
modal.addEventListener('close', () => movie.pause());
modal.addEventListener('click', e => { if (e.target === modal) modal.close() });

// A standalone timing exercise. Nothing is stored, even locally.
const pulse = el('#pulse');
const words = pulse.dataset;
const prompt = el('#pulse span');
const feedback = el('#feedback');
const signal = el('#signal');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const gold = '#ffdf83';
const red = '#fc6858';
const green = '#83ffdc';
const startLabel = feedback.textContent;
let frame = 0;
let input = null;
let began = 0;
let aim = 0;
let glowing = false;
const lead = 130;
const grace = 254;

function draw(ms) {
  const t = Math.min(1.25, ms / aim);
  const lit = ms >= aim - lead;
  signal.setAttribute('r', calm.matches || lit ? 58 : 94 - 36 * t);
  signal.setAttribute('stroke', lit ? gold : red);
  if (lit !== glowing) {
    prompt.textContent = lit ? words.aim : words.start;
    glowing = lit;
  }
}
function animate() {
  if (input === null) return;
  const ms = performance.now() - began;
  draw(ms);
  if (ms > aim + grace) end(input, false);
  else frame = requestAnimationFrame(animate);
}
function begin(key) {
  if (input !== null) return;
  began = performance.now();
  aim = 1030 + Math.random() * 540;
  input = key;
  glowing = false;
  prompt.textContent = words.start;
  feedback.textContent = startLabel;
  animate();
}
function end(key, canceled) {
  if (input === null || input !== key) return;
  const elapsed = performance.now() - began;
  input = null;
  cancelAnimationFrame(frame);
  const ok = !canceled && elapsed >= aim - lead && elapsed <= aim + grace;
  feedback.textContent = canceled ? startLabel : ok ? words.good : elapsed < aim ? words.early : words.late;
  signal.setAttribute('stroke', ok ? green : red);
  signal.setAttribute('r', ok ? '58' : '92');
  prompt.textContent = canceled ? words.begin : words.retry;
}
signal.setAttribute('r', '92');
pulse.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  pulse.setPointerCapture(e.pointerId);
  begin(e.pointerId);
});
pulse.addEventListener('pointerup', e => end(e.pointerId, false));
pulse.addEventListener('pointercancel', e => end(e.pointerId, true));
pulse.addEventListener('lostpointercapture', e => end(e.pointerId, true));
pulse.addEventListener('contextmenu', e => e.preventDefault());
pulse.addEventListener('keydown', e => {
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (!e.repeat) begin(e.key);
  }
});
pulse.addEventListener('keyup', e => end(e.key, false));
pulse.addEventListener('blur', () => end(input, true));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    end(input, true);
    movie.pause();
  }
});
