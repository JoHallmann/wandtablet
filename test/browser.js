// Browsertest der gebauten Seite über das DevTools-Protokoll (Edge oder Chrome headless). Nur Node 22, keine Pakete.
//   node test/browser.js <version> <bilderordner>
// Öffnet <version>/index.html als Datei mit frischem Profil, klickt Einrichtung, Listen, Termine, Müll, Erinnerungen,
// Nachtruhe und Beispiel durch, sammelt Konsolenfehler und CSP-Verstöße und macht Bildschirmfotos (JPEG).
// Anfragen an Open-Meteo werden abgefangen und mit erfundenen Daten beantwortet: der Test geht nie ins Netz.
"use strict";
const {spawn} = require("child_process");
const fs = require("fs"), os = require("os"), path = require("path");

const WURZEL = path.resolve(__dirname, "..");
const VERSION = process.argv[2] || "v1";
const BILDER = path.resolve(process.argv[3] || path.join(os.tmpdir(), "wt_bilder"));
const PORT_CDP = 9341;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "wt_browser_"));
fs.mkdirSync(BILDER, {recursive: true});

const BROWSER = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find(p => fs.existsSync(p));
const warte = (ms) => new Promise(r => setTimeout(r, ms));
const ergebnisse = [];
function pruefe(name, ok, info) { ergebnisse.push([name, !!ok]); console.log((ok ? "ok    " : "FEHLT ") + name + (!ok && info !== undefined ? "  " + info : "")); }

const zwei = (n) => String(n).padStart(2, "0");
const isoTag = (d) => d.getFullYear() + "-" + zwei(d.getMonth() + 1) + "-" + zwei(d.getDate());
function falschesWetter() {
  const h = new Date(); h.setHours(0, 0, 0, 0);
  const zeit = [], temp = [], regen = [], tage = [];
  for (let i = 0; i < 48; i++) { const d = new Date(h.getTime() + i * 36e5); zeit.push(isoTag(d) + "T" + zwei(d.getHours()) + ":00"); temp.push(6); regen.push(i % 24 * 4); }
  for (let i = 0; i < 7; i++) { const d = new Date(h); d.setDate(d.getDate() + i); tage.push(isoTag(d)); }
  return {current: {temperature_2m: 6.4, apparent_temperature: 3.1, weather_code: 61},
    hourly: {time: zeit, temperature_2m: temp, precipitation_probability: regen},
    daily: {time: tage, weather_code: [61, 3, 2, 0, 1, 45, 95], temperature_2m_max: [8, 7, 9, 10, 9, 6, 5], temperature_2m_min: [2, 1, 3, 0, -1, 1, 2],
      precipitation_probability_max: [80, 40, 10, 0, 5, 20, 60], sunrise: tage.map(t => t + "T08:01"), sunset: tage.map(t => t + "T16:29")}};
}
const ORTE = {results: [{name: "Testhausen", admin1: "Testland", country: "Nirgendwo", latitude: 50.12345, longitude: 7.98765}]};

let ws, nr = 0;
const offen = new Map(), ereignisse = [];
function cdp(method, params = {}, sessionId) {
  const id = ++nr;
  ws.send(JSON.stringify({id, method, params, sessionId}));
  return new Promise((ok, nein) => offen.set(id, {ok, nein, method}));
}

