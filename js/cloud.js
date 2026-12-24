/* DutySched cloud adapter. Loaded on demand after js/vendor/firebase.js (window.BTFB). The app only talks to
   window.DS_CLOUD(config), an object of promise-returning methods, so tests can swap in a mock with the same shape.
     duty/{code}                 { name, created, by }          the join code is the document id
     duty/{code}/requests/{uid}  { name, email, created }
     duty/{code}/members/{uid}   { name, email, joined, admin }
     duty/{code}/private/main    everything (names, emails, notes, reasons for leave): admins only
     duty/{code}/drafts/{id}     {rev, updated, by, d}; id = 'rules' or 'YYYY-MM': duty rules and unpublished months, admins only (1.8.0)
     duty/{code}/months/{YYYY-MM}  a published month, every member reads (1.8.0)
     duty/{code}/shared/main     what residents see: names, year levels, dates away (no reason), holidays
   Both "main" documents are always written together and carry rev, which must go up by exactly one (rules), so two admins
   can never overwrite each other without the app noticing and merging. */
(function () {
  'use strict';
  if (window.DS_CLOUD) return;   // a test mock is already in place
  window.DS_CLOUD = function (cfg) {
    var F = window.BTFB; if (!F) throw new Error('firebase-missing');
    var app = F.initializeApp(cfg.firebase), auth = F.getAuth(app), db = F.getFirestore(app), ROOT = cfg.root || 'duty', readyP = null;
    var owners = (cfg.owners || []).map(function (e) { return String(e).toLowerCase(); });
    function d() { return F.doc.apply(null, [db, ROOT].concat([].slice.call(arguments))); }
    function col() { return F.collection.apply(null, [db, ROOT].concat([].slice.call(arguments))); }
    function me() { var u = auth.currentUser; if (!u) throw { code: 'signed-out' }; return u; }
    function rows(s) { var out = []; s.forEach(function (x) { var v = x.data() || {}; v.uid = x.id; out.push(v); }); return out; }
    function user() {
      var u = auth.currentUser; if (!u) return null;
      var email = String(u.email || '').toLowerCase();
      return { uid: u.uid, email: email, name: u.displayName || '', owner: !!u.emailVerified && owners.indexOf(email) > -1 };
    }
    // A request that never gets an answer would leave the app waiting for good: give up after a while, so it can say so and be tried again.
    function limited(api, limits) {
      Object.keys(limits).forEach(function (k) {
        var fn = api[k]; if (!fn) return;
        api[k] = function () {
          var a = arguments, timer;
          return Promise.race([Promise.resolve().then(function () { return fn.apply(api, a); }), new Promise(function (ok, no) { timer = setTimeout(function () { no({ code: 'unavailable-timeout' }); }, limits[k] * 1000); })])
            .then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw e; });
        };
      });
      return api;
    }

    return limited({
      user: user,
      ready: function () {   // resolves once the saved sign-in (if any) has been restored
        if (!readyP) readyP = F.setPersistence(auth, F.indexedDBLocalPersistence).catch(function () { return F.setPersistence(auth, F.browserLocalPersistence).catch(function () {}); })
          .then(function () { return F.getRedirectResult(auth).catch(function () { return null; }); })
          .then(function () { return new Promise(function (res) { var off = F.onAuthStateChanged(auth, function () { off(); res(user()); }); }); });
        return readyP;
      },
      signIn: function () {
        var p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
        return F.signInWithPopup(auth, p).then(user).catch(function (e) {
          // installed iPhone apps can refuse popups: fall back to a full-page redirect (the page reloads afterwards)
          if (/popup-blocked|operation-not-supported|web-storage-unsupported/.test(e && e.code || '')) return F.signInWithRedirect(auth, p).then(function () { return new Promise(function () {}); });
          throw e;
        });
      },
      signOut: function () { return F.signOut(auth); },
      space: function (code) { return F.getDoc(d(code)).then(function (s) { return s.exists() ? { code: code, name: s.data().name || '' } : null; }); },
      mine: function () { return F.getDocs(F.collection(db, ROOT)).then(function (s) { return rows(s).map(function (x) { return { code: x.uid, name: x.name || '' }; }); }); },   // owner only (rules)
      create: function (code, name) {
        var u = me(), b = F.writeBatch(db), now = Date.now();
        b.set(d(code), { name: name, created: now, by: u.uid });
        b.set(d(code, 'members', u.uid), { name: u.displayName || '', email: u.email || '', joined: now, admin: true });
        return b.commit();
      },
      status: function (code) {   // {state: 'member' | 'pending' | 'none', admin}
        var u = me();
        return F.getDoc(d(code, 'members', u.uid)).then(function (s) {
          if (s.exists()) return { state: 'member', admin: !!s.data().admin };
          return F.getDoc(d(code, 'requests', u.uid)).then(function (r) { return { state: r.exists() ? 'pending' : 'none', admin: false }; });
        });
      },
      request: function (code) { var u = me(); return F.setDoc(d(code, 'requests', u.uid), { name: String(u.displayName || '').slice(0, 80), email: u.email || '', created: Date.now() }); },   // email exactly as in the sign-in token (the rules compare them)
      cancel: function (code) { return F.deleteDoc(d(code, 'requests', me().uid)); },
      requests: function (code) { return F.getDocs(col(code, 'requests')).then(rows); },
      members: function (code) { return F.getDocs(col(code, 'members')).then(rows); },
      approve: function (code, r) {
        var b = F.writeBatch(db);
        b.set(d(code, 'members', r.uid), { name: r.name || '', email: r.email || '', joined: Date.now(), admin: false });
        b.delete(d(code, 'requests', r.uid));
        return b.commit();
      },
      decline: function (code, uid) { return F.deleteDoc(d(code, 'requests', uid)); },
      setAdmin: function (code, uid, on) { return F.updateDoc(d(code, 'members', uid), { admin: !!on }); },   // owner only (rules)
      remove: function (code, uid) { return F.deleteDoc(d(code, 'members', uid)); },
      leave: function (code) { return F.deleteDoc(d(code, 'members', me().uid)); },
      pull: function (code, admin) { return F.getDoc(d(code, admin ? 'private' : 'shared', 'main')).then(function (s) { return s.exists() ? s.data() : null; }); },
      drafts: function (code) { return F.getDocs(col(code, 'drafts')).then(rows).then(function (l) { l.forEach(function (x) { x.id = x.uid; }); return l; }); },
      putDraft: function (code, id, rev, data) { return F.setDoc(d(code, 'drafts', id), { rev: rev, updated: Date.now(), by: me().uid, d: data }); },
      months: function (code) { return F.getDocs(col(code, 'months')).then(rows).then(function (l) { l.forEach(function (x) { delete x.uid; delete x.by; }); return l; }); },
      publish: function (code, ym, doc) { return F.setDoc(d(code, 'months', ym), Object.assign({}, doc, { by: me().uid })); },
      unpublish: function (code, ym) { return F.deleteDoc(d(code, 'months', ym)); },
      push: function (code, rev, priv, pub) {
        var b = F.writeBatch(db), head = { rev: rev, updated: Date.now(), by: me().uid };
        b.set(d(code, 'private', 'main'), Object.assign({}, priv, head));
        b.set(d(code, 'shared', 'main'), Object.assign({}, pub, head));
        return b.commit();
      }
    }, { space: 25, mine: 25, create: 25, status: 25, request: 25, cancel: 25, requests: 25, members: 25, approve: 25, decline: 25, setAdmin: 25, remove: 25, leave: 25, pull: 45, push: 60, drafts: 45, putDraft: 60, months: 45, publish: 60, unpublish: 25 });
  };
})();
