import '@fontsource/great-vibes/latin-400.css';
import '@fontsource/long-cang';
import * as THREE from 'three';
import { Experience } from '../scene/Experience.js';
import { SoundEngine } from '../audio/SoundEngine.js';
import { CHRISTMAS_TRACKS } from '../config/tracks.js';
import { HangingFrames } from './HangingFrames.js';
import { VIDEO } from './config.js';
import { enterFullscreen, exitFullscreen, getFullscreenElement, isFullscreenSupported } from '../ui/MobileLandscape.js';

const query = new URLSearchParams(location.search);
const exporting = import.meta.env.DEV && query.has('export');
document.body.classList.toggle('exporting', exporting);
const stage = document.getElementById('stage');
const compact = matchMedia('(pointer: coarse)').matches;
let width = exporting ? Number(query.get('width')) || VIDEO.width : 1280;
let height = exporting ? Number(query.get('height')) || VIDEO.height : 720;
const fps = Number(query.get('fps')) || VIDEO.fps;
const duration = Number(query.get('duration')) || VIDEO.duration;
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const source = document.getElementById('source');
const film = document.getElementById('film');
film.width = width;
film.height = height;
const ctx = film.getContext('2d', { alpha: false });
let seed = 251225;
Math.random = () => {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return (seed >>> 0) / 4294967296;
};
const experience = new Experience(source, { autoStart: false, quality: exporting ? 'high' : compact ? 'low' : 'medium' });
window.removeEventListener('resize', experience._onResize);
experience.mobile = false;
experience.setTheme(VIDEO.theme);
experience._lerpTheme(10);
experience.autoRotate = false;
experience.treeParticles.prepareCountdown();
experience.renderer.setSize(width, height, false);
experience.renderW = width;
experience.renderH = height;
experience._rebuildTargets(width, height);
experience.camera.aspect = width / height;
experience.camera.updateProjectionMatrix();
experience.compositeMat.uniforms.u_aspect.value = width / height;
experience.compositeMat.uniforms.u_bloomStrength.value = 0.40;
const ornaments = new HangingFrames(experience.renderer, { count: VIDEO.frameCount, photos: VIDEO.photos });
experience.photoScene.add(ornaments.group);
experience.photoWall.shouldRender = () => true;
function resizePlayer() {
  width = Math.max(320, Math.round(Math.min(compact ? 1280 : 1600, stage.clientWidth * Math.min(devicePixelRatio || 1, 1.5)) / 2) * 2);
  height = Math.round(width * 9 / 16);
  film.width = width;
  film.height = height;
  experience.renderer.setSize(width, height, false);
  experience.renderW = width;
  experience.renderH = height;
  experience._rebuildTargets(width, height);
  experience.camera.aspect = width / height;
  experience.camera.updateProjectionMatrix();
  experience.compositeMat.uniforms.u_aspect.value = width / height;
}
if (!exporting) {
  resizePlayer();
  new ResizeObserver(resizePlayer).observe(stage);
}
await Promise.all(ornaments.ready);
await document.fonts.load('400 72px "Great Vibes"');
await document.fonts.load('400 48px "Long Cang"', VIDEO.blessing.join(''));

function drawTypography(time) {
  ctx.save();
  ctx.scale(width / 1920, width / 1920);
  ctx.globalAlpha = smooth(0.2, 1.1, time);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = '#b48be8';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#f7f0ff';
  ctx.font = '400 75px "Great Vibes"';
  ctx.fillText(VIDEO.greeting, 145, 171);
  ctx.globalAlpha = smooth(4.6, 6.1, time) * 0.96;
  ctx.shadowColor = '#9a62d4';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '400 49px "Long Cang"';
  ctx.fillText(VIDEO.blessing[0], 152, 235);
  ctx.font = '400 46px "Long Cang"';
  ctx.fillText(VIDEO.blessing[1], 152, 294);
  ctx.globalAlpha = 0.44 * smooth(5, 7, time);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#c8d6e7';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('Galaxy Christmas Tree · zwxll / Vvxxx1223', 1860, 1035);
  ctx.restore();
}

