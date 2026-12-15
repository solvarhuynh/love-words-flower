"""Render a deterministic 25-second README film from the local Vite server.

Requires Python Playwright, installed Microsoft Edge, FFmpeg and a running
`npm run dev`. Usage: python tools/render_demo.py [ffmpeg-directory]
Temporary frames are streamed to FFmpeg; only public/demo.mp4 is retained.
"""
from pathlib import Path
import subprocess
import sys
import tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FFMPEG = str(Path(sys.argv[1]) / 'ffmpeg.exe') if len(sys.argv) > 1 else 'ffmpeg'
FPS, SECONDS = 24, 25
output = ROOT / 'public/demo.mp4'
output.parent.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(prefix='flower-demo-') as temp:
    silent = Path(temp) / 'silent.mp4'
    encoder = subprocess.Popen([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
        '-f', 'image2pipe', '-framerate', str(FPS), '-vcodec', 'mjpeg', '-i', '-',
        '-vf', 'scale=800:-2', '-c:v', 'libx264', '-preset', 'fast', '-crf', '26',
        '-maxrate', '2400k', '-bufsize', '4800k', '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart', str(silent)], stdin=subprocess.PIPE)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel='msedge', headless=True)
            page = browser.new_page(viewport={'width': 960, 'height': 676}, device_scale_factor=1)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto('http://127.0.0.1:5175/?seek=0&pause', wait_until='networkidle')
            page.wait_for_function('document.fonts.size >= 30')
            page.evaluate('''async () => {
                const url = performance.getEntriesByType('resource').map(r => r.name)
                    .find(u => u.includes('/gsap.js'));
                const {gsap} = await import(url);
                const {DURATION} = await import('/src/animations/growthTimeline.js');
                window.demoDuration = DURATION;
                window.demoTimeline = gsap.globalTimeline.getChildren()
                    .find(t => Math.abs(t.duration() - DURATION) < 0.01);
                if (!window.demoTimeline) throw new Error('Flower timeline not ready');
                const fiberUrl = performance.getEntriesByType('resource').map(r => r.name)
                    .find(u => u.includes('/@react-three_fiber.js'));
                const {_roots} = await import(fiberUrl);
                const state = _roots.get(document.querySelector('canvas')).store.getState();
                state.scene.traverse(o => {
                    if (o.geometry?.isInstancedBufferGeometry) window.demoUniforms = o.material.uniforms;
                });
                document.querySelector('.playback-controls').style.display = 'none';
            }''')
            duration = page.evaluate('window.demoDuration')
            for frame in range(FPS * SECONDS):
                film_time = frame / FPS
                # Shorten assembly, preserve the phrase shots, hold the closing quote.
                scene_time = film_time * 18.1 / 8 if film_time < 8 else min(duration, 18.1 + (film_time - 8) * (duration - 18.1) / 15)
                page.evaluate('''async t => {
                    window.demoTimeline.time(t, false);
                    window.demoUniforms.uTime.value = t;
                    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                }''', scene_time)
                encoder.stdin.write(page.screenshot(type='jpeg', quality=90))
                if frame % 120 == 0:
                    print(f'Rendering {frame}/{FPS * SECONDS} frames', flush=True)
            assert not errors, errors
            browser.close()
    finally:
        encoder.stdin.close()
        encoder.wait()
    if encoder.returncode:
        raise RuntimeError('Video encoding failed')
    subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
        '-i', str(silent), '-i', str(ROOT / 'src/assets/soundtrack.mp3'),
        '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k',
        '-af', 'volume=0.55,afade=t=in:d=0.5,afade=t=out:st=23.5:d=1.5',
        '-t', str(SECONDS), '-movflags', '+faststart', str(output)], check=True)
print(f'Created {output}', flush=True)
