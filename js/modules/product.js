import { getData, saveData } from "../utils/storage.js";
import { addToCart, updateCartCount } from "./cart.js";
import { toggleWishlist, isWishlisted, getWishlist, updateWishlistCount } from "./wishlist.js";

// Centralized Filter & Pagination State
const state = {
  allProducts: [],
  search: "",
  category: "All",
  maxPrice: 10000,
  minRating: 0,
  sortBy: "default",
  onlyWishlist: false,
  currentPage: 1,
  itemsPerPage: 6,
};

// DOM Elements
const productsGrid = document.querySelector("#shop-products-grid");
const searchInput = document.querySelector("#search-input");
const categoryRadios = document.querySelectorAll('input[name="category"]');
const priceSlider = document.querySelector("#price-filter");
const priceDisplay = document.querySelector("#price-value");
const ratingRadios = document.querySelectorAll('input[name="rating"]');
const sortSelect = document.querySelector("#sort-select");
const applyBtn = document.querySelector("#apply-filters-btn");
const resetBtn = document.querySelector("#reset-filters-btn");
const resultsCountText = document.querySelector("#results-count") || document.querySelector("#result-count");
const paginationBox = document.querySelector("#pagination-controls");
const pageHeading = document.querySelector("#page-heading");

// Create Single Product Card
function createShopCard(product) {
  const liked = isWishlisted(product.id);
  const imgPath = product.image.startsWith("http") ? product.image : `../${product.image}`;

  return `
    <div class="product-card" data-id="${product.id}">
      <div class="card-img-box">
        <a href="product-details.html?id=${product.id}">
          <img src="${imgPath}" alt="${product.title}" onerror="this.onerror=null; this.src='../assets/images/header-image.png';">
        </a>
        <button class="wishlist-btn ${liked ? "active" : ""}" data-id="${product.id}">
          <i class="${liked ? "fa-solid" : "fa-regular"} fa-heart"></i>
        </button>
      </div>
      <div class="card-body">
        <span class="card-category">${product.category}</span>
        <h3 class="card-title">
          <a href="product-details.html?id=${product.id}">${product.title}</a>
        </h3>
        <div class="card-rating">⭐ ${product.rating}</div>
        <div class="card-footer">
          <span class="card-price">Rs. ${product.price}</span>
          <button class="add-cart-btn" data-id="${product.id}" ${product.stock === 0 ? "disabled" : ""}>
            ${product.stock === 0 ? "Out of Stock" : "Add to Cart"}
          </button>
        </div>
      </div>
    </div>
  `;
}

// Master Filter + Sort + Pagination Function
  function renderFilteredProducts() {
    let filtered = [...state.allProducts];

    // 1. Wishlist Filter (?filter=wishlist)
    if (state.onlyWishlist) {
      const wishlistIds = getWishlist();
      filtered = filtered.filter((p) => wishlistIds.includes(p.id));
    }

    // 2. Search Filter (Case-insensitive)
    if (state.search.trim() !== "") {
      const query = state.search.toLowerCase();
      filtered = filtered.filter((p) => p.title.toLowerCase().includes(query));
    }

    // 3. Category Filter
    if (state.category !== "All") {
      filtered = filtered.filter((p) => p.category === state.category);
    }

    // 4. Price Filter
    filtered = filtered.filter((p) => p.price <= state.maxPrice);

    // 5. Rating Filter
    if (state.minRating > 0) {
      filtered = filtered.filter((p) => p.rating >= state.minRating);
    }

    // 6. Sorting
    if (state.sortBy === "price-low") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (state.sortBy === "price-high") {
      filtered.sort((a, b) => b.price - a.price);
    } else if (state.sortBy === "rating") {
      filtered.sort((a, b) => b.rating - a.rating);
    } else if (state.sortBy === "popularity") {
      filtered.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    }

    // Update Result Count Safely
    if (resultsCountText) {
      resultsCountText.textContent = `Showing ${filtered.length} product(s)`;
    }

    // Empty State
    if (filtered.length === 0) {
      productsGrid.innerHTML = `<p style="padding: 2rem; font-family: Poppins;">No products found matching your criteria.</p>`;
      paginationBox.innerHTML = "";
      return;
    }

    // 7. Pagination
    const totalPages = Math.ceil(filtered.length / state.itemsPerPage);
    if (state.currentPage > totalPages) state.currentPage = 1;

    const startIndex = (state.currentPage - 1) * state.itemsPerPage;
    const paginatedItems = filtered.slice(startIndex, startIndex + state.itemsPerPage);

    productsGrid.innerHTML = paginatedItems.map((item) => createShopCard(item)).join("");
    renderPaginationButtons(totalPages);
  }

