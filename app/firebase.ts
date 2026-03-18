import { initializeApp, getApps } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyAPMXkMAd6xwMrTfL9iuIPM58MfNRewD6o",
  authDomain: "bankapp-f74c5.firebaseapp.com",
  projectId: "bankapp-f74c5",
  storageBucket: "bankapp-f74c5.firebasestorage.app",
  messagingSenderId: "387285825498",
  appId: "1:387285825498:web:883df9c5e7291041d5f2e3"
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]

export const auth = getAuth(app)
export const db = getFirestore(app)
export default app