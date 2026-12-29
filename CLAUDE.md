# Matt's portfolio: how to run, test and deploy

Stamp-themed portfolio of Matthew Bloomfield. Next.js 14 static export (`out/`), GSAP, three Vercel serverless
functions in `api/` (letter form, doodles and the "work with me" answers, mailed through Resend). Content comes from Sanity at build time and
falls back to `src/lib/seed.ts`; the resume text is copied from a Google Doc on every build (`scripts/resume/sync.mjs`).

## Where it lives
- Code: github.com/mattbloom1/Matt-Portfolio-Site, branch `main`.
- Live: **https://www.matthewsbloomfield.com** = Vercel project `matt-portfolio-site` (team `matt-bloomfields-projects-6ac18058`),
  production deployment of `main`. The apex domain 308-redirects to www.
- `.github/workflows/deploy.yml` also publishes `main` to GitHub Pages (mattbloom1.github.io/Matt-Portfolio-Site, built
  with `NEXT_PUBLIC_BASE_PATH=/Matt-Portfolio-Site`). That copy is a spare, not the live site.

## Run locally
```
npm ci
npm run dev        # http://localhost:3000
npm run lint       # TypeScript check
npm run build      # static site in out/ (prebuild makes image variants and syncs the resume)
```

## Deploy
- Push any branch: Vercel builds a preview of it. The branch URL is
  `https://matt-portfolio-site-git-<branch>-matt-bloomfields-projects-6ac18058.vercel.app` (slashes become dashes), but
  Vercel shortens it to `matt-portfolio-si-git-<hash>-...` when it would pass 63 characters, so don't build it by hand.
  To find a commit's preview: the Vercel connector's `list_deployments` with `sha` gives its own URL and its state.
- Merge to `main`: Vercel deploys production to www.matthewsbloomfield.com. Nobody has to press anything.
- Keys stay in Vercel, never in the repo: `RESEND_API_KEY` (production, sensitive). The rate limiter in `api/_ratelimit.js`
  uses Upstash/KV if `UPSTASH_REDIS_REST_*` or `KV_REST_API_*` are set, otherwise per-instance memory.
  Sanity's project id and dataset are public and live as repo variables (`vars.NEXT_PUBLIC_SANITY_*`).
- Previews are behind Vercel Authentication (project setting "all except custom domains"). Claude opens them with the
  Vercel connector: `web_fetch_vercel_url` for a page's content, `get_access_to_vercel_url` for a 23-hour share link to open in a
  browser. Don't change the protection setting without asking Matt.
- Confirm a deploy: the Vercel connector's `list_deployments` (target `production`) shows the commit sha and READY state;
  then fetch the live page itself.

## Checks (every push, no one needed)
`.github/workflows/checks.yml` runs `npm run lint`, `npm run build`, then `scripts/check/run.mjs`:
- Chromium and WebKit at 1440, 768, 390 and 375 wide, on `/`, `/work/`, `/posters/`, `/experience/`, `/photography/`,
  `/about/` and the first project page; every other sitemap route in Chromium at 1440 and 375.
- Opens and closes the poster stacks on `/posters/` by tap and by keyboard, with a picture of each state (`...-posters-stacks-*.jpg`).
- Walks every path of the "work with me" popup at 1440 and 375 with the mailer stood in for, so nothing is emailed (`...-wwm-*.jpg`; Chromium has a picture of every question),
  with the text box under every "Something else" and a stand-in for the phone keyboard (`...-keyboard.jpg`: the page below the popup is where the keyboard would be),
  and opens it at 375x667, 320x568, 900x760 and 1024x768.
- Fails on: a page that isn't HTTP 200, a script error, a first layout that never finishes (`html[data-boot]` still set), stamps still moving 10s after the page opened,
  a broken same-site file (4xx/5xx), or a page that scrolls sideways.
- Fails too if the page's scrolling panel (`.content`, or `.detail-scroll` on project pages; the window itself doesn't scroll) is wider than the screen.
- Fails too if the page behind an open project shows anywhere in the window: at the end of its scroll, in a shorter window, and back at the top.
  Safari on a Mac also cuts off things that Linux WebKit draws whole (fixed bars inside a scrolling panel, wide blurred filters), and these checks can't see that. Keep both out of the CSS.
- Fails too if the browser's Back or Forward leaves the wrong page on screen (home, Work, a project, About; both engines, 1440 and 390).
- Screenshots (JPEG, day theme) of each page at each size, one per screenful top to bottom (`-1.jpg`, `-2.jpg`, ... up to 8),
  plus `report.json` (sha, failures, file list).
