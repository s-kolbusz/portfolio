// Written by agy (Gemini 4 Neon) from the checked facts on 2026-12-04, Polish from scratch.
// See privacy.ts for what must stay true. Edit facts here only together with the code they describe.
import type { Privacy } from './privacy'

export const privacyPl: Privacy = {
  meta_title: 'Polityka prywatności — kolbusz.xyz',
  meta_description:
    'Jakie dane zbiera kolbusz.xyz, kto je widzi i jak długo je przechowuję. Bez Google Analytics, bez reklam i bez banera zgody.',
  label: 'Prywatność',
  title: 'Polityka prywatności',
  line: 'Jakie dane zbiera ta strona i co z nimi robię: własne statystyki bez zapisywania adresu IP, bez Google Analytics i bez reklam.',
  updated: 'Zaktualizowano 4 grudnia 2026 r.',
  sections: [
    {
      id: 'who',
      name: 'Administrator',
      heading: 'Kto odpowiada za Twoje dane',
      paragraphs: [
        'Administratorem Twoich danych osobowych jestem ja: Sebastian Kolbusz. Prowadzę jednoosobową działalność gospodarczą pod numerem NIP 7361751010 i REGON 540163758. Siedzibę mam w Kościelisku w Polsce (na stronie podaję „Zakopane, Polska · zdalnie”).',
        'We wszystkich sprawach związanych z danymi pisz na adres office@kolbusz.xyz lub dzwoń pod numer +48 533 542 880.',
      ],
    },
    {
      id: 'contact',
      name: 'Kontakt',
      heading: 'Kontakt, wiadomości i faktury',
      paragraphs: [
        'Na tej stronie nie ma formularza kontaktowego ani kont użytkowników. Możesz do mnie napisać e-maila lub zadzwonić. Na stronie są też linki do LinkedIn, GitHuba i X — jeśli odezwiesz się tam, rozmowę przetwarzają te serwisy na własnych zasadach.',
        'Gdy piszesz lub dzwonisz, otrzymuję Twój adres e-mail albo numer telefonu, imię i nazwisko (jeśli je podasz) oraz treść wiadomości. Używam tych danych wyłącznie po to, żeby odpowiedzieć i porozmawiać o ewentualnej współpracy. Podstawą prawną jest art. 6 ust. 1 lit. b RODO (działania przed zawarciem umowy na Twoje żądanie) oraz art. 6 ust. 1 lit. f RODO (mój prawnie uzasadniony interes: odpowiadanie na wiadomości i kontakt biznesowy).',
        'Wiadomości przechowuję maksymalnie przez 12 miesięcy od ostatniego kontaktu, a potem je usuwam. Jeśli dojdzie do współpracy, potrzebuję nazwy firmy, adresu, numeru NIP i adresu e-mail do wystawienia faktury (art. 6 ust. 1 lit. b oraz art. 6 ust. 1 lit. c RODO — obowiązek podatkowy i księgowy). Faktury przechowuję tak długo, jak wymagają tego przepisy podatkowe i o rachunkowości, i nie mogę ich usunąć wcześniej na Twoje żądanie.',
        'Rozliczam się przelewem bankowym na podstawie faktury. Nie zbieram danych kart płatniczych i nie korzystam z pośredników płatności.',
      ],
    },
    {
      id: 'processors',
      name: 'Dostawcy',
      heading: 'Przez kogo przechodzą dane',
      paragraphs: [
        'Część danych przechodzi przez czterech dostawców. Przekazywanie danych do USA (Vercel i Cloudflare) odbywa się na podstawie programu EU-US Data Privacy Framework oraz standardowych klauzul umownych.',
      ],
      list: [
        {
          name: 'Vercel Inc. (USA)',
          text: 'Hostuje i udostępnia tę stronę. Serwery Vercel widzą w logach technicznych Twój adres IP oraz przeglądarkę.',
        },
        {
          name: 'Cloudflare, Inc. (USA)',
          text: 'Obsługuje DNS domeny, przekierowanie poczty wysyłanej na office@kolbusz.xyz oraz pośrednika pod adresem tej strony, który przekazuje statystyki i raporty błędów na mój serwer.',
        },
        {
          name: 'OVH Sp. z o.o. (Polska, centrum danych w Warszawie)',
          text: 'Dostarcza serwer, na którym działają moje statystyki (Rybbit) oraz raporty błędów i szybkości strony (Rustrak). Oba narzędzia zainstalowałem i prowadzę samodzielnie — nie kupuję ich jako usługi.',
        },
        {
          name: 'ifirma.pl (Polska)',
          text: 'Służy do wystawiania i wysyłania faktur. Przetwarza nazwę firmy, adres, NIP i adres e-mail.',
        },
      ],
    },
    {
      id: 'statistics',
      name: 'Statystyki',
      heading: 'Statystyki odwiedzin',
      paragraphs: [
        'Do statystyk używam programu Rybbit zainstalowanego na własnym serwerze. Nie korzystam z Google Analytics ani żadnej innej zewnętrznej firmy analitycznej czy reklamowej.',
        'Podczas wizyty zapisuję: adres oglądanej strony wraz z parametrami w adresie (np. znacznikiem kampanii), bez części po znaku #, stronę, z której tu trafiasz, kraj, region i miasto ustalone na podstawie adresu IP, typ urządzenia, przeglądarkę i system operacyjny, rozmiar ekranu, język przeglądarki oraz czas ładowania strony.',
        'Zapisuję też wybrane działania na stronie: kliknięcia w przyciski (wraz z etykietą przycisku), kliknięcia w linki prowadzące na inne strony, tekst, który zaznaczasz i kopiujesz, oraz błędy w skryptach strony.',
        'Adresu IP używam tylko do ustalenia lokalizacji i odróżnienia ludzi od botów, po czym adres IP nie jest przechowywany. Odwiedzających odróżnia kod zmieniający się każdego dnia, więc po upływie doby nie da się już powiązać dwóch wizyt z jedną osobą. Statystyk nigdy nie łączę z wiadomościami e-mail.',
        'Możesz na stałe wyłączyć statystyki na swoim urządzeniu i w swojej przeglądarce — wystarczy otworzyć dowolną stronę z dopiskiem `?analityka=wylacz` na końcu adresu (w pamięci przeglądarki zapisuje się wtedy jeden znacznik). Dopisek `?analityka=wlacz` włącza je z powrotem.',
        'Podstawą prawną jest art. 6 ust. 1 lit. f RODO — mój prawnie uzasadniony interes, czyli wiedza o tym, które części strony są czytane. Jeśli chcesz zgłosić sprzeciw, napisz na adres podany na górze strony.',
      ],
    },
    {
      id: 'errors',
      name: 'Błędy',
      heading: 'Raporty błędów i szybkości strony',
      paragraphs: [
        'Raporty błędów i szybkości zbieram przez program Rustrak, działający na tym samym moim serwerze w OVH.',
        'Raport błędu jest wysyłany wyłącznie wtedy, gdy na stronie przestanie działać skrypt. Zawiera treść błędu i miejsce w kodzie, przeglądarkę i system operacyjny, język przeglądarki, adres strony oraz 30 ostatnich kroków przed wystąpieniem błędu: kliknięcia (opisane rodzajem klikniętego elementu, nigdy jego treścią), przejścia między podstronami, ostrzeżenia i błędy wypisane przez stronę w konsoli przeglądarki oraz nieudane żądania do serwera (ich adres bez parametrów).',
        'Szybkość strony mierzę raz na odsłonę — w chwili, gdy opuszczasz stronę lub ukrywasz kartę. Przeglądarka wysyła wtedy krótki raport zawierający adres strony, przeglądarkę oraz miary Web Vitals (LCP, INP, CLS, FCP, TTFB): jak szybko pojawiła się główna treść, jak szybko strona reagowała na kliknięcia i jak mocno przesuwał się układ, wraz z rodzajem elementu, którego dotyczy pomiar.',
        'Ani raporty błędów, ani raporty szybkości nigdy nie zawierają adresu IP, plików cookie ani niczego, co wpisujesz na stronie.',
        'Podstawą prawną jest art. 6 ust. 1 lit. f RODO — mój prawnie uzasadniony interes polegający na wykrywaniu i naprawianiu błędów oraz wolno działających stron. Przełącznik `?analityka=wylacz` nie zatrzymuje raportów błędów ani raportów szybkości — wyłącza wyłącznie statystyki.',
      ],
    },
    {
      id: 'retention',
      name: 'Czas',
      heading: 'Jak długo przechowuję dane',
      paragraphs: [
        'Statystyki odwiedzin przechowuję do 24 miesięcy. Raporty błędów i szybkości strony przechowuję do 90 dni.',
        'Dane z e-maili i telefonów usuwam najpóźniej po 12 miesiącach od ostatniej wiadomości. Faktury przechowuję przez okres wymagany przepisami podatkowymi i o rachunkowości.',
      ],
    },
    {
      id: 'storage',
      name: 'Cookies',
      heading: 'Cookies i pamięć przeglądarki',
      paragraphs: [
        'Na Twoim urządzeniu nie zapisuję niczego do statystyk, reklam ani śledzenia. Na stronie nie ma banera z prośbą o zgodę, ponieważ żaden z zapisywanych elementów jej nie wymaga.',
      ],
      list: [
        {
          name: 'Plik cookie NEXT_LOCALE',
          text: 'Zapamiętuje wybraną wersję językową strony (pl lub en). Nie ma daty wygaśnięcia, więc przeglądarka usuwa go po zamknięciu. Jest potrzebny do działania strony.',
        },
        {
          name: 'Tytuł kolejnej podstrony (pamięć sesyjna karty)',
          text: 'Podczas przechodzenia między podstronami strona zapisuje go na chwilę w pamięci sesyjnej karty i usuwa od razu po otwarciu nowej podstrony. Służy do animacji przejścia między podstronami.',
        },
        {
          name: 'Motyw kolorystyczny w wersji kolbusz.xyz/legacy',
          text: 'Stara wersja strony zapisuje w pamięci przeglądarki wybrany motyw (jasny lub ciemny), ale tylko wtedy, gdy go przełączysz.',
        },
        {
          name: 'Znacznik wyłączenia statystyk',
          text: 'Zapisuje się w pamięci przeglądarki wyłącznie na urządzeniu, na którym otworzysz stronę z parametrem `?analityka=wylacz`.',
        },
      ],
    },
    {
      id: 'rights',
      name: 'Prawa',
      heading: 'Twoje prawa',
      paragraphs: [
        'Masz prawo do dostępu do swoich danych, ich sprostowania, usunięcia, ograniczenia przetwarzania oraz wniesienia sprzeciwu. W przypadku danych przekazanych na potrzeby umowy masz również prawo do ich przenoszenia.',
        'Jeśli uznasz, że przetwarzam Twoje dane niezgodnie z prawem, masz prawo złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych.',
      ],
    },
  ],
}
