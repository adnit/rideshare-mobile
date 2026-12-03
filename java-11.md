# RideShare — Java 11: Njoftimet dhe angazhimi

## Çfarë shtova ndaj javës 10
Përgjigjja e shoferit tani bëhet një njoftim personal për udhëtarin, i ruajtur në Neon dhe i hapshëm. Kur shoferi pronar pranon kërkesën, funksioni prano_kerkesen i javës 10 ruan në të njëjtin transaksion edhe një rresht në tabelën e re njoftimet (marrësi është udhëtari i asaj kërkese, nga databaza). UNIQUE (kerkesa_id, lloji) bën që i njëjti pranim të mos krijojë njoftim të dytë; rruga e leximit GET nuk krijon njoftime.

Udhëtari sheh në krye të çdo faqeje ziljen 🔔 me numrin e të palexuarave dhe te /njoftimet historinë. Ripërdora leximin periodik të javës 10: e njëjta logjikë çdo 5 sekonda, pa lexim të dytë ndërsa i pari pret, dhe lexim i menjëhershëm pas rikthimit të rrjetit. Toast-i shfaqet vetëm për një ID të re gjatë sesionit të hapur; historia që vjen në hapjen e parë ose pas Refresh nuk trajtohet si alarm. Njoftimi hap detajet e kërkesës sipas ID-së së ruajtur (/kerkesa/[id]); serveri kontrollon që kërkesa i përket sesionit, dhe vetëm pas kësaj njoftimi shënohet si i lexuar për atë marrës. Refuzimi nuk ekziston në projekt, prandaj njoftimi krijohet vetëm për pranimin.

## Përgatitja
- Udhëtim fiktiv i përkohshëm ID 911 (Ferizaj → AAB, 08:15, 2 vende), me shofer pronar “Dritoni (provë)”.
- Udhëtarët: “Arta (provë)” për rastet 1 dhe 2, “Blerta (provë)” për rastin 3. Kërkesat: K-13 (Arta) dhe K-14 (Blerta).
- Sesionet: tre kontekste të veçanta shfletuesi, si një dritare normale dhe dritare private, secili me sesionin e vet të RideShare, në ekran telefoni 390×844.
- Pas provave i fshiva udhëtimin 911, kërkesat, njoftimet dhe llogaritë e provës; udhëtimi 2 mbeti me 1 vend si më parë.

### Prova 1: Rasti 1 · Përgjigjja bëhet njoftim
- Hapat dhe përgjigjja e shoferit: Arta dërgoi kërkesën K-13 për udhëtimin 911 dhe hapi /njoftimet (🔔 0, “Ende pa njoftime.”). Dritoni klikoi “Prano kërkesën” dhe pa “Pranimi u ruajt.”
- Çfarë prisja te udhëtari: pa Refresh, në leximin e radhës, 🔔 1, një toast dhe njoftimi në listë si i palexuar.
- ID-ja e njoftimit, numri i palexuar dhe çfarë pashë realisht: N-2. Pas 4.6 sekondash, pa Refresh, Arta pa 🔔 1 dhe toast-in “N-2 · Dritoni (provë) e pranoi kërkesën · Hap kërkesën K-13”; në listë “N-2 · I PALEXUAR · Kërkesa K-13 · udhëtimi 911”. Në tabelën njoftimet: 1 rekord për K-13, read_at bosh. Pas dy leximeve të tjera: ende 1 rekord dhe 1 toast gjithsej.
- Cila kërkesë u hap dhe çfarë mbeti pas Refresh: në këtë rast nuk e hapa ende. Pas Refresh mbeti 🔔 1 dhe “N-2 · I PALEXUAR”, pa toast të ri.

### Prova 2: Rasti 2 · Hapja dhe shënimi si i lexuar
- ID-ja e njoftimit dhe cila kërkesë u hap realisht: N-2 hapi /kerkesa/13: “KËRKESA K-13 · UDHËTIMI 911 · Kërkesa e Arta (provë)”, statusi “U pranua”.
- Numri i palexuar para/pas konfirmimit nga serveri: 1 para; 0 vetëm pasi serveri ktheu sukses dhe faqja tregoi “Njoftimi N-2 u shënua si i lexuar.” Vendet e udhëtimit mbetën 1 (leximi nuk e preku kërkesën).
- Çfarë mbeti në histori pas kthimit te lista dhe Refresh: “N-2 · I LEXUAR” me “Hap sërish K-13”; pas Refresh 🔔 0, njoftimi ende në listë, 1 rekord.
- Nëse provova dështimin e shënimit: po. E bllokova kërkesën e parë të shënimit në shfletues (simulim i rrjetit). Faqja tregoi “Shënimi dështoi; njoftimi mbetet i palexuar.” me “Provo shënimin përsëri”; 🔔 mbeti 1 dhe read_at mbeti bosh. Pas klikimit të provës tjetër u ruajt dhe numri u bë 0.

