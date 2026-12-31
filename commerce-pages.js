(() => {
  "use strict";

  const keys = {
    cart: "styleu-cart",
    wishlist: "styleu-wishlist",
    orders: "styleu-demo-orders",
    coupon: "styleu-demo-coupon",
    inventory: "styleu-admin-inventory",
    products: "styleu-admin-products",
    categories: "styleu-admin-categories",
    adminOrders: "styleu-admin-orders",
    adminCoupons: "styleu-admin-coupons",
    profile: "styleu-demo-profile"
  };
  const baseProducts = window.StyleUProducts || [];
  const baseProductMap = new Map(baseProducts.map((item) => [item.id, item]));
  const money = (amount) => `$${Number(amount || 0).toFixed(2)}`;
  const escapeHtml = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const read = (key, fallback) => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value == null ? fallback : value;
    } catch (error) {
      console.warn(`StyleU demo data for "${key}" could not be read.`, error);
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`StyleU demo data for "${key}" could not be saved.`, error);
      return false;
    }
  };
  const getProducts = () => {
    const overrides = read(keys.products, {});
    const extras = read("styleu-admin-extra-products", []);
    const base = baseProducts.map((product) => ({ ...product, ...(overrides[product.id] || {}) }));
    return [...base, ...extras.filter((product) => product && product.id && !baseProductMap.has(product.id))];
  };
  const getInventory = () => read(keys.inventory, {});
  const stockFor = (product) => {
    const override = getInventory()[product.id];
    return Number.isInteger(override) ? Math.max(0, override) : Number(product.inventory || 0);
  };
  let cart = read(keys.cart, []);
  if (!Array.isArray(cart)) cart = [];
  cart = cart.filter((item) => item && getProducts().some((product) => product.id === item.id) && Number.isInteger(item.quantity) && item.quantity > 0)
    .map((item) => ({ id: item.id, quantity: Math.min(99, item.quantity), size: item.size || "", color: item.color || "" }));
  let wishlist = read(keys.wishlist, []);
  if (!Array.isArray(wishlist)) wishlist = [];
  wishlist = [...new Set(wishlist.filter((id) => typeof id === "string" && getProducts().some((product) => product.id === id)))];
  const productById = (id) => getProducts().find((item) => item.id === id);
  const quantityInCart = () => cart.reduce((total, item) => total + item.quantity, 0);
  const setStatus = (element, message) => {
    if (element) element.textContent = message;
  };
  const updateCartCount = () => {
    document.querySelectorAll("[data-cart-count]").forEach((element) => { element.textContent = quantityInCart(); });
  };
  const persistCart = () => {
    const saved = write(keys.cart, cart);
    updateCartCount();
    return saved;
  };
  const addToCart = (id, size, color, quantity) => {
    const product = productById(id);
    if (!product || !size || !color) return { ok: false, message: "Choose a size and color first." };
    if (stockFor(product) < 1) return { ok: false, message: "This item is currently out of stock." };
    const amount = Math.max(1, Math.min(stockFor(product), Number(quantity) || 1));
    const existing = cart.find((item) => item.id === id && item.size === size && item.color === color);
    if (existing) existing.quantity = Math.min(stockFor(product), 99, existing.quantity + amount);
    else cart.push({ id, size, color, quantity: amount });
    const saved = persistCart();
    return { ok: true, saved, message: saved ? `${product.name} added to your bag.` : `${product.name} added for this session, but browser storage is unavailable.` };
  };
  const toggleWishlist = (id) => {
    wishlist = wishlist.includes(id) ? wishlist.filter((item) => item !== id) : [...wishlist, id];
    const saved = write(keys.wishlist, wishlist);
    return { active: wishlist.includes(id), saved };
  };
  const productUrl = (product) => `product.html?id=${encodeURIComponent(product.id)}`;

  document.querySelectorAll("img").forEach((image) => {
    if (!image.hasAttribute("decoding")) image.decoding = "async";
  });
  updateCartCount();
  write(keys.cart, cart);
  write(keys.wishlist, wishlist);

  const favoriteButton = (product) => `<button class="store-product-favorite" type="button" data-favorite="${escapeHtml(product.id)}" aria-label="${wishlist.includes(product.id) ? "Remove" : "Add"} ${escapeHtml(product.name)} ${wishlist.includes(product.id) ? "from" : "to"} wishlist" aria-pressed="${wishlist.includes(product.id)}">${wishlist.includes(product.id) ? "♥" : "♡"}</button>`;
  const productCard = (product) => `<article class="store-product-card">
    <a class="store-product-image" href="${productUrl(product)}"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.alt)}" loading="lazy"><span class="store-product-label">${escapeHtml(product.label)}</span></a>
    ${favoriteButton(product)}
    <div class="store-product-info"><div><h2><a href="${productUrl(product)}">${escapeHtml(product.name)}</a></h2><p>${escapeHtml(product.category)} · ★ ${Number(product.rating).toFixed(1)} (${Number(product.reviews)})</p></div><span class="store-product-price">${money(product.price)}</span>
      <div class="store-product-actions"><a class="button button-outline" href="${productUrl(product)}">View details</a><button type="button" class="button button-dark" data-open-variant="${escapeHtml(product.id)}">Quick add</button></div>
    </div>
  </article>`;

  const variantDialog = document.createElement("dialog");
  variantDialog.className = "variant-dialog";
  variantDialog.setAttribute("aria-labelledby", "variant-dialog-title");
  variantDialog.innerHTML = `<form method="dialog" id="variant-dialog-form"><button class="variant-dialog-close" type="button" aria-label="Close">×</button><p class="eyebrow">Choose your fit</p><h2 id="variant-dialog-title">Add to bag</h2><label>Size<select name="size" required></select></label><label>Color<select name="color" required></select></label><label>Quantity<input name="quantity" type="number" min="1" value="1" required></label><p class="form-status" aria-live="polite"></p><button class="button button-dark" type="submit">Add to bag</button></form></dialog>`;
  document.body.append(variantDialog);
  let pendingProductId = "";
  const openVariantDialog = (id) => {
    const product = productById(id);
    if (!product) return;
    pendingProductId = id;
    const form = variantDialog.querySelector("form");
    const size = form.elements.size;
    const color = form.elements.color;
    size.replaceChildren(new Option("Select a size", ""), ...product.sizes.map((value) => new Option(value, value)));
    color.replaceChildren(new Option("Select a color", ""), ...product.colors.map((value) => new Option(value, value)));
    size.value = "";
    color.value = "";
    form.elements.quantity.value = "1";
    setStatus(form.querySelector(".form-status"), "");
    variantDialog.querySelector("#variant-dialog-title").textContent = product.name;
    if (typeof variantDialog.showModal === "function") variantDialog.showModal();
    else variantDialog.setAttribute("open", "");
    size.focus();
  };
  variantDialog.querySelector(".variant-dialog-close").addEventListener("click", () => variantDialog.close());
  variantDialog.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const result = addToCart(pendingProductId, form.elements.size.value, form.elements.color.value, form.elements.quantity.value);
    setStatus(form.querySelector(".form-status"), result.message);
    if (result.ok) window.setTimeout(() => variantDialog.close(), 550);
  });
  document.addEventListener("click", (event) => {
    const quickAdd = event.target.closest("[data-open-variant]");
    if (quickAdd) openVariantDialog(quickAdd.dataset.openVariant);
    const favorite = event.target.closest("[data-favorite]");
    if (favorite) {
      const result = toggleWishlist(favorite.dataset.favorite);
      favorite.setAttribute("aria-pressed", String(result.active));
      favorite.textContent = result.active ? "♥" : "♡";
      const product = productById(favorite.dataset.favorite);
      favorite.setAttribute("aria-label", `${result.active ? "Remove" : "Add"} ${product ? product.name : "product"} ${result.active ? "from" : "to"} wishlist`);
      if (wishlistGrid) {
        favorite.closest(".store-product-card")?.remove();
        document.querySelector("#wishlist-count").textContent = `${wishlist.length} saved ${wishlist.length === 1 ? "favorite" : "favorites"}`;
        document.querySelector("#wishlist-empty").hidden = wishlist.length > 0;
      }
    }
  });

  const updateSelectOptions = (select, values, placeholder) => {
    if (!select) return;
    const current = select.value;
    select.replaceChildren(new Option(placeholder, ""));
    values.forEach((value) => select.add(new Option(value, value)));
    if (values.includes(current)) select.value = current;
  };
  const shopForm = document.querySelector("#catalog-filters");
  const shopGrid = document.querySelector("#catalog-grid");
  if (shopForm && shopGrid) {
    const form = shopForm;
    const products = getProducts();
    updateSelectOptions(form.elements.category, [...new Set(products.map((item) => item.category))].sort(), "All categories");
    updateSelectOptions(form.elements.size, [...new Set(products.flatMap((item) => item.sizes))].sort(), "All sizes");
    updateSelectOptions(form.elements.color, [...new Set(products.flatMap((item) => item.colors))].sort(), "All colors");
    const queryParams = new URLSearchParams(window.location.search);
    if (queryParams.has("q")) form.elements.q.value = queryParams.get("q");
    if (queryParams.has("sort")) form.elements.sort.value = queryParams.get("sort");
    const status = document.querySelector("#catalog-status");
    const empty = document.querySelector("#catalog-empty");
    const loadMore = document.querySelector("#load-more");
    let visibleLimit = 8;
    const applyShopFilters = () => {
      const data = new FormData(form);
      const query = String(data.get("q") || "").trim().toLowerCase();
      const category = String(data.get("category") || "");
      const size = String(data.get("size") || "");
      const color = String(data.get("color") || "");
      const price = String(data.get("price") || "");
      const rating = Number(data.get("rating") || 0);
      const availability = String(data.get("availability") || "");
      let result = getProducts().filter((product) => {
        const stock = stockFor(product);
        const matchesQuery = !query || `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(query);
        const matchesPrice = !price || (() => { const [min, max] = price.split("-").map(Number); return product.price >= min && product.price <= max; })();
        return matchesQuery && (!category || product.category === category) && (!size || product.sizes.includes(size)) &&
          (!color || product.colors.includes(color)) && matchesPrice && (!rating || product.rating >= rating) &&
          (!availability || (availability === "in-stock" ? stock > 0 : stock > 0 && stock <= 8));
      });
      const sort = String(data.get("sort") || "featured");
      if (sort === "newest") result.sort((a, b) => b.created - a.created);
      if (sort === "popular") result.sort((a, b) => b.popular - a.popular);
      if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
      if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
      if (sort === "name") result.sort((a, b) => a.name.localeCompare(b.name));
      const activeFilters = document.querySelector("#active-filters");
      activeFilters.replaceChildren();
      [["q", query], ["category", category], ["size", size], ["color", color], ["price", price], ["rating", rating || ""], ["availability", availability]]
        .filter(([, value]) => value)
        .forEach(([name, value]) => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = `${name === "q" ? "Search" : name}: ${value} ×`;
          button.addEventListener("click", () => { form.elements[name].value = ""; visibleLimit = 8; applyShopFilters(); });
          activeFilters.append(button);
        });
      const shown = result.slice(0, visibleLimit);
      shopGrid.innerHTML = shown.map(productCard).join("");
      setStatus(status, `${result.length} ${result.length === 1 ? "item" : "items"} found`);
      empty.hidden = result.length > 0;
      loadMore.hidden = result.length <= visibleLimit;
    };
    form.addEventListener("input", () => { visibleLimit = 8; applyShopFilters(); });
    form.addEventListener("change", () => { visibleLimit = 8; applyShopFilters(); });
    form.addEventListener("reset", () => window.setTimeout(() => { visibleLimit = 8; applyShopFilters(); }, 0));
    loadMore.addEventListener("click", () => { visibleLimit += 8; applyShopFilters(); });
    applyShopFilters();
  }

  const productDetail = document.querySelector("#product-detail");
  if (productDetail) {
    const productId = new URLSearchParams(window.location.search).get("id");
    const product = productById(productId);
    if (!product) {
      productDetail.innerHTML = `<section class="empty-state"><h1>We couldn't find that piece.</h1><p>It may have moved or the link may be incomplete.</p><a class="button button-dark" href="shop.html">Explore the collection</a></section>`;
    } else {
      document.title = `${product.name} — StyleU`;
      document.querySelector("#product-breadcrumb").textContent = product.name;
      productDetail.innerHTML = `<div class="product-gallery"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.alt)}"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.alt)}" loading="lazy"></div>
        <section class="product-detail-copy"><p class="eyebrow">${escapeHtml(product.category)} · ${escapeHtml(product.label)}</p><h1>${escapeHtml(product.name)}</h1><p class="product-detail-rating" aria-label="${Number(product.rating).toFixed(1)} out of 5 stars">★ ${Number(product.rating).toFixed(1)} <span>(${Number(product.reviews)} sample reviews)</span></p><p class="product-detail-price">${money(product.price)}</p><p class="product-detail-description">${escapeHtml(product.description)}</p>
        <div class="option-group"><div class="option-group-title"><span>Size</span><a href="info.html#sizing">Size guide</a></div><div class="option-buttons" id="product-sizes" role="group" aria-label="Select a size"></div></div>
        <div class="option-group"><div class="option-group-title"><span>Color</span><span id="selected-color-label">Choose a color</span></div><div class="option-buttons" id="product-colors" role="group" aria-label="Select a color"></div></div>
        <p class="product-stock" id="product-stock"></p><div class="product-buy-row"><label class="visually-hidden" for="product-quantity">Quantity</label><input id="product-quantity" type="number" min="1" value="1" aria-label="Quantity"><button class="button button-dark" id="product-add" type="button">Add to bag</button></div>
        <button class="plain-button product-wishlist" type="button" data-favorite="${escapeHtml(product.id)}" aria-pressed="${wishlist.includes(product.id)}">${wishlist.includes(product.id) ? "♥ Saved to wishlist" : "♡ Save to wishlist"}</button><p class="product-detail-status" id="product-detail-status" aria-live="polite"></p></section>`;
      let selectedSize = "";
      let selectedColor = "";
      const sizes = document.querySelector("#product-sizes");
      const colors = document.querySelector("#product-colors");
      product.sizes.forEach((value) => {
        const button = document.createElement("button");
        button.type = "button"; button.textContent = value; button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => { selectedSize = value; sizes.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", String(item === button))); });
        sizes.append(button);
      });
      product.colors.forEach((value) => {
        const button = document.createElement("button");
        button.type = "button"; button.textContent = value; button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => { selectedColor = value; colors.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", String(item === button))); document.querySelector("#selected-color-label").textContent = value; });
        colors.append(button);
      });
      const stock = stockFor(product);
      document.querySelector("#product-stock").textContent = stock > 8 ? "In stock — ready to ship" : stock > 0 ? `Only ${stock} left in this demo` : "Currently out of stock";
      document.querySelector("#product-add").disabled = stock < 1;
      document.querySelector("#product-add").addEventListener("click", () => {
        const statusElement = document.querySelector("#product-detail-status");
        if (!selectedSize || !selectedColor) { setStatus(statusElement, "Please choose a size and color."); return; }
        const amount = Math.max(1, Math.min(99, Number(document.querySelector("#product-quantity").value) || 1));
        const result = addToCart(product.id, selectedSize, selectedColor, amount);
        setStatus(statusElement, result.message);
      });
      const related = getProducts().filter((item) => item.id !== product.id && item.category === product.category).slice(0, 4);
      document.querySelector("#related-grid").innerHTML = related.map(productCard).join("");
    }
  }

  const currentCoupon = () => String(read(keys.coupon, "") || "").trim().toUpperCase();
  const storeSettings = () => read("styleu-admin-settings", { threshold: 100, delivery: 6 });
  const freeShippingThreshold = () => {
    const value = Number(storeSettings().threshold);
    return Number.isFinite(value) && value >= 0 ? value : 100;
  };
  const standardShippingRate = () => {
    const value = Number(storeSettings().delivery);
    return Number.isFinite(value) && value >= 0 ? value : 6;
  };
  const couponDiscount = (subtotal, shipping) => {
    const code = currentCoupon();
    if (code === "STYLEU10") return { amount: subtotal * .1, label: "10% demo discount" };
    if (code === "WELCOME") return { amount: shipping, label: "Welcome shipping offer" };
    return { amount: 0, label: "" };
  };
  const renderTotals = (subtotal, shipping, target, shippingLabel) => {
    const discount = couponDiscount(subtotal, shipping);
    const finalShipping = Math.max(0, shipping - (currentCoupon() === "WELCOME" ? discount.amount : 0));
    const total = Math.max(0, subtotal + finalShipping - (currentCoupon() === "STYLEU10" ? discount.amount : 0));
    target.innerHTML = `<div class="summary-line"><span>Subtotal</span><span>${money(subtotal)}</span></div><div class="summary-line"><span>${escapeHtml(shippingLabel || "Shipping")}</span><span>${finalShipping === 0 ? "Complimentary" : money(finalShipping)}</span></div>${discount.amount > 0 ? `<div class="summary-line"><span>${escapeHtml(discount.label)}</span><span>−${money(discount.amount)}</span></div>` : ""}<div class="summary-line summary-total"><span>Total</span><strong>${money(total)}</strong></div>`;
    return { total, shipping: finalShipping, discount: currentCoupon() === "STYLEU10" ? discount.amount : 0 };
  };
  const cartPageItems = document.querySelector("#cart-page-items");
  if (cartPageItems) {
    const renderCartPage = () => {
      cartPageItems.replaceChildren();
      const subtotal = cart.reduce((sum, item) => {
        const product = productById(item.id);
        return sum + (product ? product.price * item.quantity : 0);
      }, 0);
      setStatus(document.querySelector("#cart-page-count"), `${quantityInCart()} ${quantityInCart() === 1 ? "item" : "items"}`);
      if (!cart.length) {
        cartPageItems.innerHTML = `<p class="empty-state">Your bag is empty. <a href="shop.html">Explore the collection</a>.</p>`;
        document.querySelector("#cart-page-summary").hidden = true;
        return;
      }
      cart.forEach((item, index) => {
        const product = productById(item.id);
        if (!product) return;
        const row = document.createElement("article");
        row.className = "cart-page-item";
        row.innerHTML = `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.alt)}"><div><h2><a href="${productUrl(product)}">${escapeHtml(product.name)}</a></h2><p>${escapeHtml([item.size, item.color].filter(Boolean).join(" · ") || "Standard selection")}</p><p>${money(product.price)} each</p><div class="cart-page-quantity"><button type="button" data-cart-change="${index}" data-delta="-1" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button type="button" data-cart-change="${index}" data-delta="1" aria-label="Increase quantity">+</button></div><button type="button" class="cart-page-remove" data-cart-remove="${index}">Remove</button></div><strong class="cart-page-line-price">${money(product.price * item.quantity)}</strong>`;
        cartPageItems.append(row);
      });
      const threshold = freeShippingThreshold();
      const shipping = subtotal >= threshold ? 0 : standardShippingRate();
      const summary = document.querySelector("#cart-page-summary");
      summary.hidden = false;
      summary.innerHTML = `<h2>Summary</h2><div class="coupon-form"><label for="cart-coupon">Promo code</label><div><input id="cart-coupon" value="${escapeHtml(currentCoupon())}" autocomplete="off" placeholder="Enter code"><button type="button" class="button button-outline" id="apply-coupon">Apply</button></div><p class="form-status" id="coupon-status" aria-live="polite"></p><small>Demo codes: WELCOME (shipping) or STYLEU10 (10% off).</small></div><div id="cart-totals"></div><p class="shipping-progress">${subtotal >= threshold ? "Your order qualifies for complimentary standard delivery." : `Add ${money(threshold - subtotal)} more for complimentary delivery.`}</p><a class="button button-dark" href="checkout.html">Continue to checkout</a><p class="admin-notice">Frontend demo only — no payment is processed.</p>`;
      renderTotals(subtotal, shipping, document.querySelector("#cart-totals"));
    };
    cartPageItems.addEventListener("click", (event) => {
      const change = event.target.closest("[data-cart-change]");
      const remove = event.target.closest("[data-cart-remove]");
      if (change) {
        const index = Number(change.dataset.cartChange);
        if (cart[index]) cart[index].quantity = Math.max(0, Math.min(99, cart[index].quantity + Number(change.dataset.delta)));
        cart = cart.filter((item) => item.quantity > 0);
        persistCart(); renderCartPage();
      }
      if (remove) {
        cart.splice(Number(remove.dataset.cartRemove), 1);
        persistCart(); renderCartPage();
      }
    });
    document.addEventListener("click", (event) => {
      if (event.target.id !== "apply-coupon") return;
      const code = document.querySelector("#cart-coupon").value.trim().toUpperCase();
      const status = document.querySelector("#coupon-status");
      if (!["WELCOME", "STYLEU10"].includes(code)) {
        setStatus(status, "That demo code isn't recognized. Try WELCOME or STYLEU10.");
        return;
      }
      const saved = write(keys.coupon, code);
      setStatus(status, saved ? "Demo code applied." : "Code applied for this session; browser storage is unavailable.");
      renderCartPage();
      setStatus(document.querySelector("#coupon-status"), saved ? "Demo code applied." : "Code applied for this session; browser storage is unavailable.");
    });
    renderCartPage();
  }

  const wishlistGrid = document.querySelector("#wishlist-grid");
  if (wishlistGrid) {
    const items = getProducts().filter((product) => wishlist.includes(product.id));
    wishlistGrid.innerHTML = items.map(productCard).join("");
    document.querySelector("#wishlist-count").textContent = `${items.length} saved ${items.length === 1 ? "favorite" : "favorites"}`;
    document.querySelector("#wishlist-empty").hidden = items.length > 0;
  }

  const checkoutForm = document.querySelector("#checkout-form");
  if (checkoutForm) {
    const checkoutLines = document.querySelector("#checkout-lines");
    const subtotal = cart.reduce((sum, item) => {
      const product = productById(item.id);
      return sum + (product ? product.price * item.quantity : 0);
    }, 0);
    if (!cart.length) {
      checkoutForm.hidden = true;
      document.querySelector("#checkout-empty").hidden = false;
    } else {
      checkoutLines.innerHTML = cart.map((item) => {
        const product = productById(item.id);
        return product ? `<div class="checkout-line"><img src="${escapeHtml(product.image)}" alt=""><p>${escapeHtml(product.name)}<small>${item.quantity} × ${money(product.price)} · ${escapeHtml([item.size, item.color].filter(Boolean).join(" · ") || "Standard selection")}</small></p><strong>${money(product.price * item.quantity)}</strong></div>` : "";
      }).join("");
      const shippingSelect = checkoutForm.elements.shipping;
      const updateCheckoutTotal = () => {
        const baseShipping = shippingSelect.value === "express" ? 15 : (subtotal >= freeShippingThreshold() ? 0 : standardShippingRate());
        renderTotals(subtotal, baseShipping, document.querySelector("#checkout-totals"), shippingSelect.value === "express" ? "Express delivery" : "Standard delivery");
      };
      const couponForm = document.createElement("form");
      couponForm.className = "coupon-form";
      couponForm.innerHTML = `<label for="checkout-coupon">Promo code</label><div><input id="checkout-coupon" value="${escapeHtml(currentCoupon())}" placeholder="WELCOME or STYLEU10"><button class="button button-outline" type="submit">Apply</button></div><p class="form-status" aria-live="polite"></p>`;
      document.querySelector(".checkout-summary").append(couponForm);
      couponForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const code = couponForm.querySelector("input").value.trim().toUpperCase();
        if (!["WELCOME", "STYLEU10"].includes(code)) { setStatus(couponForm.querySelector(".form-status"), "Try the demo code WELCOME or STYLEU10."); return; }
        const saved = write(keys.coupon, code);
        setStatus(couponForm.querySelector(".form-status"), saved ? "Demo code applied." : "Code applied for this session; browser storage is unavailable.");
        updateCheckoutTotal();
      });
      shippingSelect.addEventListener("change", updateCheckoutTotal);
      updateCheckoutTotal();
    }
    checkoutForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const status = document.querySelector("#checkout-status");
      if (!checkoutForm.reportValidity()) { setStatus(status, "Complete the required contact and delivery fields."); return; }
      if (!cart.length) { setStatus(status, "Your bag is empty."); return; }
      const shippingValue = checkoutForm.elements.shipping.value;
      const baseShipping = shippingValue === "express" ? 15 : (subtotal >= freeShippingThreshold() ? 0 : standardShippingRate());
      const discount = couponDiscount(subtotal, baseShipping);
      const total = Math.max(0, subtotal + baseShipping - discount.amount);
      const orderNumber = `SU-${String(Date.now()).slice(-6)}`;
      const orders = read(keys.orders, []);
      const items = cart.map((item) => ({ ...item }));
      orders.unshift({ orderNumber, createdAt: new Date().toISOString(), items, total, status: "Processing" });
      const saved = write(keys.orders, orders);
      if (!saved) { setStatus(status, "The order couldn't be saved in this browser. Check storage availability and try again."); return; }
      cart = [];
      persistCart();
      checkoutForm.hidden = true;
      const confirmation = document.querySelector("#order-confirmation");
      confirmation.hidden = false;
      confirmation.innerHTML = `<p class="eyebrow">Demo order placed</p><h2>Thank you.</h2><p>Your demo order <strong>${escapeHtml(orderNumber)}</strong> has been saved in this browser.</p><p>No payment was processed and checkout details were not saved.</p><a class="button button-dark" href="orders.html">View order status</a> <a class="text-link" href="shop.html">Continue shopping</a>`;
      confirmation.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    });
  }

  const accountDemoForm = document.querySelector("#account-demo-form");
  if (accountDemoForm) {
    accountDemoForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const status = accountDemoForm.querySelector(".form-status");
      if (!accountDemoForm.reportValidity()) return;
      setStatus(status, "Demo only: authentication is not connected. Your password was not saved.");
      accountDemoForm.reset();
    });
    document.querySelector("[data-account-demo-reset]").addEventListener("click", () => {
      setStatus(accountDemoForm.querySelector(".form-status"), "Password reset requires a secure email service, not available in this demo.");
    });
  }
  const profileForm = document.querySelector("#profile-demo-form");
  if (profileForm) {
    const profile = read(keys.profile, {});
    profileForm.elements.displayName.value = profile.displayName || "";
    profileForm.elements.fit.value = profile.fit || "Regular";
    profileForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const saved = write(keys.profile, { displayName: profileForm.elements.displayName.value.trim(), fit: profileForm.elements.fit.value });
      setStatus(profileForm.querySelector(".form-status"), saved ? "Demo preferences saved in this browser." : "Preferences could not be saved in this browser.");
    });
  }

  const orderHistory = document.querySelector("#order-history");
  if (orderHistory) {
    const orders = read(keys.orders, []);
    document.querySelector("#orders-empty").hidden = orders.length > 0;
    if (orders.length) {
      const statuses = read(keys.adminOrders, {});
      orderHistory.innerHTML = `<div class="order-table-wrap"><table class="commerce-table"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>${orders.map((order) => `<tr><td>${escapeHtml(order.orderNumber)}</td><td>${new Date(order.createdAt).toLocaleDateString()}</td><td>${(order.items || []).reduce((sum, item) => sum + item.quantity, 0)}</td><td>${money(order.total)}</td><td><span class="order-status">${escapeHtml(statuses[order.orderNumber] || order.status)}</span></td></tr>`).join("")}</tbody></table></div>`;
    }
  }
  const trackingForm = document.querySelector("#tracking-form");
  if (trackingForm) trackingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const orderNumber = trackingForm.elements.orderNumber.value.trim().toUpperCase();
    const order = read(keys.orders, []).find((item) => item.orderNumber.toUpperCase() === orderNumber);
    const status = order ? read(keys.adminOrders, {})[order.orderNumber] || order.status : "";
    setStatus(document.querySelector("#tracking-status"), order ? `${order.orderNumber}: ${status}. This is local demo tracking only; no carrier data is connected.` : "No matching demo order. Live carrier tracking is not connected.");
  });

  const contactForm = document.querySelector("#contact-form");
  if (contactForm) contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const status = contactForm.querySelector(".form-status");
    if (!contactForm.reportValidity()) return;
    contactForm.reset();
    setStatus(status, "Thanks for your note. This demo does not send or store messages; connect a support service to enable delivery.");
  });

  const adminRoot = document.querySelector("#admin-view-content");
  if (adminRoot) {
    const sampleCustomers = [
      { name: "Jordan Lee", email: "jordan@example.test", orders: 4, joined: "2025-02-14" },
      { name: "Sam Rivera", email: "sam@example.test", orders: 2, joined: "2025-02-08" },
      { name: "Alex Morgan", email: "alex@example.test", orders: 1, joined: "2025-01-30" }
    ];
    const sampleReviews = [
      { product: "The Everyday Knit", customer: "Jordan L.", rating: 5, review: "Soft, comfortable, and easy to layer.", status: "Approved" },
      { product: "Weekend Overshirt", customer: "Sam R.", rating: 5, review: "A favorite for the weekend.", status: "Pending" },
      { product: "Easy Cotton Tee", customer: "Alex M.", rating: 4, review: "Good everyday fit.", status: "Pending" }
    ];
    const sampleReturns = [
      { request: "RT-2408", order: "SU-240821", reason: "Size exchange", status: "Requested" },
      { request: "RT-2411", order: "SU-240903", reason: "Changed mind", status: "Reviewing" }
    ];
    const sampleSubscribers = ["jordan@example.test", "sam@example.test", "alex@example.test"];
    const views = {
      overview: ["Overview", "A quick view of your sample storefront activity."],
      products: ["Products", "Review and edit demo product names, prices, and stock. Changes are saved only in this browser."],
      categories: ["Categories", "Organize sample catalog departments."],
      inventory: ["Inventory", "Adjust sample stock levels and identify low-stock items."],
      orders: ["Orders", "Review demo orders created in this browser and update their sample status."],
      customers: ["Customers", "Sample customer records for the admin interface preview."],
      coupons: ["Coupons", "Manage demo discount codes. No live checkout service is connected."],
      reviews: ["Reviews", "Moderate sample product reviews."],
      shipping: ["Shipping", "Review the example shipping methods and thresholds."],
      returns: ["Returns", "Review sample return requests and statuses."],
      subscribers: ["Subscribers", "Sample newsletter records only; the newsletter form does not collect addresses."],
      analytics: ["Analytics", "Illustrative store performance data for layout demonstration."],
      settings: ["Settings", "Adjust demo storefront preferences in this browser."]
    };
    const table = (headings, rows) => `<div class="admin-table-wrap"><table class="admin-table"><thead><tr>${headings.map((item) => `<th>${escapeHtml(item)}</th>`).join("")}</tr></thead><tbody>${rows || `<tr><td colspan="${headings.length}">No records yet.</td></tr>`}</tbody></table></div>`;
    const renderAdminView = (view) => {
      const [title, description] = views[view] || views.overview;
      let body = "";
      if (view === "overview") {
        const orders = read(keys.orders, []);
        body = `<div class="admin-kpis"><article class="admin-kpi"><span>Sample orders</span><strong>${124 + orders.length}</strong></article><article class="admin-kpi"><span>Demo gross sales</span><strong>$18,420</strong></article><article class="admin-kpi"><span>Products</span><strong>${getProducts().length}</strong></article><article class="admin-kpi"><span>Low stock</span><strong>${getProducts().filter((item) => stockFor(item) > 0 && stockFor(item) <= 8).length}</strong></article></div><section class="admin-panel"><h2>Sales overview</h2><p>Illustrative weekly totals — not live analytics.</p><div class="admin-bar-chart">${[44, 66, 51, 82, 59, 96, 73].map((height, index) => `<div class="admin-bar"><span style="height:${height}%"></span><small>${["M", "T", "W", "T", "F", "S", "S"][index]}</small></div>`).join("")}</div></section><section class="admin-panel"><h2>Recent orders</h2>${renderAdminOrders(true)}</section>`;
      } else if (view === "products") {
        const products = getProducts();
        const rows = products.map((item) => `<tr><td>${escapeHtml(item.name)}</td><td>${escapeHtml(item.category)}</td><td><label class="visually-hidden" for="price-${escapeHtml(item.id)}">Price for ${escapeHtml(item.name)}</label><input id="price-${escapeHtml(item.id)}" data-admin-product-price="${escapeHtml(item.id)}" type="number" min="0" step=".01" value="${Number(item.price).toFixed(2)}"></td><td>${stockFor(item)}</td><td><button class="admin-action" type="button" data-save-product="${escapeHtml(item.id)}">Save</button></td></tr>`).join("");
        body = `<section class="admin-panel"><h2>Catalog</h2><form class="admin-inline-form" id="admin-add-product"><input name="name" placeholder="Product name" aria-label="Product name" required><input name="price" type="number" min="1" step=".01" placeholder="Price" aria-label="Price" required><select name="category" aria-label="Category"><option>Tops</option><option>Outerwear</option><option>Knitwear</option><option>Bottoms</option><option>Accessories</option></select><button class="button button-dark" type="submit">Add sample product</button></form><p class="admin-notice">Images, sizing, color, and ratings for new entries use a generic sample product record.</p>${table(["Product", "Category", "Price ($)", "Stock", "Actions"], rows)}</section>`;
      } else if (view === "categories") {
        const categories = [...new Set([...getProducts().map((item) => item.category), ...read(keys.categories, [])])];
        body = `<section class="admin-panel"><h2>Departments</h2><form class="admin-inline-form" id="admin-add-category"><input name="category" placeholder="New category name" required><button class="button button-dark" type="submit">Add category</button></form>${table(["Category", "Products", "Status"], categories.map((category) => `<tr><td>${escapeHtml(category)}</td><td>${getProducts().filter((item) => item.category === category).length}</td><td>Active demo category</td></tr>`).join(""))}</section>`;
      } else if (view === "inventory") {
        const rows = getProducts().map((item) => `<tr><td>${escapeHtml(item.name)}</td><td>${escapeHtml(item.category)}</td><td><strong>${stockFor(item)}</strong></td><td>${stockFor(item) <= 8 ? '<span class="order-status">Low stock</span>' : '<span class="order-status">In stock</span>'}</td><td><button class="admin-action" data-stock-change="${escapeHtml(item.id)}" data-delta="-1" type="button" aria-label="Reduce ${escapeHtml(item.name)} stock">−</button> <button class="admin-action" data-stock-change="${escapeHtml(item.id)}" data-delta="1" type="button" aria-label="Increase ${escapeHtml(item.name)} stock">+</button></td></tr>`).join("");
        body = `<section class="admin-panel"><h2>Stock levels</h2>${table(["Product", "Category", "Units", "Status", "Adjust"], rows)}</section>`;
      } else if (view === "orders") {
        body = `<section class="admin-panel"><h2>Order queue</h2>${renderAdminOrders(false)}</section>`;
      } else if (view === "customers") {
        body = `<section class="admin-panel"><h2>Sample customers</h2>${table(["Name", "Email", "Orders", "Joined"], sampleCustomers.map((item) => `<tr><td>${escapeHtml(item.name)}</td><td>${escapeHtml(item.email)}</td><td>${item.orders}</td><td>${escapeHtml(item.joined)}</td></tr>`).join(""))}<p class="admin-notice">These fictional .test records are not real customer data.</p></section>`;
      } else if (view === "coupons") {
        const coupons = [...[{ code: "WELCOME", details: "Complimentary standard shipping", active: true }, { code: "STYLEU10", details: "10% off subtotal", active: true }], ...read(keys.adminCoupons, [])];
        body = `<section class="admin-panel"><h2>Demo coupon codes</h2><form class="admin-inline-form" id="admin-add-coupon"><input name="code" placeholder="Code" required><input name="details" placeholder="Offer details" required><button class="button button-dark" type="submit">Add code</button></form>${table(["Code", "Offer", "Status"], coupons.map((item) => `<tr><td>${escapeHtml(item.code)}</td><td>${escapeHtml(item.details)}</td><td>${item.active === false ? "Inactive" : "Active"}</td></tr>`).join(""))}</section>`;
      } else if (view === "reviews") {
        const rows = sampleReviews.map((item, index) => `<tr><td>${escapeHtml(item.product)}</td><td>${escapeHtml(item.customer)}</td><td>${item.rating} / 5</td><td>${escapeHtml(item.review)}</td><td><span class="order-status">${escapeHtml(item.status)}</span></td><td><button class="admin-action" data-review-toggle="${index}" type="button">Toggle status</button></td></tr>`).join("");
        body = `<section class="admin-panel"><h2>Sample review moderation</h2>${table(["Product", "Customer", "Rating", "Review", "Status", "Action"], rows)}</section>`;
      } else if (view === "shipping") {
        body = `<section class="admin-panel"><h2>Delivery options</h2>${table(["Method", "Sample price", "Estimated time", "Availability"], `<tr><td>Standard</td><td>$6 or complimentary over $100</td><td>3–7 business days</td><td>Demo enabled</td></tr><tr><td>Express</td><td>$15</td><td>1–3 business days</td><td>Demo enabled</td></tr>`) }<p class="admin-notice">Configure real zones, rates, carriers, and service promises before launch.</p></section>`;
      } else if (view === "returns") {
        body = `<section class="admin-panel"><h2>Sample return requests</h2>${table(["Request", "Order", "Reason", "Status"], sampleReturns.map((item) => `<tr><td>${escapeHtml(item.request)}</td><td>${escapeHtml(item.order)}</td><td>${escapeHtml(item.reason)}</td><td>${escapeHtml(item.status)}</td></tr>`).join(""))}</section>`;
      } else if (view === "subscribers") {
        body = `<section class="admin-panel"><h2>Sample subscriber list</h2>${table(["Email", "Source", "Status"], sampleSubscribers.map((email) => `<tr><td>${escapeHtml(email)}</td><td>Sample record</td><td>Demo only</td></tr>`).join(""))}<p class="admin-notice">The storefront newsletter form does not save or submit addresses.</p></section>`;
      } else if (view === "analytics") {
        body = `<div class="admin-kpis"><article class="admin-kpi"><span>Conversion rate</span><strong>2.8%</strong></article><article class="admin-kpi"><span>Average order</span><strong>$112</strong></article><article class="admin-kpi"><span>Returning customers</span><strong>34%</strong></article><article class="admin-kpi"><span>Top category</span><strong>Knitwear</strong></article></div><section class="admin-panel"><h2>Weekly visits (sample)</h2><div class="admin-bar-chart">${[35, 57, 48, 77, 62, 92, 70].map((height, index) => `<div class="admin-bar"><span style="height:${height}%"></span><small>${["M", "T", "W", "T", "F", "S", "S"][index]}</small></div>`).join("")}</div></section><p class="admin-notice">All analytics are illustrative, not connected to visitors or real transactions.</p>`;
      } else if (view === "settings") {
        const settings = read("styleu-admin-settings", { threshold: 100, delivery: "6" });
        body = `<section class="admin-panel"><h2>Store preferences</h2><form class="admin-inline-form" id="admin-settings-form"><label>Free shipping threshold ($)<input name="threshold" type="number" min="0" value="${Number(settings.threshold)}"></label><label>Standard delivery ($)<input name="delivery" type="number" min="0" step=".01" value="${Number(settings.delivery)}"></label><button class="button button-dark" type="submit">Save demo settings</button></form><p class="form-status" id="admin-settings-status" aria-live="polite"></p><p class="admin-notice">Authentication, payment configuration, tax, email, and integrations require secure server-side configuration.</p></section>`;
      }
      adminRoot.innerHTML = `<div class="admin-view-heading"><div><p class="eyebrow">StyleU studio · sample data</p><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></div></div>${body}`;
      bindAdminForms(view);
    };
    function renderAdminOrders(compact) {
      const storedOrders = read(keys.orders, []);
      const statuses = read(keys.adminOrders, {});
      const samples = [{ orderNumber: "SU-240903", createdAt: "2025-02-22T11:00:00Z", total: 218, status: "Shipped" }, { orderNumber: "SU-240821", createdAt: "2025-02-21T09:00:00Z", total: 142, status: "Processing" }];
      const all = [...storedOrders, ...samples].map((order) => ({ ...order, status: statuses[order.orderNumber] || order.status }));
      const rows = all.slice(0, compact ? 4 : 30).map((order) => `<tr><td>${escapeHtml(order.orderNumber)}</td><td>${new Date(order.createdAt).toLocaleDateString()}</td><td>${money(order.total)}</td><td><span class="order-status">${escapeHtml(order.status)}</span></td>${compact ? "" : `<td><select data-order-status="${escapeHtml(order.orderNumber)}" aria-label="Status for ${escapeHtml(order.orderNumber)}"><option ${order.status === "Processing" ? "selected" : ""}>Processing</option><option ${order.status === "Packed" ? "selected" : ""}>Packed</option><option ${order.status === "Shipped" ? "selected" : ""}>Shipped</option><option ${order.status === "Delivered" ? "selected" : ""}>Delivered</option></select></td>`}</tr>`).join("");
      return table(["Order", "Date", "Total", "Status", ...(compact ? [] : ["Update"])], rows || "");
    }
    function bindAdminForms(view) {
      const addProduct = document.querySelector("#admin-add-product");
      if (addProduct) addProduct.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!addProduct.reportValidity()) return;
        const data = new FormData(addProduct);
        const name = String(data.get("name")).trim();
        const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        if (!id || getProducts().some((item) => item.id === id)) { window.alert("Enter a unique product name."); return; }
        const extras = read("styleu-admin-extra-products", []);
        extras.push({ id, name, price: Number(data.get("price")), category: String(data.get("category")), image: baseProducts[0].image, alt: `${name} sample product image`, label: "Admin demo", sizes: ["S", "M", "L"], colors: ["Black", "Ivory"], rating: 5, reviews: 0, inventory: 0, description: "Sample product added in the admin demo.", created: Date.now(), popular: 0 });
        if (write("styleu-admin-extra-products", extras)) renderAdminView(view);
      });
      document.querySelectorAll("[data-save-product]").forEach((button) => button.addEventListener("click", () => {
        const id = button.dataset.saveProduct;
        const priceInput = document.querySelector(`[data-admin-product-price="${id}"]`);
        if (!priceInput || Number(priceInput.value) < 0) return;
        const overrides = read(keys.products, {});
        const product = productById(id);
        overrides[id] = { ...(overrides[id] || {}), price: Number(priceInput.value) };
        const saved = write(keys.products, overrides);
        button.textContent = saved ? "Saved" : "Error";
        if (product && !saved) window.alert("Product change could not be saved in this browser.");
      }));
      document.querySelectorAll("[data-stock-change]").forEach((button) => button.addEventListener("click", () => {
        const id = button.dataset.stockChange;
        const product = productById(id);
        if (!product) return;
        const inventory = getInventory();
        inventory[id] = Math.max(0, stockFor(product) + Number(button.dataset.delta));
        const saved = write(keys.inventory, inventory);
        if (!saved) window.alert("Stock change could not be saved in this browser.");
        renderAdminView(view);
      }));
      const addCategory = document.querySelector("#admin-add-category");
      if (addCategory) addCategory.addEventListener("submit", (event) => {
        event.preventDefault();
        const name = addCategory.elements.category.value.trim();
        if (!name) return;
        const categories = read(keys.categories, []);
        if (!categories.includes(name)) categories.push(name);
        if (write(keys.categories, categories)) renderAdminView(view);
      });
      const addCoupon = document.querySelector("#admin-add-coupon");
      if (addCoupon) addCoupon.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!addCoupon.reportValidity()) return;
        const data = new FormData(addCoupon);
        const coupons = read(keys.adminCoupons, []);
        coupons.push({ code: String(data.get("code")).trim().toUpperCase(), details: String(data.get("details")).trim(), active: true });
        if (write(keys.adminCoupons, coupons)) renderAdminView(view);
      });
      document.querySelectorAll("[data-order-status]").forEach((select) => select.addEventListener("change", () => {
        const statuses = read(keys.adminOrders, {});
        statuses[select.dataset.orderStatus] = select.value;
        if (!write(keys.adminOrders, statuses)) window.alert("Order status could not be saved in this browser.");
      }));
      document.querySelectorAll("[data-review-toggle]").forEach((button) => button.addEventListener("click", () => {
        const index = Number(button.dataset.reviewToggle);
        sampleReviews[index].status = sampleReviews[index].status === "Approved" ? "Pending" : "Approved";
        renderAdminView(view);
      }));
      const settingsForm = document.querySelector("#admin-settings-form");
      if (settingsForm) settingsForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const saved = write("styleu-admin-settings", { threshold: Number(settingsForm.elements.threshold.value), delivery: Number(settingsForm.elements.delivery.value) });
        setStatus(document.querySelector("#admin-settings-status"), saved ? "Demo settings saved." : "Settings could not be saved in this browser.");
      });
    }
    document.querySelectorAll("[data-admin-view]").forEach((button) => button.addEventListener("click", () => {
      document.querySelectorAll("[data-admin-view]").forEach((item) => item.classList.toggle("is-selected", item === button));
      renderAdminView(button.dataset.adminView);
      adminRoot.focus({ preventScroll: true });
    }));
    renderAdminView("overview");
  }
})();
