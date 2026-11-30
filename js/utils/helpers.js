import { getData } from "./storage.js";


export function setupProfileAvatar() {
  const avatar = document.querySelector(".avatar");
  if (!avatar) return;

  avatar.style.cursor = "pointer";

  const isInsidePages = window.location.pathname.includes("/pages/");
  const loginPath = isInsidePages ? "login.html" : "pages/login.html";
  const homePath = isInsidePages ? "../index.html" : "index.html";

  const user = getData("shopez_user", null);

  if (user) {
    avatar.style.backgroundColor = "#4f46e5";
    avatar.style.color = "#ffffff";
    avatar.style.display = "inline-flex";
    avatar.style.alignItems = "center";
    avatar.style.justifyContent = "center";
    avatar.style.fontWeight = "700";
    avatar.style.fontFamily = "Poppins, sans-serif";
    avatar.textContent = user.name.charAt(0).toUpperCase();
    avatar.title = `Logged in as ${user.name} (Click to Logout)`;
  } else {
    avatar.title = "Admin Login";
  }

  avatar.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();

    const currentUser = getData("shopez_user", null);

    if (currentUser) {
      if (confirm(`Logged in as ${currentUser.name}. Do you want to logout?`)) {
        localStorage.removeItem("shopez_user");
        window.location.href = homePath;
      }
    } else {
      if (confirm("Do you want to login as Admin?")) {
        window.location.href = loginPath;
      }
    }
  });
}
