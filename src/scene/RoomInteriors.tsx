import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  DoorId,
  HorrorWorldState,
  PHONE_RECEPTION_POS,
  PHONE_RED_ROOM_POS,
} from '../game/worldLogic';
import {
  LoadedArchitectureMaterials,
  createEnvironmental404Texture,
  createExitSignTexture,
} from './textures';

interface RoomInteriorsProps {
  materials: LoadedArchitectureMaterials;
  hudState: HorrorWorldState;
  worldStateRef: React.MutableRefObject<HorrorWorldState>;
}

/** Composite vintage black rotary telephone sitting on a counter or table */
function RotaryTelephone({
  position,
  rotationY = 0,
  ringing,
  materials,
}: {
  position: [number, number, number];
  rotationY?: number;
  ringing: boolean;
  materials: LoadedArchitectureMaterials;
}) {
  const handsetRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!handsetRef.current) return;
    if (ringing) {
      const t = state.clock.elapsedTime;
      const burst = Math.sin(t * 3.1) > 0.15 ? 1 : 0;
      handsetRef.current.position.y = 0.15 + burst * Math.abs(Math.sin(t * 48)) * 0.016;
      handsetRef.current.rotation.z = burst * Math.sin(t * 54) * 0.09;
    } else {
      handsetRef.current.position.y = 0.15;
      handsetRef.current.rotation.z = 0;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} name="emergency-telephone">
      {/* Heavy Bakelite base */}
      <mesh position={[0, 0.06, 0]} material={materials.darkSteel}>
        <boxGeometry args={[0.24, 0.12, 0.22]} />
      </mesh>
      {/* Sloped rotary dial face */}
      <mesh position={[0, 0.09, 0.09]} rotation={[-0.65, 0, 0]} material={materials.brushedSteel}>
        <cylinderGeometry args={[0.062, 0.062, 0.014, 14]} />
      </mesh>
      {/* Cradle prongs */}
      <mesh position={[-0.07, 0.13, -0.02]} material={materials.conduitMetal}>
        <boxGeometry args={[0.025, 0.04, 0.04]} />
      </mesh>
      <mesh position={[0.07, 0.13, -0.02]} material={materials.conduitMetal}>
        <boxGeometry args={[0.025, 0.04, 0.04]} />
      </mesh>
      {/* Vibrating Bakelite handset */}
      <group ref={handsetRef} position={[0, 0.15, -0.02]}>
        <mesh material={materials.baseboard}>
          <boxGeometry args={[0.26, 0.036, 0.04]} />
        </mesh>
        <mesh position={[-0.12, -0.018, 0]} material={materials.baseboard}>
          <cylinderGeometry args={[0.036, 0.032, 0.045, 10]} />
        </mesh>
        <mesh position={[0.12, -0.018, 0]} material={materials.baseboard}>
          <cylinderGeometry args={[0.036, 0.032, 0.045, 10]} />
        </mesh>
      </group>
      {/* Subtle amber/red emergency pilot indicator LED */}
      <mesh position={[0.09, 0.122, 0.06]}>
        <sphereGeometry args={[0.012, 8, 8]} />
        <meshStandardMaterial
          color={ringing ? '#ff4444' : '#d6993e'}
          emissive={ringing ? '#e62424' : '#b8741e'}
          emissiveIntensity={ringing ? 3.2 : 1.6}
        />
      </mesh>
    </group>
  );
}