- A second set of jobs runs `scripts/check/van.mjs` on the EuroVan page, which is one live 3D page in a frame (`live` in `seed.ts`, from the `eurovan-viewer` repo; `?full` tells the viewer that the frame is the whole page, so every drag and the wheel belong to the van):
  it opens it from Work, lowers the roof, turns the van, looks at Inside and Pieces, and leaves by Close, Next and Back. It fails if the van doesn't load or answer, or if the viewer shows the game.
  One job per size (Chromium 1440, 768, 390, 375; WebKit 1440, 390, 375). The pictures are at `refs/ci/van/<branch>/<browser>-<width>`, read the same way as below. This is the only place a Claude session can see the van drawn.

Screenshots are kept in two places:
- The run's `screenshots` artifact (Actions tab), for people.
- Git ref `refs/ci/screenshots/<branch>`, replaced on every push, for Claude. Claude cloud sessions can't download Actions
  artifacts (their network proxy doesn't allow GitHub's artifact storage host), but they can fetch git refs:
  ```
  git fetch --depth 1 origin refs/ci/screenshots/<branch>
  mkdir -p /tmp/shots && git archive FETCH_HEAD | tar -x -C /tmp/shots && cat /tmp/shots/report.json
  ```
  Check `report.json`'s `sha` matches the commit you pushed, then open the `.jpg` files with the Read tool and look at each one.
  When a branch is deleted, `scripts/check/forget.mjs` removes every `refs/ci/` ref whose branch no longer exists (`--list` only prints them).
  Name a one-off set of pictures `refs/ci/<kind>/<branch>`, with the branch's exact name, or the next clean-up takes it.

To run the checks yourself: `npm run build && npm i --no-save playwright@1.65.1 && npx playwright install chromium webkit && node scripts/check/run.mjs`
(results in `check-results/`).
In GitHub Actions the job runs inside `mcr.microsoft.com/playwright:v1.65.1-noble`, which already has the browsers.
To move Playwright to a new version, change that image tag and `playwright@` in both jobs of `checks.yml`, and `playwright@` above.

## Change -> live, start to finish
1. Branch from `main`, commit, push.
2. Wait for the Vercel preview (READY) and the "Site checks" run (green). Read the screenshots.
3. Open the preview through the Vercel connector and look at what changed.
4. Open a PR and merge it (squash). Right after a PR opens, GitHub is still working out whether it can merge, and a merge
   then fails with 405 "Base branch was modified": wait until the PR's `mergeable` is `true`, then merge with the head `sha`.
5. Wait for the production deployment of the merge commit to be READY, then check the live page.

## Content
- Sanity project `6zrc4vv3`, dataset `production` (public read, no token). Studio: `cd studio && npm install && npm run dev`.
- Resume: one Google Doc, shared view-only by link; `scripts/resume/sync.mjs` copies its text into `src/lib/resume.generated.ts`
  on every build and keeps the committed copy if Google can't be reached.
- Seeding the CMS: `npx tsx studio/seed/make-seed.ts`, then `cd studio && npx sanity dataset import seed/content.ndjson production`.
- Home stamps: `public/stamps/<section>.webp` (1000px) with `-600` and `-300` copies. After changing one, raise `STAMP_V` in `src/lib/content.ts`, update its
  alt text in `buildSections`, and redo the site's own share card, which shows all five. Public domain art from Wikimedia Commons: Work is `Vise_(PSF).png` (Pearson Scott Foresman), Posters is `Man_with_Megaphone.png` (1919 ad).
- Posters: `SEED_POSTERS` in `src/lib/seed.ts`, files in `public/posters/`. Versions of one poster go in a set's `stacks`, shown as a pile that opens (`src/lib/posterStack.ts`).
- "Work with me" popup: the paths, questions and answers are all in `src/lib/workWithMe.flow.json`, read by the popup (`src/lib/workWithMe.ts`) and by the mailer
  (`api/work-with-me.js`), so a question is changed in that one file.
  The old engravings on its stamps are `public/work-with-me/<path id>.webp` and `-s.webp` (phones and small stamps), listed in `ART` in `workWithMe.ts`: ink #141414 on
  transparent, public domain art only.
  An answer with `say` opens a text box that has to be filled in; every "Something else" has one. Who it's for, when and budget are asked on every path and can't be skipped (Matt).
  The last step has "Start over" beside Send: it forgets every answer, the name and the address, and goes back to the stamps.
  Bots are stopped by Vercel BotID Basic (free, invisible, no keys): the popup wraps its own request (`initBotId`) and the mailer checks it before anything counts or is sent.
  The check only answers on Vercel, so prove a change to it on a preview or live, never locally. Any element with `data-work-with-me` opens it.
- Fonts: `src/app/fonts.ts`. Branding and positioning: `docs/brand-positioning.md`. `docs/wireframes-site-structure.md` is the first plan; the built site has moved on from it.
- Share cards: `public/og/<slug>.jpg` (1200x630) per project, listed in `src/lib/og.ts`. A project not listed there uses the site's own card,
  `src/app/opengraph-image.png` (`twitter-image.png` is the same file); raise the `?v=` in `og.ts` when it changes.
