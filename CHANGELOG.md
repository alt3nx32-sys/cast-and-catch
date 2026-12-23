# v30: przygotowanie do publikacji

- Usunięte domyślne hasła: ustaw `ADMIN_TOKEN` i `TERMINAL_PASSWORD`.
- Trwały zapis kont w Upstash (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) lub `DATA_DIR`.
- Czat: tylko zalogowani, filtr wulgaryzmów, blokada powtórek, `/wycisz`, `/odcisz`, `/usunkonto`.
- Informacja o prywatności w menu.
- Nowy plik `moderation.js` – wdróż go razem z `server.js` i `index2.html`.

# v29: poprawki wysp

- Nazwa strefy w HUD liczy się z aktualnego położenia wysp (bagna i kopalnia pokazywały „wioskę”, a części wioski bagna/kopalnię).
- Pomosty na bagnach i w kopalni są rysowane tam, gdzie da się po nich chodzić.
- Pomost Wyspy Run: dłuższy, z deskami i palami.
- Wyspa z wejściem do jaskini: skały, trawa, kryształy, ścieżka.
- Usunięty uskok w rogu wybrzeża głównej wyspy i cienkie żółte linie na morzu.
- Wdróż razem `server.js` i nowy `index2.html`.

# v27 + zawartość z paczki „kosmetyki”

Po zmianach w `src/` uruchom `node build.js`. **Wdróż razem `server.js` i nowy `index2.html`.**

- **Kosmetyki postaci:** czapki Pirat, Czarodziej, Kowboj, Słuchawki, Kocie uszy; stroje Garnitur i Paski; aury Serca, Ogień, Śnieg; 4 nowe kolory skina. Serwer (`server.js`) zna już nowe ID, więc nie są odrzucane przy zapisie.
- **Minimapa** (`19b-minimap.js`): róg ekranu, klawisz **M** lub kliknięcie powiększa. Pokazuje wyspy, pomost, graczy online, Twoją zacumowaną łódź i Ciebie.
- **Poprawione opisy kierunków:** bagna są na zachodzie, a Zgasła Latarnia na północy (kompas, zlecenie Kapitana, opis licencji, zlecenie q4).
- **Tytuły (serwer):** przy logowaniu liczy się aktywny tytuł zapisany na serwerze; tytuły OG/ADMIN nadane przez admina zostają na koncie.
- **Nie przeniesiono** z „kosmetyk”: wybór własnego serwera (komenda `/serwer`, adres lokalny), bo v27 usunęło go celowo (wymuszone połączenie z Render).
- Plik serwera nazywa się teraz `server.js` (w paczce v27 był `server.js.js`).

# Shiny Totem i pogoda Lśniące Niebo

- Totemiarz sprzedaje **Shiny Totem** ($15 000).
- Pogoda **Lśniące Niebo** (5 min, cały serwer, tylko z totemu): 2.5x luck, mutacja **Shiny** 2x $ (50% szans na połów).
- Wdróż razem `server.js` i nowy `index2.html`.

# v24: wymuszone połączenie, Totemiarz i pogoda Wrath

- Gra łączy się zawsze z `wss://cast-and-catch.onrender.com`. Usunięte: tryb offline, pole adresu w oknie konta, komenda `/serwer`. Po zerwaniu połączenia gra wraca do menu i ponawia próbę co 3 s.
- **Totemiarz** obok Merchanta sprzedaje **Wrath Totem** ($30 000). Użycie u niego lub z ekwipunku.
- Pogoda **Gniew Otchłani** (5 min, cały serwer, tylko z totemu): 3x luck (rzadkie ryby i mutacje), mutacja **Wrath** 2.5x $ (35% szans na połów w tej pogodzie).
- Wdróż razem `server.js` i nowy `index2.html`.

# Poprawki po zgłoszeniach testera (XP, tytuły, ceny wędek)

Po zmianach w `src/` uruchom `node build.js`. **Wdróż nowy `server.js` na Render** – dwie z trzech poprawek są w nim.