/** Composite 3D Wheelchair for Door 003 (Abandoned Hospital) */
function AbandonedWheelchair({
  position,
  rotationY,
  materials,
}: {
  position: [number, number, number];
  rotationY: number;
  materials: LoadedArchitectureMaterials;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Contact shadow */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.52, 14]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      {/* Twin large side wheels */}
      {[-0.32, 0.32].map((wx) => (
        <mesh key={wx} position={[wx, 0.34, -0.04]} rotation={[0, Math.PI / 2, 0]} material={materials.darkSteel}>
          <torusGeometry args={[0.32, 0.025, 8, 18]} />
        </mesh>
      ))}
      {/* Seat & sling backrest */}
      <mesh position={[0, 0.48, 0]} material={materials.fabricMuted}>
        <boxGeometry args={[0.52, 0.05, 0.48]} />
      </mesh>
      <mesh position={[0, 0.78, -0.22]} material={materials.fabricMuted}>
        <boxGeometry args={[0.52, 0.56, 0.05]} />
      </mesh>
      {/* Armrests & push handles */}
      {[-0.27, 0.27].map((ax) => (
        <group key={ax}>
          <mesh position={[ax, 0.66, 0]} material={materials.conduitMetal}>
            <boxGeometry args={[0.04, 0.04, 0.44]} />
          </mesh>
          <mesh position={[ax, 1.06, -0.28]} material={materials.conduitMetal}>
            <boxGeometry args={[0.035, 0.035, 0.16]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Composite Wooden Rocking Chair for Door 004 (Event 1: moves by itself, stops after looking away) */
function HauntedRockingChair({
  position,
  rotationY,
  moving,
  materials,
}: {
  position: [number, number, number];
  rotationY: number;
  moving: boolean;
  materials: LoadedArchitectureMaterials;
}) {
  const rockRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!rockRef.current) return;
    const dt = Math.min(delta, 0.05);
    const targetRot = moving ? Math.sin(state.clock.elapsedTime * 1.9) * 0.18 : 0.02;
    rockRef.current.rotation.x = THREE.MathUtils.damp(rockRef.current.rotation.x, targetRot, 4.5, dt);
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.48, 14]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.42} depthWrite={false} />
      </mesh>
      <group ref={rockRef}>
        {/* Curved rockers */}
        {[-0.24, 0.24].map((rx) => (
          <mesh key={rx} position={[rx, 0.05, 0]} material={materials.woodDark}>
            <boxGeometry args={[0.045, 0.06, 0.86]} />
          </mesh>
        ))}
        {/* Legs */}
        {[
          [-0.22, -0.2],
          [0.22, -0.2],
          [-0.22, 0.2],
          [0.22, 0.2],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.26, lz]} material={materials.woodDark}>
            <cylinderGeometry args={[0.022, 0.02, 0.42, 8]} />
          </mesh>
        ))}
        {/* Seat & slatted high back */}
        <mesh position={[0, 0.48, 0]} material={materials.woodDark}>
          <boxGeometry args={[0.52, 0.05, 0.5]} />
        </mesh>
        <mesh position={[0, 0.86, -0.22]} material={materials.woodDark}>
          <boxGeometry args={[0.5, 0.72, 0.04]} />
        </mesh>
      </group>
    </group>
  );
}

/** Independent Mirror Reflection Silhouette inside Door 009 (moves on its own!) */
function IndependentMirrorReflection({ active }: { active: boolean }) {
  const headRef = useRef<THREE.Mesh>(null);
  const bodyRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!headRef.current || !bodyRef.current || !active) return;
    const t = state.clock.elapsedTime;
    // Unsettling independent head tilt & slow sway even while player stands still
    headRef.current.rotation.z = Math.sin(t * 0.65) * 0.26;
    headRef.current.rotation.y = Math.sin(t * 0.42) * 0.22;
    bodyRef.current.position.z = -18.9 + Math.sin(t * 0.35) * 0.18;
  });

  return (
    <group ref={bodyRef} position={[-7.02, 0, -18.9]}>
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[0.04, 1.0, 0.42]} />
        <meshStandardMaterial color="#0b0f10" roughness={0.7} transparent opacity={0.78} />
      </mesh>
      <mesh ref={headRef} position={[0.02, 1.68, 0]}>
        <sphereGeometry args={[0.13, 10, 10]} />
        <meshStandardMaterial color="#0b0f10" roughness={0.7} transparent opacity={0.82} />
      </mesh>
    </group>
  );
}

