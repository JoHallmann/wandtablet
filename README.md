# Wandtablet

Uhr, Termine, Müllabfuhr, Wetter, Einkaufsliste, Aufgaben, Erinnerungen und wichtige Nummern auf einem Tablet an der Wand.
Ohne Konto, ohne Server, ohne Cloud. Alles bleibt im Browser des Tablets.

Eine einzige HTML-Datei. Sie läuft in jedem aktuellen Browser, auch auf einem älteren Tablet, das sonst in der Schublade liegt.

Open Source unter MIT-Lizenz. **Es gibt keinen Support.** Benutzung auf eigene Verantwortung, bitte ab und zu eine Sicherung ziehen.

## Benutzen

1. `v1/index.html` auf dem Tablet öffnen: von einem eigenen Webspace oder aus dem entpackten ZIP `v1/wandtablet-v1.zip`.
2. Die Einrichtung fragt in drei Schritten, was das Tablet zeigen soll (jede Kachel einzeln), den Wetterort (optional) und die Nachtruhe. Alles lässt sich später unter **Einstellungen** ändern.
3. Fertig. Die Startseite zeigt groß die Uhr und daneben nur die gewählten Kacheln.

`v1/?beispiel` zeigt das Tablet mit erfundenen Beispieldaten. Im Beispiel wird nichts gespeichert, **Beispiel beenden** führt zurück.

### Was es kann

| Bereich | Wie |
|---|---|
| Termine | von Hand eintragen oder aus einer `.ics`-Datei laden (Export aus Google, Outlook, Apple, Vereinsseiten). Wiederholungen (täglich, wöchentlich, monatlich, jährlich) werden aufgelöst, übernommen wird alles ab heute für 13 Monate. |
| Müllabfuhr | Abholtage mit Farbe je Tonne, von Hand (auch „alle 2 Wochen“) oder aus dem `.ics`-Abfuhrkalender der Stadt. Am Vortag hebt die Kachel den Termin hervor. |
| Wetter | aktuelle Lage, Tageswerte und Regenrisiko der nächsten 12 Stunden von Open-Meteo, nur wenn ein Ort gewählt ist. |
| Einkauf, Aufgaben | abhaken mit einem Tipp, ein doppelter Eintrag holt den vorhandenen zurück, nach jedem Löschen gibt es Rückgängig. |
| Erinnerungen | einmalig, an gewählten Wochentagen (auch jeden Tag) oder monatlich. Fällige Erinnerungen erscheinen groß mit Ton, bis jemand **Erledigt** oder **Später** (5 Min., 30 Min., 1 Std., Morgen) tippt. |
| Nummern | Notrufe sind vorbelegt, eigene kommen dazu. |
| Anlässe | Geburtstage mit Alter, Feiertage und Adventssonntage als Gruß unter dem Datum. |

### Auf dem Tablet einrichten

* **Vollbild:** In Chrome oder Edge „Zum Startbildschirm hinzufügen“, dann öffnet die Seite ohne Adressleiste. Für einen festen Wandbetrieb eignet sich ein Kiosk-Browser (etwa Fully Kiosk Browser auf Android) oder „Geführter Zugriff“ auf dem iPad.
* **Bildschirm an lassen:** In Android den Bildschirm-Timeout auf das Maximum stellen oder in den Entwickleroptionen „Beim Laden aktiv lassen“ einschalten. Das Tablet hängt dann am Netzteil.
* **Ton:** Browser erlauben Ton erst nach dem ersten Tippen auf die Seite. Nach jedem Neustart des Browsers also einmal auf das Tablet tippen.
* **Hoch oder quer:** beides geht, die Startseite ordnet sich selbst an.

### Bildschirm schonen

* **Nachtruhe** (Standard 23:00 bis 06:00, abschaltbar): nachts nur eine gedimmte Uhr. Der erste Tipp weckt das Tablet für eine Minute und löst noch nichts aus.
* Die Startseite wandert jede Minute um wenige Pixel und tauscht im Querformat einmal am Tag die Seiten, damit sich nichts einbrennt.
* Unterseiten springen nach einer Minute ohne Berührung zurück zur Startseite (abschaltbar).
* Schwarzer Grund, keine reinweißen Flächen: auf AMOLED-Bildschirmen spart das Strom.

## Datenschutz und Sicherheit