function renderPaginationButtons(totalPages) {
  if (totalPages <= 1) {
    paginationBox.innerHTML = "";
    return;
  }

  let buttonsHTML = "";

  // 3-3 pages ka group (1-3, 4-6, 7-9...)
  const startPage = Math.floor((state.currentPage - 1) / 3) * 3 + 1;
  const endPage = Math.min(startPage + 2, totalPages);

  // Previous Button (agar page > 1 ho)
  if (state.currentPage > 1) {
    buttonsHTML += `<button class="page-btn" data-page="${state.currentPage - 1}">←</button>`;
  }

  // Sirf 3 Page Boxes (e.g., 1, 2, 3 ya 4, 5, 6)
  for (let i = startPage; i <= endPage; i++) {
    buttonsHTML += `<button class="page-btn ${i === state.currentPage ? "active" : ""}" data-page="${i}">${i}</button>`;
  }

  // Next Button (is par click karne se agla page / 4 wala section khulega)
  if (state.currentPage < totalPages) {
    buttonsHTML += `<button class="page-btn" data-page="${state.currentPage + 1}">→</button>`;
  }

  paginationBox.innerHTML = buttonsHTML;
}


// Debounce Utility (400ms delay for Search)
function debounce(func, delay = 400) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
}

// Initialize Shop Page
async function initShopPage() {
  updateCartCount();
  updateWishlistCount();

  // Check URL Parameters (?category=... or ?filter=wishlist)
  const params = new URLSearchParams(window.location.search);
  const urlCategory = params.get("category");
  const urlFilter = params.get("filter");

  if (urlCategory) {
    state.category = urlCategory;
    const matchingRadio = document.querySelector(`input[name="category"][value="${urlCategory}"]`);
    if (matchingRadio) matchingRadio.checked = true;
    if (pageHeading) pageHeading.textContent = urlCategory;
  }

  if (urlFilter === "wishlist") {
    state.onlyWishlist = true;
    if (pageHeading) pageHeading.textContent = "My Wishlist";
  }

  try {
    const cachedProducts = getData("shopez_products", null);
    if (cachedProducts && cachedProducts.length > 0) {
      state.allProducts = cachedProducts;
    } else {
      const response = await fetch("../js/data/product.json");
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      state.allProducts = await response.json();
    }

    renderFilteredProducts();
  } catch (error) {
    console.error("Catalogue load error:", error);
    productsGrid.innerHTML = `<p class="error-msg">Error loading catalogue.</p>`;
  }

  // Search Input Listener
  if (searchInput) {
    searchInput.addEventListener(
      "input",
      debounce((e) => {
        state.search = e.target.value;
        state.currentPage = 1;
        renderFilteredProducts();
      }, 400)
    );
  }

  // Category Radio Listeners
  categoryRadios.forEach((radio) => {
    radio.addEventListener("change", (e) => {
      state.category = e.target.value;
      state.currentPage = 1;
      if (pageHeading) {
        pageHeading.textContent = state.onlyWishlist
          ? "My Wishlist"
          : state.category === "All"
          ? "All Products"
          : state.category;
      }
      renderFilteredProducts();
    });
  });

  // Price Slider Listener
  if (priceSlider) {
    priceSlider.addEventListener("input", (e) => {
      state.maxPrice = Number(e.target.value);
      if (priceDisplay) priceDisplay.textContent = state.maxPrice;
      state.currentPage = 1;
      renderFilteredProducts();
    });
  }

  // Rating Radio Listeners
  ratingRadios.forEach((radio) => {
    radio.addEventListener("change", (e) => {
      state.minRating = Number(e.target.value);
      state.currentPage = 1;
      renderFilteredProducts();
    });
  });

  // Sort Select Listener
  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderFilteredProducts();
    });
  }

  // Apply Filters Button
  if (applyBtn) {
    applyBtn.addEventListener("click", () => {
      state.currentPage = 1;
      renderFilteredProducts();
    });
  }

  // Reset Button
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      state.search = "";
      state.category = "All";
      state.maxPrice = 10000;
      state.minRating = 0;
      state.sortBy = "default";
      state.onlyWishlist = false;
      state.currentPage = 1;

      if (searchInput) searchInput.value = "";
      const allCatRadio = document.querySelector('input[name="category"][value="All"]');
      if (allCatRadio) allCatRadio.checked = true;

      if (priceSlider) priceSlider.value = 10000;
      if (priceDisplay) priceDisplay.textContent = "10000";

      const allRatingRadio = document.querySelector('input[name="rating"][value="0"]');
      if (allRatingRadio) allRatingRadio.checked = true;

      if (sortSelect) sortSelect.value = "default";
      if (pageHeading) pageHeading.textContent = "All Products";

      window.history.replaceState({}, "", "products.html");
      renderFilteredProducts();
    });
  }

  // Pagination Clicks (Event Delegation)
  if (paginationBox) {
    paginationBox.addEventListener("click", (e) => {
      const btn = e.target.closest(".page-btn");
      if (btn) {
        state.currentPage = Number(btn.dataset.page);
        renderFilteredProducts();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  // Product Card Actions (Event Delegation)
  if (productsGrid) {
    productsGrid.addEventListener("click", (e) => {
      const cartBtn = e.target.closest(".add-cart-btn");
      if (cartBtn) {
        const id = Number(cartBtn.dataset.id);
        const product = state.allProducts.find((p) => p.id === id);
        if (product) addToCart(product, 1);
      }

      const wishBtn = e.target.closest(".wishlist-btn");
      if (wishBtn) {
        const id = Number(wishBtn.dataset.id);
        const added = toggleWishlist(id);
        if (state.onlyWishlist && !added) {
          renderFilteredProducts();
        } else {
          wishBtn.classList.toggle("active", added);
          wishBtn.querySelector("i").className = `${added ? "fa-solid" : "fa-regular"} fa-heart`;
        }
      }
    });
}
}
// --- PRODUCT DETAILS PAGE LOGIC ---
function saveRecentlyViewed(productId) {
  let recentIds = getData("shopez_recent", []);
  recentIds = recentIds.filter((id) => id !== productId);
  recentIds.unshift(productId);
  if (recentIds.length > 4) recentIds.pop();
  saveData("shopez_recent", recentIds);
}

async function initProductDetails() {
  updateCartCount();
  updateWishlistCount();

  const detailsContainer = document.querySelector("#product-details-container");
  const reviewsList = document.querySelector("#reviews-list");
  const relatedGrid = document.querySelector("#related-products-grid");
  const recentGrid = document.querySelector("#recent-products-grid");

  const params = new URLSearchParams(window.location.search);
  const productId = Number(params.get("id"));
  let selectedQty = 1;

  try {
    let allProducts = getData("shopez_products", null);
    if (!allProducts || allProducts.length === 0) {
      const response = await fetch("../js/data/product.json");
      allProducts = await response.json();
    }

    const product = allProducts.find((p) => p.id === productId);

    if (!product) {
      detailsContainer.innerHTML = `
        <div style="text-align: center; padding: 3rem; font-family: Poppins;">
          <h2>Product Not Found</h2>
          <p style="margin: 1rem 0; color: #64748b;">The product you are looking for does not exist.</p>
          <a href="products.html" class="apply-btn" style="display: inline-block; width: auto; padding: 10px 24px;">Back to Shop</a>
        </div>
      `;
      document.querySelector("#reviews-section").style.display = "none";
      return;
    }

    saveRecentlyViewed(product.id);

    const liked = isWishlisted(product.id);
    const imgPath = product.image.startsWith("http") ? product.image : `../${product.image}`;

    detailsContainer.innerHTML = `
      <div class="details-wrapper">
        <div class="details-img-box">
          <img src="${imgPath}" alt="${product.title}" onerror="this.onerror=null; this.src='../assets/images/header-image.png';">
        </div>
        <div class="details-info">
          <span class="details-category">${product.category}</span>
          <h1 class="details-title">${product.title}</h1>
          <div class="details-rating">⭐ ${product.rating} (${product.reviews?.length || 0} Reviews)</div>
          <div class="details-price">Rs. ${product.price}</div>
          <span class="stock-badge ${product.stock > 0 ? "in-stock" : "out-stock"}">
            ${product.stock > 0 ? `In Stock (${product.stock} available)` : "Out of Stock"}
          </span>
          <p class="details-desc">${product.description}</p>

          <div class="qty-box">
            <span>Quantity:</span>
            <div class="qty-controls">
              <button id="qty-minus">-</button>
              <span id="qty-display">1</span>
              <button id="qty-plus">+</button>
            </div>
          </div>

          <div class="details-actions">
            <button id="main-add-cart" class="details-cart-btn" ${product.stock === 0 ? "disabled" : ""}>
              ${product.stock === 0 ? "Out of Stock" : "Add to Cart"}
            </button>
            <button id="main-wish-btn" class="details-wish-btn ${liked ? "active" : ""}">
              <i class="${liked ? "fa-solid" : "fa-regular"} fa-heart"></i>
              <span>${liked ? "Wishlisted" : "Add to Wishlist"}</span>
            </button>
          </div>
        </div>
      </div>
    `;

    // Quantity Controls
    const qtyDisplay = document.querySelector("#qty-display");
    document.querySelector("#qty-minus").addEventListener("click", () => {
      if (selectedQty > 1) {
        selectedQty--;
        qtyDisplay.textContent = selectedQty;
      }
    });

    document.querySelector("#qty-plus").addEventListener("click", () => {
      if (selectedQty < product.stock) {
        selectedQty++;
        qtyDisplay.textContent = selectedQty;
      } else {
        alert(`Only ${product.stock} items available in stock!`);
      }
    });

    // Main Add to Cart & Wishlist
    document.querySelector("#main-add-cart").addEventListener("click", () => {
      addToCart(product, selectedQty);
    });

    const mainWishBtn = document.querySelector("#main-wish-btn");
    mainWishBtn.addEventListener("click", () => {
      const added = toggleWishlist(product.id);
      mainWishBtn.classList.toggle("active", added);
      mainWishBtn.querySelector("i").className = `${added ? "fa-solid" : "fa-regular"} fa-heart`;
      mainWishBtn.querySelector("span").textContent = added ? "Wishlisted" : "Add to Wishlist";
    });

    // Reviews
    reviewsList.innerHTML =
      product.reviews && product.reviews.length > 0
        ? product.reviews
            .map(
              (rev) => `
              <div class="review-card">
                <strong>${rev.user}</strong> — <span style="color: #f59e0b;">⭐ ${rev.rating}</span>
                <p style="color: #475569; font-size: 14px; margin-top: 4px;">${rev.comment}</p>
              </div>`
            )
            .join("")
        : `<p style="color: #64748b; font-size: 14px;">No reviews yet for this product.</p>`;

    // Related & Recently Viewed Products (reusing createShopCard!)
    if(relatedGrid){
      const related = allProducts.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
      relatedGrid.innerHTML = related.length ? related.map((p) => createShopCard(p)).join("") : "<p>No related products found.</p>";
    }

    if(recentGrid){
      const recentIds = getData("shopez_recent", []).filter((id) => id !== product.id);
      const recentList = recentIds.map((id) => allProducts.find((p) => p.id === id)).filter(Boolean);
      recentGrid.innerHTML = recentList.length ? recentList.map((p) => createShopCard(p)).join("") : "<p>No other recently viewed products yet.</p>";
    }

    // Click events for mini cards
    document.body.addEventListener("click", (e) => {
      const cartBtn = e.target.closest(".add-cart-btn");
      if (cartBtn) {
        const id = Number(cartBtn.dataset.id);
        const item = allProducts.find((p) => p.id === id);
        if (item) addToCart(item, 1);
      }

      const wishBtn = e.target.closest(".wishlist-btn");
      if (wishBtn) {
        const id = Number(wishBtn.dataset.id);
        const added = toggleWishlist(id);
        wishBtn.classList.toggle("active", added);
        wishBtn.querySelector("i").className = `${added ? "fa-solid" : "fa-regular"} fa-heart`;
      }
    });
  } catch (error) {
    console.error("Details page error:", error);
  }
}

// Page Router: Run the right function based on open page
if (document.querySelector("#shop-products-grid")) {
  initShopPage();
}

if (document.querySelector("#product-details-container")) {
  initProductDetails();
}
