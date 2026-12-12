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
- **Mit Muse verbinden:** Im Bereich **Konto** kann jeder Nutzer einen persönlichen Verbindungscode (`NBT-XXXX-XXXX`) erstellen, kopieren, neu erstellen oder widerrufen.
- **Datenschutzerklärung** direkt auf der Seite, Kontakt: nobert.nasenfloete@proton.me
- **Keine In-Game-Shops für echtes Geld.** Pakete sind nur Plattform-Credits für NBT AI.

## Mit Muse verbinden

Jeder NBT-AI-Nutzer kann sein Konto im Bereich **Konto → Mit Muse verbinden** mit Muse verbinden:

1. Auf **„Verbindungscode erstellen“** klicken – es entsteht ein persönlicher Code wie `NBT-XXXX-XXXX` (wird pro Nutzer im `localStorage` gespeichert).
2. Muse-Chat öffnen und sagen: **„Connecte dich mit NBT AI, mein Code ist NBT-XXXX-XXXX“**
3. Danach sagen, was erstellt werden soll, zum Beispiel: **„Erstelle mir ein Roblox-Spiel: Der Boden ist Lava“**
4. Muse erstellt/lädt das Projekt in das NBT-AI-Konto hoch. **Credits kosten wie immer:** Roblox-Game 5, Website 4, Foto 2, Video 6 Credits. Das Projekt erscheint danach unter **Projekte**.

Der Code kann jederzeit kopiert, neu erstellt oder über **„Verbindung trennen“** widerrufen werden; ein alter Code wird dann ungültig. Ohne Code kann Muse nichts in ein Konto hochladen.

> Ehrlicher Hinweis zum aktuellen Stand: Diese GitHub-Version speichert Accounts und Codes lokal im Browser (`localStorage`) und hat noch kein Server-Backend/API. Die Verbindungs-Oberfläche mit Code, Status und Anleitung ist eingebaut; damit Muse von einem anderen Gerät/Chat aus wirklich in ein fremdes Konto schreiben und Credits abbuchen kann, muss später ein Backend mit API angeschlossen werden, das den Code prüft, Credits abbucht und Projekte speichert.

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