| Problem | Przyczyna | Poprawka |
|---|---|---|
| „Potrzebowałem 15k XP, miałem 19k i nagle 0” | Po zmianie krzywej XP klient przelicza stare XP na kilka poziomów naraz. Serwer widział skok większy niż „+3 poziomy” i w `clampProgress` **zerował XP**. | `server.js`: limit liczony w łącznym XP (`totalXp`), dawna reguła poziomów zostaje, a przy przekroczeniu postęp jest tylko obcinany do limitu – nigdy zerowany. Krzywa XP w serwerze (`XP_CURVE_*`) musi być zgodna z `01-config.js`. Utraconego XP nie da się odzyskać automatycznie (można go nadać w panelu admina). |
| Tytuł (np. Mędrzec Bagien) dostępny poniżej wymaganego LV | `server.js` odblokowywał tytuł, gdy spełniony był poziom **LUB** zarobki. Klient dodatkowo trzymał stare odblokowania w `unlockedTitles`. | `server.js`: poziom **ORAZ** zarobki. Klient (`13-modals-profile.js`, `isTitleAvailable`): tytuły zwykłe zależą tylko od aktualnych statystyk; stare wpisy nie odblokowują. Serwer przy następnym zapisie cofa też źle odblokowane tytuły. |
| Wędki za tanie | – | Ceny ok. ×2 w `03-game-data.js`: Stalowa 460→900, Tytanowa 1650→3200, Torfowa 1080→2200, Kieł 2650→5500, Kwarcowa 3350→7000, Otchłań 5800→12000, Runiczna 7200→15000, Burzowa 9800→21000, Harpun 14500→32000. Serwer nie sprawdza cen wędek, więc nic więcej nie trzeba zmieniać. |

# Aktualizacja: menu, telefon, XP, wędki, Szkutnik

Po zmianach w `src/` uruchom `node build.js`. **Zrestartuj też serwer** (zmiana w `server.js`).

| Zmiana | Pliki | Opis |
|---|---|---|
| Menu: tylko online | `01-config.js` (`SERVER_WS_URL`), `15-main-menu-and-view.js`, `21-input.js`, `src/html/main-menu.html`, `server.js` | usunięte pole adresu i wybór serwera; przycisk WEJDŹ DO GRY zawsze łączy z `wss://cast-and-catch.onrender.com`. Pod przyciskiem jest wskaźnik: sprawdzanie / budzenie serwera / online (z liczbą graczy) / niedostępny. Jeśli serwer nie odpowiada, pojawia się awaryjny przycisk GRAJ OFFLINE. `/health` dostał nagłówek CORS, żeby menu mogło czytać liczbę graczy (**zrestartuj / wdróż serwer**). |
| Nowe menu startowe | `src/html/main-menu.html`, `src/css/style.css` (koniec pliku), `15-main-menu-and-view.js`, `02-i18n.js` | animowane morze i ryby, logo, karta „Witaj z powrotem” (ostatnie konto, LV i gotówka), duży przycisk gry, serwer w rozwijanej sekcji, losowa wskazówka. Wszystkie dotychczasowe `id` zostały, więc logika przycisków się nie zmieniła. |
| Większe przyciski na telefonie | `src/css/style.css` | joystick 104→132 px, RZUĆ 72→100, E 52→76, ekwipunek 42→62, ⚙ i 💬 36→48, sloty hotbaru 42→54; przyciski w oknach i menu ⚙ mają min. 46 px wysokości. |
| Szybszy level | `01-config.js` (`XP_*`), `05-state.js`, `11-fishing.js` | krzywa łagodniejsza (`100·1.22^(lvl-1) + 30·(lvl-1)` zamiast `140·1.42^… + 45·…`), XP za rybę ×2, +40 XP za pierwszy złowiony gatunek. Orientacyjnie do LV.10 trzeba ok. 5× mniej połowów, do LV.30 ok. 100× mniej (wcześniej praktycznie nieosiągalne). Stałe są na górze `01-config.js`. |
| Wędki a łowiska | `03-game-data.js` (`WATER_MIN_POWER`), `11-fishing.js`, `14-modals-inventory-npc.js`, `02-i18n.js` | minimalna moc wędki: jezioro 1, morze 3, bagna 4, kopalnia 7, głębina 8. Za słaba wędka nie zarzuci (komunikat podaje, jaka jest potrzebna). W sklepie wędkarza każda wędka ma linię „Łowiska”. |
| Szkutnik / łódź | `12c-boats.js`, `03-game-data.js` (`BOAT_SELL_RATE`), `server.js` | nowy przycisk SPRZEDAJ (zwrot 60%, z potwierdzeniem drugim kliknięciem); zacumowana łódź gracza nie ma już „widmowego” członka załogi. Serwer pozwala na wzrost gotówki o taki zwrot (bez tego cofnąłby go jako nielegalny przyrost). |

