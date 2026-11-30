import { getData, saveData } from "../utils/storage.js";
import { getCart, calculateCartTotals, updateCartCount } from "./cart.js";
import { updateWishlistCount } from "./wishlist.js";
import { validateCheckoutForm } from "../utils/validation.js";

const ORDERS_KEY = "shopez_orders"
const USER_KEY = "shopez-user"
const PRODUCT_KEY = "shopez_products"

async function initCheckoutPage(){
    const checkoutForm = document.querySelector('#checkout-form')
    if(!checkoutForm) return

    updateCartCount();
    updateWishlistCount();

    const cart = getCart()
    const wrapper = document.querySelector('#checkout-wrapper');
    const confirmBox = document.querySelector('#order-confirmation-box')

    if(cart.length === 0){
        wrapper.innerHTML = `
        <div class="empty-cart-card" style="width: 100%;">
        <h3>Your Cart is Empty</h3>
        <p>Add some products before proceeding to checkout.</p>
        <a href="products.html" class="apply-btn" style="display: inline-block; width: auto; padding: 10px 24px;">Go to a Shop</a>
        </div>
        `;
        return;
    }
    const currentUser = getData(USER_KEY, null)
    if(currentUser){
        document.querySelector("#fullName").value = currentUser.name || "";
        document.querySelector("#email").value = currentUser.email || "";
    }
    const itemList = document.querySelector("#checkout-items-list")
    itemList.innerHTML = cart.map(
        (item) => `
        <div class="checkout-mini-list"></div>
        `
    )



}


