export type GamePhase = 'title' | 'playing' | 'paused' | 'escaping' | 'escaped';

export type DoorId =
  | 'door-001'
  | 'door-002'
  | 'door-003'
  | 'door-004'
  | 'door-005'
  | 'door-006'
  | 'door-007'
  | 'door-008'
  | 'door-009'
  | 'door-010';

export type DoorState = 'closed' | 'ajar' | 'open';

export type InteractableId =
  | DoorId
  | `clue-${DoorId}`
  | 'phone-reception'
  | 'phone-red-room'
  | 'door-south-exit'
  | 'door-north-exit';

export type EntityMode = 'dormant' | 'glimpse-end' | 'glimpse-doorway' | 'stalking';

export type EscapeStep =
  | 'idle'
  | 'connecting'
  | 'silencing'
  | 'connected'
  | 'lights_on'
  | 'safe'
  | 'terminated'
  | 'escaped';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Rect2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoomDefinition {
  id: DoorId;
  code: string;
  corruptedCode: string;
  name: string;
  side: 'west' | 'east';
  doorZ: number;
  bounds: Rect2D;
  cluePos: { x: number; y: number; z: number };
  clueLabel: string;
  clueTitle: string;
  clueLines: string[];
  ambientTheme: 'cold' | 'clinical' | 'domestic' | 'crimson' | 'void' | 'static';
  lightColor: string;
  lightIntensity: number;
  lightPos: [number, number, number];
  isElevator?: boolean;
  isEndless?: boolean;
}

export interface InspectModalData {
  id: string;
  eyebrow: string;
  title: string;
  lines: string[];
  is404?: boolean;
}

export interface WorldEventTrigger {
  type:
    | 'door_creak'
    | 'door_slam'
    | 'door_locked'
    | 'light_flicker'
    | 'footsteps_distant'
    | 'footsteps_above'
    | 'metal_bang'
    | 'phone_ring'
    | 'whisper_phone'
    | 'tv_turn_on'
    | 'elevator_chime'
    | 'entity_appear'
    | 'entity_vanish'
    | 'distant_scream'
    | 'silence_drop'
    | 'discovery_404'
    | 'escape_dial'
    | 'escape_connected'
    | 'escape_light_on'
    | 'escape_complete';
  position?: { x: number; y: number; z: number };
}

export interface HorrorWorldState {
  elapsed: number;
  doors: Record<DoorId, DoorState>;
  discovered404: Record<DoorId, boolean>;
  visitedRooms: Record<DoorId, boolean>;
  revisitMutated: Record<DoorId, boolean>;
  doorsExploredCount: number;
  currentRoomId: DoorId | 'corridor' | 'reception';
  buildingDistortion: number; // 0..4 based on doors explored (3, 5, 7, 9+)
  exitSignFlipped: boolean;
  doorNumbersScrambled: boolean;
  lostMessageShown10: boolean;
  noExitMessageShown: boolean;

  // Room-specific interactive & horror states
  rockingChairMoving: boolean;
  rockingChairLookedAway: boolean;
  tvTurnedOn: boolean;
  mirrorAnomalyActive: boolean;
  elevatorOpened: boolean;
  endlessLoops: number;

  // Telephone state
  phoneRinging: boolean;
  phoneAnsweredWhisper: boolean;
  phoneUiOpen: boolean;
  phoneSource: 'reception' | 'red-room' | null;

  // Entity state
  entityMode: EntityMode;
  entityPos: Vec2;
  entityYaw: number;
  entityTimer: number;
  entityCooldown: number;

  // Unpredictable event pacing
  nextEventTimer: number;
  corridorFlickerIntensity: number;
  ceilingStepsCooldown: number;

  // Tutorial & player feedback
  tutorialStep: 0 | 1 | 2 | 3; // 0=move, 1=open door, 2=explore 404, 3=done
  walkedDistance: number;
  flashlightOn: boolean;
  stamina: number; // 0..1
  activeInspect: InspectModalData | null;
  whisperText: string | null;
  whisperSubtext: string | null;
  whisperTimer: number;

  // CALL 100 — POLICE Escape Sequence
  escapeActive: boolean;
  escapeTimer: number;
  escapeStep: EscapeStep;
  escapeLightsLitCount: number; // 0..6 sequential lights turning on
  escapeWhiteFade: number; // 0..1 whiteout progression
  escapeGoogleTriggered: boolean;
}

export const PLAYER_SPAWN = {
  x: 0,
  y: 1.65,
  z: 10.6,
  yaw: 0, // Facing North (-Z) straight down the main corridor
  pitch: -0.02,
} as const;

export const PLAYER_RADIUS = 0.35;

