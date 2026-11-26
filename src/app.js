"use strict";
// Wandtablet offen: Uhr, Termine, Müll, Listen und Erinnerungen an der Wand. Alles bleibt in diesem Browser.
// Einzige Verbindung nach außen: Open-Meteo (Wetter und Ortssuche), und nur wenn der Nutzer einen Ort einstellt.

const SCHLUESSEL = "wandtablet.v1", WETTER_SCHLUESSEL = "wandtablet.v1.wetter";
const NS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);

const ICONS = {
  wagen: '<path d="M3 4h2l2.4 11h10.2l2-8H6.2"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
  liste: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11"/><circle cx="5" cy="18" r="1.2"/>',
  regler: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  kalender: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  ort: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  telefon: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  glocke: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.6 2H4.4z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  haken: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  schlummer: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  tonne: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  tropfen: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  wolkesonne: '<path d="M8 2.5V4M3 7.5h1.5M4.6 4.1l1 1M11.7 7.2A4 4 0 0 0 4.3 9.8"/><path d="M9 19h9a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.4 1.3A2.9 2.9 0 0 0 9 19z"/>',
  wolke: '<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 18z"/>',
  nebel: '<path d="M4 9h16M6 13h12M4 17h16"/>',
  regen: '<path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  schnee: '<path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 15z"/><path d="M8 19h.01M12 19h.01M16 19h.01M10 22h.01M14 22h.01"/>',
  gewitter: '<path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.3 1.5A3.3 3.3 0 0 0 7 15z"/><path d="M13 15l-2 3.5h3L12 22"/>',
  kuchen: '<path d="M4 20h16v-7H4z"/><path d="M4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 3 1 4 .5M12 13V9M12 6.5V6"/>',
  datei: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M12 11v6M9.5 14.5 12 17l2.5-2.5"/>'
};
function ic(name, klasse) {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("class", "ic" + (klasse ? " " + klasse : ""));
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = ICONS[name] || "";
  return s;
}

// Kleiner Baukasten: Texte kommen immer über textContent ins Bild, nie als HTML.
function el(tag, a, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "text") e.textContent = v;
    else if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const kind of kinder.flat()) if (kind !== null && kind !== undefined && kind !== false) e.append(kind);
  return e;
}

// replaceChildren macht aus null den Text "null", darum vorher aussieben.
const setze = (knoten, ...kinder) => knoten.replaceChildren(...kinder.flat().filter(k => k !== null && k !== undefined && k !== false));
const feinZeiger = () => matchMedia("(pointer: fine)").matches;

