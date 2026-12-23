# vojtah

> **The single instruction source for every coding agent** (Claude Code via `CLAUDE.md`, Codex,
> Cursor, …).

The PUBLIC repository of the start page of **vojtah.cz**: static HTML/CSS/JS only (GitHub Pages,
manual workflow `homepage-pages.yml`). The InBody app is its own public repository
(`inbody-aggregator`); the login API, the user accounts and the list of private projects live in a
PRIVATE repository and in a database, never here.

| Path | What |
|---|---|
| `homepage/` | the page: `index.html`, `style.css`, `script.js` (wakes the InBody app and its database on click, waiting in the card; a visitor signed in here is signed in to InBody too, via a one-time ticket from the API), `login.js` (optional sign-in, self-service password change, private cards; an app card waits for its app in the card), `applink.js` (a public page with an app behind it, e.g. `soccer-calls/`: draws the link to the app only for a signed-in visitor who has access), `cimrmani/`, `euforie/` (contact-only pages), `404.html` + `route.js` (every unknown path; for a signed-in visitor `/a/b` loads section `a-b` from the API and, if it has an app, waits for it to start and opens it), `CNAME` |
| `tests/` | node tests: `npm install && node --test tests/*.test.cjs` (jsdom is a dev-only dependency for the DOM smoke test `tests/dom.test.cjs`; the page itself has none) |
| `.github/workflows/` | `homepage-test.yml` (on push), `homepage-pages.yml` (manual publish) |
| `.claude/` | Claude Code settings and the git-guard hook |

## Rules for the whole repository

- ⛔ **Everything here is public.** Never commit: names or descriptions of private projects, user
  names, passwords, tokens, internal URLs other than the public API host, health data, anything
  from `samples/`. The page may show only projects that are public or "on request"; any other
  project comes from the API after sign-in.
- Chat in **Czech, informal (tykání)**; code, comments and commit messages in **English**.
- Work on `master`; **ask the user before committing and before pushing**. A commit is ONE command
  with named paths and the `--`: `git add <paths> && git commit -m "…" -- <paths>`. Never
  `git reset --hard`, `git checkout .`, `git restore .`, whole-tree `git stash`, `git clean -fd`,
  amend / rebase of pushed commits, force push. End the message with the agent + model trailer.
- Strict CSP: no inline script or style; every external host the page talks to is named in the
  `<meta http-equiv="Content-Security-Policy">` of `index.html` (a test checks it).
- Local clones live in `/Users/vherrmann/SRC/vojtechherrmann/<repo>`.
