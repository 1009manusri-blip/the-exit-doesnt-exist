import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { spatialHorrorAudio } from '../audio/spatialHorrorAudio';
import {
  GamePhase,
  HorrorWorldState,
  InteractableId,
  PLAYER_SPAWN,
  ROOM_BY_ID,
  Vec2,
  WorldEventTrigger,
  findTargetedInteractable,
  interactWithTarget,
  resolvePlayerMovement,
  stepEscapeSequence,
  stepHorrorWorld,
} from '../game/worldLogic';

interface PlayerRigProps {
  phase: GamePhase;
  worldStateRef: React.MutableRefObject<HorrorWorldState>;
  resetCounter: number;
  onSyncHud: (snapshot: {
    prompt: string | null;
    targetId: InteractableId | null;
    state: HorrorWorldState;
  }) => void;
  onPauseToggle: () => void;
  onEscapeComplete: (finalState: HorrorWorldState) => void;
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _lookDir = new THREE.Vector3();
const _flashTargetPos = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

export function PlayerRig({
  phase,
  worldStateRef,
  resetCounter,
  onSyncHud,
  onPauseToggle,
  onEscapeComplete,
}: PlayerRigProps) {
  const { camera, gl } = useThree();
  const flashLightRef = useRef<THREE.SpotLight>(null);
  const flashTargetRef = useRef<THREE.Object3D>(null);

  const playerPosRef = useRef<Vec2>({ x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z });
  const yawRef = useRef<number>(PLAYER_SPAWN.yaw);
  const pitchRef = useRef<number>(PLAYER_SPAWN.pitch);
  const keysRef = useRef<Set<string>>(new Set());
  const draggingRef = useRef(false);
  const stepAccumRef = useRef(0);
  const bobPhaseRef = useRef(0);
  const hudThrottleRef = useRef(0);
  const targetIdRef = useRef<InteractableId | null>(null);
  const lastPromptRef = useRef<string | null>(null);
  const lastRoomThemeRef = useRef<string>('corridor');
  const ringIntervalRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const touchPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const onSyncHudRef = useRef(onSyncHud);
  onSyncHudRef.current = onSyncHud;
  const onPauseToggleRef = useRef(onPauseToggle);
  onPauseToggleRef.current = onPauseToggle;
  const onEscapeCompleteRef = useRef(onEscapeComplete);
  onEscapeCompleteRef.current = onEscapeComplete;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  // Reset player transform on restart
  useEffect(() => {
    playerPosRef.current = { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z };
    yawRef.current = PLAYER_SPAWN.yaw;
    pitchRef.current = PLAYER_SPAWN.pitch;
    stepAccumRef.current = 0;
    bobPhaseRef.current = 0;
    keysRef.current.clear();
    camera.position.set(PLAYER_SPAWN.x, PLAYER_SPAWN.y, PLAYER_SPAWN.z);
    _euler.set(PLAYER_SPAWN.pitch, PLAYER_SPAWN.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(_euler);
    document.body.dataset.pos = `${PLAYER_SPAWN.x.toFixed(2)},${PLAYER_SPAWN.z.toFixed(2)}`;
  }, [resetCounter, camera]);

  const dispatchAudioEvents = (events: WorldEventTrigger[]) => {
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'door_creak':
          if (ev.position) spatialHorrorAudio.playDoorCreak(ev.position);
          break;
        case 'door_slam':
          if (ev.position) spatialHorrorAudio.playDoorSlam(ev.position);
          break;
        case 'door_locked':
          if (ev.position) spatialHorrorAudio.playDoorLocked(ev.position);
          break;
        case 'light_flicker':
          if (ev.position) spatialHorrorAudio.playLightFlicker(ev.position);
          break;
        case 'footsteps_distant':
          if (ev.position) spatialHorrorAudio.playDistantFootsteps(ev.position, false);
          break;
        case 'footsteps_above':
          if (ev.position) spatialHorrorAudio.playDistantFootsteps(ev.position, true);
          break;
        case 'metal_bang':
          if (ev.position) spatialHorrorAudio.playMetalBang(ev.position);
          break;
        case 'phone_ring':
          spatialHorrorAudio.playPhoneRing(ev.position);
          break;
        case 'whisper_phone':
          spatialHorrorAudio.playDistortedWhisper();
          break;
        case 'tv_turn_on':
          if (ev.position) spatialHorrorAudio.playTvSnapOn(ev.position);
          break;
        case 'elevator_chime':
          if (ev.position) spatialHorrorAudio.playElevatorChime(ev.position);
          break;
        case 'entity_appear':
          if (ev.position) spatialHorrorAudio.playEntityPresence(ev.position, false);
          break;
        case 'entity_vanish':
          if (ev.position) spatialHorrorAudio.playEntityPresence(ev.position, true);
          break;
        case 'distant_scream':
          if (ev.position) spatialHorrorAudio.playDistantScream(ev.position);
          break;
        case 'silence_drop':
          if (worldStateRef.current.escapeActive) {
            spatialHorrorAudio.fadeOutHorrorForEscape();
          } else {
            spatialHorrorAudio.triggerTensionSilence(2.2);
          }
          break;
        case 'discovery_404':
          spatialHorrorAudio.playDiscovery404();
          break;
        case 'escape_dial':
          spatialHorrorAudio.playEscapeDial();
          break;
        case 'escape_connected':
          spatialHorrorAudio.playEscapeConnectedChord();
          break;
        case 'escape_light_on':
          spatialHorrorAudio.playCorridorLightSwitchOn();
          break;
        default:
          break;
      }
    }
  };

