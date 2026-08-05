import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics } from "firebase/analytics";
import { getFunctions } from "firebase/functions";

export const firebaseConfig = {
  apiKey: "AIzaSyDl6qkMtSziDPAicdLxoZTtCumnmvebIkI",
  authDomain: "wakiliwangu-legal-workspace.firebaseapp.com",
  projectId: "wakiliwangu-legal-workspace",
  storageBucket: "wakiliwangu-legal-workspace.firebasestorage.app",
  messagingSenderId: "701886693904",
  appId: "1:701886693904:web:30bab02184adb6f5530095",
  measurementId: "G-P4ZFZDCFF1"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);

export const storage = getStorage(app, "gs://wakiliwangu-legal-workspace.firebasestorage.app");
export const analytics = getAnalytics(app);
