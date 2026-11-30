# Apartamenty Tajlandia

Strona z ofertą apartamentów i willi w Tajlandii (Phuket, Krabi, Koh Samui, Bangkok, Chiang Mai). Wersja 1: przykładowe dane, formularz zapytania wysyłany do prostego API.

| Katalog | Co to jest | Hosting |
|---|---|---|
| `frontend/` | Frontend: Angular 22 (moduły NgModule, routing, lazy loading), Tailwind CSS 4, tłumaczenia PL/EN przez Angular i18n | Vercel lub Cloudflare Pages |
| `backend/` | Backend: Node.js + Express 5, przyjmuje zapytania z formularzy | Render (plan darmowy) |

## Wymagania

- Node.js 22 (minimum 20.19) i npm

## Uruchomienie lokalne

W dwóch terminalach:

```bash
# 1. API (http://localhost:3000)
cd backend
npm install
npm run dev

# 2. Frontend (http://localhost:4200)
cd frontend
npm install
npm start
```

Skrót: w obu katalogach `./go` instaluje zależności (jeśli ich brakuje) i uruchamia serwer.

Wersję angielską uruchomisz osobno: `npm run start:en` (http://localhost:4201). W trybie deweloperskim przełącznik PL/EN prowadzi do adresów `/pl/...` i `/en/...`, które działają dopiero w wersji zbudowanej (patrz niżej).

Testy: `npm test` w katalogu `backend/` oraz w `frontend/`.

## Strony

- `/`: strona główna (wyszukiwarka, wyróżnione apartamenty, kierunki)
- `/apartamenty`: lista z filtrem (miasto, liczba osób, cena, termin) i sortowaniem; filtry są zapisywane w adresie, np. `/apartamenty?miasto=krabi&goscie=2`
- `/apartamenty/:slug`: galeria, opis, udogodnienia, mapa, kalendarz dostępności, formularz zapytania z wyliczeniem ceny
- `/kontakt`: WhatsApp, e-mail, formularz kontaktowy

## Struktura frontendu (`frontend/src/app`)

- `core/`: modele, konfiguracja (`config/site.config.ts`: e-mail, WhatsApp), serwisy, warstwa danych
  - `data/apartment-repository.ts`: kontrakt dostępu do danych używany przez wszystkie strony
  - `data/static-apartment-repository.ts` + `data/sample-data.ts`: obecna implementacja na przykładowych danych
- `shared/`: wspólne komponenty (nagłówek, stopka, karta apartamentu, formularz zapytania, okno statusu)
- `features/`: moduły stron ładowane leniwie (`home`, `apartments`, `contact`, `not-found`)

**Podpięcie Supabase:** napisz klasę `SupabaseApartmentRepository extends ApartmentRepository` i podmień provider w `core/core-module.ts`. Komponenty się nie zmieniają. Filtrowanie, sortowanie i liczenie apartamentów w miastach powinno odbywać się w bazie (indeksy na `city`, `max_guests`, `price_per_night`), a nie w przeglądarce.

## Tłumaczenia (PL/EN)

- Teksty w szablonach mają atrybut `i18n="@@id"`, teksty w kodzie TypeScript używają `$localize`.
- Język źródłowy: polski. Tłumaczenie angielskie: `frontend/src/locale/messages.en.json`.
- Po dodaniu nowych tekstów: `npm run i18n:extract` (tworzy `src/locale/messages.pl.json`), dopisz brakujące klucze do `messages.en.json`. Build kończy się błędem, jeśli brakuje tłumaczenia.
- Treści z danych (opisy apartamentów, nazwy miast) mają pola `{ pl, en }` i są wybierane przez pipe `loc`.

## API (`backend/`)

- `GET /api/health`: sprawdzenie stanu
- `POST /api/inquiries`: zapytanie o rezerwację (`type: "booking"`) lub kontakt (`type: "contact"`)

Zabezpieczenia: walidacja danych (zod), limit 120 żądań/min na IP oraz 5 zapytań na 10 min na IP, blokada ponownego wysłania tego samego zapytania przez 2 minuty, pole-pułapka na boty, limit rozmiaru żądania 10 kB, nagłówki `helmet`, CORS tylko dla dozwolonych domen.

Na razie zapytanie jest tylko zapisywane w logu serwera (`src/store/log-inquiry-store.js`). Później wystarczy podmienić magazyn na zapis w Supabase z tą samą metodą `save()`.

Zmienne środowiskowe:

| Zmienna | Opis | Domyślnie |
|---|---|---|
| `PORT` | port serwera | `3000` |
| `CORS_ORIGINS` | dozwolone adresy frontendu, rozdzielone przecinkami | `http://localhost:4200,http://localhost:4201` |

## Wdrożenie

### Backend na Render

1. Na [render.com](https://render.com) zaloguj się kontem GitHub, wybierz **New > Blueprint** i wskaż to repozytorium. Plik `render.yaml` skonfiguruje usługę (katalog `backend/`, plan darmowy, health check).
2. W zmiennej `CORS_ORIGINS` wpisz adres frontendu (np. `https://apartamenty-tajlandia.vercel.app`).
3. Adres API (np. `https://apartamenty-tajlandia-api.onrender.com`) wpisz w `frontend/src/environments/environment.ts` (`apiUrl`), jeśli różni się od obecnego.

Darmowy plan usypia serwis po bezczynności; pierwsze zapytanie może trwać do ok. minuty. Formularz pokazuje wtedy okno z informacją o oczekiwaniu.

### Frontend na Vercel

1. Na [vercel.com](https://vercel.com) zaimportuj repozytorium i ustaw **Root Directory** na `frontend`.
2. Nic więcej nie trzeba: `frontend/vercel.json` ustawia komendę budowania, katalog wynikowy oraz przekierowania (`/` → `/pl/`, obsługa odświeżania podstron dla `/pl/*` i `/en/*`).

### Frontend na Cloudflare Pages (alternatywa)

Root directory: `frontend`, build command: `npm run build`, output directory: `dist/web/browser`. Plik `_redirects` jest generowany automatycznie podczas budowania.

Build produkcyjny (`npm run build` w `frontend/`) tworzy dwie wersje: `dist/web/browser/pl/` i `dist/web/browser/en/`.
