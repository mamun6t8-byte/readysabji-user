
import { auth, db } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  updateProfile
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// =====================================
// ReadySabji - User Registration System
// =====================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

  registerForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const nameInput = document.getElementById("name");
    const phoneInput = document.getElementById("phone");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");

    if (!nameInput || !phoneInput || !emailInput || !passwordInput) {
      alert("Registration Form-এর কোনো প্রয়োজনীয় Field পাওয়া যায়নি!");
      return;
    }

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    // Validate empty fields
    if (!name || !phone || !email || !password) {
      alert("সব তথ্য পূরণ করুন।");
      return;
    }

    // Validate name
    if (name.length < 2) {
      alert("সঠিক নাম লিখুন।");
      return;
    }

    // Validate Bangladesh phone number
    if (!/^01[0-9]{9}$/.test(phone)) {
      alert("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।");
      return;
    }

    // Gmail only
    if (!/^[^\s@]+@gmail\.com$/i.test(email)) {
      alert("শুধু Gmail ব্যবহার করুন।");
      return;
    }

    // Password validation
    if (password.length < 6) {
      alert("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
      return;
    }

    const submitButton = registerForm.querySelector(
      'button[type="submit"]'
    );

    const originalText = submitButton
      ? submitButton.textContent
      : "";

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "অ্যাকাউন্ট তৈরি হচ্ছে...";
    }

    let createdUser = null;

    try {

      // 1. Create Firebase Authentication Account
      const userCredential =
        await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

      createdUser = userCredential.user;

      // 2. Save Display Name
      await updateProfile(createdUser, {
        displayName: name
      });

      // 3. Create User Profile in Firestore
      await setDoc(
        doc(db, "users", createdUser.uid),
        {
          uid: createdUser.uid,
          name: name,
          phone: phone,
          email: email,

          // Delivery Address
          district: "",
          upazila: "",
          address: "",

          // Account Information
          role: "user",
          status: "active",

          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }
      );

      alert("অভিনন্দন! আপনার ReadySabji অ্যাকাউন্ট তৈরি হয়েছে।");

      // 4. Go to Login Page
      window.location.href = "login.html";

    } catch (error) {

      console.error("Registration Error:", error);

      if (createdUser) {

        alert(
          "আপনার Firebase Account তৈরি হয়েছে, " +
          "কিন্তু Profile তথ্য সংরক্ষণে সমস্যা হয়েছে। " +
          "Error: " + error.message
        );

      } else if (error.code === "auth/email-already-in-use") {

        alert("এই Gmail দিয়ে আগে থেকেই অ্যাকাউন্ট আছে।");

      } else if (error.code === "auth/weak-password") {

        alert("আরও শক্তিশালী পাসওয়ার্ড দিন।");

      } else if (error.code === "auth/invalid-email") {

        alert("সঠিক Gmail ঠিকানা দিন।");

      } else {

        alert("অ্যাকাউন্ট তৈরি হয়নি। আবার চেষ্টা করুন। Error: " + error.message);

      }

    } finally {

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalText || "অ্যাকাউন্ট তৈরি করুন";
      }

    }

  });

}
