
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
  getAuth
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCh9sgThGSziMQNEY2wrzQy54iO5vDTdoU",
  authDomain: "readysabji.firebaseapp.com",
  projectId: "readysabji",
  messagingSenderId: "364635866612",
  appId: "1:364635866612:web:45b79b58f0c7140fb965a1"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
