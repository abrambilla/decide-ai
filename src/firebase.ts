import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, addDoc, doc, onSnapshot, updateDoc, deleteDoc, query, where, orderBy, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBR0VpHJ3CE9QuU2I4Aj00G1-aOI3jXl0g",
  authDomain: "decideai-4157d.firebaseapp.com",
  projectId: "decideai-4157d",
  storageBucket: "decideai-4157d.firebasestorage.app",
  messagingSenderId: "613507187269",
  appId: "1:613507187269:web:0bbd278cb2a871075ed92c",
  measurementId: "G-0MDPW3CFNQ"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Re-export tudo que os componentes precisam
export {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  collection,
  addDoc,
  doc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
};

export default app;
