# Przed publikacją (v30)

W Renderze → Environment ustaw:

| zmienna | po co |
| --- | --- |
| `ADMIN_TOKEN` | długi, nowy sekret; bez niego panel admina nie działa |
| `TERMINAL_PASSWORD` | długie, nowe hasło; bez niego komendy terminala nie działają |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | darmowy Render: trwały zapis kont (baza Redis na upstash.com, wartości z sekcji REST API) |
| `DATA_DIR` | płatny Render z dyskiem trwałym zamiast Upstash: ścieżka montowania dysku |

W logu startu powinno być `[accounts] zapis: Upstash + plik` (przy Upstash).
Terminal (klawisz ~): `/wycisz`, `/odcisz`, `/usunkonto`. Lista słów filtra: `moderation.js`.

# Cast & Catch – struktura projektu

Gra jest teraz złożona z małych plików w `src/`. Komenda `node build.js` skleja je
z powrotem w jeden `index2.html` – identyczny bajt w bajt z oryginałem
(sha256 `a083644d…6357`).

```
build.js              skleja src/ -> index2.html   (node build.js [nazwa.html] [--watch])
server.js             bez zmian
src/
  template.html       szkielet strony + linie {{include ...}}
  css/style.css
  html/               hud, czat+hotbar, menu+okna modalne, menu główne
  js/game/            cała logika gry, pliki 01..22 w kolejności jak w oryginale
  js/addons/          torches-bgm.js (osobny blok POZA funkcją gry)
```

## Zasady (ważne, żeby nic się nie zepsuło)

1. **Kolejność ma znaczenie.** Pliki w `js/game/` są sklejane alfabetycznie (01-, 02-, …),
   czyli dokładnie w kolejności z oryginału. Nowy plik: nadaj mu numer w odpowiednim miejscu.
2. **Wszystkie pliki z `js/game/` to jedna funkcja `(() => { … })()`** i dzielą wspólne
   zmienne (`state`, `player`, `ctx`…). Dlatego nie ma tu `import`/`export`
   i nie należy zamieniać ich na zwykłe osobne `<script>` – zmieniłoby to zasięg zmiennych.
3. `js/addons/` leży **poza** tą funkcją i nie widzi zmiennych gry – tak samo jak dotąd.
4. Po każdej zmianie: `npm run build` (albo `npm run build:watch` w osobnym terminalu).
5. `server.js` szuka plików z `HTML_CANDIDATES` – domyślny `index2.html` (wynik `node build.js`) jest teraz na pierwszym miejscu.

## Uruchomienie serwera

```
ADMIN_TOKEN=twoj-dlugi-sekret node server.js
```

| zmienna | znaczenie |
| --- | --- |
| `ADMIN_TOKEN` | token admina; **bez niego panel admina jest wyłączony**. W grze: przycisk „Admin panel” → wpisz token |
| `ALLOWED_ORIGINS` | opcjonalnie lista originów (np. `https://moja-gra.pl`), inne są odrzucane |
| `TRUST_PROXY=1` | bierz IP z `X-Forwarded-For` (gdy gra stoi za tunelem / proxy) |
| `PORT`, `HOST`, `MAX_CLIENTS`, `MAX_CONN_PER_IP` | adres i limity połączeń |

Konta: PIN min. 4 znaki, trzymany jako hash (scrypt); stare PIN-y jawnym tekstem są migrowane
przy pierwszym logowaniu. Konto sprzed zmian **bez PIN-u** trzeba przejąć, ustawiając PIN.
Limity postępu (skoki $/lvl) są na górze `server.js` – stałe `GAIN_*` i `NEW_ACCOUNT_*`.

## Pomost i plaże (strefa morska)

- **Łodzie** (`BOATS` w `08-world-data.js`, rysowanie w `18-render-entities.js`): zacumowana „Mewa” i „Stokrotka II”
  przy pomoście, pływające „Zefir”, „Fala” i „Stara Wdowa” oraz nocny **Szary Albatros** (widoczny nocą, podczas
  Zaćmienia i Krwawego Księżyca). Dodasz własną łódź jednym wpisem w `BOATS` (`mode: 'moor'` lub `'patrol'`).
- **NPC-e z lore** (`kind: 'lore'` w `NPCS`): Kapitan Salwa, Latarnik Orzech, Siatkarka Mewa, Stary Bosman i Pip.
  Każdy ma 3 opowieści (`loreKeys` → teksty w `02-i18n.js`, PL i EN); kolejna rozmowa daje kolejną opowieść.
