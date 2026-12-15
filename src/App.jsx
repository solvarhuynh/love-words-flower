import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import languages from './utils/languageData.json'
import { loadFonts } from './utils/fonts'
import { buildAtlas } from './utils/textAtlas'
import { buildFlower } from './utils/petalCoordinates'
import Experience from './components/Experience'
import Quote from './love/Quote'
import musicUrl from './assets/music.mp3?url'

// Press R to replay the growth and closing caption together.
export default function App() {
  const [data, setData] = useState(null)
  const [playId, setPlayId] = useState(0)
  const [started, setStarted] = useState(() => new URLSearchParams(location.search).has('seek'))
  const [musicEnabled, setMusicEnabled] = useState(false)
  const [audioMessage, setAudioMessage] = useState('')
  const quote = useRef(null)
  const audio = useRef(null)

  const playMusic = () => {
    audio.current.volume = 0.55
    setMusicEnabled(true)
    setAudioMessage('')
    audio.current.play().catch(() => {
      setMusicEnabled(false)
      setAudioMessage('Sound could not start. Tap Sound to try again.')
    })
  }
  const begin = (withMusic) => {
    if (!data) return
    if (withMusic) playMusic()
    setStarted(true)
  }
  const replay = () => {
    setPlayId((n) => n + 1)
    audio.current.currentTime = 0
    if (musicEnabled) playMusic()
  }

  useEffect(() => {
    loadFonts().then((stacks) => {
      const atlas = buildAtlas(languages, stacks)
      const small = Math.min(window.innerWidth, window.innerHeight) < 700
      const t0 = performance.now()
      const flower = buildFlower(atlas.entries, { density: small ? 0.6 : 1 })
      console.info(`[flower] ${flower.count} sentences · ${flower.languages} languages · ${(performance.now() - t0) | 0} ms`)
      setData({ atlas, flower })
    })
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (started && !e.repeat && e.key.toLowerCase() === 'r') replay()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [started, musicEnabled])

  return (
    <>
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: 38, near: 0.05, far: 250, position: [3, 2, 4] }}
    >
      {data && <Experience key={playId} atlas={data.atlas} flower={data.flower} playId={playId} quote={quote} running={started} />}
    </Canvas>
    <audio ref={audio} src={musicUrl} loop preload="none" />
    {!started ? (
      <div className="welcome">
        <p className="welcome-eyebrow">117 languages. One feeling.</p>
        <h1>Love, in every language.</h1>
        <button className="begin-button" disabled={!data} onClick={() => begin(true)}>
          {data ? 'Begin with music' : 'Preparing the bloom…'}
        </button>
        <button className="silent-button" disabled={!data} onClick={() => begin(false)}>Watch silently</button>
      </div>
    ) : (
      <div className="playback-controls">
        <button aria-pressed={musicEnabled} onClick={() => {
          if (musicEnabled) { audio.current.pause(); setMusicEnabled(false) }
          else playMusic()
        }}>Sound {musicEnabled ? 'on' : 'off'}</button>
        <button onClick={replay}>Replay</button>
      </div>
    )}
    {audioMessage && <p className="audio-message" role="status">{audioMessage}</p>}
    <Quote ref={quote} />
    </>
  )
}
