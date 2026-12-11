# Spisownik

Mobilna PWA do współdzielonych spisów produktów. Dane, konta i uprawnienia są obsługiwane przez Supabase.

## Funkcje

- logowanie e-mailem i hasłem z rolami administratora oraz pracownika,
- przypisywanie zarejestrowanych pracowników do sklepów przez administratora,
- wspólne spisy, globalny katalog produktów i ceny osobne dla sklepów,
- bezpośrednie tworzenie, edycja i usuwanie kategorii przez administratora,
- ręczne kończenie spisów, archiwum oraz oznaczanie flag przy każdej pozycji,
- niezależne oznaczanie archiwalnych pozycji jako zweryfikowane,
- codzienna kontrola globalnej listy produktów wrażliwych z limitem 2 sztuk na półce, zdjęciami i kodami kreskowymi gotowymi do skanowania,
- codzienne przypomnienie wewnątrz aplikacji,
- sklepowa lista numerów paragonów i aplikacji do sprawdzania podejrzanych transakcji,
- ponowne kontrole sprawdzonych transakcji z historią i przypomnieniem co ustaloną liczbę dni (ustawienie sklepu),
- wielosklepowy, cykliczny monitoring „Recydywa” z historią kontroli i okresami zależnymi od retencji sklepu,
- sklepowy spis testerów (skan EAN) z kontrolą „Jest / Brak” i listą braków do weryfikacji na nagraniach z archiwum,
- lokalny cache danych do odczytu bez internetu,
- jednorazowy import danych z wersji lokalnej oraz eksport JSON i CSV.

## Konfiguracja Supabase

1. Utwórz projekt w Supabase.
2. Otwórz **SQL Editor** i wykonaj cały plik `supabase/schema.sql`.

Jeśli aktualizujesz istniejącą instalację, wykonaj zamiast tego plik `supabase/offline_sync_migration.sql`.

Po aktualizacji istniejącej instalacji wykonaj również plik `supabase/suspicious_transactions_migration.sql`, aby dodać listę podejrzanych transakcji i jej przypomnienia.

Następnie wykonaj `supabase/recidivism_migration.sql`. Migracja dokańcza zbiorcze dodawanie Transakcji oraz dodaje zakładkę Recydywa, domyślny okres kontroli na sklepie, historię weryfikacji i globalne przypomnienia. Migrację uruchom po `suspicious_transactions_migration.sql`.

Potem wykonaj `supabase/r3_destructive_operations_migration.sql`, która dodaje audyt, 14-dniowe odzyskiwanie anulowanych danych i blokady nieautoryzowanego fizycznego kasowania.

Na końcu wykonaj `supabase/rpc_repair_migration.sql`. Jest to idempotentna migracja naprawcza, która usuwa stare jednoargumentowe RPC, ustawia odzyskiwalne anulowanie spisu oraz audytowane, trwałe usunięcie archiwalnego spisu dostępne wyłącznie administratorowi. Migracja odświeża cache schematu PostgREST i może być bezpiecznie uruchomiona ponownie.

Następnie wykonaj `supabase/testers_and_rechecks_migration.sql`. Dodaje ponowne kontrole sprawdzonych Transakcji (historia kontroli, okres przypomnień na sklepie — domyślnie 30 dni) oraz zakładkę Testery (spis testerów sklepu, kontrole „Jest / Brak” i weryfikację braków na archiwum). Migracja jest idempotentna; zmienia sygnaturę `update_store_settings` (nowy parametr okresu ponownej kontroli), więc nowa wersja aplikacji wymaga jej wykonania przed zapisem ustawień sklepu w panelu administratora.

Migracja tworzy również publiczny bucket `sensitive-product-images`, dodaje zdjęcia produktów wrażliwych oraz włącza bezpośrednie zarządzanie kategoriami i przypisaniami przez administratora.

Przy usunięciu kategorii wszystkie przypisane do niej produkty są automatycznie przenoszone do chronionej kategorii `Inne`.

Anulowanie aktywnego spisu zawsze wymaga przyczyny i pozostawia dane możliwe do odzyskania przez 14 dni:

```sql
select public.cancel_inventory('UUID-SPISU', 'powód anulowania');
```

Trwałe usunięcie jest nieodwracalne, dotyczy wyłącznie archiwalnego spisu i wymaga roli administratora. Funkcja atomowo usuwa spis i pozycje, zachowując wpis audytu:

```sql
select public.delete_archived_inventory('UUID-SPISU', 'powód trwałego usunięcia');
```
3. Załóż pierwsze konto w aplikacji, a następnie nadaj mu rolę administratora:

```sql
update public.profiles set role = 'admin' where email = 'twoj-email@example.com';
```

4. Skopiuj Project URL i publiczny klucz `anon` do `config.js`:

```js
window.SPISOWNIK_CONFIG = {
  supabaseUrl: "https://PROJECT.supabase.co",
  supabaseAnonKey: "PUBLIC_ANON_KEY",
};
```

Klucz `anon` jest przeznaczony do użycia w przeglądarce. Bezpieczeństwo danych zapewniają polityki RLS z migracji SQL. Nigdy nie umieszczaj w aplikacji klucza `service_role`.

### Odzyskiwanie hasła

W **Authentication → URL Configuration** projektu Supabase dodaj do dozwolonych Redirect URLs adres wdrożonej aplikacji oraz adres używany lokalnie, np. `http://localhost:8000/`. Aplikacja wysyła link odzyskiwania na bieżący adres strony bez parametrów i po ustawieniu nowego hasła wraca do ekranu logowania.

Wysyłanie wiadomości odzyskiwania korzysta z konfiguracji poczty Supabase. Dla środowiska produkcyjnego skonfiguruj własny serwer SMTP w ustawieniach Authentication.

## Uruchomienie lokalne

```powershell
node server.js
```

Następnie otwórz `http://localhost:8000`.

## Testy

Logika kolejki synchronizacji offline (`sync.js`) jest pokryta testami automatycznymi.

```powershell
npm install
npm test
```

Testy nie wymagają połączenia z Supabase ani przeglądarki — używają wbudowanego w Node.js `node:test` oraz pakietu `fake-indexeddb` jako jedynej zależności deweloperskiej.

## Wdrożenie

Workflow `.github/workflows/pages.yml` publikuje aplikację na GitHub Pages. Plik `config.js` musi zawierać konfigurację projektu Supabase używanego przez wdrożenie.