- **Plaża**: latarnia (z wirującym światłem nocą), ognisko, wyciągnięta łódź, stojak z sieciami, parasole,
  muszle, driftwood, boje na wodzie i mewy.
- Strefa morska nadal wymaga Licencji Morskiej, więc plaża i pomost są dostępne po jej odblokowaniu.

## Wyspa Run i enchanty na wędki

- **Dojazd:** Kapitan Salwa (koniec pomostu) ma przycisk „Rejs na Wyspę Run”; z wyspy wraca się u Przewoźniczki Nerida.
  Wyspa leży na morzu, więc pieszo się na nią nie dojdzie. Wymaga Licencji Morskiej jak reszta strefy.
- **Ołtarz (Zaklinaczka Iva):** zakładka „Ofiara” zamienia ryby z ładowni w **Esencję Run**
  (`wartość × mnożnik mutacji × mnożnik eventu × ESSENCE_PER_VALUE`), zakładka „Zaklinanie” kupuje enchanty za Esencję + gotówkę.
- **Enchanty** (`ENCHANTS` w `03-game-data.js`, logika i UI w `12b-enchants.js`): Szybkie Branie, Pewna Ręka, Żelazny Chwyt,
  Złoty Dotyk, Szczęście Łowcy, Mutagen, Mądrość Głębin. Poziomy 1–3, sloty zależą od wędki (`ENCHANT_SLOTS`: Polowa 1 … Szklana Otchłań 4).
  Koszty poziomów: `ENCHANT_COSTS`. Usunięcie enchantu zwraca 50% wydanej Esencji.
- **Serwer** waliduje `essence` i `rodEnchants` (znane id, poziomy, sloty, tylko posiadane wędki) i przycina nierealne skoki
  (`GAIN_*_ESSENCE`, `GAIN_*_ENCHANT_LVLS`, `NEW_ACCOUNT_MAX_*` na górze `server.js`).

## Rozszerzona mapa, łodzie i głębina

- **Mapa** ma teraz 84×34 kafli (`COLS` w `01-config.js` i w `server.js` – zmieniaj w obu miejscach). Dodane morze ma wrak „Albatrosa”,
  skały, boje i więcej statków. **Wyspa Run** stoi dalej na wschodzie (`ENCHANT_ISLE` w `08-world-data.js`).
- **Łodzie gracza** (`PLAYER_BOATS` w `03-game-data.js`, logika i sklep w `12c-boats.js`): Szkutnik Dąb na plaży sprzedaje 4 łodzie
  (wiosłowa, kuter, jacht, trawler) z wymaganiem poziomu. Podejdź do zacumowanej łodzi przy pomoście i naciśnij **E**, żeby wsiąść,
  steruj **WASD**, rzucaj wędkę kliknięciem, **E** zejdzie na ląd (przy brzegu, pomoście albo wyspie). Łódź zostaje tam, gdzie ją zostawisz;
  u Szkutnika możesz ją przywołać do przystani. Prom Kapitana/Nerida zabiera tylko pieszych.
- **Łódź daje:** prędkość, większą ładownię (tylko na pokładzie) i lepsze szanse na rzadkie ryby na morzu.
- **Głębina** (≥ `DEEP_MIN_TILES` = 8 kafli od brzegu, pomostu i wyspy): rzut z łodzi na pełne morze łowi nowe ryby
  (tuńczyk, marlin, rekin młot, wstęgornik, kałamarnica olbrzymia). Tylko łódź pozwala tam sięgnąć.
- **Serwer** akceptuje łódź tylko wtedy, gdy gracza było na nią stać (`BOAT_INFO`: cena ≤ zarobione, poziom ≥ wymagany),
  przycina jej pozycję do mapy i pokazuje ją innym graczom.

## Progi poziomów lokacji i Wyspa Zgasłej Latarni

- **Wymagany poziom** (`AREA_ACCESS` i `LICENSES` w `01-config.js`): Pomost/Morze **LV.3**, Szepczące Bagna **LV.7**, Kopalnia Szklanych Głębin **LV.10**.
  Wymagania zleceń (`requiredQuestIndex`) i ceny licencji bez zmian. Poziom trzeba zmienić w obu miejscach (obszar + licencja).
- **Wyspa Zgasłej Latarni** (`ISLET` w `08-world-data.js`, rysowanie w `19-render-world.js`): mała wysepka daleko na wschodzie, za Wyspą Run.
  Wymaga **LV.1** + ukończenia zlecenia pobocznego **„Tran dla Zgasłej Latarni”** (`ISLE_QUEST` w `01-config.js`).
  Obszar `islet` jest w `ISLET_ACCESS` (a nie w `AREA_ACCESS`, bo ta lista służy do licencji).
