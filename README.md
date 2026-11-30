# Apartamenty Tajlandia

Strona ze sprzedażą nieruchomości w Tajlandii dla cudzoziemców: apartamenty (condo), wille, domy i działki w Phuket, Krabi, Koh Samui, Bangkoku i Chiang Mai. Ceny w USD, 5 języków (PL, EN, RU, DE, ZH), panel administracyjny, zapytania o oferty z powiadomieniem e-mail i WhatsApp.

| Katalog | Co to jest | Hosting |
|---|---|---|
| `frontend/` | Angular 22 (moduły NgModule, routing, lazy loading), Tailwind CSS 4, tłumaczenia przez Angular i18n | Vercel lub Cloudflare Pages |
| `backend/` | Node.js + Express 5, MongoDB (Atlas) | Render (plan darmowy) |

## Wymagania

- Node.js 22.9 lub nowszy i npm
- Baza MongoDB (np. darmowy klaster MongoDB Atlas)

## Uruchomienie lokalne

1. Skopiuj `backend/.env.example` do `backend/.env` i uzupełnij co najmniej `MONGODB_URI`, `ADMIN_PASSWORD` i `ADMIN_TOKEN_SECRET`. Plik `.env` nie trafia do git.
2. Załaduj przykładowe oferty (jednorazowo; nie nadpisuje istniejących): `cd backend && npm run seed`.
3. W dwóch terminalach:

```bash
# API (http://localhost:3000)
cd backend
npm run dev

# Frontend (http://localhost:4200)
cd frontend
npm start
```

Skrót: w obu katalogach `./go` instaluje zależności (jeśli ich brakuje) i uruchamia serwer.

Inne języki uruchomisz osobno: `npm run start:en` (port 4201), `start:ru` (4202), `start:de` (4203), `start:zh` (4204). W trybie deweloperskim przełącznik języka prowadzi do adresów `/en/...` itd., które działają dopiero w wersji zbudowanej.

Testy: `npm test` w `backend/` (uruchamia MongoDB w pamięci) oraz w `frontend/`.

## Strony

- `/`: strona główna (wyszukiwarka: miasto, typ, budżet; wyróżnione oferty; lokalizacje)
- `/apartamenty`: lista z filtrami (miasto, typ, forma własności, stan budowy, budżet, sypialnie) i sortowaniem (polecane, cena, najnowsze, zwrot z najmu); filtry są w adresie, np. `/apartamenty?miasto=phuket&typ=villa&cena-do=1000000`
- `/apartamenty/:slug`: galeria, opis, szczegóły (deweloper, inwestycja, piętro, rok, cena za m²), forma własności z wyjaśnieniem dla cudzoziemca, zwrot z inwestycji (gwarancja dewelopera, szacowany zwrot z najmu), udogodnienia, mapa, formularz zapytania (informacje, oglądanie, prezentacja wideo)
- `/kontakt`: WhatsApp, e-mail, formularz kontaktowy
- `/admin`: panel (logowanie hasłem; oferty: dodawanie, edycja, usuwanie, teksty w 5 językach; zapytania: statusy nowe, odpowiedziane, archiwum)

## Struktura frontendu (`frontend/src/app`)

- `core/`: modele, konfiguracja (`config/site.config.ts`: e-mail, WhatsApp, waluta), serwisy, interceptory, warstwa danych
  - `data/apartment-repository.ts`: kontrakt dostępu do danych, implementacja `data/http-apartment-repository.ts`
  - `services/request-dialog.service.ts` + `interceptors/request-dialog.interceptor.ts`: jedno okno statusu dla każdego żądania do backendu (wczytywanie, sukces, błąd)
  - `i18n/listing-labels.ts`: etykiety typów, form własności, statusów, udogodnień i sortowania
- `shared/`: wspólne komponenty (nagłówek, stopka, karta oferty, formularz zapytania, okno statusu), pipe `price` (USD) i `loc` (tekst w bieżącym języku)
- `features/`: moduły stron ładowane leniwie (`home`, `apartments`, `contact`, `admin`, `not-found`)

## Tłumaczenia

