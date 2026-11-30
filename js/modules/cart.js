import { saveData, getData } from "../utils/storage.js";
import { updateWishlistCount } from "./wishlist.js";


const CART_KEY = "shopez_cart";
const COUPON_KEY = "shopez_coupon";

const COUPONS = {
  SAVE10: { type: "percent", value: 10, label: "10% Discount Applied (SAVE10)" },
  FLAT500: { type: "flat", value: 500, label: "Rs. 500 Flat Discount Applied (FLAT500)" },
};

export function getCart() {
  return getData(CART_KEY, []);
}

export function addToCart(product, qty = 1) {
  const cart = getCart();
  const existingItem = cart.find((item) => item.id === product.id);

  if (existingItem) {
    if (existingItem.quantity + qty > product.stock) {
      alert(`Only ${product.stock} items left in stock!`);
      return;
    }
    existingItem.quantity += qty;
  } else {
    if (qty > product.stock) {
      alert("Out of stock!");
      return;
    }
    cart.push({
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
      stock: product.stock,
      quantity: qty,
    });
  }

  saveData(CART_KEY, cart);
  updateCartCount();
  alert(`${product.title} added to cart!`);
}

export function updateCartCount() {
  const badge = document.querySelector("#cart-count");
  if (badge) {
    const cart = getCart();
    const total = cart.reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = total;
  }
}

export function calculateCartTotals() {
  const cart = getCart();
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = Math.round(subtotal * 0.05);
  const shipping = subtotal > 5000 || subtotal === 0 ? 0 : 200;

  const appliedCode = localStorage.getItem(COUPON_KEY);
  let discount = 0;

  if (appliedCode && COUPONS[appliedCode] && subtotal > 0) {
    const coupon = COUPONS[appliedCode];
    discount = coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
    if (discount > subtotal) discount = subtotal;
  }

  const grandTotal = subtotal + tax + shipping - discount;
  return { subtotal, tax, shipping, discount, grandTotal, appliedCode };
}

function initCartPage() {
  const cartBody = document.querySelector("#cart-items-body");
  if (!cartBody) return;

  updateCartCount();
  updateWishlistCount();

  const emptyBox = document.querySelector("#empty-cart-box");
  const contentWrapper = document.querySelector("#cart-content-wrapper");
  const couponInput = document.querySelector("#coupon-input");
  const applyCouponBtn = document.querySelector("#apply-coupon-btn");
  const removeCouponBtn = document.querySelector("#remove-coupon-btn");
  const couponMsg = document.querySelector("#coupon-msg");

  function renderCart() {
    const cart = getCart();
    updateCartCount();

    if (cart.length === 0) {
      emptyBox.style.display = "block";
      contentWrapper.style.display = "none";
      localStorage.removeItem(COUPON_KEY);
      return;
    }

    emptyBox.style.display = "none";
    contentWrapper.style.display = "flex";

    cartBody.innerHTML = cart
      .map((item) => {
        const imgPath = item.image.startsWith("http") ? item.image : `../${item.image}`;
        const itemTotal = item.price * item.quantity;

        return `
          <tr data-id="${item.id}">
            <td>
              <div class="cart-product-info">
              <a href="product-details.html?id=${item.id}" class="cart-product-info">
                <img src="${imgPath}" alt="${item.title}" onerror="this.onerror=null; this.src='../assets/images/header-image.png';">
                <div>
                  <strong>${item.title}</strong>
                  <div style="font-size: 12px; color: #64748b;">Stock: ${item.stock}</div>
                </div>
              </div>
            </td>
            <td>Rs. ${item.price.toLocaleString()}</td>
            <td>
              <div class="cart-qty-controls">
                <button class="cart-minus-btn" data-id="${item.id}">-</button>
                <span>${item.quantity}</span>
                <button class="cart-plus-btn" data-id="${item.id}">+</button>
              </div>
            </td>
            <td><strong>Rs. ${itemTotal.toLocaleString()}</strong></td>
            <td>
              <button class="delete-item-btn" data-id="${item.id}" title="Remove item">
                <i class="fa-solid fa-trash"></i>
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    const { subtotal, tax, shipping, discount, grandTotal, appliedCode } = calculateCartTotals();

    document.querySelector("#summary-subtotal").textContent = `Rs. ${subtotal.toLocaleString()}`;
    document.querySelector("#summary-tax").textContent = `Rs. ${tax.toLocaleString()}`;
    document.querySelector("#summary-shipping").textContent = shipping === 0 ? "FREE" : `Rs. ${shipping}`;
    document.querySelector("#summary-total").textContent = `Rs. ${grandTotal.toLocaleString()}`;

    const discountRow = document.querySelector("#discount-row");
    if (discount > 0 && appliedCode) {
      discountRow.style.display = "flex";
      document.querySelector("#summary-discount").textContent = `- Rs. ${discount.toLocaleString()}`;
      couponMsg.textContent = COUPONS[appliedCode].label;
      couponMsg.style.color = "#16a34a";
      removeCouponBtn.style.display = "inline-block";
    } else {
      discountRow.style.display = "none";
      removeCouponBtn.style.display = "none";
    }
  }

  cartBody.addEventListener("click", (e) => {
    const id = Number(e.target.closest("button")?.dataset.id);
    if (!id) return;

    let cart = getCart();
    const item = cart.find((p) => p.id === id);

    if (e.target.closest(".cart-plus-btn") && item) {
      if (item.quantity < item.stock) {
        item.quantity += 1;
      } else {
        alert(`Maximum stock (${item.stock}) reached!`);
      }
    }

    if (e.target.closest(".cart-minus-btn") && item) {
      if (item.quantity > 1) {
        item.quantity -= 1;
      }
    }

    if (e.target.closest(".delete-item-btn")) {
      cart = cart.filter((p) => p.id !== id);
    }

    saveData(CART_KEY, cart);
    renderCart();
  });

  applyCouponBtn.addEventListener("click", () => {
    const code = couponInput.value.trim().toUpperCase();
    if (!code) {
      couponMsg.textContent = "Please enter a coupon code.";
      couponMsg.style.color = "#dc2626";
      return;
    }

    if (COUPONS[code]) {
      localStorage.setItem(COUPON_KEY, code);
      couponInput.value = "";
      renderCart();
    } else {
      couponMsg.textContent = "Invalid coupon code. Try SAVE10 or FLAT500.";
      couponMsg.style.color = "#dc2626";
    }
  });

  removeCouponBtn.addEventListener("click", () => {
    localStorage.removeItem(COUPON_KEY);
    couponMsg.textContent = "Coupon removed.";
    couponMsg.style.color = "#64748b";
    renderCart();
  });

  renderCart();
}

initCartPage();