- **Zlecenie poboczne** jest niezależne od głównego łańcucha zleceń: pola `state.isleQuest` (0 = brak, 1 = w toku, 2 = ukończone)
  i `state.isleQuestProgress`. Bierze je się u Kapitana Salwy (koniec pomostu); liczą się ryby z morza i głębiny (`addIsleQuestProgress` w `11-fishing.js`).
  Serwer zapisuje oba pola (`server.js`, profil konta).
- **Dojazd:** po ukończeniu zlecenia Kapitan Salwa ma drugi przycisk rejsu (`ferries` w `NPCS`). Wraca się u Pustelnika Tobiasza.
  Łodzią gracza też da się dopłynąć, ale zejście na ląd jest zablokowane do czasu ukończenia zlecenia.
- **Lore:** Pustelnik Tobiasz (`isletLore1..4`) oraz nowa opowieść Kapitana (`capLore6`), teksty PL i EN w `02-i18n.js`.

## Wyspa Run i Wyspa Zgasłej Latarni – nowa zawartość

- **Wędki** (sklep `shop: 'isle'`, Kowalka Run Astrid): Runiczna (LV.18), Burzowa (LV.24), Harpun Lewiatana (LV.30). Pole `minLevel` w `RODS` blokuje zakup.
- **Przynęty** (Alchemik Przynęt Fiolek): Krewetka Runiczna, Meduza Księżycowa, Tran Lewiatana. Przynęty mają teraz pole `shop` – wioska i wyspa pokazują tylko swoje.
- **Zlecenia NPC** (`NPC_QUESTS` w `03-game-data.js`, logika w `12d-npc-quests.js`): Rozbitek Jonas, Kartografka Selene i Poławiaczka Kora (wszyscy na Wyspie Zgasłej Latarni), po 3 zlecenia w łańcuchu. Postęp w `state.npcQuests`.
- **server.js**: dodane nowe wędki, przynęty i sloty enchantów do białych list oraz `npcQuests` (`NPC_QUEST_TARGETS` musi zgadzać się z `NPC_QUESTS`). Po aktualizacji zrestartuj serwer.
- Nowa wędka/przynęta/zlecenie = dopisz w `03-game-data.js` **i** w białej liście w `server.js`.

## Tryb mobilny

- `src/html/touch-controls.html` – joystick (lewy dolny róg), przycisk **RZUĆ / ZATNIJ / CIĄGNIJ**, przycisk **E** (rozmowa z NPC, wsiadanie na łódź i schodzenie na ląd) oraz ekwipunek.
- Tryb włącza się sam na ekranie dotykowym (`body.touch`). Na PC włączysz go ręcznie: ⚙ → STEROWANIE DOTYKOWE (AUTO / WŁ. / WYŁ.) albo `?touch=1` w adresie; `body.compact` = telefon lub wąskie okno.
- Tap w świat = rzut wędki w to miejsce. Czat pod 💬, muzyka i lista graczy w menu ⚙.
- `VIEW_ZOOM` jest liczony w `resizeCanvas()` – na małych ekranach widać więcej mapy.

## Poziomy, wędki i łowiska

- **XP** – stałe `XP_CURVE_*`, `XP_CATCH_MULT`, `XP_NEW_SPECIES_BONUS` na górze `01-config.js`. Serwer nie liczy krzywej XP (tylko limituje skoki poziomu), więc wystarczy zmiana po stronie klienta.
- **Łowiska** – `WATER_MIN_POWER` w `03-game-data.js` (klucze: `lake`, `sea`, `swamp`, `canyon`, `deep`). Porównywane z `RODS[].power`. Nowa wędka sama trafia do odpowiednich łowisk.
- **Sprzedaż łodzi** – `BOAT_SELL_RATE` musi być taki sam w `03-game-data.js` i w `server.js`.

## Original island soundtrack

The game includes six original instrumental looping tracks in `assets/music/`. The client switches tracks by location and crossfades between them after the player's first interaction (browser autoplay policy). Music ON/OFF and volume are saved locally in the browser. The tracks were composed and synthesized specifically for this project; they do not use third-party samples or borrowed melodies.

- `home-island.mp3` — starting island and lake
- `open-sea.mp3` — open water and sea pier
- `whispering-swamp.mp3` — Whispering Swamp
- `glass-deeps.mp3` — Glass Deeps Mine and cave entrance
- `rune-isle.mp3` — Rune Isle
- `dimlight-isle.mp3` — Dimlight Isle
