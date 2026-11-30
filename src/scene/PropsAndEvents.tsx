import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  DoorState,
  HorrorWorldState,
  ROOM_BY_ID,
  ROOM_DEFINITIONS,
  RoomDefinition,
  getDisplayDoorCode,
} from '../game/worldLogic';
import {
  LoadedArchitectureMaterials,
  createDoorTexture,
  createExitSignTexture,
} from './textures';

interface PropsAndEventsProps {
  materials: LoadedArchitectureMaterials;
  worldStateRef: React.MutableRefObject<HorrorWorldState>;
  hudState: HorrorWorldState;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
}

/** Composite 5-part overhead institutional fluorescent fixture */
function FluorescentFixture({
  position,
  materials,
  hasLight = false,
  castShadow = false,
  escapeLit = false,
  escapeActive = false,
  flickerSlot = 0,
  worldStateRef,
}: {
  position: [number, number, number];
  materials: LoadedArchitectureMaterials;
  hasLight?: boolean;
  castShadow?: boolean;
  escapeLit?: boolean;
  escapeActive?: boolean;
  flickerSlot?: number;
  worldStateRef: React.MutableRefObject<HorrorWorldState>;
}) {
  const lightRef = useRef<THREE.PointLight>(null);
  const tubeMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const reducedMotionRef = useRef(false);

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

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const ws = worldStateRef.current;

    let intensity = 2.4;
    let tubeEmissive = 2.1;

    if (escapeActive) {
      if (escapeLit) {
        intensity = 4.6;
        tubeEmissive = 4.2;
      } else {
        // Stable calm dim light while waiting for sequential switch-on
        intensity = 1.6;
        tubeEmissive = 1.4;
      }
    } else if (!reducedMotionRef.current) {
      const surge = ws.corridorFlickerIntensity;
      const distortion = ws.buildingDistortion;
      const flickerChance = 0.94 - distortion * 0.035 - surge * 0.35;
      const wave = Math.sin(t * (17 + flickerSlot * 6.3)) * Math.cos(t * (7.1 + flickerSlot * 3.1));
      if (wave > flickerChance) {
        intensity = 0.25;
        tubeEmissive = 0.2;
      } else if (distortion >= 2 && flickerSlot === 2 && Math.sin(t * 2.1) > 0.72) {
        intensity = 0.55;
        tubeEmissive = 0.45;
      }
    }

    if (lightRef.current) {
      lightRef.current.intensity = intensity;
      lightRef.current.color.set(escapeLit ? '#fff7e6' : '#d5e6d8');
    }
    if (tubeMatRef.current) {
      tubeMatRef.current.emissiveIntensity = tubeEmissive;
      tubeMatRef.current.emissive.set(escapeLit ? '#fff6e0' : '#c8e0cc');
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.08, 0]} material={materials.darkSteel}>
        <boxGeometry args={[0.42, 0.09, 1.52]} />
      </mesh>
      <mesh position={[-0.19, 0.02, 0]} material={materials.conduitMetal}>
        <boxGeometry args={[0.03, 0.06, 1.48]} />
      </mesh>
      <mesh position={[0.19, 0.02, 0]} material={materials.conduitMetal}>
        <boxGeometry args={[0.03, 0.06, 1.48]} />
      </mesh>
      {[-0.07, 0.07].map((tx, idx) => (
        <mesh key={tx} position={[tx, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 1.38, 8]} />
          <meshStandardMaterial
            ref={idx === 0 ? tubeMatRef : undefined}
            color="#eef7ef"
            emissive="#c8e0cc"
            emissiveIntensity={2.1}
            roughness={0.25}
          />
        </mesh>
      ))}
      {hasLight && (
        <pointLight
          ref={lightRef}
          position={[0, -0.22, 0]}
          color="#d5e6d8"
          intensity={2.4}
          distance={13.5}
          decay={1.6}
          castShadow={castShadow}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0005}
        />
      )}
    </group>
  );
}

