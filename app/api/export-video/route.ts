import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const execFileAsync = promisify(execFile);

const MAX_VIDEO_BYTES = 80 * 1024 * 1024;
const MAX_OVERLAY_BYTES = 15 * 1024 * 1024;
const MAX_AUDIO_BYTES = 30 * 1024 * 1024;

interface ProbeInfo {
  durationSec: number;
  hasAudio: boolean;
}

async function probeVideo(filePath: string): Promise<ProbeInfo> {
  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      [
        '-v',
        'quiet',
        '-print_format',
        'json',
        '-show_format',
        '-show_streams',
        filePath,
      ],
      { timeout: 10_000, maxBuffer: 4 * 1024 * 1024 }
    );
    const parsed = JSON.parse(stdout) as {
      format?: { duration?: string };
      streams?: Array<{ codec_type?: string }>;
    };
    const rawDur = Number(parsed.format?.duration ?? 0);
    const hasAudio = Array.isArray(parsed.streams)
      ? parsed.streams.some((s) => s.codec_type === 'audio')
      : false;
    return {
      durationSec: Number.isFinite(rawDur) && rawDur > 0 ? rawDur : 0,
      hasAudio,
    };
  } catch {
    return { durationSec: 0, hasAudio: false };
  }
}

async function hasFfmpegBinary(): Promise<boolean> {
  try {
    await execFileAsync('ffmpeg', ['-version'], { timeout: 4_000 });
    return true;
  } catch {
    return false;
  }
}

function runFfmpeg(args: string[], timeoutMs = 120_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    const timer = setTimeout(() => {
      proc.kill('SIGKILL');
      reject(new Error('Proses ffmpeg melebihi batas waktu.'));
    }, timeoutMs);

    proc.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length < 4000) {
        stderr += chunk.toString('utf8');
      }
    });

    proc.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    proc.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`ffmpeg gagal (kode ${code}): ${stderr.slice(-500)}`));
      }
    });
  });
}

function safeExt(filename: string, fallback: string): string {
  const ext = path.extname(filename).toLowerCase().replace(/[^a-z0-9.]/g, '');
  if (/^\.[a-z0-9]{2,5}$/.test(ext)) return ext;
  return fallback;
}

