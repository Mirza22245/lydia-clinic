# Lydia – teknisk arbetsplan (hybrid Base44 + egen plattform)

**Marknad:** Sverige  
**Positionering:** Komplett ekosystem för skönhet och estetik  
**Repo:** `Mirza22245/lydia-clinic`  
**Arbetsgren:** `roadmap/hybrid-platform-plan`  
**Status:** Planering – inga produktionsändringar

## 1. Beslutad målarkitektur

Lydia använder Base44 för snabb UI-/workflow-utveckling och prototyper. GitHub är källan för versionshanterad kod. Lydias egen Express/PostgreSQL-backend är auktoritativ källa för affärsdata och känsliga uppgifter.

- **Base44:** prototyper, gränssnitt, dashboardvyer, formulär och interna arbetsflöden med syntetiska testdata.
- **GitHub:** versionshistorik, granskning, branches, dokumentation och releasekontroll.
- **Lydia API (Express):** autentisering, behörigheter, bokningsregler, klinikgränser, betalningsstatus och integrationer.
- **PostgreSQL:** enda auktoritativa databas för klinik-, kund-, boknings-, journal- och betalningsdata.
- **Staging:** separat backend, separat databas, separata secrets och syntetiska data.
- **Produktion:** lämnas helt orörd tills separat releasebeslut.

### Viktig arkitekturregel

Base44 och Lydias backend får inte båda vara skrivande källa för samma produktionsdata. Nya Base44-gränssnitt ska anropa definierade Lydia API-endpoints. Ingen Base44-prototyp får kopplas till produktionsdatabasen eller produktionskonton.

## 2. Repo-observationer som styr planen

- Repot innehåller React/Vite, Express och PostgreSQL-baserad runtime enligt `DEPLOYMENT.md`.
- `src/lib/api.js` är redan en klient för Lydias egen `/api`.
- `server/src/entities/store.js` innehåller roll-/områdeskontroller, clinic context och skyddade fält.
- `server/src/db/pool.js` sätter klinikkontext i transaktioner för PostgreSQL RLS.
- `base44/entities/*.jsonc` används som entitetsdefinitioner av registry-koden.
- `README.md` beskriver Base44 CLI och publicering via Base44, medan `DEPLOYMENT.md` säger att produktionen kör fristående Express och inte använder Base44 som runtime. Denna skillnad måste dokumenteras och verifieras innan något bygg-/publiceringsflöde ändras.
- `Check.md` innehåller historiska kontroller från 2026-10-09. Bland annat noterades 44 produktionsberoendevarningar då och flera produktionssäkerhetskontroller var ej testade. Kör en ny audit; behandla inte den gamla statusen som aktuell.

## 3. Arbetsfaser och godkännandekriterier

### FAS 0 – Inventering och teknisk verifiering
1. Inventera routes, entities, frontend-sidor, integrationsfunktioner och migrationssystem.
2. Kartlägg vilka funktioner som är kompletta, partiella eller endast UI.
3. Dokumentera den verkliga Base44–GitHub–Hostinger-kedjan.
4. Kör build, lint, typecheck, systemcheck och aktuell dependency audit i isolerad miljö.
5. Skapa API-inventering med auth/role/clinic-scope för varje privat endpoint.

**Klart när:** rapport finns, oklarheter är listade, stagingstrategi är dokumenterad och inga produktionssystem har använts.

### FAS 1 – Säker hybridutvecklingsmiljö
1. Skapa separat Base44 utvecklingsapp/projekt eller bekräfta att befintlig Base44-app kan användas säkert utan produktionsdata.
2. Koppla endast utvecklingsprojektet till arbetsgrenen efter verifiering av Base44:s GitHub-synkroniseringsbeteende.
3. Skapa separat staging-API, databas och hemligheter.
4. Använd syntetiska kliniker, kunder, bokningar och journalposter.
5. Definiera kontrakt mellan Base44 UI och Lydia API: request/response, felkoder, auth och versionering.
6. Dokumentera vilka mappar/filer som Base44 får ändra och vilka backendområden som kräver separat kodgranskning.

**Klart när:** en Base44-vy kan läsa/skapa testdata via staging-API och inte har någon väg till produktion.

