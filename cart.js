
// =================================
// ReadySabji - Cart System
// =================================

let cart = JSON.parse(
  localStorage.getItem("readySabjiCart") || "[]"
);

// Save Cart
function saveCart() {
  localStorage.setItem(
    "readySabjiCart",
    JSON.stringify(cart)
  );
}

// Add Product
function addToCart(product) {
  const existing = cart.find(
    item => item.name === product.name
  );

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      name: product.name,
      price: product.price,
      emoji: product.emoji,
      quantity: 1
    });
  }

  saveCart();
  updateCart();
}

// Increase Quantity
function increaseQuantity(index) {
  if (!cart[index]) return;

  cart[index].quantity++;
  saveCart();
  updateCart();
}

// Decrease Quantity
function decreaseQuantity(index) {
  if (!cart[index]) return;

  cart[index].quantity--;

  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }

  saveCart();
  updateCart();
}

// Calculate Total
function getCartTotal() {
  return cart.reduce(
    (total, item) =>
      total + item.price * item.quantity,
    0
  );
}

// Update Cart Display
function updateCart() {
  const count = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const countElement =
    document.getElementById("cartCount");

  if (countElement) {
    countElement.textContent = count;
  }

  const totalElement =
    document.getElementById("cartTotal");

  if (totalElement) {
    totalElement.textContent = getCartTotal() + " ৳";
  }
}

updateCart();
