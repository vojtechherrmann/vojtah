// homepage/applink.js on the real soccer-calls page: the page is public, the app link is drawn only
// for a signed-in visitor the API lets see the section, and it opens the app with a ticket.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

let JSDOM = null;
try { ({ JSDOM } = require("jsdom")); } catch (_err) { /* dev dependency not installed */ }
const skip = !JSDOM && "jsdom is not installed";

const HOME = path.join(__dirname, "..", "homepage");
const html = fs.readFileSync(path.join(HOME, "soccer-calls", "index.html"), "utf8");
const js = fs.readFileSync(path.join(HOME, "applink.js"), "utf8");
const Logic = require(path.join(HOME, "applink.js"));

const TICKET = "t".repeat(43);
const SECTION = { id: "soccer-calls", title: "SOCCER CALLS", app_url: "https://app.example.test/sso" };
const windows = [];
test.after(() => windows.forEach(w => w.close()));

async function visit({ remembered, api }) {
  const dom = new JSDOM(html.replace(/<script[^>]*><\/script>/g, ""),
                        { url: "https://vojtah.cz/soccer-calls/", runScripts: "outside-only" });
  const w = dom.window, calls = [];
  windows.push(w);
  if (remembered) w.localStorage.setItem("vojtah.signedin", "1");
  w.fetch = async (url, init) => {
    const call = ((init && init.method) || "GET") + " " + String(url).replace("https://api.vojtah.cz", "");
    calls.push(call);
    const r = api(call);
    return { status: r[0], json: async () => r[1] };
  };
  w.__went = [];
  const src = js.replace("window.location.assign(", "window.__went.push(");
  assert.notEqual(src, js);
  w.eval(src);
  await new Promise(resolve => setTimeout(resolve, 100));
  const slot = w.document.getElementById("app-link");
  return { w, calls, slot, click: async () => {
    slot.querySelector("button").click();
    await new Promise(resolve => setTimeout(resolve, 100));
  } };
}

const me = (user, ...sections) => [200, { user: user ? { id: user } : null, csrf: null, sections }];
const line = page => ["access-anon", "access-none", "app-link"].filter(id => !page.w.document.getElementById(id).hidden);

test("not signed in: 'log in', no request", { skip }, async () => {
  const page = await visit({ remembered: false, api: () => me("u1", SECTION) });
  assert.deepEqual(line(page), ["access-anon"]);
  assert.deepEqual(page.calls, []);
});

test("signed in without access: 'only for users with specific rights'", { skip }, async () => {
  const page = await visit({ remembered: true, api: () => me("u1", { id: "other", app_url: null }) });
  assert.deepEqual(line(page), ["access-none"]);
  assert.deepEqual(page.calls, ["GET /me"]);
});

test("an expired session is a visitor who is not signed in", { skip }, async () => {
  assert.deepEqual(line(await visit({ remembered: true, api: () => me(null) })), ["access-anon"]);
});

test("signed in with access: only the button, it opens the app with a one-time ticket", { skip }, async () => {
  const page = await visit({ remembered: true, api: call => (call.endsWith("/wake") ? [200, { ready: true }]
    : call.startsWith("POST") ? [200, { ticket: TICKET }] : me("u1", SECTION)) });
  assert.deepEqual(line(page), ["app-link"]);
  assert.equal(page.slot.textContent, "Open the app →");
  await page.click();
  assert.deepEqual(page.calls, ["GET /me", "GET /sections/soccer-calls/wake", "POST /sso/soccer-calls"]);
  assert.deepEqual([...page.w.__went], ["https://app.example.test/sso?t=" + TICKET]);
});

test("the session ended meanwhile: a message, the browser goes nowhere", { skip }, async () => {
  const page = await visit({ remembered: true, api: call => (call.endsWith("/wake") ? [404, {}] : me("u1", SECTION)) });
  await page.click();
  assert.deepEqual([...page.w.__went], []);
  assert.equal(page.slot.querySelector(".warm").textContent, Logic.MESSAGES.signed_out);
  assert.equal(page.slot.querySelector("button").disabled, false);
});

test("only an https app at /sso gets a ticket, and only a well-formed one", () => {
  assert.equal(Logic.ticketApp(SECTION), "https://app.example.test/sso");
  for (const bad of ["http://app.example.test/sso", "https://app.example.test/", "javascript:alert(1)", null]) {
    assert.equal(Logic.ticketApp({ app_url: bad }), null, String(bad));
  }
  assert.equal(Logic.ticketUrl("https://a.test/sso", { ticket: "a&b" }), null);
  assert.equal(Logic.ticketUrl("https://a.test/sso", null), null);
});

test("the page and its script name no app host (public repository)", () => {
  assert.doesNotMatch(js + html, /gscaller|azurecontainerapps/i);
  assert.doesNotMatch(html, /<script>|<style|style="|\son[a-z]+="/i);
});
