# Love Words Flower

A flower made of words. A feeling shared in 117 languages.

[Live experience](https://love-words-flower-rust.vercel.app) · [Original source](https://github.com/Argupta99/creative-code-reels)

![A rose composed of love letters](docs/preview.jpg)

A cinematic WebGL experience: glowing words gather into a growing bud, petals unfold, and the camera discovers **Anh yêu em** and **I Love You** before spiraling up the stem. A quiet closing thought brings the journey home.

Built with **React · Three.js · React Three Fiber · GSAP**. Fonts and music are served locally.

### Try it locally

Requires Node.js **20.19+ or 22.12+**.

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5175**. Choose **Begin with music** or **Watch silently**. Use **Sound** to toggle music and **Replay** (or **R**) to begin again. After the sequence, drag to orbit and scroll to zoom.

### Build & share

```sh
npm run build          # Production website in dist/
npm run build:single   # Self-contained HTML in dist-single/
```

The included `love-flower-standalone.html` also opens directly in a modern browser. Vercel settings are included in `vercel.json`.

### Make it yours

Camera choreography lives in `src/animations/growthTimeline.js`; flower layout and colors in `src/utils/petalCoordinates.js`. Replace `src/assets/music.mp3` with audio you have permission to share. The soundtrack starts after a click and loops during playback.

### Credits

Adapted from [creative-code-reels](https://github.com/Argupta99/creative-code-reels) by **Arpita Tech AI (Argupta99)**. All credit for the original typography-flower concept and source belongs to its creator.

This version adds camera choreography, highlighted phrases, a closing quote, music controls, and deployment configuration. Bundled fonts retain their included license notices. Please check the original source and asset terms before redistribution; attribution does not replace permission.