* Alles liegt im `localStorage` dieses Browsers. Kein Konto, keine Werbung, keine Statistik, keine Schriften oder Skripte aus dem Netz.
* Die einzige Verbindung nach außen geht zu [Open-Meteo](https://open-meteo.com/), und nur wenn ein Wetterort gewählt ist:
  * Die Ortssuche schickt den eingegebenen Namen erst beim Tippen auf **Suchen**.
  * Danach wird alle 30 Minuten nur der auf zwei Nachkommastellen (etwa einen Kilometer) gerundete Punkt abgefragt, ohne Cookies und ohne Referrer.
* `.ics`-Dateien und Sicherungen werden nur im Browser gelesen, nichts wird hochgeladen.
* Die Content-Security-Policy erlaubt nur das eingebettete Skript und den Stil (über ihre SHA-256-Summe) und als Verbindung nur `api.open-meteo.com` und `geocoding-api.open-meteo.com`. Alles andere blockiert der Browser.
* `pruefsummen.txt` in jeder Version enthält die SHA-256-Summen der ausgelieferten Dateien und des ZIPs.
* **Sicherung speichern** unter Einstellungen legt alles als JSON-Datei ab; **Sicherung laden** holt sie zurück, hier oder auf einem anderen Gerät. Wer die Browserdaten löscht, löscht auch das Tablet.
* Ist der Speicherstand einmal beschädigt, startet das Tablet leer und legt den alten Stand unverändert beiseite (`wandtablet.v1.kaputt`).

Wer die Seite selbst ablegt, kann die CSP zusätzlich als HTTP-Kopfzeile senden, siehe `beispiel.htaccess`.

## Bewusst weggelassen

Geprüft nach den zehn Heuristiken von Jakob Nielsen. Was ein Wandtablet nicht braucht, fehlt mit Absicht:

| Weggelassen | Warum |
|---|---|
| Konto, Abgleich zwischen Geräten | Ein Tablet hängt an einer Wand. Abgleich hieße Server, Konto und Daten außer Haus. Für den Umzug gibt es die Sicherung. |
| Abfahrten von Bus und Bahn, Nachrichten | brauchen je Stadt eigene Schnittstellen oder Schlüssel, oft mit Bedingungen. Das passt nicht zu „nichts verlässt das Gerät“. |
| Kalender-Abo per Adresse | Ein Abo bräuchte eine Verbindung zu einem fremden Server und meist einen Vermittler wegen CORS. Stattdessen `.ics`-Datei laden. |
| Mehrere Profile, Rechte | Alle im Haushalt sehen dasselbe. Wer etwas abhakt, sieht sofort Rückgängig. |
| Löschen-Dialoge | Löschen geht mit einem Tipp, danach erscheint **Rückgängig** (Heuristiken 3 und 5: Fehler auffangen, ohne zu bremsen). Nur **Neu anfangen** verlangt einen zweiten Tipp. |
| Hilfe-Seite | Jede Seite erklärt sich dort, wo es zählt (Heuristik 10). |
| Kleine Schrift, viele Kacheln | Lesbar aus einigen Metern; die Startseite zeigt nur, was gewählt ist (Heuristik 8). |

## Versionen

Jede Version liegt in ihrem eigenen Ordner (`v1/`, später `v2/` …); Links mit Versionsnummer bleiben stabil. Eine freigegebene Version trägt die Datei `.freigegeben`, das Bauskript verweigert dann den Neubau.

## Bauen und testen

```
python werkzeuge/build.py v1          # baut v1/ aus src/ (mit ZIP und Prüfsummen)
node test/browser.js v1 <bildordner>  # Edge oder Chrome headless im Tablet-Format: Klickwege, Nachtruhe, CSP, Netz, Bildschirmfotos
```

Gebraucht werden Python 3.9+, für den Test Node 22 und Edge oder Chrome. Der Test beantwortet die Open-Meteo-Anfragen selbst und meldet jede andere Verbindung als Fehler; er geht also nie ins Netz.

Quellen: `src/app.js` (Oberfläche und Logik), `src/app.css`, `src/index.html`, `src/beispiel.json` (Beispieldaten, Tage relativ zu heute).

## Lizenz

MIT, siehe `LICENSE`. Copyright (c) 2026 Jonas Hallmann.

## Von mir

Gebaut von Jonas Hallmann. Weitere Projekte:

* [BiteLite](https://bitelite.app/): Ernährungstagebuch ohne Kalorienzählen
* [PocketPodium](https://pocketpodium.app/): Reden üben, Füllwörter und Tempo messen