// ---------------------------------------------------------------- Zeit und Datum
const TAGE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const TAGE_LANG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const zwei = (n) => String(n).padStart(2, "0");
const iso = (d) => d.getFullYear() + "-" + zwei(d.getMonth() + 1) + "-" + zwei(d.getDate());
const ausIso = (s) => { const [j, m, t] = s.split("-").map(Number); return new Date(j, m - 1, t); };
const heute = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const plusTage = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const tageBis = (s) => Math.round((ausIso(s) - heute()) / 864e5);
const uhrzeit = (ms) => { const d = new Date(ms); return zwei(d.getHours()) + ":" + zwei(d.getMinutes()); };
const minuten = (hhmm) => { const [h, m] = (hhmm || "0:0").split(":").map(Number); return h * 60 + m; };
function tagText(s) {
  const n = tageBis(s);
  if (n === 0) return "Heute";
  if (n === 1) return "Morgen";
  const d = ausIso(s);
  return TAGE[d.getDay()] + " " + d.getDate() + "." + (d.getMonth() + 1) + ".";
}
function kalenderwoche(d) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const tag = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - tag);
  return Math.ceil(((x - Date.UTC(x.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
}

// ---------------------------------------------------------------- Daten
const FARBEN = {grau: "#8f8f8f", braun: "#a0703f", blau: "#3d86d8", gelb: "#e8c23a", gruen: "#4caf6a", rot: "#d9534f", lila: "#a070d0"};
const FARBNAMEN = {grau: "Grau", braun: "Braun", blau: "Blau", gelb: "Gelb", gruen: "Grün", rot: "Rot", lila: "Lila"};
const KACHELN = [
  ["termine", "Termine", "Eigene Einträge, auch aus dem Google-, Outlook- oder Apple-Kalender.", "kalender"],
  ["muell", "Müllabfuhr", "Abholtage in Farbe, von Hand oder aus dem Abfuhrkalender Deiner Stadt.", "tonne"],
  ["wetter", "Wetter", "Vorhersage für einen Ort, den Du wählst.", "sonne"],
  ["einkauf", "Einkauf", "Abhaken beim Einkaufen, Erledigtes mit einem Tipp weg.", "wagen"],
  ["aufgaben", "Aufgaben", "Was im Haushalt ansteht.", "liste"],
  ["erinnerungen", "Erinnerungen", "Ploppen zur Uhrzeit groß auf, mit Ton.", "glocke"],
  ["nummern", "Nummern", "Notrufe und eigene Nummern.", "telefon"],
  ["anlaesse", "Geburtstage und Feiertage", "Ein Gruß unter der Uhr, Geburtstage auch bei den Terminen.", "kuchen"]
];
const STANDARD_ARTEN = [{name: "Restmüll", farbe: "grau"}, {name: "Bio", farbe: "braun"}, {name: "Papier", farbe: "blau"}, {name: "Gelbe Tonne", farbe: "gelb"}];
const STANDARD_NUMMERN = [{name: "Feuerwehr und Rettungsdienst", nummer: "112"}, {name: "Polizei", nummer: "110"}, {name: "Ärztlicher Bereitschaftsdienst", nummer: "116 117"}];

const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const text = (v, max) => (typeof v === "string" ? v : "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max || 200);
const istIso = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const istZeit = (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

function leer() {
  return {format: "wandtablet", version: 1, eingerichtet: false,
    kacheln: Object.fromEntries(KACHELN.map(k => [k[0], true])), ort: null,
    nacht: {an: true, von: "23:00", bis: "06:00"}, zurueck: true,
    termine: [], muell: [], arten: STANDARD_ARTEN.map(a => ({...a})), einkauf: [], aufgaben: [], erinnerungen: [],
    nummern: STANDARD_NUMMERN.map(n => ({id: neueId(), ...n})), geburtstage: []};
}

// Nimmt alles, was aus dem Speicher oder einer Datei kommt, und macht daraus einen gültigen Stand.
function pruefen(roh) {
  if (!roh || typeof roh !== "object" || roh.format !== "wandtablet") throw new Error("Das ist keine Wandtablet-Sicherung.");
  const s = leer(), rel = roh.relativ === true, h = heute();
  const datumAus = (o) => rel && Number.isInteger(o.tag) ? iso(plusTage(h, o.tag)) : (istIso(o.datum) ? o.datum : null);
  const liste = (v) => Array.isArray(v) ? v.filter(x => x && typeof x === "object").slice(0, 2000) : [];
  s.eingerichtet = roh.eingerichtet === true || rel;
  if (roh.kacheln && typeof roh.kacheln === "object") for (const k of KACHELN) s.kacheln[k[0]] = roh.kacheln[k[0]] !== false;
  if (roh.ort && Number.isFinite(roh.ort.lat) && Number.isFinite(roh.ort.lon)) s.ort = {name: text(roh.ort.name, 80) || "Ort", lat: roh.ort.lat, lon: roh.ort.lon};
  if (roh.nacht) s.nacht = {an: roh.nacht.an !== false, von: istZeit(roh.nacht.von) ? roh.nacht.von : "23:00", bis: istZeit(roh.nacht.bis) ? roh.nacht.bis : "06:00"};
  s.zurueck = roh.zurueck !== false;
  s.termine = liste(roh.termine).map(t => ({id: neueId(), datum: datumAus(t), zeit: istZeit(t.zeit) ? t.zeit : "", titel: text(t.titel)})).filter(t => t.datum && t.titel);
  if (Array.isArray(roh.arten)) s.arten = liste(roh.arten).map(a => ({name: text(a.name, 40), farbe: FARBEN[a.farbe] ? a.farbe : "grau"})).filter(a => a.name);
  s.muell = liste(roh.muell).map(m => ({id: neueId(), datum: datumAus(m), art: text(m.art, 40)})).filter(m => m.datum && m.art);
  for (const m of s.muell) if (!s.arten.some(a => a.name === m.art)) s.arten.push({name: m.art, farbe: farbeRaten(m.art)});
  for (const k of ["einkauf", "aufgaben"]) s[k] = liste(roh[k]).map(p => ({id: neueId(), text: text(p.text), erledigt: p.erledigt === true})).filter(p => p.text);
  s.erinnerungen = liste(roh.erinnerungen).map(r => {
    const e = {id: neueId(), titel: text(r.titel, 80), zeit: istZeit(r.zeit) ? r.zeit : "09:00",
      art: ["einmal", "woche", "monat"].includes(r.art) ? r.art : "einmal", datum: datumAus(r),
      tage: typeof r.tage === "string" ? r.tage.replace(/[^1-7]/g, "") : "", monatstag: Math.min(31, Math.max(1, parseInt(r.monatstag, 10) || 1)),
      aktiv: r.aktiv !== false};
    e.naechste = Number.isFinite(r.naechste) && !rel ? r.naechste : naechsteZeit(e, Date.now() - 1);
    if (rel && e.art === "einmal" && e.naechste <= Date.now()) { e.datum = iso(plusTage(h, 1)); e.naechste = naechsteZeit(e, Date.now()); }
    return e;
  }).filter(r => r.titel && (r.art !== "einmal" || r.datum) && (r.art !== "woche" || r.tage));
  if (Array.isArray(roh.nummern)) s.nummern = liste(roh.nummern).map(n => ({id: neueId(), name: text(n.name, 80), nummer: text(n.nummer, 40)})).filter(n => n.name && n.nummer);
  s.geburtstage = liste(roh.geburtstage).map(g => {
    let md = typeof g.datum === "string" && /^\d{2}-\d{2}$/.test(g.datum) ? g.datum : null;
    if (rel && Number.isInteger(g.tag)) md = iso(plusTage(h, g.tag)).slice(5);
    const jahr = Number.isInteger(g.jahr) && g.jahr > 1900 && g.jahr <= h.getFullYear() ? g.jahr : null;
    return {id: neueId(), name: text(g.name, 60), datum: md, jahr};
  }).filter(g => g.name && g.datum);
  return s;
}

let stand, beispiel = false, wetter = null, kaputt = false;
function laden() {
  const roh = localStorage.getItem(SCHLUESSEL);
  if (!roh) return leer();
  try { return pruefen(JSON.parse(roh)); } catch (e) {
    localStorage.setItem(SCHLUESSEL + ".kaputt", roh);
    kaputt = true;
    return leer();
  }
}
function speichern() {
  if (beispiel) return;
  const raus = {...stand, termine: stand.termine.map(({id, ...r}) => r), muell: stand.muell.map(({id, ...r}) => r),
    einkauf: stand.einkauf.map(({id, ...r}) => r), aufgaben: stand.aufgaben.map(({id, ...r}) => r),
    erinnerungen: stand.erinnerungen.map(({id, ...r}) => r), nummern: stand.nummern.map(({id, ...r}) => r),
    geburtstage: stand.geburtstage.map(({id, ...r}) => r)};
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(raus)); } catch (e) { melde("Speichern ging nicht: Der Browser-Speicher ist voll."); }
  return raus;
}
function aufraeumen() {
  // Vergangenes fällt nach einem Tag heraus, damit der Speicher klein bleibt.
  const gestern = iso(plusTage(heute(), -1));
  stand.termine = stand.termine.filter(t => t.datum >= gestern);
  stand.muell = stand.muell.filter(m => m.datum >= gestern);
}

// ---------------------------------------------------------------- Anlässe
function osterSonntag(j) {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(j, monat - 1, tag);
}
function geburtstagNaechster(g) {
  const h = heute();
  for (const j of [h.getFullYear(), h.getFullYear() + 1]) {
    let [m, t] = g.datum.split("-").map(Number);
    if (m === 2 && t === 29 && new Date(j, 1, 29).getMonth() !== 1) t = 28;
    const d = new Date(j, m - 1, t);
    if (d >= h) return {datum: iso(d), alter: g.jahr ? j - g.jahr : null};
  }
  return null;
}
function anlassHeute() {
  if (!stand.kacheln.anlaesse) return "";
  const h = heute(), md = iso(h).slice(5), teile = [];
  for (const g of stand.geburtstage) {
    const n = geburtstagNaechster(g);
    if (n && n.datum === iso(h)) teile.push(n.alter ? g.name + " wird heute " + n.alter + ". Alles Gute!" : g.name + " hat heute Geburtstag. Alles Gute!");
  }
  const ostern = osterSonntag(h.getFullYear()), od = Math.round((h - ostern) / 864e5);
  const feste = {"01-01": "Frohes neues Jahr", "12-24": "Frohe Weihnachten", "12-25": "Frohe Weihnachten", "12-26": "Frohe Weihnachten", "12-31": "Guten Rutsch"};
  if (feste[md]) teile.push(feste[md]);
  else if (od === 0 || od === 1) teile.push("Frohe Ostern");
  else {
    const weihnacht = new Date(h.getFullYear(), 11, 25), erster = plusTage(weihnacht, -((weihnacht.getDay() || 7) + 21));
    if (h >= erster && h < plusTage(weihnacht, -1)) teile.push((Math.floor((h - erster) / (7 * 864e5)) + 1) + ". Advent");
  }
  return teile.join(" · ");
}

// ---------------------------------------------------------------- Termine und Müll
function demnaechst(tage) {
  const h = iso(heute()), bis = iso(plusTage(heute(), tage)), aus = [];
  if (stand.kacheln.termine) for (const t of stand.termine) if (t.datum >= h && t.datum <= bis) aus.push({...t, art: "termin"});
  if (stand.kacheln.anlaesse) for (const g of stand.geburtstage) {
    const n = geburtstagNaechster(g);
    if (n && n.datum <= bis) aus.push({id: g.id, datum: n.datum, zeit: "", titel: "Geburtstag " + g.name + (n.alter ? " (" + n.alter + ")" : ""), art: "geburtstag"});
  }
  const jetzt = new Date(), jetztZeit = zwei(jetzt.getHours()) + ":" + zwei(jetzt.getMinutes());
  return aus.filter(t => !(t.datum === h && t.zeit && t.zeit < jetztZeit && stand.kacheln.termine && t.art === "termin" && minuten(jetztZeit) - minuten(t.zeit) > 60))
    .sort((a, b) => (a.datum + (a.zeit || "00:00")).localeCompare(b.datum + (b.zeit || "00:00")));
}
function farbeRaten(name) {
  const n = name.toLowerCase();
  if (/rest|grau|schwarz/.test(n)) return "grau";
  if (/bio|braun|grün(schnitt)?|kompost/.test(n)) return "braun";
  if (/papier|pappe|blau|altpapier/.test(n)) return "blau";
  if (/gelb|wertstoff|verpack|leichtverp/.test(n)) return "gelb";
  if (/glas/.test(n)) return "gruen";
  if (/sperr|schadstoff|problem/.test(n)) return "rot";
  return "lila";
}
const artFarbe = (name) => FARBEN[(stand.arten.find(a => a.name === name) || {}).farbe || farbeRaten(name)];
function muellTage(max) {
  const h = iso(heute()), tage = new Map();
  for (const m of stand.muell.filter(m => m.datum >= h).sort((a, b) => a.datum.localeCompare(b.datum))) {
    if (!tage.has(m.datum)) { if (tage.size >= max) break; tage.set(m.datum, []); }
    if (!tage.get(m.datum).includes(m.art)) tage.get(m.datum).push(m.art);
  }
  return [...tage.entries()];
}

// ---------------------------------------------------------------- Kalenderdatei (.ics)
function icsText(w) { return w.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim(); }
function icsDatum(w) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/.exec(w.trim());
  if (!m) return null;
  if (!m[4]) return {datum: m[1] + "-" + m[2] + "-" + m[3], zeit: ""};
  const d = m[7] ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])) : new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  return {datum: iso(d), zeit: zwei(d.getHours()) + ":" + zwei(d.getMinutes())};
}
function icsLesen(inhalt) {
  const zeilen = inhalt.replace(/\r?\n[ \t]/g, "").split(/\r?\n/), ereignisse = [];
  let e = null;
  for (const z of zeilen) {
    if (z === "BEGIN:VEVENT") e = {ohne: []};
    else if (z === "END:VEVENT") { if (e && e.start && e.titel) ereignisse.push(e); e = null; }
    else if (e) {
      const i = z.indexOf(":");
      if (i < 0) continue;
      const name = z.slice(0, i).split(";")[0].toUpperCase(), wert = z.slice(i + 1);
      if (name === "SUMMARY") e.titel = text(icsText(wert));
      else if (name === "DTSTART") e.start = icsDatum(wert);
      else if (name === "RRULE") e.regel = Object.fromEntries(wert.split(";").map(p => p.split("=")));
      else if (name === "EXDATE") for (const w of wert.split(",")) { const d = icsDatum(w); if (d) e.ohne.push(d.datum); }
    }
  }
  const h = heute(), von = iso(h), bis = iso(plusTage(h, 400)), aus = [];
  for (const ev of ereignisse) {
    const dazu = (d) => { const s = iso(d); if (s >= von && s <= bis && !ev.ohne.includes(s)) aus.push({datum: s, zeit: ev.start.zeit, titel: ev.titel}); };
    const start = ausIso(ev.start.datum);
    if (!ev.regel) { dazu(start); continue; }
    const r = ev.regel, takt = Math.max(1, parseInt(r.INTERVAL, 10) || 1), anzahl = parseInt(r.COUNT, 10) || Infinity;
    const ende = r.UNTIL ? (icsDatum(r.UNTIL) || {}).datum || bis : bis;
    const wtage = r.BYDAY ? r.BYDAY.split(",").map(t => ["SU", "MO", "TU", "WE", "TH", "FR", "SA"].indexOf(t.slice(-2))).filter(t => t >= 0) : [];
    let n = 0;
    for (let schritt = 0; schritt < 800 && n < anzahl; schritt++) {
      let tage = [];
      if (r.FREQ === "DAILY") tage = [plusTage(start, schritt * takt)];
      else if (r.FREQ === "WEEKLY") {
        const woche = plusTage(start, schritt * 7 * takt);
        if (!wtage.length) tage = [woche];
        else { const montag = plusTage(woche, -((woche.getDay() + 6) % 7)); tage = wtage.map(t => plusTage(montag, (t + 6) % 7)).filter(d => d >= start).sort((a, b) => a - b); }
      } else if (r.FREQ === "MONTHLY") { const d = new Date(start); d.setMonth(start.getMonth() + schritt * takt); if (d.getDate() === start.getDate()) tage = [d]; }
      else if (r.FREQ === "YEARLY") { const d = new Date(start); d.setFullYear(start.getFullYear() + schritt * takt); if (d.getMonth() === start.getMonth()) tage = [d]; }
      else break;
      let weiter = true;
      for (const d of tage) { if (iso(d) > ende || iso(d) > bis || n >= anzahl) { weiter = false; break; } n++; dazu(d); }
      if (!weiter) break;
    }
  }
  return aus.slice(0, 3000);
}
function dateiWaehlen(endungen, fertig) {
  const f = el("input", {type: "file", accept: endungen, class: "dateiwahl"});
  f.addEventListener("change", async () => {
    const datei = f.files && f.files[0];
    f.remove();
    if (!datei) return;
    if (datei.size > 5e6) { melde("Die Datei ist größer als 5 MB, das ist zu viel."); return; }
    try { fertig(await datei.text(), datei.name); } catch (e) { melde(e.message || "Die Datei ließ sich nicht lesen."); }
  });
  document.body.append(f);
  f.click();
}

