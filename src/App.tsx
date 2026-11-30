/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { spatialHorrorAudio } from './audio/spatialHorrorAudio';
import { GameHud } from './components/GameHud';
import { LastTransmission404 } from './components/LastTransmission404';
import {
  GamePhase,
  HorrorWorldState,
  InteractableId,
  answerRingingPhoneWhisper,
  createInitialHorrorState,
  triggerCall100Escape,
} from './game/worldLogic';
import { HorrorScene } from './scene/HorrorScene';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

function getRequestedRouteInfo(): { pathname: string; isMissingRoute: boolean } {
  if (typeof window === 'undefined') {
    return { pathname: '/', isMissingRoute: false };
  }
  const pathname = window.location.pathname || '/';
  const isMissingRoute = pathname !== '/' && pathname !== '/index.html';
  return { pathname, isMissingRoute };
}

export default function App() {
  const { pathname: requestedPath, isMissingRoute } = getRequestedRouteInfo();

  if (isMissingRoute) {
    return <LastTransmission404 requestedPath={requestedPath} />;
  }

  return <MainGameExperience requestedPath={requestedPath} isMissingRoute={false} />;
}

function MainGameExperience({
  requestedPath,
  isMissingRoute,
}: {
  requestedPath: string;
  isMissingRoute: boolean;
}) {
  const [phase, setPhase] = useState<GamePhase>(() => (shouldAutostart() ? 'playing' : 'title'));
  const worldStateRef = useRef<HorrorWorldState>(createInitialHorrorState());
  const [hudState, setHudState] = useState<HorrorWorldState>(worldStateRef.current);
  const [interactPrompt, setInteractPrompt] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.72);
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);

  // Mirror game state & horror metrics onto document.body data attributes
  useEffect(() => {
    document.body.dataset.state = phase === 'escaped' ? 'gameover' : phase;
    document.body.dataset.phase = phase;
  }, [phase]);

  useEffect(() => {
    document.body.dataset.room = hudState.currentRoomId;
    document.body.dataset.doorsExplored = String(hudState.doorsExploredCount);
    document.body.dataset.distortion = String(hudState.buildingDistortion);
    document.body.dataset.entity = hudState.entityMode;
    document.body.dataset.escapeStep = hudState.escapeStep;
    document.body.dataset.phoneUi = hudState.phoneUiOpen ? 'open' : 'closed';
  }, [hudState]);

  useEffect(() => {
    const onLockChange = () => {
      setIsPointerLocked(Boolean(document.pointerLockElement));
    };
    document.addEventListener('pointerlockchange', onLockChange);
    return () => document.removeEventListener('pointerlockchange', onLockChange);
  }, []);

  useEffect(() => {
    return () => {
      spatialHorrorAudio.dispose();
    };
  }, []);

  const startExperience = useCallback(() => {
    document.body.dataset.state = 'playing';
    document.body.dataset.phase = 'playing';
    spatialHorrorAudio.initAndStart();
    spatialHorrorAudio.resetHorrorAmbience();
    spatialHorrorAudio.setPaused(false);
    setPhase('playing');
  }, []);

  const handlePause = useCallback(() => {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
    spatialHorrorAudio.setPaused(true);
    setPhase('paused');
  }, []);

  const handleResume = useCallback(() => {
    spatialHorrorAudio.initAndStart();
    spatialHorrorAudio.setPaused(false);
    setPhase('playing');
  }, []);

  const handleRestart = useCallback(() => {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
    const fresh = createInitialHorrorState();
    worldStateRef.current = fresh;
    setHudState(fresh);
    setInteractPrompt(null);
    setPopupBlocked(false);
    setResetCounter((c) => c + 1);
    spatialHorrorAudio.initAndStart();
    spatialHorrorAudio.resetHorrorAmbience();
    spatialHorrorAudio.setPaused(false);
    setPhase('playing');
  }, []);

  const handleReturnTitle = useCallback(() => {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
    const fresh = createInitialHorrorState();
    worldStateRef.current = fresh;
    setHudState(fresh);
    setInteractPrompt(null);
    setPopupBlocked(false);
    setResetCounter((c) => c + 1);
    spatialHorrorAudio.setPaused(true);
    setPhase('title');
  }, []);

  const handleToggleMute = useCallback(() => {
    spatialHorrorAudio.initAndStart();
    const muted = spatialHorrorAudio.toggleMute();
    setIsMuted(muted);
  }, []);

  const handleChangeVolume = useCallback((nextVol: number) => {
    spatialHorrorAudio.initAndStart();
    const clamped = spatialHorrorAudio.setVolume(nextVol);
    setVolume(clamped);
    setIsMuted(spatialHorrorAudio.isMuted());
  }, []);

  const handleCloseInspect = useCallback(() => {
    const next: HorrorWorldState = { ...worldStateRef.current, activeInspect: null };
    worldStateRef.current = next;
    setHudState(next);
  }, []);

  const handleClosePhone = useCallback(() => {
    const next: HorrorWorldState = {
      ...worldStateRef.current,
      phoneUiOpen: false,
      phoneSource: null,
    };
    worldStateRef.current = next;
    setHudState(next);
  }, []);

  const handleAnswerPhoneWhisper = useCallback(() => {
    spatialHorrorAudio.initAndStart();
    const res = answerRingingPhoneWhisper(worldStateRef.current);
    worldStateRef.current = res.state;
    spatialHorrorAudio.playDistortedWhisper();
    setHudState(res.state);
  }, []);

  const handleCall100Police = useCallback(() => {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
    spatialHorrorAudio.initAndStart();
    const res = triggerCall100Escape(worldStateRef.current);
    worldStateRef.current = res.state;
    spatialHorrorAudio.playEscapeDial();
    setInteractPrompt(null);
    setHudState(res.state);
    setPhase('escaping');
  }, []);

  const handleEscapeComplete = useCallback((finalState: HorrorWorldState) => {
    const completed: HorrorWorldState = {
      ...finalState,
      escapeGoogleTriggered: true,
    };
    worldStateRef.current = completed;
    setHudState(completed);
    setPhase('escaped');

    // Automatically attempt to open https://www.google.com in a new tab after explicit CALL 100 confirmation;
    // if blocked by iframe/browser popup policy, display the clear fallback OPEN GOOGLE link.
    try {
      const opened = window.open('https://www.google.com', '_blank', 'noopener,noreferrer');
      if (!opened) {
        setPopupBlocked(true);
      }
    } catch {
      setPopupBlocked(true);
    }
  }, []);

  const handleSyncHud = useCallback(
    (snapshot: {
      prompt: string | null;
      targetId: InteractableId | null;
      state: HorrorWorldState;
    }) => {
      setInteractPrompt(snapshot.prompt);
      setHudState(snapshot.state);
    },
    []
  );

  // Title Enter/Space start handshake + global M mute + Pause Esc resume
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        const active = document.activeElement;
        if (
          active &&
          (active.tagName === 'A' ||
            (active.tagName === 'BUTTON' && active.getAttribute('data-start') !== 'true') ||
            active.tagName === 'INPUT')
        ) {
          return;
        }
        e.preventDefault();
        startExperience();
      } else if (phase === 'paused' && (e.code === 'Escape' || e.code === 'KeyP')) {
        e.preventDefault();
        handleResume();
      } else if (e.code === 'KeyM' && !e.repeat) {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, startExperience, handleResume, handleToggleMute]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#060808] text-[#d4dcd3]">
      <HorrorScene
        phase={phase}
        worldStateRef={worldStateRef}
        hudState={hudState}
        resetCounter={resetCounter}
        onSyncHud={handleSyncHud}
        onPauseToggle={handlePause}
        onEscapeComplete={handleEscapeComplete}
      />

      <GameHud
        phase={phase}
        hudState={hudState}
        interactPrompt={interactPrompt}
        isMuted={isMuted}
        volume={volume}
        isPointerLocked={isPointerLocked}
        popupBlocked={popupBlocked}
        requestedPath={requestedPath}
        isMissingRoute={isMissingRoute}
        onStart={startExperience}
        onResume={handleResume}
        onRestart={handleRestart}
        onReturnTitle={handleReturnTitle}
        onPause={handlePause}
        onToggleMute={handleToggleMute}
        onChangeVolume={handleChangeVolume}
        onCloseInspect={handleCloseInspect}
        onClosePhone={handleClosePhone}
        onAnswerPhoneWhisper={handleAnswerPhoneWhisper}
        onCall100Police={handleCall100Police}
      />
    </div>
  );
}
