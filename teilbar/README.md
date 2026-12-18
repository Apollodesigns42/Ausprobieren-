# Teilbar

Mit Teilbar teilt ihr gemeinsame Ausgaben auf, ähnlich wie bei Tricount. Der Unterschied: Jedes Projekt hat **feste Verteilschlüssel**, die ihr selbst einstellt. Die App läuft auf iOS und Android (Expo / React Native) und nutzt Supabase für Konten, Daten und Einladungen.

![Screenshots](docs/screenshots.png)

## Was die App kann

- **Projekte** für WG, Urlaub, Verein usw., jeweils mit eigener Währung.
- **Verteilschlüssel pro Projekt**, z. B. „Gleichmäßig“, „Nach Zimmergröße 18 : 12 : 14“ oder „Einkommen 60 % / 40 %“. Die Zahlen sind Gewichte, Prozente funktionieren also genauso. Ein Schlüssel ist der Standard für neue Ausgaben. Auf Wunsch nimmt ein Schlüssel neue Mitglieder automatisch mit Gewicht 1 auf.
- **Ausgaben** wählen einen Schlüssel oder werden „Individuell“ verteilt. Die Restcents verteilt die App nach dem größten Rest, damit die Summe immer exakt stimmt. Jede Ausgabe speichert ihre Anteile. Wenn ihr einen Schlüssel später ändert, bleiben alte Abrechnungen also unverändert.
- **Salden und Ausgleich:** Die App zeigt, wer wem wie viel zahlt, mit höchstens n − 1 Überweisungen. „Erledigt“ trägt die Zahlung ein.
- **Einladen:**
  - *Allgemeiner Link/Code:* Beliebig viele Leute können beitreten, 14 Tage lang.
  - *Platzhalter:* Ihr legt Leute ohne App an und rechnet schon mit ihnen ab. Über „Einladen“ bekommt genau diese Person einen einmaligen Link und übernimmt damit ihren Platz samt allen bisherigen Ausgaben.
  - Geteilt wird über das normale Teilen-Menü (WhatsApp, Signal, Mail …). Wer den Link öffnet, landet direkt in der App. Alternativ gibt man den 8-stelligen Code unter „Beitreten“ ein.
- **Anmeldung ohne Passwort:** E-Mail eingeben, 6-stelligen Code aus der Mail eintippen.
- Helles und dunkles Design.

## Einrichten

### 1. Supabase

1. Lege auf [supabase.com](https://supabase.com) ein Projekt an (der kostenlose Tarif reicht).
2. Öffne den **SQL Editor** und führe `supabase/migrations/0001_teilbar.sql` aus. Alternativ mit der Supabase-CLI: `supabase db push`.
3. Unter **Authentication → Email Templates → Magic Link** muss der Code in der Mail stehen. Ergänze dafür zum Beispiel:
   `Dein Anmeldecode: {{ .Token }}`
4. Unter **Project Settings → API** findest du die URL und den `anon`-Key.

### 2. App

```bash
cd teilbar
cp .env.example .env      # URL und anon-Key eintragen
npm install
npx expo start
```

Den QR-Code scannst du mit **Expo Go** (iOS/Android). Die App nutzt nur Module, die in Expo Go enthalten sind, du brauchst also keinen eigenen Build zum Ausprobieren.

### 3. Für die Stores bauen

```bash
npx eas-cli@latest build --platform ios
npx eas-cli@latest build --platform android
```

Die Bundle-IDs stehen in `app.json` (`de.apollodesigns.teilbar`). Passe sie vor dem ersten Store-Build an.

**Einladungslinks als https:** Ohne weitere Einstellung lauten die Links `teilbar://invite/CODE`. Manche Messenger machen solche Links nicht anklickbar, der Code steht deshalb immer zusätzlich in der Nachricht. Für echte `https://`-Links brauchst du Folgendes:
- Trage `EXPO_PUBLIC_INVITE_BASE_URL` ein.
- Richte für deine Domain Universal Links (iOS, `associatedDomains`) und App Links (Android, `intentFilters`) ein.
- Liefere unter `/invite/*` eine kleine Weiterleitungsseite aus.

## Aufbau

```
src/app/                 Bildschirme (Expo Router)
  index.tsx              Projektliste, Konto
  new-project.tsx, join.tsx
  invite/[code].tsx      Ziel der Einladungslinks (funktioniert auch abgemeldet)
  project/[id]/index.tsx Ausgaben · Salden · Schlüssel · Leute
  project/[id]/expense.tsx, key.tsx
src/components/          UI-Bausteine, Tabs, Gewichts-Editor
src/lib/money.ts         Cent-genaue Aufteilung, Betragseingabe, Formatierung
src/lib/balances.ts      Salden und Ausgleichsvorschläge
src/lib/api.ts           Datenzugriff (Supabase)
supabase/migrations/     Tabellen, Row Level Security, RPCs
```

**Sicherheit:** Jede Tabelle hat Row Level Security. Lesen dürfen nur Mitglieder des Projekts. Ausgaben, Schlüssel und Einladungen werden ausschließlich über Datenbankfunktionen geschrieben. Diese prüfen, dass alle Beteiligten zum Projekt gehören und die Anteile genau den Betrag ergeben.

## Tests

```bash
npm test            # Rechenlogik (Aufteilung, Eingabe, Salden)
npm run typecheck
npm run db:test     # Schema + Zugriffsregeln gegen ein lokales PostgreSQL (PGHOST/PGPORT/PGUSER setzen)
```

`db:test` spielt eine kleine Nachbildung von Supabase ein (`supabase/tests/supabase_stub.sql`) und geht dann einen Ablauf mit drei Personen durch. Dabei prüft er unter anderem, dass Fremde nichts sehen, Platzhalter-Codes nur einmal funktionieren und falsche Summen abgelehnt werden.