# Zmiany względem wersji v5 (cast-and-catch-v5.zip)

Wszystkie zmiany są w `src/` (po edycji uruchom `node build.js`, który skleja `index2.html`) oraz w `server.js`.

## 1. Nowa zawartość: wyspy (wędki, przynęty, NPC, zlecenia)

| Plik | Co zmieniono |
|---|---|
| `src/js/game/03-game-data.js` | 3 nowe wędki w `RODS` (`runic`, `stormcaller`, `leviathan`, `shop: 'isle'`, pole `minLevel`); 3 nowe przynęty w `BAITS` (`rune_shrimp`, `moon_jelly`, `leviathan_oil`) i pole `shop` przy starych (`'village'`); sloty enchantów w `ENCHANT_SLOTS`; na końcu pliku `NPC_QUESTS` (9 zleceń), `NPC_QUEST_BY_ID` i `sanitizeNpcQuests()` |
| `src/js/game/08-world-data.js` | nowi NPC: Kowalka Run Astrid i Alchemik Fiolek (Wyspa Run), Rozbitek Jonas, Kartografka Selene i Poławiaczka Kora (Wyspa Zgasłej Latarni); `shop: 'village'` przy `bait_vendor` |
| `src/js/game/12d-npc-quests.js` | **nowy plik**: postęp zleceń (`addNpcQuestProgress`), nagrody, okno rozmowy (`openNpcQuestModal`) |
| `src/js/game/11-fishing.js` | w `completeCatch` jedno wywołanie `addNpcQuestProgress(...)` |
| `src/js/game/14-modals-inventory-npc.js` | obsługa `kind: 'npcquest'`; sklep przynęt filtruje po `npc.shop`; blokada zakupu wędki poziomem (🔒 LV.x); w Ekwipunku nowa sekcja **NARZĘDZIA** |
| `src/js/game/05-state.js` | pole `npcQuests` w stanie i w `sanitizeGameState` |
| `src/js/game/17-hud.js` | aktywne zlecenia NPC pod głównym questem |
| `server.js` | nowe wędki, przynęty i sloty enchantów w białych listach; `NPC_QUEST_TARGETS` + `pickNpcQuests()`; `npcQuests` w `sanitizeProfile` (**po zmianie zrestartuj serwer**) |

## 2. Tryb mobilny