export const ROOM_DEFINITIONS: readonly RoomDefinition[] = [
  {
    id: 'door-001',
    code: '001',
    corruptedCode: '404',
    name: 'OLD BEDROOM',
    side: 'west',
    doorZ: 3.5,
    bounds: { minX: -7.2, maxX: -1.88, minZ: 0.9, maxZ: 6.1 },
    cluePos: { x: -6.5, y: 1.55, z: 3.5 },
    clueLabel: '[E] Read Wall Writing',
    clueTitle: 'THIS ROOM DOES NOT EXIST',
    clueLines: [
      'Scratched repeatedly across the peeling plaster above the iron bedframe: "THIS ROOM DOES NOT EXIST — 404".',
      'Scattered photographs on the floor all show the same empty corridor from behind your shoulder.',
    ],
    ambientTheme: 'domestic',
    lightColor: '#d9b07c',
    lightIntensity: 2.3,
    lightPos: [-4.5, 2.75, 3.5],
  },
  {
    id: 'door-002',
    code: '002',
    corruptedCode: '404',
    name: 'CRIME SCENE',
    side: 'east',
    doorZ: 3.5,
    bounds: { minX: 1.88, maxX: 7.2, minZ: 0.9, maxZ: 6.1 },
    cluePos: { x: 6.2, y: 1.35, z: 3.5 },
    clueLabel: '[E] Inspect Evidence Board',
    clueTitle: 'CASE #404 — LOCATION NOT FOUND',
    clueLines: [
      'Yellow evidence markers lead to an overturned table and a stained concrete wall.',
      'The investigator placard pinned above the tape reads: "PRECINCT RECORD 404 — BUILDING ADDRESS DOES NOT EXIST. DIAL 100 FROM RECEPTION."',
    ],
    ambientTheme: 'cold',
    lightColor: '#cfd9d4',
    lightIntensity: 2.4,
    lightPos: [4.5, 2.85, 3.5],
  },
  {
    id: 'door-003',
    code: '003',
    corruptedCode: '003?',
    name: 'ABANDONED HOSPITAL',
    side: 'west',
    doorZ: -2.1,
    bounds: { minX: -7.2, maxX: -1.88, minZ: -4.7, maxZ: 0.5 },
    cluePos: { x: -5.65, y: 1.35, z: -2.9 },
    clueLabel: '[E] Inspect Patient Monitor',
    clueTitle: 'VITALS MONITOR — ERROR 404',
    clueLines: [
      'The CRT telemetry screen glows cold green with a flatline trace and blinking amber code: "PATIENT 404 // WARD NOT FOUND".',
      'A rusted wheelchair sits angled toward the doorway as if someone just stood up.',
    ],
    ambientTheme: 'clinical',
    lightColor: '#b7dec7',
    lightIntensity: 2.5,
    lightPos: [-4.5, 2.85, -2.1],
  },
  {
    id: 'door-004',
    code: '004',
    corruptedCode: '404',
    name: "THE CHILDREN'S ROOM",
    side: 'east',
    doorZ: -2.1,
    bounds: { minX: 1.88, maxX: 7.2, minZ: -4.7, maxZ: 0.5 },
    cluePos: { x: 6.3, y: 1.45, z: -2.1 },
    clueLabel: '[E] Inspect Wall Drawings',
    clueTitle: 'CRAYON DRAWING — 404',
    clueLines: [
      'Dozens of taped drawings depict a long corridor with black doorways and a tall shadow standing beside a ringing telephone.',
      'Across the center sheet, heavy wax letters spell: "404 — NONE OF THE DOORS LEAVE".',
    ],
    ambientTheme: 'domestic',
    lightColor: '#d9c49e',
    lightIntensity: 2.1,
    lightPos: [4.5, 2.75, -2.1],
  },
  {
    id: 'door-005',
    code: '005',
    corruptedCode: 'ERR',
    name: 'SECURITY ROOM',
    side: 'west',
    doorZ: -7.7,
    bounds: { minX: -7.2, maxX: -1.88, minZ: -10.3, maxZ: -5.1 },
    cluePos: { x: -5.5, y: 1.25, z: -7.7 },
    clueLabel: '[E] Inspect Security Monitors',
    clueTitle: 'CCTV TERMINAL — ERROR 404',
    clueLines: [
      'The central monitor flashes: "ERROR 404 — EXTERIOR EXIT FEED NOT FOUND."',
      'On the left CRT feed, a grainy live camera angle shows the main corridor outside Door 005. Something dark is standing directly behind where you were.',
    ],
    ambientTheme: 'static',
    lightColor: '#98c7ab',
    lightIntensity: 2.3,
    lightPos: [-4.6, 2.65, -7.7],
  },
  {
    id: 'door-006',
    code: '006',
    corruptedCode: '-0',
    name: 'THE ELEVATOR',
    side: 'east',
    doorZ: -7.7,
    bounds: { minX: 1.88, maxX: 11.4, minZ: -10.3, maxZ: -5.1 },
    cluePos: { x: 8.6, y: 1.5, z: -7.7 },
    clueLabel: '[E] Inspect Abyss Monolith',
    clueTitle: 'FLOOR -0 — LOCATION 404',
    clueLines: [
      'Behind the brushed steel doors there is no elevator cab—only an impossible concrete abyss descending beneath the building.',
      'An inverted backlit sign hangs in the dark: "404 // EXIT".',
    ],
    ambientTheme: 'void',
    lightColor: '#c9524c',
    lightIntensity: 2.6,
    lightPos: [6.8, 2.9, -7.7],
    isElevator: true,
  },
  {
    id: 'door-007',
    code: '007',
    corruptedCode: '404',
    name: 'THE RED ROOM',
    side: 'west',
    doorZ: -13.3,
    bounds: { minX: -7.2, maxX: -1.88, minZ: -15.9, maxZ: -10.7 },
    cluePos: { x: -6.4, y: 1.55, z: -14.1 },
    clueLabel: '[E] Read Wall Message',
    clueTitle: '404 — STOP OPENING THE DOORS',
    clueLines: [
      'Painted in stark dark letters under the low red bulb: "THIS ROOM DOES NOT EXIST — 404. STOP OPENING THE DOORS."',
      'Beside the message sits a lone steel table with an active rotary emergency telephone.',
    ],
    ambientTheme: 'crimson',
    lightColor: '#b83834',
    lightIntensity: 2.35,
    lightPos: [-4.6, 2.65, -13.3],
  },
  {
    id: 'door-008',
    code: '008',
    corruptedCode: '404',
    name: 'THE EMPTY HOUSE',
    side: 'east',
    doorZ: -13.3,
    bounds: { minX: 1.88, maxX: 7.2, minZ: -15.9, maxZ: -10.7 },
    cluePos: { x: 5.9, y: 1.15, z: -13.3 },
    clueLabel: '[E] Inspect Television',
    clueTitle: 'BROADCAST — PAGE NOT FOUND',
    clueLines: [
      'The old wooden television snapped on by itself. Through snow static it shows the building corridor behind you, with a tall silhouette standing just outside the frame.',
      'Burned across the bottom of the screen: "PAGE NOT FOUND — 404".',
    ],
    ambientTheme: 'static',
    lightColor: '#9eb9c9',
    lightIntensity: 2.4,
    lightPos: [4.6, 2.6, -13.3],
  },
  {
    id: 'door-009',
    code: '009',
    corruptedCode: '009?',
    name: 'THE MIRROR ROOM',
    side: 'west',
    doorZ: -18.9,
    bounds: { minX: -7.2, maxX: -1.88, minZ: -21.5, maxZ: -16.3 },
    cluePos: { x: -6.5, y: 1.5, z: -18.9 },
    clueLabel: '[E] Examine Cracked Mirror',
    clueTitle: 'NOT FOUND — 404',
    clueLines: [
      'Deep scratches across the center mirror spell "NOT FOUND — 404".',
      'Your reflection lags a fraction of a second behind your movement—and tilts its head when you hold still.',
    ],
    ambientTheme: 'cold',
    lightColor: '#b4c9cc',
    lightIntensity: 2.35,
    lightPos: [-4.5, 2.75, -18.9],
  },
  {
    id: 'door-010',
    code: '010',
    corruptedCode: '404',
    name: 'THE ENDLESS CORRIDOR',
    side: 'east',
    doorZ: -18.9,
    bounds: { minX: 1.88, maxX: 16.4, minZ: -21.1, maxZ: -16.7 },
    cluePos: { x: 15.6, y: 1.45, z: -18.9 },
    clueLabel: '[E] Try Far Door (404)',
    clueTitle: 'CORRIDOR 404 — NO EXIT',
    clueLines: [
      'Another hallway stretching endlessly inward, terminating at a sealed door stenciled "404 — YOU HAVE BEEN HERE BEFORE".',
      'No door in this building leads outside. Only the telephone can reach help.',
    ],
    ambientTheme: 'void',
    lightColor: '#b7c7b8',
    lightIntensity: 2.25,
    lightPos: [9.2, 2.85, -18.9],
    isEndless: true,
  },
];

