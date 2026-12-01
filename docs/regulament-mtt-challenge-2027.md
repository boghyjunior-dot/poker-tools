# MTT Challenge 2027 — regulament

## Ce este

MTT Challenge e o cursă de puncte peste rezultate de turneu. Nu e un turneu și
nu e un freeroll: joci programul tău obișnuit, raportezi ce ai jucat, iar
fiecare rezultat primește un punctaj. La final de lună și la final de an se
împart banii strânși din înscrieri.

Două competiții separate merg peste aceleași rezultate. Cea lunară numără
**cele mai bune 10 scoruri** ale fiecărui jucător într-o lună calendaristică.
Cea anuală numără **cele mai bune 50** din an. Te înscrii separat în fiecare,
deci potul e pur și simplu taxa înmulțită cu numărul de înscriși.

Motivul pentru care se numără un număr fix de scoruri, și nu toate: o sumă a
tuturor rezultatelor e un concurs de volum și nimic altceva — câștigă cine
trage cele mai multe turnee. Cele mai bune zece cer zece seri bune, lucru pe
care cineva care joacă patru turnee pe săptămână îl poate produce și cineva
care joacă patruzeci nu îl poate garanta.

## 1. Cele două competiții

| | Lunar | Anual |
|---|---|---|
| Scoruri care contează | cele mai bune 10 | cele mai bune 50 |
| Taxă de înscriere | 25 $ pe lună | 100 $ pe an |
| Perioadă | lună calendaristică | an calendaristic |

**Clasamentul anual se alimentează din cel lunar.** Nu sunt cele mai bune 50
din tot ce ai jucat: un rezultat trebuie să își merite locul de două ori — o
dată în luna în care a fost jucat, intrând în top 10 al lunii respective, și
încă o dată față de celelalte luni. Efectul e că o lună slabă nu poate fi
cârpită mai târziu, iar o lună uriașă e plafonată la zece rezultate, oricâte
seri bune ar fi avut.

## 2. Ce rezultate intră în concurs

- **Buy-in între 5 $ și 66 $**, ambele incluse. Un rezultat în afara benzii nu
  punctează prost — pur și simplu nu face parte din competiție.
- Fiecare rezultat are nevoie de **mărimea field-ului (N)**. Fără N nu există
  punctaj; ăsta e singurul lucru pe care un log de rezultate îl aruncă de
  obicei la coș, deci notează-l.
- **Bounty-urile se raportează separat de cash.** Cash e ce a plătit prize
  pool-ul; capetele sunt tot bani, dar nu sunt un cash. Altfel un program de
  knockout-uri ar raporta pe toată lumea cu ITM la jumătate din turnee.
- Rezultatele se trimit după ce s-au jucat, inclusiv în loturi. Se ține minte
  și ziua în care au intrat în concurs, nu doar ziua în care s-au jucat.

Banda de buy-in nu e o recomandare, e ceea ce face multiplicatorul de stake
sigur de avut. Fără un plafon, „jocurile mai mari valorează mai mult" e o
instrucțiune să urci până se rupe ceva — iar jucătorul care se rupe e cel care
își putea permite cel mai puțin să o urmeze.

## 3. Cum se punctează un rezultat

```
S = [ 100 · √(N/R)  +  25 · (Bty/Bi) ] × ⁴√(Bi/5)
```

- **N** = câți s-au înscris · **R** = pe ce loc ai terminat · **Bi** =
  buy-in-ul · **Bty** = banii din bounty-uri

### Termenul de clasare — `100 · √(N/R)`

Cât de adânc ai mers în cât de mare era field-ul. Locul 10 din 1.000 înseamnă
N/R = 100, deci √100 = 10, deci **1.000 de puncte**. Ultimul loc din field
valorează 100 de puncte și nu mai puțin — raportul are plafon jos la 1, pentru
că un loc mai mare decât field-ul e o greșeală de date, nu un rezultat mai
slab.

### Termenul de bounty — `25 · (Bty/Bi)`