| Plik | Co zmieniono |
|---|---|
| `src/html/touch-controls.html` | **nowy plik**: joystick, przyciski RZUĆ / E / ekwipunek, ikona czatu |
| `src/template.html` | meta viewport (bez zoomu, `viewport-fit=cover`), `theme-color`, include `touch-controls.html` |
| `src/css/style.css` | na końcu pliku: pozycje HUD ze `safe-area`, tryb `body.touch` / `body.compact` / `body.portrait`, style joysticka i przycisków, pełnoekranowe okna na małych ekranach |
| `src/html/hud.html`, `chat-hotbar.html`, `menus-modals.html`, `main-menu.html` | mniejsze paddingi i czcionki, nowe `id` (`hud-top`, `gear-wrap`, `quest-hud`…), przyciski w menu ⚙: GRACZE ONLINE, MUZYKA, STEROWANIE DOTYKOWE |
| `src/js/game/01-config.js` | `VIEW_ZOOM` z `const` na `let` |
| `src/js/game/15-main-menu-and-view.js` | w `resizeCanvas()` zoom liczony z rozmiaru ekranu |
| `src/js/game/06-runtime.js` | `joy`, `touchMode`, `touchPref` (zapis w `localStorage` pod `cc_touch`, też `?touch=1`) |
| `src/js/game/20-game-loop.js` | wejście z joysticka dodawane do ruchu (działa też na łodzi) |
| `src/js/game/21-input.js` | `handleCanvasPress` (tap = rzut), zdarzenia pointer, joystick, przyciski dotykowe, przełączniki; E wywołuje `handleInteract()` (NPC, wsiadanie na łódź, zejście na ląd) |
| `src/js/game/17-hud.js` | etykieta przycisku rzutu wg fazy łowienia, widoczność przycisku E, teksty w menu |
| `src/js/game/22-boot.js` | `applyUiMode()` przed pierwszym `resizeCanvas()` |

## 3. Licznik FPS

- `src/html/hud.html` – element `#fps-counter`; `src/html/menus-modals.html` – przycisk ⚙ → LICZNIK FPS.
- `src/js/game/20-game-loop.js` – pomiar na początku `tick()` (FPS i najdłuższa klatka w ms, odświeżanie co 0,5 s, kolor zielony / żółty / czerwony).
- `src/js/game/06-runtime.js` (`showFps`, `fpsStat`), `21-input.js` (przełącznik, zapis w `localStorage` pod `cc_fps`), `17-hud.js` (etykieta), `src/css/style.css` (pozycja).

## 4. Nowy wygląd awatara i wędek

| Plik | Co zmieniono |
|---|---|
| `src/js/game/18-render-entities.js` | `drawCharacterEntity` przepisany: korpus ze strojem, ręce (jedna trzyma wędkę), buty z animacją kroku, oddychanie, mruganie, oczy z odblaskiem, rumieńce, buzia (otwarta przy braniu), nowe czapki i aury. Nowy argument `opts` (`moving`, `hideLabel`). `drawRodVisual` przepisany: tablice `ROD_STYLE` i `ROD_BOBBER`, dodatki zależne od modelu wędki (obręcz, mech, kieł, kryształ, poświata, runy, błyskawice, spirala z haczykiem) i kolor spławika |
| `src/js/game/01-config.js` | `SKIN_COLORS` (+4), `SKIN_HATS` (+bucket, straw, beanie, captain), `SKIN_AURAS` (+sparkle, bubbles), nowe `SKIN_OUTFITS` (jacket, vest, raincoat, hoodie) |
| `src/js/game/05-state.js` | pole `skin.outfit` w stanie i walidacji |
| `src/js/game/13-modals-profile.js` | okno „Nick i Skin”: podgląd postaci na żywo (`drawSkinPreview`), wybór stroju, polskie/angielskie nazwy opcji (`SKIN_NAMES`) |
| `src/js/game/19-render-world.js` | przekazanie `opts` do awatarów; chodzenie z joystickiem też animuje postać |
| `src/js/game/06-runtime.js` | `ctx` z `const` na `let` (potrzebne do podglądu) |
| `server.js` | te same listy skinów, pole `outfit` w czterech miejscach walidacji (**po zmianie zrestartuj serwer**, inaczej nowe opcje wrócą do domyślnych) |

## 5. Inne

- Narzędzia (Latarnia Bagienna, Zanęta Ziołowa, Rękawice Kwarcowe, Magnes Głębinowy): nie zmieniałem logiki, bo nie udało mi się odtworzyć błędu. Dodałem tylko ich widoczność w Ekwipunku.
- `README.md` – opis nowej zawartości i trybu mobilnego.
