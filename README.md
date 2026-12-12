# PlanKracht

PlanKracht is een rustige webapp voor kleine trainingsbureaus en trainercollectieven. De app helpt de planner om freelance trainers naast een aanvraag te leggen. De planner blijft zelf kiezen.

## Starten

Je hebt Node.js 20 of nieuwer nodig.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Bij de eerste start maakt de app een lokale SQLite-database en vult die met demo-gegevens. Het bestand `.env` wordt aangemaakt vanuit `.env.example` als het er nog niet is.

### Demo-login

Op het inlogscherm staan de gegevens klein onder de knop.

- E-mail: `planner@plankracht.nl`
- Wachtwoord: `demo-plankracht`

De planner heet Alex Martens. Er staan acht fictieve trainers in, met woonplaats, voorkeursreistijd en een paar bezette blokken. Eva Kuipers heeft een demo-ICS-link. Die feed bevat expres een onderwerp, zodat je kunt zien dat de app dat nergens toont.

Er staan drie aanvragen klaar:

1. **Feedback in de praktijk** voor Zorggroep Horizon. Drie datums, in Utrecht, Rotterdam en Amsterdam. Sanne heeft een korte overlap op de Rotterdamse middag. Eva heeft via de agenda een korte overlap op de eerste ochtend. Lisa en Mehdi zijn op een van de dagen bezet.
2. **Omgaan met weerstand** voor Gemeente Lindenhoven, een ochtend in Amersfoort.
3. **Timemanagement voor teams** voor Bureau Noordlicht, een avond in Groningen.

Telefoonnummers en e-mailadressen zijn verzonnen.

## Wat je kunt doen

- Trainers toevoegen, wijzigen en verwijderen.
- Een aanvraag maken met één datum of een reeks. Per datum kun je een andere plaats en zaal invullen.
- Tijden lopen van 08:00 tot 21:00, in stappen van een half uur. Snelle keuzes: Ochtend, Middag, Hele dag en Avond.
- Reistijd automatisch per trainer, plus 15 minuten parkeren en inloop, of een vaste buffer van 0, 30, 45 of 60 minuten.
- Een zachte badge **Boven voorkeur** als de rit langer is dan de voorkeur van de trainer. De trainer blijft kiesbaar.
- Korte overlap: Uit, tot 30, tot 60 of tot 90 minuten. Standaard is tot 60 minuten. Een korte overlap krijgt een **!**, met alleen de tijd, bijvoorbeeld `13:00 - 14:00`.
- Trainers vragen via een link. Op de telefoon kiest de trainer Ja, Even overleggen of Nee, met een optionele toelichting.
- Per trainer een WhatsApp-tekst kopiëren of openen via `wa.me`.
- Een trainer bevestigen en een `.ics`-bestand downloaden voor de hele reeks.

De reactie van een trainer verschijnt vanzelf op de aanvraag, zolang die pagina open blijft.

## Reistijd

Met `GOOGLE_MAPS_API_KEY` vraagt de server de Google Maps Routes API aan (`computeRoutes`, `routingPreference: TRAFFIC_AWARE`, `trafficModel: BEST_GUESS` of `PESSIMISTIC`). Het vertrekmoment is de start van de training, zodat Google de gebruikelijke drukte voor dat tijdstip meeneemt.

Zonder sleutel gebruikt de app een ingebouwde schatting voor Nederlandse plaatsen en postcodes, met een opslag in de spits (werkdagen 07:30 tot 09:30 en 16:00 tot 18:30). Dat staat in de app als schatting.

Uitkomsten worden bewaard in het geheugen en in de database, per herkomst, bestemming, dagsoort en tijdvak.

De reistijd is een richttijd vanuit de woonplaats. Iemand kan die dag ook vanaf een eerdere opdracht vertrekken.

Er zit geen kilometervergoeding of bedrag per kilometer in deze app.

## Agenda's

