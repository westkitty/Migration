# The Great Migration

A 3D wildlife flight experience through floating highlands, a storm veil, and a luminous river of stars. Fly alongside the sky rays, call to the herd, guide the migration, and soothe distressed calves.

**[Play The Great Migration](https://westkitty.github.io/Migration/)**

## Run locally

```sh
python3 -m http.server 8080 --directory great-migration
```

Open http://localhost:8080/ in a WebGL-capable browser. No build or CDN is required. See [the game README](great-migration/README.md) for controls, quality tiers, and design details.

## Validation

```sh
npm run check
npm test
```

The original source, tests, visual evidence, and audit notes are under `great-migration/`. The original browser harness scripts at the repository root are retained; several use absolute paths from the source workspace and require adjustment before reuse. The Pages workflow publishes the game entry point and its local JavaScript and vendor modules at the repository URL, not the old template.