- Teksty w szablonach mają atrybut `i18n="@@id"`, teksty w TypeScript używają `$localize`. Język źródłowy: polski.
- Po dodaniu tekstów: `npm run i18n:extract` (tworzy `src/locale/messages.pl.json`), dopisz klucze do `messages.en.json`, `messages.ru.json`, `messages.de.json`, `messages.zh.json`. Build kończy się błędem, jeśli brakuje tłumaczenia.
- Treści ofert (krótki opis, opis) wpisuje się w panelu w 5 językach. Polski i angielski są wymagane; brakujący język strona pokazuje po angielsku.

## API (`backend/`)

Publiczne:

- `GET /api/health`
- `GET /api/apartments?city=&type=&ownership=&status=&minPrice=&maxPrice=&bedrooms=&sort=&page=&limit=`
- `GET /api/apartments/featured`, `GET /api/apartments/:slug`, `GET /api/cities`
- `POST /api/inquiries`: zapytanie o ofertę (`type: "offer"`) lub kontakt (`type: "contact"`)

Panel (`/api/admin`, token z `POST /api/admin/login`): oferty (lista, odczyt, dodanie, edycja z kontrolą wersji, usunięcie), miasta, zapytania (lista, zmiana statusu).

Wydajność: każde zapytanie listy korzysta z indeksu (test sprawdza, że nie ma pełnego skanu kolekcji), liczba ofert w miastach jest trzymana jako agregat aktualizowany przy zapisie, zapytania mają limit czasu.

Zabezpieczenia: walidacja danych (zod), limity żądań na IP (ogólny, formularze 5 na 10 min, logowanie 5 prób na 15 min), blokada ponownego wysłania tego samego zapytania, pole-pułapka na boty, limity rozmiaru żądań, nagłówki `helmet`, CORS tylko dla dozwolonych domen, token panelu podpisany HMAC (8 h).

Zmienne środowiskowe: patrz `backend/.env.example`. Powiadomienia są opcjonalne: e-mail działa po ustawieniu `SMTP_*` i `NOTIFY_EMAIL`, WhatsApp po ustawieniu `CALLMEBOT_PHONE` i `CALLMEBOT_APIKEY`.

## Wdrożenie

### Baza na MongoDB Atlas

1. Na [mongodb.com/atlas](https://www.mongodb.com/atlas) utwórz darmowy klaster (Free) w regionie AWS Frankfurt (`eu-central-1`), tym samym co serwis na Render.
2. **Database Access**: dodaj użytkownika z hasłem i uprawnieniem `readWrite` tylko do bazy `apartamenty`. **Network Access**: dodaj `0.0.0.0/0` (Render nie ma stałego adresu IP).
3. **Connect > Drivers**: skopiuj adres `mongodb+srv://...` do `MONGODB_URI`.
4. Lokalnie z ustawionym `MONGODB_URI` uruchom `npm run seed` w `backend/`, żeby dodać przykładowe oferty (opcjonalnie).

### Backend na Render

1. Na [render.com](https://render.com) wybierz **New > Blueprint** i wskaż repozytorium. `render.yaml` skonfiguruje usługę (katalog `backend/`, plan darmowy, region Frankfurt, health check, losowy `ADMIN_TOKEN_SECRET`).
2. W panelu Render uzupełnij `MONGODB_URI`, `ADMIN_PASSWORD` oraz (opcjonalnie) zmienne powiadomień.
3. Adres API (np. `https://apartamenty-tajlandia-api.onrender.com`) wpisz w `frontend/src/environments/environment.ts` (`apiUrl`), jeśli różni się od obecnego.

Darmowy plan usypia serwis po bezczynności; pierwsze żądanie może trwać do ok. minuty. Strona pokazuje wtedy okno z informacją o oczekiwaniu.

### Frontend na Vercel

1. Na [vercel.com](https://vercel.com) zaimportuj repozytorium i ustaw **Root Directory** na `frontend`.
2. `frontend/vercel.json` ustawia komendę budowania, katalog wynikowy i obsługę odświeżania podstron dla `/pl/*`, `/en/*`, `/ru/*`, `/de/*`, `/zh/*`. Adres `/` wybiera język przeglądarki (domyślnie angielski).

### Frontend na Cloudflare Pages (alternatywa)

Root directory: `frontend`, build command: `npm run build`, output directory: `dist/web/browser`. Plik `_redirects` jest generowany automatycznie.

Build produkcyjny (`npm run build` w `frontend/`) tworzy pięć wersji w `dist/web/browser/{pl,en,ru,de,zh}/`.
