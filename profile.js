
import { auth, db } from "./firebase.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// =====================================
// ReadySabji - User Profile System
// =====================================

const nameElement = document.getElementById("name");
const phoneElement = document.getElementById("phone");
const emailElement = document.getElementById("email");
const statusElement = document.getElementById("status");
const userNameElement = document.getElementById("userName");
const messageElement = document.getElementById("profileMessage");

const logoutButton = document.getElementById("logoutButton");
const ordersButton = document.getElementById("ordersButton");
const homeButton = document.getElementById("homeButton");

// =====================================
// My Orders Button
// =====================================

if (ordersButton) {
  ordersButton.addEventListener("click", () => {
    window.location.href = "../orders.html";
  });
}

// =====================================
// Home Button
// =====================================

if (homeButton) {
  homeButton.addEventListener("click", () => {
    window.location.href = "../index.html";
  });
}

// =====================================
// Load Firebase User Information
// =====================================

onAuthStateChanged(auth, async (user) => {

  if (!user) {
    window.location.replace("../login.html");
    return;
  }

  try {

    const userRef = doc(db, "users", user.uid);

    const userSnapshot = await getDoc(userRef);

    if (!userSnapshot.exists()) {

      messageElement.textContent =
        "আপনার Profile তথ্য পাওয়া যায়নি।";

      return;
    }

    const data = userSnapshot.data();

    const name =
      data.name || user.displayName || "ব্যবহারকারী";

    const phone =
      data.phone || "তথ্য পাওয়া যায়নি";

    const email =
      data.email || user.email || "তথ্য পাওয়া যায়নি";

    const status = data.status || "active";

    // Show User Information

    userNameElement.textContent = name;

    nameElement.textContent = name;

    phoneElement.textContent = phone;

    emailElement.textContent = email;

    if (status === "active") {

      statusElement.textContent = "সক্রিয়";

      messageElement.textContent = "";

      logoutButton.disabled = false;

    } else {

      statusElement.textContent = "নিষ্ক্রিয়";

      messageElement.textContent =
        "আপনার অ্যাকাউন্ট বর্তমানে সক্রিয় নয়।";

      logoutButton.disabled = false;

    }

  } catch (error) {

    console.error("Profile Error:", error);

    messageElement.textContent =
      "Profile লোড করা যায়নি: " + error.message;

  }

});

// =====================================
// Logout System
// =====================================

if (logoutButton) {

  logoutButton.addEventListener("click", async () => {

    if (!confirm("আপনি কি সত্যিই Logout করতে চান?")) {
      return;
    }

    try {

      await signOut(auth);

      localStorage.removeItem("readySabjiPendingAction");

      window.location.replace("../index.html");

    } catch (error) {

      console.error("Logout Error:", error);

      alert("Logout করা যায়নি। আবার চেষ্টা করুন।");

    }

  });

}