Un raport, nu o sumă. Un PKO de 5 $ și unul de 500 $ îți cer același lucru:
adună capete care valorează mai mult decât locul tău. Capete în valoare de
două buy-in-uri = 50 de puncte. Fără raport, termenul de bounty ar fi doar
încă un fel de a spune „joacă mai sus".

### Multiplicatorul de stake — `⁴√(Bi/5)`

Cât valorează stake-ul, ca multiplu al celui mai ieftin care contează.

| Buy-in | Multiplicator |
|---|---|
| 5 $ | 1,00 |
| 11 $ | 1,22 |
| 22 $ | 1,45 |
| 54 $ | 1,81 |
| 66 $ | 1,91 |

Rădăcina a patra e intenționat plată. Pentru că punctele de clasare cresc cu
rădăcina pătrată a field-ului, un factor de *f* valorează cât o clasare de
*f²* ori mai adâncă: la capătul benzii, 1,91 înseamnă că un rezultat de 66 $
egalează un rezultat ieftin care a terminat de aproape patru ori mai adânc. Un
jucător la 5 $ care are o seară mai bună îl bate în continuare pe unul la 66 $
care are o seară obișnuită — ăsta e testul pe care exponentul trebuie să îl
treacă. La rădăcina pătrată, aceeași diferență ar fi un ordin de mărime, iar
stake-ul ar încerca să devină competiția.

## 4. Cutoff — de ce nu orice rezultat nou ajută

Odată ce ai umplut cota (10 scoruri lunar, 50 anual), un rezultat nou contează
**doar dacă îl bate pe cel mai slab scor pe care îl numeri deja**. Acela e
*cutoff*-ul tău. Până atunci, orice rezultat ajută, pentru că mai ai loc.

Consecința practică: un top 10 plin e o taxă pe fiecare rezultat de după. A
prinde pe cineva din față costă mai mult cu cât propriul tău cel mai slab scor
care contează e deja mai bun.

## 5. Clasament și departajare

- Se sortează după puncte, descrescător.
- **Nu există criteriu de departajare.** Doi jucători la egalitate de puncte
  sunt amândoi pe locul 1, iar următorul e pe locul 3 — exact cum funcționează
  orice prize pool din poker. În cadrul egalității, ordinea afișată e
  alfabetică, pentru că inventarea unui criteriu aici ar decide pe ascuns cine
  ia banii.
- Cine s-a înscris și nu a jucat încă apare în tabel cu 0 puncte, nu lipsește
  din el.

## 6. Premii

Potul = taxa de înscriere × numărul de înscriși, pentru fiecare competiție
separat. Se împarte **50% / 30% / 20%**.

- Cine are **0 puncte nu e în bani**, oricât de puțini ar fi ceilalți: un
  premiu pentru zero puncte s-ar plăti pentru că n-ai jucat nimic.
- Dacă sunt mai puțini de trei jucători cu puncte, se plătesc mai puține
  locuri, iar procentele se rescalează. Banii care intră sunt banii care ies;
  trei locuri plătite din doi înscriși ar lăsa o cincime din pot fără
  proprietar.
- O egalitate **împarte locurile pe care le ocupă**, nu ia amândoi locul mai
  bun. Doi la egalitate pe primul loc împart 50% + 30% între ei, iar următorul
  ia 20%.
- Sumele se plătesc în dolari întregi care se adună exact la pot. Fiecare își
  ia partea rotunjită în jos, iar restul se dă câte un dolar celor cu cea mai
  mare fracție, începând de sus. E regula odd-chip-ului pe care o folosește
  deja orice cameră live — și motivul pentru care o egalitate poate fi plătită
  la un dolar diferență.

**Exemplu.** Unsprezece înscriși la 25 $ fac un pot de 275 $. Părțile exacte
sunt 137,50 $ / 82,50 $ / 55 $. Rotunjite fiecare separat ar da 138 + 83 + 55 =
276 $, deci un dolar pe care nu l-a pus nimeni. Împărțite corect: **138 $ /
82 $ / 55 $**, care fac exact 275 $.

## 7. Last longer

