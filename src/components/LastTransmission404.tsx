import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Radio, Radar, Volume2, VolumeX } from 'lucide-react';
import { transmissionAudio } from '../audio/transmissionAudio';

const STATION_BG_SRC = '/src/assets/images/abandoned_radio_station_bg_1796041593919.jpg';
const SILHOUETTE_SRC = '/src/assets/images/radio_corridor_silhouette_1796041589995.jpg';

const TRANSMISSION_MESSAGES: readonly string[] = [
  'Is anyone receiving this?',
  "Don't open the basement door.",
  'We thought everyone had left.',
  'If you can hear this, it has already found you.',
];

const TRACE_REVEALS: readonly { coordinates: string; message: string }[] = [
  {
    coordinates: 'ORIGIN LOCKED · 0.0 METERS · STUDIO B',
    message:
      'The signal is not coming from the tower. Something is standing right behind the observation glass.',
  },
  {
    coordinates: 'INTERCEPTED TAPE LOG 04 · 03:17 AM',
    message:
      'We locked the last door from the inside before the power failed. Yet the corridor light never went out.',
  },
];

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface LastTransmission404Props {
  requestedPath: string;
}

export function LastTransmission404({ requestedPath }: LastTransmission404Props) {
  const [signalTuned, setSignalTuned] = useState(false);
  const [audioMuted, setAudioMuted] = useState(true);
  const [messageIndex, setMessageIndex] = useState(0);
  const [messageVisible, setMessageVisible] = useState(true);

  const [traceState, setTraceState] = useState<'idle' | 'scanning' | 'revealed'>('idle');
  const [traceRevealIndex, setTraceRevealIndex] = useState(0);

  const [frequencyMhz, setFrequencyMhz] = useState('104.4');
  const [isGlitching, setIsGlitching] = useState(false);
  const [silhouetteOpacity, setSilhouetteOpacity] = useState(0);
  const [fluorescentDim, setFluorescentDim] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [bgLoadError, setBgLoadError] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const atmosphereCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const glitchRef = useRef(false);
  const tunedRef = useRef(false);
  const traceStateRef = useRef<'idle' | 'scanning' | 'revealed'>('idle');
  const reducedMotionRef = useRef(false);
  const traceTimerRef = useRef<number | null>(null);

  glitchRef.current = isGlitching;
  tunedRef.current = signalTuned && !audioMuted;
  traceStateRef.current = traceState;
  reducedMotionRef.current = reducedMotion;

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Set page title & clean up audio on unmount
  useEffect(() => {
    const prevTitle = document.title;
    document.title = '404 — THE LAST TRANSMISSION | THE EXIT DOESN’T EXIST';
    document.body.dataset.state = '404-transmission';
    document.body.dataset.phase = '404';
    return () => {
      document.title = prevTitle;
      if (traceTimerRef.current !== null) {
        window.clearTimeout(traceTimerRef.current);
      }
      transmissionAudio.dispose();
    };
  }, []);

  // Subtle pointer parallax on desktop (disabled for reduced motion)
  useEffect(() => {
    if (reducedMotion) {
      setParallax({ x: 0, y: 0 });
      return;
    }
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax({ x: nx * 9, y: ny * 6 });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [reducedMotion]);

  // Gradual mysterious transmission message rotation
  useEffect(() => {
    const interval = window.setInterval(() => {
      setMessageVisible(false);
      window.setTimeout(() => {
        setMessageIndex((prev) => (prev + 1) % TRANSMISSION_MESSAGES.length);
        setMessageVisible(true);
        transmissionAudio.playMessagePulse();
      }, reducedMotionRef.current ? 10 : 520);
    }, 5400);
    return () => window.clearInterval(interval);
  }, []);

  // Unpredictable atmospheric glitches, fluorescent flicker & distant watching silhouette
  useEffect(() => {
    if (reducedMotion) {
      setIsGlitching(false);
      setFluorescentDim(false);
      return;
    }

    let timeoutId: number | null = null;
    let cancelled = false;

    const scheduleEvent = () => {
      const delay = 4200 + Math.random() * 5200;
      timeoutId = window.setTimeout(() => {
        if (cancelled) return;
        const roll = Math.random();

        // Trigger a subtle waveform & text glitch
        setIsGlitching(true);
        setFrequencyMhz(roll < 0.35 ? '404.0' : (104.32 + Math.random() * 0.16).toFixed(2));
        transmissionAudio.playGlitchBurst(roll < 0.4 ? 0.85 : 0.45);

        // Flicker overhead fluorescent light
        if (roll < 0.65) {
          setFluorescentDim(true);
          window.setTimeout(() => {
            if (!cancelled) setFluorescentDim(false);
          }, 110 + Math.random() * 140);
          window.setTimeout(() => {
            if (!cancelled) setFluorescentDim(true);
          }, 290);
          window.setTimeout(() => {
            if (!cancelled) setFluorescentDim(false);
          }, 420);
        }

        // Briefly reveal the watching silhouette behind the observation glass
        if (roll < 0.46) {
          setSilhouetteOpacity(traceStateRef.current === 'revealed' ? 0.48 : 0.3);
          window.setTimeout(() => {
            if (!cancelled) {
              setSilhouetteOpacity(traceStateRef.current === 'revealed' ? 0.24 : 0);
            }
          }, 1150 + Math.random() * 900);
        }

        window.setTimeout(() => {
          if (!cancelled) {
            setIsGlitching(false);
            setFrequencyMhz(traceStateRef.current === 'revealed' ? '404.0' : '104.4');
          }
        }, 320 + Math.random() * 240);

        scheduleEvent();
      }, delay);
    };

    scheduleEvent();
    return () => {
      cancelled = true;
      if (timeoutId !== null) window.clearTimeout(timeoutId);
    };
  }, [reducedMotion]);

  // Atmospheric floating dust motes & low drifting fog canvas
  useEffect(() => {
    const canvas = atmosphereCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const moteCount = width < 640 ? 28 : 54;
    const motes: DustMote[] = Array.from({ length: moteCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.08 - Math.random() * 0.22,
      alpha: 0.1 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
    }));

    let lastFrameAt = 0;
    const render = (now: number) => {
      if (!reducedMotionRef.current) {
        rafId = window.requestAnimationFrame(render);
      }
      if (now - lastFrameAt < 38 && lastFrameAt !== 0) return;
      lastFrameAt = now;

      const t = now * 0.001;
      ctx.clearRect(0, 0, width, height);

      // Floating dust motes illuminated softly by the overhead fixture
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (!reducedMotionRef.current) {
          m.x += m.vx * 1.4 + Math.sin(t * 0.5 + m.phase) * 0.1;
          m.y += m.vy * 1.4;
          if (m.y < -8) {
            m.y = height + 8;
            m.x = Math.random() * width;
          }
          if (m.x < -8) m.x = width + 8;
          if (m.x > width + 8) m.x = -8;
        }
        const shimmer = 0.65 + 0.35 * Math.sin(t * 1.4 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(212, 218, 214, ${(m.alpha * shimmer).toFixed(3)})`;
        ctx.fill();
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  // Realistic animated radio-frequency oscilloscope waveform canvas
  useEffect(() => {
    const canvas = waveformCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let lastDrawAt = 0;
    const draw = (now: number) => {
      if (!reducedMotionRef.current) {
        rafId = window.requestAnimationFrame(draw);
      }
      if (now - lastDrawAt < 32 && lastDrawAt !== 0) return;
      lastDrawAt = now;

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w < 10 || h < 10) return;

      const t = reducedMotionRef.current ? 1.2 : now * 0.001;
      const glitching = glitchRef.current;
      const scanning = traceStateRef.current === 'scanning';
      const tuned = tunedRef.current;

      ctx.clearRect(0, 0, w, h);

      // Subtle oscilloscope reticle grid
      ctx.strokeStyle = 'rgba(180, 188, 184, 0.065)';
      ctx.lineWidth = 1;
      const midY = h * 0.5;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      for (let gx = 1; gx < 8; gx++) {
        const x = (w / 8) * gx;
        ctx.moveTo(x, 6);
        ctx.lineTo(x, h - 6);
      }
      ctx.stroke();

      // Secondary ghost echo trace (faint crimson phosphor trail)
      const drawTrace = (
        phaseOffset: number,
        strokeStyle: string,
        lineWidth: number,
        ampScale: number
      ) => {
        ctx.beginPath();
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;

        const samples = Math.min(180, Math.max(96, Math.floor(w / 3.5)));
        const baseAmp =
          h * (scanning ? 0.34 : tuned ? 0.25 : 0.16) * ampScale * (glitching ? 1.35 : 1);

        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const x = u * w;
          // Taper smoothly at left and right edges like an analog RF envelope
          const envelope = Math.pow(Math.sin(u * Math.PI), 1.35);

          const carrier =
            Math.sin(u * 26 + t * (scanning ? 9.5 : 3.2) + phaseOffset) * 0.45 +
            Math.sin(u * 61 - t * 5.8 + phaseOffset * 1.3) * 0.28 +
            Math.sin(u * 117 + t * 11.2) * 0.16;

          // Organic radio interference & burst spikes
          const noise =
            (Math.sin(u * 240 + t * 37) * Math.cos(u * 91 - t * 19)) *
            (glitching ? 0.9 : scanning ? 0.55 : tuned ? 0.34 : 0.22);

          let spike = 0;
          if (glitching && Math.abs(u - ((t * 1.7) % 1)) < 0.06) {
            spike = (Math.random() - 0.5) * h * 0.52;
          } else if (scanning && Math.abs(u - ((t * 0.85) % 1)) < 0.05) {
            spike = Math.sin(u * 90) * h * 0.26;
          }

          const y = midY + (carrier + noise) * baseAmp * envelope + spike;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };

      // Faint crimson ghost trail
      drawTrace(
        0.42,
        glitching || scanning ? 'rgba(186, 52, 52, 0.48)' : 'rgba(154, 42, 42, 0.28)',
        1.1,
        1.08
      );

      // Primary phosphor carrier waveform
      drawTrace(
        0,
        glitching
          ? 'rgba(224, 92, 92, 0.92)'
          : scanning
            ? 'rgba(228, 128, 128, 0.92)'
            : tuned
              ? 'rgba(218, 224, 220, 0.88)'
              : 'rgba(182, 190, 186, 0.68)',
        1.55,
        1
      );
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  // Handle "TUNE INTO THE SIGNAL" (strictly user-gesture initiated audio)
  const handleTuneSignal = useCallback(() => {
    if (!signalTuned) {
      const started = transmissionAudio.start();
      setSignalTuned(started);
      setAudioMuted(!started);
      transmissionAudio.playGlitchBurst(0.5);
    } else {
      const nextMuted = transmissionAudio.toggleMute();
      setAudioMuted(nextMuted);
    }
  }, [signalTuned]);

  // Handle "TRACE THE SIGNAL" interactive hidden-message reveal
  const handleTraceSignal = useCallback(() => {
    if (traceState === 'scanning') return;
    if (traceTimerRef.current !== null) {
      window.clearTimeout(traceTimerRef.current);
    }

    setTraceState('scanning');
    setIsGlitching(true);
    setFrequencyMhz('404.0');
    setSilhouetteOpacity(reducedMotionRef.current ? 0.22 : 0.44);
    transmissionAudio.playTraceSequence();

    traceTimerRef.current = window.setTimeout(() => {
      setIsGlitching(false);
      setTraceState((prev) => {
        if (prev === 'scanning') {
          setTraceRevealIndex((idx) => (traceState === 'revealed' ? (idx + 1) % TRACE_REVEALS.length : 0));
        }
        return 'revealed';
      });
      setSilhouetteOpacity(0.24);
    }, reducedMotionRef.current ? 250 : 1850);
  }, [traceState]);

  // Keyboard shortcut: M toggles audio mute once active
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.code === 'KeyM') {
        handleTuneSignal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTuneSignal]);

  const activeReveal = TRACE_REVEALS[traceRevealIndex];
  const shortPath =
    requestedPath.length > 30 ? `${requestedPath.slice(0, 30)}…` : requestedPath;

  return (
    <div
      data-testid="last-transmission-404"
      className="relative flex min-h-screen w-full flex-col justify-between overflow-x-hidden overflow-y-auto bg-[#08090a] text-[#d9dfdb] selection:bg-[#7d1f1f] selection:text-white"
    >
      {/* === LAYER 1: ABANDONED RADIO STATION PHOTOGRAPHIC ENVIRONMENT === */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_55%_25%,#1b1f20_0%,#0c0d0e_52%,#060708_100%)]"
      >
        {!bgLoadError && (
          <img
            src={STATION_BG_SRC}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBgLoadError(true)}
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out"
            style={{
              transform: reducedMotion
                ? 'scale(1.03)'
                : `scale(1.06) translate3d(${(-parallax.x).toFixed(1)}px, ${(-parallax.y).toFixed(1)}px, 0)`,
              filter: fluorescentDim
                ? 'brightness(0.46) contrast(1.16) saturate(0.68)'
                : isGlitching
                  ? 'brightness(0.74) contrast(1.2) saturate(0.75)'
                  : 'brightness(0.66) contrast(1.08) saturate(0.76)',
              transition: 'filter 140ms ease-out, transform 650ms cubic-bezier(0.16,1,0.3,1)',
            }}
          />
        )}

        {/* === LAYER 2: WATCHING SILHOUETTE BEHIND THE OBSERVATION GLASS === */}
        <img
          src={SILHOUETTE_SRC}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-1000"
          style={{
            opacity: silhouetteOpacity,
            transform: reducedMotion
              ? 'scale(1.03)'
              : `scale(1.05) translate3d(${(-parallax.x * 0.55).toFixed(1)}px, ${(-parallax.y * 0.55).toFixed(1)}px, 0)`,
          }}
        />

        {/* Dim distant red emergency light breathing pulse */}
        <div
          className="absolute inset-0 transition-opacity duration-1000"
          style={{
            background:
              'radial-gradient(circle at 69% 35%, rgba(168, 28, 28, 0.22) 0%, rgba(120, 18, 18, 0.08) 24%, transparent 56%)',
            opacity: traceState === 'scanning' || isGlitching ? 0.95 : 0.58,
          }}
        />

        {/* Overhead fluorescent cold falloff cone */}
        <div
          className="absolute inset-0 transition-opacity duration-150"
          style={{
            background:
              'radial-gradient(ellipse 56% 42% at 46% 0%, rgba(206, 218, 214, 0.14) 0%, rgba(124, 136, 134, 0.04) 48%, transparent 78%)',
            opacity: fluorescentDim ? 0.18 : 0.85,
          }}
        />

        {/* Atmospheric dust motes & slow curling studio fog */}
        <canvas
          ref={atmosphereCanvasRef}
          className="absolute inset-0 h-full w-full"
        />

        {/* Measured readability scrim & deep charcoal cinematic vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 74% 72% at 50% 48%, rgba(8, 9, 10, 0.42) 0%, rgba(7, 8, 9, 0.78) 68%, rgba(5, 6, 7, 0.94) 100%)',
          }}
        />

        {/* Subtle 35mm analog film grain & faint scanlines */}
        <div className="film-grain-overlay absolute inset-0" />
      </div>

      {/* === QUIET TOP EDGE (NO NAVBAR, NO PILLS, NO CLUTTER) === */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-5 pt-5 sm:px-10 sm:pt-7">
        <div className="flex min-w-0 items-center gap-2.5 font-mono text-[11px] tracking-[0.18em] text-[#9fa8a3] tabular-nums">
          <span className="shrink-0 text-[#c95050]">
            {isGlitching ? '03:17:04' : '03:17 AM'}
          </span>
          <span aria-hidden="true" className="text-[#4f5754]">
            ·
          </span>
          <span className="shrink-0">{frequencyMhz} MHz</span>
          <span aria-hidden="true" className="hidden text-[#4f5754] sm:inline">
            ·
          </span>
          <span
            data-testid="transmission-route"
            className="hidden truncate text-[#7d8682] sm:inline"
          >
            {shortPath}
          </span>
        </div>

        <button
          type="button"
          onClick={handleTuneSignal}
          aria-label={audioMuted ? 'Enable radio station audio (M)' : 'Mute radio station audio (M)'}
          aria-pressed={!audioMuted}
          className="inline-flex h-9 shrink-0 items-center gap-2 border border-white/15 bg-[#0a0b0c]/75 px-3 font-mono text-[11px] tracking-[0.16em] text-[#cfd6d2] transition-colors duration-150 hover:border-white/35 hover:text-white cursor-pointer whitespace-nowrap"
        >
          {audioMuted ? (
            <VolumeX className="h-3.5 w-3.5 text-[#8f9893]" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 text-[#d45959]" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{audioMuted ? 'AUDIO OFF' : 'RECEIVING'}</span>
        </button>
      </header>

      {/* === CENTERPIECE CINEMATIC EXPERIENCE === */}
      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-8 text-center sm:px-8 sm:py-10">
        {/* Hairline broadcast rule emblem */}
        <div aria-hidden="true" className="mb-5 flex items-center gap-3.5">
          <span className="h-px w-10 bg-[#525a57] sm:w-14" />
          <span
            className={`h-1.5 w-1.5 rotate-45 border transition-colors duration-200 ${
              isGlitching || traceState === 'scanning'
                ? 'border-[#e05252] bg-[#a82626]'
                : 'border-[#9e3333] bg-[#5c1818]'
            }`}
          />
          <span className="h-px w-10 bg-[#525a57] sm:w-14" />
        </div>

        {/* Exact Kicker */}
        <p className="font-mono text-xs font-medium tracking-[0.34em] text-[#cf5b5b]">
          SIGNAL LOST
        </p>

        {/* Exact Main Headline */}
        <h1
          data-testid="transmission-heading"
          className={`mt-3 font-display text-4xl font-semibold leading-[1.02] tracking-[0.04em] text-[#eef2ef] transition-transform duration-100 sm:text-6xl lg:text-[4.1rem] ${
            isGlitching && !reducedMotion ? 'translate-x-[1.5px] opacity-90' : ''
          }`}
          style={{
            textWrap: 'balance',
            textShadow: isGlitching
              ? '-2px 0 rgba(185, 36, 36, 0.55), 2px 0 rgba(175, 195, 190, 0.25), 0 6px 32px rgba(0, 0, 0, 0.95)'
              : '0 6px 34px rgba(0, 0, 0, 0.95)',
          }}
        >
          404 — THE LAST TRANSMISSION
        </h1>

        {/* Exact Narrative Copy */}
        <p
          className="mt-5 max-w-lg text-[15px] leading-relaxed text-[#c6ceca] sm:text-base"
          style={{ textShadow: '0 2px 14px rgba(0, 0, 0, 0.96)' }}
        >
          &ldquo;The station went silent at 03:17 AM.
          <br />
          But something is still broadcasting.&rdquo;
        </p>

        {/* === VINTAGE ANALOG RADIO RECEIVER & ANIMATED WAVEFORM === */}
        <section
          aria-label="Abandoned station radio receiver"
          className="mt-8 w-full max-w-2xl border border-white/[0.11] bg-[#0b0d0e]/82 shadow-[0_24px_64px_rgba(0,0,0,0.82)]"
        >
          {/* Analog frequency scale & faintly glowing readout */}
          <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-4 py-2.5 sm:px-5">
            <div className="flex items-center gap-2 font-mono text-[10.5px] tracking-[0.2em] text-[#959f9a]">
              <span>FM</span>
              <span aria-hidden="true" className="text-[#4a514e]">
                /
              </span>
              <span>SHORTWAVE BAND IV</span>
            </div>

            {/* Subtle analog tuning tick bar */}
            <div
              aria-hidden="true"
              className="relative hidden h-3 flex-1 items-center justify-between px-4 sm:flex"
            >
              {Array.from({ length: 19 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`w-px ${
                    idx % 6 === 0 ? 'h-2.5 bg-[#6e7773]' : 'h-1.5 bg-[#383e3c]'
                  }`}
                />
              ))}
              {/* Faint crimson tuning needle */}
              <span
                className="absolute top-0 bottom-0 w-[1.5px] bg-[#c93e3e] shadow-[0_0_8px_rgba(201,62,62,0.8)] transition-all duration-700"
                style={{
                  left:
                    traceState === 'scanning'
                      ? '78%'
                      : traceState === 'revealed'
                        ? '64%'
                        : isGlitching
                          ? '52%'
                          : '44%',
                }}
              />
            </div>

            <div className="font-mono text-xs font-medium tracking-[0.16em] text-[#e28c8c] tabular-nums">
              {frequencyMhz} <span className="text-[10px] text-[#8d9692]">MHz</span>
            </div>
          </div>

          {/* Real-Time Radio-Frequency Oscilloscope Waveform */}
          <div className="relative h-24 w-full overflow-hidden bg-[#070809]/92 sm:h-28">
            <canvas
              ref={waveformCanvasRef}
              aria-hidden="true"
              className="h-full w-full"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 shadow-[inset_0_0_32px_rgba(0,0,0,0.85)]"
            />
          </div>

          {/* Gradually Appearing Intercepted Transmission Messages */}
          <div
            role="status"
            aria-live="polite"
            data-testid="transmission-message"
            className="flex min-h-[3.75rem] items-center justify-center border-t border-white/[0.08] px-4 py-3 sm:px-6"
          >
            <p
              className={`font-display text-lg italic tracking-[0.03em] text-[#e4eae6] transition-opacity duration-500 sm:text-xl ${
                messageVisible ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ textShadow: '0 2px 12px rgba(0,0,0,0.95)' }}
            >
              &ldquo;{TRANSMISSION_MESSAGES[messageIndex]}&rdquo;
            </p>
          </div>
        </section>

        {/* === HIDDEN MESSAGE REVEALED BY "TRACE THE SIGNAL" === */}
        {traceState !== 'idle' && (
          <div
            aria-live="polite"
            data-testid="trace-result"
            className="mt-4 w-full max-w-2xl border border-[#782b2b]/60 bg-[#120b0c]/90 px-5 py-3.5 text-left transition-opacity duration-300 sm:px-6"
          >
            {traceState === 'scanning' ? (
              <p className="font-mono text-[11px] tracking-[0.2em] text-[#db7b7b]">
                TRIANGULATING CARRIER FREQUENCY · LOCKING ONTO STUDIO FLOOR…
              </p>
            ) : (
              <>
                <p className="font-mono text-[10.5px] tracking-[0.2em] text-[#d96262]">
                  {activeReveal.coordinates}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#e6dcd9]">
                  {activeReveal.message}
                </p>
              </>
            )}
          </div>
        )}

        {/* === PRIMARY INTERACTIONS (3 PURPOSEFUL CONTROLS) === */}
        <div className="mt-7 flex w-full max-w-2xl flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            data-testid="tune-signal-btn"
            onClick={handleTuneSignal}
            aria-pressed={!audioMuted}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2.5 border px-5 py-3 font-mono text-xs font-medium tracking-[0.18em] transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              !audioMuted
                ? 'border-[#b54040] bg-[#1c0e0f]/90 text-[#f7e7e7] hover:border-[#d65454]'
                : 'border-white/22 bg-[#0d1011]/88 text-[#e2e8e4] hover:border-[#a83838] hover:bg-[#170d0e]/90 hover:text-white'
            }`}
          >
            <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {audioMuted ? 'TUNE INTO THE SIGNAL' : 'SIGNAL TUNED · MUTE'}
          </button>

          <button
            type="button"
            data-testid="trace-signal-btn"
            onClick={handleTraceSignal}
            disabled={traceState === 'scanning'}
            className="inline-flex min-h-[44px] items-center justify-center gap-2.5 border border-white/22 bg-[#0d1011]/88 px-5 py-3 font-mono text-xs font-medium tracking-[0.18em] text-[#dce2de] transition-colors duration-150 hover:border-white/48 hover:bg-[#141718]/90 hover:text-white disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Radar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {traceState === 'scanning' ? 'TRACING SIGNAL…' : 'TRACE THE SIGNAL'}
          </button>

          <a
            href="/"
            data-testid="find-exit-link"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#b83b3b] bg-[#8f2424] px-6 py-3 font-mono text-xs font-semibold tracking-[0.2em] text-[#f8f3f3] transition-colors duration-150 hover:border-[#d44c4c] hover:bg-[#a82b2b] hover:text-white whitespace-nowrap"
          >
            FIND THE EXIT
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </main>

      {/* === QUIET BOTTOM EDGE === */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-5 pb-5 font-mono text-[10.5px] tracking-[0.16em] text-[#838d88] sm:px-10 sm:pb-6">
        <span>STATION W-404 · ABANDONED BROADCAST CONTROL</span>
        <span>{audioMuted ? 'AUDIO MUTED UNTIL TUNED' : 'LIVE STATIC FEED · PRESS M TO MUTE'}</span>
      </footer>
    </div>
  );
}
