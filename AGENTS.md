# my-vinyl

## Rules

- **Never run `git commit`, `git push`, or any git command that writes to or modifies repository history or remotes.** If a task requires committing or pushing, stop and tell the user to run the git command manually.
- **Never add a `Co-Authored-By` trailer or a "Generated with Claude Code" line** to commit messages or PR descriptions, including in suggested commit messages. Commits are authored by the user alone.
- **When debugging, always list every command used** - show the command, what it does, and why - so the user can learn the debugging workflow. Do this inline as you debug, not as a summary at the end.

### Screen sizes

- **14 inch MacBook Pro: pages fit without scrolling wherever possible.** That is 1512 x 861 inside the browser, footer included.
- **iPhone 14 Pro: every page is painless.** That is 393 x 660 inside Safari, with no sideways scrolling and the main action on the first screen.
- **Apple Studio Display: the page scales up to fill it.** That is 2560 x 1300 inside the browser. Sizes are in rem and the root font size grows with the window.
- Check all three sizes before calling a layout change done.

### Pre-commit safety check

Before telling the user to commit, always run `/security-review`. It reviews the pending changes on the current branch for security issues. Once it confirms the changes are safe, offer the user a suggested commit message - do not run `git commit` yourself.

## What this app is

A single-page Angular app that browses any [Discogs](https://www.discogs.com/) user's vinyl record collection. The user types a Discogs username into the search bar; the app pages through the Discogs-backed API and renders the collection as a scrolling grid of album covers. Each cover has the artist, title and year under it. Clicking a card opens the release on Discogs in a new tab. With no username it shows `cujarrett`.

The backend API URL is read from `/config.json` at load, so one image runs in any environment. The platform serves it from the Spa's `publicConfig`; `public/config.json` is the dev default that prod overrides. The frontend is a pure static Angular build served by nginx in a Docker container.

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Angular, standalone components, `ChangeDetectionStrategy.OnPush` |
| State | Angular Signals only, with no NgRx and no BehaviorSubject |
| Styling | Plain CSS custom properties, no preprocessor |
| Tests | Jest via `jest-preset-angular` |
| Build | Angular CLI + `ng build` |
| Container | Multi-stage Docker build onto `ghcr.io/cujarrett/base-nginx` |

## Project structure

```
src/app/
  app.config.ts          # Bootstrap, HttpClient provider, config initializer
  app.routes.ts          # Routes (single route → Collection)
  app.ts                 # Root component
  collection/
    collection.ts        # Main page component: fetches pages, owns the sort
    collection.html
    collection.css
    vinyl-card/
      vinyl-card.ts      # Card component: cover, caption, link to Discogs
      vinyl-card.html
      vinyl-card.css
  core/
    config.service.ts    # Loads /config.json before bootstrap; exposes apiUrl
    vinyl.model.ts       # CollectionItem, CollectionPage interfaces
    vinyl.service.ts     # HttpClient wrapper for the backend API
public/
  config.json            # Dev default, proxied via proxy.conf.json
```

## Key conventions

- **Signals over observables** for component state. `computed()` for derived values. `firstValueFrom()` to bridge HTTP observables into the async fetch loop.
- **No state management library.** Keep state in the component that owns it.
- **`ChangeDetectionStrategy.OnPush`** on every component.
- **CSS custom properties** for theming (`--color-accent`, `--color-surface`, `--color-border`, `--color-text-primary`, `--color-text-secondary`, `--color-error`, `--font-sans`). Defined in `src/styles.css`. Every colour is sampled from the logo in `public/logo.png`.
- **No external component libraries.** Plain HTML + CSS only.
- **Grug-brained.** See [Philosophy](#philosophy-grug-brained-development) below.

## Philosophy: Grug-Brained Development

> "Complexity very, very bad." - [grugbrain.dev](https://grugbrain.dev/)

- **Say no.** The best weapon against complexity is the word "no". No new feature, no new abstraction, until it earns its place.
- **Scrutinize every new piece of complexity.** Each new dependency, file, setting, hook or abstraction has to earn its place. Before adding one, ask whether you can skip it or reuse what's already here. If something feels too complex, say so.
- **No abstraction until a pattern repeats three times.** Let cut points emerge naturally from the code; don't invent them up front.
- **80/20 solutions.** Ship 80% of the value with 20% of the code. Ugly but working beats elegant but over-engineered.
- **Chesterton's Fence.** Understand why code exists before removing it. If you don't see the use, go away and think.
- **Boring, obvious code wins.** Intermediate variables with good names beat clever one-liners. Easier to debug.
- **DRY is not a law.** A little copy-paste beats a complex abstraction built for two cases.
- **No FOLD** (Fear Of Looking Dumb). If something is too complex, say so. That's a signal to simplify, not a personal failing.

## Grid layout

CSS sizes the grid in `collection.css`. The page scrolls.

- **Desktop:** as many columns as fit with covers at least 11rem wide. That is 7 columns on a 1440px screen.
- **Phone:** two columns.
- **3 records:** they sit at the same size as any other cover, at the start of the row.
- **5,000 records:** `MAX_ITEMS` caps the load. `content-visibility` skips cards far off screen.

## Loading

The API sorts each page, by artist or by date added. New pages land at the end of the grid, so covers on screen stay put. Changing the sort mid-load starts the load again in the new order. A finished collection is sorted in the browser.

## Content moderation

`REDACTED_IDS` in `vinyl-card.ts` lists releases that show a blurred cover. Add new IDs there.

## Commands

```bash
npm install
npm start          # Angular dev server on :4200, proxies /api to the backend
npm test           # Jest
npm run build      # Production build to dist/my-vinyl/browser/
docker build -t my-vinyl . && docker run -p 8080:80 my-vinyl
```

## Deployment Context

The app runs as a `Spa` on the homelab platform. The workspace file is `my-vinyl/my-vinyl.yaml` in [homelab-workspaces](https://github.com/cujarrett/homelab-workspaces).

- **Image:** a static build copied into `/usr/share/nginx/html`, with no server-side runtime.
- **CI:** on a push to `main`, `.github/workflows/cicd.yml` pushes `ghcr.io/cujarrett/my-vinyl` tagged `latest`, `main` and `sha-<full-sha>`. It then updates the tag in the workspace file, and ArgoCD rolls it out.
- **Public URL:** `myvinyl.mattjarrett.dev`, through Cloudflare Tunnel.
- **API:** the platform's nginx proxies `/api/` to `my-vinyl-api`. `publicConfig.apiUrl` in the workspace file becomes `/config.json`.
- **nginx config:** the platform generates it. This repo ships none.
- **Content Security Policy:** set `contentSecurityPolicy` in the workspace file.
- **Manifests, TLS and DNS:** the [homelab](https://github.com/cujarrett/homelab) repo owns them.
