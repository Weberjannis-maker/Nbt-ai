# NBT AI

NBT AI ist eine Plattform, mit der Creator **Roblox-Games, Websites, Fotos und Videos mit KI** erstellen können.

Diese Version wurde direkt als Code geschrieben und liegt auf GitHub, damit sie jederzeit im Chat mit Muse geändert werden kann – ohne Bolt, Lovable oder einen anderen KI-Website-Builder.

## Starten

Einfach `index.html` im Browser öffnen. Es ist keine Installation nötig.

Alternativ mit einem kleinen lokalen Server:

```bash
python3 -m http.server 8000
```

Dann im Browser `http://localhost:8000` öffnen.

## Funktionen

- **Login zuerst wie bei Claude.ai:** Ohne Anmeldung sieht man nur die Login-/Registrierungsseite.
- **Registrierung nur mit Name und Passwort:** Keine E-Mail und keine E-Mail-Bestätigung.
- **10 Start-Credits** für neue Accounts.
- **Modernes dunkles Dashboard** mit Sidebar:
  - Start
  - Erstellen
  - Projekte
  - Credits & Quests
  - Konto
- **Werkzeuge und Kosten:**
  - Roblox-Game: 5 Credits
  - Website: 4 Credits
  - Foto: 2 Credits
  - Video: 6 Credits
- **Rollen:** Owner, Admin und User.
  - Der erste registrierte Account wird Owner.
  - Nur der Owner kann Accounts löschen und Rollen ändern.
  - Admins können Accounts maximal 10 Tage sperren.
- **Tägliche Quests** mit Credit-Belohnungen.
- **Adventskalender** mit 24 Türchen.
- **Follower-Ziel: 500.**
- **Preise:**
  - Starter: 0 €
  - Creator: 9,99 €/Monat mit 500 Credits
  - Studio: 29,99 €/Monat mit 2.000 Credits
- **Datenschutzerklärung** direkt auf der Seite, Kontakt: nobert.nasenfloete@proton.me
- **Keine In-Game-Shops für echtes Geld.** Pakete sind nur Plattform-Credits für NBT AI.

## Daten

Diese Version speichert Accounts, Projekte, Credits, Quests und Adventstürchen lokal im Browser (`localStorage`). Dadurch funktioniert sie ohne Server und ohne Datenbank.

Wichtig: Weil die Daten lokal im Browser liegen, sind sie nicht automatisch auf allen Geräten gleich und nicht für viele echte Nutzer im Internet geeignet. Für einen echten öffentlichen Start kann später eine Datenbank und ein KI-Anbieter angeschlossen werden.

## Ändern mit Muse

Sag Muse im Chat einfach, was geändert werden soll, zum Beispiel:

- „Ändere das Design von NBT AI auf GitHub.“
- „Füge bei NBT AI einen neuen Bereich hinzu.“
- „Ändere die Credit-Kosten bei NBT AI.“

Muse ändert dann den Code in diesem Repository.

## Dateien

- `index.html` – die komplette NBT-AI-App (Design, Logik und deutsche Oberfläche in einer Datei)
- `README.md` – diese Erklärung