Van een ICS-feed leest PlanKracht alleen `DTSTART` en `DTEND` (en herhaling, zodat een reeks klopt). Titel, omschrijving en locatie van een afspraak worden niet gelezen en niet opgeslagen. Op het scherm zie je alleen een tijdvak, bijvoorbeeld `13:00 - 14:00` of `hele dag`.

Een koppeling met Google Agenda via OAuth is nog niet gebouwd. Het veld voor de ICS-link is daar de plek voor later.

## Omgevingsvariabelen

| Variabele | Nodig? | Betekenis |
| --- | --- | --- |
| `DATABASE_URL` | lokaal ja, op Netlify nee | Lokaal `file:./dev.db` (SQLite, relatief aan de map `prisma`). Op Netlify maakt de app zelf `/tmp/plankracht-demo.db` en vult die bij de eerste start. Een `postgresql://` URL blijft gewoon in gebruik. |
| `AUTH_SECRET` | aan te raden | Sleutel voor het sessiecookie. Lokaal staat er een dev-waarde. |
| `GOOGLE_MAPS_API_KEY` | nee | Routes API. Leeg betekent de ingebouwde schatting. |
| `GOOGLE_MAPS_TRAFFIC_MODEL` | nee | `BEST_GUESS` (standaard) of `PESSIMISTIC`. |
| `RESEND_API_KEY` | nee | Verstuurt de bevestiging met het `.ics`-bestand. Zonder sleutel blijft het bij een voorbeeld en een download. |
| `RESEND_FROM` | nee | Afzender, bijvoorbeeld `PlanKracht <planning@example.com>`. |
| `WHATSAPP_TOKEN` en `WHATSAPP_PHONE_NUMBER_ID` | nee | Gerede adapter voor de Meta WhatsApp Cloud API. De app verstuurt nu via kopiëren en `wa.me`. |

## Netlify

De site is een Next.js-app. In `netlify.toml` staat:

- build command: `npm run build`
- publish directory: `.next`
- plugin: `@netlify/plugin-nextjs` (Netlify kiest de versie zelf)
- Node 22

Voor de demo hoef je geen omgevingsvariabelen te zetten. Het inlogscherm toont het demo-account. Bij een koude start maakt de functie een SQLite-bestand in `/tmp` en zet daar de planners, trainers en aanvragen in.

Optioneel, als je ze later wilt gebruiken: `AUTH_SECRET`, `GOOGLE_MAPS_API_KEY`, `GOOGLE_MAPS_TRAFFIC_MODEL`, `RESEND_API_KEY`, `RESEND_FROM`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`.

Koppel de repo en zet de productiebranch op `cursor/plankracht-mvp-ede7` zolang deze demo daarop staat. Daarna mag dat `main` worden.

## PostgreSQL of Supabase

De app draait standaard op SQLite, zodat je niets hoeft te installeren.

Voor PostgreSQL of Supabase:

1. Zet `DATABASE_URL` op de connection string, bijvoorbeeld `postgresql://USER:PASSWORD@HOST:5432/plankracht?schema=public`.
2. In `prisma/schema.prisma` verander je `provider = "sqlite"` in `provider = "postgresql"`.
3. Draai `npx prisma db push && npm run db:seed`.

## Scripts

```bash
npm run dev       # database klaarzetten, seeden, Next starten
npm test          # unit tests
npm run lint      # ESLint
npm run build     # productiebouw
npm run db:reset  # lokale database weggooien en opnieuw vullen
```

De tests dekken de reistijdschatting en de Google-aanroep, beschikbaarheid en het uitroepteken, de volgorde van trainers, het lezen van ICS zonder titels, en het maken van het `.ics`-bestand.

## Privacy

Bewaar geen agendatitels. De tabellen voor bezette tijd hebben alleen een begin en een einde. De publieke reactiepagina toont de training, de tijden, de plaatsen en, als dat nodig is, de vraag of een kort blok verschoven kan worden.
