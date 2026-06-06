// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDyPLi46LGxxS37is_ZjLX_h1QyVwPrzsg",
  authDomain: "juego-1-e9b6b.firebaseapp.com",
  projectId: "juego-1-e9b6b",
  storageBucket: "juego-1-e9b6b.firebasestorage.app",
  messagingSenderId: "829006676812",
  appId: "1:829006676812:web:b9c52a695a6818981c45e9",
  measurementId: "G-G7V9HJDEEY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);