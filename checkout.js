
import { auth, db } from "../../js/firebase.js";

import {
  addDoc,
  collection,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// =================================
// ReadySabji - Complete Order System
// =================================

const PERSONAL_NUMBER = "01333179585";

const form = document.getElementById("checkoutForm");
const paymentBox = document.getElementById("mobilePayment");
const transactionInput = document.getElementById("transactionId");
const copyButton = document.getElementById("copyNumber");
const copyMessage = document.getElementById("copyMessage");

let cart = [];

try {
  cart = JSON.parse(
    localStorage.getItem("readySabjiCart") || "[]"
  );

  if (!Array.isArray(cart)) cart = [];

} catch (error) {
  cart = [];
}

// =================================
// Calculate Total
// =================================

function calculateTotal() {
  return cart.reduce((sum, item) => {
    return sum +
      Number(item.price) * Number(item.quantity);
  }, 0);
}

// =================================
// Show Order Items
// =================================

function showOrderItems() {

  const container = document.getElementById("orderItems");
  const totalElement = document.getElementById("checkoutTotal");

  if (!container || !totalElement) return;

  if (!cart.length) {
    container.innerHTML = "<p>আপনার Cart খালি।</p>";
    totalElement.textContent = "0 ৳";
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="order-item">
      <p>
        🥬 ${item.name}
        × ${item.quantity} কেজি
        = ${item.price * item.quantity} ৳
      </p>
    </div>
  `).join("");

  totalElement.textContent = calculateTotal() + " ৳";
}

// =================================
// Payment Method
// =================================

const paymentMethods = document.querySelectorAll(
  'input[name="paymentMethod"]'
);

function updatePaymentMethod() {

  const selected = document.querySelector(
    'input[name="paymentMethod"]:checked'
  );

  const online = selected && selected.value !== "COD";

  paymentBox.hidden = !online;
  transactionInput.required = Boolean(online);

  if (!online) {
    transactionInput.value = "";
  }
}

paymentMethods.forEach(input => {
  input.addEventListener("change", updatePaymentMethod);
});

// =================================
// Copy Payment Number
// =================================

if (copyButton) {

  copyButton.addEventListener("click", async () => {

    try {

      await navigator.clipboard.writeText(PERSONAL_NUMBER);

      copyMessage.textContent = "নম্বর কপি হয়েছে!";
      copyMessage.style.color = "green";

    } catch (error) {

      const temp = document.createElement("textarea");

      temp.value = PERSONAL_NUMBER;

      document.body.appendChild(temp);

      temp.select();

      const copied = document.execCommand("copy");

      temp.remove();

      copyMessage.textContent = copied
        ? "নম্বর কপি হয়েছে!"
        : "নম্বরটি কপি করুন: " + PERSONAL_NUMBER;

      copyMessage.style.color = copied ? "green" : "red";

    }

  });

}

// =================================
// Submit Order
// =================================

form.addEventListener("submit", async (event) => {

  event.preventDefault();

  const user = auth.currentUser;

  if (!user) {
    alert("অর্ডার করতে আগে Login করুন।");
    return;
  }

  if (!cart.length) {
    alert("আপনার Cart খালি!");
    return;
  }

  const name = document.getElementById("customerName").value.trim();

  const phone = document.getElementById("customerPhone").value.trim();

  const address = document.getElementById("customerAddress").value.trim();

  const paymentMethod = document.querySelector(
    'input[name="paymentMethod"]:checked'
  )?.value;

  const transactionId = transactionInput.value.trim();

  if (!name || !/^01[0-9]{9}$/.test(phone) || !address) {
    alert("সঠিক নাম, মোবাইল নম্বর ও ঠিকানা দিন।");
    return;
  }

  if (!paymentMethod) {
    alert("পেমেন্ট পদ্ধতি নির্বাচন করুন।");
    return;
  }

  if (paymentMethod !== "COD" && !transactionId) {
    alert("Transaction ID দিন।");
    return;
  }

  // Validate cart data

  const validCart = cart.every(item =>
    item &&
    typeof item.name === "string" &&
    Number.isFinite(Number(item.price)) &&
    Number(item.price) >= 0 &&
    Number.isInteger(Number(item.quantity)) &&
    Number(item.quantity) > 0
  );

  if (!validCart) {
    alert("কার্টের পণ্যের তথ্যে সমস্যা আছে।");
    return;
  }

  const button = form.querySelector('button[type="submit"]');

  button.disabled = true;
  button.textContent = "অর্ডার পাঠানো হচ্ছে...";

  try {

    const total = calculateTotal();

    // Product information

    const orderItems = cart.map(item => ({
      name: item.name,
      price: Number(item.price),
      quantity: Number(item.quantity),
      unit: "কেজি"
    }));

    // Complete Order Data

    const orderData = {

      // User information
      userId: user.uid,
      customerName: name,
      phone: phone,
      address: address,

      // Products
      items: orderItems,
      products: orderItems,

      // Total amount
      total: total,
      totalAmount: total,

      // Payment information
      paymentMethod: paymentMethod,

      paymentNumber: paymentMethod === "COD"
        ? ""
        : PERSONAL_NUMBER,

      transactionId: paymentMethod === "COD"
        ? ""
        : transactionId,

      paymentInstruction: paymentMethod === "COD"
        ? "Cash on Delivery"
        : "Send Money",

      paymentStatus: paymentMethod === "COD"
        ? "Unpaid"
        : "Pending Verification",

      // Order status
      status: "pending",
      orderStatus: "Pending",

      // Date
      createdAt: serverTimestamp()

    };

    // Save to Firestore

    const orderRef = await addDoc(
      collection(db, "orders"),
      orderData
    );

    // Clear Cart

    localStorage.removeItem("readySabjiCart");

    cart = [];

    showOrderItems();

    updatePaymentMethod();

    form.reset();

    const message = document.getElementById("orderMessage");

    message.style.color = "green";

    message.textContent =
      "অভিনন্দন! আপনার অর্ডার সফল হয়েছে। Order ID: " +
      orderRef.id;

    alert("আপনার অর্ডার সফলভাবে জমা হয়েছে!");

    // Go to My Orders

    setTimeout(() => {
      window.location.href = "../orders.html";
    }, 1500);

  } catch (error) {

    console.error("Order Error:", error);

    alert("অর্ডার করা যায়নি। আবার চেষ্টা করুন।");

  } finally {

    button.disabled = false;
    button.textContent = "অর্ডার নিশ্চিত করুন";

  }

});

// =================================
// Start Checkout
// =================================

updatePaymentMethod();
showOrderItems();