let previous = -1 / fps;
let viewYaw = 0;
let viewPitch = 0;
let viewZoom = 1;
function render(time) {
  const dt = Math.max(0, Math.min(0.08, time - previous));
  previous = time;
  const reveal = smooth(VIDEO.countdownEnd, VIDEO.treeRevealEnd, time);
  let countdown = -1;
  if (time < VIDEO.countdownEnd) {
    const phase = Math.max(0, time - VIDEO.countdownStart);
    countdown = phase < 1 ? 0.70 + phase * 0.299 : Math.min(2.999, phase);
  } else if (time < VIDEO.treeRevealEnd) countdown = 2.999;
  const camera = experience.camera;
  const yaw = -Math.PI / 2 + smooth(4, 23, time) * 0.16 + viewYaw;
  const pitch = 0.15 + viewPitch;
  const distance = (17.25 - smooth(6, 22, time) * 0.65) * viewZoom;
  const targetY = 4.85;
  camera.position.set(distance * Math.cos(pitch) * Math.cos(yaw), targetY + distance * Math.sin(pitch), distance * Math.cos(pitch) * Math.sin(yaw));
  camera.lookAt(0, targetY, 0);
  camera.updateMatrixWorld();
  const pixelScale = height * 0.5 / Math.tan(47 * Math.PI / 360);
  experience.elapsed = time;
  experience.introProgress = 1;
  experience.introCompleted = true;
  experience.treeParticles.update(dt, time, pixelScale, 0, 1, countdown, reveal);
  experience.treeParticles.uniforms.u_videoCountdown.value = true;
  experience.ribbonMesh.update(time, 1 - reveal, experience.lerpState.ribbonColor, 1);
  experience.sparkBurst.update(dt, pixelScale);
  for (const star of experience.shootingStars) star.update(dt, camera, time > 5 ? 1 : 0, experience.lerpState.ribbonColor);
  experience.compositeMat.uniforms.u_time.value = time;
  ornaments.update(time, camera, time - VIDEO.framesStart);
  experience._renderFrame(false);
  ctx.globalAlpha = 1;
  ctx.drawImage(source, 0, 0, width, height);
  drawTypography(time);
  const fade = smooth(0, 0.42, time) * (exporting ? 1 - smooth(duration - 0.8, duration, time) : 1);
  if (fade < 1) {
    ctx.fillStyle = 'rgba(2,4,9,' + (1 - fade) + ')';
    ctx.fillRect(0, 0, width, height);
  }
}

function wav(buffer) {
  const channels = buffer.numberOfChannels;
  const count = buffer.length;
  const data = new ArrayBuffer(44 + count * channels * 2);
  const view = new DataView(data);
  const word = (offset, value) => [...value].forEach((ch, i) => view.setUint8(offset + i, ch.charCodeAt(0)));
  word(0, 'RIFF'); view.setUint32(4, data.byteLength - 8, true); word(8, 'WAVE'); word(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); word(36, 'data');
  view.setUint32(40, count * channels * 2, true);
  const samples = Array.from({ length: channels }, (_, channel) => buffer.getChannelData(channel));
  for (let i = 0; i < count; i++) for (let channel = 0; channel < channels; channel++) {
    const fade = Math.min(1, i / (buffer.sampleRate * 0.3), (count - i) / (buffer.sampleRate * 1.1));
    const value = Math.max(-1, Math.min(1, samples[channel][i] * fade));
    view.setInt16(44 + (i * channels + channel) * 2, value * 32767, true);
  }
  return data;
}

async function renderAudio() {
  const audio = new OfflineAudioContext(2, Math.ceil(duration * 48000), 48000);
  const sound = new SoundEngine({ deferStart: true });
  sound._getAudioContextCtor = () => function () { return audio; };
  sound.ensureAudio();
  sound.masterGain.gain.value = 0.60;
  const track = CHRISTMAS_TRACKS[1];
  const beat = track.tempoMs / 1000;
  const start = 3.45;
  for (let step = 0; start + step * beat < duration; step++) {
    const time = start + step * beat;
    const frequency = track.melody[step % track.melody.length];
    if (frequency) sound.playBellNote(frequency, beat * 2.3, 0.13, time);
    if (step % 8 === 0) {
      const bar = Math.floor(step / 8) % track.chords.length;
      for (const tone of track.chords[bar]) sound.playBellNote(tone, beat * 8, 0.024, time);
      sound.playBellNote(track.bass[bar], beat * 6, 0.05, time);
    }
  }
  [659.25, 783.99, 987.77, 1318.51].forEach((frequency, index) => {
    sound.playBellNote(frequency, index === 3 ? 2.1 : 0.65, 0.17, VIDEO.countdownStart + index, sound.sfxGain);
  });
  return wav(await audio.startRendering());
}

