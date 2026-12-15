# Love Words Flower

A flower made of words. A feeling shared in 117 languages.

<p align="center">
  <a href="https://love-words-flower-rust.vercel.app">
    <img src="docs/live-experience.svg" alt="Open the live experience ♡" width="250" height="76" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/Argupta99/creative-code-reels">Original source · creative-code-reels</a>
</p>

![Love Words Flower preview](docs/preview.jpg)

A cinematic WebGL experience: glowing words gather into a growing bud, petals unfold, and the camera discovers **Anh yêu em** and **I Love You** before spiraling up the stem. A quiet closing thought brings the journey home.

Built with **React · Three.js · React Three Fiber · GSAP**. Fonts and music are served locally.

### Try it locally

Requires Node.js **20.19+ or 22.12+**.

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5175**. Tap **A little something for you ♡** to begin with music. Use **Sound** to toggle music and **Replay** (or **R**) to begin again. After the sequence, drag to orbit and scroll to zoom.

### Build & share

```sh
npm run build          # Production website in dist/
npm run build:single   # Self-contained HTML in dist-single/
```

The included `love-flower-standalone.html` also opens directly in a modern browser. Vercel settings are included in `vercel.json`.

### Make it yours

Camera choreography lives in `src/animations/growthTimeline.js`; flower layout and colors in `src/utils/petalCoordinates.js`.

The soundtrack plays three songs in order, with matched loudness and 1.5-second crossfades, including the return to the first song. To use your own music, replace `music.mp3`, `music1.mp3`, and `music2.mp3` in `src/assets/`, then run `python tools/build_soundtrack.py` (requires FFmpeg). Playback starts after a click and repeats continuously.

### Credits

Adapted from [creative-code-reels](https://github.com/Argupta99/creative-code-reels) by **Arpita Tech AI (Argupta99)**. All credit for the original typography-flower concept and source belongs to its creator.

This version adds camera choreography, highlighted phrases, a closing quote, music controls, and deployment configuration. Bundled fonts retain their included license notices. Please check the original source and asset terms before redistribution; attribution does not replace permission.