export async function POST(req: NextRequest) {
  if (!(await hasFfmpegBinary())) {
    return NextResponse.json(
      { error: 'Server tidak memiliki ffmpeg untuk komposisi cepat.' },
      { status: 501 }
    );
  }

  let workDir = '';
  try {
    const form = await req.formData();
    const videoEntry = form.get('video');
    const overlayEntry = form.get('overlay');
    const audioEntry = form.get('audio');

    if (!(videoEntry instanceof File) || !(overlayEntry instanceof File)) {
      return NextResponse.json(
        { error: 'File video latar dan overlay tidak lengkap.' },
        { status: 400 }
      );
    }

    if (videoEntry.size === 0 || videoEntry.size > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran video latar harus antara 1 byte hingga 80 MB.' },
        { status: 413 }
      );
    }
    if (overlayEntry.size === 0 || overlayEntry.size > MAX_OVERLAY_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran gambar overlay tidak valid.' },
        { status: 413 }
      );
    }

    const hasCustomAudioFile = audioEntry instanceof File && audioEntry.size > 0;
    if (hasCustomAudioFile && audioEntry.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran file audio terlalu besar (maks 30 MB).' },
        { status: 413 }
      );
    }

    const rawDuration = Number(form.get('durationSec') ?? 15);
    const durationSec = Number.isFinite(rawDuration)
      ? Math.max(4, Math.min(60, rawDuration))
      : 15;

    const resolution = String(form.get('resolution') ?? '1080p');
    const targetW = resolution === '720p' ? 720 : 1080;
    const targetH = resolution === '720p' ? 1280 : 1920;

    const audioMode = String(form.get('audioMode') ?? 'mute');
    const rawVol = Number(form.get('audioVolume') ?? 0.45);
    const audioVolume = Number.isFinite(rawVol) ? Math.max(0, Math.min(1, rawVol)) : 0.45;
    const showProgressBar = String(form.get('showProgressBar') ?? '0') === '1';
    const rawColor = String(form.get('progressColor') ?? '#F6DC2E');
    const progressColor = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : '#F6DC2E';

    workDir = path.join(os.tmpdir(), `naskahreels-${randomUUID()}`);
    await mkdir(workDir, { recursive: true });

    const videoPath = path.join(workDir, `input${safeExt(videoEntry.name, '.mp4')}`);
    const overlayPath = path.join(workDir, 'overlay.png');
    const outputPath = path.join(workDir, 'output.mp4');

    const [videoBuf, overlayBuf] = await Promise.all([
      videoEntry.arrayBuffer().then((ab) => Buffer.from(ab)),
      overlayEntry.arrayBuffer().then((ab) => Buffer.from(ab)),
    ]);

    await Promise.all([
      writeFile(videoPath, videoBuf),
      writeFile(overlayPath, overlayBuf),
    ]);

    let audioPath: string | null = null;
    if (hasCustomAudioFile && audioEntry instanceof File) {
      audioPath = path.join(workDir, `audio${safeExt(audioEntry.name, '.wav')}`);
      const audioBuf = Buffer.from(await audioEntry.arrayBuffer());
      await writeFile(audioPath, audioBuf);
    }

    const probe = await probeVideo(videoPath);
    const needsLoop = probe.durationSec === 0 || probe.durationSec + 0.05 < durationSec;

    const args: string[] = ['-y'];

    // Input 0: original background video at exact native speed (loop only if shorter than target)
    args.push('-fflags', '+genpts');
    if (needsLoop) {
      args.push('-stream_loop', '-1');
    }
    args.push('-i', videoPath);

    // Input 1: crisp transparent PNG overlay rendered with real browser fonts
    args.push('-loop', '1', '-i', overlayPath);

    // Input 2 (optional): ambient WAV or user-uploaded audio track
    const useExternalAudio =
      Boolean(audioPath) && (audioMode === 'upload' || audioMode === 'ambient');
    if (useExternalAudio && audioPath) {
      args.push('-stream_loop', '-1', '-i', audioPath);
    }

    const baseVideoFilter =
      `[0:v]setpts=PTS-STARTPTS,scale=${targetW}:${targetH}:force_original_aspect_ratio=increase,` +
      `crop=${targetW}:${targetH},setsar=1,fps=30,format=yuv420p[bg];` +
      `[1:v]scale=${targetW}:${targetH},format=rgba[ov];`;

    const videoFilter = showProgressBar
      ? baseVideoFilter +
        `[bg][ov]overlay=0:0:shortest=1,drawbox=x=0:y=ih-8:w=iw:h=8:color=white@0.2:t=fill[vpre];` +
        `color=c=${progressColor}:s=${targetW}x8:r=30:d=${durationSec.toFixed(3)}[bar];` +
        `[vpre][bar]overlay=x='-w+w*min(1,t/${durationSec.toFixed(3)})':y=H-8:shortest=1,format=yuv420p[vout]`
      : baseVideoFilter + `[bg][ov]overlay=0:0:shortest=1,format=yuv420p[vout]`;

    const useVideoAudio = audioMode === 'video' && probe.hasAudio;
    let filterComplex = videoFilter;
    let hasAudioOut = false;

    if (useExternalAudio) {
      const vol = audioMode === 'ambient' ? '1.0' : audioVolume.toFixed(3);
      filterComplex += `;[2:a]asetpts=PTS-STARTPTS,volume=${vol},aresample=44100[aout]`;
      hasAudioOut = true;
    } else if (useVideoAudio) {
      filterComplex += `;[0:a]asetpts=PTS-STARTPTS,volume=${audioVolume.toFixed(3)},aresample=44100[aout]`;
      hasAudioOut = true;
    }

    args.push('-filter_complex', filterComplex);
    args.push('-map', '[vout]');
    if (hasAudioOut) {
      args.push('-map', '[aout]', '-c:a', 'aac', '-b:a', '160k', '-ac', '2');
    } else {
      args.push('-an');
    }

    args.push(
      '-t',
      durationSec.toFixed(3),
      '-r',
      '30',
      '-vsync',
      'cfr',
      '-c:v',
      'libx264',
      '-profile:v',
      'main',
      '-level',
      '4.0',
      '-preset',
      'veryfast',
      '-crf',
      '21',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      outputPath
    );

    await runFfmpeg(args);

    const outBuf = await readFile(outputPath);
    return new NextResponse(new Uint8Array(outBuf), {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Cache-Control': 'no-store',
        'X-Export-Engine': 'ffmpeg',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal memproses video di server.';
    return NextResponse.json({ error: msg }, { status: 500 });
  } finally {
    if (workDir) {
      await rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
