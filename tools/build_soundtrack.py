"""Build a level-matched, cyclic three-song soundtrack. Requires FFmpeg on PATH.

Usage: python tools/build_soundtrack.py [ffmpeg-directory]
The original MP3s remain untouched in src/assets/.
"""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
BIN = Path(sys.argv[1]) if len(sys.argv) > 1 else None
FFMPEG = str(BIN / 'ffmpeg.exe') if BIN else 'ffmpeg'
tracks = [ROOT / 'src/assets' / name for name in ['music.mp3', 'music1.mp3', 'music2.mp3']]
fade = 1.5
# Match loudness first. Duplicate A at the end to render the C -> A transition;
# trim at the same sample in A at both ends for a continuous repeating cycle.
filters = [f'[{i}:a]loudnorm=I=-18:TP=-2:LRA=9,aresample=44100,'
    f'aformat=sample_fmts=fltp:channel_layouts=stereo[a{i}]' for i in range(3)]
filters += ['[a0]asplit=2[first][last]',
    f'[first][a1]acrossfade=d={fade}:c1=qsin:c2=qsin[ab]',
    f'[ab][a2]acrossfade=d={fade}:c1=qsin:c2=qsin[abc]',
    f'[abc][last]acrossfade=d={fade}:c1=qsin:c2=qsin[cycle]']
# MP3 containers can include encoder padding. Decode to measure exact sample
# lengths, rather than using their rounded container durations for the seam.
samples = []
for track in tracks:
    raw = subprocess.check_output([FFMPEG, '-v', 'error', '-i', str(track),
        '-f', 's16le', '-ac', '2', '-ar', '44100', '-'])
    samples.append(len(raw) // 4)
period = sum(samples) / 44100 - 3 * fade
filters += [f'[cycle]atrim=start={fade}:duration={period},asetpts=PTS-STARTPTS[out]']
output = ROOT / 'src/assets/soundtrack.mp3'
args = [FFMPEG, '-hide_banner', '-loglevel', 'error', '-y']
for track in tracks:
    args += ['-i', str(track)]
subprocess.run(args + ['-filter_complex', ';'.join(filters), '-map', '[out]',
    '-c:a', 'libmp3lame', '-b:a', '160k', '-map_metadata', '-1', str(output)], check=True)
print(f'Built {output.name}: {period:.2f}s, {fade}s equal-power crossfades (including last to first).')
