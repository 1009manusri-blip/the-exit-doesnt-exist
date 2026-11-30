import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GamePhase, HorrorWorldState, InteractableId, PLAYER_SPAWN } from '../game/worldLogic';
import { Architecture } from './Architecture';
import { PlayerRig } from './PlayerRig';
import { PropsAndEvents } from './PropsAndEvents';
import { RoomInteriors } from './RoomInteriors';
import { createArchitectureMaterials, detectSoftwareWebGL } from './textures';

interface HorrorSceneProps {
  phase: GamePhase;
  worldStateRef: React.MutableRefObject<HorrorWorldState>;
  hudState: HorrorWorldState;
  resetCounter: number;
  onSyncHud: (snapshot: {
    prompt: string | null;
    targetId: InteractableId | null;
    state: HorrorWorldState;
  }) => void;
  onPauseToggle: () => void;
  onEscapeComplete: (finalState: HorrorWorldState) => void;
}

const _darkFog = new THREE.Color('#060808');
const _whiteFog = new THREE.Color('#f4f6f4');
const _tmpFog = new THREE.Color();

function SceneEnvironmentRig({
  isSoftwareGl,
  worldStateRef,
}: {
  isSoftwareGl: boolean;
  worldStateRef: React.MutableRefObject<HorrorWorldState>;
}) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.25;
    scene.background = new THREE.Color('#060808');
    scene.fog = new THREE.FogExp2('#060808', 0.054);
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envTex.dispose();
    };
  }, [gl, scene, isSoftwareGl]);

  // Smoothly brighten fog & background to radiant alabaster during CALL 100 Step 4-6
  useFrame(() => {
    const fade = worldStateRef.current.escapeWhiteFade;
    const fog = scene.fog as THREE.FogExp2 | null;
    if (!fog) return;
    if (fade > 0.001) {
      _tmpFog.copy(_darkFog).lerp(_whiteFog, fade);
      fog.color.copy(_tmpFog);
      fog.density = 0.054 * (1 - fade * 0.55);
      if (scene.background instanceof THREE.Color) {
        scene.background.copy(_tmpFog);
      }
    } else if (fog.density !== 0.054) {
      fog.color.copy(_darkFog);
      fog.density = 0.054;
      if (scene.background instanceof THREE.Color) {
        scene.background.copy(_darkFog);
      }
    }
  });

  return null;
}

/**
 * Software-WebGL frame pacer for GPU-less Chromium (mounted ONLY when isSoftwareGl is true):
 * Explicitly invokes gl.render(scene, camera) at priority 1, inserts a WebGL2 fenceSync
 * right after draw, waits for SwiftShader completion (capped at 750ms safety valve),
 * then yields 95ms of pure idle time before invalidating the next frame.
 */
function SoftwareGlPacer({ paused }: { paused: boolean }) {
  const { invalidate } = useThree();
  const timerRef = useRef<number | null>(null);
  const cancelledRef = useRef(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    cancelledRef.current = false;
    invalidate();
    return () => {
      cancelledRef.current = true;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [invalidate, paused]);

  useFrame(({ gl, scene, camera }) => {
    if (cancelledRef.current) return;
    gl.render(scene, camera);

    if (pausedRef.current) return;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const ctx = gl.getContext() as WebGL2RenderingContext | null;
    const scheduleNext = () => {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (!cancelledRef.current && !pausedRef.current) {
          invalidate();
        }
      }, 140);
    };

    if (ctx && typeof ctx.fenceSync === 'function') {
      const sync = ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0);
      ctx.flush();
      const startedAt = performance.now();
      const poll = () => {
        if (cancelledRef.current) {
          if (sync) ctx.deleteSync(sync);
          return;
        }
        const status = sync ? ctx.getSyncParameter(sync, ctx.SYNC_STATUS) : ctx.SIGNALED;
        if (status === ctx.UNSIGNALED && performance.now() - startedAt < 750) {
          timerRef.current = window.setTimeout(poll, 16);
        } else {
          if (sync) ctx.deleteSync(sync);
          scheduleNext();
        }
      };
      timerRef.current = window.setTimeout(poll, 16);
    } else {
      scheduleNext();
    }
  }, 1);

  return null;
}

function FacilityWorld({
  phase,
  worldStateRef,
  hudState,
  resetCounter,
  onSyncHud,
  onPauseToggle,
  onEscapeComplete,
  isSoftwareGl,
}: HorrorSceneProps & { isSoftwareGl: boolean }) {
  const { gl } = useThree();
  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const materials = useMemo(() => createArchitectureMaterials(maxAnisotropy), [maxAnisotropy]);

  useEffect(() => () => materials.dispose(), [materials]);

  return (
    <>
      <SceneEnvironmentRig isSoftwareGl={isSoftwareGl} worldStateRef={worldStateRef} />
      {isSoftwareGl && (
        <SoftwareGlPacer
          paused={
            phase === 'paused' ||
            phase === 'escaped' ||
            hudState.phoneUiOpen ||
            hudState.activeInspect !== null
          }
        />
      )}

      {/* Subtle institutional hemisphere fill (brightens warmly during CALL 100 escape) */}
      <hemisphereLight
        args={[
          hudState.escapeWhiteFade > 0.2 ? '#f4f2eb' : '#3d4a46',
          hudState.escapeWhiteFade > 0.2 ? '#d6d4cc' : '#171512',
          0.44 + hudState.escapeWhiteFade * 1.4,
        ]}
      />

      <Architecture
        materials={materials}
        escapeLightsLitCount={hudState.escapeLightsLitCount}
        escapeWhiteFade={hudState.escapeWhiteFade}
      />

      <RoomInteriors
        materials={materials}
        hudState={hudState}
        worldStateRef={worldStateRef}
      />

      <PropsAndEvents
        materials={materials}
        worldStateRef={worldStateRef}
        hudState={hudState}
        maxAnisotropy={maxAnisotropy}
        isSoftwareGl={isSoftwareGl}
      />

      <PlayerRig
        phase={phase}
        worldStateRef={worldStateRef}
        resetCounter={resetCounter}
        onSyncHud={onSyncHud}
        onPauseToggle={onPauseToggle}
        onEscapeComplete={onEscapeComplete}
      />
    </>
  );
}

export function HorrorScene(props: HorrorSceneProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const [contextLost, setContextLost] = useState(false);

  return (
    <div
      data-testid="horror-3d-viewport"
      className="fixed inset-0 h-full w-full bg-[#060808]"
    >
      {contextLost ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#060808] px-6 text-center">
          <p className="font-mono text-xs tracking-[0.2em] text-[#a84646]">
            GRAPHICS CONTEXT INTERRUPTED
          </p>
          <p className="mt-3 max-w-sm text-sm text-[#8a948c]">
            WebGL rendering was suspended by the browser. Reload the tab to resume.
          </p>
        </div>
      ) : (
        <Canvas
          frameloop={isSoftwareGl ? 'demand' : 'always'}
          dpr={isSoftwareGl ? 0.75 : [1, 2]}
          shadows={!isSoftwareGl}
          camera={{
            fov: 64,
            near: 0.08,
            far: 52,
            position: [PLAYER_SPAWN.x, PLAYER_SPAWN.y, PLAYER_SPAWN.z],
          }}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.16,
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.shadowMap.type = THREE.PCFSoftShadowMap;
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener('webglcontextlost', handleLost, false);
            canvas.addEventListener('webglcontextrestored', handleRestored, false);
          }}
        >
          <FacilityWorld {...props} isSoftwareGl={isSoftwareGl} />
        </Canvas>
      )}
    </div>
  );
}
