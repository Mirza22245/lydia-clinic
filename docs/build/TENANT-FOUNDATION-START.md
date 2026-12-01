# Lydia — första tekniska byggsteget

**Branch:** `build/tenant-foundation`  
**Utgångspunkt:** `roadmap/hybrid-platform-plan`  
**Status:** isolerat utvecklingsarbete. Ingen produktionsrelease.

## Vad som har verifierats i källkoden

- Frontend är React/Vite och använder `src/lib/api.js` för same-origin-anrop till Lydias egen Express-API.
- Backend startas från `server/src/index.js` och använder PostgreSQL.
- Entitetsdefinitioner läses vid runtime från `base44/entities/*.jsonc` via `server/src/entities/registry.js`. Dessa filer är alltså fortfarande en del av Lydias runtime-kontrakt även om Base44 inte behöver vara produktionsruntime.
- `server/src/entities/store.js` kombinerar roll-/områdesbehörigheter, klinikkontext och PostgreSQL-transaktioner med RLS.
- `Clinic` finns som entitet och flera domänmoduler finns redan i appen. Det är därför fel att börja med att skapa parallella entiteter eller ett andra bokningssystem innan befintliga kontrakt har inventerats.
- `DEPLOYMENT.md` beskriver fristående Express/PostgreSQL-drift utan Base44-runtime. `README.md` beskriver däremot Base44 CLI-flödet som primärt. Dokumentationen behöver en gemensam, entydig utvecklings- och driftsmodell.

## Blockerare som måste lösas före första produktionsklara SaaS-releasen

### 1. Node-versionen är inte konsekvent dokumenterad

- Rotens `package.json` anger `node >=20 <21`.
- `DEPLOYMENT.md` anger Node 20.x.
- Den senast tidigare rapporterade Hostinger-runtime-versionen var Node 22.23.5.

Vi ska inte ändra engine-kravet på antagande. CI/staging måste först verifiera vilken Node-version som faktiskt stöds av hela beroendeträdet och byggkedjan.

### 2. Base44-källan måste skiljas från produktionsruntime

Base44-entitetsfilerna används fortfarande som schema-/metadata-källa av Express-backend. Beslutet är därför:

- Base44 får vara UI-/workflow-verktyg i utveckling.
- Lydia API äger affärsregler och behörigheter.
- PostgreSQL äger all beständig data.
- Base44-prototyper får endast använda syntetisk utvecklingsdata och Lydia API-kontrakt.
- Ingen Base44-prototyp får anslutas till produktionsdatabas eller produktionshemligheter.

### 3. Multi-tenant måste bevisas, inte antas

Befintlig RLS- och rollkod är en bra grund, men det krävs upprepade tester av:
- klinik A kan inte läsa, ändra, radera eller räkna klinik B:s data
- filial/branch ärver korrekt klinik- och organisationsgräns
- plattformsadministratörens undantag är uttryckligt och loggat
- personalroller kan inte läsa journal, hälsodeklarationer eller betalningar utan rättighet
- filer, exporter, sökningar, rapporter och bakgrundsjobb följer samma tenantgräns

Säkerhetsskriptet `server/scripts/security-test.mjs` anger själv att det kör mot en riktig databasroll och skapar/raderar testdata. Det får endast köras mot en separat stagingdatabas med verifierad backup och syntetiska testkonton — aldrig mot produktion som del av detta arbete.

### 4. Beroendekontrakt behöver konsolideras

Rotens och `server/package.json` har olika versionsintervall för bland annat `multer`. Innan dependency-uppdatering ska faktisk import-/buildanvändning och lockfilen granskas. Inga automatiska stora uppgraderingar görs i detta steg.

## Beslutad byggordning

1. **Miljö och kontrakt:** stagingkonfiguration, Node-version, build/lint/typecheck/system-check och API-kontrakt.
2. **Tenant foundation:** organisation → klinik → filial, tenant context, roller, entitlements och audit trail.
3. **Kärnflöden:** bokning, kund/CRM, personal/resurser, betalning och klinikdrift.
4. **Kliniska flöden:** journal, samtycke, patientfiler och åtkomstlogg med särskild integritetsgranskning.
5. **Svenska integrationer:** betalning/Swish, bokföring, notifieringar och import.
6. **Marknadsplats:** kliniksidor, behandlingskatalog, sökning, tillgänglighet och kundkonto.

## Definition av klart för Tenant Foundation

- En organisation kan äga en eller flera kliniker.
- En klinik kan ha en eller flera filialer.
- Alla datafrågor får tenantkontext server-side; klienten kan inte välja eller byta tenant genom payload.
- Roller och behörigheter kontrolleras server-side.
- Feature/module-entitlements kontrolleras server-side.
- Plattformsåtkomst och supportåtkomst är separata, begränsade och audit-loggade.
- Automatiserade tester täcker positiv och negativ isolering för CRUD, filer, rapporter och bakgrundsjobb.
- Testerna körs mot staging med syntetisk data.

## Säkerhetsgränser för denna branch

- Ändra inte `main`.
- Merg:a eller deploya inte.
- Kör inte migrationer mot produktion.
- Ändra inte Hostinger, DNS, produktionsmiljövariabler, API-nycklar eller externa integrationer.
- Aktivera inte Stripe, Swish, BankID, e-postutskick eller andra skarpa tjänster.
- Använd endast syntetiska testdata.

## Nästa kodsteg

Nästa implementation ska börja med ett explicit tenant-/organisationskontrakt och automatiserade tester för tenantkontext. Först därefter ändras datamodeller eller API-rutter. Detta minskar risken att bygga en ny SaaS-struktur ovanpå ofullständigt verifierade behörighetsregler.