async function main() {
  const profil = path.join(TMP, "profil");
  const br = spawn(BROWSER, ["--headless=new", "--remote-debugging-port=" + PORT_CDP, "--user-data-dir=" + profil, "--no-first-run", "--lang=de-DE",
    "--no-default-browser-check", "--disable-extensions", "--disable-sync", "--disable-background-networking", "--disable-component-update", "about:blank"], {stdio: "ignore"});
  let info;
  for (let i = 0; i < 50 && !info; i++) { await warte(200); try { info = await (await fetch("http://127.0.0.1:" + PORT_CDP + "/json/version")).json(); } catch (e) { /* noch nicht */ } }
  ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  const anfragen = [];
  let S;
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && offen.has(m.id)) { const o = offen.get(m.id); offen.delete(m.id); m.error ? o.nein(new Error(o.method + ": " + m.error.message)) : o.ok(m.result); return; }
    if (!m.method) return;
    ereignisse.push(m);
    if (m.method === "Fetch.requestPaused") {
      const url = m.params.request.url;
      anfragen.push(url);
      const antwort = url.includes("geocoding-api") ? ORTE : falschesWetter();
      cdp("Fetch.fulfillRequest", {requestId: m.params.requestId, responseCode: 200,
        responseHeaders: [{name: "Content-Type", value: "application/json"}, {name: "Access-Control-Allow-Origin", value: "*"}],
        body: Buffer.from(JSON.stringify(antwort)).toString("base64")}, S).catch(() => {});
    }
    if (m.method === "Network.requestWillBeSent") {
      const u = m.params.request.url;
      if (!/^(file:|data:|about:|blob:)/.test(u) && !/^https:\/\/(api|geocoding-api)\.open-meteo\.com\//.test(u)) anfragen.push("FREMD " + u);
    }
  });

  const {targetId} = await cdp("Target.createTarget", {url: "about:blank"});
  S = (await cdp("Target.attachToTarget", {targetId, flatten: true})).sessionId;
  const c = (m, p) => cdp(m, p, S);
  await c("Page.enable"); await c("Runtime.enable"); await c("Log.enable"); await c("Network.enable");
  await c("Fetch.enable", {patterns: [{urlPattern: "*open-meteo.com*"}]});
  const ev = async (expr) => {
    const r = await c("Runtime.evaluate", {expression: expr, awaitPromise: true, returnByValue: true});
    if (r.exceptionDetails) throw new Error("JS: " + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const bis = async (expr, ms = 6000) => { for (let t = 0; t < ms; t += 100) { if (await ev(expr)) return true; await warte(100); } return false; };
  const geh = async (url) => { await c("Page.navigate", {url}); await warte(300); await bis("document.readyState === 'complete'"); await warte(500); };
  const groesse = async (w, h) => { await c("Emulation.setDeviceMetricsOverride", {width: w, height: h, deviceScaleFactor: 1, mobile: false}); await c("Emulation.setTouchEmulationEnabled", {enabled: true, maxTouchPoints: 5}); };
  const foto = async (name) => {
    await ev("document.getElementById('buehne').style.transform = ''");
    const r = await c("Page.captureScreenshot", {format: "jpeg", quality: 78});
    fs.writeFileSync(path.join(BILDER, name + ".jpg"), Buffer.from(r.data, "base64"));
  };
  const klick = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
  const klickText = (sel, text) => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(x => x.textContent.trim().startsWith(${JSON.stringify(text)})); if (!e) return false; e.click(); return true; })()`);
  const tippe = (sel, wert, enter) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.focus(); e.value = ${JSON.stringify(wert)}; e.dispatchEvent(new Event('input'));
    ${enter ? "e.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter'}));" : ""} return true; })()`);
  const passt = (name) => ev(`(() => { const z = document.getElementById('zahnrad').getBoundingClientRect(); const ks = [...document.querySelectorAll('.kachel, .knopf')].map(k => k.getBoundingClientRect()); const zr = z;
    const unten = Math.max(...ks.map(r => r.bottom)), oben = Math.min(...ks.map(r => r.top)), ueber = ks.some(r => !(r.right <= z.left || r.left >= z.right || r.bottom <= z.top || r.top >= z.bottom));
    return {ok: unten <= innerHeight && oben >= 0 && zr.bottom <= innerHeight && zr.top >= 0 && document.documentElement.scrollWidth <= innerWidth && !ueber && document.documentElement.scrollHeight <= innerHeight + 1 && document.body.scrollHeight <= document.body.clientHeight + 1, bsh: document.body.scrollHeight, bch: document.body.clientHeight, bueh: document.getElementById('buehne').getBoundingClientRect().bottom, unten, oben, ueber, h: innerHeight, sh: document.documentElement.scrollHeight}; })()`).then(r => pruefe(name, r.ok, JSON.stringify(r)));
  const gespeichert = () => ev("JSON.parse(localStorage.getItem('wandtablet.v1') || 'null')");
  const url = "file:///" + path.join(WURZEL, VERSION, "index.html").replace(/\\/g, "/");

  // ---------------- 1: Erster Start, Einrichtung
  await groesse(1280, 800);
  await geh(url);
  pruefe("Erster Start öffnet die Einrichtung", await ev("!document.getElementById('ebene').hidden && document.getElementById('ebeneTitel').textContent === 'Einrichtung'"));
  pruefe("Einrichtung ohne Fertig-Knopf oben", await ev("document.getElementById('ebeneZu').hidden"));
  await foto("01_einrichtung_willkommen");
  await klickText(".knopf2", "Einrichten"); await warte(150);
  pruefe("Schritt 1 zeigt 8 Schalter", await ev("document.querySelectorAll('#ebeneInhalt .schalterzeile').length === 8"));
  await klickText(".schalterzeile", "Nummern"); await warte(50);
  pruefe("Schalter wechselt", await ev("[...document.querySelectorAll('.schalterzeile')].find(x => x.textContent.startsWith('Nummern')).getAttribute('aria-checked') === 'false'"));
  await klickText(".schalterzeile", "Nummern");
  await foto("02_einrichtung_kacheln");
  await klickText(".knopf2", "Weiter"); await warte(150);
  pruefe("Schritt 2 fragt nach dem Wetterort", await ev("document.getElementById('ortSuche') !== null"));
  pruefe("Vor dem Suchen keine Anfrage", anfragen.length === 0, anfragen.join(" "));
  await tippe("#ortSuche", "Testhausen", true);
  pruefe("Ortssuche zeigt Treffer", await bis("document.querySelector('.treffer') !== null"));
  await foto("03_einrichtung_ort");
  await klick(".treffer");
  pruefe("Nach Wahl Schritt 3 Nachtruhe", await bis("document.getElementById('einrFertig') !== null"));
  await klickText(".schalterzeile", "Nachtruhe"); await warte(50);
  pruefe("Nachtruhe abschaltbar", await ev("document.querySelector('#ebeneInhalt .schalterzeile').getAttribute('aria-checked') === 'false'"));
  await foto("03b_einrichtung_nacht");
  await klick("#einrFertig");
  pruefe("Fertig schließt die Einrichtung", await bis("document.getElementById('ebene').hidden"));
  let st = await gespeichert();
  pruefe("Ort gerundet gespeichert", st && st.ort && st.ort.lat === 50.12 && st.ort.lon === 7.99, JSON.stringify(st && st.ort));
  pruefe("Wetterkachel zeigt Temperatur", await bis("document.querySelector('#kacheln .kachel .gross').textContent.includes('6° Regen')"));
  pruefe("Wetterabfrage ohne Ortsnamen", anfragen.filter(a => a.includes("api.open-meteo.com/v1/forecast")).every(a => !/Testhausen/.test(a) && /latitude=50\.12&longitude=7\.99/.test(a)), anfragen.join(" | "));
  pruefe("Sonnenzeiten in der Tageszeile", await ev("document.getElementById('tageszeile').textContent.includes('08:01')"));
  await foto("04_start_leer_quer");

  // ---------------- 2: Listen
  await klickText(".knopf", "Einkauf"); await warte(150);
  await tippe("#listenFeld", "Milch", true); await tippe("#listenFeld", "Brot", true); await tippe("#listenFeld", "milch", true);
  pruefe("Einkauf: zwei Posten, keine Dopplung", await ev("document.querySelectorAll('.liste .posten').length === 2"));
  await klickText(".haken-btn", "Brot"); await warte(100);
  pruefe("Abhaken markiert erledigt", await ev("document.querySelectorAll('.posten.erledigt').length === 1"));
  await foto("05_einkauf");
  await klickText(".knopf2", "Erledigte entfernen"); await warte(100);
  pruefe("Erledigte entfernen", await ev("document.querySelectorAll('.liste .posten').length === 1"));
  await klickText("#meldung button", "Rückgängig"); await warte(100);
  pruefe("Rückgängig holt zurück", await ev("document.querySelectorAll('.liste .posten').length === 2"));
  st = await gespeichert();
  pruefe("Einkauf gespeichert", st.einkauf.length === 2 && st.einkauf.some(p => p.text === "Milch"));
  await ev("document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}))"); await warte(300);
  pruefe("Escape schließt die Unterseite", await ev("document.getElementById('ebene').hidden"));
  pruefe("Knopf Einkauf zeigt 1 offen", await ev("[...document.querySelectorAll('.knopf')].find(k => k.textContent.startsWith('Einkauf')).querySelector('b').textContent === '1'"));

  // ---------------- 3: Termine und Müll
  const morgen = new Date(); morgen.setDate(morgen.getDate() + 1);
  await klickText(".kachel", "Termine"); await warte(150);
  await ev(`(() => { const f = document.querySelectorAll('#ebeneInhalt input'); f[0].value = 'Testtermin'; f[1].value = '${isoTag(morgen)}'; f[2].value = '15:00'; return true; })()`);
  await klickText(".knopf2", "Eintragen"); await warte(100);
  pruefe("Termin steht in der Liste", await ev("document.getElementById('ebeneInhalt').textContent.includes('Testtermin')"));
  await ev("history.back()"); await warte(300);
  pruefe("Zurück-Taste schließt", await ev("document.getElementById('ebene').hidden"));
  pruefe("Terminkachel zeigt Morgen", await ev("[...document.querySelectorAll('.kachel')].some(k => k.textContent.includes('Morgen') && k.textContent.includes('Testtermin'))"));
  await klickText(".kachel", "Müllabfuhr"); await warte(150);
  await ev(`(() => { const s = document.querySelectorAll('#ebeneInhalt select'); s[0].value = 'Papier'; s[1].value = '14'; return true; })()`);
  await klickText(".knopf2", "Eintragen"); await warte(100);
  st = await gespeichert();
  pruefe("Papier alle 2 Wochen ein Jahr lang", st.muell.filter(m => m.art === "Papier").length >= 26, st.muell.length);
  await foto("06_muell");
  await klick("#ebeneZu"); await warte(300);
  pruefe("Müllkachel hervorgehoben (morgen)", await ev("[...document.querySelectorAll('.kachel.hinweis')].some(k => k.textContent.includes('Papier'))"));

  // ---------------- 4: Kalenderdatei
  const ics = "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nSUMMARY:Biotonne\r\nDTSTART;VALUE=DATE:" + isoTag(morgen).replace(/-/g, "") + "\r\nRRULE:FREQ=WEEKLY;INTERVAL=2;COUNT=5\r\nEND:VEVENT\r\n"
    + "BEGIN:VEVENT\r\nSUMMARY:Lange\r\n Zeile\r\nDTSTART:20991231T100000\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
  const ergebnis = await ev("icsLesen(" + JSON.stringify(ics) + ")");
  pruefe("ICS: Wiederholung mit COUNT", ergebnis.filter(e => e.titel === "Biotonne").length === 5, JSON.stringify(ergebnis));
  pruefe("ICS: Zeilenumbruch entfaltet, ferne Termine weg", !ergebnis.some(e => e.titel.includes("Lange")));
  pruefe("Farbe geraten", await ev("farbeRaten('Altpapier') === 'blau' && farbeRaten('Leichtverpackungen') === 'gelb' && farbeRaten('Glascontainer') === 'gruen'"));

  // ---------------- 5: Erinnerung wird fällig
  await ev(`(() => { const s = JSON.parse(localStorage.getItem('wandtablet.v1')); s.erinnerungen.push({titel: 'Fenster schließen', zeit: '09:00', art: 'einmal', datum: '${isoTag(new Date())}', tage: '', monatstag: 1, aktiv: true, naechste: Date.now() - 120000}); localStorage.setItem('wandtablet.v1', JSON.stringify(s)); return true; })()`);
  await geh(url);
  pruefe("Fällige Erinnerung ploppt auf", await bis("!document.getElementById('ernAuf').hidden && document.getElementById('ernTitel').textContent === 'Fenster schließen'"));
  await foto("07_erinnerung");
  await klickText(".ern-schlummer button", "5 Min."); await warte(200);
  st = await gespeichert();
  pruefe("Später verschiebt um 5 Minuten", await ev("document.getElementById('ernAuf').hidden") && st.erinnerungen[0].naechste > Date.now() + 200000);
  await klickText(".knopf", "Erinnerungen"); await warte(150);
  await ev(`(() => { document.querySelector('#ebeneInhalt input').value = 'Müll raus'; return true; })()`);
  await klickText(".wahl button", "An Wochentagen"); await klickText(".wahl button", "Mo"); await klickText(".wahl button", "Do");
  await klickText(".knopf2", "Eintragen"); await warte(100);
  pruefe("Wochen-Erinnerung mit Regeltext", await ev("document.getElementById('ebeneInhalt').textContent.includes('Mo, Do um 09:00')"));
  await foto("08_erinnerungen");
  await klick("#ebeneZu"); await warte(300);

  // ---------------- 6: Nachtruhe
  await ev(`(() => { const s = JSON.parse(localStorage.getItem('wandtablet.v1')); const d = new Date(); const v = new Date(d - 3600e3), b = new Date(d.getTime() + 3600e3);
    const z = (x) => String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); s.nacht = {an: true, von: z(v), bis: z(b)}; localStorage.setItem('wandtablet.v1', JSON.stringify(s)); return true; })()`);
  await geh(url);
  pruefe("Nachts nur die Uhr", await ev("document.body.classList.contains('nacht') && getComputedStyle(document.getElementById('kacheln')).visibility === 'hidden' || getComputedStyle(document.getElementById('kacheln')).display === 'none' || getComputedStyle(document.getElementById('kacheln')).opacity === '0'"));
  await foto("09_nacht");
  await klickText(".knopf", "Einkauf"); await warte(200);
  pruefe("Erster Tipp nachts weckt nur", await ev("!document.body.classList.contains('nacht') && document.getElementById('ebene').hidden"));
  await ev(`(() => { const s = JSON.parse(localStorage.getItem('wandtablet.v1')); s.nacht.an = false; localStorage.setItem('wandtablet.v1', JSON.stringify(s)); return true; })()`);

  // ---------------- 7: Einstellungen
  await geh(url);
  await klick("#zahnrad"); await warte(200);
  pruefe("Einstellungen offen", await ev("document.getElementById('ebeneTitel').textContent === 'Einstellungen'"));
  await foto("10_einstellungen");
  await klickText(".schalterzeile", "Müllabfuhr"); await warte(100);
  await klick("#ebeneZu"); await warte(300);
  pruefe("Kachel ausgeschaltet verschwindet", await ev("![...document.querySelectorAll('.kachel')].some(k => k.textContent.startsWith('Müllabfuhr'))"));

  // ---------------- 8: Beispiel ändert den Speicher nicht
  const vorher = await ev("localStorage.getItem('wandtablet.v1')");
  await geh(url + "?beispiel");
  pruefe("Beispielband sichtbar", await ev("!document.getElementById('beispielband').hidden"));
  pruefe("Beispiel: drei Kacheln", await ev("document.querySelectorAll('#kacheln .kachel').length === 3"));
  await ev("document.getElementById('buehne').classList.remove('gespiegelt')");
  await foto("11_beispiel_quer");
  await passt("Quer: alles auf einem Bildschirm, Einstellungen frei");
  await groesse(800, 1280); await warte(400);
  await ev("document.getElementById('buehne').classList.remove('gespiegelt')");
  await foto("12_beispiel_hoch");
  await passt("Hoch: alles auf einem Bildschirm, Einstellungen frei");
  pruefe("Hochformat: nichts läuft seitlich über", await ev("document.documentElement.scrollWidth <= innerWidth"));
  await klickText(".knopf", "Einkauf"); await warte(200);
  await tippe("#listenFeld", "Nur im Beispiel", true);
  await foto("13_beispiel_einkauf_hoch");
  await klick("#ebeneZu"); await warte(300);
  await klickText(".kachel", "Wetter"); await warte(200);
  await foto("14_beispiel_wetter_hoch");
  await klick("#ebeneZu"); await warte(300);
  pruefe("Beispiel speichert nichts", (await ev("localStorage.getItem('wandtablet.v1')")) === vorher);
  await klick("#beispielEnde"); await warte(300);
  pruefe("Beispiel beenden holt eigenen Stand", await ev("document.getElementById('beispielband').hidden && [...document.querySelectorAll('.kachel')].some(k => k.textContent.includes('Testtermin'))"));
  await groesse(1280, 800); await warte(300);
  pruefe("Schutz vor Einbrennen verschiebt", await ev("(verschieben(), document.getElementById('buehne').style.transform.startsWith('translate'))"));

  // ---------------- 9: Kaputter Speicher
  await ev("localStorage.setItem('wandtablet.v1', '{kaputt')");
  await geh(url);
  pruefe("Kaputter Speicher: Einrichtung mit Hinweis, Rohdaten aufgehoben", await ev("document.getElementById('ebeneInhalt').textContent.includes('beschädigt') && localStorage.getItem('wandtablet.v1.kaputt') === '{kaputt'"));

  // ---------------- Auswertung
  const fehler = ereignisse.filter(e => (e.method === "Runtime.exceptionThrown") || (e.method === "Log.entryAdded" && e.params.entry.level === "error")
    || (e.method === "Runtime.consoleAPICalled" && e.params.type === "error"));
  pruefe("Keine Konsolenfehler und CSP-Verstöße", fehler.length === 0, JSON.stringify(fehler.map(e => e.params.entry ? e.params.entry.text : e.params.exceptionDetails ? e.params.exceptionDetails.exception.description : e.params.args)).slice(0, 800));
  pruefe("Keine fremden Verbindungen", !anfragen.some(a => a.startsWith("FREMD")), anfragen.filter(a => a.startsWith("FREMD")).join(" "));
  ws.close(); br.kill();
  await warte(500);
  try { fs.rmSync(TMP, {recursive: true, force: true}); } catch (e) { /* Profil noch gesperrt */ }
  const schlecht = ergebnisse.filter(e => !e[1]);
  console.log(schlecht.length ? "\n" + schlecht.length + " von " + ergebnisse.length + " Prüfungen fehlgeschlagen" : "\nAlle " + ergebnisse.length + " Prüfungen bestanden. Bilder: " + BILDER);
  process.exit(schlecht.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(2); });
