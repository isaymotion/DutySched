/* Starting roster, from the residency org chart (15 July 2026). Loaded only the first time the app opens on a
   device; after that the Roster screen (saved on the device) is what counts. Year levels are as of July 2026:
   if they move up on 1 January, edit them on the Roster screen.
   email: the Google account the resident signs in with (blank until collected; enter it on the Roster screen).
   activeFrom/activeUntil: dates the resident is in the program; chiefFrom/chiefUntil: chief resident (no duties). */
window.ROSTER_SEED = [
  { id: 'r-bargas', name: 'Andrei Jose M. Bargas', short: 'Doc Andrei', year: 3, chiefFrom: '2027-01-01' },
  { id: 'r-capili', name: 'Johanna Lindsay P. Capili', year: 3 },
  { id: 'r-densing', name: 'Abigail A. Densing', year: 3 },
  { id: 'r-preclaro', name: 'Irah Camellia C. Preclaro', year: 3 },
  { id: 'r-dantes', name: 'Alvin A. Dantes', year: 2 },
  { id: 'r-abaya', name: 'Romeo A. Abaya Jr.', year: 2 },
  { id: 'r-teves', name: 'Miguel Enrico P. Teves', year: 2 },
  { id: 'r-gigante', name: 'Victoria Mae B. Gigante', year: 2 },
  { id: 'r-triunfante', name: 'Rey Vincent R. Triunfante', year: 2 },
  { id: 'r-fajutar', name: 'Selina Faye M. Fajutar', year: 2 },
  { id: 'r-deleon', name: 'Avery A. De Leon', year: 2 },
  { id: 'r-lagrimas', name: 'Genesis C. Lagrimas', year: 2 },
  { id: 'r-jimenez', name: 'Erica Mae F. Jimenez', year: 1 },
  { id: 'r-reyes', name: 'Joseph Aldrin H. Reyes', year: 1 },
  { id: 'r-cajumban', name: 'Alyssa A. Cajumban', year: 1 },
  { id: 'r-balilla', name: 'Vincent S. Balilla', short: 'Doc Vince', year: 3, chiefUntil: '2026-12-31', activeUntil: '2026-12-31',
    note: 'Chief resident until 31 Dec 2026. Confirm with Doc Andrei whether he takes duties from January.' }
];
