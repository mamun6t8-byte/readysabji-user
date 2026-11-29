
import { auth, db } from "./firebase.js";

import {
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// =====================================
// ReadySabji USER LOGIN SYSTEM
// =====================================

const loginForm = document.getElementById("loginForm");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

// Show / Hide Password

if (togglePassword && passwordInput) {

  togglePassword.addEventListener("click", function() {

    passwordInput.type =
      passwordInput.type === "password" ? "text" : "password";

    togglePassword.textContent =
      passwordInput.type === "password" ? "দেখুন" : "লুকান";

  });

}

// =====================================
// LOGIN FORM
// =====================================

if (loginForm) {

  loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const loginId = document.getElementById("loginId")
      ?.value.trim().toLowerCase();

    const password = passwordInput?.value;

    if (!loginId || !password) {
      alert("সব তথ্য পূরণ করুন।");
      return;
    }

    if (!/^[^\s@]+@gmail\.com$/i.test(loginId)) {
      alert("সঠিক Gmail দিয়ে Login করুন।");
      return;
    }

    const submitButton = loginForm.querySelector(
      'button[type="submit"]'
    );

    const originalText = submitButton?.textContent || "Login";

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Login হচ্ছে...";
    }

    try {

      // 1. Firebase Authentication

      const credential = await signInWithEmailAndPassword(
        auth,
        loginId,
        password
      );

      const user = credential.user;

      // 2. Check User Profile

      const userRef = doc(db, "users", user.uid);

      const userSnapshot = await getDoc(userRef);

      if (userSnapshot.exists()) {

        const userData = userSnapshot.data();

        // 3. Check Block Status

        if (userData.status === "blocked") {

          await import("https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js")
            .then(module => module.signOut(auth));

          alert("আপনার অ্যাকাউন্ট Admin বন্ধ করে দিয়েছেন।");
          return;

        }

        if (userData.status === "inactive") {

          await import("https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js")
            .then(module => module.signOut(auth));

          alert("আপনার অ্যাকাউন্ট বর্তমানে বন্ধ রয়েছে।");
          return;

        }

      } else {

        // 4. Create Missing User Profile

        await setDoc(userRef, {

          uid: user.uid,
          email: user.email,
          name: user.displayName || "",
          status: "active",
          createdAt: serverTimestamp()

        });

      }

      // 5. Login Success

      alert("Login সফল হয়েছে!");

      // 6. Return to User Home

      window.location.replace("index.html");

    } catch (error) {

      console.error("Login Error:", error);

      if (error.code === "auth/invalid-credential") {

        alert("Gmail অথবা Password ভুল হয়েছে।");

      } else if (error.code === "auth/too-many-requests") {

        alert("অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।");

      } else {

        alert("Login সমস্যা: " + error.message);

      }

    } finally {

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalText;
      }

    }

  });

}