### Prova 3: Rasti 3 · Rilidhja pa njoftime të dyfishta
- ID-ja e kërkesës tjetër, dritarja offline dhe hapat: Blerta dërgoi K-14 dhe hapi /njoftimet. Vetëm dritarja e Blertës u vendos offline (si Network → Offline); Dritoni mbeti online dhe pranoi K-14. Pastaj e ktheva rrjetin e Blertës.
- Çfarë prisja pas rilidhjes dhe pas dy leximeve të tjera: 1 njoftim dhe 1 toast pas rilidhjes; pas dy leximeve të tjera ende 1 rekord dhe pa toast të dytë.
- Numri i rekordeve, ID-ja e njoftimit dhe alarmet që pashë realisht: gjatë ndërprerjes Blerta pa 🔔 0 me “pa lidhje”, ndërsa në databazë njoftimi N-3 ekzistonte. Pas rilidhjes, 0.2 sekonda më vonë, 🔔 1 dhe një toast për N-3. Pas dy leximeve të tjera: 1 rekord për K-14, 1 toast gjithsej, 🔔 1.

Kontrolli i marrësit: Blerta mori vetëm N-3 (jo N-2 të Artës); kur hapi /kerkesa/13 të Artës pa “Kërkesa nuk u gjet”. Pa sesion, GET /api/njoftimet kthen 401.

## Prova me një hyrje tjetër
Nuk e kam bërë ende me kolegun. Do ta provoj në klasë: kolegu zgjedh një kërkesë tjetër prove me të dhëna fiktive të tjera; unë parashikoj që ai merr 1 njoftim pas pranimit dhe që nuk sheh njoftimet e mia, dhe tregoj kontrollin te src/lib/njoftimet.ts (lexoNjoftimet dhe shenoTeLexuar me marres_id nga sesioni).

## Ku gjendet kodi dhe çfarë mbetet
- Skema: aplikacioni/schema-java11.sql (tabela njoftimet dhe prano_kerkesen me njoftimin në të njëjtin transaksion)
- Leximi: aplikacioni/src/app/api/njoftimet/route.ts dhe src/lib/njoftimet.ts (lexoNjoftimet)
- Zilja, toast-i dhe leximi periodik: src/components/Njoftimet.tsx (në src/app/layout.tsx); lista: src/components/ListaNjoftimeve.tsx te src/app/njoftimet/page.tsx
- Hapja dhe shënimi si i lexuar: src/app/kerkesa/[id]/page.tsx (lexoKerkesen kontrollon lejen), src/components/ShenoLexuar.tsx dhe src/app/kerkesa/actions.ts (shenoTeLexuar)

Kufizime reale: leximi bëhet çdo 5 sekonda, prandaj njoftimi arrin me vonesë deri në 5 sekonda (4.6 s në provë). ID-të e njohura për toast mbahen vetëm sa është hapur faqja; pas Refresh historia ngarkohet pa toast, siç kërkohet, por një njoftim që mbërrin pikërisht gjatë rifreskimit nuk merr toast (mbetet në listë dhe në numër). Pranimi i bërë para javës 11 (kërkesa ime e mëparshme në udhëtimin 2) nuk ka njoftim, sepse njoftimet krijohen vetëm nga pranimi i ri.

## Zgjerime opsionale
Nuk i realizova: nuk ka Web Push dhe as refuzim kërkese. Baza funksionon pa leje njoftimesh të pajisjes.

## Ndihma nga AI (Artificial Intelligence — inteligjencë artificiale)
AI (Claude) shkroi skemën, ndryshimin e prano_kerkesen, leximin, ziljen me listën dhe faqen e kërkesës me shënimin si të lexuar, dhe i ekzekutoi tri provat në një shfletues automatik me sesione prove të veçanta, përfshirë dështimin e simuluar të shënimit; të dhënat e provës u fshinë pas provës. Unë e kontrollova raportin. Pyetja e javës: numri 0 i palexuar nuk provon që kërkesa u pranua; leximi i njoftimit dhe statusi i kërkesës janë dy gjendje të ndryshme, dhe statusi lexohet gjithmonë nga serveri.

## Pas dorëzimit të parë — përditëso më vonë
Ky seksion mund të mbetet kështu në dorëzimin e parë. Pas përgjigjes, shto linkun e Issue-t, commit-in e kontrolluar dhe çfarë duhet korrigjuar. GREEN teknik nuk provon funksionimin. Java 11 është për feedback dhe progres, pa pikë shtesë laboratori.