/** Composite Hinged Institutional Room Door */
function RoomHingedDoor({
  room,
  variantIndex,
  doorState,
  displayCode,
  materials,
  maxAnisotropy,
}: {
  room: RoomDefinition;
  variantIndex: number;
  doorState: DoorState;
  displayCode: string;
  materials: LoadedArchitectureMaterials;
  maxAnisotropy: number;
}) {
  const pivotRef = useRef<THREE.Group>(null);
  const doorTex = useMemo(
    () => createDoorTexture(displayCode, variantIndex, maxAnisotropy),
    [displayCode, variantIndex, maxAnisotropy]
  );

  useEffect(() => () => doorTex.dispose(), [doorTex]);

  const targetAngle =
    room.side === 'west'
      ? doorState === 'open'
        ? -1.48
        : doorState === 'ajar'
        ? -0.28
        : 0
      : doorState === 'open'
      ? 1.48
      : doorState === 'ajar'
      ? 0.28
      : 0;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (pivotRef.current) {
      pivotRef.current.rotation.y = THREE.MathUtils.damp(
        pivotRef.current.rotation.y,
        targetAngle,
        4.6,
        dt
      );
    }
  });

  const posX = room.side === 'west' ? -1.7 : 1.7;
  const rotY = room.side === 'west' ? Math.PI / 2 : -Math.PI / 2;

  return (
    <group position={[posX, 0, room.doorZ]} rotation={[0, rotY, 0]}>
      {/* Solid recessed steel door jambs & header */}
      <mesh position={[-0.62, 1.15, 0]} material={materials.darkSteel}>
        <boxGeometry args={[0.08, 2.3, 0.22]} />
      </mesh>
      <mesh position={[0.62, 1.15, 0]} material={materials.darkSteel}>
        <boxGeometry args={[0.08, 2.3, 0.22]} />
      </mesh>
      <mesh position={[0, 2.31, 0]} material={materials.darkSteel}>
        <boxGeometry args={[1.32, 0.09, 0.22]} />
      </mesh>

      <group ref={pivotRef} position={[-0.57, 0, 0]}>
        <mesh position={[0.57, 1.13, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.14, 2.26, 0.06]} />
          <meshStandardMaterial color={0xffffff} map={doorTex} roughness={0.72} metalness={0.12} />
        </mesh>
        <mesh position={[0.98, 1.04, 0.055]} material={materials.brushedSteel}>
          <boxGeometry args={[0.14, 0.032, 0.04]} />
        </mesh>
        <mesh position={[0.98, 1.04, -0.055]} material={materials.brushedSteel}>
          <boxGeometry args={[0.14, 0.032, 0.04]} />
        </mesh>
        <mesh position={[0.57, 0.14, 0.033]} material={materials.conduitMetal}>
          <boxGeometry args={[1.08, 0.22, 0.008]} />
        </mesh>
      </group>
    </group>
  );
}

/** Twin Sliding Brushed-Steel Elevator Portal (Door 006) */
function ElevatorSlidingDoors({
  room,
  doorState,
  materials,
}: {
  room: RoomDefinition;
  doorState: DoorState;
  materials: LoadedArchitectureMaterials;
}) {
  const leftRef = useRef<THREE.Mesh>(null);
  const rightRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const slide = doorState === 'open' ? 0.85 : 0;
    if (leftRef.current && rightRef.current) {
      leftRef.current.position.z = THREE.MathUtils.damp(leftRef.current.position.z, -0.45 - slide, 2.4, dt);
      rightRef.current.position.z = THREE.MathUtils.damp(rightRef.current.position.z, 0.45 + slide, 2.4, dt);
    }
  });

  return (
    <group position={[1.76, 0, room.doorZ]}>
      <mesh position={[-0.04, 1.24, -0.96]} material={materials.darkSteel}>
        <boxGeometry args={[0.24, 2.48, 0.12]} />
      </mesh>
      <mesh position={[-0.04, 1.24, 0.96]} material={materials.darkSteel}>
        <boxGeometry args={[0.24, 2.48, 0.12]} />
      </mesh>
      <mesh position={[-0.04, 2.5, 0]} material={materials.darkSteel}>
        <boxGeometry args={[0.24, 0.12, 2.04]} />
      </mesh>
      <mesh ref={leftRef} position={[0, 1.22, -0.45]} material={materials.brushedSteel}>
        <boxGeometry args={[0.08, 2.44, 0.88]} />
      </mesh>
      <mesh ref={rightRef} position={[0, 1.22, 0.45]} material={materials.brushedSteel}>
        <boxGeometry args={[0.08, 2.44, 0.88]} />
      </mesh>
      {/* Brass Call Button Plate */}
      <mesh position={[-0.1, 1.25, 1.14]} material={materials.rustedIron}>
        <boxGeometry args={[0.05, 0.24, 0.14]} />
      </mesh>
      <mesh position={[-0.13, 1.25, 1.14]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshStandardMaterial
          color={doorState === 'open' ? '#df3535' : '#cca44e'}
          emissive={doorState === 'open' ? '#cf2525' : '#9c711c'}
          emissiveIntensity={2.0}
        />
      </mesh>
    </group>
  );
}

