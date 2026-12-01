import { getData, saveData } from "../utils/storage.js";
import { updateCartCount } from "./cart.js";
import { updateWishlistCount } from "./wishlist.js";
import { setupProfileAvatar } from "../utils/helpers.js";

const PRODUCTS_KEY = "shopez_products";
const ORDERS_KEY = "shopez_orders";

async function initAdminDashboard() {
  const productsBody = document.querySelector("#admin-products-body");
  if (!productsBody) return;

  // Admin Login Protection
  const currentUser = getData("shopez_user", null);
  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  setupProfileAvatar();
  updateCartCount();
  updateWishlistCount();

  // Load Products
  let products = getData(PRODUCTS_KEY, null);
  if (!products || products.length === 0) {
    const res = await fetch("../js/data/product.json");
    products = await res.json();
    saveData(PRODUCTS_KEY, products);
  }

  let orders = getData(ORDERS_KEY, []);
  let uploadedImageData = ""; // Sirf ek variable mein uploaded image save hogi

  // Form Elements
  const productForm = document.querySelector("#admin-product-form");
  const formTitle = document.querySelector("#form-mode-title");
  const editIdInput = document.querySelector("#edit-product-id");
  const cancelEditBtn = document.querySelector("#cancel-edit-btn");
  const ordersBody = document.querySelector("#admin-orders-body");
  const imageFileInput = document.querySelector("#prod-image-file");
  const imgPreview = document.querySelector("#admin-img-preview");

  // Single File Input Listener
  if (imageFileInput) {
    imageFileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        uploadedImageData = reader.result;
        if (imgPreview) {
          imgPreview.src = reader.result;
          imgPreview.style.display = "block";
        }
      };
      reader.readAsDataURL(file);
    });
  }

  // 1. Update Summary Cards
  function renderStats() {
    document.querySelector("#stat-products").textContent = products.length;
    document.querySelector("#stat-orders").textContent = orders.length;

    const revenue = orders.reduce((sum, ord) => sum + (ord.totals?.grandTotal || 0), 0);
    document.querySelector("#stat-revenue").textContent = `Rs. ${revenue.toLocaleString()}`;

    const lowStockCount = products.filter((p) => p.stock <= 5).length;
    document.querySelector("#stat-low-stock").textContent = lowStockCount;
  }

  // 2. Render Products Table
  function renderProductsTable() {
    productsBody.innerHTML = products
      .map((p) => {
        const imgPath =
          p.image.startsWith("http") || p.image.startsWith("data:") ? p.image : `../${p.image}`;
        return `
          <tr>
            <td>
              <a href="product-details.html?id=${p.id}" class="cart-product-info" style="text-decoration: none; color: inherit;">
                <img src="${imgPath}" alt="${p.title}" onerror="this.onerror=null; this.src='../assets/images/header-image.png';">
                <strong>${p.title}</strong>
              </a>
            </td>
            <td>${p.category}</td>
            <td>Rs. ${p.price.toLocaleString()}</td>
            <td>
              <span style="color: ${p.stock <= 5 ? "#dc2626" : "#16a34a"}; font-weight: 600;">
                ${p.stock}
              </span>
            </td>
            <td>
              
              <button class="admin-edit-btn" data-id="${p.id}">Edit</button>
              <button class="admin-delete-btn" data-id="${p.id}">Delete</button>
            </td>
          </tr>

        `;
      })
      .join("");
  }

  // 3. Render Orders Table
  function renderOrdersTable() {
    if (orders.length === 0) {
      ordersBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #64748b;">No orders placed yet.</td></tr>`;
      return;
    }

    ordersBody.innerHTML = orders
      .map(
        (ord) => `
        <tr>
          <td><strong>${ord.orderId}</strong></td>
          <td>${ord.customer.fullName} (${ord.customer.city})</td>
          <td>${ord.date}</td>
          <td><strong>Rs. ${ord.totals.grandTotal.toLocaleString()}</strong></td>
          <td>
            <select class="admin-select order-status-select" data-order-id="${ord.orderId}" style="width: 140px; padding: 6px;">
              <option value="Pending" ${ord.status === "Pending" ? "selected" : ""}>Pending</option>
              <option value="Shipped" ${ord.status === "Shipped" ? "selected" : ""}>Shipped</option>
              <option value="Delivered" ${ord.status === "Delivered" ? "selected" : ""}>Delivered</option>
            </select>
          </td>
        </tr>
      `
      )
      .join("");
  }

  // Save / Update Product Form
  productForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const editId = editIdInput.value;
    const productData = {
      title: document.querySelector("#prod-title").value.trim(),
      category: document.querySelector("#prod-category").value,
      price: Number(document.querySelector("#prod-price").value),
      stock: Number(document.querySelector("#prod-stock").value),
      rating: Number(document.querySelector("#prod-rating").value) || 4.5,
      image: uploadedImageData || "assets/images/header-image.png",
      description: document.querySelector("#prod-desc").value.trim(),
      isFeatured: true,
      isTrending: false,
      popularity: 80,
      reviews: [],
    };

    if (editId) {
      products = products.map((p) => (p.id === Number(editId) ? { ...p, ...productData } : p));
      alert("Product updated successfully!");
    } else {
      const newId = products.length > 0 ? Math.max(...products.map((p) => p.id)) + 1 : 1;
      products.unshift({ id: newId, ...productData });
      alert("New product added!");
    }

    saveData(PRODUCTS_KEY, products);
    resetFormMode();
    renderStats();
    renderProductsTable();
  });

  function resetFormMode() {
    productForm.reset();
    editIdInput.value = "";
    uploadedImageData = "";
    if (imgPreview) imgPreview.style.display = "none";
    formTitle.textContent = "Add New Product";
    document.querySelector("#save-prod-btn").textContent = "Save Product";
    cancelEditBtn.style.display = "none";
  }

  cancelEditBtn.addEventListener("click", resetFormMode);

  // Edit & Delete Product Buttons
  productsBody.addEventListener("click", (e) => {
    const id = Number(e.target.dataset.id);
    if (!id) return;

    if (e.target.classList.contains("admin-edit-btn")) {
      const prod = products.find((p) => p.id === id);
      if (prod) {
        editIdInput.value = prod.id;
        document.querySelector("#prod-title").value = prod.title;
        document.querySelector("#prod-category").value = prod.category;
        document.querySelector("#prod-price").value = prod.price;
        document.querySelector("#prod-stock").value = prod.stock;
        document.querySelector("#prod-rating").value = prod.rating;
        document.querySelector("#prod-desc").value = prod.description;

        uploadedImageData = prod.image;
        if (imgPreview) {
          imgPreview.src = prod.image.startsWith("http") || prod.image.startsWith("data:") ? prod.image : `../${prod.image}`;
          imgPreview.style.display = "block";
        }

        formTitle.textContent = `Edit Product (ID: ${prod.id})`;
        document.querySelector("#save-prod-btn").textContent = "Update Product";
        cancelEditBtn.style.display = "inline-block";
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }

    if (e.target.classList.contains("admin-delete-btn")) {
      if (confirm("Are you sure you want to delete this product?")) {
        products = products.filter((p) => p.id !== id);
        saveData(PRODUCTS_KEY, products);
        renderStats();
        renderProductsTable();
      }
    }
  });

  // Update Order Status
  ordersBody.addEventListener("change", (e) => {
    if (e.target.classList.contains("order-status-select")) {
      const orderId = e.target.dataset.orderId;
      const newStatus = e.target.value;

      orders = orders.map((ord) => (ord.orderId === orderId ? { ...ord, status: newStatus } : ord));
      saveData(ORDERS_KEY, orders);
      alert(`Order ${orderId} status updated to ${newStatus}!`);
    }
  });

  // Reset Demo Products
  document.querySelector("#reset-demo-data-btn").addEventListener("click", async () => {
    if (confirm("Reset all products back to original product.json?")) {
      const res = await fetch("../js/data/product.json");
      products = await res.json();
      saveData(PRODUCTS_KEY, products);
      renderStats();
      renderProductsTable();
    }
  });

  renderStats();
  renderProductsTable();
  renderOrdersTable();
}

initAdminDashboard();
