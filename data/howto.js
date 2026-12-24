/* How to Use: this app's own guide topics and tour steps. Shared topics (menu, Aa, backup, offline, install, updates) come from js/tour.js.
   Format and writing rules: app-howto-tour skill. Test after any change: python scripts/check_howto.py <app>.
   Staff app: Home, Month, Roster and Posts and rules show real residents, so no tour opens them. Steps about the screens point at the
   button instead, and the shared steps that normally open Home use About. */
window.HOWTO = {
  prefix: 'duty:v1:',
  before: function () {
    HowTo.topics.forEach(function (x) { (x.tour || []).forEach(function (s) { if (s.home) { s.home = false; s.at = '#/about'; } }); });
  },
  quick: ['around', 'month', 'roster', 'holidays', 'display', 'backup'],
  topics: [
    {
      id: 'month', title: 'See the month', summary: 'Who is available, and which days are holidays',
      body: [
        { steps: ['Tap **Month**.', 'Use the two buttons at the top to go to the month before or after.', 'Look for the shaded days. Weekends and holidays are marked, and the names under a day are residents who are on leave or asked for the day off.'] },
        'Below the calendar are the **duty pool** (the residents who can take duties that month) and the month’s list of leaves and requests.',
        'Home shows what is still missing before the month is ready.'
      ],
      tour: [
        { quick: true, at: '#/about', target: ['.tabbar a[href="#/month"]', '#sidenav a[href="#/month"]'], title: 'Start with the month', text: 'Month shows weekends, holidays, who is away each day, and who can take duties.' }
      ]
    },
    {
      id: 'roster', title: 'Keep the roster and leaves right', summary: 'Year levels, chief resident and days off',
      body: [
        { h: 'Update a resident' }, { steps: ['Tap **Roster**, then the resident’s name.', 'Check the year level and the dates they are in the program.', 'Tap **Save**.'] },
        'Set the **Chief resident from** and **until** dates for the chief resident, who is left out of the duty pool for those months.',
        { h: 'Enter a leave or day-off request' }, { steps: ['On the resident’s page, scroll to **Leave and day-off requests**.', 'Choose the dates and the type, then tap **Add**.'] },
        { note: 'Keep the note short. Do not write a colleague’s health or private reasons there, because notes also show on the month page and are saved in backups.' }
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
      id: 'share', title: 'Who can see your changes', summary: 'Only this device, for now',
      body: [
        'What you enter stays in this browser, on this device. Other residents who open DutySched do not see your changes, and nothing is published.',
        'To move your work to another device, use **Export backup** and **Import backup** at the bottom of any page.',
        { note: 'The backup file has your colleagues’ names, emails and leaves. Send it only to the person who needs it, and delete old copies.' }
      ]
    },
    {
      id: 'soon', title: 'What is not ready yet', summary: 'Assigning duties, checking and printing',
      body: ['You cannot assign duties yet. The duty grid, the checks for spacing and fair share, and the printable and calendar versions will be added once the posts, shifts and rules are confirmed.', '**Posts and rules** in the menu lists what is settled and what is still waiting.']
    }
  ]
};
