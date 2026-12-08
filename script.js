const WHATSAPP_NUMBER = "919045113764";
const CART_STORAGE_KEY = "sams-chocolates-cart-v1";
const nav = document.querySelector(".nav");
const menuToggle = document.querySelector(".menu-toggle");
const cartDialog = document.getElementById("cart-dialog");
const cartItemsContainer = document.getElementById("cart-items");
const cartCountBadges = document.querySelectorAll(".cart-count");
const cartTotal = document.getElementById("cart-total");
const cartCheckout = document.getElementById("cart-checkout");
const cartMinimumNote = document.getElementById("cart-minimum-note");
const selectionField = document.getElementById("selection");
const customerField = document.getElementById("customer");
const orderConfirmation = document.getElementById("order-confirmation");
const confirmationSummary = document.getElementById("confirmation-summary");
const confirmWhatsAppButton = document.getElementById("confirm-whatsapp");
const toast = document.createElement("div");
toast.className = "site-toast";
toast.setAttribute("role", "status");
toast.setAttribute("aria-live", "polite");
document.body.appendChild(toast);
let toastTimeout;

menuToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  menuToggle.textContent = open ? "×" : "☰";
});

function closeMobileNav() {
  nav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation");
  menuToggle.textContent = "☰";
}

document.querySelectorAll(".nav a").forEach(link => link.addEventListener("click", () => {
  closeMobileNav();
}));
document.getElementById("year").textContent = new Date().getFullYear();

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 2200);
}

function isValidCartItem(item) {
  return item &&
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.variant === "string" &&
    Number.isSafeInteger(item.price) && item.price > 0 &&
    Number.isSafeInteger(item.quantity) && item.quantity > 0 && item.quantity <= 999;
}

function loadCart() {
  let savedCart;
  try {
    savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
  } catch (error) {
    console.error("Could not read the saved shopping cart.", error);
    return [];
  }
  if (!savedCart) return [];

  try {
    const parsedCart = JSON.parse(savedCart);
    if (!Array.isArray(parsedCart) || parsedCart.some(item => !isValidCartItem(item))) {
      throw new TypeError("Saved cart data has an invalid format.");
    }
    return parsedCart;
  } catch (error) {
    console.error("Could not restore the saved shopping cart.", error);
    return [];
  }
}

let cart = loadCart();
let pendingWhatsAppMessage = "";

function formatPrice(value) {
  return `₹${value.toLocaleString("en-IN")}`;
}

const individualChocolateNames = new Set(["Plain Chocolates", "Flavoured Chocolates", "Premium Filled"]);

function isChocolateOrderItem(item) {
  return individualChocolateNames.has(item.name) || item.name === "Custom Chocolate Box";
}

function getChocolatePieceCount() {
  return cart.reduce((total, item) => {
    if (item.name === "Custom Chocolate Box") {
      const boxSize = item.variant.match(/(\d+)\s+pieces/);
      return total + (boxSize ? Number(boxSize[1]) * item.quantity : 0);
    }
    return total + (individualChocolateNames.has(item.name) ? item.quantity : 0);
  }, 0);
}

function meetsMinimumOrder() {
  if (cart.length === 0) return false;
  const hasChocolateOrder = cart.some(isChocolateOrderItem);
  if (!hasChocolateOrder) return true;
  const chocolatePieces = getChocolatePieceCount();
  if (chocolatePieces >= 10) return true;
  return cart.length === 1 &&
    cart[0].name === "Custom Chocolate Box" &&
    cart[0].quantity === 1 &&
    /^5\s+pieces/.test(cart[0].variant);
}

function saveCart() {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    console.error("Could not save the shopping cart on this device.", error);
  }
}

function createCartButton(text, label, action, id) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "cart-action";
  button.textContent = text;
  button.setAttribute("aria-label", label);
  button.dataset.cartAction = action;
  button.dataset.cartId = id;
  return button;
}

