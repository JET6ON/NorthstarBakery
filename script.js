"use strict";

// Product IDs match the data-product attributes on the existing Products page.
const productCatalog = [
  { id: "signature-loaf", name: "Signature Loaf" },
  { id: "honey-oat-bread", name: "Honey Oat Bread" },
  { id: "country-white-bread", name: "Country White Bread" },
  { id: "butter-croissant", name: "Butter Croissant" },
  { id: "chocolate-chip-cookie", name: "Chocolate Chip Cookie" },
  { id: "vanilla-celebration-cake", name: "Vanilla Celebration Cake" },
  { id: "chocolate-layer-cake", name: "Chocolate Layer Cake" }
];

const requestTypes = ["pre-order", "event", "question"];
const storageKeys = {
  favorites: "northstar-favorites-v1",
  requestType: "northstar-request-type-v1"
};

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    return false;
  }
}

// Ignore duplicate, unknown, or damaged values instead of breaking the page.
function loadFavorites() {
  try {
    const saved = JSON.parse(readStorage(storageKeys.favorites) || "[]");
    if (!Array.isArray(saved)) return [];
    return [...new Set(saved.filter(id =>
      productCatalog.some(product => product.id === id)
    ))];
  } catch (error) {
    return [];
  }
}

let favorites = loadFavorites();

function favoriteNames() {
  return favorites.map(id =>
    productCatalog.find(product => product.id === id).name
  );
}

function fillFavoriteList(list) {
  list.replaceChildren();
  favoriteNames().forEach(name => {
    const item = document.createElement("li");
    item.textContent = name;
    list.appendChild(item);
  });
  list.hidden = favorites.length === 0;
}

function renderFavorites(persisted = true) {
  const status = document.getElementById("favorites-status");
  const list = document.getElementById("favorites-list");
  const preorder = document.getElementById("favorites-preorder");
  const clearButton = document.getElementById("clear-favorites");

  document.querySelectorAll("[data-product]").forEach(button => {
    const product = productCatalog.find(item => item.id === button.dataset.product);
    if (!product) return;
    const selected = favorites.includes(product.id);
    button.textContent = selected ? "Remove favorite" : "Save favorite";
    button.setAttribute("aria-label",
      selected ? "Remove " + product.name + " from favorites" :
        "Save " + product.name + " as a favorite");
    button.setAttribute("aria-pressed", String(selected));
    button.hidden = false;
  });

  fillFavoriteList(list);
  status.textContent = favorites.length === 0
    ? "No favorites saved yet."
    : favorites.length + (favorites.length === 1 ? " favorite saved." : " favorites saved.");
  if (!persisted) status.textContent += " Browser storage is unavailable; changes last only on this page.";
  preorder.hidden = favorites.length === 0;
  clearButton.hidden = favorites.length === 0;
}

function toggleFavorite(productId) {
  if (!productCatalog.some(product => product.id === productId)) return;
  if (favorites.includes(productId)) {
    favorites = favorites.filter(id => id !== productId);
  } else {
    favorites.push(productId);
  }
  renderFavorites(saveStorage(storageKeys.favorites, JSON.stringify(favorites)));
}

function setupProducts() {
  const panel = document.getElementById("favorites-panel");
  if (!panel) return;
  panel.hidden = false;

  document.querySelectorAll("[data-product]").forEach(button => {
    button.addEventListener("click", () => toggleFavorite(button.dataset.product));
  });

  document.getElementById("clear-favorites").addEventListener("click", () => {
    favorites = [];
    renderFavorites(saveStorage(storageKeys.favorites, JSON.stringify(favorites)));
  });
  renderFavorites();
}

function renderContactFavorites() {
  const list = document.getElementById("contact-favorites-list");
  const status = document.getElementById("contact-favorites-status");
  const addButton = document.getElementById("add-favorites");
  fillFavoriteList(list);
  addButton.hidden = favorites.length === 0;
  if (favorites.length) {
    status.textContent = "Your saved items are ready to add to this request.";
  } else {
    status.textContent = "No favorites saved yet. ";
    const link = document.createElement("a");
    link.href = "products.html";
    link.textContent = "Browse products";
    status.append(link, " to save items.");
  }
}

function selectedRequestType(form) {
  const selected = form.querySelector('input[name="request-type"]:checked');
  return selected ? selected.value : "";
}

function restoreRequestType(form) {
  const saved = readStorage(storageKeys.requestType);
  if (!selectedRequestType(form) && requestTypes.includes(saved)) {
    form.querySelectorAll('input[name="request-type"]').forEach(radio => {
      radio.checked = radio.value === saved;
    });
  }
}

