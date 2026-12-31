(() => {
  "use strict";

  const STORAGE_KEYS = {
    cart: "styleu-cart",
    wishlist: "styleu-wishlist"
  };

  const readStorage = (key, fallback) => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return Array.isArray(value) ? value : fallback;
    } catch {
      return fallback;
    }
  };

  const writeStorage = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Shopping remains usable if browser storage is unavailable.
    }
  };

  const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const readAdminValue = (key, fallback) => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value == null ? fallback : value;
    } catch (error) {
      console.warn(`StyleU admin demo data for "${key}" could not be read.`, error);
      return fallback;
    }
  };
  const adminProductOverrides = readAdminValue("styleu-admin-products", {});
  const adminExtraProducts = readAdminValue("styleu-admin-extra-products", []);
  const catalog = new Map((window.StyleUProducts || []).map((product) => [
    product.id,
    { ...product, ...(adminProductOverrides[product.id] || {}) }
  ]));
  if (Array.isArray(adminExtraProducts)) {
    adminExtraProducts.forEach((product) => {
      if (product && typeof product.id === "string" && !catalog.has(product.id)) catalog.set(product.id, product);
    });
  }
  let cart = readStorage(STORAGE_KEYS.cart, []).filter((item) => item && typeof item.id === "string" && Number.isInteger(item.quantity) && item.quantity > 0);
  let wishlist = readStorage(STORAGE_KEYS.wishlist, []).filter((id) => typeof id === "string");
  let quickViewProductId = null;

  const inferCategory = (name) => {
    const value = name.toLowerCase();
    if (/(tee|shirt|top|crew|tank|turtleneck)/.test(value)) return "Tops";
    if (/(blazer|jacket|outerwear|overshirt)/.test(value)) return "Outerwear";
    if (/(knit|sweatshirt)/.test(value)) return "Knitwear";
    if (/(trouser|pant|denim)/.test(value)) return "Bottoms";
    if (/(bag|belt)/.test(value)) return "Accessories";
    if (/boot/.test(value)) return "Shoes";
    return "Clothing";
  };

  document.querySelectorAll(".product-card").forEach((card) => {
    const nameElement = card.querySelector("h3");
    const imageElement = card.querySelector("img");
    const name = card.dataset.product || (nameElement ? nameElement.textContent.trim() : "StyleU item");
    const id = slugify(name);
    const price = Number(card.dataset.price) || 0;
    const storedProduct = catalog.get(id);
    const category = (storedProduct && storedProduct.category) || inferCategory(name);
    const savedPrice = storedProduct && Number.isFinite(Number(storedProduct.price)) ? Number(storedProduct.price) : Number(card.dataset.price) || 0;

    card.dataset.productId = id;
    card.dataset.category = category;
    if (storedProduct && Number(storedProduct.price) !== Number(card.dataset.price)) {
      card.dataset.price = String(savedPrice);
      const displayPrice = card.querySelector(".product-info > span");
      if (displayPrice) displayPrice.textContent = `$${savedPrice}`;
    }

    if (!card.querySelector(".quick-add")) {
      const quickAdd = document.createElement("button");
      quickAdd.type = "button";
      quickAdd.className = "quick-add";
      quickAdd.append(document.createTextNode("Quick add "));
      const plus = document.createElement("span");
      plus.setAttribute("aria-hidden", "true");
      plus.textContent = "+";
      quickAdd.append(plus);
      card.querySelector(".product-info").append(quickAdd);
    }

    catalog.set(id, {
      ...(catalog.get(id) || {}),
      id,
      name,
      price: savedPrice,
      category,
      image: imageElement ? imageElement.src : "",
      alt: imageElement ? imageElement.alt : name
    });
  });

  cart = cart.filter((item) => catalog.has(item.id));
  wishlist = [...new Set(wishlist.filter((id) => catalog.has(id)))];
  writeStorage(STORAGE_KEYS.cart, cart);
  writeStorage(STORAGE_KEYS.wishlist, wishlist);

  document.querySelectorAll("img").forEach((image, index) => {
    if (!image.hasAttribute("width")) image.setAttribute("width", "700");
    if (!image.hasAttribute("height")) image.setAttribute("height", "800");
    if (!image.hasAttribute("decoding")) image.setAttribute("decoding", "async");
    if (index > 2 && !image.hasAttribute("loading")) image.setAttribute("loading", "lazy");
  });

  const year = document.querySelector("#current-year");
  if (year) year.textContent = new Date().getFullYear();

  const cartCount = document.querySelector(".cart-count");
  const drawerCount = document.querySelector(".drawer-count");
  const cartItems = document.querySelector("#cart-items");
  const cartSummary = document.querySelector("#cart-summary");
  const cartSubtotal = document.querySelector("#cart-subtotal");
  const toastElement = document.querySelector("#cartToast");
  const toast = window.bootstrap && toastElement ? bootstrap.Toast.getOrCreateInstance(toastElement, { delay: 2400 }) : null;

  const getCartQuantity = () => cart.reduce((total, item) => total + item.quantity, 0);

  const updateCart = () => {
    const quantity = getCartQuantity();
    if (cartCount) cartCount.textContent = quantity;
    if (drawerCount) drawerCount.textContent = `(${quantity})`;
    writeStorage(STORAGE_KEYS.cart, cart);
    renderCart();
  };

  const renderCart = () => {
    if (!cartItems) return;
    cartItems.replaceChildren();

    if (cart.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-cart";
      empty.textContent = "Your shopping bag is empty.";
      cartItems.append(empty);
      if (cartSummary) cartSummary.hidden = true;
      return;
    }

    let subtotal = 0;
    cart.forEach((item) => {
      const product = catalog.get(item.id);
      if (!product) return;
      const lineTotal = product.price * item.quantity;
      subtotal += lineTotal;

      const row = document.createElement("article");
      row.className = "cart-item";
      row.dataset.cartIndex = String(cart.indexOf(item));

      const image = document.createElement("img");
      image.src = product.image;
      image.alt = product.alt;

      const details = document.createElement("div");
      const title = document.createElement("h3");
      title.textContent = product.name;
      const price = document.createElement("div");
      price.className = "cart-item-price";
      price.textContent = `$${lineTotal.toFixed(2)} · $${product.price.toFixed(2)} each`;
      if (item.size || item.color) {
        const variant = document.createElement("p");
        variant.className = "cart-item-variant";
        variant.textContent = [item.size, item.color].filter(Boolean).join(" · ");
        details.append(title, variant, price);
      }
      const controls = document.createElement("div");
      controls.className = "cart-item-controls";

      const decrease = document.createElement("button");
      decrease.type = "button";
      decrease.dataset.cartAction = "decrease";
      decrease.setAttribute("aria-label", `Decrease ${product.name} quantity`);
      decrease.textContent = "−";
      const quantity = document.createElement("span");
      quantity.textContent = item.quantity;
      quantity.setAttribute("aria-label", `Quantity ${item.quantity}`);
      const increase = document.createElement("button");
      increase.type = "button";
      increase.dataset.cartAction = "increase";
      increase.setAttribute("aria-label", `Increase ${product.name} quantity`);
      increase.textContent = "+";
      controls.append(decrease, quantity, increase);
      if (!item.size && !item.color) details.append(title, price);
      details.append(controls);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "cart-remove";
      remove.dataset.cartAction = "remove";
      remove.setAttribute("aria-label", `Remove ${product.name}`);
      remove.textContent = "×";

      row.append(image, details, remove);
      cartItems.append(row);
    });

    if (cartSummary) cartSummary.hidden = false;
    if (cartSubtotal) cartSubtotal.textContent = `$${subtotal.toFixed(2)}`;
  };

  const addToCart = (id, quantity = 1, options = {}) => {
    if (!catalog.has(id)) return false;
    const safeQuantity = Math.max(1, Math.min(99, Number.isInteger(quantity) ? quantity : 1));
    const size = typeof options.size === "string" ? options.size : "";
    const color = typeof options.color === "string" ? options.color : "";
    const existing = cart.find((item) => item.id === id && (item.size || "") === size && (item.color || "") === color);
    if (existing) existing.quantity = Math.min(99, existing.quantity + safeQuantity);
    else cart.push({ id, quantity: safeQuantity, ...(size && { size }), ...(color && { color }) });
    updateCart();

    const product = catalog.get(id);
    const toastProduct = document.querySelector(".toast-product");
    if (toastProduct) toastProduct.textContent = product.name;
    if (toast) toast.show();
    return true;
  };

  document.addEventListener("click", (event) => {
    const quickAdd = event.target.closest(".quick-add");
    if (quickAdd) {
      const card = quickAdd.closest(".product-card");
      if (card && card.dataset.productId) addToCart(card.dataset.productId);
    }

    const cartAction = event.target.closest("[data-cart-action]");
    if (cartAction) {
      const row = cartAction.closest("[data-cart-index]");
      if (!row) return;
      const itemIndex = Number(row.dataset.cartIndex);
      const item = cart[itemIndex];
      if (!item) return;
      if (cartAction.dataset.cartAction === "increase") item.quantity = Math.min(99, item.quantity + 1);
      if (cartAction.dataset.cartAction === "decrease") item.quantity -= 1;
      if (cartAction.dataset.cartAction === "remove" || item.quantity < 1) cart.splice(itemIndex, 1);
      updateCart();
    }

    const favoriteButton = event.target.closest(".favorite-button");
    if (favoriteButton) toggleFavorite(favoriteButton.closest(".product-card").dataset.productId, favoriteButton);
  });

  const toggleFavorite = (id, button) => {
    if (!catalog.has(id)) return;
    const isFavorite = wishlist.includes(id);
    wishlist = isFavorite ? wishlist.filter((value) => value !== id) : [...wishlist, id];
    writeStorage(STORAGE_KEYS.wishlist, wishlist);
    syncFavoriteButtons();
    if (button) syncSingleFavorite(button, !isFavorite);
  };

  const syncSingleFavorite = (button, isFavorite) => {
    const card = button.closest(".product-card");
    const name = card ? card.dataset.product : "product";
    button.setAttribute("aria-pressed", String(isFavorite));
    button.setAttribute("aria-label", `${isFavorite ? "Remove" : "Add"} ${name} ${isFavorite ? "from" : "to"} favorites`);
    button.textContent = isFavorite ? "♥" : "♡";
  };

  const syncFavoriteButtons = () => {
    document.querySelectorAll(".favorite-button").forEach((button) => {
      const card = button.closest(".product-card");
      syncSingleFavorite(button, Boolean(card && wishlist.includes(card.dataset.productId)));
    });
  };

  const bagButton = document.querySelector("#bag-link");
  if (bagButton && window.bootstrap) bagButton.addEventListener("click", () => bootstrap.Offcanvas.getOrCreateInstance("#cartDrawer").show());

  const cartDrawerElement = document.querySelector("#cartDrawer");
  if (cartDrawerElement) cartDrawerElement.addEventListener("hidden.bs.offcanvas", () => bagButton?.focus());
  updateCart();
  syncFavoriteButtons();

  const searchForm = document.querySelector(".nav-search");
  const searchInput = document.querySelector("#site-search");
  if (searchInput) {
    const suggestions = document.createElement("datalist");
    suggestions.id = "product-suggestions";
    [...catalog.values()].forEach((product) => suggestions.append(new Option(product.name, product.name)));
    document.body.append(suggestions);
    searchInput.setAttribute("list", suggestions.id);
  }
  const searchClear = document.querySelector(".search-clear");
  const categoryFilter = document.querySelector("#category-filter");
  const priceFilter = document.querySelector("#price-filter");
  const sortProducts = document.querySelector("#sort-products");
  const resultsStatus = document.querySelector("#product-results-status");
  const clearFilters = document.querySelector(".clear-filters");

  const categories = [...new Set([...catalog.values()].map((product) => product.category))].sort();
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.append(option);
  });

  const applyProductView = () => {
    const query = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;
    const priceRange = priceFilter.value;
    const matchingProductIds = new Set();

    document.querySelectorAll(".product-card").forEach((card) => {
      const product = catalog.get(card.dataset.productId);
      if (!product) return;
      let matches = !query || `${product.name} ${product.category}`.toLowerCase().includes(query);
      matches = matches && (!category || product.category === category);
      if (matches && priceRange) {
        const [minimum, maximum] = priceRange.split("-").map(Number);
        matches = product.price >= minimum && product.price <= maximum;
      }

      const wrapper = card.closest(".col");
      if (wrapper) wrapper.hidden = !matches;
      else card.hidden = !matches;
      if (matches) matchingProductIds.add(product.id);
    });

    if (sortProducts.value) {
      document.querySelectorAll(".product-grid, .best-sellers-row, .collection-product-grid").forEach((grid) => {
        const wrappers = [...grid.querySelectorAll(":scope > .col")];
        wrappers.sort((left, right) => {
          const leftCard = left.querySelector(".product-card");
          const rightCard = right.querySelector(".product-card");
          const leftProduct = catalog.get(leftCard?.dataset.productId);
          const rightProduct = catalog.get(rightCard?.dataset.productId);
          if (!leftProduct || !rightProduct) return 0;
          if (sortProducts.value === "price-asc") return leftProduct.price - rightProduct.price;
          if (sortProducts.value === "price-desc") return rightProduct.price - leftProduct.price;
          return leftProduct.name.localeCompare(rightProduct.name);
        }).forEach((wrapper) => grid.append(wrapper));
      });
    }

    const matchingProducts = matchingProductIds.size;
    if (resultsStatus) resultsStatus.textContent = `${matchingProducts} matching ${matchingProducts === 1 ? "product" : "products"}`;
    if (searchClear) searchClear.hidden = !searchInput.value;

    const newArrivalGrid = document.querySelector("#new-arrivals .product-grid");
    if (newArrivalGrid) {
      if (matchingProducts === 0 && (query || category || priceRange)) {
        let empty = document.querySelector(".empty-search-state");
        if (!empty) {
          empty = document.createElement("div");
          empty.className = "empty-search-state";
          const heading = document.createElement("h3");
          heading.textContent = "No products found";
          const copy = document.createElement("p");
          copy.textContent = "Try a different search or clear the current filters.";
          const reset = document.createElement("button");
          reset.type = "button";
          reset.className = "clear-filters";
          reset.textContent = "Reset search";
          reset.addEventListener("click", resetProductView);
          empty.append(heading, copy, reset);
          newArrivalGrid.parentElement.append(empty);
        }
      } else {
        document.querySelector(".empty-search-state")?.remove();
      }
    }
  };

  const resetProductView = () => {
    searchInput.value = "";
    categoryFilter.value = "";
    priceFilter.value = "";
    sortProducts.value = "";
    applyProductView();
  };

  searchInput.addEventListener("input", applyProductView);
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    applyProductView();
    document.querySelector("#new-arrivals")?.scrollIntoView({ behavior: "smooth" });
  });
  searchClear.addEventListener("click", () => {
    searchInput.value = "";
    applyProductView();
    searchInput.focus();
  });
  categoryFilter.addEventListener("change", applyProductView);
  priceFilter.addEventListener("change", applyProductView);
  sortProducts.addEventListener("change", applyProductView);
  clearFilters.addEventListener("click", resetProductView);

  const quickViewModalElement = document.querySelector("#quickViewModal");
  const openQuickView = (id) => {
    const product = catalog.get(id);
    if (!product || !window.bootstrap) return;
    quickViewProductId = id;
    document.querySelector("#quick-view-image").src = product.image;
    document.querySelector("#quick-view-image").alt = product.alt;
    document.querySelector("#quick-view-category").textContent = product.category;
    document.querySelector("#quick-view-title").textContent = product.name;
    document.querySelector("#quick-view-price").textContent = `$${product.price.toFixed(2)}`;
    document.querySelector("#quick-view-details-link").href = `product.html?id=${encodeURIComponent(id)}`;
    document.querySelector("#quick-view-quantity").value = "1";
    const favoriteButton = document.querySelector("#quick-view-favorite");
    const isFavorite = wishlist.includes(id);
    favoriteButton.setAttribute("aria-pressed", String(isFavorite));
    favoriteButton.textContent = isFavorite ? "Remove from wishlist" : "Add to wishlist";
    bootstrap.Modal.getOrCreateInstance(quickViewModalElement).show();
  };

  document.querySelectorAll(".product-image").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      openQuickView(link.closest(".product-card").dataset.productId);
    });
  });

  document.querySelectorAll("[data-quick-view-quantity]").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.querySelector("#quick-view-quantity");
      input.value = Math.max(1, Math.min(99, (Number(input.value) || 1) + Number(button.dataset.quickViewQuantity)));
    });
  });
  document.querySelector("#quick-view-add").addEventListener("click", () => {
    if (quickViewProductId) addToCart(quickViewProductId, Number(document.querySelector("#quick-view-quantity").value));
  });
  document.querySelector("#quick-view-favorite").addEventListener("click", (event) => {
    if (!quickViewProductId) return;
    const isFavorite = wishlist.includes(quickViewProductId);
    toggleFavorite(quickViewProductId);
    event.currentTarget.setAttribute("aria-pressed", String(!isFavorite));
    event.currentTarget.textContent = isFavorite ? "Add to wishlist" : "Remove from wishlist";
  });

  const renderWishlist = () => {
    const container = document.querySelector("#wishlist-items");
    container.replaceChildren();
    if (wishlist.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-wishlist";
      empty.textContent = "Your wishlist is empty.";
      container.append(empty);
      return;
    }
    wishlist.forEach((id) => {
      const product = catalog.get(id);
      if (!product) return;
      const row = document.createElement("article");
      row.className = "wishlist-item";
      const image = document.createElement("img");
      image.src = product.image;
      image.alt = product.alt;
      const details = document.createElement("div");
      const title = document.createElement("h3");
      title.textContent = product.name;
      const actions = document.createElement("div");
      actions.className = "wishlist-actions";
      const add = document.createElement("button");
      add.type = "button";
      add.dataset.wishlistAdd = id;
      add.textContent = "Add to bag";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.dataset.wishlistRemove = id;
      remove.textContent = "Remove";
      actions.append(add, remove);
      details.append(title, actions);
      row.append(image, details);
      container.append(row);
    });
  };

  const wishlistModalElement = document.querySelector("#wishlistModal");
  document.querySelector("#wishlist-link").addEventListener("click", () => {
    renderWishlist();
    bootstrap.Modal.getOrCreateInstance(wishlistModalElement).show();
  });
  document.querySelector("#wishlist-items").addEventListener("click", (event) => {
    if (event.target.dataset.wishlistAdd) addToCart(event.target.dataset.wishlistAdd);
    if (event.target.dataset.wishlistRemove) {
      wishlist = wishlist.filter((id) => id !== event.target.dataset.wishlistRemove);
      writeStorage(STORAGE_KEYS.wishlist, wishlist);
      syncFavoriteButtons();
      renderWishlist();
    }
  });

  document.querySelector("#account-link").addEventListener("click", (event) => {
    event.preventDefault();
    bootstrap.Modal.getOrCreateInstance("#accountModal").show();
  });
  document.querySelectorAll("[data-account-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll("[data-account-tab]").forEach((item) => {
        const active = item === tab;
        item.classList.toggle("active", active);
        item.setAttribute("aria-selected", String(active));
      });
      document.querySelector("#login-form").hidden = tab.dataset.accountTab !== "login";
      document.querySelector("#register-form").hidden = tab.dataset.accountTab !== "register";
    });
  });
  document.querySelectorAll("[data-password-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const input = button.closest(".password-field").querySelector("input");
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.textContent = show ? "Hide" : "Show";
      button.setAttribute("aria-label", `${show ? "Hide" : "Show"} password`);
    });
  });
  document.querySelectorAll(".account-form").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const status = form.querySelector(".form-status");
      if (!form.checkValidity()) {
        status.textContent = "Please enter valid account details.";
        form.reportValidity();
        return;
      }
      if (form.id === "register-form") {
        const password = form.elements.password.value;
        const confirmation = form.elements.confirmPassword.value;
        if (password !== confirmation) {
          status.textContent = "Passwords do not match.";
          return;
        }
      }
      status.textContent = "Secure account access requires backend integration.";
    });
  });
  document.querySelector(".forgot-password").addEventListener("click", () => {
    document.querySelector("#login-form .form-status").textContent = "Password reset requires a secure email service and backend.";
  });

  const newsletterForm = document.querySelector(".newsletter-form");
  newsletterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = newsletterForm.querySelector("input");
    const message = document.querySelector(".newsletter-message");
    const submit = newsletterForm.querySelector("button");

    if (!input.value.trim() || !input.checkValidity()) {
      message.textContent = "Enter a valid email address.";
      input.focus();
      return;
    }
    if (submit.disabled) return;

    submit.disabled = true;
    submit.setAttribute("aria-busy", "true");
    submit.textContent = "…";
    message.textContent = "Checking subscription service…";

    window.setTimeout(() => {
      submit.disabled = false;
      submit.removeAttribute("aria-busy");
      submit.textContent = "→";
      // No backend is available, so this intentionally does not claim subscription success.
      message.textContent = "Subscription is unavailable until an email service is connected.";
    }, 650);
  });

  document.querySelector("#checkout-button").addEventListener("click", () => {
    window.location.href = "checkout.html";
  });

  document.querySelectorAll(".nav-collapse-link, .navbar-nav .nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      const menu = document.querySelector("#mainNavigation");
      if (menu && menu.classList.contains("show") && window.bootstrap) {
        bootstrap.Collapse.getOrCreateInstance(menu).hide();
      }
    });
  });

  document.querySelectorAll(".footer-bottom a[href^='#'], .back-to-top").forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  const revealTargets = document.querySelectorAll(
    ".section-heading, .feature-product, .product-card, .shipping-banner, .collection-feature, .story-card, .category-layout"
  );

  const navigationList = document.querySelector(".navbar-nav");
  const navigationIndicator = document.querySelector(".nav-glass-indicator");
  const navigationLinks = navigationList ? [...navigationList.querySelectorAll(".nav-link[href^='#']")] : [];
  const navigationMenu = document.querySelector("#mainNavigation");
  const glassTargetSelector = [
    ".navbar-nav .nav-link",
    ".navbar-brand",
    "#account-link",
    "#wishlist-link",
    "#bag-link",
    ".nav-search",
    ".shop-controls select",
    ".shop-controls .clear-filters",
    ".footer-column a",
    ".footer-column > span",
    ".footer-bottom a",
    ".newsletter-form input",
    ".newsletter-form button"
  ].join(", ");
  let hoveredGlassTarget = null;
  let focusedGlassTarget = null;
  let pinnedGlassTarget = null;
  let glassPositionFrame = 0;

  const findCurrentNavigationLink = () => {
    const currentHash = window.location.hash || "#home";
    return navigationLinks.find((link) => link.hash === currentHash) || navigationLinks[0];
  };

  const findGlassTarget = (node) => node instanceof Element ? node.closest(glassTargetSelector) : null;

  const isGlassTargetVisible = (target) => {
    if (!target || !target.isConnected) return false;
    const rect = target.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
  };

  const moveGlassIndicator = (target, animate) => {
    if (!navigationIndicator || !target || !target.isConnected) {
      navigationIndicator?.classList.remove("is-visible");
      return;
    }

    const targetRect = target.getBoundingClientRect();
    if (targetRect.width === 0 || targetRect.height === 0 || !isGlassTargetVisible(target)) {
      navigationIndicator.classList.remove("is-visible");
      return;
    }

    const rectangular = target.matches(".shop-controls select, .shop-controls button, .nav-search, .newsletter-form input, .newsletter-form button");
    navigationIndicator.classList.toggle("is-rectangular", rectangular);
    navigationIndicator.classList.toggle("is-resizing", !animate);
    navigationIndicator.style.setProperty("--indicator-x", `${targetRect.left}px`);
    navigationIndicator.style.setProperty("--indicator-y", `${targetRect.top}px`);
    navigationIndicator.style.width = `${targetRect.width}px`;
    navigationIndicator.style.height = `${targetRect.height}px`;
    navigationIndicator.classList.add("is-visible");

    if (!animate) {
      window.requestAnimationFrame(() => navigationIndicator.classList.remove("is-resizing"));
    }
  };

  const refreshGlassIndicator = (animate) => {
    const selectedTarget = [
      focusedGlassTarget,
      hoveredGlassTarget,
      pinnedGlassTarget,
      findCurrentNavigationLink()
    ].find(isGlassTargetVisible);
    moveGlassIndicator(selectedTarget, animate);
  };

  const updateNavigationIndicator = (animate) => {
    if (!navigationIndicator || !navigationList) return;
    const selectedLink = findCurrentNavigationLink();
    if (!selectedLink) return;

    navigationLinks.forEach((link) => {
      const active = link === selectedLink;
      link.closest(".nav-item").classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });

    pinnedGlassTarget = selectedLink;
    refreshGlassIndicator(animate);
  };

  if (navigationLinks.length && navigationIndicator) {
    navigationLinks.forEach((link) => {
      link.addEventListener("click", () => updateNavigationIndicator(true));
    });

    const syncNavigationToLocation = () => updateNavigationIndicator(true);
    window.addEventListener("hashchange", syncNavigationToLocation);
    window.addEventListener("popstate", syncNavigationToLocation);

    const scheduleGlassPosition = () => {
      window.cancelAnimationFrame(glassPositionFrame);
      glassPositionFrame = window.requestAnimationFrame(() => refreshGlassIndicator(false));
    };

    document.addEventListener("pointerover", (event) => {
      const target = findGlassTarget(event.target);
      if (!target || target === hoveredGlassTarget) return;
      hoveredGlassTarget = target;
      window.cancelAnimationFrame(glassPositionFrame);
      moveGlassIndicator(target, true);
    });

    document.addEventListener("pointerout", (event) => {
      const target = findGlassTarget(event.target);
      if (!target || target === event.relatedTarget || target.contains(event.relatedTarget)) return;
      if (hoveredGlassTarget === target) hoveredGlassTarget = null;
      scheduleGlassPosition();
    });

    document.addEventListener("focusin", (event) => {
      focusedGlassTarget = findGlassTarget(event.target);
      if (focusedGlassTarget) moveGlassIndicator(focusedGlassTarget, true);
    });

    document.addEventListener("focusout", (event) => {
      const target = findGlassTarget(event.target);
      if (!target || target === event.relatedTarget || target.contains(event.relatedTarget)) return;
      if (focusedGlassTarget === target) focusedGlassTarget = null;
      scheduleGlassPosition();
    });

    document.addEventListener("click", (event) => {
      const target = findGlassTarget(event.target);
      if (!target) return;
      pinnedGlassTarget = target;
      moveGlassIndicator(target, true);
    });

    if ("ResizeObserver" in window) {
      const navigationObserver = new ResizeObserver(scheduleGlassPosition);
      navigationObserver.observe(navigationList);
      document.querySelectorAll(glassTargetSelector).forEach((target) => navigationObserver.observe(target));
    } else {
      window.addEventListener("resize", scheduleGlassPosition);
    }

    navigationMenu?.addEventListener("shown.bs.collapse", () => {
      updateNavigationIndicator(false);
    });
    navigationMenu?.addEventListener("hidden.bs.collapse", () => {
      refreshGlassIndicator(false);
    });

    window.addEventListener("resize", scheduleGlassPosition);
    window.addEventListener("scroll", scheduleGlassPosition, { passive: true });
    updateNavigationIndicator(false);
  }

  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("reveal-ready");
    revealTargets.forEach((element) => element.classList.add("reveal"));
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealTargets.forEach((element) => observer.observe(element));
  }
})();