/** Realistic Unsettling 3D Entity (Tall Dark Silhouetted Stalker — zero cartoon features) */
function TheEntity({
  worldStateRef,
}: {
  worldStateRef: React.MutableRefObject<HorrorWorldState>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#050606',
        roughness: 0.96,
        metalness: 0.04,
      }),
    []
  );

  useEffect(() => () => mat.dispose(), [mat]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const ws = worldStateRef.current;
    const visible = ws.entityMode !== 'dormant' && !ws.escapeActive;
    groupRef.current.visible = visible;
    if (!visible) return;

    const t = state.clock.elapsedTime;
    const sway = ws.entityMode === 'stalking' ? Math.sin(t * 4.5) * 0.04 : Math.sin(t * 1.1) * 0.015;
    groupRef.current.position.set(ws.entityPos.x + sway, 0, ws.entityPos.z);
    groupRef.current.rotation.y = ws.entityYaw;
    if (headRef.current) {
      headRef.current.rotation.z = 0.14 + Math.sin(t * 0.9) * 0.07;
    }
  });

  return (
    <group ref={groupRef} visible={false} name="the-entity">
      {/* Grounded contact shadow */}
      <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.52, 16]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.68} depthWrite={false} />
      </mesh>
      {/* Tall gaunt legs */}
      <mesh position={[-0.12, 0.52, 0]} material={mat}>
        <cylinderGeometry args={[0.07, 0.055, 1.04, 10]} />
      </mesh>
      <mesh position={[0.12, 0.52, 0]} material={mat}>
        <cylinderGeometry args={[0.07, 0.055, 1.04, 10]} />
      </mesh>
      {/* Long dark tattered coat torso */}
      <mesh position={[0, 1.32, 0]} material={mat}>
        <cylinderGeometry args={[0.24, 0.2, 0.84, 12]} />
      </mesh>
      {/* Narrow hunched shoulders */}
      <mesh position={[0, 1.72, 0.02]} material={mat}>
        <boxGeometry args={[0.52, 0.13, 0.21]} />
      </mesh>
      {/* Long motionless hanging arms */}
      <mesh position={[-0.29, 1.3, 0.03]} rotation={[0.05, 0, 0.04]} material={mat}>
        <cylinderGeometry args={[0.05, 0.04, 0.82, 8]} />
      </mesh>
      <mesh position={[0.29, 1.3, 0.03]} rotation={[0.05, 0, -0.04]} material={mat}>
        <cylinderGeometry args={[0.05, 0.04, 0.82, 8]} />
      </mesh>
      {/* Elongated neck & eerily tilted faceless head */}
      <mesh position={[0, 1.84, 0.03]} material={mat}>
        <cylinderGeometry args={[0.052, 0.058, 0.13, 8]} />
      </mesh>
      <mesh ref={headRef} position={[0, 2.0, 0.04]} material={mat}>
        <sphereGeometry args={[0.13, 12, 12]} />
      </mesh>
    </group>
  );
}