function addFavoritesToRequest(form) {
  const details = form.elements["item-details"];
  const status = document.getElementById("favorites-prefill-status");
  if (!favorites.length) return;

  const suggestion = "Preferred baked goods: " + favoriteNames().join(", ") + ".";
  // Avoid duplicates and never replace the customer's existing request.
  if (details.value.includes(suggestion)) {
    status.textContent = "These favorites are already in your request.";
    return;
  }

  const combined = details.value.trim()
    ? details.value.trim() + "\n" + suggestion : suggestion;
  if (combined.length > details.maxLength) {
    status.textContent = "Your request is too long to add all favorites. Shorten the item details first.";
    return;
  }
  details.value = combined;
  if (!selectedRequestType(form)) {
    form.querySelector("#type-preorder").checked = true;
    saveStorage(storageKeys.requestType, "pre-order");
  }
  status.textContent = "Favorites added to item details. You can edit them or enter quantities.";
  details.dispatchEvent(new Event("input", { bubbles: true }));
}

// Return a message for each invalid field; an empty string means it is valid.
function validationMessages(form) {
  const name = form.elements.name.value.trim();
  const email = form.elements.email.value.trim();
  const details = form.elements["item-details"].value.trim();
  return {
    name: !name ? "Enter your name." :
      name.length < 2 || name.length > 80 ? "Enter a name between 2 and 80 characters." : "",
    email: !email ? "Enter your email address." :
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || form.elements.email.validity.typeMismatch
        ? "Enter a valid email address, such as name@example.com." : "",
    "request-type": !requestTypes.includes(selectedRequestType(form))
      ? "Choose a request type." : "",
    "item-details": !details ? "Enter your item details or question." :
      details.length < 10 || details.length > 1000
        ? "Enter between 10 and 1,000 characters so we can understand your request." : ""
  };
}

function showFieldError(controls, error, message) {
  error.textContent = message;
  error.hidden = !message;
  controls.forEach(control => {
    if (message) control.setAttribute("aria-invalid", "true");
    else control.removeAttribute("aria-invalid");
  });
}

function validateForm(form, focusFirst = false) {
  const errors = validationMessages(form);
  const fields = [
    { controls: [form.elements.name], error: "name-error", key: "name" },
    { controls: [form.elements.email], error: "email-error", key: "email" },
    { controls: [...form.querySelectorAll('input[name="request-type"]')], error: "request-type-error", key: "request-type" },
    { controls: [form.elements["item-details"]], error: "details-error", key: "item-details" }
  ];
  let firstInvalid = null;
  fields.forEach(field => {
    const message = errors[field.key];
    showFieldError(field.controls, document.getElementById(field.error), message);
    if (message && firstInvalid === null) firstInvalid = field.controls[0];
  });
  if (firstInvalid && focusFirst) firstInvalid.focus();
  return firstInvalid === null;
}

function setFormFeedback(message) {
  const feedback = document.getElementById("form-feedback");
  feedback.textContent = message;
  feedback.hidden = !message;
}

function setupContact() {
  const form = document.getElementById("preorder-form");
  if (!form) return;

  // Keep built-in HTML validation as a fallback when JavaScript is disabled.
  form.noValidate = true;
  let attempted = false;
  restoreRequestType(form);

  document.getElementById("contact-favorites").hidden = false;
  renderContactFavorites();
  document.getElementById("add-favorites").addEventListener("click", () => {
    addFavoritesToRequest(form);
  });
  // The Favorites link on Products prepares item details only when still empty.
  if (new URLSearchParams(window.location.search).get("favorites") === "1" &&
      !form.elements["item-details"].value.trim()) {
    addFavoritesToRequest(form);
  }

  form.addEventListener("change", event => {
    if (event.target.name === "request-type" && requestTypes.includes(event.target.value)) {
      saveStorage(storageKeys.requestType, event.target.value);
    }
  });
  function recheck() {
    if (attempted) {
      validateForm(form);
      setFormFeedback("");
    }
  }
  form.addEventListener("input", recheck);
  form.addEventListener("change", recheck);

  form.addEventListener("submit", event => {
    // This course prototype never sends personal information to a server.
    event.preventDefault();
    attempted = true;
    if (!validateForm(form, true)) {
      setFormFeedback("Please correct the highlighted fields and try again.");
      return;
    }
    setFormFeedback("Your request is ready! All fields passed validation. This demo does not send orders to the bakery.");
  });
}

setupProducts();
setupContact();