export const ROOM_BY_ID: Record<DoorId, RoomDefinition> = ROOM_DEFINITIONS.reduce(
  (acc, room) => {
    acc[room.id] = room;
    return acc;
  },
  {} as Record<DoorId, RoomDefinition>
);

export const PHONE_RECEPTION_POS = { x: 1.72, y: 1.05, z: 8.95 };
export const PHONE_RED_ROOM_POS = { x: -4.85, y: 0.96, z: -12.6 };

export function createInitialHorrorState(): HorrorWorldState {
  const doors = {} as Record<DoorId, DoorState>;
  const discovered404 = {} as Record<DoorId, boolean>;
  const visitedRooms = {} as Record<DoorId, boolean>;
  const revisitMutated = {} as Record<DoorId, boolean>;

  for (const r of ROOM_DEFINITIONS) {
    // Door 001 starts slightly ajar as an inviting visual lead from spawn
    doors[r.id] = r.id === 'door-001' ? 'ajar' : 'closed';
    discovered404[r.id] = false;
    visitedRooms[r.id] = false;
    revisitMutated[r.id] = false;
  }

  return {
    elapsed: 0,
    doors,
    discovered404,
    visitedRooms,
    revisitMutated,
    doorsExploredCount: 0,
    currentRoomId: 'reception',
    buildingDistortion: 0,
    exitSignFlipped: false,
    doorNumbersScrambled: false,
    lostMessageShown10: false,
    noExitMessageShown: false,

    rockingChairMoving: true,
    rockingChairLookedAway: false,
    tvTurnedOn: false,
    mirrorAnomalyActive: false,
    elevatorOpened: false,
    endlessLoops: 0,

    phoneRinging: false,
    phoneAnsweredWhisper: false,
    phoneUiOpen: false,
    phoneSource: null,

    entityMode: 'dormant',
    entityPos: { x: 0, z: -21.5 },
    entityYaw: 0,
    entityTimer: 0,
    entityCooldown: 12,

    nextEventTimer: 11,
    corridorFlickerIntensity: 0,
    ceilingStepsCooldown: 18,

    tutorialStep: 0,
    walkedDistance: 0,
    flashlightOn: true,
    stamina: 1,
    activeInspect: null,
    whisperText: 'FIND THE RIGHT DOOR.',
    whisperSubtext: 'ONE OF THESE WILL LEAD YOU OUT.',
    whisperTimer: 6.5,

    escapeActive: false,
    escapeTimer: 0,
    escapeStep: 'idle',
    escapeLightsLitCount: 0,
    escapeWhiteFade: 0,
    escapeGoogleTriggered: false,
  };
}

export function getDisplayDoorCode(room: RoomDefinition, state: HorrorWorldState): string {
  if (!state.doorNumbersScrambled) return room.code;
  return room.corruptedCode;
}

export function getCurrentLocationLabel(state: HorrorWorldState): string {
  if (state.currentRoomId === 'reception') return 'RECEPTION · LOBBY';
  if (state.currentRoomId === 'corridor') {
    return state.buildingDistortion >= 2 ? 'CORRIDOR · SECTOR 404' : 'MAIN CORRIDOR';
  }
  const room = ROOM_BY_ID[state.currentRoomId];
  const code = getDisplayDoorCode(room, state);
  return `DOOR ${code} · ${room.name}`;
}

export function detectCurrentRoom(pos: Vec2): DoorId | 'corridor' | 'reception' {
  if (pos.z >= 7.0) return 'reception';
  for (let i = 0; i < ROOM_DEFINITIONS.length; i++) {
    const r = ROOM_DEFINITIONS[i];
    if (
      pos.x >= r.bounds.minX &&
      pos.x <= r.bounds.maxX &&
      pos.z >= r.bounds.minZ &&
      pos.z <= r.bounds.maxZ
    ) {
      return r.id;
    }
  }
  return 'corridor';
}

function getWalkableRects(state: HorrorWorldState): Rect2D[] {
  const rects: Rect2D[] = [
    // Reception Lobby (South)
    { minX: -3.4, maxX: 3.4, minZ: 7.0, maxZ: 12.1 },
    // Main Corridor (3.4m wide, 31m long)
    { minX: -1.7, maxX: 1.7, minZ: -23.8, maxZ: 7.2 },
  ];

  for (let i = 0; i < ROOM_DEFINITIONS.length; i++) {
    const room = ROOM_DEFINITIONS[i];
    rects.push(room.bounds);

    // Doorway threshold is passable ONLY once door is open
    if (state.doors[room.id] === 'open') {
      const halfOpen = room.isElevator ? 0.92 : 0.6;
      if (room.side === 'west') {
        rects.push({
          minX: -2.25,
          maxX: -1.25,
          minZ: room.doorZ - halfOpen,
          maxZ: room.doorZ + halfOpen,
        });
      } else {
        rects.push({
          minX: 1.25,
          maxX: 2.25,
          minZ: room.doorZ - halfOpen,
          maxZ: room.doorZ + halfOpen,
        });
      }
    }
  }

  return rects;
}