/** Single Dynamic Room Light Rig (keeps total active scene lights <= 6 for fast FPS!) */
function ActiveRoomLight({ hudState }: { hudState: HorrorWorldState }) {
  const lightRef = useRef<THREE.PointLight>(null);
  const targetPos = useMemo(() => new THREE.Vector3(1.85, 1.75, 9.5), []);
  const targetColor = useMemo(() => new THREE.Color('#e3a968'), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    let desiredIntensity = 2.4;

    if (hudState.currentRoomId !== 'corridor' && hudState.currentRoomId !== 'reception') {
      const room = ROOM_BY_ID[hudState.currentRoomId];
      targetPos.set(room.lightPos[0], room.lightPos[1], room.lightPos[2]);
      targetColor.set(room.lightColor);
      desiredIntensity = room.lightIntensity;
    } else if (hudState.currentRoomId === 'reception') {
      // Warm amber reception desk lamp pool
      targetPos.set(1.75, 1.65, 9.6);
      targetColor.set('#e6a862');
      desiredIntensity = 2.6;
    } else {
      // Subtle ambient light near whichever open room is closest, or mid-corridor fill
      const openRoom = ROOM_DEFINITIONS.find((r) => hudState.doors[r.id] === 'open');
      if (openRoom) {
        targetPos.set(openRoom.lightPos[0], openRoom.lightPos[1], openRoom.lightPos[2]);
        targetColor.set(openRoom.lightColor);
        desiredIntensity = openRoom.lightIntensity * 0.85;
      } else {
        targetPos.set(0, 2.8, -10.5);
        targetColor.set('#c4d8cc');
        desiredIntensity = 1.9;
      }
    }

    if (lightRef.current) {
      lightRef.current.position.lerp(targetPos, 1 - Math.exp(-8 * dt));
      lightRef.current.color.lerp(targetColor, 1 - Math.exp(-8 * dt));
      lightRef.current.intensity = THREE.MathUtils.damp(
        lightRef.current.intensity,
        desiredIntensity,
        6,
        dt
      );
    }
  });

  return <pointLight ref={lightRef} position={[1.75, 1.65, 9.6]} distance={12.5} decay={1.6} />;
}

