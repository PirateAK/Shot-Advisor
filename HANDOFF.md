# Shot Advisor — Handoff

## Goal

Shot Advisor is a phone-first app for new photographers. It does not take or save
the final photo, and it does not control a separate camera. The user takes a
sample photo of the scene with the phone, and the app suggests how to set the
separate camera for a good exposure.

## Simple flow (keep this first)

1. Open the app on a phone.
2. Allow camera access.
3. Take a sample photo of the scene.
4. Let the app analyze the sample photo: light, highlights and shadows, color,
   and framing.
5. Use or enter the separate camera and lens profile: sensor size, focal length,
   and maximum aperture.
6. Show clear suggested settings: aperture, shutter speed, ISO, and focus point,
   with short reasons.
7. The user sets the separate camera and takes the real photo.

Extras such as crop guides, focus markers, live preview, and depth-of-field
overlays should support this flow. They should not block it.

## Known concerns about the current build

- It is a React 19 + Vite + TypeScript web app, not a native iOS or Android app.
  It may not be very useful on a PC.
- The current tabs are Camera, Profile, Exposure, and About. The Camera tab is
  built around a live camera preview with crop, focus, and depth-of-field
  overlays. Exposure uses a light estimate or meter reading. There is no clear
  "take a sample photo, analyze it, then show camera settings" flow yet.
- Phone camera access needs HTTPS or a secure tunnel. `localhost` only works on
  the PC.
- There is no README, hosted preview link, or API entry yet. The app was started
  on Workshop.ai and later pushed to GitHub.
- Preview and depth-of-field values are approximations, not exact simulations.
  Label them clearly.
- On Windows, run npm scripts in Git Bash because `package.json` uses POSIX
  `${APP_PORT:-3001}` syntax. For local-only testing, bind Vite to `127.0.0.1`
  instead of `0.0.0.0`.

## Run locally

```bash
git clone https://github.com/PirateAK/Shot-Advisor.git
cd Shot-Advisor
npm install
npm run dev
```

Open `http://127.0.0.1:3001`. For phone testing, use HTTPS or a secure tunnel.

## First steps in Freebuff

- Test the current app on a phone.
- Compare it with the simple flow above.
- Make the sample-photo -> analysis -> settings flow the main path.
- Keep scope small and test on a phone before adding more features.