Pe lângă cursele de puncte merge un last longer, care pune o întrebare
diferită: nu cât de bine ai alergat într-un sezon, ci **cine mai era în joc la
două dimineața**.

- Turneul: **Daily Main de 54 $ de pe GGPoker**. Numele, camera și buy-in-ul
  trebuie să corespundă toate trei — un satelit sau un Mini cu același nume nu
  e el.
- O seară contează doar dacă **cel puțin doi** înscriși în challenge au
  jucat-o. Un singur om într-un turneu nu e un last longer; altfel fiecare
  seară în care a apărut unul singur ar intra în cărți ca o victorie.
- Câștigă cel care termină pe locul cel mai bun din grup. Dacă datele arată doi
  oameni pe același loc, se afișează amândoi — asta nu se poate întâmpla
  într-un turneu, deci înseamnă că s-a tastat greșit ceva.
- Clasamentul last longer se face **pe seri câștigate**, nu pe procent: un
  procent din patru seri e o propoziție despre patru seri. Coloana cu seri
  jucate e acolo pentru cine vrea să judece singur.

## 8. Titluri

Clasamentul are ceva de spus doar primului. Titlurile au ceva de spus și
celorlalți: se citesc din aceleași rezultate, se decid, nu se votează, și
fiecare întreabă ceva ce punctele ignoră intenționat. Fiecare titlu e ținut de
**exact un jucător sau de nimeni**; egalitățile se sparg alfabetic.

| Titlu | Cum se câștigă |
|---|---|
| 🗡️ **Giant Killer** | Cea mai bună clasare în cel mai mare field jucat de cineva în perioada respectivă. Întâi cel mai mare field, apoi locul cel mai bun din el. Field-ul e cel mai mare al perioadei, nu al fiecăruia — titlul e pentru cine a mers adânc în camera de care se temea toată lumea. |
| 🎯 **Bounty Hunter** | Cea mai mare parte din total venită din termenul de bounty: puncte din bounty împărțite la puncte totale. |
| 📏 **Mr. Consistent** | Cota plină cea mai uniformă. Împrăștierea scorurilor care contează raportată la media lor, deci inegalitate față de propriul nivel, nu în puncte absolute. Cere cotă plină și cel puțin un alt jucător cu cotă plină. |
| 🎸 **One Hit Wonder** | Totalul care se sprijină cel mai tare pe o singură seară: cel mai bun scor împărțit la puncte totale. Aceleași condiții de cotă. |

Cota plină e o condiție, nu un detaliu: cineva cu trei rezultate are trei seri
care se întâmplă să semene. Iar pragul de „cel puțin doi candidați" există
pentru că, într-o lună de început, singurul om care și-a umplut cele zece ar
lua dintr-o dată și cea mai uniformă lună din competiție și cea mai
dezechilibrată — lucruri care nu pot fi adevărate amândouă despre cineva.

## 9. Calendarul sezonului

- **Sezonul 2027** sunt douăsprezece curse lunare, ianuarie–decembrie 2027,
  plus cursa anuală peste tot anul.
- **Decembrie 2026 e o rundă lunară de deschidere.** Se joacă normal și se
  plătește normal, dar **nu intră în cursa anuală 2027** — un an e un an.
- Cele douăsprezece luni sunt douăsprezece competiții separate de la bun
  început. Poți intra în oricare dintre ele fără să intri în celelalte.

## 10. Ce trimiți pentru fiecare rezultat

Data · turneul · camera · **field-ul (N)** · locul (R) · buy-in-ul ·
bounty-urile încasate · cash-ul (fără bounty-uri).

Field-ul și separarea bounty/cash sunt cele două pe care oamenii le uită și
fără care rezultatul nu poate fi punctat.

---

*Punctajul, clasamentul, cutoff-ul și împărțirea premiilor sunt calculate de
leaderboard-ul din snapper.poker, din aceleași formule scrise mai sus. Orice
rând din clasament poate fi desfăcut până la rezultatele care îl compun — o
sumă fără calcul arătat e cel mai scurt drum spre o ceartă despre dacă tabelul
e corect.*
