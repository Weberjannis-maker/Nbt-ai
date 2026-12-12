# NBT AI

NBT AI ist eine Plattform, mit der Creator **Roblox-Games, Websites, Fotos und Videos mit KI** erstellen können.

Diese Version wurde direkt als Code geschrieben und liegt auf GitHub, damit sie jederzeit im Chat mit Muse geändert werden kann – ohne Bolt, Lovable oder einen anderen KI-Website-Builder.

## Starten

Mit Backend (empfohlen): `node server.js` starten und `http://localhost:3000` öffnen.

Ohne Backend geht auch einfach `index.html` im Browser öffnen (Demo-Modus, Daten nur lokal).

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

1. Auf **„Verbindungscode erstellen“** klicken – es entsteht ein persönlicher Code wie `NBT-XXXX-XXXX` (wird auf dem Server nur als Hash gespeichert).
2. Muse-Chat öffnen und sagen: **„Connecte dich mit NBT AI, mein Code ist NBT-XXXX-XXXX“**
3. Danach sagen, was erstellt werden soll, zum Beispiel: **„Erstelle mir ein Roblox-Spiel: Der Boden ist Lava“**
4. Muse erstellt/lädt das Projekt in das NBT-AI-Konto hoch. **Credits kosten wie immer:** Roblox-Game 5, Website 4, Foto 2, Video 6 Credits. Das Projekt erscheint danach unter **Projekte**.

Der Code kann jederzeit kopiert, neu erstellt oder über **„Verbindung trennen“** widerrufen werden; ein alter Code wird dann ungültig. Ohne Code kann Muse nichts in ein Konto hochladen.

## Backend (echt, mit Muse-Verbindung)

`server.js` ist ein Node.js-Backend ohne Zusatz-Pakete. Starten:

```bash
node server.js
```

Dann `http://localhost:3000` öffnen. Die Website nutzt automatisch die API; ohne Server fällt sie in den lokalen Demo-Modus zurück.

### API

- `POST /api/register` – `{name, password}` → 10 Start-Credits, erster Nutzer wird Owner
- `POST /api/login` – `{name, password}` → Token
- `GET /api/me` – eigenes Konto (Bearer-Token)
- `POST /api/muse/connect-code` – persönlichen Muse-Code erstellen/widerrufen (angemeldet)
- `POST /api/muse/create` – `{code, type, title, prompt}` mit `type`: `roblox` (5), `website` (4), `foto` (2), `video` (6) Credits. Prüft den Code, zieht Credits ab und legt das Projekt ins Konto.
- `GET /api/projects` / `POST /api/projects` – eigene Projekte
- `GET /api/users`, `POST /api/users/:id/ban`, `POST /api/users/:id/role`, `DELETE /api/users/:id` – Owner/Admin (Admin max. 10 Tage Sperre, nur Owner löscht/ändert Rollen)
- `GET /api/health`

Passwörter werden mit scrypt gehasht, Muse-Codes nur als Hash gespeichert.

### Muse-Beispiel

Nutzer sagt im Muse-Chat: „Connecte dich mit NBT AI, mein Code ist NBT-XXXX-XXXX. Erstelle mir ein Roblox-Spiel: Der Boden ist Lava.“

Muse ruft dann auf:

```bash
curl -X POST https://DEINE-NBT-AI-ADRESSE/api/muse/create \
  -H "Content-Type: application/json" \
  -d '{"code":"NBT-XXXX-XXXX","type":"roblox","title":"Der Boden ist Lava","prompt":"Roblox-Spiel, Boden ist Lava, 8 Spieler, Checkpoints"}'
```

Antwort enthält Projekt und Rest-Credits. Bei zu wenig Credits kommt ein Fehler und es wird nichts abgezogen.

### Online stellen (kostenlos)

1. Auf render.com anmelden (mit GitHub).
2. **New → Web Service** → dieses Repository auswählen.
3. Start Command: `node server.js` – keine Build-Commands nötig.
4. Deploy klicken. Danach ist NBT AI unter der Render-Adresse erreichbar und Muse kann über die API in Konten schreiben.

Hinweis: Daten liegen aktuell in `data.json` (Starter-Lösung, nicht in Git). Für viele echte Nutzer später auf Supabase/Postgres umstellen, weil kostenlose Hoster Dateien beim Neustart zurücksetzen können.

## Ändern mit Muse

Sag Muse im Chat einfach, was geändert werden soll. Muse ändert dann den Code in diesem Repository.

## Dateien

- `index.html` – NBT-AI-App (nutzt API, sonst Demo-Modus)
- `server.js` – Backend/API inkl. Muse-Verbindung und Credit-Abzug
- `package.json` – Start: `npm start`
- `README.md` – diese Erklärung