### FAS 2 – SaaS- och tenant-grund
1. Klinikregistrering och onboarding.
2. Organisation → klinik → filial-struktur.
3. Serverstyrd roll- och behörighetsmatris.
4. Verifierad tenant-isolering i list/get/create/update/delete/export och fillänkar.
5. Plattformens adminroll separerad från klinikroller.
6. Audit-logg för känsliga åtkomst- och administrationshändelser.
7. Abonnemangsmodell som först styr funktionstillgång i testläge.

**Klart när:** två separata testkliniker klarar negativa och positiva åtkomsttester utan dataöverskridning.

### FAS 3 – Clinic Pro
1. Bokningsmotor: samtidiga bokningar, resurskonflikter, ombokning, väntelista.
2. Kundregister och kundportal.
3. Journal, samtycke, hälsodeklaration och privata filer.
4. Personal, arbetstider, rum och resurser.
5. Lager, batch-/lot-spårning och förbrukning.
6. Betalning, deposition, återbetalning och kvittoflöde i testläge.
7. Påminnelser, e-post/SMS och rapporter.

**Klart när:** ett helt syntetiskt kundflöde kan genomföras från bokning till avslutad behandling och testbetalning med auditspår.

### FAS 4 – Lydia Marketplace
1. Publika klinikprofiler och behandlingskatalog.
2. Sökning/filter på ort, behandling, pris och tillgänglighet.
3. Bokning via samma bokningsmotor som Clinic Pro.
4. Verifierade recensioner efter slutförd bokning.
5. Kundkonto, favoriter och bokningshistorik.
6. Moderering och rapportering av klinikprofiler/recensioner.

**Klart när:** kund kan hitta en testklinik och boka en ledig tid utan separat bokningsdatabas.

### FAS 5 – Svenska integrationer och kommersiell drift
1. Betalningsleverantör och Swish-flöde efter separat avtal/test.
2. Bokföringsintegration (Fortnox/Visma) med idempotent synk.
3. Presentkort, paket, medlemskap och lojalitet.
4. Import från andra bokningssystem.
5. Support, incidentrutiner, backup/restore och driftövervakning.
6. Juridisk granskning av GDPR, personuppgiftsbiträden och eventuella vård-/journalregler utifrån varje tjänst.

**Klart när:** pilotkliniker godkänt flödena och alla release-gates är dokumenterat PASS.

## 4. Säkerhets- och release-gates

Följande är blockerande före produktionsrelease:

- Tenant-isolering testad med minst två separata testkliniker.
- Rollbehörighet verifierad server-side för varje privat route.
- Journal- och patientfiler skyddade med kortlivade signerade länkar.
- Ingen känslig information i loggar eller publika klientbundles.
- Dependency audit granskad och höga/kritiska fynd åtgärdade eller formellt accepterade.
- Backup restore testad.
- Betalningswebhook, idempotens och återbetalning testade i sandbox.
- OAuth/SMS/e-post testade med separata testkonton.
- Incident- och rollbackplan dokumenterad.
- Ansvarig människa har godkänt release.

## 5. Absoluta begränsningar för detta arbete

- Ändra inte `main`.
- Ändra inte Hostinger-konfiguration, DNS eller produktionsmiljövariabler.
- Kör inte migrationsskript mot produktion.
- Använd inte `base44 dev --remote` mot den befintliga appen om det kan skriva till produktionsdata.
- Aktivera inte riktiga betalningar, SMS, e-postutskick eller BankID.
- Importera inte riktiga patient-, kund- eller journaldata till staging.
- Skapa ingen automatisk deployment från denna branch.
- Ingen merge till `main` eller publicering utan separat uttryckligt godkännande.

## 6. Första sprintens konkreta leveranser

1. `docs/architecture/BASE44-HYBRID-BOUNDARIES.md`: ansvar, dataägarskap och förbjudna kopplingar.
2. `docs/audit/TECHNICAL-AUDIT-TEMPLATE.md`: inventering och verifieringsmall.
3. `docs/security/TENANT-ISOLATION-TEST-PLAN.md`: testmatris för två kliniker.
4. API-katalog för privata routes och deras roll-/tenantkrav.
5. Stagingplan med separat databas och secrets.
6. Beslut om Base44 GitHub sync och deployväg efter ett kontrollerat test som inte använder produktionsdata.

## 7. Definition av framgång

Lydia ska kunna utvecklas snabbt i Base44, granskas och versionshanteras i GitHub och köras med Lydias egen backend och databas. Kliniker, kunder och journaler ska ha en enda auktoritativ datakälla. Produktionen ska förbli orörd tills samtliga tester och ett separat releasebeslut är klara.
