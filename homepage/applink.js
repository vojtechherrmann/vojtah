/* A public page with an app behind it: <p id="app-link" data-section="<id>" hidden>. Everybody may
   read the page; one line of it depends on the visitor:
     not signed in        #access-anon (the page as served, also without this script)
     signed in, no access #access-none
     signed in, access    #app-link: only the button that opens the app
   The app itself lets nobody in without a one-time ticket from the site API (this script only
   chooses what to show, it guards nothing).

   Anonymous visitors cause no API request (the "1" login.js keeps in localStorage decides). The
   app's address comes from the API, never from this public repository. A click waits for the app
   (it scales to zero), gets the ticket (POST /sso/<id>) and opens <app_url>?t=<ticket>.
   No dependencies, no inline code, only text is ever inserted into the page. */
(() => {
  "use strict";

  const RETRY_MS = 3000;
  const ATTEMPT_TIMEOUT_MS = 45000;
  const GIVE_UP_MS = 150000;       // the API (container + database), silently
  const APP_GIVE_UP_MS = 300000;   // the app, after a click
  const HINT_KEY = "vojtah.signedin";
  const MESSAGES = {
    starting: "The app is starting up. Please wait, this can take up to 2 minutes.",
    checking: "Checking your access…",
    signed_out: "Your session has expired. Please sign in on the start page again.",
    error: "The app cannot be opened right now. Please try again.",
  };

  const Logic = {
    MESSAGES,

    /* outcome = {type: "network"} | {type: "response", status, body} -> ok | wait | no */
    classify(outcome) {
      if (!outcome || outcome.type === "network") return "wait";
      const { status } = outcome;
      if (status >= 200 && status < 300) return "ok";
      return status === 502 || status === 503 || status === 504 ? "wait" : "no";
    },

    /* The section's app, only when it takes a ticket: https and the path /sso. */
    ticketApp(section) {
      try {
        const u = new URL(section.app_url);
        return u.protocol === "https:" && u.pathname === "/sso" ? u.origin + "/sso" : null;
      } catch (_err) {
        return null;
      }
    },

    /* GET /me -> anon | none | app. An expired session is an anonymous visitor, and so is
       a visitor the API gave no answer about. */
    access(outcome, id) {
      const me = outcome && outcome.status === 200 && outcome.body;
      if (!me || !me.user) return { kind: "anon", app: null };
      const app = Logic.ticketApp((me.sections || []).find(s => s.id === id));
      return { kind: app ? "app" : "none", app };
    },

    ticketUrl(app, body) {
      const t = body && body.ticket;
      return typeof t === "string" && /^[\w-]{20,128}$/.test(t) ? app + "?t=" + encodeURIComponent(t) : null;
    },
  };

  if (typeof module !== "undefined" && module.exports) module.exports = Logic;
  if (typeof document === "undefined") return;

  // ----------------------------------------------------------------------------------------- DOM
  const meta = document.querySelector('meta[name="site-api"]');
  const slot = document.getElementById("app-link");
  if (!meta || !slot || !slot.dataset.section || !document.getElementById("access-anon") ||
      !document.getElementById("access-none") || !window.fetch || !window.AbortController) return;
  try { if (localStorage.getItem(HINT_KEY) !== "1") return; } catch (_err) { return; }

  const API = meta.content.replace(/\/+$/, "");
  const id = encodeURIComponent(slot.dataset.section);
  const anon = document.getElementById("access-anon"), none = document.getElementById("access-none");
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

  async function send(path, init) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ATTEMPT_TIMEOUT_MS);
    try {
      const resp = await fetch(API + path, { mode: "cors", credentials: "include", cache: "no-store",
                                             signal: ctl.signal, ...init });
      let body = null;
      try { body = await resp.json(); } catch (_err) { /* not JSON */ }
      return { type: "response", status: resp.status, body };
    } catch (_err) {
      return { type: "network" };
    } finally {
      clearTimeout(timer);
    }
  }

  /* Repeats a request while the other side is starting; `done` = is this answer final? */
  async function ask(path, init, patience, done) {
    const started = Date.now();
    for (;;) {
      const outcome = await send(path, init);
      const kind = Logic.classify(outcome);
      if (kind === "no" || (kind === "ok" && done(outcome.body))) return outcome;
      if (Date.now() - started > patience) return { type: "network" };
      await sleep(RETRY_MS);
    }
  }

  function draw(app) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "open-app";
    button.textContent = "Open the app →";
    const note = document.createElement("span");
    note.className = "warm";
    note.setAttribute("role", "status");
    note.hidden = true;
    const say = text => { note.textContent = text; note.hidden = !text; };
    button.addEventListener("click", async () => {
      button.disabled = true;
      say(MESSAGES.starting);
      const up = await ask("/sections/" + id + "/wake", {}, APP_GIVE_UP_MS, body => body && body.ready === true);
      const sso = up.status === 200 ? await ask("/sso/" + id, { method: "POST" }, GIVE_UP_MS, () => true) : up;
      const url = sso.status === 200 ? Logic.ticketUrl(app, sso.body) : null;
      button.disabled = false;
      if (url) { say(""); window.location.assign(url); return; }
      // the API answers "not found" to a visitor whose session has ended
      say(sso.status === 401 || sso.status === 404 ? MESSAGES.signed_out : MESSAGES.error);
    });
    slot.replaceChildren(button, note);
    slot.hidden = false;
  }

  (async () => {
    anon.hidden = true;   // a signed-in visitor is not told to log in while the API starts up
    slot.textContent = MESSAGES.checking;
    slot.hidden = false;
    const { kind, app } = Logic.access(await ask("/me", {}, GIVE_UP_MS, () => true), slot.dataset.section);
    anon.hidden = kind !== "anon";
    none.hidden = kind !== "none";
    if (kind === "app") draw(app); else slot.hidden = true;
  })();
})();