// ---------------------------------------------------------------- Erinnerungen
function zeitAm(tag, hhmm) { const d = new Date(tag); d.setHours(...hhmm.split(":").map(Number), 0, 0); return d.getTime(); }
function naechsteZeit(r, ab) {
  if (r.art === "einmal") return r.datum ? zeitAm(ausIso(r.datum), r.zeit) : Infinity;
  const h = heute();
  for (let i = 0; i < 70; i++) {
    const d = plusTage(h, i), ts = zeitAm(d, r.zeit);
    if (ts <= ab) continue;
    if (r.art === "woche" && r.tage.includes(String(d.getDay() || 7))) return ts;
    if (r.art === "monat") { const letzter = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); if (d.getDate() === Math.min(r.monatstag, letzter)) return ts; }
  }
  return Infinity;
}
function regelText(r) {
  if (r.art === "einmal") return tagText(r.datum) + " um " + r.zeit;
  if (r.art === "monat") return "Jeden Monat am " + r.monatstag + ". um " + r.zeit;
  const t = r.tage.split("").map(Number).sort();
  const namen = t.length === 7 ? "Jeden Tag" : t.join("") === "12345" ? "Montag bis Freitag" : t.map(n => TAGE[n % 7]).join(", ");
  return namen + " um " + r.zeit;
}
let ton = null, tonTakt = null, offeneErn = null;
function tonKontext() {
  if (!ton) { const A = window.AudioContext || window.webkitAudioContext; if (A) ton = new A(); }
  return ton;
}
function ernTon() {
  const k = tonKontext();
  if (!k || k.state !== "running") return false;
  [[784, 0], [1175, 0.22], [784, 0.6], [1175, 0.82]].forEach(([hz, ab]) => {
    const o = k.createOscillator(), g = k.createGain();
    o.frequency.value = hz; o.type = "sine";
    g.gain.setValueAtTime(0.0001, k.currentTime + ab);
    g.gain.exponentialRampToValueAtTime(0.35, k.currentTime + ab + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, k.currentTime + ab + 0.2);
    o.connect(g).connect(k.destination);
    o.start(k.currentTime + ab); o.stop(k.currentTime + ab + 0.22);
  });
  return true;
}
function faellige() { const j = Date.now(); return stand.kacheln.erinnerungen ? stand.erinnerungen.filter(r => r.aktiv && r.naechste <= j) : []; }
function erinnerungPruefen() {
  const f = faellige();
  if (!f.length) { if (offeneErn) ernZu(); return; }
  if (offeneErn && f.some(r => r.id === offeneErn)) return;
  zeigeErinnerung(f[0], f.length);
}
function zeigeErinnerung(r, anzahl) {
  offeneErn = r.id;
  const karte = $("ernKarte");
  const fertig = (aendern) => () => { aendern(); speichern(); ernZu(); zeichneAlles(); setTimeout(erinnerungPruefen, 300); };
  const lautOk = ernTon();
  setze(karte,
    ic("glocke"),
    el("div", {class: "ern-titel", id: "ernTitel", text: r.titel}),
    el("div", {class: "ern-seit", text: "Fällig seit " + uhrzeit(r.naechste) + (tageBis(iso(new Date(r.naechste))) < 0 ? ", " + tagText(iso(new Date(r.naechste))) : "")}),
    el("button", {class: "ern-fertig", id: "ernFertig", onclick: fertig(() => { if (r.art === "einmal") r.aktiv = false; else r.naechste = naechsteZeit(r, Date.now()); })}, ic("haken"), "Erledigt"),
    el("div", {class: "ern-schlummer"}, el("span", {text: "Später:"}),
      [[5, "5 Min."], [30, "30 Min."], [60, "1 Std."], [1440, "Morgen"]].map(([min, t]) => el("button", {text: t, onclick: fertig(() => { r.naechste = Date.now() + min * 60000; })}))),
    anzahl > 1 ? el("div", {class: "ern-mehr", text: "Danach noch " + (anzahl - 1) + " weitere"}) : null,
    lautOk ? null : el("div", {class: "ern-ton", text: "Für Ton einmal aufs Tablet tippen."}));
  $("ernAuf").hidden = false;
  if (feinZeiger()) $("ernFertig").focus();
  clearInterval(tonTakt);
  let mal = 0;
  tonTakt = setInterval(() => { if (++mal > 10) clearInterval(tonTakt); else ernTon(); }, 30000);
}
function ernZu() { offeneErn = null; clearInterval(tonTakt); $("ernAuf").hidden = true; }

// ---------------------------------------------------------------- Wetter (Open-Meteo)
const WETTER_TEXT = (c) => c === 0 ? "Klar" : c <= 2 ? "Leicht bewölkt" : c === 3 ? "Bedeckt" : c <= 48 ? "Nebel" : c <= 57 ? "Niesel" : c <= 67 ? "Regen"
  : c <= 77 ? "Schnee" : c <= 82 ? "Schauer" : c <= 86 ? "Schneeschauer" : "Gewitter";
