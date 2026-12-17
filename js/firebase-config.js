// Firebase web configuration is public; never put an Admin SDK key here.
(() => {
  const config = {
    apiKey: "AIzaSyA92z3TwvQAJmLOrRtGI-MM6bfoWC5ik1E",
    authDomain: "studyplan-1d8a0.firebaseapp.com",
    projectId: "studyplan-1d8a0",
    storageBucket: "studyplan-1d8a0.firebasestorage.app",
    messagingSenderId: "224218650772",
    appId: "1:224218650772:web:09953a9a174f71a7a17c81",
  };
  try {
    if (!window.firebase || !firebase.firestore) return;
    if (!firebase.apps.length) firebase.initializeApp(config);
    const db = firebase.firestore();
    window.scheduleDb = {
      getGroups: async () => (await db.collection("groups").orderBy("name").get()).docs.map((d) => ({ id: d.id, ...d.data() })),
      getLessons: async (group) => (await db.collection("schedule").where("group", "==", group).get()).docs.map((d) => ({ id: d.id, ...d.data() })),
    };
  } catch (error) {
    console.warn("Firebase initialization failed; using sample schedule.", error);
  }
})();
