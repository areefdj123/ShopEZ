import { getData, saveData } from "../utils/storage.js";
import { getCart, calculateCartTotals, updateCartCount } from "./cart.js";
import { updateWishlistCount } from "./wishlist.js";
import { validateCheckoutForm } from "../utils/validatation.js";


const ORDERS_KEY = "shopez_orders";
const USER_KEY = "shopez_user";
const PRODUCTS_KEY = "shopez_products";

// --- 1. CHECKOUT PAGE LOGIC ---
async function initCheckoutPage() {
  const checkoutForm = document.querySelector("#checkout-form");
  if (!checkoutForm) return;

  updateCartCount();
  updateWishlistCount();

  const cart = getCart();
  const wrapper = document.querySelector("#checkout-wrapper");
  const confirmBox = document.querySelector("#order-confirmation-box");

  // Redirect if cart is empty
  if (cart.length === 0) {
    wrapper.innerHTML = `
      <div class="empty-cart-card" style="width: 100%;">
        <h3>Your cart is empty</h3>
        <p>Add some products before proceeding to checkout.</p>
        <a href="products.html" class="apply-btn" style="display: inline-block; width: auto; padding: 10px 24px;">Go to Shop</a>
      </div>
    `;
    return;
  }

  // Pre-fill user details if logged in
  const currentUser = getData(USER_KEY, null);
  if (currentUser) {
    document.querySelector("#fullName").value = currentUser.name || "";
    document.querySelector("#email").value = currentUser.email || "";
  }

  // Render Order Summary Items & Totals
  const itemsList = document.querySelector("#checkout-items-list");
  itemsList.innerHTML = cart
    .map(
      (item) => `
      <div class="checkout-mini-item">
        <span>${item.title} <strong>x${item.quantity}</strong></span>
        <span>Rs. ${(item.price * item.quantity).toLocaleString()}</span>
      </div>
    `
    )
    .join("");

  const totals = calculateCartTotals();
  document.querySelector("#chk-subtotal").textContent = `Rs. ${totals.subtotal.toLocaleString()}`;
  document.querySelector("#chk-tax").textContent = `Rs. ${totals.tax.toLocaleString()}`;
  document.querySelector("#chk-shipping").textContent = totals.shipping === 0 ? "FREE" : `Rs. ${totals.shipping}`;
  document.querySelector("#chk-total").textContent = `Rs. ${totals.grandTotal.toLocaleString()}`;

  if (totals.discount > 0) {
    document.querySelector("#chk-discount-row").style.display = "flex";
    document.querySelector("#chk-discount").textContent = `- Rs. ${totals.discount.toLocaleString()}`;
  }

  // Form Submission
  checkoutForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Clear previous errors
    document.querySelectorAll(".field-error").forEach((el) => (el.textContent = ""));

    const formData = {
      fullName: document.querySelector("#fullName").value,
      email: document.querySelector("#email").value,
      phone: document.querySelector("#phone").value,
      address: document.querySelector("#address").value,
      city: document.querySelector("#city").value,
      paymentMethod: document.querySelector('input[name="paymentMethod"]:checked').value,
    };

    const validation = validateCheckoutForm(formData);
    if (!validation.isValid) {
      Object.keys(validation.errors).forEach((field) => {
        const errEl = document.querySelector(`#err-${field}`);
        if (errEl) errEl.textContent = validation.errors[field];
      });
      return;
    }

    // 1. Create New Order Object
    const orderId = "ORD-" + Math.floor(100000 + Math.random() * 900000);
    const newOrder = {
      orderId,
      date: new Date().toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" }),
      customer: formData,
      items: cart,
      totals,
      status: "Pending",
    };

    // 2. Save Order to LocalStorage
    const existingOrders = getData(ORDERS_KEY, []);
    existingOrders.unshift(newOrder);
    saveData(ORDERS_KEY, existingOrders);

    // 3. Deduct Stock from Products in LocalStorage
    let allProducts = getData(PRODUCTS_KEY, null);
    if (!allProducts || allProducts.length === 0) {
      const res = await fetch("../js/data/product.json");
      allProducts = await res.json();
    }

    allProducts = allProducts.map((prod) => {
      const boughtItem = cart.find((c) => c.id === prod.id);
      if (boughtItem) {
        return { ...prod, stock: Math.max(0, prod.stock - boughtItem.quantity) };
      }
      return prod;
    });
    saveData(PRODUCTS_KEY, allProducts);

    // 4. Clear Cart & Coupon
    saveData("shopez_cart", []);
    localStorage.removeItem("shopez_coupon");
    updateCartCount();

    // 5. Show Confirmation Screen
    wrapper.style.display = "none";
    confirmBox.style.display = "block";
    document.querySelector("#confirmed-order-id").textContent = `Order ID: ${orderId} | Total Paid: Rs. ${totals.grandTotal.toLocaleString()}`;
  });
}

