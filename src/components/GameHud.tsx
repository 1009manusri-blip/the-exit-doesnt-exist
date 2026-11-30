import { ExternalLink, Pause, Phone, Volume2, VolumeX } from 'lucide-react';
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
        <div className="pointer-events-auto relative flex h-full w-full flex-col justify-between p-8 sm:p-12 lg:p-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060707]/90 via-[#060707]/45 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#060707]/92 to-transparent"
          />

          <div className="relative z-10 flex items-center justify-between">
            <span className="font-mono text-[11px] tracking-[0.24em] text-[#7c877d]">
              SECTOR 404 · TEN DOORS · ONE LINE OUT
            </span>
          </div>

          <div className="relative z-10 my-auto max-w-xl pt-8">
            {/* Minimal custom SVG architectural doorway rule emblem */}
            <svg
              viewBox="0 0 180 14"
              aria-hidden="true"
              className="mb-5 h-3.5 w-44 text-[#a83232]"
            >
              <line x1="0" y1="7" x2="108" y2="7" stroke="currentColor" strokeWidth="1" />
              <rect x="116" y="2.5" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1" />
              <line x1="133" y1="7" x2="180" y2="7" stroke="#5b665c" strokeWidth="1" />
            </svg>

            <h1
              className="font-display text-5xl font-semibold leading-[0.94] tracking-[0.02em] text-[#e6ebe5] sm:text-6xl lg:text-[4.5rem]"
              style={{ textWrap: 'balance', textShadow: '0 4px 28px rgba(0,0,0,0.88)' }}
            >
              THE EXIT DOESN&apos;T EXIST
            </h1>

            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#adb7ae]">
              Find the right door. One of these will lead you out.
            </p>

            <div className="mt-9 flex items-center gap-4">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart();
                }}
                className="border border-[#627063] bg-[#0c0f0d]/95 px-7 py-3.5 font-mono text-xs font-medium tracking-[0.22em] text-[#e8eee7] transition-colors duration-150 hover:border-[#b83232] hover:bg-[#1a0d0d] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b83232] cursor-pointer whitespace-nowrap"
              >
                START EXPERIENCE
              </button>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.14em] text-[#8d988e]">
            <span>
              WASD Move · SHIFT Run · Mouse Look · E Interact · F Flashlight · ESC Pause
            </span>
            <span className="text-[#667167]">AUDIO ENABLES ON START</span>
          </div>
        </div>
      )}

      {/* === ACTIVE SURVIVAL HORROR HUD === */}
      {phase === 'playing' && (
        <>
          {/* Top-Left Minimal Diegetic Location & Doors Explored Counter */}
          <div className="pointer-events-none fixed top-5 left-5 flex flex-col gap-1">
            <span
              data-testid="hud-location"
              className="font-mono text-xs font-medium tracking-[0.2em] text-[#dce3db]"
              style={{ textShadow: '0 2px 10px rgba(0,0,0,0.95)' }}
            >
              {locationLabel}
            </span>
            <div
              className="flex items-center gap-2.5 font-mono text-[10.5px] tracking-[0.18em] text-[#8f9b90]"
              style={{ textShadow: '0 2px 8px rgba(0,0,0,0.95)' }}
            >
              <span>DOORS EXPLORED</span>
              <span
                data-testid="hud-doors-count"
                className="tabular-nums font-semibold text-[#d3dbd2]"
              >
                {hudState.doorsExploredCount} / {totalDoors}
              </span>
              {hudState.phoneRinging && (
                <span className="ml-1 inline-flex items-center gap-1 text-[#df5252]">
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  RINGING
                </span>
              )}
            </div>
          </div>

          {/* Top-Right Compact Audio (Mute + Volume Slider) & Pause Controls */}
          <div className="pointer-events-auto fixed top-5 right-5 flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 border border-white/15 bg-[#090b0a]/85 px-2.5 h-9">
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
                  e.currentTarget.blur();
                }}
                tabIndex={-1}
                className="h-1 w-16 accent-[#9aa89b] cursor-pointer"
                aria-label="Master volume"
              />
            </div>

            <button
              type="button"
              tabIndex={-1}
              aria-label={isMuted ? 'Unmute audio (M)' : 'Mute audio (M)'}
              title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="flex h-9 w-9 items-center justify-center border border-white/15 bg-[#090b0a]/85 text-[#c0cbc0] transition-colors duration-150 hover:border-white/40 hover:text-white cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game (Esc)"
              title="Pause (Esc)"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="flex h-9 w-9 items-center justify-center border border-white/15 bg-[#090b0a]/85 text-[#c0cbc0] transition-colors duration-150 hover:border-white/40 hover:text-white cursor-pointer"
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Bottom-Left Compact Flashlight & Sprint Stamina Indicator */}
          <div className="pointer-events-none fixed bottom-10 left-5 flex flex-col gap-2">
            <div
              className="flex items-center gap-2 font-mono text-[10.5px] tracking-[0.16em]"
              style={{ textShadow: '0 2px 8px rgba(0,0,0,0.95)' }}
            >
              {/* Custom inline SVG institutional flashlight icon */}
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className={`h-4 w-4 ${
                  hudState.flashlightOn ? 'text-[#e8d9b5]' : 'text-[#5b645c]'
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
              <span className={hudState.flashlightOn ? 'text-[#dfe5de]' : 'text-[#6c756d]'}>
                [F] {hudState.flashlightOn ? 'LIGHT ON' : 'LIGHT OFF'}
              </span>
            </div>

            {hudState.stamina < 0.98 && (
              <div className="h-1 w-28 bg-black/70 overflow-hidden">
                <div
                  className="h-full bg-[#b9c4b8] transition-all duration-100"
                  style={{ width: `${Math.round(hudState.stamina * 100)}%` }}
                />
              </div>
            )}
          </div>

          {/* Interactive Short Tutorial Strip (fades out cleanly after first 404 discovery) */}
          {tutorialHint && !hudState.activeInspect && !hudState.phoneUiOpen && (
            <div
              data-testid="tutorial-banner"
              className="pointer-events-none fixed top-16 left-5 max-w-md font-mono text-[10.5px] tracking-[0.14em] text-[#a7b3a8]"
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
              className="pointer-events-none fixed top-[55%] left-1/2 -translate-x-1/2 font-mono text-xs tracking-[0.16em] text-[#eef3ed] whitespace-nowrap"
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
              className="pointer-events-none fixed inset-x-0 bottom-12 flex flex-col items-center px-6 text-center"
            >
              <p
                className={`max-w-xl font-display text-2xl tracking-[0.04em] sm:text-[1.75rem] ${
                  hudState.whisperText.includes('404') || hudState.whisperText.includes('NO EXIT')
                    ? 'text-[#e3b2b2]'
                    : 'text-[#e6ece5]'
                }`}
                style={{ textShadow: '0 2px 16px rgba(0,0,0,0.98)' }}
              >
                {hudState.whisperText}
              </p>
              {hudState.whisperSubtext && (
                <p
                  className="mt-1 font-mono text-[11px] tracking-[0.18em] text-[#b4bfb4]"
                  style={{ textShadow: '0 2px 10px rgba(0,0,0,0.98)' }}
                >
                  {hudState.whisperSubtext}
                </p>
              )}
            </div>
          )}

          {/* Unlocked Mouse-Look Reminder */}
          {!isPointerLocked && !hudState.activeInspect && !hudState.phoneUiOpen && (
            <div className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-[#050606]/82 via-[#050606]/38 to-transparent pt-7 pb-3.5 font-mono text-[10.5px] tracking-[0.15em] text-[#b4bfb5]">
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
              className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#060707]/88 p-6"
            >
              <div className="w-full max-w-lg border border-[#3a403a] bg-[#121413] p-7 sm:p-9 shadow-[0_24px_60px_rgba(0,0,0,0.94)]">
                <p className="font-mono text-[10.5px] tracking-[0.22em] text-[#96a197]">
                  {hudState.activeInspect.eyebrow}
                </p>
                <h2
                  id="inspect-title"
                  className="mt-2 font-display text-3xl font-semibold tracking-[0.02em] text-[#eaece9]"
                >
                  {hudState.activeInspect.title}
                </h2>
                <div className="mt-5 space-y-3.5 border-t border-white/10 pt-5 text-sm leading-relaxed text-[#c6cec5]">
                  {hudState.activeInspect.lines.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
                {hudState.activeInspect.is404 && (
                  <p className="mt-5 font-mono text-[11px] tracking-[0.2em] text-[#c95252]">
                    LOCATION NOT FOUND — 404
                  </p>
                )}
                <div className="mt-7 flex items-center justify-between border-t border-white/10 pt-4">
                  <span className="font-mono text-[10.5px] tracking-[0.14em] text-[#7a857b]">
                    PRESS E OR ESC TO STEP BACK
                  </span>
                  <button
                    type="button"
                    onClick={onCloseInspect}
                    className="border border-[#556156] bg-[#0c0e0d] px-4 py-2 font-mono text-xs tracking-[0.16em] text-[#e1e8e0] transition-colors duration-150 hover:border-[#95a894] hover:text-white cursor-pointer whitespace-nowrap"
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
              className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#050606]/90 p-6"
            >
              <div className="w-full max-w-md border border-[#3a3f3a] bg-[#101211] p-7 sm:p-8 shadow-[0_24px_64px_rgba(0,0,0,0.95)]">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10.5px] tracking-[0.22em] text-[#8d988e]">
                    {hudState.phoneSource === 'red-room'
                      ? 'DOOR 007 · ROTARY LINE'
                      : 'RECEPTION · EMERGENCY STATION'}
                  </span>
                  <Phone
                    className={`h-4 w-4 ${
                      hudState.phoneRinging ? 'text-[#e04848]' : 'text-[#8e998f]'
                    }`}
                    aria-hidden="true"
                  />
                </div>

                <h2
                  id="phone-heading"
                  className="mt-2 font-display text-3xl font-semibold tracking-[0.02em] text-[#e7ece6]"
                >
                  EMERGENCY TELEPHONE
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-[#a8b3a9]">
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
                      className="w-full border border-[#734242] bg-[#1c1010] px-5 py-3 font-mono text-xs tracking-[0.18em] text-[#e8c6c6] transition-colors duration-150 hover:border-[#b84646] hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      [ ANSWER RINGING LINE ]
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="call-100-btn"
                    onClick={onCall100Police}
                    className="w-full border border-[#6e8a71] bg-[#142016] px-5 py-3.5 font-mono text-xs font-semibold tracking-[0.2em] text-[#e9f2ea] transition-colors duration-150 hover:border-[#9dc7a1] hover:bg-[#1b2e1e] hover:text-white cursor-pointer whitespace-nowrap"
                  >
                    [ CALL 100 — POLICE ]
                  </button>

                  <button
                    type="button"
                    onClick={onClosePhone}
                    className="w-full border border-[#2a302b] bg-transparent px-5 py-2.5 font-mono text-xs tracking-[0.18em] text-[#848f85] transition-colors duration-150 hover:border-[#556156] hover:text-[#d0d8cf] cursor-pointer whitespace-nowrap"
                  >
                    HANG UP
                  </button>
                </div>

                <p className="mt-5 font-mono text-[10px] tracking-[0.12em] text-[#606a61]">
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
          className="pointer-events-auto fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#f6f8f6] px-6 text-center text-[#141816]"
        >
          <p className="font-mono text-[11px] tracking-[0.26em] text-[#5c685e]">
            CALL 100 · CONNECTION TERMINATED
          </p>

          <h1
            id="escaped-heading"
            className="mt-4 max-w-2xl font-display text-4xl font-semibold leading-tight tracking-[0.03em] text-[#111513] sm:text-6xl"
          >
            YOU HAVE SUCCESSFULLY ESCAPED.
          </h1>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#4f5951]">
            The doors behind you never led outside. You found the only way out of the building.
          </p>

          <div className="mt-8 flex items-center gap-8 border-y border-[#141816]/12 py-4 font-mono text-xs tracking-[0.16em] text-[#4c564e]">
            <div>
              <span className="block text-[10px] text-[#768278]">DOORS EXPLORED</span>
              <span className="mt-1 block text-base font-semibold tabular-nums text-[#141816]">
                {hudState.doorsExploredCount} / {totalDoors}
              </span>
            </div>
            <div className="h-7 w-px bg-[#141816]/12" />
            <div>
              <span className="block text-[10px] text-[#768278]">TIME INSIDE</span>
              <span className="mt-1 block text-base font-semibold tabular-nums text-[#141816]">
                {formatDuration(hudState.elapsed)}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="https://www.google.com"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="open-google-link"
              className="inline-flex items-center gap-2 border border-[#1a211c] bg-[#161c18] px-7 py-3.5 font-mono text-xs font-medium tracking-[0.2em] text-[#f5f8f5] transition-colors duration-150 hover:bg-[#2a362e] whitespace-nowrap"
            >
              OPEN GOOGLE
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="border border-[#1a211c]/25 bg-transparent px-6 py-3.5 font-mono text-xs tracking-[0.2em] text-[#2c342e] transition-colors duration-150 hover:border-[#1a211c] hover:text-[#0d100e] cursor-pointer whitespace-nowrap"
            >
              PLAY AGAIN
            </button>
          </div>

          {popupBlocked && (
            <p className="mt-4 font-mono text-[10.5px] tracking-[0.14em] text-[#6a756c]">
              Your browser blocked opening a new tab automatically — use OPEN GOOGLE above.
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
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#060707]/88 p-6"
        >
          <div className="w-full max-w-sm border border-[#2d332e] bg-[#0d0f0e] p-7 shadow-[0_24px_60px_rgba(0,0,0,0.92)]">
            <p className="font-mono text-[10.5px] tracking-[0.22em] text-[#7a857b]">
              {locationLabel}
            </p>
            <h2
              id="pause-heading"
              className="mt-2 font-display text-4xl font-semibold tracking-[0.02em] text-[#e3e8e2]"
            >
              PAUSED
            </h2>

            <div className="mt-4 flex items-center justify-between border-y border-white/[0.08] py-3 font-mono text-xs tracking-[0.14em] text-[#8d988e]">
              <span>DOORS EXPLORED</span>
              <span className="tabular-nums text-[#d8dfd7]">
                {hudState.doorsExploredCount} / {totalDoors}
              </span>
            </div>

            {/* Sound Volume Control inside Pause Menu */}
            <div className="mt-4 flex items-center justify-between gap-3 font-mono text-[11px] tracking-[0.14em] text-[#8d988e]">
              <label htmlFor="pause-volume-slider">AUDIO VOLUME</label>
              <div className="flex items-center gap-2">
                <input
                  id="pause-volume-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={isMuted ? 0 : Math.round(volume * 100)}
                  onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                  className="h-1 w-24 accent-[#9aa89b] cursor-pointer"
                />
                <span className="w-8 text-right tabular-nums text-[#c5cfc5]">
                  {isMuted ? '0%' : `${Math.round(volume * 100)}%`}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full border border-[#5c685d] bg-[#141915] px-5 py-3 font-mono text-xs tracking-[0.18em] text-[#e5ebe4] transition-colors duration-150 hover:border-[#94ab94] hover:bg-[#1a221c] cursor-pointer whitespace-nowrap"
              >
                RESUME
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full border border-[#2c332d] bg-[#0b0d0c] px-5 py-3 font-mono text-xs tracking-[0.18em] text-[#b4bfb4] transition-colors duration-150 hover:border-[#6f7e70] hover:text-white cursor-pointer whitespace-nowrap"
              >
                RESTART BUILDING
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full border border-[#252a26] bg-transparent px-5 py-2.5 font-mono text-xs tracking-[0.18em] text-[#7d887e] transition-colors duration-150 hover:border-[#515c52] hover:text-[#cbd3ca] cursor-pointer whitespace-nowrap"
              >
                TITLE SCREEN
              </button>
            </div>

            <p className="mt-6 font-mono text-[10px] leading-relaxed tracking-[0.12em] text-[#636d64]">
              WASD MOVE · SHIFT RUN · MOUSE LOOK · E INTERACT · F LIGHT · M MUTE
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
