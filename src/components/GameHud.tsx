import { ExternalLink, Home, Pause, Phone, Volume2, VolumeX } from 'lucide-react';
import {
  GamePhase,
  HorrorWorldState,
  ROOM_DEFINITIONS,
  getCurrentLocationLabel,
} from '../game/worldLogic';

interface GameHudProps {
  phase: GamePhase;
  hudState: HorrorWorldState;
  interactPrompt: string | null;
  isMuted: boolean;
  volume: number;
  isPointerLocked: boolean;
  popupBlocked: boolean;
  requestedPath: string;
  isMissingRoute: boolean;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onChangeVolume: (vol: number) => void;
  onCloseInspect: () => void;
  onClosePhone: () => void;
  onAnswerPhoneWhisper: () => void;
  onCall100Police: () => void;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function GameHud({
  phase,
  hudState,
  interactPrompt,
  isMuted,
  volume,
  isPointerLocked,
  popupBlocked,
  requestedPath,
  isMissingRoute,
  onStart,
  onResume,
  onRestart,
  onReturnTitle,
  onPause,
  onToggleMute,
  onChangeVolume,
  onCloseInspect,
  onClosePhone,
  onAnswerPhoneWhisper,
  onCall100Police,
}: GameHudProps) {
  const locationLabel = getCurrentLocationLabel(hudState);
  const totalDoors = ROOM_DEFINITIONS.length;
  const formattedMissingPath =
    requestedPath.length > 28 ? `${requestedPath.slice(0, 28)}…` : requestedPath;

  const tutorialHint =
    hudState.tutorialStep === 0
      ? 'TUTORIAL · Move with WASD · Hold SHIFT to Run'
      : hudState.tutorialStep === 1
      ? 'TUTORIAL · Look with Mouse · Press E to open any door or use the Reception Telephone'
      : hudState.tutorialStep === 2
      ? 'TUTORIAL · Search inside the room to see if it leads outside · Press F for Flashlight'
      : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Subtle dark optical vignette & lightweight film grain (disabled on bright escaped screen) */}
      {phase !== 'escaped' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_48%,transparent_44%,rgba(4,5,5,0.62)_100%)]"
          />
          <div aria-hidden="true" className="film-grain-overlay pointer-events-none absolute inset-0" />
        </>
      )}

      {/* === TITLE SCREEN (LIVE 3D CORRIDOR STAGE + NEGATIVE-SPACE LOCKUP) === */}
      {phase === 'title' && (
        <div className="pointer-events-auto relative flex h-full w-full flex-col justify-between overflow-y-auto p-5 sm:p-12 lg:p-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060707]/90 via-[#060707]/45 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#060707]/92 to-transparent"
          />

          <header className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <span
              data-testid="route-status-eyebrow"
              className="max-w-[58vw] truncate font-mono text-[11px] tracking-[0.2em] text-[#a5b2a6] sm:max-w-none"
            >
              {isMissingRoute
                ? `HTTP 404 · ${formattedMissingPath} · NOT FOUND`
                : 'SECTOR 404 · TEN DOORS · ONE LINE OUT'}
            </span>

            <nav aria-label="Quick navigation and audio" className="flex items-center gap-2">
              <a
                href="/"
                data-testid="title-home-link"
                className="inline-flex h-9 items-center gap-1.5 border border-white/20 bg-[#090b0a]/90 px-3 font-mono text-[11px] tracking-[0.18em] text-[#dce4db] transition-colors duration-150 hover:border-[#b83232] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] whitespace-nowrap"
              >
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                HOME
              </a>
              <button
                type="button"
                aria-label={isMuted ? 'Unmute audio (M)' : 'Mute audio (M)'}
                aria-pressed={isMuted}
                title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
                onClick={onToggleMute}
                className="flex h-9 w-9 items-center justify-center border border-white/20 bg-[#090b0a]/90 text-[#d0dad0] transition-colors duration-150 hover:border-white/45 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </nav>
          </header>

          <main className="relative z-10 my-auto max-w-xl py-6 sm:pt-8">
            {/* Minimal custom SVG architectural doorway rule emblem */}
            <svg
              viewBox="0 0 180 14"
              aria-hidden="true"
              className="mb-4 h-3.5 w-36 text-[#b83b3b] sm:mb-5 sm:w-44"
            >
              <line x1="0" y1="7" x2="108" y2="7" stroke="currentColor" strokeWidth="1" />
              <rect x="116" y="2.5" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1" />
              <line x1="133" y1="7" x2="180" y2="7" stroke="#7c877d" strokeWidth="1" />
            </svg>

            <h1
              className="font-display text-4xl font-semibold leading-[0.96] tracking-[0.02em] text-[#edf2ec] sm:text-6xl lg:text-[4.5rem]"
              style={{ textWrap: 'balance', textShadow: '0 4px 28px rgba(0,0,0,0.88)' }}
            >
              THE EXIT DOESN&apos;T EXIST
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#c2ccc3] sm:mt-5">
              {isMissingRoute
                ? 'This page does not exist. Find the right door—or use the emergency line to escape.'
                : 'Find the right door. One of these will lead you out.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-9 sm:gap-4">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart();
                }}
                className="border border-[#768777] bg-[#0c0f0d]/95 px-6 py-3.5 font-mono text-xs font-medium tracking-[0.2em] text-[#eff4ee] transition-colors duration-150 hover:border-[#c94242] hover:bg-[#1a0d0d] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] cursor-pointer whitespace-nowrap sm:px-7"
              >
                START EXPERIENCE
              </button>

              <a
                href="/"
                className="inline-flex items-center gap-2 border border-white/25 bg-[#0a0c0b]/85 px-5 py-3.5 font-mono text-xs tracking-[0.18em] text-[#cfd9d0] transition-colors duration-150 hover:border-white/55 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] whitespace-nowrap"
              >
                RETURN HOME
              </a>
            </div>
          </main>

          <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] leading-relaxed tracking-[0.12em] text-[#a7b3a8] sm:gap-4 sm:text-[11px] sm:tracking-[0.14em]">
            <span>
              WASD Move · SHIFT Run · Mouse Look · E Interact · F Flashlight · ESC Pause
            </span>
            <span className="text-[#99a69a]">AUDIO ENABLES ON START</span>
          </footer>
        </div>
      )}

      {/* === ACTIVE SURVIVAL HORROR HUD === */}
      {phase === 'playing' && (
        <>
          {/* Top-Left Minimal Diegetic Location & Doors Explored Counter */}
          <div className="pointer-events-none fixed top-3.5 left-3.5 flex max-w-[50vw] flex-col gap-1 sm:top-5 sm:left-5 sm:max-w-none">
            <span
              data-testid="hud-location"
              className="truncate font-mono text-[11px] font-medium tracking-[0.16em] text-[#e6ede5] sm:text-xs sm:tracking-[0.2em]"
              style={{ textShadow: '0 2px 10px rgba(0,0,0,0.95)' }}
            >
              {locationLabel}
            </span>
            <div
              className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] tracking-[0.14em] text-[#b2bdb2] sm:text-[10.5px] sm:tracking-[0.18em]"
              style={{ textShadow: '0 2px 8px rgba(0,0,0,0.95)' }}
            >
              <span>DOORS</span>
              <span
                data-testid="hud-doors-count"
                className="tabular-nums font-semibold text-[#e6ede5]"
              >
                {hudState.doorsExploredCount} / {totalDoors}
              </span>
              {hudState.phoneRinging && (
                <span className="inline-flex items-center gap-1 text-[#f06666]">
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  RINGING
                </span>
              )}
            </div>
          </div>

          {/* Top-Right Compact Escape HOME, Audio (Mute + Volume Slider) & Pause Controls */}
          <div className="pointer-events-auto fixed top-3.5 right-3.5 flex items-center gap-1.5 sm:top-5 sm:right-5 sm:gap-2">
            <a
              href="/"
              data-testid="hud-home-link"
              aria-label="Return to homepage"
              title="Return to homepage (/)"
              className="flex h-8 items-center justify-center gap-1.5 border border-white/20 bg-[#090b0a]/90 px-2.5 font-mono text-[10.5px] tracking-[0.16em] text-[#dce4db] transition-colors duration-150 hover:border-[#c94242] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] sm:h-9 sm:px-3"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">HOME</span>
            </a>

            <div className="hidden sm:flex items-center gap-2 border border-white/20 bg-[#090b0a]/90 px-2.5 h-9">
              <label htmlFor="hud-volume-slider" className="sr-only">
                Master volume
              </label>
              <input
                id="hud-volume-slider"
                type="range"
                min={0}
                max={100}
                value={isMuted ? 0 : Math.round(volume * 100)}
                onChange={(e) => {
                  onChangeVolume(Number(e.target.value) / 100);
                }}
                className="h-1 w-16 accent-[#b2c2b3] cursor-pointer"
                aria-label="Master volume"
              />
            </div>

            <button
              type="button"
              aria-label={isMuted ? 'Unmute audio (M)' : 'Mute audio (M)'}
              aria-pressed={isMuted}
              title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="flex h-8 w-8 items-center justify-center border border-white/20 bg-[#090b0a]/90 text-[#d0dad0] transition-colors duration-150 hover:border-white/45 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] cursor-pointer sm:h-9 sm:w-9"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              aria-label="Pause game (Esc)"
              title="Pause (Esc)"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="flex h-8 w-8 items-center justify-center border border-white/20 bg-[#090b0a]/90 text-[#d0dad0] transition-colors duration-150 hover:border-white/45 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] cursor-pointer sm:h-9 sm:w-9"
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Bottom-Left Compact Flashlight & Sprint Stamina Indicator */}
          <div className="pointer-events-none fixed bottom-16 left-3.5 flex flex-col gap-2 sm:bottom-10 sm:left-5">
            <div
              className="flex items-center gap-2 font-mono text-[10.5px] tracking-[0.16em]"
              style={{ textShadow: '0 2px 8px rgba(0,0,0,0.95)' }}
            >
              {/* Custom inline SVG institutional flashlight icon */}
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className={`h-4 w-4 ${
                  hudState.flashlightOn ? 'text-[#f0dfb8]' : 'text-[#9aa69b]'
                }`}
              >
                <path
                  d="M3 9h10l3-2h3v10h-3l-3-2H3V9z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                {hudState.flashlightOn && (
                  <path
                    d="M21 8l2-1M21 12h2.5M21 16l2 1"
                    stroke="#f0dfb8"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                )}
              </svg>
              <span className={hudState.flashlightOn ? 'text-[#e8efe7]' : 'text-[#a3afa4]'}>
                [F] {hudState.flashlightOn ? 'LIGHT ON' : 'LIGHT OFF'}
              </span>
            </div>

            {hudState.stamina < 0.98 && (
              <div className="h-1 w-28 bg-black/70 overflow-hidden">
                <div
                  className="h-full bg-[#c9d4c8] transition-all duration-100"
                  style={{ width: `${Math.round(hudState.stamina * 100)}%` }}
                />
              </div>
            )}
          </div>

          {/* Interactive Short Tutorial Strip (fades out cleanly after first 404 discovery) */}
          {tutorialHint && !hudState.activeInspect && !hudState.phoneUiOpen && (
            <div
              data-testid="tutorial-banner"
              className="pointer-events-none fixed top-16 left-3.5 right-3.5 max-w-md font-mono text-[10.5px] leading-snug tracking-[0.12em] text-[#bec9be] sm:left-5 sm:right-auto sm:tracking-[0.14em]"
              style={{ textShadow: '0 2px 8px rgba(0,0,0,0.95)' }}
            >
              {tutorialHint}
            </div>
          )}

          {/* Exact (0, 0) Screen-Center Crosshair Reticle */}
          {!hudState.activeInspect && !hudState.phoneUiOpen && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            >
              <div
                className={`rounded-full transition-all duration-150 ${
                  interactPrompt
                    ? 'h-3.5 w-3.5 border border-[#e3eae2]/90 bg-transparent'
                    : 'h-1 w-1 bg-[#d8e0d7]/75'
                }`}
              />
            </div>
          )}

          {/* Contextual Interact Prompt */}
          {interactPrompt && !hudState.activeInspect && !hudState.phoneUiOpen && (
            <div
              role="status"
              aria-live="polite"
              data-testid="interact-prompt"
              className="pointer-events-none fixed top-[55%] left-1/2 max-w-[90vw] -translate-x-1/2 text-center font-mono text-xs tracking-[0.14em] text-[#f2f7f1] whitespace-normal sm:tracking-[0.16em] sm:whitespace-nowrap"
              style={{ textShadow: '0 2px 12px rgba(0,0,0,0.98)' }}
            >
              {interactPrompt}
            </div>
          )}

          {/* Atmospheric Subtitle / 404 Discovery Whisper */}
          {hudState.whisperText && !hudState.activeInspect && !hudState.phoneUiOpen && (
            <div
              role="status"
              aria-live="polite"
              data-testid="whisper-caption"
              className="pointer-events-none fixed inset-x-0 bottom-20 flex flex-col items-center px-4 text-center sm:bottom-12 sm:px-6"
            >
              <p
                className={`max-w-xl font-display text-xl tracking-[0.04em] sm:text-[1.75rem] ${
                  hudState.whisperText.includes('404') || hudState.whisperText.includes('NO EXIT')
                    ? 'text-[#f0bcbc]'
                    : 'text-[#edf3ec]'
                }`}
                style={{ textShadow: '0 2px 16px rgba(0,0,0,0.98)' }}
              >
                {hudState.whisperText}
              </p>
              {hudState.whisperSubtext && (
                <p
                  className="mt-1 font-mono text-[10.5px] tracking-[0.16em] text-[#c4cfc4] sm:text-[11px] sm:tracking-[0.18em]"
                  style={{ textShadow: '0 2px 10px rgba(0,0,0,0.98)' }}
                >
                  {hudState.whisperSubtext}
                </p>
              )}
            </div>
          )}

          {/* Unlocked Mouse-Look Reminder */}
          {!isPointerLocked && !hudState.activeInspect && !hudState.phoneUiOpen && (
            <div className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-[#050606]/85 via-[#050606]/42 to-transparent px-4 pt-6 pb-3 text-center font-mono text-[10px] leading-snug tracking-[0.12em] text-[#c2cdc3] sm:pt-7 sm:pb-3.5 sm:text-[10.5px] sm:tracking-[0.15em]">
              <span style={{ textShadow: '0 1px 8px rgba(0,0,0,0.98)' }}>
                CLICK TO LOCK MOUSE · WASD MOVE · SHIFT RUN · E INTERACT · F FLASHLIGHT
              </span>
            </div>
          )}

          {/* === ENVIRONMENTAL 404 INSPECTION OVERLAY === */}
          {hudState.activeInspect && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="inspect-title"
              data-testid="inspect-modal"
              className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#060707]/88 p-4 sm:p-6"
            >
              <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto border border-[#444d45] bg-[#121413] p-5 sm:p-9 shadow-[0_24px_60px_rgba(0,0,0,0.94)]">
                <p className="font-mono text-[10.5px] tracking-[0.22em] text-[#aeb9af]">
                  {hudState.activeInspect.eyebrow}
                </p>
                <h2
                  id="inspect-title"
                  className="mt-2 font-display text-2xl font-semibold tracking-[0.02em] text-[#f0f3ef] sm:text-3xl"
                >
                  {hudState.activeInspect.title}
                </h2>
                <div className="mt-5 space-y-3.5 border-t border-white/10 pt-5 text-sm leading-relaxed text-[#d0d8cf]">
                  {hudState.activeInspect.lines.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
                {hudState.activeInspect.is404 && (
                  <p className="mt-5 font-mono text-[11px] tracking-[0.2em] text-[#eb6e6e]">
                    LOCATION NOT FOUND — 404
                  </p>
                )}
                <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <span className="font-mono text-[10.5px] tracking-[0.14em] text-[#a1ada2]">
                    PRESS E OR ESC TO STEP BACK
                  </span>
                  <button
                    type="button"
                    onClick={onCloseInspect}
                    className="border border-[#69786a] bg-[#0c0e0d] px-4 py-2 font-mono text-xs tracking-[0.16em] text-[#e8efe7] transition-colors duration-150 hover:border-[#a5b9a4] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] cursor-pointer whitespace-nowrap"
                  >
                    RETURN TO CORRIDOR
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* === EMERGENCY TELEPHONE OVERLAY (THE ONLY WAY OUT — CALL 100) === */}
          {hudState.phoneUiOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="phone-heading"
              data-testid="telephone-modal"
              className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#050606]/90 p-4 sm:p-6"
            >
              <div className="max-h-[92vh] w-full max-w-md overflow-y-auto border border-[#444c44] bg-[#101211] p-5 sm:p-8 shadow-[0_24px_64px_rgba(0,0,0,0.95)]">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10.5px] tracking-[0.22em] text-[#aeb9af]">
                    {hudState.phoneSource === 'red-room'
                      ? 'DOOR 007 · ROTARY LINE'
                      : 'RECEPTION · EMERGENCY STATION'}
                  </span>
                  <Phone
                    className={`h-4 w-4 ${
                      hudState.phoneRinging ? 'text-[#f05c5c]' : 'text-[#a8b5a9]'
                    }`}
                    aria-hidden="true"
                  />
                </div>

                <h2
                  id="phone-heading"
                  className="mt-2 font-display text-2xl font-semibold tracking-[0.02em] text-[#edf2ec] sm:text-3xl"
                >
                  EMERGENCY TELEPHONE
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-[#bec9bf]">
                  {hudState.phoneRinging
                    ? 'The receiver is rattling violently on its cradle. Someone—or something—is on the line.'
                    : 'A faint dial tone hums through the dusty Bakelite handset. Every door in this building leads to 404.'}
                </p>

                <div className="mt-6 flex flex-col gap-3">
                  {hudState.phoneRinging && (
                    <button
                      type="button"
                      data-testid="answer-phone-btn"
                      onClick={onAnswerPhoneWhisper}
                      className="w-full border border-[#8c4f4f] bg-[#1c1010] px-5 py-3 font-mono text-xs tracking-[0.18em] text-[#f0d0d0] transition-colors duration-150 hover:border-[#d65a5a] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] cursor-pointer whitespace-nowrap"
                    >
                      [ ANSWER RINGING LINE ]
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="call-100-btn"
                    onClick={onCall100Police}
                    className="w-full border border-[#7fa183] bg-[#142016] px-5 py-3.5 font-mono text-xs font-semibold tracking-[0.2em] text-[#eff7f0] transition-colors duration-150 hover:border-[#a9d4ad] hover:bg-[#1b2e1e] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9dc7a1] cursor-pointer whitespace-nowrap"
                  >
                    [ CALL 100 — POLICE ]
                  </button>

                  <a
                    href="/"
                    className="inline-flex w-full items-center justify-center gap-2 border border-[#3d463e] bg-transparent px-5 py-2.5 font-mono text-xs tracking-[0.18em] text-[#c1ccc2] transition-colors duration-150 hover:border-[#788879] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] whitespace-nowrap"
                  >
                    RETURN HOME
                  </a>

                  <button
                    type="button"
                    onClick={onClosePhone}
                    className="w-full border border-[#353d36] bg-transparent px-5 py-2.5 font-mono text-xs tracking-[0.18em] text-[#adb8ae] transition-colors duration-150 hover:border-[#687669] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] cursor-pointer whitespace-nowrap"
                  >
                    HANG UP
                  </button>
                </div>

                <p className="mt-5 font-mono text-[10px] tracking-[0.12em] text-[#98a499]">
                  FICTIONAL IN-GAME EMERGENCY DISPATCH · NO REAL CALL IS PLACED
                </p>
              </div>
            </div>
          )}
        </>
      )}

      {/* === CINEMATIC 6-STEP CALL 100 ESCAPE SEQUENCE OVERLAY === */}
      {phase === 'escaping' && (
        <div
          data-testid="escape-sequence-overlay"
          className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center px-6 text-center"
        >
          {/* Radiant whiteout curtain driven smoothly by escapeWhiteFade */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[#f6f8f6] transition-opacity duration-200"
            style={{ opacity: hudState.escapeWhiteFade }}
          />

          <div className="relative z-10 flex flex-col items-center">
            {(hudState.escapeStep === 'connecting' || hudState.escapeStep === 'silencing') && (
              <div className="mb-6 flex items-center gap-2" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-[#77d48b] animate-pulse" />
                <span className="h-2 w-2 rounded-full bg-[#77d48b] animate-pulse [animation-delay:180ms]" />
                <span className="h-2 w-2 rounded-full bg-[#77d48b] animate-pulse [animation-delay:360ms]" />
              </div>
            )}

            {hudState.whisperText && (
              <p
                className={`font-display text-3xl font-semibold tracking-[0.06em] sm:text-5xl transition-colors duration-500 ${
                  hudState.escapeWhiteFade > 0.55 ? 'text-[#161a17]' : 'text-[#eef4ee]'
                }`}
                style={
                  hudState.escapeWhiteFade > 0.55
                    ? undefined
                    : { textShadow: '0 3px 24px rgba(0,0,0,0.95)' }
                }
              >
                {hudState.whisperText}
              </p>
            )}

            {hudState.whisperSubtext && (
              <p
                className={`mt-3 font-mono text-xs tracking-[0.26em] transition-colors duration-500 ${
                  hudState.escapeWhiteFade > 0.55 ? 'text-[#48524a]' : 'text-[#a8bca9]'
                }`}
              >
                {hudState.whisperSubtext}
              </p>
            )}
          </div>
        </div>
      )}

      {/* === STEP 6: CLEAN BRIGHT ESCAPED SCREEN === */}
      {phase === 'escaped' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="escaped-heading"
          data-testid="escaped-screen"
          className="pointer-events-auto fixed inset-0 z-40 flex flex-col items-center justify-center overflow-y-auto bg-[#f6f8f6] px-5 py-8 text-center text-[#141816] sm:px-6"
        >
          <p className="font-mono text-[11px] tracking-[0.24em] text-[#49534b]">
            CALL 100 · CONNECTION TERMINATED
          </p>

          <h1
            id="escaped-heading"
            className="mt-4 max-w-2xl font-display text-3xl font-semibold leading-tight tracking-[0.03em] text-[#111513] sm:text-6xl"
          >
            YOU HAVE SUCCESSFULLY ESCAPED.
          </h1>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#3f4841]">
            The doors behind you never led outside. You found the only way out of the building.
          </p>

          <div className="mt-7 flex items-center gap-6 border-y border-[#141816]/15 py-4 font-mono text-xs tracking-[0.16em] text-[#3d463f] sm:mt-8 sm:gap-8">
            <div>
              <span className="block text-[10px] text-[#4e5950]">DOORS EXPLORED</span>
              <span className="mt-1 block text-base font-semibold tabular-nums text-[#141816]">
                {hudState.doorsExploredCount} / {totalDoors}
              </span>
            </div>
            <div className="h-7 w-px bg-[#141816]/15" />
            <div>
              <span className="block text-[10px] text-[#4e5950]">TIME INSIDE</span>
              <span className="mt-1 block text-base font-semibold tabular-nums text-[#141816]">
                {formatDuration(hudState.elapsed)}
              </span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:mt-8">
            <a
              href="/"
              data-testid="escaped-home-link"
              className="inline-flex items-center gap-2 border border-[#1a211c] bg-[#161c18] px-6 py-3.5 font-mono text-xs font-medium tracking-[0.2em] text-[#f5f8f5] transition-colors duration-150 hover:bg-[#2a362e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141816] whitespace-nowrap"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              HOME
            </a>

            <a
              href="https://www.google.com"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="open-google-link"
              className="inline-flex items-center gap-2 border border-[#1a211c]/55 bg-white px-6 py-3.5 font-mono text-xs font-medium tracking-[0.2em] text-[#141816] transition-colors duration-150 hover:border-[#141816] hover:bg-[#ebefeb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141816] whitespace-nowrap"
            >
              OPEN GOOGLE
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="border border-[#1a211c]/35 bg-transparent px-6 py-3.5 font-mono text-xs tracking-[0.2em] text-[#222924] transition-colors duration-150 hover:border-[#1a211c] hover:text-[#0d100e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141816] cursor-pointer whitespace-nowrap"
            >
              PLAY AGAIN
            </button>
          </div>

          {popupBlocked && (
            <p className="mt-4 font-mono text-[10.5px] tracking-[0.14em] text-[#4a544c]">
              Your browser blocked opening a new tab automatically — use OPEN GOOGLE or HOME above.
            </p>
          )}
        </div>
      )}

      {/* === PAUSE MENU === */}
      {phase === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-heading"
          data-testid="pause-modal"
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#060707]/88 p-4 sm:p-6"
        >
          <div className="max-h-[92vh] w-full max-w-sm overflow-y-auto border border-[#3a423b] bg-[#0d0f0e] p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.92)]">
            <p className="font-mono text-[10.5px] tracking-[0.22em] text-[#a7b3a8]">
              {locationLabel}
            </p>
            <h2
              id="pause-heading"
              className="mt-2 font-display text-3xl font-semibold tracking-[0.02em] text-[#edf2ec] sm:text-4xl"
            >
              PAUSED
            </h2>

            <div className="mt-4 flex items-center justify-between border-y border-white/[0.1] py-3 font-mono text-xs tracking-[0.14em] text-[#b4bfb5]">
              <span>DOORS EXPLORED</span>
              <span className="tabular-nums text-[#e6ede5]">
                {hudState.doorsExploredCount} / {totalDoors}
              </span>
            </div>

            {/* Sound Volume & Mute Controls inside Pause Menu */}
            <div className="mt-4 flex items-center justify-between gap-3 font-mono text-[11px] tracking-[0.14em] text-[#b4bfb5]">
              <label htmlFor="pause-volume-slider">AUDIO</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                  aria-pressed={isMuted}
                  onClick={onToggleMute}
                  className="flex h-7 w-7 items-center justify-center border border-white/20 bg-[#141715] text-[#d0dad0] hover:border-white/45 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] cursor-pointer"
                >
                  {isMuted ? (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <input
                  id="pause-volume-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={isMuted ? 0 : Math.round(volume * 100)}
                  onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                  className="h-1 w-20 accent-[#b2c2b3] cursor-pointer sm:w-24"
                />
                <span className="w-8 text-right tabular-nums text-[#dde5dd]">
                  {isMuted ? '0%' : `${Math.round(volume * 100)}%`}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full border border-[#6e7d6f] bg-[#141915] px-5 py-3 font-mono text-xs tracking-[0.18em] text-[#eef4ed] transition-colors duration-150 hover:border-[#a2baa2] hover:bg-[#1a221c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] cursor-pointer whitespace-nowrap"
              >
                RESUME
              </button>
              <a
                href="/"
                data-testid="pause-home-link"
                className="inline-flex w-full items-center justify-center gap-2 border border-[#455046] bg-[#101411] px-5 py-3 font-mono text-xs tracking-[0.18em] text-[#dce4db] transition-colors duration-150 hover:border-[#8c9d8d] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] whitespace-nowrap"
              >
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                RETURN HOME
              </a>
              <button
                type="button"
                onClick={onRestart}
                className="w-full border border-[#3a423b] bg-[#0b0d0c] px-5 py-3 font-mono text-xs tracking-[0.18em] text-[#c2cdc2] transition-colors duration-150 hover:border-[#7d8d7e] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] cursor-pointer whitespace-nowrap"
              >
                RESTART BUILDING
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full border border-[#323833] bg-transparent px-5 py-2.5 font-mono text-xs tracking-[0.18em] text-[#a7b3a8] transition-colors duration-150 hover:border-[#626f63] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95353] cursor-pointer whitespace-nowrap"
              >
                TITLE SCREEN
              </button>
            </div>

            <p className="mt-6 font-mono text-[10px] leading-relaxed tracking-[0.12em] text-[#98a499]">
              WASD MOVE · SHIFT RUN · MOUSE LOOK · E INTERACT · F LIGHT · M MUTE
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
