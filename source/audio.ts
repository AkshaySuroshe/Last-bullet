/// <reference types="vite/client" />
import score from "./combat.mp3?inline";
const music = new Audio(score);
music.loop = true;
music.preload = "auto";
export let musicVolume = 0.53;
export function setMusic(v: number) {
  musicVolume = v;
  music.volume = v;
}
setMusic(musicVolume);
export function soundtrack(active: boolean, restart = false) {
  if (restart) music.currentTime = 0;
  if (active) void music.play().catch(() => {});
  else music.pause();
}
let ac: AudioContext, noise: AudioBuffer;
export let volume = 0.48;
export function setVolume(v: number) {
  volume = v;
}
export function unlock() {
  if (!ac) {
    ac = new AudioContext();
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    let a = noise.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") void ac.resume();
}
export function sound(id: string) {
  if (!ac || !volume) return;
  function voice(hz: number, end: number, t: number, level: number, delay = 0) {
    let a = ac.currentTime + delay,
      g = ac.createGain();
    g.gain.setValueAtTime(level * volume, a);
    g.gain.exponentialRampToValueAtTime(0.0001, a + t);
    g.connect(ac.destination);
    if (hz) {
      let o = ac.createOscillator();
      o.frequency.setValueAtTime(hz, a);
      o.frequency.exponentialRampToValueAtTime(end, a + t);
      o.connect(g);
      o.start(a);
      o.stop(a + t);
    } else {
      let o = ac.createBufferSource(),
        f = ac.createBiquadFilter();
      o.buffer = noise;
      f.frequency.value = end;
      o.connect(f);
      f.connect(g);
      o.start(a);
      o.stop(a + t);
    }
  }
  if (id === "gem") {
    voice(950, 1680, 0.18, 0.19);
    voice(1900, 2500, 0.19, 0.1, 0.04);
  } else if (id === "alarm") {
    voice(640, 450, 0.17, 0.23);
  } else if (id === "relay") {
    voice(105, 35, 0.45, 0.6);
    voice(320, 1280, 0.32, 0.29);
    voice(1600, 1600, 0.51, 0.14, 0.12);
  } else if (id === "fire" || id === "boom" || id === "hurt") {
    voice(180, 31, 0.48, 0.82);
    voice(0, id === "fire" ? 7100 : 1450, id === "boom" ? 0.96 : 0.41, 0.69);
  } else if (id === "hit" || id === "bank" || id === "zap") {
    voice(0, 4900, 0.16, 0.32);
    voice(id === "bank" ? 1800 : 800, 340, 0.21, 0.21);
    voice(3140, 1880, 0.19, 0.09);
  } else if (id === "perfect" || id === "pickup") {
    voice(440, 880, 0.35, 0.32);
    voice(1320, 1320, 0.55, 0.24, 0.07);
    voice(1760, 1760, 0.6, 0.16, 0.13);
  } else if (id === "dash") voice(0, 1800, 0.34, 0.38);
  else if (id === "recall") voice(390, 1520, 0.42, 0.17);
  else if (id === "ui") voice(690, 530, 0.1, 0.18);
  else voice(240, 60, 0.43, 0.23);
}
