import { spawn, spawnSync } from 'node:child_process';
import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { VIDEO } from '../src/video/config.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const option = (name, fallback) => {
  const index = process.argv.indexOf('--' + name);
  return index < 0 ? fallback : process.argv[index + 1];
};
const fps = Number(option('fps', VIDEO.fps));
const width = Number(option('width', VIDEO.width));
const height = Number(option('height', VIDEO.height));
const duration = Number(option('duration', VIDEO.duration));
const name = option('name', 'christmas-tree-16x9');
if (![fps, width, height, duration].every((value) => Number.isFinite(value) && value > 0)) throw new Error('Invalid video settings');
const output = path.join(root, 'output', name);
await mkdir(output, { recursive: true });
const browserPath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!browserPath) throw new Error('Set CHROME_PATH to your installed Chrome or Edge executable');
const python = process.env.PYTHON || 'python';
const ffmpegResult = spawnSync(python, ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8', windowsHide: true });
const ffmpeg = process.env.FFMPEG_PATH || ffmpegResult.stdout?.trim();
if (!ffmpeg || !existsSync(ffmpeg)) throw new Error('Install imageio-ffmpeg with: python -m pip install imageio-ffmpeg');
let encoder;
let encoderDone;
let frameCount = 0;
let completed;
let failed;
const result = new Promise((resolve, reject) => { completed = resolve; failed = reject; });
const start = Date.now();
const progress = async (status) => writeFile(path.join(output, 'progress.json'), JSON.stringify({ status, frameCount, total: Math.round(duration * fps), elapsedSeconds: Math.round((Date.now() - start) / 1000) }, null, 2));
const collect = async (request) => {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 24 * 1024 * 1024) throw new Error('Render payload too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
};
const server = await createServer({
  root,
  configFile: path.join(root, 'vite.config.js'),
  server: { host: '127.0.0.1', port: 5197, strictPort: true },
  plugins: [{
    name: 'local-video-export',
    configureServer(vite) {
      vite.middlewares.use(async (request, response, next) => {
        if (!request.url?.startsWith('/__render/')) return next();
        try {
          const url = new URL(request.url, 'http://127.0.0.1');
          if (request.method !== 'POST') throw new Error('POST required');
          const body = await collect(request);
          if (url.pathname === '/__render/audio') {
            await writeFile(path.join(output, 'music.wav'), body);
            const log = createWriteStream(path.join(output, 'encoder.log'));
            encoder = spawn(ffmpeg, [
              '-hide_banner', '-loglevel', 'warning', '-y',
              '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(fps), '-i', 'pipe:0',
              '-i', path.join(output, 'music.wav'),
              '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18',
              '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-t', String(duration),
              '-movflags', '+faststart', '-metadata', 'comment=Based on Galaxy Christmas Tree by zwxll / Vvxxx1223',
              path.join(output, name + '.mp4'),
            ], { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] });
            encoder.stderr.pipe(log);
            encoderDone = new Promise((resolve, reject) => {
              encoder.on('error', reject);
              encoder.stdin.on('error', reject);
              encoder.on('exit', (code) => code === 0 ? resolve() : reject(new Error('FFmpeg exited: ' + code)));
            });
            encoderDone.catch(failed);
            await progress('rendering');
            console.log('Audio ready. Rendering ' + Math.round(duration * fps) + ' frames.');
          } else if (url.pathname === '/__render/frame') {
            const index = Number(url.searchParams.get('index'));
            if (!encoder || index !== frameCount) throw new Error('Unexpected frame index ' + index);
            if (!encoder.stdin.write(body)) await once(encoder.stdin, 'drain');
            const second = index / fps;
            if ([0.8, 1.8, 2.8, 6, 10, 17, 22].some((time) => Math.abs(second - time) < 0.5 / fps)) {
              await writeFile(path.join(output, 'frame-' + String(index).padStart(4, '0') + '.png'), body);
            }
            frameCount++;
            if (frameCount % Math.max(1, Math.round(fps)) === 0) {
              await progress('rendering');
              console.log('Frame ' + frameCount + '/' + Math.round(duration * fps) + ' (' + second.toFixed(1) + 's)');
            }
          } else if (url.pathname === '/__render/done') {
            if (frameCount !== Math.round(duration * fps)) throw new Error('Incomplete frame sequence');
            encoder.stdin.end();
            await encoderDone;
            await progress('complete');
            await writeFile(path.join(output, 'video.json'), JSON.stringify({ ...VIDEO, width, height, fps, duration, frames: frameCount, codec: 'H.264/AAC', source: 'https://github.com/zwxll/galaxy-christmas-tree' }, null, 2));
            completed();
          } else if (url.pathname === '/__render/error') {
            throw new Error(body.toString());
          } else throw new Error('Unknown render endpoint');
          response.writeHead(200); response.end('ok');
        } catch (error) {
          response.writeHead(500); response.end(String(error.stack || error));
          failed(error);
        }
      });
    },
  }],
});
await server.listen();
await progress('starting');
const profile = path.join(tmpdir(), 'christmas-render-' + Date.now());
const url = 'http://127.0.0.1:5197/video.html?export=1&width=' + width + '&height=' + height + '&fps=' + fps + '&duration=' + duration;
const browserLog = createWriteStream(path.join(output, 'renderer.log'));
const browser = spawn(browserPath, [
  '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--disable-background-networking', '--disable-component-update', '--disable-sync',
  '--hide-scrollbars', '--window-size=' + width + ',' + height,
  '--user-data-dir=' + profile,
  '--autoplay-policy=no-user-gesture-required',
  '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--enable-logging=stderr', url,
], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
browser.stderr.pipe(browserLog);
browser.on('error', failed);
const timeout = setTimeout(() => failed(new Error('Render timed out after 45 minutes')), 45 * 60 * 1000);
try {
  await result;
  console.log('Saved: ' + path.join(output, name + '.mp4'));
} catch (error) {
  await progress('failed');
  console.error(error);
  process.exitCode = 1;
} finally {
  clearTimeout(timeout);
  browser.kill();
  if (encoder && encoder.exitCode === null) encoder.kill();
  await server.close();
}
