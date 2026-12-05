// Puts recordings, headlines, cards and music together with ffmpeg.
const { execFileSync } = require("node:child_process");

const ffmpeg = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: ["ignore", "inherit", "inherit"] });

const FADE = 0.45;

/**
 * One recorded scene on its backdrop: sped up to fit `limit`, gently zooming
 * toward `focus`, with headlines that fade in and out.
 */
function scene({ clip, backdrop, mask, box, canvas, limit, focus = [0.5, 0.4], zoom = 1.07, zoomFrom = 1, headlines, file }) {
  const speed = Math.min(1.9, Math.max(1, clip.seconds / limit));
  const seconds = Math.floor((clip.seconds / speed) * 30) / 30;
  const frames = Math.round(seconds * 30);
  const inputs = ["-i", clip.file, "-loop", "1", "-framerate", "30", "-t", String(seconds), "-i", backdrop, "-loop", "1", "-framerate", "30", "-t", String(seconds), "-i", mask];
  headlines.forEach((h) => inputs.push("-loop", "1", "-framerate", "30", "-t", String(seconds), "-i", h.file));

  const ease = `(0.5-0.5*cos(PI*min(on/${frames}\\,1)))`;
  const filters = [
    `[0:v]setpts=PTS/${speed.toFixed(4)},fps=30,scale=${box.w * 2}:${box.h * 2}:flags=lanczos,` +
      `zoompan=z='${zoomFrom.toFixed(3)}+${(zoom - zoomFrom).toFixed(3)}*${ease}':x='(iw-iw/zoom)*${focus[0]}':y='(ih-ih/zoom)*${focus[1]}':d=1:s=${box.w}x${box.h}:fps=30,format=rgba[screen]`,
    `[2:v]scale=${box.w}:${box.h},format=gray[shape]`,
    `[screen][shape]alphamerge[rounded]`,
    `[1:v]scale=${canvas[0]}:${canvas[1]},format=rgba[bg]`,
    `[bg][rounded]overlay=${box.x}:${box.y}:shortest=1[v0]`,
  ];
  headlines.forEach((h, i) => {
    // Headlines stay clear of the transitions, so two never show on top of each other.
    const from = h.from === 0 ? FADE * 0.8 : h.from * seconds;
    const to = h.to === 1 ? seconds - FADE * 0.9 : h.to * seconds;
    filters.push(`[${3 + i}:v]format=rgba,fade=t=in:st=${from.toFixed(2)}:d=0.35:alpha=1,fade=t=out:st=${(to - 0.3).toFixed(2)}:d=0.3:alpha=1[h${i}]`);
    filters.push(`[v${i}][h${i}]overlay=x=0:y='28*max(0\\,1-(t-${from.toFixed(2)})/0.45)':enable='between(t\\,${from.toFixed(2)}\\,${to.toFixed(2)})'[v${i + 1}]`);
  });
  filters.push(`[v${headlines.length}]format=yuv420p[out]`);

  ffmpeg([...inputs, "-filter_complex", filters.join(";"), "-map", "[out]", "-frames:v", String(frames), "-r", "30", "-c:v", "libx264", "-preset", "fast", "-crf", "15", "-video_track_timescale", "30000", file]);
  return { file, seconds: frames / 30 };
}

/** Length of the joined film, accounting for the overlapping transitions. */
const totalLength = (parts) => parts.reduce((sum, p) => sum + p.seconds, 0) - FADE * (parts.length - 1);

/** Joins the segments with transitions and lays the music underneath. */
function join(parts, music, file) {
  const inputs = parts.flatMap((p) => ["-i", p.file]);
  const filters = [];
  let label = "[0:v]";
  let offset = 0;
  const styles = ["fade", "smoothleft", "fade", "smoothup", "fade"];
  for (let i = 1; i < parts.length; i++) {
    offset += parts[i - 1].seconds - FADE;
    filters.push(`${label}[${i}:v]xfade=transition=${styles[i % styles.length]}:duration=${FADE}:offset=${offset.toFixed(3)}[x${i}]`);
    label = `[x${i}]`;
  }
  const length = totalLength(parts);
  filters.push(`${label}fade=t=in:st=0:d=0.3,scale=out_range=limited,format=yuv420p[v]`);
  filters.push(`[${parts.length}:a]atrim=0:${length.toFixed(3)},loudnorm=I=-17:TP=-1.5:LRA=9,afade=t=in:st=0:d=0.8,afade=t=out:st=${(length - 2.2).toFixed(2)}:d=2.2,aresample=48000[a]`);
  ffmpeg([...inputs, "-i", music, "-filter_complex", filters.join(";"), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-profile:v", "high", "-pix_fmt", "yuv420p", "-color_range", "tv", "-r", "30", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-t", length.toFixed(3), file]);
  return length;
}

module.exports = { scene, join, totalLength };