function getSolidObstacles(state: HorrorWorldState): Rect2D[] {
  const obstacles: Rect2D[] = [
    // Reception desk counter on East side of lobby
    { minX: 1.22, maxX: 3.35, minZ: 8.2, maxZ: 10.35 },
    // Reception waiting bench on West side of lobby
    { minX: -3.3, maxX: -2.45, minZ: 8.4, maxZ: 10.5 },
    // Room 001 Bed & Wardrobe
    { minX: -7.1, maxX: -4.85, minZ: 2.55, maxZ: 4.55 },
    { minX: -7.1, maxX: -6.1, minZ: 4.95, maxZ: 6.0 },
    // Room 002 Overturned Crime Scene Table
    { minX: 4.45, maxX: 5.85, minZ: 2.85, maxZ: 4.25 },
    // Room 003 Hospital Bed
    { minX: -7.1, maxX: -4.85, minZ: -3.2, maxZ: -1.6 },
    // Room 004 Children's Crib
    { minX: 5.1, maxX: 7.05, minZ: -4.45, maxZ: -3.15 },
    // Room 005 Security Console Desk
    { minX: -6.5, maxX: -5.1, minZ: -9.1, maxZ: -6.3 },
    // Room 007 Red Room Phone Table
    { minX: -5.45, maxX: -4.25, minZ: -13.15, maxZ: -12.05 },
    // Room 008 Empty House Sofa & TV Cabinet
    { minX: 3.35, maxX: 4.55, minZ: -15.5, maxZ: -14.35 },
    { minX: 5.8, maxX: 6.9, minZ: -14.1, maxZ: -12.5 },
  ];

  // Partition walls along corridor West (x in [-1.88, -1.7]) and East (x in [1.7, 1.88])
  const westDoors = ROOM_DEFINITIONS.filter((r) => r.side === 'west').sort((a, b) => b.doorZ - a.doorZ);
  const eastDoors = ROOM_DEFINITIONS.filter((r) => r.side === 'east').sort((a, b) => b.doorZ - a.doorZ);

  const pushPartitionSegments = (
    doors: RoomDefinition[],
    minX: number,
    maxX: number
  ) => {
    let cursorZ = 7.0;
    for (const d of doors) {
      const half = d.isElevator ? 0.92 : 0.6;
      const doorNorth = d.doorZ - half;
      const doorSouth = d.doorZ + half;
      if (cursorZ > doorSouth) {
        obstacles.push({ minX, maxX, minZ: doorSouth, maxZ: cursorZ });
      }
      if (state.doors[d.id] !== 'open') {
        obstacles.push({ minX, maxX, minZ: doorNorth, maxZ: doorSouth });
      }
      cursorZ = doorNorth;
    }
    if (cursorZ > -23.8) {
      obstacles.push({ minX, maxX, minZ: -23.8, maxZ: cursorZ });
    }
  };

  pushPartitionSegments(westDoors, -1.88, -1.7);
  pushPartitionSegments(eastDoors, 1.7, 1.88);

  return obstacles;
}

function isPointInRect(x: number, z: number, r: Rect2D): boolean {
  return x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
}

function circleIntersectsRect(cx: number, cz: number, radius: number, r: Rect2D): boolean {
  const closestX = Math.max(r.minX, Math.min(cx, r.maxX));
  const closestZ = Math.max(r.minZ, Math.min(cz, r.maxZ));
  const dx = cx - closestX;
  const dz = cz - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

function isPointInsideWalkable(x: number, z: number, rects: Rect2D[]): boolean {
  for (let i = 0; i < rects.length; i++) {
    if (isPointInRect(x, z, rects[i])) return true;
  }
  return false;
}

export function isPositionWalkable(
  x: number,
  z: number,
  state: HorrorWorldState,
  radius = PLAYER_RADIUS
): boolean {
  const rects = getWalkableRects(state);
  const obstacles = getSolidObstacles(state);

  for (let i = 0; i < obstacles.length; i++) {
    if (circleIntersectsRect(x, z, radius, obstacles[i])) {
      return false;
    }
  }

  if (!isPointInsideWalkable(x, z, rects)) return false;
  const diag = radius * 0.7071;
  const offsets: readonly [number, number][] = [
    [radius, 0],
    [-radius, 0],
    [0, radius],
    [0, -radius],
    [diag, diag],
    [-diag, diag],
    [diag, -diag],
    [-diag, -diag],
  ];

  for (let i = 0; i < offsets.length; i++) {
    const [ox, oz] = offsets[i];
    if (!isPointInsideWalkable(x + ox, z + oz, rects)) {
      return false;
    }
  }
  return true;
}

export function resolvePlayerMovement(
  current: Vec2,
  desired: Vec2,
  state: HorrorWorldState
): Vec2 {
  if (isPositionWalkable(desired.x, desired.z, state)) return desired;
  if (isPositionWalkable(desired.x, current.z, state)) return { x: desired.x, z: current.z };
  if (isPositionWalkable(current.x, desired.z, state)) return { x: current.x, z: desired.z };
  return current;
}

interface AnchorEntry {
  id: InteractableId;
  x: number;
  y: number;
  z: number;
  maxDist: number;
  roomScope?: DoorId | 'reception' | 'corridor';
}

function buildInteractableAnchors(): AnchorEntry[] {
  const list: AnchorEntry[] = [
    {
      id: 'phone-reception',
      x: PHONE_RECEPTION_POS.x,
      y: PHONE_RECEPTION_POS.y,
      z: PHONE_RECEPTION_POS.z,
      maxDist: 2.75,
    },
    {
      id: 'phone-red-room',
      x: PHONE_RED_ROOM_POS.x,
      y: PHONE_RED_ROOM_POS.y,
      z: PHONE_RED_ROOM_POS.z,
      maxDist: 2.5,
      roomScope: 'door-007',
    },
    {
      id: 'door-south-exit',
      x: 0,
      y: 1.25,
      z: 12.05,
      maxDist: 2.6,
    },
    {
      id: 'door-north-exit',
      x: 0,
      y: 1.25,
      z: -23.75,
      maxDist: 2.6,
    },
  ];

  for (const room of ROOM_DEFINITIONS) {
    list.push({
      id: room.id,
      x: room.side === 'west' ? -1.72 : 1.72,
      y: 1.25,
      z: room.doorZ,
      maxDist: 2.65,
    });
    list.push({
      id: `clue-${room.id}` as InteractableId,
      x: room.cluePos.x,
      y: room.cluePos.y,
      z: room.cluePos.z,
      maxDist: 2.9,
      roomScope: room.id,
    });
  }

  return list;
}

const ALL_ANCHORS = buildInteractableAnchors();

export function getInteractablePrompt(
  id: InteractableId,
  state: HorrorWorldState
): string | null {
  if (state.escapeActive) return null;

  if (id === 'phone-reception' || id === 'phone-red-room') {
    return state.phoneRinging
      ? '[E] Answer Ringing Telephone'
      : '[E] Use Emergency Telephone';
  }
  if (id === 'door-south-exit') {
    return '[E] Push Chained Exit Doors';
  }
  if (id === 'door-north-exit') {
    return '[E] Open Emergency Exit';
  }

  if (id.startsWith('clue-')) {
    const doorId = id.slice(5) as DoorId;
    const room = ROOM_BY_ID[doorId];
    return room ? room.clueLabel : null;
  }

  const room = ROOM_BY_ID[id as DoorId];
  if (!room) return null;
  const code = getDisplayDoorCode(room, state);
  const dState = state.doors[room.id];
  if (room.isElevator) {
    return dState === 'open'
      ? `[E] Close Elevator ${code}`
      : `[E] Call Elevator ${code}`;
  }
  return dState === 'open'
    ? `[E] Close Door ${code}`
    : `[E] Open Door ${code} — ${room.name}`;
}

export function findTargetedInteractable(
  playerPos: { x: number; y: number; z: number },
  lookDir: { x: number; y: number; z: number },
  state: HorrorWorldState
): { id: InteractableId; prompt: string } | null {
  if (state.escapeActive || state.phoneUiOpen || state.activeInspect) return null;

  let bestId: InteractableId | null = null;
  let bestPrompt: string | null = null;
  let bestScore = -Infinity;

  const currentRoom = detectCurrentRoom({ x: playerPos.x, z: playerPos.z });

  for (let i = 0; i < ALL_ANCHORS.length; i++) {
    const anchor = ALL_ANCHORS[i];
    if (anchor.roomScope && anchor.roomScope !== currentRoom) continue;

    const prompt = getInteractablePrompt(anchor.id, state);
    if (!prompt) continue;

    const dx = anchor.x - playerPos.x;
    const dy = anchor.y - playerPos.y;
    const dz = anchor.z - playerPos.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist > anchor.maxDist || dist < 0.001) continue;

    const dot = (dx * lookDir.x + dy * lookDir.y + dz * lookDir.z) / dist;
    if (dot < 0.68) continue;

    const score = dot * 2.2 - dist * 0.35;
    if (score > bestScore) {
      bestScore = score;
      bestId = anchor.id;
      bestPrompt = prompt;
    }
  }

  return bestId && bestPrompt ? { id: bestId, prompt: bestPrompt } : null;
}

