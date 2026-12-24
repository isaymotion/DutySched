/* Cloud sync settings. The Firebase web config is not a secret: access is controlled by firestore.rules.
   DutySched shares the Firebase project "batch-tickler" with Batch Tickler and Psych Tickler, but keeps everything under
   its own top-level space, duty/{code}/..., so the apps never read each other's data.
   owners: the account(s) that create the program space and name admins. Keep in step with isAdmin() in firestore.rules.
   The chief resident is an admin named inside the database (Cloud sync > Members), never here. */
window.CLOUD_CONFIG = {
  firebase: {
    apiKey: 'AIzaSyCPGCe84bMyj3aZnLRfrLwSFKy3AI1QtgY',
    authDomain: 'batch-tickler.firebaseapp.com',
    projectId: 'batch-tickler',
    storageBucket: 'batch-tickler.firebasestorage.app',
    messagingSenderId: '356707405669',
    appId: '1:356707405669:web:cbc941c3629bdf0444db8c'
  },
  root: 'duty',
  owners: ['isaymotion@gmail.com']
};
