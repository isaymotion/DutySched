/* What's new. Newest entry FIRST. version = semver string (also the key for the unseen badge),
   date = ISO YYYY-MM-DD. Item type: feature | update | correction | content.
   Optional per item: href (an in-app '#/...' link) shown as "Open". Add an entry for every release,
   then bump APP_META.version, VERSION in sw.js, and "Latest version" in the footer / README. */
window.APP_CHANGELOG = [
  {
    version: '1.11.0',
    date: '2027-01-01',
    title: 'My duties, paste from Google Sheets, Work Schedule form',
    items: [
      { type: 'feature', text: 'My duties on Home: choose your name once and see your next duties, who is on with you and your post this month.', href: '#/' },
      { type: 'feature', text: 'Paste from Google Sheets: copy the calendar made in Google Sheets and paste it in. The app matches the names to the roster and fills the month.', href: '#/month' },
      { type: 'feature', text: 'Work Schedule form: the hospital form worked out from the duties, leaves and holidays (24, 8, X), with working days. Tap a cell to change it, then copy it for Google Sheets or print it.', href: '#/month' },
      { type: 'feature', text: 'Roster: add several residents at once, one name on each line.', href: '#/roster' },
      { type: 'update', text: 'How to Use has new topics for these, and no longer says that duties cannot be assigned.', href: '#/how-to-use' }
    ]
  },
  {
    version: '1.10.0',
    date: '2026-12-31',
    title: 'Rules rebuilt around the real calendars',
    items: [
      { type: 'update', text: 'The starting rules now follow the January 2027 sheets: JROD 1, JROD 2 and SROD each day, 5 pm to 8 am on weekdays and 8 am to 8 am on weekends and holidays. They are still starting values until someone confirms them.', href: '#/rules' },
      { type: 'feature', text: 'OPU calendar: Senior Screener, Junior Screener and Teleconsult on the weekdays you choose (Monday, Tuesday, Wednesday and Friday to start).', href: '#/month' },
      { type: 'feature', text: 'Posts this month: tap a post to choose its residents, for the whole month, the 1st to the 15th or the 16th to the end.', href: '#/month' },
      { type: 'feature', text: 'Calendar: the month by week, Monday first, laid out like the sheet posted in the group chats. Print gives this calendar, the posts, the by-resident table and the tally.' },
      { type: 'update', text: 'A duty row can have different hours and a different headcount on weekends and holidays, and can run only on chosen weekdays. A second JROD can still be added on any weekday.' },
      { type: 'update', text: 'Tally: duties, weekend duties, holiday duties and OPU days. A resident can have an OPU slot and a duty on the same day without a warning.' },
      { type: 'update', text: 'If you had saved your own duty rows before, they stay as they are. Duties assigned under the old starting rows (MW, FW and the rest) are no longer shown.' }
    ]
  },
  {
    version: '1.9.0',
    date: '2026-12-28',
    title: 'Auto-draft, and ways to send the schedule',
    items: [
      { type: 'feature', text: 'Auto-draft: one tap fills the open duties without breaking a rule, sharing weekends and holidays out as evenly as it can. What you already assigned stays, and a duty nobody can take is left open for you.', href: '#/month' },
      { type: 'feature', text: 'Undo, and Clear the month, beside it.' },
      { type: 'feature', text: 'By resident: the same duties with one line per resident and the duty hours.' },
      { type: 'feature', text: 'Send, save or print: text to paste into Viber, a calendar file for your phone, and a one-page print or PDF. Choose a name to get only that resident’s duties.' }
    ]
  },
  {
    version: '1.8.0',
    date: '2026-12-24',
    title: 'The duty grid',
    items: [
      { type: 'feature', text: 'Duty grid: tap a duty in Month and choose who takes it. The residents with no warnings and the fewest overnights come first.', href: '#/month' },
      { type: 'feature', text: 'Warnings for back-to-back overnights, too few free nights, leave and requests, year level and double duties. They never block you.' },
      { type: 'feature', text: 'Posts and rules: set the duty rows, times, headcount, year levels and spacing. The values there now are only a starting point.', href: '#/rules' },
      { type: 'feature', text: 'Tally of overnights, weekends, holidays and ACIU duties for each resident.' },
      { type: 'feature', text: 'Publish: residents see a month only after the chief resident publishes it.' }
    ]
  },
  {
    version: '1.7.1',
    date: '2026-12-24',
    title: 'Signing out clears everything',
    items: [
      { type: 'correction', text: 'Cloud sync: signing out, leaving or being removed now also clears the copy kept for “Undo last import”, so no names stay on the device.', href: '#/sync' }
    ]
  },
  {
    version: '1.7.0',
    date: '2026-12-24',
    title: 'Cloud sync: one private roster for the program',
    items: [
      { type: 'feature', text: 'Cloud sync: sign in with Google, enter the join code, and once you are approved the program’s roster, days away and holidays appear on your device.', href: '#/sync' },
      { type: 'feature', text: 'The chief resident edits; residents read. Emails, notes and the reason for a leave are seen only by people who can edit.' },
      { type: 'feature', text: 'You can still work with no signal. Changes sync when you are back online, and changes made on two devices are combined.' }
    ]
  },
  {
    version: '1.6.1',
    date: '2026-12-24',
    title: 'Resident names removed from the public app',
    items: [
      { type: 'update', text: 'Privacy: the app no longer comes with a list of residents. A roster already saved on your device stays there. On a new device, import your backup file or add residents on the Roster screen.', href: '#/roster' }
    ]
  },
  {
    version: '1.6.0',
    date: '2026-12-24',
    title: 'How to Use, with a guided tour',
    items: [
      { type: 'feature', text: 'New How to Use page in the menu: short guides to each part of the app. Tap Show me on a topic and the app points to the real buttons, one step at a time. New users are offered a short tour the first time they open the app.', href: '#/how-to-use' }
    ]
  },
  {
    version: '1.5.0',
    date: '2026-12-23',
    title: 'Cleaner top bar and Home',
    items: [
      { type: 'update', text: 'Cleaner top bar on phones, the same as the Kaplan and Stahl apps: menu, back, forward, the app name, a search button and Aa. Tap the search button to search full screen; Cancel closes it.' },
      { type: 'update', text: 'Light, dark and match device now sit in Aa on phones, with text size and colour.' },
      { type: 'update', text: 'Calmer Home: search, the month to open, the checklist, then the four screens. Month, Roster and Holidays are now tabs.' },
      { type: 'update', text: 'The last tab is now More: it opens the whole menu, with Display and Back up your data at the end.' }
    ]
  },
  {
    version: '1.4.1',
    date: '2026-12-23',
    title: 'Clear top bar on iPhone',
    items: [
      { type: 'correction', text: 'On newer iPhones the top bar could look blurred when the app was opened from the Home Screen. It now stays clear of the blurred area.' }
    ]
  },
  {
    version: '1.4.0',
    date: '2026-12-17',
    title: 'Save the app for offline use',
    items: [
      { type: 'feature', text: 'New Offline copy panel at the bottom of every page, under Back up your data: see whether the whole app is saved on this device, how big it is and whether an update is waiting, then download it (or remove it) in one tap. Once saved, the app opens with no signal.' }
    ]
  },
  {
    version: '1.3.0',
    date: '2026-12-15',
    title: 'Colour themes',
    items: [
      { type: 'feature', text: "Colour themes: tap Aa to pick one of 12 colours for the app — App colour, Pocket LCD, 8-bit Red, Indigo, Pastel, Sepia, High contrast, OLED black, Ube, Mango, Jeepney and Manila Bay sunset. Each works in light and dark mode (Pocket LCD is light only, OLED black is dark only). Your choice is saved on this device and in backups, and is also in About › Settings." }
    ]
  },
  {
    version: '1.2.0', date: '2026-12-06', title: 'Sidebar on more iPads, keyboard shortcuts',
    items: [
      { type: 'feature', text: 'The sidebar now stays open beside the page from 1000px wide, so the 13-inch iPad held upright and the 10.2-inch iPad held sideways get it too. On a keyboard, Ctrl+\\ (Cmd+\\ on a Mac) presses the sidebar button and / jumps to search.' },
      { type: 'correction', text: 'Full screen now stretches the page across the whole screen instead of keeping a narrow reading column, and its exit button sits in the top-right corner so it no longer covers the chapter bar.' }
    ]
  },
  {
    version: '1.1.0', date: '2026-12-06', title: 'Full screen from the sidebar button',
    items: [
      { type: 'feature', text: 'On iPad and computers the sidebar button now has a third step: press it once to hide the sidebar, again for full screen (top bar, sidebar, chapter contents and bottom tabs all hidden), and the floating button in the same corner, or Esc, brings everything back. On iPad held upright the button goes straight to full screen. Your place on the page stays put each time.' }
    ]
  },
  {
    version: '1.0.0',
    date: '2026-11-10',
    title: 'First release: roster, month calendar and holidays',
    summary: 'The groundwork for the duty schedule. The duty grid itself comes once the chief resident confirms the posts, shifts and spacing rules.',
    items: [
      { type: 'feature', text: 'Roster: residents by year level, with the dates each is in the program and the chief resident dates (the chief resident is left out of the duty pool).', href: '#/roster' },
      { type: 'feature', text: 'Leave, conferences, exams and day-off requests on each resident’s page.' },
      { type: 'feature', text: 'Month calendar with weekends, holidays and who is unavailable each day.', href: '#/month' },
      { type: 'feature', text: 'Philippine holidays for December 2026 and 2027 from the official proclamations; hide any that don’t apply or add local ones.', href: '#/holidays' },
      { type: 'feature', text: 'Posts and rules page listing what is confirmed and what is still to be decided.', href: '#/rules' },
      { type: 'feature', text: 'A Google email for each resident, so published duties can reach the right person.' },
      { type: 'feature', text: 'Menu link to Batch Tickler.' }
    ]
  }
];
