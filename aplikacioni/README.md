# RideShare

Aplikacion Next.js për ndarjen e udhëtimeve drejt AAB. Projekti gjendet në dosjen `aplikacioni/`.

## Instalimi

Nevojitet Node.js 24.

```bash
cd aplikacioni
npm ci
```

Krijo `aplikacioni/.env.local` me këto variabla (vlerat janë private dhe nuk hyjnë në Git):

- `DATABASE_URL` — lidhja me databazën Neon
- `GITHUB_ID` dhe `GITHUB_SECRET` — GitHub OAuth App për hyrje
- `NEXTAUTH_SECRET` — çelësi i sesionit
- `NEXTAUTH_URL` — adresa e aplikacionit, lokalisht `http://localhost:3000`

Në Neon SQL Editor ekzekuto me radhë: `schema.sql`, `schema-java05.sql`, `schema-java09.sql`, `schema-java10.sql`, `schema-java11.sql`.

## Nisja

```bash
npm run dev
```

Hap http://localhost:3000. Për versionin e prodhimit: `npm run build`, pastaj `npm start`.

## Testimi

```bash
npm test
```

Ekzekuton tri rastet në `tests/pranim.test.mjs`: pranimin e vlefshëm (200), vendin e fundit të zënë (409) dhe shoferin tjetër pa leje (403). Testet përdorin PGlite (Postgres në memorie) të ndërtuar nga skedarët e skemës dhe një sesion të simuluar, prandaj nuk kërkojnë `.env.local` dhe nuk e prekin Neon.