function renderCart() {
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  cartCountBadges.forEach(badge => {
    badge.textContent = String(itemCount);
  });
  cartTotal.textContent = formatPrice(subtotal);
  const minimumMet = meetsMinimumOrder();
  cartCheckout.disabled = !minimumMet;
  cartMinimumNote.textContent = cart.length === 0
    ? ""
    : minimumMet
      ? "Minimum met. Availability, delivery charges and gift packaging are confirmed on WhatsApp."
      : `Add ${Math.max(0, 10 - getChocolatePieceCount())} more chocolate piece${10 - getChocolatePieceCount() === 1 ? "" : "s"} to meet the 10-piece minimum.`;
  cartMinimumNote.classList.toggle("is-warning", cart.length > 0 && !minimumMet);
  cartItemsContainer.replaceChildren();

  if (cart.length === 0) {
    const emptyState = document.createElement("div");
    emptyState.className = "cart-empty";
    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "♡";
    const message = document.createElement("p");
    message.textContent = "Your bag is waiting for something sweet.";
    emptyState.append(icon, message);
    cartItemsContainer.appendChild(emptyState);
    return;
  }

  cart.forEach(item => {
    const row = document.createElement("article");
    row.className = "cart-item";
    const details = document.createElement("div");
    details.className = "cart-item-details";
    const name = document.createElement("h3");
    name.textContent = item.name;
    details.appendChild(name);
    if (item.variant) {
      const variant = document.createElement("p");
      variant.textContent = item.variant;
      details.appendChild(variant);
    }
    const unitPrice = document.createElement("small");
    unitPrice.textContent = `${formatPrice(item.price)} each`;
    details.appendChild(unitPrice);

    const quantity = document.createElement("div");
    quantity.className = "cart-quantity";
    quantity.append(
      createCartButton("−", `Remove one ${item.name}`, "decrease", item.id)
    );
    const quantityValue = document.createElement("span");
    quantityValue.textContent = String(item.quantity);
    quantity.append(quantityValue);
    const increaseButton = createCartButton("+", `Add one ${item.name}`, "increase", item.id);
    increaseButton.disabled = item.quantity >= 999;
    quantity.append(increaseButton);

    const lineTotal = document.createElement("strong");
    lineTotal.className = "cart-line-total";
    lineTotal.textContent = formatPrice(item.price * item.quantity);
    const removeButton = createCartButton("Remove", `Remove ${item.name} from cart`, "remove", item.id);
    removeButton.classList.add("cart-remove");
    row.append(details, quantity, lineTotal, removeButton);
    cartItemsContainer.appendChild(row);
  });
}

function addToCart(name, variant, price) {
  if (!name || !Number.isSafeInteger(price) || price <= 0) {
    console.error("Cannot add a cart item without a name and a valid price.", { name, variant, price });
    showToast("That item could not be added. Please try again.");
    return;
  }
  const normalizedVariant = variant || "";
  const id = `${name}::${normalizedVariant}`;
  const existingItem = cart.find(item => item.id === id);
  if (existingItem) {
    if (existingItem.quantity >= 999) {
      showToast("That item has reached the quantity limit.");
      return;
    }
    existingItem.quantity++;
  } else {
    cart.push({ id, name, variant: normalizedVariant, price, quantity: 1 });
  }
  saveCart();
  renderCart();
  showToast("Added to your bag");
}

document.querySelectorAll(".add-order").forEach(button => {
  button.addEventListener("click", () => {
    const card = button.closest(".product-card");
    const name = card.querySelector("h4").textContent.trim();
    const variantSelect = card.querySelector(".cart-variant");
    const selectedOption = variantSelect && variantSelect.selectedOptions[0];
    const flavourSelect = card.querySelector(".cart-flavour");
    const variantParts = [];
    if (flavourSelect) variantParts.push(flavourSelect.value);
    if (selectedOption) variantParts.push(selectedOption.value);
    else if (button.dataset.variant) variantParts.push(button.dataset.variant);
    const price = Number(selectedOption ? selectedOption.dataset.price : button.dataset.price);
    addToCart(name, variantParts.join(" · "), price);
  });
});

const boxSizeSelect = document.getElementById("box-size");
const boxFlavourSelect = document.getElementById("box-flavour");
const boxChocolateSizeSelect = document.getElementById("box-chocolate-size");
const boxQuantitySelect = document.getElementById("box-quantity");
const boxPreview = document.getElementById("box-preview");
const boxProgress = document.getElementById("box-progress");
const boxProgressLabel = document.getElementById("box-progress-label");
const boxProgressFill = document.getElementById("box-progress-fill");
const builderSelection = document.getElementById("builder-selection");
const builderStatus = document.getElementById("builder-status");
const addBoxPiecesButton = document.getElementById("add-box-pieces");
const addCustomBoxButton = document.getElementById("add-custom-box");
const customBoxPrice = document.getElementById("custom-box-price");
const boxPrices = { 5: 150, 10: 250 };
let boxSelections = [];
let currentBoxSize = Number(boxSizeSelect.value);