function registerRoomDiscovery(
  next: HorrorWorldState,
  roomId: DoorId,
  events: WorldEventTrigger[]
): void {
  if (next.discovered404[roomId]) return;
  next.discovered404 = { ...next.discovered404, [roomId]: true };
  const count = Object.values(next.discovered404).filter(Boolean).length;
  next.doorsExploredCount = count;

  if (next.tutorialStep < 3) {
    next.tutorialStep = 3;
  }

  // Update escalating building distortion milestones (3, 5, 7, 9, 10)
  if (count >= 9) {
    next.buildingDistortion = 4;
  } else if (count >= 7) {
    next.buildingDistortion = 3;
    next.doorNumbersScrambled = true;
  } else if (count >= 5) {
    next.buildingDistortion = 2;
    next.exitSignFlipped = true;
  } else if (count >= 3) {
    next.buildingDistortion = 1;
    if (!next.phoneAnsweredWhisper) {
      next.phoneRinging = true;
      events.push({ type: 'phone_ring', position: PHONE_RECEPTION_POS });
    }
  }

  const room = ROOM_BY_ID[roomId];
  events.push({ type: 'discovery_404', position: room.cluePos });

  if (count >= 10 && !next.lostMessageShown10) {
    next.lostMessageShown10 = true;
    next.whisperText = 'YOU HAVE BEEN HERE BEFORE.';
    next.whisperSubtext = 'THERE IS NO EXIT. FIND THE TELEPHONE.';
    next.whisperTimer = 6.5;
  } else if (count === 7) {
    next.whisperText = 'LOCATION NOT FOUND — 404';
    next.whisperSubtext = 'The door numbers are changing.';
    next.whisperTimer = 5.5;
  } else if (count === 5) {
    next.whisperText = 'LOCATION NOT FOUND — 404';
    next.whisperSubtext = 'The EXIT sign is pointing the wrong way.';
    next.whisperTimer = 5.5;
  } else if (count === 3) {
    next.whisperText = 'LOCATION NOT FOUND — 404';
    next.whisperSubtext = 'A telephone is ringing back in Reception.';
    next.whisperTimer = 5.8;
  } else {
    next.whisperText = 'LOCATION NOT FOUND — 404';
    next.whisperSubtext = `${room.name} is another dead end.`;
    next.whisperTimer = 4.6;
  }
}

export function triggerCall100Escape(state: HorrorWorldState): {
  state: HorrorWorldState;
  events: WorldEventTrigger[];
} {
  if (state.escapeActive) return { state, events: [] };
  const next: HorrorWorldState = {
    ...state,
    phoneUiOpen: false,
    phoneRinging: false,
    activeInspect: null,
    escapeActive: true,
    escapeTimer: 0,
    escapeStep: 'connecting',
    escapeLightsLitCount: 0,
    escapeWhiteFade: 0,
    escapeGoogleTriggered: false,
    entityMode: 'dormant',
    entityTimer: 0,
    corridorFlickerIntensity: 0,
    whisperText: 'CONNECTING TO EMERGENCY SERVICES...',
    whisperSubtext: 'DIALING 100 — POLICE DISPATCH',
    whisperTimer: 3.0,
  };
  return {
    state: next,
    events: [{ type: 'escape_dial', position: PHONE_RECEPTION_POS }],
  };
}

