/* How to Use: this app's own guide topics and tour steps. Shared topics (menu, Aa, backup, offline, install, updates) come from js/tour.js.
   Format and writing rules: app-howto-tour skill. Test after any change: python scripts/check_howto.py <app>.
   Staff app: Home, Month, Roster and Posts and rules show real residents, so no tour opens them. Steps about the screens point at the
   button instead, and the shared steps that normally open Home use About. */
window.HOWTO = {
  prefix: 'duty:v1:',
  before: function () {
    HowTo.topics.forEach(function (x) { (x.tour || []).forEach(function (s) { if (s.home) { s.home = false; s.at = '#/about'; } }); });
  },
  quick: ['around', 'sync', 'month', 'roster', 'holidays', 'display', 'backup'],
  topics: [
    {
      id: 'mine', title: 'See your own duties', summary: 'Your next duties and post on Home',
      body: [
        { steps: ['Open **Home**.', 'Under **My duties**, choose your name. You do this once on each device.', 'Read your next duties, who is on with you, and your post this month.', 'Tap **My calendar file and text** to put your duties in your phone calendar or to copy them.'] },
        'Residents see a month once it is published. People who can edit see the draft, marked **draft, not published yet**.',
        'Your choice of name stays on this device. Tap **Change** to pick another name.'
      ]
    },
    {
      id: 'month', title: 'Fill the duty grid', summary: 'Assign or auto-draft, check, publish, send',
      body: [
        'Residents see the published duties here. The steps below are for people who can edit.',
        { h: 'Set the rules first' }, { steps: ['Tap **Posts and rules** in the menu.', 'Check each row: its calendar, the times and number of residents on weekdays and on weekends and holidays, the weekdays it runs and the year levels.', 'Check the list of posts of the month, one on each line.', 'Set the free nights between overnights, then tap **Save and confirm**.'] },
        { h: 'Set the posts of the month' }, { steps: ['Tap **Month**, then scroll to **Posts this month**.', 'Tap a post.', 'Tap a name once for the whole month, again for the 1st to the 15th, again for the 16th to the end.', 'Tap **Done**.'] },
        { h: 'Assign a duty' }, { steps: ['Tap **Month**, then the duty you want to fill.', 'Tap a name. The best choices come first, and any problem is written under the name.', 'Tap **Done**.'] },
        'A name in red has a warning. Open the list of warnings to see why. You can keep the assignment if you decide it is fine.',
        { h: 'Let the app draft it' }, { steps: ['Enter the leaves and requests first, and assign any duty you have already decided.', 'Tap **Auto-draft the open duties**.', 'Read the result, then change any duty by tapping it.'] },
        'Auto-draft keeps what you assigned and never breaks a rule. If nobody can take a duty, it stays open for you to decide. **Undo** puts the month back as it was.',
        { h: 'Publish the month' }, 'Tap **Publish** under the grid when it is ready. Until then it is a draft that residents cannot see. If you change it later, publish it again.',
        { h: 'Send, save or print' }, { steps: ['Scroll to **Send, save or print** under the tables.', 'Choose **Everyone** or one name.', 'Tap **Copy for Viber**, **Calendar file** or **Print or save as PDF**.'] }
      ],
      tour: [
        { quick: true, at: '#/about', target: ['.tabbar a[href="#/month"]', '#sidenav a[href="#/month"]'], title: 'Start with the month', text: 'Month has the duties, weekends, holidays and who is away each day.' }
      ]
    },
    {
      id: 'sheet', title: 'Use the Google Sheets calendar', summary: 'Paste the calendar in, get the Work Schedule form out',
      body: [
        'This part is for people who can edit. The calendar can still be made in Google Sheets as before.',
        { h: 'Paste the calendar in' }, { steps: ['In Google Sheets, select the calendar from the row with **Monday, Tuesday…** down to the last week, and copy it.', 'In the app, tap **Month**, then **Paste from Google Sheets**.', 'Paste in the box and tap **Read the cells**.', 'If the app asks **Who is this?**, choose the resident for each name.', 'Tap **Put into** the month.'] },
        'The first column must have the same row names as **Posts and rules**, such as JROD 1, JROD 2 and SROD. Paste the OPU calendar the same way. It replaces those rows on the days the sheet covers, and **Undo** on the month page puts them back. The posts of the month are not read from the sheet: set them under **Posts this month**.',
        { h: 'Make the Work Schedule form' }, { steps: ['Tap **Month**, then **Work Schedule form**.', 'Check each row: 24 on a duty day, 8 on a working day, X on a free weekend or holiday.', 'Tap a cell to change it, for example to **Other activities** for a bootcamp day, or to type a leave code.', 'Tap **Copy for Google Sheets**, click the first number cell of the residents in the hospital sheet, and paste.'] },
        { note: 'The form has residents only. Consultants stay in the hospital sheet. Changes made here are kept with the draft and are never shown to residents.' },
        { h: 'Not ready yet' }, 'Activities with a list of who attends, the count carried over from last month, and the check that juniors have at least as many duties as seniors.'
      ]
    },
    {
      id: 'roster', title: 'Keep the roster and leaves right', summary: 'Year levels, chief resident and days off',
      body: [
        'This part is for people who can edit.',
        { h: 'Update a resident' }, { steps: ['Tap **Roster**, then the resident’s name.', 'Check the year level and the dates they are in the program.', 'Tap **Save**.'] },
        { h: 'Add several residents at once' }, 'On **Roster**, open **Add several residents at once**, type or paste one name on each line, then tap **Add to the roster**.',
        'Set the **Chief resident from** and **until** dates for the chief resident, who is left out of the duty pool for those months.',
        { h: 'Enter a leave or day-off request' }, { steps: ['On the resident’s page, scroll to **Leave and day-off requests**.', 'Choose the dates and the type, then tap **Add**.'] },
        { note: 'Keep the note short. Do not write a colleague’s health or private reasons there, because everyone who can edit sees the notes, and they are saved in backups.' }
      ],
      tour: [
        { quick: true, at: '#/about', target: ['.tabbar a[href="#/roster"]', '#sidenav a[href="#/roster"]'], title: 'Update people here', text: 'In Roster, open a name to change the year level or to enter a leave or day-off request.' }
      ]
    },
    {
      id: 'holidays', title: 'Check the holidays', summary: 'Hide one, or add a local holiday',
      body: [
        '**Holidays** lists the Philippine national holidays for 2027 and the last ones of 2026. Some dates are marked **date not yet declared**, so check them again when the proclamation comes out.',
        'Tap **Hide** if a holiday does not apply to the hospital. To add a Bataan or Mariveles holiday, fill in **Add a holiday** at the bottom of the page.'
      ],
      tour: [
        { quick: true, at: '#/about', target: ['.tabbar a[href="#/holidays"]', '#sidenav a[href="#/holidays"]'], title: 'Check the holidays', text: 'Holidays appear on the month calendar. Open this page to hide any that do not apply or to add local ones.' }
      ]
    },
    {
      id: 'sync', title: 'Join your program', summary: 'Sign in, enter the code, wait for approval',
      body: [
        { steps: ['Open **Cloud sync** in the menu.', 'Tap **Sign in with Google** and use your own account.', 'Type the join code from the chief resident and tap **Ask to join**.', 'Once you are approved, the roster, days away and holidays appear here.'] },
        'Residents can read the schedule. The chief resident can also edit it, approve requests and remove members, all from the same page.',
        'You can keep working with no signal. Changes are sent when you are back online.',
        { note: 'Residents see the dates someone is away, but not the reason. Emails, notes and reasons are only for people who can edit. Never enter patient information.' }
      ],
      tour: [
        { quick: true, at: '#/about', panel: 'menu', target: '#sidenav a[href="#/sync"]', title: 'Join your program', text: 'Open Cloud sync to sign in and enter the join code. The shared roster comes in once you are approved.' }
      ]
    },
    {
      id: 'backup', shared: true, title: 'Keep a backup', summary: 'A copy of what is on this device',
      body: [
        { steps: ['Scroll to the bottom of any page.', 'Tap **Export backup** and keep the file somewhere private.', 'To use it, tap **Import backup** and choose that file.'] },
        'Until you join your program in **Cloud sync**, what you enter is only on this device, so a backup is the only copy.',
        { note: 'The file can have your colleagues’ names, emails and leaves. Do not post it in a group chat, and delete old copies. If you can edit the program’s roster, importing a file changes it for everyone.' }
      ],
      tour: [
        { quick: true, at: '#/about', target: '#bk-export', title: 'Keep a backup', text: 'Saves a copy of what is on this device. It has colleagues’ details, so keep the file private.' }
      ]
    }
  ]
};
