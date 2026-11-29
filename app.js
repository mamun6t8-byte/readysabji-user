
/* ==========================================
   ReadySabji - User App
   Firestore Product + Login + Cart + Orders
========================================== */

import { db } from "./firebase.js";

import {
  collection,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// ==========================================
// 1. FIRESTORE PRODUCTS
// ==========================================

const productsRef = collection(db, "products");

let vegetables = [];
let productsLoaded = false;

const products = document.getElementById("products");

let cart = loadCart();
let selectedProduct = null;
let productQuantity = 1;

// ==========================================
// 2. BANGLA NUMBER
// ==========================================

function banglaNumber(number) {
  return String(number).replace(/[0-9]/g, digit =>
    "০১২৩৪৫৬৭৮৯"[digit]
  );
}

// ==========================================
// 3. SAFE HTML
// ==========================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// ==========================================
// 4. ACCOUNT PROTECTION
// ==========================================

function checkAccount(action) {

  if (window.accountReady && window.isUserLoggedIn?.()) {
    return true;
  }

  localStorage.setItem(
    "readySabjiPendingAction",
    action
  );

  if (window.accountReady) {

    if (typeof window.openLoginPopup === "function") {
      window.openLoginPopup();
    } else {
      alert("Login সিস্টেম পাওয়া যাচ্ছে না।");
    }

  } else {

    const waitForAccount = () => {

      if (!window.accountReady) return;

      window.removeEventListener(
        "accountReady",
        waitForAccount
      );

      if (window.isUserLoggedIn?.()) {
        restorePendingAction();
      } else if (typeof window.openLoginPopup === "function") {
        window.openLoginPopup();
      }

    };

    window.addEventListener("accountReady", waitForAccount);
  }

  return false;
}

// ==========================================
// 5. CART STORAGE
// ==========================================

function loadCart() {

  try {

    const data = JSON.parse(
      localStorage.getItem("readySabjiCart") || "[]"
    );

    if (!Array.isArray(data)) return [];

    return data.filter(item =>
      item &&
      typeof item.name === "string" &&
      Number.isFinite(Number(item.price)) &&
      Number.isInteger(item.quantity) &&
      item.quantity > 0
    ).map(item => ({
      ...item,
      price: Number(item.price)
    }));

  } catch {
    return [];
  }
}

function saveCart() {

  localStorage.setItem(
    "readySabjiCart",
    JSON.stringify(cart)
  );

}

// ==========================================
// 6. ADMIN PRODUCT LIVE SYNC
// ==========================================

onSnapshot(productsRef, (snapshot) => {

  vegetables = [];

  snapshot.forEach(productDoc => {

    const data = productDoc.data();

    vegetables.push({
      id: productDoc.id,
      name: data.name || "নাম নেই",
      price: Number(data.price) || 0,
      image: data.image || "",
      description: data.description || "",
      stock: Number(data.stock) || 0
    });

  });

  productsLoaded = true;

  showProducts(
    document.querySelector('input[type="search"]')?.value || ""
  );

  updateCart();

}, (error) => {

  console.error("Product Sync Error:", error);

  if (products) {
    products.innerHTML =
      "<p>পণ্য লোড হয়নি। Firestore Rules এবং Internet পরীক্ষা করুন।</p>";
  }

});

// ==========================================
// 7. SHOW PRODUCTS
// ==========================================

function showProducts(searchText = "") {

  if (!products) return;

  products.innerHTML = "";

  if (!productsLoaded) {
    products.innerHTML = "<p>পণ্য লোড হচ্ছে...</p>";
    return;
  }

  const filtered = vegetables.filter(item =>
    item.name.toLowerCase().includes(
      searchText.trim().toLowerCase()
    )
  );

  if (!filtered.length) {
    products.innerHTML =
      "<p>এখনো কোনো পণ্য পাওয়া যায়নি!</p>";
    return;
  }

  filtered.forEach(item => {

    const card = document.createElement("div");

    card.className = "product-card";

    const imageHTML = item.image
      ? `<img src="${escapeHTML(item.image)}"
           alt="${escapeHTML(item.name)}"
           style="width:100%;height:130px;object-fit:contain;border-radius:10px;">`
      : "";

    const stockText = item.stock > 0
      ? `স্টক: ${banglaNumber(item.stock)} কেজি`
      : "স্টক শেষ";

    card.innerHTML = `

      ${imageHTML}

      <h3>${escapeHTML(item.name)}</h3>

      <p>দাম: ৳${banglaNumber(item.price)} / কেজি</p>

      <p>${stockText}</p>

      <button type="button"
        class="add-cart-btn"
        ${item.stock <= 0 ? "disabled" : ""}
        style="
          background:${item.stock > 0 ? "#16834f" : "#999"};
          color:white;
          padding:12px;
          width:100%;
          border:0;
          border-radius:9px;
          font-weight:bold;
          cursor:pointer;
        ">
        ${item.stock > 0 ? "🛒 কার্টে যোগ করুন" : "স্টক শেষ"}
      </button>

      <p>বিস্তারিত দেখতে Card-এ ক্লিক করুন</p>

    `;

    card.addEventListener("click", () => {
      showDetails(item.id);
    });

    card.querySelector(".add-cart-btn")
      .addEventListener("click", event => {

        event.stopPropagation();

        if (item.stock <= 0) {
          alert("এই পণ্যের স্টক শেষ!");
          return;
        }

        if (!checkAccount("product:" + item.id)) return;

        addProduct(item.id, 1);

      });

    products.appendChild(card);

  });

}

// ==========================================
// 8. CREATE PAGES
// ==========================================

function createPages() {

  let detailsPage = document.getElementById("detailsPage");

  if (!detailsPage) {

    detailsPage = document.createElement("section");
    detailsPage.id = "detailsPage";
    detailsPage.style.display = "none";

    document.querySelector("main").appendChild(detailsPage);

  }

  if (!document.getElementById("productDetails")) {

    const div = document.createElement("div");
    div.id = "productDetails";

    detailsPage.appendChild(div);

  }

  let cartPage = document.getElementById("cartPage");

  if (!cartPage) {

    cartPage = document.createElement("section");
    cartPage.id = "cartPage";
    cartPage.style.display = "none";

    cartPage.innerHTML = `
      <h2>🛒 আমার কার্ট</h2>
      <div id="cartItems"></div>
      <h3 id="totalPrice">মোট: ৳০</h3>

      <button onclick="goCheckout()">
        অর্ডার করতে এগিয়ে যান
      </button>

      <button onclick="showHome()">
        আরও সবজি কিনুন
      </button>
    `;

    document.querySelector("main").appendChild(cartPage);

  }

}

// ==========================================
// 9. PRODUCT DETAILS
// ==========================================

function showDetails(id) {

  const item = vegetables.find(p => p.id === id);

  if (!item) return;

  if (!checkAccount("product:" + id)) return;

  createPages();

  selectedProduct = id;
  productQuantity = 1;

  document.getElementById("homePage").style.display = "none";
  document.getElementById("detailsPage").style.display = "block";
  document.getElementById("cartPage").style.display = "none";

  document.getElementById("productDetails").innerHTML = `

    <div style="
      background:white;
      padding:25px;
      margin:15px;
      border-radius:18px;
      text-align:center;
    ">

      <button onclick="showHome()">⬅ ফিরে যান</button>

      ${item.image ? `
        <img src="${escapeHTML(item.image)}"
          style="width:100%;max-height:250px;object-fit:contain;">
      ` : ""}

      <h2>${escapeHTML(item.name)}</h2>

      <h3>দাম: ৳${banglaNumber(item.price)} / কেজি</h3>

      <p>${escapeHTML(item.description)}</p>

      <p>স্টক: ${banglaNumber(item.stock)} কেজি</p>

      <h3>পরিমাণ নির্বাচন করুন</h3>

      <button onclick="changeQuantity(-1)">−</button>

      <b id="quantityDisplay">১ কেজি</b>

      <button onclick="changeQuantity(1)"
        ${item.stock <= 1 ? "disabled" : ""}>+</button>

      <h3 id="productTotal">
        মোট: ৳${banglaNumber(item.price)}
      </h3>

      <button onclick="addSelectedToCart()"
        ${item.stock <= 0 ? "disabled" : ""}>
        🛒 কার্টে যোগ করুন
      </button>

    </div>

  `;

  window.scrollTo(0, 0);

}

// ==========================================
// 10. CHANGE QUANTITY
// ==========================================

function changeQuantity(amount) {

  if (!selectedProduct) return;

  const item = vegetables.find(p => p.id === selectedProduct);

  if (!item) return;

  const nextQuantity = productQuantity + amount;

  if (nextQuantity < 1 || nextQuantity > item.stock) {
    return;
  }

  productQuantity = nextQuantity;

  document.getElementById("quantityDisplay").textContent =
    banglaNumber(productQuantity) + " কেজি";

  document.getElementById("productTotal").textContent =
    "মোট: ৳" + banglaNumber(productQuantity * item.price);

}

// ==========================================
// 11. ADD SELECTED PRODUCT
// ==========================================

function addSelectedToCart() {

  if (!selectedProduct) return;

  if (!checkAccount("product:" + selectedProduct)) return;

  addProduct(selectedProduct, productQuantity);

}

// ==========================================
// 12. ADD PRODUCT TO CART
// ==========================================

function addProduct(id, quantity) {

  if (!checkAccount("product:" + id)) return;

  const item = vegetables.find(p => p.id === id);

  if (!item || item.stock <= 0) {
    alert("পণ্যটি বর্তমানে পাওয়া যাচ্ছে না।");
    return;
  }

  if (!Number.isInteger(quantity) || quantity < 1) return;

  const found = cart.find(p => p.productId === id);

  const alreadyInCart = found ? found.quantity : 0;

  if (alreadyInCart + quantity > item.stock) {
    alert("দুঃখিত! পর্যাপ্ত স্টক নেই।");
    return;
  }

  if (found) {

    found.quantity += quantity;
    found.price = item.price;

  } else {

    cart.push({
      productId: item.id,
      name: item.name,
      price: item.price,
      quantity: quantity
    });

  }

  updateCart();

  alert(item.name + " কার্টে যোগ হয়েছে!");

  showCart();

}

// ==========================================
// 13. UPDATE CART
// ==========================================

function updateCart() {

  // Update current product prices
  cart.forEach(cartItem => {

    const product = vegetables.find(
      p => p.id === cartItem.productId
    );

    if (product) {
      cartItem.price = product.price;
      cartItem.name = product.name;
    }

  });

  saveCart();

  const count = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const nav = document.querySelector("nav span:nth-child(2)");

  if (nav) {
    nav.textContent =
      "🛒 Cart (" + banglaNumber(count) + ")";
  }

  if (document.getElementById("cartPage")?.style.display === "block") {
    renderCart();
  }

}

// ==========================================
// 14. SHOW HOME
// ==========================================

function showHome() {

  createPages();

  document.getElementById("homePage").style.display = "block";
  document.getElementById("detailsPage").style.display = "none";
  document.getElementById("cartPage").style.display = "none";

  selectedProduct = null;

  window.scrollTo(0, 0);

}

// ==========================================
// 15. SHOW CART
// ==========================================

function showCart() {

  if (!checkAccount("cart")) return;

  createPages();

  document.getElementById("homePage").style.display = "none";
  document.getElementById("detailsPage").style.display = "none";
  document.getElementById("cartPage").style.display = "block";

  renderCart();

  window.scrollTo(0, 0);

}

// ==========================================
// 16. RENDER CART
// ==========================================

function renderCart() {

  const cartItems = document.getElementById("cartItems");
  const totalPrice = document.getElementById("totalPrice");

  if (!cartItems || !totalPrice) return;

  cartItems.innerHTML = "";

  let total = 0;
  let unavailable = false;

  if (!cart.length) {
    cartItems.innerHTML = "<p>🛒 আপনার কার্ট খালি!</p>";
  }

  cart.forEach((item, index) => {

    const product = vegetables.find(
      p => p.id === item.productId
    );

    const subtotal = item.price * item.quantity;
    total += subtotal;

    const isUnavailable = item.productId
      ? (!product || product.stock < item.quantity)
      : false;

    if (isUnavailable) unavailable = true;

    const div = document.createElement("div");

    div.style.cssText = `
      background:white;
      padding:15px;
      margin:12px 0;
      border-radius:12px;
    `;

    div.innerHTML = `

      <h3>${escapeHTML(item.name)}</h3>

      <p>প্রতি কেজি: ৳${banglaNumber(item.price)}</p>

      ${isUnavailable ? "<p style='color:red'>পণ্য বা পর্যাপ্ত স্টক পাওয়া যাচ্ছে না</p>" : ""}

      <button onclick="changeCartQuantity(${index},-1)">−</button>

      <b>${banglaNumber(item.quantity)} কেজি</b>

      <button onclick="changeCartQuantity(${index},1)"
        ${isUnavailable || item.quantity >= product?.stock ? "disabled" : ""}>+</button>

      <button onclick="removeCartItem(${index})">
        🗑️ মুছে ফেলুন
      </button>

      <h3>৳${banglaNumber(subtotal)}</h3>

    `;

    cartItems.appendChild(div);

  });

  totalPrice.textContent = "মোট: ৳" + banglaNumber(total);

  const checkoutButton = document.querySelector(
    '#cartPage button[onclick="goCheckout()"]'
  );

  if (checkoutButton) {
    checkoutButton.disabled = !cart.length || unavailable;
  }

}

// ==========================================
// 17. CHANGE CART QUANTITY
// ==========================================

function changeCartQuantity(index, amount) {

  if (!checkAccount("cart")) return;

  if (!cart[index]) return;

  const item = cart[index];

  if (amount > 0 && item.productId) {

    const product = vegetables.find(
      p => p.id === item.productId
    );

    if (!product || item.quantity >= product.stock) {
      alert("পর্যাপ্ত স্টক নেই!");
      return;
    }

  }

  item.quantity += amount;

  if (item.quantity <= 0) {
    cart.splice(index, 1);
  }

  updateCart();

}

// ==========================================
// 18. REMOVE CART ITEM
// ==========================================

function removeCartItem(index) {

  if (!checkAccount("cart")) return;

  if (!cart[index]) return;

  cart.splice(index, 1);

  updateCart();

}

// ==========================================
// 19. CHECKOUT
// ==========================================

function goCheckout() {

  if (!checkAccount("checkout")) return;

  if (!cart.length) {
    alert("আপনার কার্ট খালি!");
    return;
  }

  const unavailable = cart.some(item => {

    const product = vegetables.find(
      p => p.id === item.productId
    );

    return item.productId &&
      (!product || product.stock < item.quantity);

  });

  if (unavailable) {
    alert("কিছু পণ্যের স্টক নেই। কার্ট ঠিক করুন।");
    return;
  }

  saveCart();

  window.location.href = "pages/checkout.html";

}

// ==========================================
// 20. SEARCH
// ==========================================

const searchBox = document.querySelector(
  'input[type="search"]'
);

if (searchBox) {

  searchBox.addEventListener("input", function() {
    showProducts(this.value);
  });

}

// ==========================================
// 21. RESTORE PENDING ACTION
// ==========================================

function restorePendingAction() {

  if (!window.accountReady) return;

  if (!window.isUserLoggedIn?.()) return;

  const action = localStorage.getItem(
    "readySabjiPendingAction"
  );

  if (!action) return;

  if (!productsLoaded) return;

  localStorage.removeItem("readySabjiPendingAction");

  if (action.startsWith("product:")) {

    const id = action.substring(8);

    if (vegetables.some(p => p.id === id)) {
      showDetails(id);
    } else {
      showHome();
    }

  } else if (action === "cart") {

    showCart();

  } else if (action === "checkout") {

    showCart();

  } else if (action === "orders") {

    window.location.href = "orders.html";

  } else if (action === "profile") {

    window.location.href = "pages/profile.html";

  }

}

// ==========================================
// 22. NAVIGATION
// ==========================================

function showOrders() {

  if (!checkAccount("orders")) return;

  window.location.href = "orders.html";

}

function showProfile() {

  if (!checkAccount("profile")) return;

  window.location.href = "pages/profile.html";

}

// ==========================================
// 23. GLOBAL FUNCTIONS
// ==========================================

window.showProducts = showProducts;
window.showHome = showHome;
window.showCart = showCart;
window.showDetails = showDetails;

window.changeQuantity = changeQuantity;
window.addSelectedToCart = addSelectedToCart;
window.addProduct = addProduct;

window.changeCartQuantity = changeCartQuantity;
window.removeCartItem = removeCartItem;

window.goCheckout = goCheckout;

window.showOrders = showOrders;
window.showProfile = showProfile;

window.restorePendingAction = restorePendingAction;

// ==========================================
// 24. START APP
// ==========================================

createPages();

showProducts();

updateCart();

window.addEventListener(
  "accountReady",
  restorePendingAction
);

window.addEventListener(
  "load",
  restorePendingAction
);
