// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    apiKey: "AIzaSyCghBrFfyBm7wKCwaTop6-EC2nDnBNhPWM",
    authDomain: "attendence-system-7806e.firebaseapp.com",
    projectId: "attendence-system-7806e",
    storageBucket: "attendence-system-7806e.firebasestorage.app",
    messagingSenderId: "971292188819",
    appId: "1:971292188819:web:771e8acbcebe66ebea2d66",
    measurementId: "G-XEWD00X0DE"
  };

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);