  // Bind keyboard, pointer lock, and drag-look listeners
  useEffect(() => {
    const dom = gl.domElement;

    const handleInteract = () => {
      const ws = worldStateRef.current;
      if (ws.escapeActive) return;

      if (ws.activeInspect) {
        worldStateRef.current = { ...ws, activeInspect: null };
        onSyncHudRef.current({
          prompt: lastPromptRef.current,
          targetId: targetIdRef.current,
          state: worldStateRef.current,
        });
        return;
      }
      if (ws.phoneUiOpen) return;
      if (!targetIdRef.current) return;

      const result = interactWithTarget(ws, targetIdRef.current);
      worldStateRef.current = result.state;
      if (result.state.phoneUiOpen && document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
      dispatchAudioEvents(result.events);
      onSyncHudRef.current({
        prompt: result.state.phoneUiOpen ? null : lastPromptRef.current,
        targetId: targetIdRef.current,
        state: result.state,
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'playing') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'KeyP' || e.code === 'Escape') {
        const ws = worldStateRef.current;
        if (ws.phoneUiOpen) {
          worldStateRef.current = { ...ws, phoneUiOpen: false, phoneSource: null };
          onSyncHudRef.current({
            prompt: lastPromptRef.current,
            targetId: targetIdRef.current,
            state: worldStateRef.current,
          });
          return;
        }
        if (ws.activeInspect) {
          worldStateRef.current = { ...ws, activeInspect: null };
          onSyncHudRef.current({
            prompt: lastPromptRef.current,
            targetId: targetIdRef.current,
            state: worldStateRef.current,
          });
          return;
        }
        onPauseToggleRef.current();
        return;
      }

      if (e.code === 'KeyE' && !e.repeat) {
        handleInteract();
        return;
      }

      if (e.code === 'KeyF' && !e.repeat && !worldStateRef.current.phoneUiOpen) {
        spatialHorrorAudio.playFlashlightClick();
        worldStateRef.current = {
          ...worldStateRef.current,
          flashlightOn: !worldStateRef.current.flashlightOn,
        };
        onSyncHudRef.current({
          prompt: lastPromptRef.current,
          targetId: targetIdRef.current,
          state: worldStateRef.current,
        });
        return;
      }

      keysRef.current.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      draggingRef.current = false;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (phaseRef.current !== 'playing') return;
      if (worldStateRef.current.activeInspect || worldStateRef.current.phoneUiOpen) return;
      if (e.button !== 0) return;

      draggingRef.current = true;
      if (document.pointerLockElement !== dom && dom.requestPointerLock) {
        try {
          const maybePromise = dom.requestPointerLock() as unknown as Promise<void> | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // Fallback drag-look stays active
        }
      }
    };

    const onMouseUp = () => {
      draggingRef.current = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (phaseRef.current !== 'playing') return;
      if (worldStateRef.current.activeInspect || worldStateRef.current.phoneUiOpen) return;
      const locked = document.pointerLockElement === dom;
      if (!locked && !draggingRef.current) return;

      const sensitivity = locked ? 0.0021 : 0.0036;
      yawRef.current -= e.movementX * sensitivity;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current - e.movementY * sensitivity,
        -1.22,
        1.18
      );
    };

    const onTouchStart = (e: TouchEvent) => {
      if (phaseRef.current !== 'playing') return;
      if (worldStateRef.current.activeInspect || worldStateRef.current.phoneUiOpen) return;
      if (e.touches.length === 1) {
        touchPosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (phaseRef.current !== 'playing') return;
      if (worldStateRef.current.activeInspect || worldStateRef.current.phoneUiOpen) return;
      if (e.touches.length !== 1 || !touchPosRef.current) return;
      const dx = e.touches[0].clientX - touchPosRef.current.x;
      const dy = e.touches[0].clientY - touchPosRef.current.y;
      touchPosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      yawRef.current -= dx * 0.0052;
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - dy * 0.0042, -1.22, 1.18);
    };

    const onTouchEnd = () => {
      touchPosRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onBlur);
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onBlur);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [gl, worldStateRef]);

