import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAYER_SPAWN,
  ROOM_DEFINITIONS,
  answerRingingPhoneWhisper,
  createInitialHorrorState,
  detectCurrentRoom,
  findTargetedInteractable,
  interactWithTarget,
  isPositionWalkable,
  resolvePlayerMovement,
  stepEscapeSequence,
  stepHorrorWorld,
  triggerCall100Escape,
} from './worldLogic';

test('spawn lobby and main corridor are walkable while walls block clipping', () => {
  const state = createInitialHorrorState();
  assert.equal(isPositionWalkable(PLAYER_SPAWN.x, PLAYER_SPAWN.z, state), true);
  assert.equal(detectCurrentRoom({ x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z }), 'reception');

  // Walk smoothly north down the corridor
  const moved = resolvePlayerMovement({ x: 0, z: 6.0 }, { x: 0, z: 4.5 }, state);
  assert.equal(moved.z, 4.5);

  // Corridor side walls prevent clipping out into rooms when doors are closed
  assert.equal(isPositionWalkable(-1.75, -2.1, state), false);
  assert.equal(isPositionWalkable(1.75, 3.5, state), false);

  // Diagonal movement against wall slides smoothly along Z
  const slid = resolvePlayerMovement({ x: -1.3, z: 0 }, { x: -2.2, z: -1.0 }, state);
  assert.equal(slid.x, -1.3);
  assert.equal(slid.z, -1.0);
});

test('all 10 doors gate entry until opened with E and allow entering and returning', () => {
  let state = createInitialHorrorState();

  for (const room of ROOM_DEFINITIONS) {
    const thresholdX = room.side === 'west' ? -1.78 : 1.78;
    const insideX = room.side === 'west' ? -2.8 : 2.8;

    // Closed or ajar doors block passing through the threshold
    assert.equal(
      isPositionWalkable(thresholdX, room.doorZ, state),
      false,
      `${room.id} should block entry before opening`
    );

    // Pressing E opens the door
    state = interactWithTarget(state, room.id).state;
    assert.equal(state.doors[room.id], 'open');
    assert.equal(
      isPositionWalkable(thresholdX, room.doorZ, state),
      true,
      `${room.id} threshold should be walkable once open`
    );
    assert.equal(
      isPositionWalkable(insideX, room.doorZ, state),
      true,
      `${room.id} interior should be walkable`
    );
    assert.equal(detectCurrentRoom({ x: insideX, z: room.doorZ }), room.id);
  }
});

test('all 10 environmental 404 discoveries escalate building distortion and trigger lost states', () => {
  let state = createInitialHorrorState();

  for (let i = 0; i < ROOM_DEFINITIONS.length; i++) {
    const room = ROOM_DEFINITIONS[i];
    state = interactWithTarget(state, `clue-${room.id}`).state;
    assert.equal(state.discovered404[room.id], true);
    assert.equal(state.doorsExploredCount, i + 1);

    if (i + 1 === 3) {
      assert.equal(state.buildingDistortion, 1);
      assert.equal(state.phoneRinging, true);
    }
    if (i + 1 === 5) {
      assert.equal(state.buildingDistortion, 2);
      assert.equal(state.exitSignFlipped, true);
    }
    if (i + 1 === 7) {
      assert.equal(state.buildingDistortion, 3);
      assert.equal(state.doorNumbersScrambled, true);
    }
    if (i + 1 === 10) {
      assert.equal(state.lostMessageShown10, true);
      assert.equal(state.whisperText, 'YOU HAVE BEEN HERE BEFORE.');
    }
  }
});

test('rocking chair stops after looking away, TV turns on, and revisiting a room mutates it', () => {
  let state = createInitialHorrorState();

  // Enter Room 004 (Children's Room)
  state = interactWithTarget(state, 'door-004').state;
  const pos004 = { x: 3.5, z: -2.1 };
  state = stepHorrorWorld(state, pos004, { x: 1, z: 0 }, 0.05).state;
  assert.equal(state.rockingChairMoving, true);

  // Turn away (look west) then look back east -> rocking chair stops!
  state = stepHorrorWorld(state, pos004, { x: -0.9, z: 0 }, 0.05).state;
  assert.equal(state.rockingChairLookedAway, true);
  state = stepHorrorWorld(state, pos004, { x: 0.9, z: 0 }, 0.05).state;
  assert.equal(state.rockingChairMoving, false);

  // Leave Room 004 and return -> revisit mutation triggers
  state = stepHorrorWorld(state, { x: 0, z: -2.1 }, { x: 0, z: -1 }, 0.05).state;
  state = stepHorrorWorld(state, pos004, { x: 1, z: 0 }, 0.05).state;
  assert.equal(state.revisitMutated['door-004'], true);

  // Enter Room 008 -> TV automatically turns on
  state = interactWithTarget(state, 'door-008').state;
  const tvRes = stepHorrorWorld(state, { x: 3.5, z: -13.3 }, { x: 1, z: 0 }, 0.05);
  assert.equal(tvRes.state.tvTurnedOn, true);
  assert.equal(tvRes.events.some((e) => e.type === 'tv_turn_on'), true);
});

test('telephone whisper and CALL 100 escape sequence progress cleanly through all 6 steps', () => {
  let state = createInitialHorrorState();
  state.phoneRinging = true;
  state.entityMode = 'stalking';

  // Gaze targets the reception telephone cleanly
  const target = findTargetedInteractable(
    { x: 0.6, y: 1.65, z: 9.0 },
    { x: 0.92, y: -0.35, z: -0.05 },
    state
  );
  assert.equal(target?.id, 'phone-reception');

  // Open phone UI and answer ringing whisper
  state = interactWithTarget(state, 'phone-reception').state;
  assert.equal(state.phoneUiOpen, true);
  const answered = answerRingingPhoneWhisper(state);
  assert.equal(answered.state.whisperText, '"STOP OPENING THE DOORS."');
  assert.equal(answered.state.phoneRinging, false);

  // Trigger CALL 100 — POLICE
  let esc = triggerCall100Escape(answered.state).state;
  assert.equal(esc.escapeActive, true);
  assert.equal(esc.escapeStep, 'connecting');
  assert.equal(esc.entityMode, 'dormant');

  // Advance through all 6 cinematic steps
  const seenSteps = new Set<string>([esc.escapeStep]);
  let completed = false;
  for (let i = 0; i < 140; i++) {
    const res = stepEscapeSequence(esc, 0.1);
    esc = res.state;
    seenSteps.add(esc.escapeStep);
    if (res.phaseCompleted) {
      completed = true;
      break;
    }
  }

  assert.equal(completed, true);
  assert.equal(seenSteps.has('connecting'), true);
  assert.equal(seenSteps.has('silencing'), true);
  assert.equal(seenSteps.has('connected'), true);
  assert.equal(seenSteps.has('lights_on'), true);
  assert.equal(seenSteps.has('safe'), true);
  assert.equal(seenSteps.has('terminated'), true);
  assert.equal(seenSteps.has('escaped'), true);
  assert.equal(esc.escapeLightsLitCount, 6);
  assert.equal(esc.escapeWhiteFade, 1);
});
