"use client";

import { useMemo, useState } from "react";
import { menuCategories, menuItems, type MenuItem, type PortionOption } from "./menu-data";
import { restaurantConfig as restaurant } from "./restaurant-config";
import "./phase3.css";
import "./final-demo.css";
import "./wakeez-brand.css";
import "./wakeez-mobile-app.css";

type CartItem = {
  key: string;
  itemId: string;
  name: string;
  image: string;
  portion: string;
  unitPrice: number;
  quantity: number;
};

type CustomerDetails = {
  name: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  notes: string;
  fulfilment: "Delivery" | "Pickup";
};

function money(value: number) {
  return new Intl.NumberFormat(restaurant.locale, {
    style: "currency",
    currency: restaurant.currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function createOrderReference() {
  const stamp = Date.now().toString().slice(-6);
  return `TB-${stamp}`;
}

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedPortion, setSelectedPortion] = useState<PortionOption | null>(null);
  const [portionQuantity, setPortionQuantity] = useState(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [attemptedCheckout, setAttemptedCheckout] = useState(false);
  const [attemptedPayment, setAttemptedPayment] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  const defaultFulfilment: CustomerDetails["fulfilment"] =
    restaurant.deliveryEnabled ? "Delivery" : "Pickup";

  const [customer, setCustomer] = useState<CustomerDetails>({
    name: "",
    phone: "",
    email: "",
    address: "",
    landmark: "",
    notes: "",
    fulfilment: defaultFulfilment,
  });

  const visibleItems = useMemo(() => {
    const categoryItems =
      activeCategory === "All"
        ? menuItems
        : menuItems.filter((item) => item.category === activeCategory);

    const query = searchQuery.trim().toLowerCase();

    if (!query) return categoryItems;

    return categoryItems.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
    );
  }, [activeCategory, searchQuery]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const deliveryFee =
    customer.fulfilment === "Delivery" && restaurant.deliveryEnabled && cart.length
      ? restaurant.deliveryFee
      : 0;

  const total = subtotal + deliveryFee;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const phoneDigits = customer.phone.replace(/\D/g, "");

  const fieldErrors = {
    name: customer.name.trim().length < 2,
    phone: phoneDigits.length < 7,
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim()),
    address:
      customer.fulfilment === "Delivery" &&
      restaurant.deliveryEnabled &&
      customer.address.trim().length < 5,
    minimumOrder:
      restaurant.minimumOrder > 0 && subtotal < restaurant.minimumOrder,
  };

  const baseCheckoutValid =
    cart.length > 0 &&
    !fieldErrors.name &&
    !fieldErrors.phone &&
    !fieldErrors.address &&
    !fieldErrors.minimumOrder;

  const paymentCheckoutValid = baseCheckoutValid && !fieldErrors.email;

  function openPortionModal(item: MenuItem) {
    if (item.soldOut) return;
    setSelectedItem(item);
    setSelectedPortion(item.portions[0]);
    setPortionQuantity(1);
  }

  function addToCart() {
    if (!selectedItem || !selectedPortion || selectedItem.soldOut) return;

    const key = `${selectedItem.id}-${selectedPortion.label}`;

    setCart((current) => {
      const existing = current.find((item) => item.key === key);

      if (existing) {
        return current.map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(20, item.quantity + portionQuantity) }
            : item
        );
      }

      return [
        ...current,
        {
          key,
          itemId: selectedItem.id,
          name: selectedItem.name,
          image: selectedItem.image,
          portion: selectedPortion.label,
          unitPrice: selectedPortion.price,
          quantity: portionQuantity,
        },
      ];
    });

    setSelectedItem(null);
    setSelectedPortion(null);
    setCartOpen(true);
  }

  function updateCartQuantity(key: string, amount: number) {
    setCart((current) =>
      current
        .map((item) =>
          item.key === key
            ? {
                ...item,
                quantity: Math.min(20, Math.max(0, item.quantity + amount)),
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeCartItem(key: string) {
    setCart((current) => current.filter((item) => item.key !== key));
  }

  function buildWhatsAppMessage(orderReference: string) {
    const itemLines = cart.map(
      (item) =>
        `- ${item.name} — ${item.portion} x ${item.quantity} = ${money(
          item.unitPrice * item.quantity
        )}`
    );

    return [
      `NEW FOOD ORDER — ${restaurant.name}`,
      `Order Ref: ${orderReference}`,
      "",
      `Customer: ${customer.name.trim()}`,
      `Phone: ${customer.phone.trim()}`,
      `Order Type: ${customer.fulfilment}`,
      customer.fulfilment === "Delivery"
        ? `Delivery Address: ${customer.address.trim()}`
        : "Pickup: Customer will collect from the restaurant",
      customer.landmark.trim() ? `Landmark: ${customer.landmark.trim()}` : "",
      "",
      "ORDER DETAILS",
      ...itemLines,
      "",
      `Subtotal: ${money(subtotal)}`,
      deliveryFee > 0 ? `Delivery Fee: ${money(deliveryFee)}` : "",
      `TOTAL: ${money(total)}`,
      customer.notes.trim() ? `Customer Note: ${customer.notes.trim()}` : "",
      "",
      "Please confirm availability and the order. Thank you.",
    ]
      .filter(Boolean)
      .join("\n");
  }

  function sendToWhatsApp() {
    setAttemptedCheckout(true);
    if (!baseCheckoutValid) return;

    const orderReference = createOrderReference();
    const message = buildWhatsAppMessage(orderReference);
    const url = `https://wa.me/${restaurant.whatsappNumber}?text=${encodeURIComponent(
      message
    )}`;

    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function startPaystackPayment() {
    setAttemptedCheckout(true);
    setAttemptedPayment(true);
    setPaymentError("");

    if (!paymentCheckoutValid || paymentBusy) return;

    setPaymentBusy(true);

    try {
      const response = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer,
          cart: cart.map((item) => ({
            itemId: item.itemId,
            portion: item.portion,
            quantity: item.quantity,
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.authorizationUrl) {
        throw new Error(result.error || "Unable to start payment.");
      }

      window.location.href = result.authorizationUrl;
    } catch (error) {
      setPaymentError(
        error instanceof Error ? error.message : "Unable to start payment."
      );
      setPaymentBusy(false);
    }
  }

  const availableFulfilmentTypes: CustomerDetails["fulfilment"][] = [];
  if (restaurant.deliveryEnabled) availableFulfilmentTypes.push("Delivery");
  if (restaurant.pickupEnabled) availableFulfilmentTypes.push("Pickup");

  return (
    <main>
      <div className="demo-banner">INTERACTIVE RESTAURANT ORDERING DEMO <span>Menu · Portions · WhatsApp · Online Payment</span></div>
      <header className="site-header">
        <a href="#home" className="brand" aria-label={`${restaurant.name} home`}>
          <img className="brand-logo" src="/images/wakeez/wakeez-round-logo.png" alt="Wakeez Cuisine logo" />
          <span>
            <strong>{restaurant.name}</strong>
            <small>{restaurant.tagline}</small>
          </span>
        </a>

        <nav aria-label="Primary navigation">
          <a href="#home">Home</a>
          <a href="#menu">Menu</a>
          <a href="#about">About Us</a>
          <a href="#reviews">Reviews</a>
          <a href="#contact">Contact</a>
        </nav>

        <div className="header-actions">
          <a className="phone-pill" href={`tel:${restaurant.phoneTel}`}>
            ☏ {restaurant.phoneDisplay}
          </a>
          <button
            className="cart-button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open cart with ${cartCount} item${cartCount === 1 ? "" : "s"}`}
          >
            🛒
            {cartCount > 0 && <span>{cartCount}</span>}
          </button>
        </div>
      </header>

      <section id="home" className="hero">
        <div className="hero-overlay" />
        <div className="hero-inner">
          <div className="eyebrow">{restaurant.hero.eyebrow}</div>
          <h1>
            {restaurant.hero.title}
            <span>{restaurant.hero.highlightedTitle}</span>
          </h1>
          <p>{restaurant.hero.subtitle}</p>

          <div className="hero-actions">
            <a className="primary-button" href="#menu">
              Order Now <span>→</span>
            </a>
            <a
              className="ghost-button"
              href={`https://wa.me/${restaurant.whatsappNumber}`}
              target="_blank"
              rel="noreferrer"
            >
              ◉ Chat on WhatsApp
            </a>
          </div>

          <div className="mobile-hero-actions">
            <a
              className="mobile-whatsapp-cta"
              href={`https://wa.me/${restaurant.whatsappNumber}`}
              target="_blank"
              rel="noreferrer"
            >
              Order on WhatsApp
            </a>
            <a className="mobile-pay-cta" href="#menu">
              Order & Pay Online
            </a>
          </div>

          <div className="hero-features">
            <article>
              <b>⚡</b>
              <div>
                <strong>Fast Ordering</strong>
                <small>No long back-and-forth chat</small>
              </div>
            </article>
            <article>
              <b>✦</b>
              <div>
                <strong>Flexible Portions</strong>
                <small>Portion, piece, bowl, wrap & size</small>
              </div>
            </article>
            <article>
              <b>✓</b>
              <div>
                <strong>Secure Payment</strong>
                <small>Pay online or order on WhatsApp</small>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="menu" className="menu-section">
        <div className="section-heading">
          <span>OUR MENU</span>
          <h2>What would you like to order?</h2>
          <p>Choose your meal, select how you want it served, and we’ll handle the rest.</p>
        </div>

        <div className="mobile-menu-tools">
          <input
            className="mobile-search-box"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search for meals... e.g. Jollof, Egusi"
            aria-label="Search menu"
          />
        </div>

        <div className="category-row" aria-label="Menu categories">
          {menuCategories.map((category) => (
            <button
              key={category}
              className={activeCategory === category ? "active" : ""}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="mobile-section-title">
          <div>
            <strong>Popular Picks</strong>
            <span>Choose your favourite meal</span>
          </div>
          <span>{visibleItems.length} meals</span>
        </div>

        <div className="menu-grid">
          {visibleItems.map((item) => {
            const fromPrice = Math.min(...item.portions.map((portion) => portion.price));

            return (
              <article
                className={`food-card ${item.soldOut ? "sold-out-card" : ""}`}
                key={item.id}
              >
                <div className="food-image-wrap">
                  {item.featured && !item.soldOut && <span className="badge">Popular</span>}
                  {item.soldOut && <span className="sold-out-badge">Sold Out</span>}
                  <img src={item.image} alt={item.name} loading="lazy" />
                </div>

                <div className="food-card-body">
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <div className="price-line">
                    <small>From</small>
                    <strong>{money(fromPrice)}</strong>
                  </div>

                  <button
                    onClick={() => openPortionModal(item)}
                    disabled={item.soldOut}
                  >
                    {item.soldOut ? "Currently Unavailable" : "Choose Portion"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section id="about" className="trust-section">
        <div>
          <span className="mini-label">WHY {restaurant.name.toUpperCase()}</span>
          <h2>A simpler way to order exactly what you want.</h2>
          <p>
            Browse the menu, choose the exact portion or size, review your total,
            enter your details and either pay securely online or send your order
            directly to the restaurant on WhatsApp.
          </p>
        </div>

        <div className="trust-cards">
          <article>
            <b>01</b>
            <h3>Freshly Prepared</h3>
            <p>Your meal is prepared after your order is received.</p>
          </article>
          <article>
            <b>02</b>
            <h3>Choose Your Portion</h3>
            <p>Order by portion, piece, wrap, bowl, bottle or size.</p>
          </article>
          <article>
            <b>03</b>
            <h3>Two Ways to Order</h3>
            <p>Pay online with Paystack or complete your order on WhatsApp.</p>
          </article>
        </div>
      </section>

      <section id="reviews" className="reviews-section">
        <div className="section-heading centered">
          <span>CUSTOMER LOVE</span>
          <h2>Good food brings people back.</h2>
        </div>

        <div className="review-grid">
          <blockquote>
            <div>★★★★★</div>
            “The ordering process was simple and my food arrived hot.”
            <footer>— Amara K.</footer>
          </blockquote>
          <blockquote>
            <div>★★★★★</div>
            “I liked that I could choose my exact portions before sending the order.”
            <footer>— Daniel O.</footer>
          </blockquote>
          <blockquote>
            <div>★★★★★</div>
            “Everything went straight to WhatsApp. No long back-and-forth chat.”
            <footer>— Tolani A.</footer>
          </blockquote>
        </div>
      </section>

      <footer id="contact" className="site-footer">
        <div className="footer-brand">
          <a href="#home" className="brand">
            <img className="brand-logo" src="/images/wakeez/wakeez-round-logo.png" alt="Wakeez Cuisine logo" />
            <span>
              <strong>{restaurant.name}</strong>
              <small>{restaurant.tagline}</small>
            </span>
          </a>
          <p>{restaurant.description}</p>
        </div>

        <div>
          <h4>Quick Links</h4>
          <a href="#home">Home</a>
          <a href="#menu">Menu</a>
          <a href="#about">About</a>
        </div>

        <div>
          <h4>Contact</h4>
          <p>{restaurant.phoneDisplay}</p>
          {restaurant.email && <p>{restaurant.email}</p>}
          {restaurant.address && <p>{restaurant.address}</p>}
        </div>

        <div>
          <h4>Opening Hours</h4>
          {restaurant.openingHours.map((line) => <p key={line}>{line}</p>)}
        </div>
      </footer>

      <button
        className="floating-whatsapp"
        onClick={() =>
          window.open(
            `https://wa.me/${restaurant.whatsappNumber}`,
            "_blank",
            "noopener,noreferrer"
          )
        }
        aria-label="Chat on WhatsApp"
      >
        ◉
      </button>

      {selectedItem && selectedPortion && (
        <div className="modal-backdrop" onMouseDown={() => setSelectedItem(null)}>
          <div className="portion-modal" onMouseDown={(event) => event.stopPropagation()}>
            <button
              className="close-button"
              onClick={() => setSelectedItem(null)}
              aria-label="Close portion selector"
            >
              ×
            </button>

            <img src={selectedItem.image} alt={selectedItem.name} />

            <div className="portion-content">
              <span className="mini-label">{selectedItem.category}</span>
              <h2>{selectedItem.name}</h2>
              <p>{selectedItem.description}</p>

              <label>Select Portion</label>
              <div className="portion-options">
                {selectedItem.portions.map((portion) => (
                  <button
                    key={portion.label}
                    className={selectedPortion.label === portion.label ? "selected" : ""}
                    onClick={() => setSelectedPortion(portion)}
                  >
                    <span>{portion.label}</span>
                    <strong>{money(portion.price)}</strong>
                  </button>
                ))}
              </div>

              <div className="modal-bottom">
                <div className="quantity-box">
                  <button
                    onClick={() =>
                      setPortionQuantity((quantity) => Math.max(1, quantity - 1))
                    }
                  >
                    −
                  </button>
                  <span>{portionQuantity}</span>
                  <button
                    onClick={() =>
                      setPortionQuantity((quantity) => Math.min(20, quantity + 1))
                    }
                  >
                    +
                  </button>
                </div>

                <button className="primary-button grow" onClick={addToCart}>
                  Add to Cart — {money(selectedPortion.price * portionQuantity)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {cartOpen && (
        <>
          <div className="drawer-backdrop" onClick={() => setCartOpen(false)} />

          <aside className="cart-drawer" aria-label="Your order">
            <div className="drawer-header">
              <div>
                <span className="mini-label">YOUR ORDER</span>
                <h2>Cart</h2>
              </div>
              <button
                className="close-button static"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
              >
                ×
              </button>
            </div>

            <div className="cart-content">
              {!cart.length ? (
                <div className="empty-cart">
                  <span>🛒</span>
                  <h3>Your cart is empty</h3>
                  <p>Add a meal from the menu to begin your order.</p>
                  <button className="primary-button" onClick={() => setCartOpen(false)}>
                    Browse Menu
                  </button>
                </div>
              ) : (
                <>
                  <div className="cart-items">
                    {cart.map((item) => (
                      <article className="cart-item" key={item.key}>
                        <img src={item.image} alt="" />
                        <div className="cart-item-info">
                          <h4>{item.name}</h4>
                          <p>{item.portion}</p>
                          <strong>{money(item.unitPrice)}</strong>
                          <button
                            className="remove-item"
                            onClick={() => removeCartItem(item.key)}
                          >
                            Remove
                          </button>
                        </div>

                        <div className="cart-quantity">
                          <button onClick={() => updateCartQuantity(item.key, -1)}>−</button>
                          <span>{item.quantity}</span>
                          <button onClick={() => updateCartQuantity(item.key, 1)}>+</button>
                        </div>
                      </article>
                    ))}
                  </div>

                  <div className="customer-form">
                    <h3>Customer details</h3>

                    {availableFulfilmentTypes.length > 1 && (
                      <div className="toggle-row">
                        {availableFulfilmentTypes.map((type) => (
                          <button
                            key={type}
                            className={customer.fulfilment === type ? "active" : ""}
                            onClick={() => setCustomer({ ...customer, fulfilment: type })}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="field-wrap">
                      <input
                        className={attemptedCheckout && fieldErrors.name ? "input-error" : ""}
                        placeholder="Full name"
                        value={customer.name}
                        onChange={(event) =>
                          setCustomer({ ...customer, name: event.target.value })
                        }
                      />
                      {attemptedCheckout && fieldErrors.name && (
                        <small className="error-text">Enter your full name.</small>
                      )}
                    </div>

                    <div className="field-wrap">
                      <input
                        className={attemptedCheckout && fieldErrors.phone ? "input-error" : ""}
                        placeholder="Phone number"
                        inputMode="tel"
                        value={customer.phone}
                        onChange={(event) =>
                          setCustomer({ ...customer, phone: event.target.value })
                        }
                      />
                      {attemptedCheckout && fieldErrors.phone && (
                        <small className="error-text">Enter a valid phone number.</small>
                      )}
                    </div>

                    <div className="field-wrap">
                      <input
                        className={
                          attemptedPayment && fieldErrors.email ? "input-error" : ""
                        }
                        placeholder="Email address (required for online payment)"
                        type="email"
                        value={customer.email}
                        onChange={(event) =>
                          setCustomer({ ...customer, email: event.target.value })
                        }
                      />
                      {attemptedPayment && fieldErrors.email && (
                        <small className="error-text">
                          Enter a valid email address to pay online.
                        </small>
                      )}
                    </div>

                    {customer.fulfilment === "Delivery" && restaurant.deliveryEnabled && (
                      <>
                        <div className="field-wrap">
                          <textarea
                            className={
                              attemptedCheckout && fieldErrors.address ? "input-error" : ""
                            }
                            placeholder="Delivery address"
                            value={customer.address}
                            onChange={(event) =>
                              setCustomer({ ...customer, address: event.target.value })
                            }
                          />
                          {attemptedCheckout && fieldErrors.address && (
                            <small className="error-text">
                              Enter the delivery address.
                            </small>
                          )}
                        </div>

                        <input
                          placeholder="Landmark (optional)"
                          value={customer.landmark}
                          onChange={(event) =>
                            setCustomer({ ...customer, landmark: event.target.value })
                          }
                        />
                      </>
                    )}

                    <textarea
                      placeholder="Order note (optional)"
                      value={customer.notes}
                      onChange={(event) =>
                        setCustomer({ ...customer, notes: event.target.value })
                      }
                    />
                  </div>

                  <div className="totals">
                    <p><span>Subtotal</span><strong>{money(subtotal)}</strong></p>
                    {deliveryFee > 0 && (
                      <p><span>Delivery</span><strong>{money(deliveryFee)}</strong></p>
                    )}
                    <p className="grand-total">
                      <span>Total</span>
                      <strong>{money(total)}</strong>
                    </p>
                  </div>

                  {attemptedCheckout && fieldErrors.minimumOrder && (
                    <div className="checkout-warning">
                      Minimum order is {money(restaurant.minimumOrder)}.
                    </div>
                  )}

                  {paymentError && (
                    <div className="payment-error-box">{paymentError}</div>
                  )}

                  <div className="checkout-actions">
                    <button
                      className="pay-online-button"
                      onClick={startPaystackPayment}
                      disabled={paymentBusy}
                    >
                      {paymentBusy ? "Starting secure payment..." : `Pay Online — ${money(total)}`}
                    </button>

                    <button className="whatsapp-order" onClick={sendToWhatsApp}>
                      ◉ Order on WhatsApp
                    </button>
                  </div>

                  <div className="payment-security-note">
                    <span>🔒</span>
                    <p>
                      Online payment is initialized and verified on the server.
                      Your Paystack secret key is never exposed in the browser.
                    </p>
                  </div>
                </>
              )}
            </div>
          </aside>
        </>
      )}
    
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <a className="mobile-nav-home" href="#home">
          <b>⌂</b>
          <span>Home</span>
        </a>
        <a href="#menu">
          <b>♨</b>
          <span>Menu</span>
        </a>
        <button className="mobile-nav-cart" onClick={() => setCartOpen(true)}>
          <b>🛒</b>
          {cartCount > 0 && <i className="mobile-nav-count">{cartCount}</i>}
          <span>Cart</span>
        </button>
        <a
          href={`https://wa.me/${restaurant.whatsappNumber}`}
          target="_blank"
          rel="noreferrer"
        >
          <b>◉</b>
          <span>WhatsApp</span>
        </a>
      </nav>

      </main>
  );
}
