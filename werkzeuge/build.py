#!/usr/bin/env python3
"""Baut eine Version des Wandtablets: python werkzeuge/build.py v1

Ergebnis im Ordner <version>/: index.html (alles eingebettet), beispiel.json, LICENSE,
wandtablet-<version>.zip (diese drei Dateien, so entpackt laeuft das Tablet), pruefsummen.txt.
Dazu die Versionsuebersicht index.html im Wurzelordner.
Die Content-Security-Policy erlaubt nur das eingebettete Skript und den Stil (per SHA-256) und als einzige
Verbindung Open-Meteo (Wetter und Ortssuche). Alles andere blockiert der Browser.
Eine freigegebene Version (Datei <version>/.freigegeben) wird nie neu gebaut: veroeffentlichte Links bleiben stabil.
"""
import base64
import hashlib
import html
import io
import json
import os
import re
import sys
import tempfile
import zipfile
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
SRC = WURZEL / "src"
VERBINDUNGEN = "https://api.open-meteo.com https://geocoding-api.open-meteo.com"


def sha(text):
    return "'sha256-" + base64.b64encode(hashlib.sha256(text.encode("utf-8")).digest()).decode() + "'"


def csp(js, css, verbinden="'none'"):
    teile = ["default-src 'none'", "style-src " + sha(css), "img-src data:", "connect-src " + verbinden,
             "form-action 'none'", "base-uri 'none'", "object-src 'none'"]
    if js:
        teile.insert(1, "script-src " + sha(js))
    return "; ".join(teile)


def atomar(pfad, inhalt):
    pfad.parent.mkdir(parents=True, exist_ok=True)
    daten = inhalt.encode("utf-8") if isinstance(inhalt, str) else inhalt
    fd, tmp = tempfile.mkstemp(prefix="." + pfad.name + ".", dir=str(pfad.parent))
    with os.fdopen(fd, "wb") as f:
        f.write(daten)
    os.replace(tmp, pfad)


def paket(dateien, version):
    """ZIP mit festen Zeitstempeln und fester Reihenfolge, damit die Pruefsumme stabil bleibt."""
    puffer = io.BytesIO()
    with zipfile.ZipFile(puffer, "w", zipfile.ZIP_DEFLATED) as z:
        for name in sorted(dateien):
            info = zipfile.ZipInfo("wandtablet-%s/%s" % (version, name), (2026, 11, 26, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, dateien[name].encode("utf-8"))
    return puffer.getvalue()


def seite(css, js, version):
    for verboten, wo in (("</script", js), ("</style", css)):
        if verboten in wo.lower():
            sys.exit("Abbruch: %s im eingebetteten Text" % verboten)
    t = (SRC / "index.html").read_text(encoding="utf-8")
    for platz in ("@@CSP@@", "@@CSS@@", "@@JS@@"):
        if t.count(platz) != 1:
            sys.exit("Abbruch: %s kommt in index.html nicht genau einmal vor" % platz)
    t = t.replace("@@VERSION@@", version).replace("@@CSP@@", csp(js, css, VERBINDUNGEN))
    return t.replace("@@CSS@@", css).replace("@@JS@@", js)


def uebersicht():
    versionen = sorted((p.name for p in WURZEL.iterdir() if p.is_dir() and re.fullmatch(r"v\d+", p.name)),
                       key=lambda v: int(v[1:]), reverse=True)
    css = ("body{margin:0;font:16px/1.5 system-ui,'Segoe UI',Roboto,Arial,sans-serif;background:#0b0b0b;color:#ede6da}"
           "main{max-width:640px;margin:8vh auto;padding:0 16px}a{color:#ffcf94}h1{font-size:28px;margin:0 0 8px}"
           "li{margin:6px 0}.leise{color:#a39b8f;font-size:14px}")
    punkte = "\n".join('<li><a href="%s/">Wandtablet %s</a>%s · <a href="%s/?beispiel">Beispiel ansehen</a></li>'
                       % (v, v, " (neueste)" if i == 0 else "", v) for i, v in enumerate(versionen))
    return ("<!doctype html>\n<html lang=\"de\">\n<head>\n<meta charset=\"utf-8\">\n"
            "<meta http-equiv=\"Content-Security-Policy\" content=\"%s\">\n<meta name=\"referrer\" content=\"no-referrer\">\n"
            "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"color-scheme\" content=\"dark\">\n"
            "<title>Wandtablet</title>\n<style>%s</style>\n</head>\n<body>\n<main>\n<h1>Wandtablet</h1>\n"
            "<p>Uhr, Termine, Müllabfuhr, Listen und Erinnerungen für ein Tablet an der Wand. Ohne Konto, ohne Server, alles bleibt im Browser des Tablets.</p>\n"
            "<p>Jede Version bleibt unter ihrer Adresse stehen. Neue Funktionen kommen als neue Version.</p>\n"
            "<ul>\n%s\n</ul>\n<p class=\"leise\">Von Jonas Hallmann. Open Source unter MIT-Lizenz, ohne Support. <a href=\"https://jonashallmann.de/impressum.html\" rel=\"noreferrer\">Impressum</a></p>\n</main>\n</body>\n</html>\n"
            % (html.escape(csp("", css)), css, punkte))


def main():
    version = sys.argv[1] if len(sys.argv) > 1 else "v1"
    if not re.fullmatch(r"v\d+", version):
        sys.exit("Version wie v1, v2 …")
    ziel = WURZEL / version
    nachtrag = sys.argv[sys.argv.index("--nachtrag") + 1] if "--nachtrag" in sys.argv else None
    if (ziel / ".freigegeben").exists() and not nachtrag:
        sys.exit("%s ist freigegeben und wird nicht mehr verändert. Neue Version bauen (z. B. v%d), oder mit --nachtrag \"Text\" einen Nachtrag vermerken." % (version, int(version[1:]) + 1))
    css = (SRC / "app.css").read_text(encoding="utf-8")
    beispiel = (SRC / "beispiel.json").read_text(encoding="utf-8")
    json.loads(beispiel)
    js = ("const BEISPIEL = " + json.dumps(json.loads(beispiel), ensure_ascii=False).replace("</", "<\\/") + ";\n"
          + (SRC / "app.js").read_text(encoding="utf-8"))
    dateien = {
        "index.html": seite(css, js, version),
        "beispiel.json": beispiel,
        "LICENSE": (WURZEL / "LICENSE").read_text(encoding="utf-8"),
    }
    summen = []
    for name, inhalt in dateien.items():
        atomar(ziel / name, inhalt)
        summen.append("%s  %s" % (hashlib.sha256(inhalt.encode("utf-8")).hexdigest(), name))
    zipname = "wandtablet-%s.zip" % version
    zipdaten = paket(dateien, version)
    atomar(ziel / zipname, zipdaten)
    summen.append("%s  %s" % (hashlib.sha256(zipdaten).hexdigest(), zipname))
    if nachtrag:
        marke = ziel / ".freigegeben"
        alt = marke.read_text(encoding="utf-8") if marke.exists() else ""
        atomar(marke, alt.rstrip("\n") + "\n" + nachtrag + "\n")
    atomar(ziel / "pruefsummen.txt", "\n".join(summen) + "\n")
    atomar(WURZEL / "index.html", uebersicht())
    print("gebaut: %s (index.html %d KB)" % (ziel, (ziel / "index.html").stat().st_size // 1024))


if __name__ == "__main__":
    main()