// --- 2. SIMULATED LOGIN / SIGNUP PAGE LOGIC ---
function initLoginPage() {
  const loginForm = document.querySelector("#login-form");
  if (!loginForm) return;

  updateCartCount();
  updateWishlistCount();

  const loggedInView = document.querySelector("#logged-in-box");
  const currentUser = getData(USER_KEY, null);

  if (currentUser) {
    loginForm.style.display = "none";
    loggedInView.style.display = "block";
    document.querySelector("#welcome-user-name").textContent = currentUser.name;
    document.querySelector("#welcome-user-email").textContent = currentUser.email;
  }

    loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.querySelector("#login-name").value.trim();
    const email = document.querySelector("#login-email").value.trim();

    if (name.length < 2 || !email.includes("@")) {
      alert("Please enter a valid name and email.");
      return;
    }

    saveData(USER_KEY, { name, email, role: "admin" });
    window.location.href = "admin.html"; // Login hote hi direct Admin Dashboard khulega!
  });


  const logoutBtn = document.querySelector("#logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem(USER_KEY);
      window.location.reload();
    });
  }
}

// --- 3. ORDER HISTORY PAGE LOGIC ---
function initOrdersPage() {
  const ordersContainer = document.querySelector("#orders-list-container");
  if (!ordersContainer) return;

  updateCartCount();
  updateWishlistCount();

  const orders = getData(ORDERS_KEY, []);

  if (orders.length === 0) {
    ordersContainer.innerHTML = `
      <div class="empty-cart-card">
        <i class="fa-solid fa-box-open"></i>
        <h3>No Orders Yet</h3>
        <p>You haven't placed any orders yet.</p>
        <a href="products.html" class="apply-btn" style="display: inline-block; width: auto; padding: 10px 24px;">Start Shopping</a>
      </div>
    `;
    return;
  }

  ordersContainer.innerHTML = orders
    .map(
      (order) => `
      <div class="order-history-card">
        <div class="order-card-header">
          <div>
            <strong>Order ID: ${order.orderId}</strong>
            <span style="color: #64748b; font-size: 13px; margin-left: 12px;">Placed on ${order.date}</span>
          </div>
          <span class="status-badge status-${order.status.toLowerCase()}">${order.status}</span>
        </div>
        <div class="order-card-items">
          ${order.items
            .map(
              (item) => `
              <div class="order-mini-row">
                <span>${item.title} × ${item.quantity}</span>
                <span>Rs. ${(item.price * item.quantity).toLocaleString()}</span>
              </div>
            `
            )
            .join("")}
        </div>
        <div class="order-card-footer">
          <span>Deliver to: <strong>${order.customer.fullName}</strong> (${order.customer.city})</span>
          <span style="font-size: 16px; font-weight: 700;">Total: Rs. ${order.totals.grandTotal.toLocaleString()}</span>
        </div>
      </div>
    `
    )
    .join("");
}

initCheckoutPage();
initLoginPage();
initOrdersPage();