export function answerRingingPhoneWhisper(state: HorrorWorldState): {
  state: HorrorWorldState;
  events: WorldEventTrigger[];
} {
  const next: HorrorWorldState = {
    ...state,
    phoneRinging: false,
    phoneAnsweredWhisper: true,
    whisperText: '"STOP OPENING THE DOORS."',
    whisperSubtext: 'Only static remains on the line.',
    whisperTimer: 5.5,
  };
  return {
    state: next,
    events: [{ type: 'whisper_phone', position: PHONE_RECEPTION_POS }],
  };
}

export function interactWithTarget(
  state: HorrorWorldState,
  targetId: InteractableId
): { state: HorrorWorldState; events: WorldEventTrigger[] } {
  if (state.escapeActive) return { state, events: [] };

  const next: HorrorWorldState = { ...state };
  const events: WorldEventTrigger[] = [];

  if (targetId === 'phone-reception' || targetId === 'phone-red-room') {
    next.phoneUiOpen = true;
    next.phoneSource = targetId === 'phone-reception' ? 'reception' : 'red-room';
    return { state: next, events };
  }

  if (targetId === 'door-south-exit') {
    next.whisperText = 'Chained shut from outside.';
    next.whisperSubtext = 'No ordinary door in this building will open to the street.';
    next.whisperTimer = 4.6;
    events.push({ type: 'door_locked', position: { x: 0, y: 1.25, z: 12.05 } });
    return { state: next, events };
  }

  if (targetId === 'door-north-exit') {
    next.whisperText = 'THERE IS NO EXIT.';
    next.whisperSubtext = 'ERROR 404 — SEALED FROM BEHIND.';
    next.whisperTimer = 5.0;
    next.noExitMessageShown = true;
    events.push({ type: 'door_locked', position: { x: 0, y: 1.25, z: -23.75 } });
    return { state: next, events };
  }

  if (targetId.startsWith('clue-')) {
    const roomId = targetId.slice(5) as DoorId;
    const room = ROOM_BY_ID[roomId];
    if (room) {
      registerRoomDiscovery(next, roomId, events);
      next.activeInspect = {
        id: targetId,
        eyebrow: `DOOR ${getDisplayDoorCode(room, next)} · ${room.name}`,
        title: room.clueTitle,
        lines: room.clueLines,
        is404: true,
      };
    }
    return { state: next, events };
  }

  const room = ROOM_BY_ID[targetId as DoorId];
  if (room) {
    const prevDoorState = state.doors[room.id];
    const nextDoorState: DoorState = prevDoorState === 'open' ? 'closed' : 'open';
    next.doors = { ...state.doors, [room.id]: nextDoorState };

    if (next.tutorialStep < 2 && nextDoorState === 'open') {
      next.tutorialStep = 2;
    }

    const doorPos = { x: room.side === 'west' ? -1.7 : 1.7, y: 1.25, z: room.doorZ };
    if (room.isElevator && nextDoorState === 'open') {
      next.elevatorOpened = true;
      events.push({ type: 'elevator_chime', position: doorPos });
    } else {
      events.push({ type: 'door_creak', position: doorPos });
    }
  }

  return { state: next, events };
}

export function stepEscapeSequence(
  state: HorrorWorldState,
  dt: number
): { state: HorrorWorldState; events: WorldEventTrigger[]; phaseCompleted: boolean } {
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  if (!state.escapeActive || safeDt === 0) {
    return { state, events: [], phaseCompleted: false };
  }

  const next: HorrorWorldState = { ...state };
  const events: WorldEventTrigger[] = [];
  const prevStep = state.escapeStep;
  const prevLights = state.escapeLightsLitCount;

  next.escapeTimer += safeDt;
  const t = next.escapeTimer;

  // Step 1 (0 - 2.4s): Connecting
  if (t < 2.4) {
    next.escapeStep = 'connecting';
    next.whisperText = 'CONNECTING TO EMERGENCY SERVICES...';
    next.whisperSubtext = 'HOLD THE LINE';
  }
  // Step 2 (2.4 - 4.6s): Ambient horror fades, lights stabilize, entity gone
  else if (t < 4.6) {
    next.escapeStep = 'silencing';
    next.whisperText = 'CONNECTING TO EMERGENCY SERVICES...';
    next.whisperSubtext = 'THE BUILDING FALLS SILENT';
    if (prevStep !== 'silencing') {
      events.push({ type: 'silence_drop' });
    }
  }
  // Step 3 (4.6 - 7.0s): Call connected
  else if (t < 7.0) {
    next.escapeStep = 'connected';
    next.whisperText = 'CALL CONNECTED.';
    next.whisperSubtext = 'HELP IS ON THE WAY.';
    if (prevStep !== 'connected') {
      events.push({ type: 'escape_connected' });
    }
  }
  // Step 4 (7.0 - 9.8s): Corridor lights turn on one by one + distant door opens + bright white light
  else if (t < 9.8) {
    next.escapeStep = 'lights_on';
    const progress = (t - 7.0) / 2.8;
    const lightsCount = Math.min(6, Math.floor(progress * 6) + 1);
    next.escapeLightsLitCount = lightsCount;
    next.escapeWhiteFade = Math.max(0, (progress - 0.45) / 0.55) * 0.55;
    next.whisperText = 'HELP IS ON THE WAY.';
    next.whisperSubtext = 'FOLLOW THE LIGHT';
    if (lightsCount > prevLights) {
      events.push({ type: 'escape_light_on' });
    }
  }
  // Step 5 (9.8 - 12.2s): You are safe now -> Connection terminated
  else if (t < 12.2) {
    next.escapeStep = t < 11.1 ? 'safe' : 'terminated';
    next.escapeLightsLitCount = 6;
    next.escapeWhiteFade = Math.min(1, 0.55 + ((t - 9.8) / 2.4) * 0.45);
    if (t < 11.1) {
      next.whisperText = 'YOU ARE SAFE NOW.';
      next.whisperSubtext = null;
    } else {
      next.whisperText = 'CONNECTION TERMINATED.';
      next.whisperSubtext = null;
    }
  }
  // Step 6 (12.2s+): Transition to clean bright escaped screen
  else {
    next.escapeStep = 'escaped';
    next.escapeLightsLitCount = 6;
    next.escapeWhiteFade = 1;
    next.whisperText = null;
    next.whisperSubtext = null;
    if (prevStep !== 'escaped') {
      events.push({ type: 'escape_complete' });
    }
    return { state: next, events, phaseCompleted: true };
  }

  return { state: next, events, phaseCompleted: false };
}

