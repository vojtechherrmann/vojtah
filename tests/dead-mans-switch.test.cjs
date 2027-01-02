// homepage/dead-mans-switch/: a public explainer (calendar, two diagrams, English / Czech).
// Run: node --test tests/*.test.cjs
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const HOME = path.join(__dirname, "..", "homepage");
const read = (...p) => fs.readFileSync(path.join(HOME, ...p), "utf8");
const DIR = "dead-mans-switch";

function open(language = "en-US") {
  const dom = new JSDOM(read(DIR, "index.html"), { url: `https://vojtah.cz/${DIR}/`, runScripts: "outside-only" });
  Object.defineProperty(dom.window.navigator, "language", { value: language });
  dom.window.eval(read(DIR, "switch.js"));
  return dom.window.document;
}

test("the card is public and the third one", () => {
  const cards = [...new JSDOM(read("index.html")).window.document.querySelectorAll("main > ul.cards:not([id]) a.card")];
  assert.equal(cards[2].getAttribute("href"), `${DIR}/`);
  assert.equal(cards[2].querySelector(".pill").className, "pill public");
});

test("strict CSP: nothing inline, in the page or drawn by the script", () => {
  const html = read(DIR, "index.html");
  assert.match(html, /default-src 'none'; script-src 'self'; style-src 'self'/);
  assert.doesNotMatch(html, /<style|\sstyle=|\son\w+=|https?:\/\/fonts/);
  assert.doesNotMatch(read(DIR, "switch.js"), /style="|\.style\b|https?:/);
});

test("nothing private: no address, phone number, link or account id", () => {
  const all = read(DIR, "index.html") + read(DIR, "switch.js");
  assert.doesNotMatch(all, /[\w.]+@[\w.]+|\+?\d{3}[ -]?\d{3}[ -]?\d{3}|https?:/);
});

test("21 days starting today; a click tells what happens that day", () => {
  const d = open();
  const days = [...d.querySelectorAll("#cal button")];
  assert.equal(days.length, 21);
  assert.match(days[0].textContent, /Today/);
  assert.deepEqual([...d.querySelectorAll("#cal .g")].map(g => g.children.length), [4, 3, 7, 7]);
  days[3].click();
  assert.match(d.getElementById("day").textContent, /1 day left/);
  days[4].click();
  assert.match(d.getElementById("day").textContent, /Vojta is reminded/);
  days[7].click();
  assert.match(d.getElementById("day").textContent, /Algotrading stops/);
  assert.match(days[14].textContent, /API keys revoked/);
  days[14].click();
  assert.match(d.getElementById("day").textContent, /API keys are revoked/);
  days[15].click();
  assert.doesNotMatch(d.getElementById("day").textContent, /revoked/);
  assert.equal(d.querySelectorAll("#play, #alive").length, 0);
});

test("every scenario draws its diagram, in both languages", () => {
  const d = open("cs-CZ");
  assert.equal(d.documentElement.lang, "en"); // English first, whatever the browser speaks
  d.getElementById("lang").click();
  assert.equal(d.documentElement.lang, "cs");
  const terms = [...d.querySelectorAll("#parts h3")].map(e => e.textContent); // explained before the diagrams use them
  for (const t of ["Hlavní účty", "Pomocný účet", "YubiKey", "PIN", "Heslo", "Jednorázový kód", "Přihlášení"]) assert.ok(terms.includes(t), t);
  for (const [chips, say, map] of [["c1", "say1", "m1"], ["c2", "say2", "m2"]]) {
    for (const chip of d.getElementById(chips).querySelectorAll("button")) {
      chip.click();
      assert.equal(chip.getAttribute("aria-pressed"), "true");
      assert.ok(d.getElementById(say).textContent.length > 40);
      assert.equal(d.getElementById(map).querySelectorAll("rect").length, 11);
      assert.doesNotMatch(d.getElementById(map).innerHTML + d.getElementById(say).innerHTML, /undefined|NaN/);
    }
  }
  [...d.getElementById("c1").children].forEach((chip, i) => { // the copy of the data comes by itself after any death; the hospital is no death
    chip.click();
    const copy = [...d.querySelectorAll("#m1 text.t")].find(e => e.textContent === "Kopie dat");
    assert.equal(copy.getAttribute("fill") === "var(--okt)", i < 6, chip.textContent);
  });
  d.getElementById("c1").children[3].click(); // an old password: only that arrow is broken
  assert.equal(d.querySelectorAll('#m1 path[marker-end="url(#pbad)"]').length, 1);
  const [safe, problem] = d.getElementById("c2").children;
  assert.equal(safe.querySelectorAll("button").length, 6);
  assert.equal(problem.querySelectorAll("button").length, 5);
  safe.querySelectorAll("button")[1].click(); // the file with its own password: the helper account, never the main ones
  assert.match(d.getElementById("m2").textContent, /Pomocný účetmá útočník/);
  assert.match(d.getElementById("m2").textContent, /Hlavní účtyv bezpečí/);
  assert.match(d.getElementById("m2").textContent, /Zprávamá po 14\. dni/); // through the sent mail of the helper account
  safe.querySelectorAll("button")[3].click(); // the message alone: its diagram moved with it
  assert.match(d.getElementById("say2").textContent, /Pomocný účet a návod/);
  assert.equal(d.getElementById("m2").querySelectorAll('rect[fill="var(--stop)"]').length, 3);
  safe.querySelectorAll("button")[4].click();
  assert.match(d.getElementById("say2").textContent, /Tajemství ve zprávách/);
  assert.equal(d.getElementById("m2").querySelectorAll('rect[fill="var(--stop)"]').length, 4);
  for (const b of problem.querySelectorAll("button")) { // a problem = the main accounts are open
    b.click();
    assert.match(d.getElementById("say2").textContent, /otevře(?: se)? všechno/i);
    assert.equal(d.getElementById("m2").querySelectorAll('rect[width="412"][fill="var(--stop)"]').length, 1);
    // the main accounts run the switch: it and the messages fall with them
    assert.doesNotMatch(d.getElementById("m2").textContent, /v bezpečí/);
    assert.match(d.getElementById("m2").textContent, /Hlídačmá útočník/);
    assert.match(d.getElementById("m2").textContent, /Zprávamá útočník/);
    assert.match(d.getElementById("m2").textContent, /Záložní soubormá útočník/);
  }
  // the last one was "inside the main accounts": nothing is safe; the keys and the envelope are not the attacker's, but no help
  assert.equal(d.getElementById("m2").querySelectorAll('rect[fill="var(--stop)"]').length, 7);
  assert.match(d.getElementById("m2").textContent, /Notářnepomůže/);
  assert.match(d.getElementById("c2").textContent, /YubiKey \+ přečtená zpráva z 14\. dne.*YubiKey \+ uvnitř cloudu.*YubiKey \+ uvnitř pomocného účtu/);
  d.getElementById("lang").click();
  assert.equal(d.documentElement.lang, "en");
  assert.match(d.querySelector("h2").textContent, /Vojta stops checking in/);
});