async function send(path, body, contentType) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': contentType }, body });
  if (!response.ok) throw new Error(await response.text());
}

try {
  if (exporting) {
    await send('/__render/audio', await renderAudio(), 'audio/wav');
    const total = Math.round(duration * fps);
    for (let index = 0; index < total; index++) {
      render(index / fps);
      const frame = await new Promise((resolve) => film.toBlob(resolve, 'image/png'));
      if (!frame) throw new Error('Failed to encode video frame ' + index);
      await send('/__render/frame?index=' + index, frame, 'image/png');
    }
    await send('/__render/done', JSON.stringify({ width, height, fps, duration }), 'application/json');
  } else {
    const sound = new SoundEngine({ deferStart: true });
    sound.currentTrackIdx = 1;
    const soundButton = document.getElementById('player-sound');
    sound.setOnChange((playing) => {
      soundButton.textContent = playing ? '关闭音乐' : '开启音乐';
      soundButton.setAttribute('aria-pressed', String(playing));
    });
    soundButton.addEventListener('click', () => sound.toggle());
    const fullscreenButton = document.getElementById('player-fullscreen');
    const syncFullscreenButton = () => {
      const active = Boolean(getFullscreenElement());
      fullscreenButton.textContent = active ? '退出全屏' : '全屏播放';
      fullscreenButton.setAttribute('aria-pressed', String(active));
    };
    const toggleFullscreen = async () => {
      if (!isFullscreenSupported()) return;
      if (getFullscreenElement()) await exitFullscreen();
      else await enterFullscreen();
      syncFullscreenButton();
    };
    if (isFullscreenSupported()) {
      fullscreenButton.addEventListener('click', toggleFullscreen);
      document.addEventListener('fullscreenchange', syncFullscreenButton);
      document.addEventListener('webkitfullscreenchange', syncFullscreenButton);
      window.addEventListener('keydown', (event) => {
        if (event.key.toLowerCase() !== 'f' || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
        event.preventDefault();
        toggleFullscreen();
      });
      syncFullscreenButton();
    } else {
      fullscreenButton.disabled = true;
      fullscreenButton.textContent = '全屏不可用';
      fullscreenButton.title = '当前浏览器不支持网页全屏，可使用浏览器菜单进入全屏';
    }
    document.addEventListener('visibilitychange', () => {
      if (sound.ctx) sound.setPageHidden(document.hidden);
    });
    let start = performance.now();
    document.getElementById('player-replay').addEventListener('click', () => {
      start = performance.now();
      previous = -1 / fps;
      viewYaw = viewPitch = 0;
      viewZoom = 1;
    });
    let pointer = null;
    film.addEventListener('pointerdown', (event) => {
      pointer = { x: event.clientX, y: event.clientY, id: event.pointerId };
      film.setPointerCapture(event.pointerId);
    });
    film.addEventListener('pointermove', (event) => {
      if (!pointer || pointer.id !== event.pointerId) return;
      viewYaw -= (event.clientX - pointer.x) * 0.006;
      viewPitch = THREE.MathUtils.clamp(viewPitch + (event.clientY - pointer.y) * 0.003, -0.28, 0.38);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      film.addEventListener(name, () => { pointer = null; });
    }
    film.addEventListener('wheel', (event) => {
      event.preventDefault();
      viewZoom = THREE.MathUtils.clamp(viewZoom * Math.exp(event.deltaY * 0.001), 0.7, 1.5);
    }, { passive: false });
    const message = document.getElementById('player-message');
    const tick = () => {
      render((performance.now() - start) / 1000);
      message.hidden = true;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
} catch (error) {
  console.error(error);
  if (exporting) await send('/__render/error', String(error.stack || error), 'text/plain');
}