function boxPieceSize(flavour, size) {
  if (flavour !== "Plain") return size;
  return `${size} · ${size === "Small" ? "5 g" : "10 g"}`;
}

function updateBuilderSizeLabels() {
  const isPlain = boxFlavourSelect.value === "Plain";
  boxChocolateSizeSelect.options[0].textContent = isPlain ? "Small · 5 g" : "Small";
  boxChocolateSizeSelect.options[1].textContent = isPlain ? "Big · 10 g" : "Big";
}

function updateBuilder() {
  const remaining = currentBoxSize - boxSelections.length;
  const price = boxPrices[currentBoxSize];
  boxProgressLabel.textContent = `${boxSelections.length} of ${currentBoxSize} selected`;
  boxProgress.setAttribute("aria-valuemax", String(currentBoxSize));
  boxProgress.setAttribute("aria-valuenow", String(boxSelections.length));
  boxProgressFill.style.width = `${(boxSelections.length / currentBoxSize) * 100}%`;
  customBoxPrice.textContent = `Add custom box · ${formatPrice(price)}`;
  addCustomBoxButton.disabled = boxSelections.length !== currentBoxSize;
  addBoxPiecesButton.disabled = remaining === 0;
  document.getElementById("reset-box").disabled = boxSelections.length === 0;

  boxQuantitySelect.replaceChildren();
  for (let quantity = 1; quantity <= remaining; quantity++) {
    const option = document.createElement("option");
    option.value = String(quantity);
    option.textContent = `${quantity} ${quantity === 1 ? "piece" : "pieces"}`;
    boxQuantitySelect.appendChild(option);
  }
  boxQuantitySelect.disabled = remaining === 0;
  addBoxPiecesButton.firstChild.textContent = `Add ${boxQuantitySelect.value || 0} selected chocolate${boxQuantitySelect.value === "1" ? "" : "s"} `;

  boxPreview.replaceChildren();
  for (let index = 0; index < currentBoxSize; index++) {
    const slot = document.createElement("span");
    slot.className = "chocolate-slot";
    if (boxSelections[index]) {
      const flavourClass = boxSelections[index].flavour.toLowerCase().replace(/[^a-z]+/g, "-");
      slot.classList.add("filled", `flavour-${flavourClass}`);
      slot.title = `${boxSelections[index].flavour}, ${boxPieceSize(boxSelections[index].flavour, boxSelections[index].size)}`;
    }
    boxPreview.appendChild(slot);
  }

  builderSelection.replaceChildren();
  if (boxSelections.length === 0) {
    const empty = document.createElement("li");
    empty.className = "selection-empty";
    empty.textContent = "Your chocolate selections will appear here.";
    builderSelection.appendChild(empty);
  } else {
    boxSelections.forEach((selection, index) => {
      const row = document.createElement("li");
      const description = document.createElement("span");
      description.textContent = `${selection.flavour} · ${boxPieceSize(selection.flavour, selection.size)}`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "selection-remove";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Remove ${selection.flavour} ${boxPieceSize(selection.flavour, selection.size)} from the box`);
      remove.dataset.selectionIndex = String(index);
      row.append(description, remove);
      builderSelection.appendChild(row);
    });
  }

  if (boxSelections.length === currentBoxSize) {
    builderStatus.textContent = "Your box is full and ready for your bag.";
  } else if (boxSelections.length === 0) {
    builderStatus.textContent = "Choose chocolates to fill your box.";
  } else {
    builderStatus.textContent = `${remaining} more ${remaining === 1 ? "chocolate" : "chocolates"} to fill your box.`;
  }
}

boxFlavourSelect.addEventListener("change", updateBuilderSizeLabels);
boxQuantitySelect.addEventListener("change", () => {
  const quantity = Number(boxQuantitySelect.value);
  addBoxPiecesButton.firstChild.textContent = `Add ${quantity} selected chocolate${quantity === 1 ? "" : "s"} `;
});
boxSizeSelect.addEventListener("change", () => {
  const requestedSize = Number(boxSizeSelect.value);
  if (boxSelections.length > requestedSize) {
    boxSizeSelect.value = String(currentBoxSize);
    builderStatus.textContent = `Remove ${boxSelections.length - requestedSize} selection${boxSelections.length - requestedSize === 1 ? "" : "s"} before choosing a smaller box.`;
    return;
  }
  currentBoxSize = requestedSize;
  updateBuilder();
});
addBoxPiecesButton.addEventListener("click", () => {
  const quantity = Number(boxQuantitySelect.value);
  if (!Number.isInteger(quantity) || quantity < 1 || boxSelections.length + quantity > currentBoxSize) {
    builderStatus.textContent = "Choose a quantity that fits the remaining box slots.";
    return;
  }
  const selection = { flavour: boxFlavourSelect.value, size: boxChocolateSizeSelect.value };
  for (let index = 0; index < quantity; index++) boxSelections.push(selection);
  updateBuilder();
});
builderSelection.addEventListener("click", event => {
  const removeButton = event.target instanceof Element && event.target.closest("[data-selection-index]");
  if (!removeButton) return;
  boxSelections.splice(Number(removeButton.dataset.selectionIndex), 1);
  updateBuilder();
});
document.getElementById("reset-box").addEventListener("click", () => {
  boxSelections = [];
  updateBuilder();
});
addCustomBoxButton.addEventListener("click", () => {
  if (boxSelections.length !== currentBoxSize) return;
  const groupedSelections = new Map();
  boxSelections.forEach(selection => {
    const piece = `${selection.flavour} (${boxPieceSize(selection.flavour, selection.size)})`;
    groupedSelections.set(piece, (groupedSelections.get(piece) || 0) + 1);
  });
  const mix = [...groupedSelections.entries()].map(([piece, quantity]) => `${quantity} × ${piece}`).join(", ");
  addToCart(`Custom Chocolate Box · ${currentBoxSize} pieces`, mix, boxPrices[currentBoxSize]);
  boxSelections = [];
  updateBuilder();
});
updateBuilderSizeLabels();
updateBuilder();

cartItemsContainer.addEventListener("click", event => {
  const button = event.target instanceof Element && event.target.closest("button[data-cart-action]");
  if (!button) return;
  const itemIndex = cart.findIndex(item => item.id === button.dataset.cartId);
  if (itemIndex < 0) return;
  if (button.dataset.cartAction === "remove") {
    cart.splice(itemIndex, 1);
  } else if (button.dataset.cartAction === "increase") {
    cart[itemIndex].quantity = Math.min(999, cart[itemIndex].quantity + 1);
  } else if (button.dataset.cartAction === "decrease") {
    cart[itemIndex].quantity--;
    if (cart[itemIndex].quantity === 0) cart.splice(itemIndex, 1);
  }
  saveCart();
  renderCart();
});

document.querySelectorAll(".cart-trigger").forEach(button => {
  button.addEventListener("click", () => {
    closeMobileNav();
    if (!cartDialog.open) cartDialog.showModal();
    document.querySelectorAll(".cart-trigger").forEach(trigger => trigger.setAttribute("aria-expanded", "true"));
  });
});

cartDialog.addEventListener("close", () => {
  document.querySelectorAll(".cart-trigger").forEach(button => button.setAttribute("aria-expanded", "false"));
});
document.querySelectorAll(".cart-trigger").forEach(button => {
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-expanded", "false");
});
cartDialog.querySelector(".cart-close").addEventListener("click", () => cartDialog.close());
cartDialog.querySelector(".cart-continue").addEventListener("click", () => cartDialog.close());
cartDialog.addEventListener("click", event => {
  if (event.target === cartDialog) cartDialog.close();
});
cartCheckout.addEventListener("click", () => {
  if (!meetsMinimumOrder()) {
    showToast("Add more chocolate pieces to meet the minimum order.");
    return;
  }
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  const lines = cart.map(item => {
    const description = item.variant ? `${item.name} · ${item.variant}` : item.name;
    return `${description} × ${item.quantity} — ${formatPrice(item.price * item.quantity)}`;
  });
  selectionField.value = `${lines.join("\n")}\nSubtotal: ${formatPrice(subtotal)}\nDelivery and gift-packaging charges, if any, are confirmed separately.`;
  cartDialog.close();
  document.getElementById("order").scrollIntoView({ behavior: "smooth" });
  window.setTimeout(() => customerField.focus({ preventScroll: true }), 350);
});

renderCart();

const productCards = [...document.querySelectorAll(".product-card")];
const filterButtons = [...document.querySelectorAll(".filter-button")];
const productSearch = document.getElementById("product-search");
const filterStatus = document.getElementById("filter-status");
let activeFilter = "all";

function filterProducts() {
  const query = productSearch.value.trim().toLocaleLowerCase();
  let visibleCount = 0;
  productCards.forEach(card => {
    const matchesCategory = activeFilter === "all" || card.dataset.category === activeFilter;
    const matchesSearch = !query || card.textContent.toLocaleLowerCase().includes(query);
    const visible = matchesCategory && matchesSearch;
    card.hidden = !visible;
    if (visible) visibleCount++;
  });
  document.querySelectorAll(".category-heading").forEach(heading => {
    const grid = heading.nextElementSibling;
    heading.hidden = !grid.querySelector(".product-card:not([hidden])");
  });
  filterStatus.textContent = visibleCount
    ? `${visibleCount} ${visibleCount === 1 ? "treat" : "treats"} to discover`
    : "No treats found. Try another search.";
}

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach(filterButton => {
      const selected = filterButton === button;
      filterButton.classList.toggle("active", selected);
      filterButton.setAttribute("aria-pressed", String(selected));
    });
    filterProducts();
  });
});
document.querySelectorAll(".shop-bar [data-filter]").forEach(link => {
  link.addEventListener("click", () => {
    productSearch.value = "";
    activeFilter = link.dataset.filter;
    filterButtons.forEach(filterButton => {
      const selected = filterButton.dataset.filter === activeFilter;
      filterButton.classList.toggle("active", selected);
      filterButton.setAttribute("aria-pressed", String(selected));
    });
    filterProducts();
  });
});
productSearch.addEventListener("input", filterProducts);
filterProducts();

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".hero-copy > *, .hero-art, .intro-strip > div, .section-heading, .category-heading, .product-card, .kitchen-card, .combo-copy > *, .box-builder, .faq-list details, .why-art, .why-copy > *, .order-inner > *, .order-panel").forEach(element => {
    const staggeredSiblings = [...element.parentElement.children].filter(sibling =>
      sibling.matches(".intro-strip > div, .product-card, .kitchen-card, .faq-list details")
    );
    const staggerIndex = staggeredSiblings.indexOf(element);
    if (staggerIndex > -1) element.style.setProperty("--reveal-delay", `${Math.min(staggerIndex * 90, 360)}ms`);
    element.classList.add("reveal");
    revealObserver.observe(element);
  });
}

document.getElementById("order-form").addEventListener("submit", event => {
  event.preventDefault();
  const name = document.getElementById("customer").value.trim();
  const selection = document.getElementById("selection").value.trim();
  const recipient = document.getElementById("recipient").value.trim();
  const fulfillment = document.getElementById("fulfillment").value;
  const deliveryArea = document.getElementById("delivery-area").value.trim();
  const giftPackaging = document.getElementById("gift-packaging").checked;
  const giftMessage = document.getElementById("gift-message").value.trim();
  const date = document.getElementById("date").value;
  pendingWhatsAppMessage = [
    "Hello Sam's Chocolates!",
    "",
    `Name: ${name}`,
    `Order: ${selection}`,
    recipient ? `Recipient: ${recipient}` : "",
    `Preference: ${fulfillment}`,
    deliveryArea ? `Delivery area: ${deliveryArea}` : "",
    giftPackaging ? "Gift packaging: Requested; please confirm options and charges." : "",
    giftMessage ? `Gift message: ${giftMessage}` : "",
    date ? `Preferred date: ${date}` : "",
    "",
    "Please confirm availability, delivery charges, gift-packaging options and the final total."
  ].filter(Boolean).join("\n");
  confirmationSummary.textContent = [
    `Name: ${name}`,
    `Order or request:\n${selection}`,
    recipient ? `Recipient: ${recipient}` : "",
    `Delivery or collection: ${fulfillment}`,
    deliveryArea ? `Delivery area: ${deliveryArea}` : "",
    `Gift packaging: ${giftPackaging ? "Requested; confirm options and charges" : "Not requested"}`,
    giftMessage ? `Gift message:\n${giftMessage}` : "",
    date ? `Preferred date: ${date}` : ""
  ].filter(Boolean).join("\n\n");
  orderConfirmation.showModal();
});

document.getElementById("close-confirmation").addEventListener("click", () => orderConfirmation.close());
document.getElementById("edit-order").addEventListener("click", () => orderConfirmation.close());
orderConfirmation.addEventListener("click", event => {
  if (event.target === orderConfirmation) orderConfirmation.close();
});
confirmWhatsAppButton.addEventListener("click", () => {
  if (!pendingWhatsAppMessage) {
    console.error("Cannot open WhatsApp without a reviewed order message.");
    showToast("Please review your order before continuing.");
    return;
  }
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(pendingWhatsAppMessage)}`, "_blank", "noopener,noreferrer");
  orderConfirmation.close();
  pendingWhatsAppMessage = "";
});