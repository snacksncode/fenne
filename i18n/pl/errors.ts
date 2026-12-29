/** The server's codes. `fields` has the ones that need other words in a certain field. */
export default {
  offline: 'Brak połączenia. Sprawdź internet i spróbuj jeszcze raz.',
  no_internet: 'Brak internetu. Sprawdź połączenie.',
  unreachable: 'Nie możemy połączyć się z Fenne. Sprawdź internet albo spróbuj za chwilę.',
  server: 'Coś się u nas zepsuło. Spróbuj za chwilę.',
  session_expired: 'Wylogowano. Zaloguj się jeszcze raz.',

  required: 'To pole jest wymagane.',
  invalid: 'Ta wartość jest nieprawidłowa.',
  taken: 'To jest już zajęte.',
  unauthorized: 'Zaloguj się jeszcze raz.',
  not_found: 'Tego już nie ma. Możliwe, że ktoś z domu to usunął.',
  conflict: 'Ktoś zmienił to przed chwilą. Sprawdź i spróbuj jeszcze raz.',
  too_many_requests: 'Za dużo prób. Spróbuj później.',
  invalid_credentials: 'E-mail albo hasło się nie zgadza.',
  last_person: 'Nikogo więcej tu nie ma, więc nie możesz opuścić tego domu.',
  not_host: 'Osoby z domu usuwa tylko osoba, która nim zarządza.',
  other_household: 'Ta zmiana była dla domu, w którym już nie jesteś.',
  waiting_changes: 'Ostatnie zmiany jeszcze się wysyłają. Spróbuj za chwilę.',

  fields: {
    email: {
      taken: 'Ten e-mail ma już konto.',
      invalid: 'Sprawdź adres e-mail.',
      too_many_requests: 'Za dużo kodów w krótkim czasie. Spróbuj znowu za godzinę.',
    },
    code: { invalid: 'Kod się nie zgadza albo stracił ważność.' },
    join_code: { invalid: 'Nie ma domu z takim kodem.' },
    current_password: { invalid: 'Obecne hasło się nie zgadza.' },
    new_password: { invalid: 'Hasło musi mieć co najmniej 8 znaków.' },
    name: { taken: 'Ta nazwa jest już zajęta.' },
    photo: { invalid: 'Tego zdjęcia nie da się odczytać.', too_large: 'To zdjęcie jest za duże.' },
  },
};
