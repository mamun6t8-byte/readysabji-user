
import { auth } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// ==================================
// ReadySabji USER Account System
// ==================================

window.accountReady = false;
window.userLoggedIn = false;
window.currentUser = null;

// ==================================
// Login State
// ==================================

onAuthStateChanged(auth, (user) => {

  window.currentUser = user;
  window.userLoggedIn = !!user;
  window.accountReady = true;

  window.dispatchEvent(new Event("accountReady"));

  if (user) {

    console.log("User Login Successful:", user.email);

    const action = localStorage.getItem(
      "readySabjiPendingAction"
    );

    if (action && location.pathname.endsWith("index.html")) {

      if (typeof window.restorePendingAction === "function") {
        window.restorePendingAction();
      }

    }

  } else {

    console.log("User is not logged in");

  }

});

// ==================================
// Check User Login
// ==================================

window.isUserLoggedIn = function () {
  return !!window.userLoggedIn;
};

// ==================================
// Get Current User
// ==================================

window.getCurrentUser = function () {
  return window.currentUser;
};

// ==================================
// Require User Account
// ==================================

window.requireAccount = function (action = "home") {

  if (window.userLoggedIn) {
    return true;
  }

  localStorage.setItem(
    "readySabjiPendingAction",
    action
  );

  if (typeof window.openLoginPopup === "function") {
    window.openLoginPopup();
  } else {
    alert("প্রথমে Login করুন।");
  }

  return false;
};