  useEffect(() => {
    if (flashLightRef.current && flashTargetRef.current) {
      flashLightRef.current.target = flashTargetRef.current;
    }
  }, []);

  useFrame((state, delta) => {
    const rawDt = Math.min(Math.max(delta, 0.001), 0.25);
    const t = state.clock.elapsedTime;
    const ws = worldStateRef.current;

    if (phaseRef.current === 'title') {
      const motionScale = reducedMotionRef.current ? 0 : 1;
      camera.position.set(
        PLAYER_SPAWN.x + Math.sin(t * 0.22) * 0.18 * motionScale,
        PLAYER_SPAWN.y + Math.sin(t * 0.55) * 0.035 * motionScale,
        PLAYER_SPAWN.z - Math.sin(t * 0.16) * 0.35 * motionScale
      );
      _euler.set(
        -0.02 + Math.sin(t * 0.3) * 0.015 * motionScale,
        Math.sin(t * 0.18) * 0.08 * motionScale,
        0,
        'YXZ'
      );
      camera.quaternion.setFromEuler(_euler);
      if (flashLightRef.current) {
        flashLightRef.current.intensity = 2.0;
        flashLightRef.current.position.copy(camera.position);
        if (flashTargetRef.current) {
          flashTargetRef.current.position.set(0.3, 1.4, 2);
        }
      }
      return;
    }

    if (phaseRef.current === 'paused' || phaseRef.current === 'escaped') {
      return;
    }

    // === CINEMATIC CALL 100 — POLICE ESCAPE SEQUENCE ===
    if (phaseRef.current === 'escaping' || ws.escapeActive) {
      const subSteps = Math.max(1, Math.ceil(rawDt / 0.05));
      const stepDt = rawDt / subSteps;
      let cur = ws;
      let completed = false;
      const evs: WorldEventTrigger[] = [];

      for (let s = 0; s < subSteps; s++) {
        const res = stepEscapeSequence(cur, stepDt);
        cur = res.state;
        evs.push(...res.events);
        if (res.phaseCompleted) {
          completed = true;
          break;
        }
      }

      worldStateRef.current = cur;
      dispatchAudioEvents(evs);

      // Gently turn player gaze down the corridor toward the illuminating lights & radiant white door
      yawRef.current = THREE.MathUtils.damp(yawRef.current, 0, 1.8, rawDt);
      pitchRef.current = THREE.MathUtils.damp(pitchRef.current, 0.01, 1.8, rawDt);
      playerPosRef.current = {
        x: THREE.MathUtils.damp(playerPosRef.current.x, 0, 1.1, rawDt),
        z: playerPosRef.current.z,
      };
      camera.position.set(playerPosRef.current.x, PLAYER_SPAWN.y, playerPosRef.current.z);
      _euler.set(pitchRef.current, yawRef.current, 0, 'YXZ');
      camera.quaternion.setFromEuler(_euler);

      if (flashLightRef.current) {
        flashLightRef.current.intensity = THREE.MathUtils.damp(
          flashLightRef.current.intensity,
          0,
          3,
          rawDt
        );
      }

      hudThrottleRef.current += rawDt;
      if (
        completed ||
        cur.escapeStep !== ws.escapeStep ||
        cur.escapeLightsLitCount !== ws.escapeLightsLitCount ||
        hudThrottleRef.current >= 0.09
      ) {
        hudThrottleRef.current = 0;
        onSyncHudRef.current({ prompt: null, targetId: null, state: cur });
      }

      if (completed) {
        onEscapeCompleteRef.current(cur);
      }
      return;
    }

    // === ACTIVE FIRST-PERSON SURVIVAL HORROR LOOP ===
    const keys = keysRef.current;
    const modalOpen = ws.activeInspect !== null || ws.phoneUiOpen;
    const subSteps = Math.max(1, Math.ceil(rawDt / 0.05));
    const stepDt = rawDt / subSteps;

    let currentState = ws;
    const collectedEvents: WorldEventTrigger[] = [];
    let activeSprint = false;

    for (let s = 0; s < subSteps; s++) {
      let movedThisStep = 0;
      if (!modalOpen) {
        const turnSpeed = 1.75;
        if (keys.has('ArrowLeft') || keys.has('KeyQ')) yawRef.current += turnSpeed * stepDt;
        if (keys.has('ArrowRight')) yawRef.current -= turnSpeed * stepDt;

        _forward.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current));
        _right.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current));
        _move.set(0, 0, 0);

