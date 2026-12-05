// An original, royalty-free background track synthesised from scratch, so the
// videos carry no third-party music. Writes a stereo WAV of the given length.
const fs = require("node:fs");

const RATE = 44100;
const BPM = 104;
const BEAT = 60 / BPM;
const note = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
// C - G - Am - F, one bar each.
const CHORDS = [
  [60, 64, 67, 71],
  [55, 59, 62, 69],
  [57, 60, 64, 67],
  [53, 57, 60, 64],
];
const ARP = [0, 2, 1, 3, 2, 1, 3, 2];

function writeMusic(file, seconds) {
  const length = Math.ceil(seconds * RATE);
  const left = new Float32Array(length);
  const right = new Float32Array(length);

  const add = (start, duration, sample, pan = 0) => {
    const from = Math.max(0, Math.floor(start * RATE));
    const to = Math.min(length, Math.floor((start + duration) * RATE));
    for (let i = from; i < to; i++) {
      const t = i / RATE - start;
      const v = sample(t);
      left[i] += v * (1 - pan) * 0.5;
      right[i] += v * (1 + pan) * 0.5;
    }
  };

  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const bar = BEAT * 4;
  const bars = Math.ceil(seconds / bar);

  for (let b = 0; b < bars; b++) {
    const start = b * bar;
    const chord = CHORDS[b % CHORDS.length];
    const full = b >= 2; // drums and bass join after two bars

    // warm pad
    chord.forEach((midi, n) => {
      for (const detune of [-0.09, 0.09]) {
        const f = note(midi + detune);
        add(start, bar + 0.4, (t) => {
          const env = Math.min(1, t / 0.5) * Math.min(1, (bar + 0.4 - t) / 0.45);
          return (Math.sin(2 * Math.PI * f * t) + 0.22 * Math.sin(4 * Math.PI * f * t)) * env * 0.05;
        }, detune * 6 + (n - 1.5) * 0.15);
      }
    });

    // plucked arpeggio in eighth notes
    ARP.forEach((step, i) => {
      const f = note(chord[step] + 12);
      const at = start + i * (BEAT / 2);
      for (const [delay, gain, pan] of [[0, 0.13, -0.35], [BEAT * 0.75, 0.045, 0.45]]) {
        add(at + delay, 0.5, (t) => Math.min(1, t / 0.004) * Math.exp(-t * 9) * (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t) * Math.exp(-t * 8)) * gain, pan);
      }
    });

    if (!full) continue;

    // bass on the chord root
    const root = note(chord[0] - 24);
    for (const [beat, hold] of [[0, 1.4], [1.5, 0.45], [2, 1.4], [3.5, 0.45]]) {
      add(start + beat * BEAT, hold * BEAT, (t) => Math.min(1, t / 0.012) * Math.exp(-t * 2.2) * Math.sin(2 * Math.PI * root * t + 0.3 * Math.sin(2 * Math.PI * root * 2 * t)) * 0.2);
    }
    // soft kick, clap and shaker
    for (let beat = 0; beat < 4; beat++) {
      add(start + beat * BEAT, 0.28, (t) => Math.sin(2 * Math.PI * (48 * t + 3.2 * (1 - Math.exp(-t * 34)))) * Math.exp(-t * 15) * 0.34);
      if (beat % 2 === 1) {
        let last = 0;
        add(start + beat * BEAT, 0.16, (t) => {
          const n = noise();
          const high = n - last;
          last = n;
          return high * Math.exp(-t * 30) * 0.07;
        });
      }
      for (const half of [0.5]) {
        let last = 0;
        add(start + (beat + half) * BEAT, 0.07, (t) => {
          const n = noise();
          const high = n - last;
          last = n;
          return high * Math.exp(-t * 70) * 0.055;
        }, 0.5);
      }
    }
  }

  let peak = 0;
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  const gain = 0.85 / (peak || 1);

  const data = Buffer.alloc(44 + length * 4);
  data.write("RIFF", 0);
  data.writeUInt32LE(36 + length * 4, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(2, 22);
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 4, 28);
  data.writeUInt16LE(4, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(length * 4, 40);
  for (let i = 0; i < length; i++) {
    data.writeInt16LE(Math.round(left[i] * gain * 32767), 44 + i * 4);
    data.writeInt16LE(Math.round(right[i] * gain * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, data);
  return file;
}

module.exports = { writeMusic };