/**
 * Advances timed psychological horror events, room discoveries, revisit mutations,
 * entity stalking/glimpses, and escalating building disorientation.
 */
export function stepHorrorWorld(
  state: HorrorWorldState,
  playerPos: Vec2,
  lookDir: { x: number; z: number },
  dt: number,
  isSprinting = false,
  movedDist = 0
): { state: HorrorWorldState; events: WorldEventTrigger[] } {
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  if (safeDt === 0 || state.escapeActive) return { state, events: [] };

  const events: WorldEventTrigger[] = [];
  const next: HorrorWorldState = { ...state };
  next.elapsed += safeDt;
  next.walkedDistance += movedDist;

  // Stamina drain/recovery for SHIFT sprint
  if (isSprinting && movedDist > 0.001) {
    next.stamina = Math.max(0, next.stamina - safeDt * 0.24);
  } else {
    next.stamina = Math.min(1, next.stamina + safeDt * 0.18);
  }

  // Tutorial progression
  if (next.tutorialStep === 0 && next.walkedDistance >= 2.2) {
    next.tutorialStep = 1;
  }

  // Whisper decay
  if (next.whisperTimer > 0) {
    next.whisperTimer = Math.max(0, next.whisperTimer - safeDt);
    if (next.whisperTimer === 0) {
      next.whisperText = null;
      next.whisperSubtext = null;
    }
  }

  // Decay brief flicker surge
  if (next.corridorFlickerIntensity > 0) {
    next.corridorFlickerIntensity = Math.max(0, next.corridorFlickerIntensity - safeDt * 0.65);
  }

  // Room entry detection & revisit mutation (Event 7)
  const prevRoom = state.currentRoomId;
  const nowRoom = detectCurrentRoom(playerPos);
  next.currentRoomId = nowRoom;

  if (nowRoom !== prevRoom && nowRoom !== 'corridor' && nowRoom !== 'reception') {
    const room = ROOM_BY_ID[nowRoom];
    if (next.visitedRooms[nowRoom] && !next.revisitMutated[nowRoom]) {
      // Event 7: Returning to a previously explored room changes something inside!
      next.revisitMutated = { ...next.revisitMutated, [nowRoom]: true };
      next.whisperText = 'Something in this room has moved.';
      next.whisperSubtext = null;
      next.whisperTimer = 4.0;
      events.push({ type: 'silence_drop' });
    } else if (!next.visitedRooms[nowRoom]) {
      next.visitedRooms = { ...next.visitedRooms, [nowRoom]: true };
    }

    // Event 6: Entering Door 008 automatically snaps the vintage TV on!
    if (nowRoom === 'door-008' && !next.tvTurnedOn) {
      next.tvTurnedOn = true;
      events.push({ type: 'tv_turn_on', position: room.cluePos });
      next.whisperText = 'The television turned on by itself.';
      next.whisperSubtext = null;
      next.whisperTimer = 3.8;
    }

    // Event 9 / Mirror Room anomaly on entry
    if (nowRoom === 'door-009') {
      next.mirrorAnomalyActive = true;
    }

    // Event 5: Footsteps above you in a building with no upper floor
    if (
      next.ceilingStepsCooldown <= 0 &&
      (nowRoom === 'door-001' || nowRoom === 'door-003' || nowRoom === 'door-004')
    ) {
      next.ceilingStepsCooldown = 28;
      events.push({
        type: 'footsteps_above',
        position: { x: playerPos.x, y: 3.4, z: playerPos.z },
      });
      if (!next.whisperText) {
        next.whisperText = 'Footsteps directly overhead. There is no upper floor.';
        next.whisperSubtext = null;
        next.whisperTimer = 4.4;
      }
    }

    // Event 2: Occasionally a door silently closes behind the player once inside
    if (
      next.doorsExploredCount >= 2 &&
      nowRoom !== 'door-006' &&
      nowRoom !== 'door-010' &&
      Math.abs(playerPos.x) > 3.1 &&
      next.doors[nowRoom] === 'open' &&
      (next.doorsExploredCount + Math.floor(next.elapsed)) % 3 === 0
    ) {
      next.doors = { ...next.doors, [nowRoom]: 'closed' };
      events.push({
        type: 'door_slam',
        position: { x: room.side === 'west' ? -1.7 : 1.7, y: 1.25, z: room.doorZ },
      });
    }
  }

  // Auto-register 404 discovery when walking deep inside a room near its 404 centerpiece
  if (nowRoom !== 'corridor' && nowRoom !== 'reception' && !next.discovered404[nowRoom]) {
    const room = ROOM_BY_ID[nowRoom];
    const distToClue = Math.hypot(playerPos.x - room.cluePos.x, playerPos.z - room.cluePos.z);
    if (distToClue < 2.8) {
      registerRoomDiscovery(next, nowRoom, events);
    }
  }

  // Event 1 (Door 004): Rocking chair moves slowly; when player turns away and looks back, it stops!
  if (nowRoom === 'door-004' && next.rockingChairMoving) {
    // Chair is near (5.4, -0.6). Looking east/north faces it; turning west (lookDir.x < -0.55) looks away
    if (lookDir.x < -0.55) {
      next.rockingChairLookedAway = true;
    } else if (next.rockingChairLookedAway && lookDir.x > 0.45) {
      next.rockingChairMoving = false;
      next.whisperText = 'The rocking chair stopped.';
      next.whisperSubtext = null;
      next.whisperTimer = 3.5;
      events.push({ type: 'silence_drop' });
    }
  }

  if (next.ceilingStepsCooldown > 0) {
    next.ceilingStepsCooldown = Math.max(0, next.ceilingStepsCooldown - safeDt);
  }

  // === THE ENTITY BEHAVIOR & PRESENCE ===
  const inMainCorridor = nowRoom === 'corridor';

  if (next.entityMode === 'dormant') {
    next.entityCooldown = Math.max(0, next.entityCooldown - safeDt);
    const freqScale = next.buildingDistortion >= 4 ? 0.45 : next.buildingDistortion >= 2 ? 0.7 : 1.0;

    if (
      next.entityCooldown <= 0 &&
      inMainCorridor &&
      playerPos.z < 5.5 &&
      playerPos.z > -16.0 &&
      next.doorsExploredCount >= 1
    ) {
      // Choose between distant corridor glimpse, doorway figure, or slow stalking based on distortion
      const roll = (Math.floor(next.elapsed * 13) + next.doorsExploredCount) % 10;
      if (lookDir.z < -0.4 && roll < 5) {
        // Event 3: Shadow at far end of corridor
        next.entityMode = 'glimpse-end';
        next.entityPos = { x: 0.08, z: Math.max(-22.8, playerPos.z - 12.5) };
        next.entityYaw = 0;
        next.entityTimer = 3.2;
        next.corridorFlickerIntensity = 1.0;
        next.entityCooldown = 19 * freqScale;
        events.push({
          type: 'entity_appear',
          position: { x: next.entityPos.x, y: 1.4, z: next.entityPos.z },
        });
      } else if (roll < 8) {
        // Event 8: Figure standing in a doorway while lights flicker
        const targetRoom =
          ROOM_DEFINITIONS[(next.doorsExploredCount + 2) % ROOM_DEFINITIONS.length];
        next.entityMode = 'glimpse-doorway';
        next.entityPos = {
          x: targetRoom.side === 'west' ? -1.45 : 1.45,
          z: targetRoom.doorZ,
        };
        next.entityYaw = targetRoom.side === 'west' ? Math.PI / 2 : -Math.PI / 2;
        next.entityTimer = 2.4;
        next.corridorFlickerIntensity = 1.0;
        next.entityCooldown = 17 * freqScale;
        events.push({
          type: 'light_flicker',
          position: { x: next.entityPos.x, y: 2.8, z: next.entityPos.z },
        });
        events.push({
          type: 'entity_appear',
          position: { x: next.entityPos.x, y: 1.4, z: next.entityPos.z },
        });
      } else if (next.doorsExploredCount >= 3) {
        // Stalking mode: follows player slowly down the corridor from a distance
        const behindZ = playerPos.z + (lookDir.z < 0 ? -11.5 : 11.5);
        const clampedZ = Math.max(-22.5, Math.min(5.5, behindZ));
        next.entityMode = 'stalking';
        next.entityPos = { x: 0, z: clampedZ };
        next.entityYaw = clampedZ < playerPos.z ? 0 : Math.PI;
        next.entityTimer = 5.5;
        next.corridorFlickerIntensity = 0.85;
        next.entityCooldown = 22 * freqScale;
        events.push({
          type: 'entity_appear',
          position: { x: 0, y: 1.4, z: clampedZ },
        });
      }
    }
  } else {
    next.entityTimer -= safeDt;
    const distToEntity = Math.hypot(
      playerPos.x - next.entityPos.x,
      playerPos.z - next.entityPos.z
    );

    if (next.entityMode === 'stalking' && distToEntity > 3.6) {
      // Slowly glides/stalks toward the player along the corridor
      const dx = playerPos.x - next.entityPos.x;
      const dz = playerPos.z - next.entityPos.z;
      const len = Math.max(0.001, Math.hypot(dx, dz));
      const stalkSpeed = 1.35;
      next.entityPos = {
        x: Math.max(-1.1, Math.min(1.1, next.entityPos.x + (dx / len) * stalkSpeed * safeDt)),
        z: next.entityPos.z + (dz / len) * stalkSpeed * safeDt,
      };
      next.entityYaw = Math.atan2(dx, dz);
    }

    // Vanishes quietly if timer expires or player gets close (psychological dread, not cheap jumpscare spam)
    if (next.entityTimer <= 0 || distToEntity < 3.4) {
      const vanishPos = { x: next.entityPos.x, y: 1.4, z: next.entityPos.z };
      next.entityMode = 'dormant';
      next.entityTimer = 0;
      events.push({ type: 'entity_vanish', position: vanishPos });
    }
  }

  // === UNPREDICTABLE AMBIENT HORROR EVENTS (GRADUAL SUSPENSE) ===
  next.nextEventTimer -= safeDt;
  if (next.nextEventTimer <= 0) {
    const baseDelay = Math.max(8, 17 - next.buildingDistortion * 2.2);
    next.nextEventTimer = baseDelay + ((Math.floor(next.elapsed * 7) % 6) * 1.1);

    const pick = (Math.floor(next.elapsed * 3) + next.doorsExploredCount) % 6;
    if (pick === 0) {
      // Event 9: A closed door slowly opens slightly by itself
      const closedRoom = ROOM_DEFINITIONS.find(
        (r) => next.doors[r.id] === 'closed' && !r.isElevator && r.id !== nowRoom
      );
      if (closedRoom) {
        next.doors = { ...next.doors, [closedRoom.id]: 'ajar' };
        events.push({
          type: 'door_creak',
          position: { x: closedRoom.side === 'west' ? -1.7 : 1.7, y: 1.25, z: closedRoom.doorZ },
        });
      }
    } else if (pick === 1) {
      // Distant footsteps down the corridor
      events.push({
        type: 'footsteps_distant',
        position: { x: 0, y: 0.4, z: Math.max(-22, playerPos.z - 10) },
      });
    } else if (pick === 2) {
      // Brief corridor electrical flicker
      next.corridorFlickerIntensity = 0.9;
      events.push({
        type: 'light_flicker',
        position: { x: 0, y: 3.1, z: playerPos.z - 4 },
      });
    } else if (pick === 3) {
      // Distant metallic bang from deeper inside the building
      events.push({
        type: 'metal_bang',
        position: { x: 1.8, y: 1.5, z: -15.0 },
      });
    } else if (pick === 4 && next.doorsExploredCount >= 2 && !next.phoneRinging && !next.phoneAnsweredWhisper) {
      // Event 4: Old telephone starts ringing in Reception / Red Room
      next.phoneRinging = true;
      events.push({ type: 'phone_ring', position: PHONE_RECEPTION_POS });
    } else if (pick === 5 && next.doorsExploredCount >= 4) {
      // Rare distant echoing scream followed by eerie silence
      events.push({
        type: 'distant_scream',
        position: { x: -4.0, y: 1.8, z: -22.0 },
      });
    }
  }

  return { state: next, events };
}
