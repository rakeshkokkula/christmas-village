# Christmas Village

A quiet, snowy 3D village lit up for Christmas, made to share as a personalised greeting link.

**Live:** https://rakeshkokkula.github.io/christmas-village/

- Wooden and half-timbered houses, pine forest, a big Christmas tree, string lights and falling snow, all drawn in code with Three.js (no images or 3D model files).
- A music-box "Silent Night" (public domain), synthesized live with Web Audio.
- Walk around the village, ride a sled down the hill, or skate on the frozen rink. Keyboard (WASD / arrows, Shift to run) or an on-screen joystick on phones.

## Make it personal

Add names to the link:

```
https://rakeshkokkula.github.io/christmas-village/?to=Sravya&from=Rakesh
```

The page then says "Merry Christmas, Sravya" with "From Rakesh" under it.

## Run it

```bash
npm install
npm run dev
```

Pushing to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.
