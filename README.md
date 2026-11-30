# THE EXIT DOESN'T EXIST

An interactive first-person 3D psychological horror **HTTP 404** web experience built with React, Three.js, React Three Fiber, and Express.

## Concept

When a visitor lands on a missing URL (or explores the experience directly), they wake up inside an abandoned institutional corridor lined with ten numbered doors (`001`–`010`). Every door opens into a distinct 3D room—an old bedroom, a fictional crime scene, an abandoned hospital room, a children's room with a self-rocking chair, a security monitoring room, an impossible elevator shaft, a crimson telephone room, an empty house with an auto-triggering CRT television, a mirror room, and an endless corridor—and every single room conceals an environmental **404 — Location Not Found** dead end.

There are two ways out:
- **In-game fictional escape**: Use the vintage rotary telephone at the Reception Desk or inside Door `007` and choose **`[ CALL 100 — POLICE ]`** (strictly fictional in-game dispatch—no real emergency call is placed) to trigger a 6-step rescue sequence and reach the escape screen.
- **Direct homepage escape**: A visible **`HOME`** (`href="/"`) link is available at all times across the title screen, active HUD, pause menu, telephone modal, and escape screen—working even in a fresh browser tab with no session history.

## Controls & Accessibility

- **Move / Run**: `WASD` (or Arrow Up/Down) + `SHIFT` to sprint
- **Look**: Mouse (Pointer Lock or click-and-drag), `ArrowLeft` / `ArrowRight` / `Q`, or touch-drag on mobile
- **Interact**: `E` to open doors, inspect 404 clues, or use the Emergency Telephone
- **Flashlight**: `F`
- **Pause**: `ESC` or `P`
- **Audio**: Never autoplays; starts only after user interaction (`START EXPERIENCE` or audio controls) with visible **Mute** (`M`) and volume controls
- **Accessibility**: Full keyboard navigation with visible focus indicators, `prefers-reduced-motion` support (disables head-bob, idle camera sway, sprint FOV kick, and harsh fluorescent strobing), high-contrast typography, and responsive layout down to `360px` width

## Real HTTP 404 Implementation

The application returns a genuine **HTTP `404 Not Found`** status code for missing single-segment and nested routes (e.g., `/does-not-exist`, `/nested/missing/path`) while serving `/` and static assets with HTTP `200 OK`:

- **Node / Express (`server.ts`)**: Used in local development (`npm run dev`) and production (`npm start`). Serves `/` and static assets with `200 OK`, missing static file extensions with `404` plain text, and all missing or nested document URLs with `404` + the custom horror HTML experience.
- **Static build (`npm run build`)**: Runs `vite build` and copies `dist/index.html` to `dist/404.html`.
- **Vercel (`vercel.json`)**: Uses `{ "handle": "filesystem" }` followed by `{ "src": "/.*", "status": 404, "dest": "/404.html" }`.
- **Netlify (`netlify.toml`)**: Uses `[[redirects]]` from `/*` to `/404.html` with `status = 404`.

Verify real HTTP 404 responses on any deployed URL:

```bash
curl -i https://YOUR-DEPLOYED-DOMAIN/missing/nested/route-404
```

Expected response header: `HTTP/2 404` (or `HTTP/1.1 404 Not Found`) with `content-type: text/html`.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (HTTP `200`) or any missing URL such as `http://localhost:3000/sector/404/missing` (HTTP `404`).

### Production Build & Verification

```bash
npm run build
npm start
```

### Type-Check & Unit Tests

```bash
npm run lint
npx --yes tsx --test src/game/worldLogic.test.ts src/server/routePolicy.test.ts
```

## Technologies Used

- **React 19** & **TypeScript**
- **Vite 8**
- **Tailwind CSS 4** (`@tailwindcss/vite`)
- **Three.js**, **@react-three/fiber**, **@react-three/drei**
- **Express 4** (custom HTTP 404 server)
- **Lucide React** (minimal UI icons)
- **Web Audio API** (procedural spatial sound synthesis—no external audio files)

## Deployment Information

- **Cloud Run / Node.js / AI Studio**: Runs `npm run build` followed by `npm start` (`NODE_ENV=production node server.ts` on `process.env.PORT || 3000`).
- **Vercel**: Connect the repository and deploy; `vercel.json` automatically builds `dist/` + `dist/404.html` and serves missing single-segment and nested routes with HTTP `404`.
- **Netlify**: Connect the repository and deploy; `netlify.toml` builds `dist/` + `dist/404.html` and serves missing routes with HTTP `404`.

## AI Tools Disclosure

- **Google AI Studio / Gemini**: Assisted with designing and implementing the interactive 3D Three.js/React Three Fiber architecture, procedural Web Audio spatial horror synthesizer, game state machine and unit tests, Express/Vercel/Netlify HTTP 404 routing configuration, and accessibility/responsive layout polish.

## Third-Party Libraries & Assets

- **Open-source npm packages**: `react`, `react-dom`, `three`, `@react-three/fiber`, `@react-three/drei`, `express`, `lucide-react`, `tailwindcss`, `@tailwindcss/vite`, `vite`, `typescript`, `tsx`, `gsap`, `motion`, `dotenv`.
- **Typography**: `Cormorant Garamond`, `IBM Plex Mono`, and `DM Sans` loaded from Google Fonts.
- **Visual & Audio Assets**: All 3D architectural textures in `src/assets/images/` and procedural canvas signage/textures in `src/scene/textures.ts` were generated specifically for this project. All sound effects and spatial ambience in `src/audio/spatialHorrorAudio.ts` are synthesized procedurally at runtime via the Web Audio API.
