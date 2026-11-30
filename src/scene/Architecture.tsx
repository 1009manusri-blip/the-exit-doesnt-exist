import { useMemo } from 'react';
import { ROOM_DEFINITIONS } from '../game/worldLogic';
import { LoadedArchitectureMaterials } from './textures';

interface ArchitectureProps {
  materials: LoadedArchitectureMaterials;
  escapeLightsLitCount: number;
  escapeWhiteFade: number;
}

const WALL_H = 3.2;
const WALL_T = 0.18;

interface WallSpec {
  key: string;
  x: number;
  y?: number;
  z: number;
  w: number;
  h?: number;
  d: number;
  mat: 'corridor' | 'short' | 'crimson' | 'void';
  trim?: boolean;
}

export function Architecture({
  materials,
  escapeLightsLitCount,
  escapeWhiteFade,
}: ArchitectureProps) {
  const walls: WallSpec[] = useMemo(() => {
    const list: WallSpec[] = [
      // === RECEPTION LOBBY WALLS (x in [-3.4, 3.4], z in [7.0, 12.1]) ===
      { key: 'rec-west', x: -3.49, z: 9.55, w: WALL_T, d: 5.28, mat: 'short', trim: true },
      { key: 'rec-east', x: 3.49, z: 9.55, w: WALL_T, d: 5.28, mat: 'short', trim: true },
      { key: 'rec-south', x: 0, z: 12.19, w: 7.16, d: WALL_T, mat: 'short', trim: true },
      // Lobby-to-corridor shoulder walls at z = 7.0
      { key: 'rec-n-west', x: -2.6, z: 7.0, w: 1.8, d: WALL_T, mat: 'short', trim: true },
      { key: 'rec-n-east', x: 2.6, z: 7.0, w: 1.8, d: WALL_T, mat: 'short', trim: true },

      // === NORTH END SEALED CORRIDOR WALL (z = -23.8) ===
      { key: 'cor-north-end', x: 0, z: -23.89, w: 3.76, d: WALL_T, mat: 'short', trim: true },
    ];

    // Corridor partition walls with clean doorways + transom headers for all 10 doors
    const westDoors = ROOM_DEFINITIONS.filter((r) => r.side === 'west').sort(
      (a, b) => b.doorZ - a.doorZ
    );
    const eastDoors = ROOM_DEFINITIONS.filter((r) => r.side === 'east').sort(
      (a, b) => b.doorZ - a.doorZ
    );

    const buildCorridorWall = (side: 'west' | 'east', doors: typeof westDoors) => {
      const x = side === 'west' ? -1.79 : 1.79;
      let cursorZ = 7.0;

      for (const d of doors) {
        const half = d.isElevator ? 0.92 : 0.6;
        const dSouth = d.doorZ + half;
        const dNorth = d.doorZ - half;
        if (cursorZ > dSouth + 0.01) {
          const segLen = cursorZ - dSouth;
          list.push({
            key: `cor-${side}-seg-${d.id}`,
            x,
            z: (cursorZ + dSouth) / 2,
            w: WALL_T,
            d: segLen,
            mat: segLen > 4 ? 'corridor' : 'short',
            trim: true,
          });
        }
        // Transom header wall above each doorway (y = 2.75, h = 0.9)
        const doorH = d.isElevator ? 2.48 : 2.3;
        const headerH = WALL_H - doorH;
        list.push({
          key: `cor-${side}-hdr-${d.id}`,
          x,
          y: doorH + headerH / 2,
          z: d.doorZ,
          w: WALL_T,
          h: headerH,
          d: half * 2,
          mat: 'short',
        });
        cursorZ = dNorth;
      }

      if (cursorZ > -23.8) {
        const segLen = cursorZ - -23.8;
        list.push({
          key: `cor-${side}-tail`,
          x,
          z: (cursorZ - 23.8) / 2,
          w: WALL_T,
          d: segLen,
          mat: 'short',
          trim: true,
        });
      }
    };

    buildCorridorWall('west', westDoors);
    buildCorridorWall('east', eastDoors);

    // Exterior walls for all 10 individual rooms
    for (const r of ROOM_DEFINITIONS) {
      const b = r.bounds;
      const w = b.maxX - b.minX;
      const d = b.maxZ - b.minZ;
      const cx = (b.minX + b.maxX) / 2;
      const cz = (b.minZ + b.maxZ) / 2;
      const mat: WallSpec['mat'] =
        r.id === 'door-007'
          ? 'crimson'
          : r.isElevator || r.isEndless
          ? 'void'
          : 'short';
      const roomH = r.isElevator ? 5.8 : WALL_H;

      // North & South walls of room
      list.push({
        key: `${r.id}-n`,
        x: cx,
        y: roomH / 2,
        z: b.minZ - WALL_T / 2,
        w: w + WALL_T * 2,
        h: roomH,
        d: WALL_T,
        mat,
        trim: false,
      });
      list.push({
        key: `${r.id}-s`,
        x: cx,
        y: roomH / 2,
        z: b.maxZ + WALL_T / 2,
        w: w + WALL_T * 2,
        h: roomH,
        d: WALL_T,
        mat,
        trim: false,
      });

      // Far end wall of room
      const farX = r.side === 'west' ? b.minX - WALL_T / 2 : b.maxX + WALL_T / 2;
      list.push({
        key: `${r.id}-far`,
        x: farX,
        y: roomH / 2,
        z: cz,
        w: WALL_T,
        h: roomH,
        d: d + WALL_T * 2,
        mat,
        trim: false,
      });
    }

    return list;
  }, []);

  const getWallMaterial = (kind: WallSpec['mat']) => {
    switch (kind) {
      case 'corridor':
        return materials.wallCorridor;
      case 'crimson':
        return materials.crimsonWall;
      case 'void':
        return materials.voidConcrete;
      default:
        return materials.wallShort;
    }
  };

  return (
    <group name="building-architecture">
      {/* === RECEPTION LOBBY FLOOR & CEILING === */}
      <mesh
        position={[0, 0, 9.55]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.floorCorridor}
        receiveShadow
      >
        <planeGeometry args={[7.0, 5.3]} />
      </mesh>
      <mesh
        position={[0, WALL_H, 9.55]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.ceilingCorridor}
      >
        <planeGeometry args={[7.0, 5.3]} />
      </mesh>

      {/* === MAIN CORRIDOR FLOOR & CEILING === */}
      <mesh
        position={[0, 0, -8.3]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.floorCorridor}
        receiveShadow
      >
        <planeGeometry args={[3.6, 31.4]} />
      </mesh>
      <mesh
        position={[0, WALL_H, -8.3]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.ceilingCorridor}
      >
        <planeGeometry args={[3.6, 31.4]} />
      </mesh>

      {/* === ALL 10 ROOM FLOORS & CEILINGS === */}
      {ROOM_DEFINITIONS.map((r) => {
        const w = r.bounds.maxX - r.bounds.minX + 0.3;
        const d = r.bounds.maxZ - r.bounds.minZ + 0.2;
        const cx = (r.bounds.minX + r.bounds.maxX) / 2;
        const cz = (r.bounds.minZ + r.bounds.maxZ) / 2;
        const ceilY = r.isElevator ? 5.8 : WALL_H - 0.002;
        return (
          <group key={`shell-${r.id}`}>
            <mesh
              position={[cx, 0.002, cz]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={r.isElevator ? materials.voidFloor : materials.floorCorridor}
              receiveShadow
            >
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh
              position={[cx, ceilY, cz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={r.isElevator ? materials.voidConcrete : materials.ceilingCorridor}
            >
              <planeGeometry args={[w, d]} />
            </mesh>
          </group>
        );
      })}

      {/* === WALLS + BASEBOARDS + WAINSCOTING RAILS === */}
      {walls.map((w) => {
        const h = w.h ?? WALL_H;
        const y = w.y ?? h / 2;
        return (
          <group key={w.key}>
            <mesh
              position={[w.x, y, w.z]}
              material={getWallMaterial(w.mat)}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[w.w, h, w.d]} />
            </mesh>
            {w.trim && (
              <>
                <mesh position={[w.x, 0.08, w.z]} material={materials.baseboard}>
                  <boxGeometry args={[w.w + 0.04, 0.16, w.d + 0.02]} />
                </mesh>
                <mesh position={[w.x, 1.12, w.z]} material={materials.baseboard}>
                  <boxGeometry args={[w.w + 0.03, 0.055, w.d + 0.01]} />
                </mesh>
              </>
            )}
          </group>
        );
      })}

      {/* === EXPOSED OVERHEAD CONDUIT PIPES & STRUCTURAL BEAMS === */}
      <group name="corridor-conduits">
        <mesh
          position={[-1.45, 3.04, -8.2]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.conduitMetal}
        >
          <cylinderGeometry args={[0.032, 0.032, 31.0, 8]} />
        </mesh>
        <mesh
          position={[-1.33, 3.07, -8.2]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.rustedIron}
        >
          <cylinderGeometry args={[0.02, 0.02, 31.0, 8]} />
        </mesh>
        <mesh
          position={[1.45, 3.05, -8.2]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.conduitMetal}
        >
          <cylinderGeometry args={[0.026, 0.026, 31.0, 8]} />
        </mesh>
        {[6.8, 0.7, -4.9, -10.5, -16.1, -21.7].map((bz) => (
          <mesh key={`beam-${bz}`} position={[0, 3.1, bz]} material={materials.baseboard}>
            <boxGeometry args={[3.4, 0.18, 0.22]} />
          </mesh>
        ))}
      </group>

      {/* === CAST-IRON CORRIDOR RADIATORS === */}
      {[0.7, -10.5, -16.1].map((rz) => (
        <group key={`rad-${rz}`} position={[1.54, 0, rz]}>
          <mesh position={[0, 0.38, 0]} material={materials.rustedIron}>
            <boxGeometry args={[0.16, 0.62, 1.05]} />
          </mesh>
          {[-0.36, -0.18, 0, 0.18, 0.36].map((fin) => (
            <mesh key={fin} position={[-0.02, 0.38, fin]} material={materials.darkSteel}>
              <boxGeometry args={[0.19, 0.56, 0.06]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* === RADIANT WHITE ESCAPE PORTAL LIGHT AT FAR NORTH DOOR DURING CALL 100 STEP 4+ === */}
      {escapeLightsLitCount >= 4 && (
        <group position={[0, 1.4, -23.55]} name="escape-white-portal">
          <mesh>
            <planeGeometry args={[2.1, 2.65]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <pointLight
            position={[0, 0.3, 1.4]}
            color="#fff9eb"
            intensity={12 + escapeWhiteFade * 22}
            distance={28}
            decay={1.2}
          />
        </group>
      )}
    </group>
  );
}