export function RoomInteriors({ materials, hudState }: RoomInteriorsProps) {
  const tex = useMemo(
    () => ({
      bedroomWall: createEnvironmental404Texture('bedroom-wall'),
      crimeBoard: createEnvironmental404Texture('crime-board'),
      policeTape: createEnvironmental404Texture('police-tape'),
      hospitalEcg: createEnvironmental404Texture('hospital-ecg'),
      childDrawing: createEnvironmental404Texture('child-drawing'),
      security404: createEnvironmental404Texture('security-404'),
      securityCam: createEnvironmental404Texture('security-cam'),
      redRoomWall: createEnvironmental404Texture('red-room-wall'),
      tv404: createEnvironmental404Texture('tv-404'),
      mirror404: createEnvironmental404Texture('mirror-404'),
      endlessDoor: createEnvironmental404Texture('endless-door'),
      receptionNotice: createEnvironmental404Texture('reception-notice'),
      upsideDownExit: createExitSignTexture(false, true, 4),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(tex).forEach((t) => t.dispose());
    };
  }, [tex]);

  const isRoomVisible = (id: DoorId) =>
    hudState.doors[id] !== 'closed' || hudState.currentRoomId === id;

  return (
    <group name="room-interiors">
      {/* ================================================================ */}
      {/* RECEPTION LOBBY: COUNTER, EMERGENCY TELEPHONE & NOTICE PLAQUE    */}
      {/* ================================================================ */}
      <group name="reception-lobby">
        {/* Reception Counter Desk (East side of lobby) */}
        <group position={[2.28, 0, 9.25]}>
          <mesh position={[-0.95, 0.5, 0]} material={materials.woodDark}>
            <boxGeometry args={[0.14, 1.0, 2.15]} />
          </mesh>
          <mesh position={[-0.45, 0.99, 0]} material={materials.darkSteel}>
            <boxGeometry args={[1.25, 0.06, 2.25]} />
          </mesh>
          <mesh position={[0.1, 0.5, 1.0]} material={materials.woodDark}>
            <boxGeometry args={[2.1, 1.0, 0.14]} />
          </mesh>
          <mesh position={[0.1, 0.5, -1.0]} material={materials.woodDark}>
            <boxGeometry args={[2.1, 1.0, 0.14]} />
          </mesh>
          {/* Warm amber reception desk lamp */}
          <group position={[-0.35, 1.02, 0.65]}>
            <mesh position={[0, 0.03, 0]} material={materials.rustedIron}>
              <cylinderGeometry args={[0.09, 0.11, 0.06, 10]} />
            </mesh>
            <mesh position={[0, 0.22, 0]} material={materials.rustedIron}>
              <cylinderGeometry args={[0.015, 0.015, 0.36, 8]} />
            </mesh>
            <mesh position={[-0.04, 0.38, 0]} rotation={[0, 0, 0.3]} material={materials.baseboard}>
              <coneGeometry args={[0.14, 0.14, 10]} />
            </mesh>
            <mesh position={[-0.04, 0.33, 0]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial color="#f5cf93" emissive="#e8a44a" emissiveIntensity={2.5} />
            </mesh>
          </group>
        </group>

        {/* THE MYSTERIOUS RECEPTION EMERGENCY TELEPHONE */}
        <RotaryTelephone
          position={[PHONE_RECEPTION_POS.x, 1.02, PHONE_RECEPTION_POS.z]}
          rotationY={-Math.PI / 2}
          ringing={hudState.phoneRinging}
          materials={materials}
        />

        {/* Emergency Dispatch Notice behind Reception Desk */}
        <mesh position={[3.37, 1.72, 9.25]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[1.38, 0.86]} />
          <meshStandardMaterial
            map={tex.receptionNotice}
            emissiveMap={tex.receptionNotice}
            emissive="#ffffff"
            emissiveIntensity={0.45}
            roughness={0.5}
          />
        </mesh>

        {/* Abandoned Waiting Bench on West Wall */}
        <group position={[-2.9, 0, 9.45]}>
          <mesh position={[0, 0.44, 0]} material={materials.woodDark}>
            <boxGeometry args={[0.62, 0.07, 1.95]} />
          </mesh>
          <mesh position={[-0.26, 0.72, 0]} material={materials.woodDark}>
            <boxGeometry args={[0.06, 0.52, 1.95]} />
          </mesh>
          {[-0.82, 0.82].map((bz) => (
            <mesh key={bz} position={[0, 0.22, bz]} material={materials.darkSteel}>
              <boxGeometry args={[0.56, 0.44, 0.07]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ================================================================ */}
      {/* DOOR 001 — OLD BEDROOM                                           */}
      {/* ================================================================ */}
      {isRoomVisible('door-001') && (
        <group name="room-001-bedroom">
          {/* Iron-frame bed + stained mattress & pillow */}
          <group position={[-5.95, 0, 3.55]}>
            <mesh position={[0, 0.34, 0]} material={materials.rustedIron}>
              <boxGeometry args={[2.1, 0.14, 1.65]} />
            </mesh>
            <mesh position={[-1.02, 0.78, 0]} material={materials.rustedIron}>
              <boxGeometry args={[0.08, 1.25, 1.68]} />
            </mesh>
            <mesh position={[0.04, 0.52, 0]} material={materials.mattressStained}>
              <boxGeometry args={[1.96, 0.24, 1.54]} />
            </mesh>
            <mesh position={[-0.68, 0.69, 0.25]} material={materials.fabricMuted}>
              <boxGeometry args={[0.42, 0.12, 0.66]} />
            </mesh>
          </group>
          {/* Tall wooden wardrobe */}
          <mesh position={[-6.6, 1.08, 5.48]} material={materials.woodDark}>
            <boxGeometry args={[0.92, 2.16, 1.02]} />
          </mesh>
          {/* Scattered floor photographs (extra one appears on revisit!) */}
          {[
            [-3.9, 3.2, 0.4],
            [-4.2, 4.1, -0.3],
            [-3.5, 2.4, 0.85],
            ...(hudState.revisitMutated['door-001'] ? [[-2.9, 3.5, 0.05]] : []),
          ].map(([px, pz, rot], i) => (
            <mesh key={i} position={[px, 0.02, pz]} rotation={[-Math.PI / 2, 0, rot]}>
              <planeGeometry args={[0.26, 0.2]} />
              <meshStandardMaterial color="#c8c2b0" roughness={0.85} />
            </mesh>
          ))}
          {/* Environmental 404 Wall Writing above bed */}
          <mesh position={[-7.16, 1.72, 3.55]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.95, 1.2]} />
            <meshStandardMaterial
              map={tex.bedroomWall}
              emissiveMap={tex.bedroomWall}
              emissive="#ffffff"
              emissiveIntensity={0.45}
              roughness={0.9}
            />
          </mesh>
        </group>
      )}

      {/* ================================================================ */}
      {/* DOOR 002 — CRIME SCENE                                           */}
      {/* ================================================================ */}
      {isRoomVisible('door-002') && (
        <group name="room-002-crime-scene">
          {/* Stretched Yellow Police Tape */}
          <mesh position={[3.35, 1.05, 3.5]} rotation={[0, -Math.PI / 2, 0.04]}>
            <planeGeometry args={[4.4, 0.14]} />
            <meshStandardMaterial
              map={tex.policeTape}
              emissiveMap={tex.policeTape}
              emissive="#ffffff"
              emissiveIntensity={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Overturned Wooden Table */}
          <group position={[5.15, 0.44, 3.55]} rotation={[0.42, 0.35, 1.32]}>
            <mesh material={materials.woodDark}>
              <boxGeometry args={[1.25, 0.08, 0.92]} />
            </mesh>
            {[
              [-0.52, -0.38],
              [0.52, -0.38],
              [-0.52, 0.38],
              [0.52, 0.38],
            ].map(([lx, lz], i) => (
              <mesh key={i} position={[lx, -0.36, lz]} material={materials.woodDark}>
                <boxGeometry args={[0.07, 0.72, 0.07]} />
              </mesh>
            ))}
          </group>
          {/* Yellow Evidence Markers on Floor */}
          {[
            [3.9, 2.6],
            [4.5, 4.5],
            [5.8, 2.3],
            [6.1, 4.3],
          ].map(([ex, ez], idx) => (
            <mesh key={idx} position={[ex, 0.09, ez]} rotation={[0, idx * 0.6, 0]}>
              <coneGeometry args={[0.09, 0.18, 3]} />
              <meshStandardMaterial
                color="#e0b52c"
                emissive="#9c7a14"
                emissiveIntensity={0.6}
                roughness={0.4}
              />
            </mesh>
          ))}
          {/* Dark Stained Concrete Wall Patch (non-graphic mood detail) */}
          <mesh position={[7.14, 1.2, 4.9]} rotation={[0, -Math.PI / 2, 0]}>
            <circleGeometry args={[0.72, 16]} />
            <meshStandardMaterial color="#2b0c0c" roughness={0.65} transparent opacity={0.85} />
          </mesh>
          {/* Environmental 404 Case Evidence Board */}
          <mesh position={[7.15, 1.55, 3.45]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.65, 1.05]} />
            <meshStandardMaterial
              map={tex.crimeBoard}
              emissiveMap={tex.crimeBoard}
              emissive="#ffffff"
              emissiveIntensity={0.6}
              roughness={0.45}
            />
          </mesh>
        </group>
      )}

      {/* ================================================================ */}
      {/* DOOR 003 — ABANDONED HOSPITAL                                    */}
      {/* ================================================================ */}
      {isRoomVisible('door-003') && (
        <group name="room-003-hospital">
          {/* Hospital Steel Bed */}
          <group position={[-5.95, 0, -2.4]}>
            <mesh position={[0, 0.42, 0]} material={materials.conduitMetal}>
              <boxGeometry args={[2.1, 0.12, 1.15]} />
            </mesh>
            <mesh position={[0, 0.58, 0]} material={materials.mattressStained}>
              <boxGeometry args={[1.98, 0.2, 1.05]} />
            </mesh>
            {/* IV Drip Stand */}
            <mesh position={[0.92, 1.02, -0.78]} material={materials.brushedSteel}>
              <cylinderGeometry args={[0.018, 0.024, 2.04, 8]} />
            </mesh>
            <mesh position={[0.92, 1.98, -0.78]} material={materials.brushedSteel}>
              <boxGeometry args={[0.32, 0.025, 0.025]} />
            </mesh>
          </group>
          {/* Abandoned Wheelchair (rotates directly toward doorway on revisit!) */}
          <AbandonedWheelchair
            position={[-3.85, 0, -1.25]}
            rotationY={hudState.revisitMutated['door-003'] ? Math.PI / 2 : -0.65}
            materials={materials}
          />
          {/* Environmental 404 Patient Vitals Monitor */}
          <group position={[-5.75, 0, -3.45]}>
            <mesh position={[0, 0.56, 0]} material={materials.conduitMetal}>
              <boxGeometry args={[0.58, 1.12, 0.48]} />
            </mesh>
            <mesh position={[0, 1.32, 0]} material={materials.darkSteel}>
              <boxGeometry args={[0.54, 0.42, 0.36]} />
            </mesh>
            <mesh position={[0.275, 1.32, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.46, 0.32]} />
              <meshStandardMaterial
                map={tex.hospitalEcg}
                emissiveMap={tex.hospitalEcg}
                emissive="#ffffff"
                emissiveIntensity={1.65}
              />
            </mesh>
          </group>
        </group>
      )}

      {/* ================================================================ */}
      {/* DOOR 004 — THE CHILDREN'S ROOM (EVENT 1 ROCKING CHAIR)           */}
      {/* ================================================================ */}
      {isRoomVisible('door-004') && (
        <group name="room-004-children">
          {/* Small painted iron child's crib */}
          <group position={[6.05, 0, -3.75]}>
            <mesh position={[0, 0.45, 0]} material={materials.mattressStained}>
              <boxGeometry args={[1.55, 0.24, 0.92]} />
            </mesh>
            <mesh position={[0, 0.72, 0.48]} material={materials.conduitMetal}>
              <boxGeometry args={[1.6, 0.65, 0.05]} />
            </mesh>
            <mesh position={[0, 0.72, -0.48]} material={materials.conduitMetal}>
              <boxGeometry args={[1.6, 0.65, 0.05]} />
            </mesh>
          </group>
          {/* Haunted Wooden Rocking Chair (moves by itself until you look away and back!) */}
          <HauntedRockingChair
            position={[5.35, 0, -0.65]}
            rotationY={hudState.revisitMutated['door-004'] ? -Math.PI / 2 : -2.2}
            moving={hudState.rockingChairMoving}
            materials={materials}
          />
          {/* Scattered Vintage Wooden Toy Blocks */}
          {[
            [3.8, -2.5, 0.2],
            [4.05, -2.2, 0.9],
            [3.65, -1.8, -0.4],
          ].map(([tx, tz, rot], idx) => (
            <mesh key={idx} position={[tx, 0.09, tz]} rotation={[0, rot, 0]} material={materials.woodDark}>
              <boxGeometry args={[0.16, 0.16, 0.16]} />
            </mesh>
          ))}
          {/* Environmental 404 Crayon Drawings Taped to Far Wall */}
          <mesh position={[7.15, 1.48, -2.1]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.7, 1.08]} />
            <meshStandardMaterial
              map={tex.childDrawing}
              emissiveMap={tex.childDrawing}
              emissive="#ffffff"
              emissiveIntensity={0.48}
              roughness={0.85}
            />
          </mesh>
        </group>
      )}

      {/* ================================================================ */}
      {/* DOOR 005 — SECURITY ROOM (MONITORS + LIVE CORRIDOR ENTITY FEED)  */}
      {/* ================================================================ */}
      {isRoomVisible('door-005') && (
        <group name="room-005-security">
          {/* Heavy Steel Surveillance Console Desk */}
          <mesh position={[-5.8, 0.42, -7.7]} material={materials.darkSteel}>
            <boxGeometry args={[1.15, 0.84, 2.55]} />
          </mesh>
          {/* 3 Glowing CRT Surveillance Monitors */}
          {[
            { z: -8.45, texMap: tex.securityCam, rotY: Math.PI / 2 - 0.18 },
            { z: -7.7, texMap: tex.security404, rotY: Math.PI / 2 },
            { z: -6.95, texMap: tex.securityCam, rotY: Math.PI / 2 + 0.18 },
          ].map((m, idx) => (
            <group key={idx} position={[-5.75, 1.12, m.z]} rotation={[0, m.rotY, 0]}>
              <mesh material={materials.baseboard}>
                <boxGeometry args={[0.62, 0.46, 0.44]} />
              </mesh>
              <mesh position={[0, 0, 0.226]}>
                <planeGeometry args={[0.52, 0.36]} />
                <meshStandardMaterial
                  map={m.texMap}
                  emissiveMap={m.texMap}
                  emissive="#ffffff"
                  emissiveIntensity={1.6}
                />
              </mesh>
            </group>
          ))}
          {/* Security Swivel Chair */}
          <group
            position={[-4.5, 0, -7.7]}
            rotation={[0, hudState.revisitMutated['door-005'] ? Math.PI / 2 : -1.2, 0]}
          >
            <mesh position={[0, 0.25, 0]} material={materials.conduitMetal}>
              <cylinderGeometry args={[0.035, 0.035, 0.48, 8]} />
            </mesh>
            <mesh position={[0, 0.5, 0]} material={materials.baseboard}>
              <boxGeometry args={[0.5, 0.08, 0.5]} />
            </mesh>
            <mesh position={[0, 0.82, -0.22]} material={materials.baseboard}>
              <boxGeometry args={[0.48, 0.58, 0.08]} />
            </mesh>
          </group>
        </group>
      )}

      {/* ================================================================ */}
      {/* DOOR 006 — THE ELEVATOR (IMPOSSIBLE SUBTERRANEAN ABYSS)          */}
      {/* ================================================================ */}
      {isRoomVisible('door-006') && (
        <group name="room-006-elevator-abyss">
          {/* Towering Monolith Pillars inside the Impossible Shaft */}
          {[
            [4.5, -9.6],
            [4.5, -5.8],
            [7.8, -9.6],
            [7.8, -5.8],
            [10.6, -9.6],
            [10.6, -5.8],
          ].map(([cx, cz], i) => (
            <mesh key={i} position={[cx, 2.9, cz]} material={materials.voidConcrete}>
              <boxGeometry args={[0.75, 5.8, 0.75]} />
            </mesh>
          ))}
          {/* Floating Inverted Crimson Light Bars */}
          {[5.2, 8.6].map((lx, idx) => (
            <mesh
              key={lx}
              position={[lx, 4.3, -7.7]}
              rotation={[0, 0, Math.PI + (idx === 0 ? 0.08 : -0.07)]}
            >
              <boxGeometry args={[0.25, 0.08, 2.2]} />
              <meshStandardMaterial
                color="#c44545"
                emissive="#b52626"
                emissiveIntensity={2.1}
              />
            </mesh>
          ))}
          {/* Upside-Down Massive '404 // EXIT' Sign Floating over the Abyss */}
          <group position={[10.5, 2.0, -7.7]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh material={materials.darkSteel}>
              <boxGeometry args={[1.65, 0.56, 0.12]} />
            </mesh>
            <mesh position={[0, 0, 0.068]}>
              <planeGeometry args={[1.55, 0.48]} />
              <meshStandardMaterial
                map={tex.upsideDownExit}
                emissiveMap={tex.upsideDownExit}
                emissive="#ffffff"
                emissiveIntensity={2.1}
              />
            </mesh>
          </group>
        </group>
      )}

      {/* ================================================================ */}
      {/* DOOR 007 — THE RED ROOM (WALL MESSAGE + SECOND ROTARY TELEPHONE) */}
      {/* ================================================================ */}
      {isRoomVisible('door-007') && (
        <group name="room-007-red-room">
          {/* Lone Institutional Steel Table */}
          <mesh position={[-4.85, 0.42, -12.6]} material={materials.darkSteel}>
            <boxGeometry args={[0.92, 0.84, 0.92]} />
          </mesh>
          {/* Second Rotary Emergency Telephone inside Red Room */}
          <RotaryTelephone
            position={[PHONE_RED_ROOM_POS.x, 0.85, PHONE_RED_ROOM_POS.z]}
            rotationY={Math.PI / 2}
            ringing={hudState.phoneRinging}
            materials={materials}
          />
          {/* Environmental 404 Wall Message */}
          <mesh position={[-7.16, 1.65, -13.6]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[2.1, 1.28]} />
            <meshStandardMaterial
              map={tex.redRoomWall}
              emissiveMap={tex.redRoomWall}
              emissive="#ffffff"
              emissiveIntensity={0.65}
              roughness={0.8}
            />
          </mesh>
        </group>
      )}

      {/* ================================================================ */}
      {/* DOOR 008 — THE EMPTY HOUSE (TV SNAPS ON AUTOMATICALLY!)          */}
      {/* ================================================================ */}
      {isRoomVisible('door-008') && (
        <group name="room-008-empty-house">
          {/* Tattered Domestic Sofa */}
          <group position={[3.95, 0, -14.9]}>
            <mesh position={[0, 0.34, 0]} material={materials.fabricMuted}>
              <boxGeometry args={[1.15, 0.38, 0.85]} />
            </mesh>
            <mesh position={[0, 0.72, -0.34]} material={materials.fabricMuted}>
              <boxGeometry args={[1.15, 0.56, 0.22]} />
            </mesh>
          </group>
          {/* Vintage Wood-Cabinet CRT Television (Turns on automatically on entry!) */}
          <group position={[6.35, 0, -13.3]}>
            <mesh position={[0, 0.36, 0]} material={materials.woodDark}>
              <boxGeometry args={[0.72, 0.72, 1.18]} />
            </mesh>
            <mesh position={[0, 1.08, 0]} material={materials.woodDark}>
              <boxGeometry args={[0.64, 0.74, 0.92]} />
            </mesh>
            <mesh position={[-0.33, 1.1, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[0.76, 0.56]} />
              {hudState.tvTurnedOn ? (
                <meshStandardMaterial
                  map={tex.tv404}
                  emissiveMap={tex.tv404}
                  emissive="#ffffff"
                  emissiveIntensity={1.85}
                />
              ) : (
                <meshStandardMaterial color="#0b0e10" roughness={0.18} metalness={0.5} />
              )}
            </mesh>
          </group>
        </group>
      )}

      {/* ================================================================ */}
      {/* DOOR 009 — THE MIRROR ROOM (INDEPENDENT REFLECTION + NOT FOUND)  */}
      {/* ================================================================ */}
      {isRoomVisible('door-009') && (
        <group name="room-009-mirrors">
          {/* Three Tall Framed Institutional Mirrors on Far West Wall */}
          {[-20.4, -18.9, -17.4].map((mz, idx) => (
            <group key={mz} position={[-7.15, 1.48, mz]}>
              <mesh material={materials.darkSteel}>
                <boxGeometry args={[0.08, 2.15, 1.18]} />
              </mesh>
              <mesh position={[0.048, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[1.04, 2.0]} />
                {idx === 1 ? (
                  <meshStandardMaterial
                    map={tex.mirror404}
                    emissiveMap={tex.mirror404}
                    emissive="#ffffff"
                    emissiveIntensity={0.68}
                    roughness={0.14}
                    metalness={0.78}
                  />
                ) : (
                  <meshStandardMaterial
                    color="#788c90"
                    roughness={0.1}
                    metalness={0.9}
                  />
                )}
              </mesh>
            </group>
          ))}
          {/* Unsettling Independent Reflection Figure inside the Center Mirror */}
          <IndependentMirrorReflection active={hudState.mirrorAnomalyActive} />
        </group>
      )}

      {/* ================================================================ */}
      {/* DOOR 010 — THE ENDLESS CORRIDOR                                  */}
      {/* ================================================================ */}
      {isRoomVisible('door-010') && (
        <group name="room-010-endless-corridor">
          {/* Receding Repeating Concrete Archways */}
          {[4.5, 7.2, 9.9, 12.6, 15.0].map((ax) => (
            <group key={ax} position={[ax, 0, -18.9]}>
              <mesh position={[0, 1.6, -2.0]} material={materials.baseboard}>
                <boxGeometry args={[0.24, 3.2, 0.24]} />
              </mesh>
              <mesh position={[0, 1.6, 2.0]} material={materials.baseboard}>
                <boxGeometry args={[0.24, 3.2, 0.24]} />
              </mesh>
              <mesh position={[0, 3.05, 0]} material={materials.baseboard}>
                <boxGeometry args={[0.24, 0.22, 4.2]} />
              </mesh>
              <mesh position={[0, 3.02, 0]}>
                <boxGeometry args={[0.14, 0.04, 1.1]} />
                <meshStandardMaterial
                  color="#c4d6c8"
                  emissive="#8db596"
                  emissiveIntensity={1.5}
                />
              </mesh>
            </group>
          ))}
          {/* Sealed Far-End 404 Door */}
          <mesh position={[16.32, 1.25, -18.9]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.55, 2.35]} />
            <meshStandardMaterial
              map={tex.endlessDoor}
              emissiveMap={tex.endlessDoor}
              emissive="#ffffff"
              emissiveIntensity={0.85}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