const wetterIcon = (c) => c <= 1 ? "sonne" : c === 2 ? "wolkesonne" : c === 3 ? "wolke" : c <= 48 ? "nebel" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "schnee" : c >= 95 ? "gewitter" : "regen";
const ortSchluessel = () => stand.ort ? stand.ort.lat + "," + stand.ort.lon : "";
async function wetterLaden(zwingend) {
  if (beispiel || !stand.kacheln.wetter || !stand.ort) return;
  if (!zwingend && wetter && wetter.ort === ortSchluessel() && Date.now() - wetter.zeit < 30 * 60000) return;
  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + stand.ort.lat + "&longitude=" + stand.ort.lon
    + "&current=temperature_2m,apparent_temperature,weather_code&hourly=temperature_2m,precipitation_probability"
    + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=7";
  try {
    const r = await fetch(url, {cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer"});
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    if (!d.current || !d.daily) throw new Error("Antwort unvollständig");
    wetter = {zeit: Date.now(), ort: ortSchluessel(), daten: d, fehler: false};
    try { localStorage.setItem(WETTER_SCHLUESSEL, JSON.stringify(wetter)); } catch (e) { /* nur Zwischenspeicher */ }
  } catch (e) {
    if (wetter && wetter.ort === ortSchluessel()) wetter.fehler = true;
    else wetter = {zeit: 0, ort: ortSchluessel(), daten: null, fehler: true};
  }
  zeichneAlles();
}
async function orteSuchen(name) {
  const r = await fetch("https://geocoding-api.open-meteo.com/v1/search?count=6&language=de&format=json&name=" + encodeURIComponent(name),
    {cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer"});
  if (!r.ok) throw new Error("Die Ortssuche antwortet gerade nicht.");
  const d = await r.json();
  return (d.results || []).map(o => ({name: text(o.name, 60), zusatz: [o.admin1, o.country].filter(Boolean).join(", "),
    lat: Math.round(o.latitude * 100) / 100, lon: Math.round(o.longitude * 100) / 100}));
}
function beispielWetter() {
  const h = heute(), stunden = [], temp = [], regen = [], tage = [];
  for (let i = 0; i < 48; i++) {
    const d = new Date(h.getTime() + i * 36e5);
    stunden.push(iso(d) + "T" + zwei(d.getHours()) + ":00");
    temp.push(Math.round(5 + 4 * Math.sin((d.getHours() - 9) / 24 * 2 * Math.PI)));
    regen.push([5, 5, 10, 10, 15, 20, 30, 40, 55, 60, 45, 30][Math.floor(d.getHours() / 2)]);
  }
  for (let i = 0; i < 7; i++) tage.push(iso(plusTage(h, i)));
  return {zeit: Date.now(), ort: "beispiel", fehler: false, daten: {
    current: {temperature_2m: 7, apparent_temperature: 4, weather_code: 3},
    hourly: {time: stunden, temperature_2m: temp, precipitation_probability: regen},
    daily: {time: tage, weather_code: [3, 61, 2, 0, 80, 3, 71], temperature_2m_max: [9, 8, 10, 11, 7, 5, 2], temperature_2m_min: [3, 4, 2, 1, 2, 0, -2],
      precipitation_probability_max: [60, 80, 20, 5, 70, 30, 50], sunrise: tage.map(t => t + "T07:58"), sunset: tage.map(t => t + "T16:31")}}};
}

// ---------------------------------------------------------------- Startseite
let zuletzt = Date.now(), wachBis = 0;
function istNacht(d) {
  if (beispiel || !stand.nacht.an || Date.now() < wachBis) return false;
  const m = d.getHours() * 60 + d.getMinutes(), v = minuten(stand.nacht.von), b = minuten(stand.nacht.bis);
  return v === b ? false : v < b ? m >= v && m < b : m >= v || m < b;
}
function knopf(icon, name, zahl, beiKlick, faellig) {
  return el("button", {class: "knopf" + (faellig ? " faellig" : ""), onclick: beiKlick, "aria-label": name + (zahl ? ", " + zahl + " offen" : "")},
    ic(icon), name, el("b", {text: zahl ? String(zahl) : ""}));
}
function kachel(icon, etikett, gross, klein, beiKlick, art) {
  return el("button", {class: "kachel" + (art ? " " + art : ""), onclick: beiKlick},
    el("div", {class: "etikett"}, ic(icon), etikett), el("div", {class: "gross"}, gross),
    klein && klein.length ? el("div", {class: "klein"}, klein.map(z => el("span", {class: "zeile"}, z))) : null);
}
function zeichneStart() {
  const k = stand.kacheln, d = new Date();
  $("datum").textContent = TAGE_LANG[d.getDay()] + ", " + d.getDate() + ". " + d.toLocaleDateString("de-DE", {month: "long"});
  const tz = [el("span", {text: "KW " + kalenderwoche(d)})];
  const w = k.wetter && wetter && wetter.daten;
  if (w && w.daily.sunrise) tz.push(el("span", {text: "Sonne " + w.daily.sunrise[0].slice(11, 16) + " bis " + w.daily.sunset[0].slice(11, 16)}));
  $("tageszeile").replaceChildren(...tz);
  const gruss = anlassHeute();
  $("gruss").textContent = gruss;
  $("gruss").hidden = !gruss;

  const offen = (l) => l.filter(p => !p.erledigt).length;
  const heuteNoch = stand.erinnerungen.filter(r => r.aktiv && iso(new Date(r.naechste)) === iso(d)).length;
  setze($("knoepfe"),
    k.einkauf ? knopf("wagen", "Einkauf", offen(stand.einkauf), () => oeffne("einkauf")) : null,
    k.aufgaben ? knopf("liste", "Aufgaben", offen(stand.aufgaben), () => oeffne("aufgaben")) : null,
    k.erinnerungen ? knopf("glocke", "Erinnerungen", heuteNoch, () => oeffne("erinnerungen")) : null,
    k.nummern ? knopf("telefon", "Nummern", 0, () => oeffne("nummern")) : null);

  const kacheln = [];
  if (k.wetter) {
    if (!stand.ort) kacheln.push(kachel("sonne", "Wetter", "Noch kein Ort gewählt", ["Tippen, um einen Ort zu suchen"], () => oeffne("einstellungen", "ort"), "offen"));
    else if (!w) kacheln.push(kachel("sonne", "Wetter · " + stand.ort.name, wetter && wetter.fehler ? "Gerade nicht erreichbar" : "Wird geladen …", wetter && wetter.fehler ? ["Neuer Versuch in 5 Minuten"] : [], () => oeffne("wetter"), "offen"));
    else {
      const c = w.current, alt = Date.now() - wetter.zeit > 90 * 60000;
      kacheln.push(kachel(wetterIcon(c.weather_code), "Wetter · " + (beispiel ? "Musterstadt" : stand.ort.name), Math.round(c.temperature_2m) + "° " + WETTER_TEXT(c.weather_code),
        ["Heute " + Math.round(w.daily.temperature_2m_min[0]) + "° bis " + Math.round(w.daily.temperature_2m_max[0]) + "°, Regen " + w.daily.precipitation_probability_max[0] + " %",
          alt || wetter.fehler ? "Stand " + uhrzeit(wetter.zeit) + ", gerade nicht erreichbar" : null].filter(Boolean), () => oeffne("wetter")));
    }
  }
  if (k.termine || k.anlaesse) {
    const t = demnaechst(7);
    if (k.termine || t.length) {
      if (!t.length) kacheln.push(stand.termine.length || stand.geburtstage.length ? kachel("kalender", "Termine", "Nichts in den nächsten 7 Tagen", [], () => oeffne("termine"), "offen")
        : kachel("kalender", "Termine", "Noch keine Termine", ["Tippen zum Eintragen"], () => oeffne("termine"), "offen"));
      else {
        const z = (x) => (tageBis(x.datum) > 0 ? tagText(x.datum) + " " : "") + (x.zeit ? x.zeit + " " : "") + x.titel;
        const erster = t[0], heuteListe = t.filter(x => x.datum === t[0].datum);
        kacheln.push(kachel("kalender", "Termine · " + tagText(erster.datum), (erster.zeit ? erster.zeit + " " : "") + erster.titel,
          t.slice(1, 3).map(x => heuteListe.includes(x) ? (x.zeit ? x.zeit + " " : "") + x.titel : z(x)),
          () => oeffne("termine"), tageBis(erster.datum) === 0 ? "hinweis" : ""));
      }
    }
  }
  if (k.muell) {
    const m = muellTage(2);
    if (!m.length) kacheln.push(kachel("tonne", "Müllabfuhr", "Noch keine Abholtage", ["Tippen zum Eintragen"], () => oeffne("muell"), "offen"));
    else {
      const [datum, arten] = m[0], n = tageBis(datum);
      const punkte = arten.map((a, i) => { const p = el("span", {class: "tonne"}); p.style.background = artFarbe(a); return el("span", {class: "art"}, p, a + (i < arten.length - 1 ? ", " : "")); });
      kacheln.push(kachel("tonne", "Müllabfuhr · " + tagText(datum), punkte,
        m[1] ? ["Danach " + tagText(m[1][0]) + ": " + m[1][1].join(", ")] : [], () => oeffne("muell"), n <= 1 ? "hinweis" : ""));
    }
  }
  $("kacheln").replaceChildren(...kacheln);
  $("zahnrad").replaceChildren(ic("regler"), "Einstellungen");
}
function uhr() {
  const d = new Date();
  $("zeit").textContent = zwei(d.getHours()) + ":" + zwei(d.getMinutes());
  document.body.classList.toggle("nacht", istNacht(d) && $("ebene").hidden);
}

// ---------------------------------------------------------------- Unterseiten
let seite = null, seiteArg = null;
const SEITEN = {
  einkauf: ["Einkauf", (c) => seiteListe(c, "einkauf", "Was fehlt?")],
  aufgaben: ["Aufgaben", (c) => seiteListe(c, "aufgaben", "Was steht an?")],
  termine: ["Termine", seiteTermine],
  muell: ["Müllabfuhr", seiteMuell],
  erinnerungen: ["Erinnerungen", seiteErinnerungen],
  nummern: ["Nummern", seiteNummern],
  wetter: ["Wetter", seiteWetter],
  einstellungen: ["Einstellungen", seiteEinstellungen],
  einrichtung: ["Einrichtung", seiteEinrichtung]
};
function oeffne(name, arg) {
  const neu = $("ebene").hidden;
  seite = name; seiteArg = arg === undefined ? null : arg;
  $("ebeneTitel").textContent = SEITEN[name][0];
  $("ebeneZu").hidden = name === "einrichtung";
  $("ebene").hidden = false;
  document.body.classList.remove("nacht");
  zeichneSeite();
  $("ebeneInhalt").scrollTop = 0;
  if (neu && !(history.state && history.state.ebene)) history.pushState({ebene: 1}, "");
  if (neu) (feinZeiger() && !$("ebeneZu").hidden ? $("ebeneZu") : $("ebeneTitel")).focus({preventScroll: true});
  if (arg === "ort") setTimeout(() => { const f = $("ortSuche"); if (f) { f.scrollIntoView({block: "center"}); f.focus(); } }, 50);
}
function zeichneSeite() {
  if (!seite) return;
  const c = el("div", {class: "spalte"});
  SEITEN[seite][1](c, seiteArg);
  $("ebeneInhalt").replaceChildren(c);
}
function schliessen() {
  if (seite === "einrichtung") return;
  if (history.state && history.state.ebene) history.back(); else zu();
}
function zu() { seite = null; $("ebene").hidden = true; $("ebeneInhalt").replaceChildren(); zeichneStart(); uhr(); }
window.addEventListener("popstate", () => {
  if (seite === "einrichtung") { history.pushState({ebene: 1}, ""); return; }
  if (!$("ebene").hidden) zu();
});
function zeichneAlles() { zeichneStart(); if (seite && seite !== "einrichtung") { const y = $("ebeneInhalt").scrollTop; zeichneSeite(); $("ebeneInhalt").scrollTop = y; } }
function aendern(fn) { fn(); speichern(); zeichneAlles(); }

let meldungZeit = null;
function melde(t, rueck) {
  const m = $("meldung");
  setze(m, el("span", {text: t}), rueck ? el("button", {text: "Rückgängig", onclick: () => { rueck(); speichern(); zeichneAlles(); m.hidden = true; }}) : null);
  m.hidden = false;
  clearTimeout(meldungZeit);
  meldungZeit = setTimeout(() => { m.hidden = true; }, rueck ? 8000 : 5000);
}
function entfernen(liste, eintrag, name) {
  const i = liste.indexOf(eintrag);
  if (i < 0) return;
  aendern(() => liste.splice(i, 1));
  melde("„" + name + "“ entfernt", () => liste.splice(i, 0, eintrag));
}
function eingabe(attr) { return el("input", Object.assign({class: "feld", autocomplete: "off"}, attr)); }
function bestaetigen(knopfEl, frage, tun) {
  // Zweimal tippen statt Popup: beim ersten Tipp fragt der Knopf selbst nach.
  let scharf = false, alt = null;
  knopfEl.addEventListener("click", () => {
    if (scharf) { scharf = false; tun(); return; }
    scharf = true; alt = [...knopfEl.childNodes];
    knopfEl.replaceChildren(frage);
    setTimeout(() => { if (scharf) { scharf = false; knopfEl.replaceChildren(...alt); } }, 4000);
  });
  return knopfEl;
}

function seiteListe(c, schluessel, platz) {
  const liste = stand[schluessel];
  const feld = eingabe({placeholder: platz, "aria-label": platz, enterkeyhint: "done", maxlength: 200});
  const dazu = () => {
    const t = text(feld.value);
    if (!t) { feld.focus(); return; }
    const vorhanden = liste.find(p => p.text.toLowerCase() === t.toLowerCase());
    if (vorhanden) { aendern(() => { vorhanden.erledigt = false; }); melde("„" + vorhanden.text + "“ stand schon drauf"); }
    else aendern(() => liste.unshift({id: neueId(), text: t, erledigt: false}));
    neuId = (vorhanden || liste[0]).id;
    const f = $("listenFeld"); if (f) f.focus();
  };
  feld.id = "listenFeld";
  feld.addEventListener("keydown", (e) => { if (e.key === "Enter") dazu(); });
  c.append(el("div", {class: "eingabe"}, feld, el("button", {class: "knopf2 haupt", onclick: dazu}, ic("plus"), "Eintragen")));
  const offen = liste.filter(p => !p.erledigt), fertig = liste.filter(p => p.erledigt);
  if (!liste.length) c.append(el("p", {class: "leer", text: schluessel === "einkauf" ? "Die Liste ist leer. Oben eintippen, was fehlt." : "Nichts offen. Oben eintippen, was ansteht."}));
  const posten = (p) => el("li", {class: "posten" + (p.erledigt ? " erledigt" : "") + (p.id === neuId ? " neu" : "")},
    el("button", {class: "haken-btn", role: "checkbox", "aria-checked": String(p.erledigt), onclick: () => aendern(() => { p.erledigt = !p.erledigt; })},
      el("span", {class: "kreis"}, p.erledigt ? ic("haken") : null), el("span", {class: "text", text: p.text})),
    el("button", {class: "weg", "aria-label": "„" + p.text + "“ entfernen", onclick: () => entfernen(liste, p, p.text)}, ic("x")));
  c.append(el("ul", {class: "liste"}, offen.map(posten), fertig.map(posten)));
  if (fertig.length) c.append(el("div", {class: "knopfreihe"}, el("button", {class: "knopf2", onclick: () => {
    const vorher = liste.slice();
    aendern(() => { stand[schluessel] = liste.filter(p => !p.erledigt); });
    melde(fertig.length === 1 ? "1 Erledigtes entfernt" : fertig.length + " Erledigte entfernt", () => { stand[schluessel] = vorher; });
  }}, "Erledigte entfernen (" + fertig.length + ")")));
  neuId = null;
}
let neuId = null;

function seiteTermine(c) {
  if (!stand.kacheln.termine) { c.append(el("p", {class: "leer", text: "Die Kachel Termine ist in den Einstellungen aus. Geburtstage stehen trotzdem hier."})); }
  if (stand.kacheln.termine) {
    const titel = eingabe({placeholder: "Was?", "aria-label": "Was?", maxlength: 200});
    const datum = eingabe({type: "date", class: "feld schmal", "aria-label": "Datum", value: iso(heute()), style: null});
    datum.className = "feld schmal"; datum.style.width = "11em";
    const zeit = eingabe({type: "time", "aria-label": "Uhrzeit (frei lassen für ganztägig)"});
    zeit.className = "feld schmal";
    const dazu = () => {
      const t = text(titel.value);
      if (!t) { titel.focus(); melde("Bitte eintragen, was ansteht."); return; }
      if (!istIso(datum.value)) { datum.focus(); melde("Bitte ein Datum wählen."); return; }
      if (datum.value < iso(heute())) { datum.focus(); melde("Das Datum liegt in der Vergangenheit."); return; }
      aendern(() => stand.termine.push({id: neueId(), datum: datum.value, zeit: istZeit(zeit.value) ? zeit.value : "", titel: t}));
      melde("Eingetragen: " + tagText(datum.value) + " " + t);
    };
    titel.addEventListener("keydown", (e) => { if (e.key === "Enter") dazu(); });
    c.append(el("h2", {text: "Neuer Termin"}), el("div", {class: "eingabe"}, titel, datum, zeit, el("button", {class: "knopf2 haupt", onclick: dazu}, ic("plus"), "Eintragen")),
      el("p", {class: "hinweistext", text: "Uhrzeit frei lassen für ganztägige Termine."}));
  }
  const liste = demnaechst(90);
  c.append(el("h2", {text: "Die nächsten 90 Tage"}));
  if (!liste.length) c.append(el("p", {class: "leer", text: "Keine Termine. Oben eintragen oder eine Kalenderdatei laden."}));
  let tag = null;
  for (const t of liste) {
    if (t.datum !== tag) { tag = t.datum; const d = ausIso(tag); c.append(el("div", {class: "tagkopf", text: tagText(tag) + (tageBis(tag) <= 1 ? ", " + TAGE_LANG[d.getDay()] + " " + d.getDate() + "." + (d.getMonth() + 1) + "." : "")})); }
    const eintrag = stand.termine.find(x => x.id === t.id);
    c.append(el("div", {class: "zeile2"}, el("span", {}, el("span", {class: "wann", text: t.zeit || (t.art === "geburtstag" ? "" : "ganztags")}), t.zeit || t.art !== "geburtstag" ? " " : "", t.titel),
      eintrag ? el("button", {class: "weg", "aria-label": "„" + t.titel + "“ löschen", onclick: () => entfernen(stand.termine, eintrag, t.titel)}, ic("x")) : el("span", {class: "rechtsbuendig leise", text: "aus Geburtstagen"})));
  }
  if (stand.kacheln.termine) {
    c.append(el("h2", {text: "Aus einer Kalenderdatei"}),
      el("p", {class: "hinweistext", text: "Eine .ics-Datei (Export aus Google, Outlook, Apple oder einer Vereinsseite) wird nur hier im Browser gelesen. Übernommen wird alles ab heute für die nächsten 13 Monate."}),
      el("div", {class: "knopfreihe"}, el("button", {class: "knopf2", onclick: () => dateiWaehlen(".ics,text/calendar", (inhalt) => {
        const neu = icsLesen(inhalt);
        if (!neu.length) { melde("In der Datei stehen keine kommenden Termine."); return; }
        const vorher = stand.termine.slice(), da = new Set(vorher.map(t => t.datum + "|" + t.zeit + "|" + t.titel));
        const dazu = neu.filter(t => !da.has(t.datum + "|" + t.zeit + "|" + t.titel)).map(t => ({id: neueId(), ...t}));
        aendern(() => stand.termine.push(...dazu));
        melde(dazu.length + " Termine übernommen" + (neu.length > dazu.length ? ", " + (neu.length - dazu.length) + " standen schon drin" : ""), () => { stand.termine = vorher; });
      })}, ic("datei"), "Kalenderdatei laden")));
  }
}

function seiteMuell(c) {
  const art = el("select", {class: "feld", "aria-label": "Müllart"}, stand.arten.map(a => el("option", {value: a.name, text: a.name})));
  const datum = eingabe({type: "date", "aria-label": "Abholtag", value: iso(plusTage(heute(), 1))});
  datum.className = "feld schmal"; datum.style.width = "11em";
  const takt = el("select", {class: "feld", "aria-label": "Wiederholung"},
    [["0", "einmal"], ["7", "jede Woche"], ["14", "alle 2 Wochen"], ["28", "alle 4 Wochen"]].map(([v, t]) => el("option", {value: v, text: t})));
  const dazu = () => {
    if (!stand.arten.length) { melde("Erst unten eine Müllart anlegen."); return; }
    if (!istIso(datum.value) || datum.value < iso(heute())) { datum.focus(); melde("Bitte einen Abholtag ab heute wählen."); return; }
    const schritt = Number(takt.value), tage = [];
    for (let d = ausIso(datum.value); tage.length < (schritt ? 400 : 1) && d <= plusTage(heute(), 366); d = plusTage(d, schritt || 1)) tage.push(iso(d));
    const vorher = stand.muell.slice();
    aendern(() => { for (const t of tage) if (!stand.muell.some(m => m.datum === t && m.art === art.value)) stand.muell.push({id: neueId(), datum: t, art: art.value}); });
    melde(tage.length === 1 ? art.value + " am " + tagText(tage[0]) + " eingetragen" : art.value + ": " + tage.length + " Abholtage bis in einem Jahr eingetragen", () => { stand.muell = vorher; });
  };
  c.append(el("h2", {text: "Neuer Abholtag"}), el("div", {class: "eingabe"}, art, datum, takt, el("button", {class: "knopf2 haupt", onclick: dazu}, ic("plus"), "Eintragen")));
  const tage = muellTage(12);
  c.append(el("h2", {text: "Die nächsten Abholtage"}));
  if (!tage.length) c.append(el("p", {class: "leer", text: "Noch nichts eingetragen. Am schnellsten geht es mit dem Abfuhrkalender Deiner Stadt (unten)."}));
  for (const [d, arten] of tage) {
    c.append(el("div", {class: "tagkopf", text: tagText(d) + (tageBis(d) <= 1 ? ", " + TAGE_LANG[ausIso(d).getDay()] : "")}));
    for (const a of arten) {
      const eintrag = stand.muell.find(m => m.datum === d && m.art === a);
      const punkt = el("span", {class: "tonne"}); punkt.style.background = artFarbe(a);
      c.append(el("div", {class: "zeile2"}, el("span", {}, punkt, a), el("button", {class: "weg", "aria-label": a + " am " + tagText(d) + " löschen", onclick: () => entfernen(stand.muell, eintrag, a + " " + tagText(d))}, ic("x"))));
    }
  }
  c.append(el("h2", {text: "Abfuhrkalender laden"}),
    el("p", {class: "hinweistext", text: "Viele Städte bieten ihren Abfuhrkalender als .ics-Datei zum Herunterladen an. Die Datei wird nur hier gelesen, die Müllarten werden automatisch angelegt."}),
    el("div", {class: "knopfreihe"}, el("button", {class: "knopf2", onclick: () => dateiWaehlen(".ics,text/calendar", (inhalt) => {
      const neu = icsLesen(inhalt);
      if (!neu.length) { melde("In der Datei stehen keine kommenden Abholtage."); return; }
      const vorher = stand.muell.slice(), arten = stand.arten.map(a => ({...a}));
      let zahl = 0;
      aendern(() => {
        for (const t of neu) {
          const name = text(t.titel, 40);
          if (!stand.arten.some(a => a.name === name)) stand.arten.push({name, farbe: farbeRaten(name)});
          if (!stand.muell.some(m => m.datum === t.datum && m.art === name)) { stand.muell.push({id: neueId(), datum: t.datum, art: name}); zahl++; }
        }
      });
      melde(zahl + " Abholtage übernommen", () => { stand.muell = vorher; stand.arten = arten; });
    })}, ic("datei"), "Kalenderdatei laden")));
  c.append(el("h2", {text: "Müllarten"}));
  for (const a of stand.arten) {
    const punkt = el("span", {class: "tonne"}); punkt.style.background = FARBEN[a.farbe];
    const farbe = el("select", {class: "feld schmal", "aria-label": "Farbe für " + a.name}, Object.keys(FARBEN).map(f => el("option", {value: f, text: FARBNAMEN[f], selected: f === a.farbe})));
    farbe.addEventListener("change", () => aendern(() => { a.farbe = farbe.value; }));
    c.append(el("div", {class: "zeile2"}, el("span", {}, punkt, a.name), el("span", {class: "knopfreihe"}, farbe,
      el("button", {class: "weg", "aria-label": "Müllart " + a.name + " löschen", onclick: () => {
        const vorherA = stand.arten.slice(), vorherM = stand.muell.slice();
        aendern(() => { stand.arten = stand.arten.filter(x => x !== a); stand.muell = stand.muell.filter(m => m.art !== a.name); });
        melde("Müllart „" + a.name + "“ mit ihren Abholtagen entfernt", () => { stand.arten = vorherA; stand.muell = vorherM; });
      }}, ic("x")))));
  }
  const name = eingabe({placeholder: "Neue Müllart, z. B. Glas", "aria-label": "Neue Müllart", maxlength: 40});
  const neu = () => { const n = text(name.value, 40); if (!n) { name.focus(); return; } if (stand.arten.some(a => a.name === n)) { melde("„" + n + "“ gibt es schon."); return; } aendern(() => stand.arten.push({name: n, farbe: farbeRaten(n)})); };
  name.addEventListener("keydown", (e) => { if (e.key === "Enter") neu(); });
  c.append(el("div", {class: "eingabe"}, name, el("button", {class: "knopf2", onclick: neu}, ic("plus"), "Anlegen")));
}

function seiteErinnerungen(c) {
  const titel = eingabe({placeholder: "Woran erinnern?", "aria-label": "Woran erinnern?", maxlength: 80});
  const zeit = eingabe({type: "time", "aria-label": "Uhrzeit", value: "09:00"}); zeit.className = "feld schmal";
  let art = "einmal", tage = new Set();
  const datum = eingabe({type: "date", "aria-label": "Tag", value: iso(heute())}); datum.className = "feld schmal"; datum.style.width = "11em";
  const monatstag = eingabe({type: "number", min: "1", max: "31", value: String(new Date().getDate()), "aria-label": "Tag im Monat"}); monatstag.className = "feld schmal";
  const zusatz = el("div", {class: "eingabe"});
  const wochentage = el("div", {class: "wahl", role: "group", "aria-label": "Wochentage"},
    [1, 2, 3, 4, 5, 6, 7].map(n => { const b = el("button", {text: TAGE[n % 7], "aria-pressed": "false"}); b.addEventListener("click", () => { tage.has(n) ? tage.delete(n) : tage.add(n); b.setAttribute("aria-pressed", String(tage.has(n))); }); return b; }));
  const zeigeZusatz = () => zusatz.replaceChildren(...(art === "einmal" ? [datum] : art === "woche" ? [wochentage] : [el("span", {class: "leise", text: "am"}), monatstag, el("span", {class: "leise", text: ". jedes Monats"})]));
  const artWahl = el("div", {class: "wahl", role: "group", "aria-label": "Wie oft?"},
    [["einmal", "Einmal"], ["woche", "An Wochentagen"], ["monat", "Jeden Monat"]].map(([w, t]) => {
      const b = el("button", {text: t, "aria-pressed": String(w === art)});
      b.addEventListener("click", () => { art = w; [...artWahl.children].forEach(x => x.setAttribute("aria-pressed", String(x === b))); zeigeZusatz(); });
      return b;
    }));
  zeigeZusatz();
  const dazu = () => {
    const t = text(titel.value, 80);
    if (!t) { titel.focus(); melde("Bitte eintragen, woran erinnert werden soll."); return; }
    if (!istZeit(zeit.value)) { zeit.focus(); melde("Bitte eine Uhrzeit wählen."); return; }
    const r = {id: neueId(), titel: t, zeit: zeit.value, art, datum: art === "einmal" ? datum.value : null,
      tage: [...tage].sort().join(""), monatstag: Math.min(31, Math.max(1, parseInt(monatstag.value, 10) || 1)), aktiv: true};
    if (art === "einmal" && !istIso(r.datum)) { melde("Bitte einen Tag wählen."); return; }
    if (art === "woche" && !r.tage) { melde("Bitte mindestens einen Wochentag antippen."); return; }
    r.naechste = naechsteZeit(r, Date.now());
    if (art === "einmal" && r.naechste <= Date.now()) { melde("Dieser Zeitpunkt ist schon vorbei."); return; }
    aendern(() => stand.erinnerungen.push(r));
    melde("Eingetragen: " + regelText(r));
  };
  c.append(el("h2", {text: "Neue Erinnerung"}), el("div", {class: "eingabe"}, titel, zeit), artWahl, zusatz,
    el("div", {class: "knopfreihe"}, el("button", {class: "knopf2 haupt", onclick: dazu}, ic("plus"), "Eintragen")));
  const aktiv = stand.erinnerungen.filter(r => r.aktiv).sort((a, b) => a.naechste - b.naechste), alt = stand.erinnerungen.filter(r => !r.aktiv);
  c.append(el("h2", {text: "Geplant"}));
  if (!aktiv.length) c.append(el("p", {class: "leer", text: "Keine Erinnerungen geplant."}));
  for (const r of aktiv) c.append(el("div", {class: "zeile2"}, el("span", {}, r.titel, el("br"), el("span", {class: "wann", text: regelText(r) + (r.art !== "einmal" && r.naechste < Infinity ? ", nächste " + tagText(iso(new Date(r.naechste))) : "")})),
    el("button", {class: "weg", "aria-label": "Erinnerung „" + r.titel + "“ löschen", onclick: () => entfernen(stand.erinnerungen, r, r.titel)}, ic("x"))));
  if (alt.length) {
    c.append(el("h2", {text: "Erledigt"}));
    for (const r of alt) c.append(el("div", {class: "zeile2"}, el("span", {class: "leise", text: r.titel}), el("button", {class: "weg", "aria-label": "„" + r.titel + "“ löschen", onclick: () => entfernen(stand.erinnerungen, r, r.titel)}, ic("x"))));
  }
  c.append(el("h2", {text: "Ton"}), el("p", {class: "hinweistext", text: "Fällige Erinnerungen ploppen groß auf und klingen alle 30 Sekunden, bis jemand Erledigt oder Später tippt. Browser erlauben Ton erst nach dem ersten Tippen auf die Seite."}),
    el("div", {class: "knopfreihe"}, el("button", {class: "knopf2", onclick: () => { const k = tonKontext(); if (k) k.resume().then(() => ernTon()); }}, ic("glocke"), "Ton testen")));
}

function seiteNummern(c) {
  if (!stand.nummern.length) c.append(el("p", {class: "leer", text: "Keine Nummern eingetragen."}));
  for (const n of stand.nummern) c.append(el("div", {class: "zeile2"}, el("span", {}, el("span", {text: n.name}), el("br"), el("a", {href: "tel:" + n.nummer.replace(/[^\d+]/g, ""), class: "gross", text: n.nummer})),
    el("button", {class: "weg", "aria-label": n.name + " löschen", onclick: () => entfernen(stand.nummern, n, n.name)}, ic("x"))));
  const name = eingabe({placeholder: "Wer?", "aria-label": "Name", maxlength: 80}), nummer = eingabe({placeholder: "Nummer", type: "tel", "aria-label": "Nummer", maxlength: 40});
  const dazu = () => {
    const a = text(name.value, 80), b = text(nummer.value, 40);
    if (!a) { name.focus(); return; }
    if (!/\d/.test(b)) { nummer.focus(); melde("Bitte eine Nummer eintragen."); return; }
    aendern(() => stand.nummern.push({id: neueId(), name: a, nummer: b}));
  };
  nummer.addEventListener("keydown", (e) => { if (e.key === "Enter") dazu(); });
  c.append(el("h2", {text: "Neue Nummer"}), el("div", {class: "eingabe"}, name, nummer, el("button", {class: "knopf2 haupt", onclick: dazu}, ic("plus"), "Eintragen")),
    el("p", {class: "hinweistext", text: "Für den Ernstfall gut: Hausarzt, Kinderarzt, Giftnotruf Deines Bundeslandes, Nachbarn, Hausverwaltung."}));
}

function seiteWetter(c) {
  const w = wetter && wetter.daten;
  if (!stand.ort && !beispiel) { c.append(el("p", {class: "leer", text: "Noch kein Ort gewählt."}), el("button", {class: "knopf2 haupt", onclick: () => oeffne("einstellungen", "ort")}, ic("ort"), "Ort wählen")); return; }
  if (!w) { c.append(el("p", {class: "leer", text: wetter && wetter.fehler ? "Das Wetter ist gerade nicht erreichbar. Neuer Versuch alle 5 Minuten." : "Wird geladen …"}), el("button", {class: "knopf2", onclick: () => wetterLaden(true)}, "Jetzt neu laden")); return; }
  const cur = w.current;
  c.append(el("div", {class: "zeile2"}, el("span", {class: "gross"}, ic(wetterIcon(cur.weather_code)), " " + Math.round(cur.temperature_2m) + "° " + WETTER_TEXT(cur.weather_code)),
    el("span", {class: "leise", text: "gefühlt " + Math.round(cur.apparent_temperature) + "°"})));
  const jetzt = new Date(), schl = iso(jetzt) + "T" + zwei(jetzt.getHours()) + ":00";
  const ab = Math.max(0, w.hourly.time.indexOf(schl));
  c.append(el("h2", {text: "Regenrisiko in den nächsten 12 Stunden"}));
  c.append(el("div", {class: "saeulen", role: "img", "aria-label": "Regenwahrscheinlichkeit je Stunde"}, w.hourly.time.slice(ab, ab + 12).map((t, i) => {
    const p = w.hourly.precipitation_probability[ab + i] || 0, balken = el("i");
    balken.style.height = Math.max(2, p) + "%";
    return el("div", {class: "saeule"}, el("span", {class: "proz", text: p + " %"}), balken, el("span", {text: t.slice(11, 13) + " Uhr"}));
  })));
  c.append(el("h2", {text: "Die nächsten 7 Tage"}), el("div", {class: "tage7"}, w.daily.time.map((t, i) => el("div", {},
    el("small", {text: i === 0 ? "Heute" : TAGE[ausIso(t).getDay()]}), ic(wetterIcon(w.daily.weather_code[i])),
    Math.round(w.daily.temperature_2m_max[i]) + "°", el("small", {text: Math.round(w.daily.temperature_2m_min[i]) + "° · " + w.daily.precipitation_probability_max[i] + " %"})))));
  c.append(el("p", {class: "quelle"}, beispiel ? "Beispielwerte, nicht echt. " : "Stand " + uhrzeit(wetter.zeit) + (wetter.fehler ? " (gerade nicht erreichbar). " : ". "),
    "Wetterdaten: ", el("a", {href: "https://open-meteo.com/", rel: "noreferrer", target: "_blank", text: "Open-Meteo.com"}), " (CC BY 4.0)"));
}

function schalter(name, an, beschreibung, wechsel) {
  const b = el("button", {class: "schalterzeile", role: "switch", "aria-checked": String(an)},
    el("span", {class: "was"}, name, beschreibung ? el("small", {text: beschreibung}) : null), el("span", {class: "schalter"}));
  b.addEventListener("click", () => { const neu = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", String(neu)); wechsel(neu); });
  return b;
}
function ortWahl(c, nachWahl) {
  const feld = eingabe({id: "ortSuche", placeholder: "Ort oder Postleitzahl", "aria-label": "Ort suchen", maxlength: 80});
  const treffer = el("div", {"aria-live": "polite"});
  const suchen = async () => {
    const n = text(feld.value, 80);
    if (n.length < 2) { feld.focus(); melde("Bitte mindestens zwei Zeichen eingeben."); return; }
    if (beispiel) { melde("Im Beispiel wird nichts gesucht. Erst das Beispiel beenden."); return; }
    treffer.replaceChildren(el("p", {class: "leise", text: "Suche …"}));
    try {
      const orte = await orteSuchen(n);
      treffer.replaceChildren(...(orte.length ? orte.map(o => el("button", {class: "treffer", onclick: () => {
        aendern(() => { stand.ort = {name: o.name, lat: o.lat, lon: o.lon}; stand.kacheln.wetter = true; wetter = null; });
        wetterLaden(true);
        melde("Ort gewählt: " + o.name);
        if (nachWahl) nachWahl();
      }}, o.name, " ", el("small", {text: o.zusatz}))) : [el("p", {class: "leer", text: "Kein Ort gefunden. Anders schreiben oder die Postleitzahl versuchen."})]));
    } catch (e) { treffer.replaceChildren(el("p", {class: "leer", text: "Die Suche ging nicht: keine Verbindung zu Open-Meteo."})); }
  };
  feld.addEventListener("keydown", (e) => { if (e.key === "Enter") suchen(); });
  c.append(el("div", {class: "eingabe"}, feld, el("button", {class: "knopf2 haupt", onclick: suchen}, "Suchen")), treffer,
    el("p", {class: "hinweistext", text: "Nur der Ortsname geht an den Wetterdienst Open-Meteo, erst beim Tippen auf Suchen."}));
}

function seiteEinstellungen(c) {
  c.append(el("h2", {text: "Was das Tablet zeigt"}));
  for (const [k, name, besch] of KACHELN) c.append(schalter(name, stand.kacheln[k], besch, (an) => aendern(() => { stand.kacheln[k] = an; if (k === "wetter" && an) wetterLaden(true); })));
  c.append(el("h2", {text: "Wetterort"}), el("p", {}, stand.ort ? el("span", {}, ic("ort"), " " + stand.ort.name) : el("span", {class: "leise", text: "Kein Ort gewählt, es wird nichts abgefragt."})));
  ortWahl(c);
  if (stand.ort) c.append(el("div", {class: "knopfreihe"}, el("button", {class: "knopf2", onclick: () => { aendern(() => { stand.ort = null; wetter = null; }); localStorage.removeItem(WETTER_SCHLUESSEL); melde("Ort entfernt, es wird kein Wetter mehr abgefragt."); }}, "Ort entfernen")));
  c.append(el("h2", {text: "Nachtruhe"}),
    schalter("Nachtruhe", stand.nacht.an, "Nachts nur eine gedimmte Uhr. Einmal tippen weckt das Tablet für eine Minute.", (an) => { aendern(() => { stand.nacht.an = an; }); von.disabled = bis.disabled = !an; }));
  const von = eingabe({type: "time", value: stand.nacht.von, "aria-label": "Nachtruhe ab"}), bis = eingabe({type: "time", value: stand.nacht.bis, "aria-label": "Nachtruhe bis"});
  von.className = bis.className = "feld schmal";
  von.disabled = bis.disabled = !stand.nacht.an;
  von.addEventListener("change", () => { if (istZeit(von.value)) aendern(() => { stand.nacht.von = von.value; }); });
  bis.addEventListener("change", () => { if (istZeit(bis.value)) aendern(() => { stand.nacht.bis = bis.value; }); });
  c.append(el("div", {class: "eingabe"}, el("span", {class: "leise", text: "von"}), von, el("span", {class: "leise", text: "bis"}), bis));
  c.append(el("h2", {text: "Bedienung"}),
    schalter("Nach einer Minute zurück zur Startseite", stand.zurueck, "Damit das Tablet nicht auf einer Unterseite stehen bleibt.", (an) => aendern(() => { stand.zurueck = an; })));
  if (stand.kacheln.anlaesse) {
    c.append(el("h2", {text: "Geburtstage"}));
    const sortiert = stand.geburtstage.map(g => [g, geburtstagNaechster(g)]).sort((a, b) => a[1].datum.localeCompare(b[1].datum));
    if (!sortiert.length) c.append(el("p", {class: "leer", text: "Noch keine Geburtstage."}));
    for (const [g, n] of sortiert) {
      const [m, t] = g.datum.split("-").map(Number);
      c.append(el("div", {class: "zeile2"}, el("span", {}, g.name, " ", el("span", {class: "wann", text: t + "." + m + "." + (g.jahr ? g.jahr : "") + ", " + (tageBis(n.datum) === 0 ? "heute" : "in " + tageBis(n.datum) + " Tagen")})),
        el("button", {class: "weg", "aria-label": "Geburtstag " + g.name + " löschen", onclick: () => entfernen(stand.geburtstage, g, g.name)}, ic("x"))));
    }
    const name = eingabe({placeholder: "Name", "aria-label": "Name", maxlength: 60}), tag = eingabe({type: "date", "aria-label": "Geburtstag"});
    tag.className = "feld schmal"; tag.style.width = "11em";
    const mitJahr = el("label", {class: "leise"}, el("input", {type: "checkbox", checked: true}), " mit Jahr (zeigt das Alter)");
    c.append(el("div", {class: "eingabe"}, name, tag, el("button", {class: "knopf2 haupt", onclick: () => {
      const n = text(name.value, 60);
      if (!n) { name.focus(); return; }
      if (!istIso(tag.value)) { tag.focus(); melde("Bitte das Datum wählen."); return; }
      const jahr = Number(tag.value.slice(0, 4));
      aendern(() => stand.geburtstage.push({id: neueId(), name: n, datum: tag.value.slice(5), jahr: mitJahr.firstChild.checked && jahr < heute().getFullYear() && jahr > 1900 ? jahr : null}));
    }}, ic("plus"), "Eintragen")), mitJahr);
  }
  c.append(el("h2", {text: "Sicherung"}),
    el("p", {class: "hinweistext", text: "Alles liegt nur in diesem Browser. Wer die Browserdaten löscht, löscht auch das Tablet. Eine Sicherung ist eine Datei, mit der Du alles hier oder auf einem anderen Gerät zurückholst."}),
    el("div", {class: "knopfreihe"},
      el("button", {class: "knopf2", onclick: sicherungSpeichern}, ic("datei"), "Sicherung speichern"),
      el("button", {class: "knopf2", onclick: sicherungLaden}, "Sicherung laden"),
      el("button", {class: "knopf2", onclick: beispielStarten}, "Beispiel ansehen")));
  c.append(el("h2", {text: "Neu anfangen"}), el("div", {class: "knopfreihe"},
    el("button", {class: "knopf2", onclick: () => oeffne("einrichtung", 1)}, "Einrichtung noch einmal"),
    bestaetigen(el("button", {class: "knopf2 gefahr", type: "button"}, "Alles löschen"), "Wirklich alles löschen? Nochmal tippen", () => {
      if (beispiel) { melde("Im Beispiel gibt es nichts zu löschen."); return; }
      localStorage.removeItem(SCHLUESSEL); localStorage.removeItem(WETTER_SCHLUESSEL);
      stand = leer(); wetter = null; oeffne("einrichtung", 0);
    })));
  c.append(el("h2", {text: "Über"}), el("p", {class: "hinweistext"}, "Wandtablet offen, Version 1. Speichert nichts außerhalb dieses Browsers, kein Konto, keine Werbung, kein Tracking. Verbindungen nach außen nur zu Open-Meteo und nur mit gewähltem Wetterort. Open Source unter MIT-Lizenz, von Jonas Hallmann."));
}

function sicherungSpeichern() {
  const daten = beispiel ? null : speichern();
  if (!daten) { melde("Im Beispiel gibt es nichts zu sichern."); return; }
  const url = URL.createObjectURL(new Blob([JSON.stringify(daten, null, 2)], {type: "application/json"}));
  const a = el("a", {href: url, download: "wandtablet-sicherung-" + iso(new Date()) + ".json"});
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  melde("Sicherung gespeichert (Ordner Downloads).");
}
function sicherungLaden() {
  dateiWaehlen(".json,application/json", (inhalt) => {
    let neu;
    try { neu = pruefen(JSON.parse(inhalt)); } catch (e) { melde(e instanceof SyntaxError ? "Die Datei ist keine lesbare Sicherung." : e.message); return; }
    if (beispiel) beispielEnde(true);
    const vorher = stand;
    neu.eingerichtet = true;
    stand = neu; wetter = null; speichern();
    zu(); wetterLaden(true);
    melde("Sicherung geladen", () => { stand = vorher; wetter = null; wetterLaden(true); });
  });
}

// ---------------------------------------------------------------- Beispiel und Einrichtung
let vorBeispiel = null;
function beispielStarten() {
  if (!beispiel) vorBeispiel = {stand, wetter};
  beispiel = true;
  stand = pruefen(BEISPIEL);
  wetter = beispielWetter();
  $("beispielband").hidden = false; document.body.classList.add("band");
  ernZu();
  if (!$("ebene").hidden) { seite = null; $("ebene").hidden = true; }
  zeichneStart(); uhr();
}
function beispielEnde(still) {
  if (!beispiel) return;
  beispiel = false;
  stand = vorBeispiel ? vorBeispiel.stand : laden();
  wetter = vorBeispiel ? vorBeispiel.wetter : null;
  vorBeispiel = null;
  $("beispielband").hidden = true; document.body.classList.remove("band");
  ernZu();
  if (still) return;
  if (!$("ebene").hidden) zu();
  if (!stand.eingerichtet) oeffne("einrichtung", 0); else { zeichneStart(); uhr(); }
}

function seiteEinrichtung(c, schritt) {
  schritt = schritt || 0;
  const zeigWetter = stand.kacheln.wetter, gesamt = zeigWetter ? 3 : 2;
  const weiter = (n) => () => { seiteArg = n; zeichneSeite(); $("ebeneInhalt").scrollTop = 0; };
  const fertig = () => {
    if (stand.kacheln.wetter && !stand.ort) stand.kacheln.wetter = false;
    stand.eingerichtet = true; speichern();
    if (history.state && history.state.ebene) { seite = null; history.back(); } else zu();
  };
  if (schritt === 0) {
    c.append(el("div", {class: "einr-text"},
      el("p", {class: "gross", text: "Willkommen"}),
      el("p", {text: "Ein Wandtablet für Uhr, Termine, Müllabfuhr, Listen und Erinnerungen. Groß lesbar aus ein paar Metern, mit einem Finger zu bedienen."}),
      el("p", {class: "leise", text: "Alles bleibt in diesem Browser. Kein Konto, keine Cloud. Das Einrichten dauert eine Minute."})),
      el("div", {class: "knopfreihe"},
        el("button", {class: "knopf2 haupt", id: "einrLos", onclick: weiter(1)}, "Einrichten"),
        el("button", {class: "knopf2", onclick: beispielStarten}, "Erst ein Beispiel ansehen")),
      el("button", {class: "textlink", onclick: sicherungLaden}, "Umzug? Sicherung laden"));
    if (kaputt) c.append(el("p", {class: "hinweistext", text: "Der alte Speicherstand war beschädigt. Er liegt unverändert unter „" + SCHLUESSEL + ".kaputt“ im Browser-Speicher."}));
    if (feinZeiger()) setTimeout(() => { const b = $("einrLos"); if (b) b.focus(); }, 30);
    return;
  }
  c.append(el("div", {class: "schritt", text: "Schritt " + Math.min(schritt, gesamt) + " von " + gesamt}));
  if (schritt === 1) {
    c.append(el("p", {class: "gross", text: "Was soll das Tablet zeigen?"}), el("p", {class: "hinweistext", text: "Lässt sich jederzeit in den Einstellungen ändern."}));
    for (const [k, name, besch] of KACHELN) c.append(schalter(name, stand.kacheln[k], besch, (an) => { stand.kacheln[k] = an; }));
    c.append(el("div", {class: "knopfreihe"}, el("button", {class: "knopf2", onclick: weiter(0)}, "Zurück"),
      el("button", {class: "knopf2 haupt", onclick: () => weiter(stand.kacheln.wetter ? 2 : 3)()}, "Weiter")));
  } else if (schritt === 2) {
    c.append(el("p", {class: "gross", text: "Wetter für welchen Ort?"}));
    if (stand.ort) c.append(el("p", {}, ic("ort"), " Gewählt: " + stand.ort.name));
    ortWahl(c, weiter(3));
    c.append(el("div", {class: "knopfreihe"}, el("button", {class: "knopf2", onclick: weiter(1)}, "Zurück"),
      el("button", {class: "knopf2" + (stand.ort ? " haupt" : ""), onclick: weiter(3)}, stand.ort ? "Weiter" : "Ohne Wetter weiter")));
  } else {
    c.append(el("p", {class: "gross", text: "Nachtruhe"}),
      el("p", {class: "hinweistext", text: "Nachts zeigt das Tablet nur eine gedimmte Uhr. Das schont den Bildschirm und stört nicht beim Schlafen."}),
      schalter("Nachtruhe", stand.nacht.an, null, (an) => { stand.nacht.an = an; von.disabled = bis.disabled = !an; }));
    const von = eingabe({type: "time", value: stand.nacht.von, "aria-label": "Nachtruhe ab"}), bis = eingabe({type: "time", value: stand.nacht.bis, "aria-label": "Nachtruhe bis"});
    von.className = bis.className = "feld schmal";
    von.disabled = bis.disabled = !stand.nacht.an;
    von.addEventListener("change", () => { if (istZeit(von.value)) stand.nacht.von = von.value; });
    bis.addEventListener("change", () => { if (istZeit(bis.value)) stand.nacht.bis = bis.value; });
    c.append(el("div", {class: "eingabe"}, el("span", {class: "leise", text: "von"}), von, el("span", {class: "leise", text: "bis"}), bis));
    c.append(el("div", {class: "knopfreihe"}, el("button", {class: "knopf2", onclick: weiter(stand.kacheln.wetter ? 2 : 1)}, "Zurück"),
      el("button", {class: "knopf2 haupt", id: "einrFertig", onclick: fertig}, ic("haken"), "Fertig")));
  }
}

// ---------------------------------------------------------------- Takt, Schutz vor Einbrennen, Bedienung
function verschieben() {
  const d = new Date(), b = $("buehne");
  const hoch = matchMedia("(max-aspect-ratio: 1/1)").matches;
  const x = Math.round((Math.random() * 2 - 1) * (hoch ? 6 : 16)), y = Math.round((Math.random() * 2 - 1) * (hoch ? 6 : 12));
  b.style.transform = "translate(" + x + "px," + y + "px)";
  const tagNr = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
  b.classList.toggle("gespiegelt", !hoch && tagNr % 2 === 1 && $("kacheln").childElementCount > 0);
  const k = $("ernKarte");
  if (k) k.style.transform = "translate(" + Math.round(x / 2) + "px," + Math.round(y / 2) + "px)";
}
let letzteMinute = -1, letzterTag = "";
function takt() {
  const d = new Date();
  if (d.getMinutes() !== letzteMinute) {
    letzteMinute = d.getMinutes();
    if (iso(d) !== letzterTag) { letzterTag = iso(d); aufraeumen(); if (!beispiel) speichern(); }
    uhr(); verschieben(); zeichneStart();
    if (seite && seite !== "einrichtung" && stand.zurueck && Date.now() - zuletzt > 60000) {
      const f = document.activeElement;
      if (!(f && f.tagName === "INPUT" && f.type !== "checkbox" && f.value && f.closest("#ebene") && Date.now() - zuletzt < 300000)) schliessen();
    }
  }
  erinnerungPruefen();
}
document.addEventListener("pointerdown", () => { zuletzt = Date.now(); const k = tonKontext(); if (k && k.state === "suspended") k.resume(); }, true);
document.addEventListener("keydown", (e) => { zuletzt = Date.now(); if (e.key === "Escape" && !$("ebene").hidden && $("ernAuf").hidden) schliessen(); }, true);
document.addEventListener("click", (e) => {
  // Nachts weckt der erste Tipp nur, ohne etwas auszulösen.
  if (document.body.classList.contains("nacht") && $("ernAuf").hidden) {
    e.preventDefault(); e.stopPropagation();
    wachBis = Date.now() + 60000; uhr();
    setTimeout(uhr, 60500);
  }
}, true);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { letzteMinute = -1; takt(); wetterLaden(false); } });

function start() {
  stand = laden();
  try { const w = JSON.parse(localStorage.getItem(WETTER_SCHLUESSEL) || "null"); if (w && w.daten && w.ort === ortSchluessel()) wetter = w; } catch (e) { /* egal */ }
  aufraeumen();
  $("ebeneZu").addEventListener("click", schliessen);
  $("zahnrad").addEventListener("click", () => oeffne("einstellungen"));
  $("beispielEnde").addEventListener("click", () => beispielEnde(false));
  const frage = new URLSearchParams(location.search);
  if (frage.has("beispiel")) beispielStarten();
  takt();
  setInterval(takt, 5000);
  setInterval(() => wetterLaden(false), 5 * 60000);
  wetterLaden(false);
  if (!stand.eingerichtet && !beispiel) oeffne("einrichtung", 0);
}
start();