export function PropsAndEvents({
  materials,
  worldStateRef,
  hudState,
  maxAnisotropy,
  isSoftwareGl,
}: PropsAndEventsProps) {
  const northExitDoorRef = useRef<THREE.Group>(null);

  const exitSignTex = useMemo(
    () => createExitSignTexture(hudState.exitSignFlipped, false, maxAnisotropy),
    [hudState.exitSignFlipped, maxAnisotropy]
  );

  useEffect(() => () => exitSignTex.dispose(), [exitSignTex]);

  // Swing far North exit door open during CALL 100 Step 4!
  useFrame((_, delta) => {
    if (!northExitDoorRef.current) return;
    const dt = Math.min(delta, 0.05);
    const openAngle = hudState.escapeLightsLitCount >= 4 ? -1.45 : 0;
    northExitDoorRef.current.rotation.y = THREE.MathUtils.damp(
      northExitDoorRef.current.rotation.y,
      openAngle,
      2.2,
      dt
    );
  });

  // 6 ceiling fluorescent fixtures along Lobby + 31m Main Corridor
  const corridorLights: { z: number; hasLight: boolean; castShadow?: boolean }[] = [
    { z: 9.2, hasLight: true, castShadow: !isSoftwareGl },
    { z: 3.5, hasLight: false },
    { z: -2.1, hasLight: true },
    { z: -7.7, hasLight: false },
    { z: -13.3, hasLight: true },
    { z: -19.2, hasLight: false },
  ];

  return (
    <group name="props-and-events">
      {/* === 6 OVERHEAD CORRIDOR FLUORESCENT FIXTURES (3 ACTIVE LIGHTS + SEQUENTIAL ESCAPE LIT) === */}
      {corridorLights.map((fl, idx) => (
        <FluorescentFixture
          key={`fl-${fl.z}`}
          position={[0, 3.08, fl.z]}
          materials={materials}
          hasLight={fl.hasLight}
          castShadow={fl.castShadow}
          flickerSlot={idx}
          escapeActive={hudState.escapeActive}
          escapeLit={hudState.escapeLightsLitCount > idx}
          worldStateRef={worldStateRef}
        />
      ))}

      {/* === SINGLE DYNAMIC ACTIVE-ROOM LIGHT RIG === */}
      <ActiveRoomLight hudState={hudState} />

      {/* === ALL 10 UNIQUE NUMBERED DOORS (DOOR 001 .. DOOR 010) === */}
      {ROOM_DEFINITIONS.map((room, idx) =>
        room.isElevator ? (
          <ElevatorSlidingDoors
            key={room.id}
            room={room}
            doorState={hudState.doors[room.id]}
            materials={materials}
          />
        ) : (
          <RoomHingedDoor
            key={room.id}
            room={room}
            variantIndex={idx}
            doorState={hudState.doors[room.id]}
            displayCode={getDisplayDoorCode(room, hudState)}
            materials={materials}
            maxAnisotropy={maxAnisotropy}
          />
        )
      )}

      {/* === SOUTH CHAINED DOUBLE EXIT DOORS BEHIND SPAWN (z = +12.06) === */}
      <group position={[0, 0, 12.06]}>
        <mesh position={[-0.56, 1.15, 0]} material={materials.rustedIron}>
          <boxGeometry args={[1.06, 2.3, 0.08]} />
        </mesh>
        <mesh position={[0.56, 1.15, 0]} material={materials.rustedIron}>
          <boxGeometry args={[1.06, 2.3, 0.08]} />
        </mesh>
        <mesh position={[-0.56, 1.05, -0.07]} material={materials.brushedSteel}>
          <boxGeometry args={[0.84, 0.08, 0.05]} />
        </mesh>
        <mesh position={[0.56, 1.05, -0.07]} material={materials.brushedSteel}>
          <boxGeometry args={[0.84, 0.08, 0.05]} />
        </mesh>
        <mesh position={[0, 1.05, -0.1]} rotation={[0, 0, 0.14]} material={materials.darkSteel}>
          <torusGeometry args={[0.17, 0.025, 6, 14]} />
        </mesh>
      </group>

      {/* === NORTH FAKE EXIT DOOR (SWINGS WIDE OPEN TO REVEAL BRIGHT WHITE LIGHT DURING CALL 100!) === */}
      <group position={[0, 0, -23.72]}>
        <mesh position={[-0.78, 1.2, 0]} material={materials.darkSteel}>
          <boxGeometry args={[0.1, 2.4, 0.2]} />
        </mesh>
        <mesh position={[0.78, 1.2, 0]} material={materials.darkSteel}>
          <boxGeometry args={[0.1, 2.4, 0.2]} />
        </mesh>
        <mesh position={[0, 2.42, 0]} material={materials.darkSteel}>
          <boxGeometry args={[1.66, 0.1, 0.2]} />
        </mesh>
        <group ref={northExitDoorRef} position={[-0.72, 0, 0]}>
          <mesh position={[0.72, 1.18, 0]} material={materials.rustedIron}>
            <boxGeometry args={[1.44, 2.36, 0.08]} />
          </mesh>
          <mesh position={[0.72, 1.06, 0.07]} material={materials.brushedSteel}>
            <boxGeometry args={[1.1, 0.09, 0.05]} />
          </mesh>
        </group>
      </group>

      {/* === OVERHEAD BACKLIT EMERGENCY EXIT SIGN (FLIPS CRIMSON ↓ EXIT AFTER 5 DOORS!) === */}
      <group position={[0, 2.74, -21.8]} name="exit-sign">
        <mesh position={[-0.32, 0.24, 0]} material={materials.conduitMetal}>
          <cylinderGeometry args={[0.012, 0.012, 0.44, 6]} />
        </mesh>
        <mesh position={[0.32, 0.24, 0]} material={materials.conduitMetal}>
          <cylinderGeometry args={[0.012, 0.012, 0.44, 6]} />
        </mesh>
        <mesh material={materials.darkSteel}>
          <boxGeometry args={[0.96, 0.36, 0.1]} />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <planeGeometry args={[0.9, 0.31]} />
          <meshStandardMaterial
            map={exitSignTex}
            emissiveMap={exitSignTex}
            emissive="#ffffff"
            emissiveIntensity={2.4}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* === THE ENTITY (STALKING SILHOUETTE) === */}
      <TheEntity worldStateRef={worldStateRef} />
    </group>
  );
}