        if (keys.has('KeyW') || keys.has('ArrowUp')) _move.add(_forward);
        if (keys.has('KeyS') || keys.has('ArrowDown')) _move.sub(_forward);
        if (keys.has('KeyD')) _move.add(_right);
        if (keys.has('KeyA')) _move.sub(_right);

        if (_move.lengthSq() > 0.0001) {
          _move.normalize();
          const wantsSprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
          const canSprint = wantsSprint && currentState.stamina > 0.06;
          activeSprint = canSprint;
          const speed = canSprint ? 4.1 : 2.45;
          const cur = playerPosRef.current;
          const resolved = resolvePlayerMovement(
            cur,
            { x: cur.x + _move.x * speed * stepDt, z: cur.z + _move.z * speed * stepDt },
            currentState
          );
          movedThisStep = Math.hypot(resolved.x - cur.x, resolved.z - cur.z);
          playerPosRef.current = resolved;
          stepAccumRef.current += movedThisStep;
          bobPhaseRef.current += movedThisStep * (canSprint ? 3.5 : 3.0);

          const strideLen = canSprint ? 1.35 : 1.55;
          if (stepAccumRef.current >= strideLen) {
            stepAccumRef.current -= strideLen;
            spatialHorrorAudio.playFootstep(canSprint);
          }
        }
      }

      const lookX = -Math.sin(yawRef.current) * Math.cos(pitchRef.current);
      const lookZ = -Math.cos(yawRef.current) * Math.cos(pitchRef.current);
      const stepped = stepHorrorWorld(
        currentState,
        playerPosRef.current,
        { x: lookX, z: lookZ },
        stepDt,
        activeSprint,
        movedThisStep
      );
      currentState = stepped.state;
      if (stepped.events.length > 0) {
        collectedEvents.push(...stepped.events);
      }
    }

    worldStateRef.current = currentState;

    // Periodic telephone bell ring while phoneRinging is true
    if (currentState.phoneRinging) {
      ringIntervalRef.current += rawDt;
      if (ringIntervalRef.current >= 3.4) {
        ringIntervalRef.current = 0;
        spatialHorrorAudio.playPhoneRing({ x: 1.72, y: 1.05, z: 8.95 });
      }
    } else {
      ringIntervalRef.current = 0;
    }

    // Room-specific ambient soundscape switching
    const roomTheme =
      currentState.currentRoomId !== 'corridor' && currentState.currentRoomId !== 'reception'
        ? ROOM_BY_ID[currentState.currentRoomId].ambientTheme
        : 'corridor';
    if (roomTheme !== lastRoomThemeRef.current) {
      lastRoomThemeRef.current = roomTheme;
      spatialHorrorAudio.setRoomAmbience(roomTheme);
    }

    // Subtle FOV kick while sprinting (disabled when prefers-reduced-motion is active)
    const perspCam = camera as THREE.PerspectiveCamera;
    if (perspCam.isPerspectiveCamera) {
      const targetFov = activeSprint && !reducedMotionRef.current ? 68 : 64;
      if (Math.abs(perspCam.fov - targetFov) > 0.05) {
        perspCam.fov = THREE.MathUtils.damp(perspCam.fov, targetFov, 7, rawDt);
        perspCam.updateProjectionMatrix();
      }
    }

    // Distance-synced head-bob + camera transform (head-bob disabled for prefers-reduced-motion)
    const bobAmp = reducedMotionRef.current ? 0 : activeSprint ? 0.045 : 0.03;
    const bobY = Math.sin(bobPhaseRef.current * 2) * bobAmp;
    const bobX = Math.cos(bobPhaseRef.current) * (bobAmp * 0.55);
    camera.position.set(
      playerPosRef.current.x + bobX,
      PLAYER_SPAWN.y + bobY,
      playerPosRef.current.z
    );
    _euler.set(pitchRef.current, yawRef.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(_euler);
    camera.getWorldDirection(_lookDir);

    // Handheld institutional flashlight
    if (flashLightRef.current && flashTargetRef.current) {
      flashLightRef.current.intensity = currentState.flashlightOn ? 4.8 : 0;
      flashLightRef.current.position.set(
        camera.position.x + _right.x * 0.14,
        camera.position.y - 0.12,
        camera.position.z + _right.z * 0.14
      );
      _flashTargetPos.copy(camera.position).addScaledVector(_lookDir, 6.8);
      flashTargetRef.current.position.lerp(_flashTargetPos, 1 - Math.exp(-16 * rawDt));
    }

    spatialHorrorAudio.updateListener(camera.position, _lookDir);
    if (collectedEvents.length > 0) {
      dispatchAudioEvents(collectedEvents);
    }

    document.body.dataset.pos = `${playerPosRef.current.x.toFixed(2)},${playerPosRef.current.z.toFixed(2)}`;

    // Throttled HUD sync
    hudThrottleRef.current += rawDt;
    const stateMutated =
      ws.currentRoomId !== currentState.currentRoomId ||
      ws.doorsExploredCount !== currentState.doorsExploredCount ||
      ws.buildingDistortion !== currentState.buildingDistortion ||
      ws.exitSignFlipped !== currentState.exitSignFlipped ||
      ws.doorNumbersScrambled !== currentState.doorNumbersScrambled ||
      ws.rockingChairMoving !== currentState.rockingChairMoving ||
      ws.tvTurnedOn !== currentState.tvTurnedOn ||
      ws.phoneRinging !== currentState.phoneRinging ||
      ws.entityMode !== currentState.entityMode ||
      ws.tutorialStep !== currentState.tutorialStep ||
      ws.whisperText !== currentState.whisperText ||
      ws.doors !== currentState.doors;

    if (stateMutated || hudThrottleRef.current >= 0.12) {
      hudThrottleRef.current = 0;
      const targeted = modalOpen
        ? null
        : findTargetedInteractable(camera.position, _lookDir, currentState);
      const nextId = targeted?.id ?? null;
      const nextPrompt = targeted?.prompt ?? null;

      if (
        stateMutated ||
        nextId !== targetIdRef.current ||
        nextPrompt !== lastPromptRef.current ||
        Math.abs(ws.stamina - currentState.stamina) > 0.08
      ) {
        targetIdRef.current = nextId;
        lastPromptRef.current = nextPrompt;
        onSyncHudRef.current({
          prompt: nextPrompt,
          targetId: nextId,
          state: currentState,
        });
      }
    }
  });

  return (
    <>
      <spotLight
        ref={flashLightRef}
        color="#f2e6cf"
        intensity={4.8}
        distance={18}
        angle={0.58}
        penumbra={0.62}
        decay={1.45}
      />
      <object3D ref={flashTargetRef} position={[0, 1.5, 4]} />
    </>
  );
}
