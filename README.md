# Genograms

Starter for a browser-local family diagram editor. The project consumes
Tessellate's Diagram Canvas rather than forking drag, zoom or keyboard behavior.

## Run

Use Node 24. Install and launch with:

    npm ci
    npm run dev

Then open the printed loopback address. Run `npm test` and `npm run build`
for the domain checks and production build. No server, accounts, analytics,
external fonts, or deployment are needed. This starter is not a clinical tool.

## Feature contract (PStack)

| Entry | Owner | Invariant / outcome |
| --- | --- | --- |
| Add a person | Genogram model / editor | Nonempty names and stable IDs |
| Connect people via form or handles | Genogram model | No self-links, duplicate relationships, dangling links or ancestry cycles |
| Move a person | Tessellate canvas + Genogram model | Input gestures come from Tessellate; only finite positions for existing people persist |
| Confirm removal | Genogram model / editor | Only that person and their attached connections are removed |
| Reload | Browser storage adapter | Recovers the last saved diagram at this origin; malformed storage is not overwritten |

Each diagram stays in this browser at this origin via localStorage. Clearing
site data deletes it. This is not encrypted storage: avoid sensitive data on
shared browsers. No backup/export, syncing, or clinical genogram notation in
this starter. The bundled dependency is the exact `0.22.0` Tessellate build from
[the verified Canvas commit](https://github.com/tverderesi/tessellate/commit/0bc42871281199caf0cd8ba8e44bc3963d54cbad);
a tarball lets this project work while the registry release is pending.

Browser smoke test (Chromium, fictional records only):

    npx playwright install chromium
    npm run build
    npm run test:browser

The smoke test uses the production build at phone width. It checks adding and
linking people with controls, moving a node with the keyboard, reloading the
saved diagram, and no outbound requests during the flow.
