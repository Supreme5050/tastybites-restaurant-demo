"use client";

import { useMemo, useState } from "react";

type Portion = {
  label: string;
  price: number;
};

type MenuItem = {
  id: number;
  name: string;
  category: string;
  description: string;
  image: string;
  portions: Portion[];
  badge?: string;
};

type CartItem = {
  key: string;
  itemId: number;
  name: string;
  image: string;
  portion: string;
  unitPrice: number;
  quantity: number;
};

const WHATSAPP_NUMBER = "2348000000000"; // Replace with the restaurant owner's WhatsApp number.

const categories = ["All", "Rice Dishes", "Swallow", "Soups", "Protein", "Sides", "Drinks"];

const menuItems: MenuItem[] = [
  {
    id: 1,
    name: "Smoky Jollof Rice",
    category: "Rice Dishes",
    description: "Party-style jollof rice cooked in rich tomato sauce and aromatic spices.",
    image: "https://image.okayafrica.com/?imageId=220062&width=1200",
    portions: [
      { label: "1 Portion", price: 2500 },
      { label: "2 Portions", price: 5000 },
      { label: "3 Portions", price: 7500 },
      { label: "4 Portions", price: 10000 },
    ],
    badge: "Best seller",
  },
  {
    id: 2,
    name: "Fried Rice",
    category: "Rice Dishes",
    description: "Colourful fried rice tossed with vegetables, herbs and savoury seasoning.",
    image: "https://wazobiaafricankitchen.com/wp-content/uploads/1606016.jpg",
    portions: [
      { label: "1 Portion", price: 2500 },
      { label: "2 Portions", price: 5000 },
      { label: "Family Bowl", price: 10500 },
    ],
  },
  {
    id: 3,
    name: "Egusi Soup",
    category: "Soups",
    description: "Rich melon-seed soup prepared with greens, peppers and assorted seasoning.",
    image: "https://alaowerri.com/images/egusi-soup.jpg",
    portions: [
      { label: "Small Bowl", price: 3000 },
      { label: "Medium Bowl", price: 5000 },
      { label: "Large Bowl", price: 8000 },
    ],
  },
  {
    id: 4,
    name: "Pounded Yam",
    category: "Swallow",
    description: "Smooth, freshly prepared pounded yam — perfect with your favourite soup.",
    image: "https://upload.wikimedia.org/wikipedia/commons/b/b7/Egusi_Soup_with_Poundo.jpg",
    portions: [
      { label: "1 Wrap", price: 1000 },
      { label: "2 Wraps", price: 2000 },
      { label: "3 Wraps", price: 3000 },
    ],
  },
  {
    id: 5,
    name: "Grilled Chicken",
    category: "Protein",
    description: "Juicy flame-grilled chicken seasoned with a bold house spice blend.",
    image: "https://images.deliveryhero.io/image/talabat/MenuItems/20191216_Talabat_Qat_637138451339433581.jpg",
    portions: [
      { label: "1 Piece", price: 1500 },
      { label: "2 Pieces", price: 3000 },
      { label: "4 Pieces", price: 6000 },
    ],
  },
  {
    id: 6,
    name: "Chapman",
    category: "Drinks",
    description: "A refreshing Nigerian-style fruit drink served chilled.",
    image: "https://wfg32p.s3.amazonaws.com/media/dishes/chapman_6105-reg.jpg",
    portions: [
      { label: "Regular", price: 1500 },
      { label: "Large", price: 2500 },
      { label: "1 Litre", price: 4500 },
    ],
  },
];

function naira(value: number) {
  return `₦${value.toLocaleString("en-NG")}`;
}

export default function Home() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedPortion, setSelectedPortion] = useState<Portion | null>(null);
  const [portionQuantity, setPortionQuantity] = useState(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    address: "",
    landmark: "",
    notes: "",
    fulfilment: "Delivery",
  });

  const visibleItems =
    activeCategory === "All"
      ? menuItems
      : menuItems.filter((item) => item.category === activeCategory);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const deliveryFee = customer.fulfilment === "Delivery" && cart.length ? 1500 : 0;
  const total = subtotal + deliveryFee;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const openPortionModal = (item: MenuItem) => {
    setSelectedItem(item);
    setSelectedPortion(item.portions[0]);
    setPortionQuantity(1);
  };

  const addToCart = () => {
    if (!selectedItem || !selectedPortion) return;

    const key = `${selectedItem.id}-${selectedPortion.label}`;
    setCart((current) => {
      const existing = current.find((item) => item.key === key);
      if (existing) {
        return current.map((item) =>
          item.key === key
            ? { ...item, quantity: item.quantity + portionQuantity }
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
  };

  const updateCartQuantity = (key: string, amount: number) => {
    setCart((current) =>
      current
        .map((item) =>
          item.key === key
            ? { ...item, quantity: Math.max(0, item.quantity + amount) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const whatsappMessage = () => {
    const lines = cart.map(
      (item) =>
        `• ${item.name} — ${item.portion} × ${item.quantity} = ${naira(
          item.unitPrice * item.quantity
        )}`
    );

    return [
      "🍽️ *NEW FOOD ORDER*",
      "",
      `*Customer:* ${customer.name || "Not provided"}`,
      `*Phone:* ${customer.phone || "Not provided"}`,
      `*Order Type:* ${customer.fulfilment}`,
      customer.fulfilment === "Delivery"
        ? `*Delivery Address:* ${customer.address || "Not provided"}`
        : "*Pickup:* Customer will collect from restaurant",
      customer.landmark ? `*Landmark:* ${customer.landmark}` : "",
      "",
      "*ORDER:*",
      ...lines,
      "",
      `*Subtotal:* ${naira(subtotal)}`,
      deliveryFee ? `*Delivery:* ${naira(deliveryFee)}` : "",
      `*TOTAL:* ${naira(total)}`,
      customer.notes ? `\n*Note:* ${customer.notes}` : "",
      "",
      "Please confirm my order. Thank you.",
    ]
      .filter(Boolean)
      .join("\n");
  };

  const sendToWhatsApp = () => {
    if (!cart.length) return;
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      whatsappMessage()
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <main>
      <header className="site-header">
        <a href="#" className="brand" aria-label="TastyBites home">
          <span className="brand-mark">♨</span>
          <span>
            <strong>TastyBites</strong>
            <small>Good food, good mood</small>
          </span>
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#menu">Menu</a>
          <a href="#about">About Us</a>
          <a href="#reviews">Reviews</a>
          <a href="#contact">Contact</a>
        </nav>

        <div className="header-actions">
          <a className="phone-pill" href="tel:+2348123456789">
            ☏ 0812 345 6789
          </a>
          <button className="cart-button" onClick={() => setCartOpen(true)}>
            🛒
            {cartCount > 0 && <span>{cartCount}</span>}
          </button>
        </div>
      </header>

      <section id="home" className="hero">
        <div className="hero-overlay" />
        <div className="hero-inner">
          <div className="eyebrow">FRESH • LOCAL • DELICIOUS</div>
          <h1>
            Delicious meals,
            <span> delivered to you.</span>
          </h1>
          <p>
            Freshly prepared meals made with love, quality ingredients and the
            familiar flavours you enjoy.
          </p>

          <div className="hero-actions">
            <a className="primary-button" href="#menu">
              Order Now <span>→</span>
            </a>
            <a
              className="ghost-button"
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
            >
              ◉ Chat on WhatsApp
            </a>
          </div>

          <div className="hero-features">
            <article>
              <b>⚡</b>
              <div>
                <strong>Fast Delivery</strong>
                <small>30–60 mins delivery</small>
              </div>
            </article>
            <article>
              <b>✦</b>
              <div>
                <strong>Top Quality</strong>
                <small>Fresh & tasty meals</small>
              </div>
            </article>
            <article>
              <b>✓</b>
              <div>
                <strong>Easy Ordering</strong>
                <small>Order directly on WhatsApp</small>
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

        <div className="category-row" aria-label="Menu categories">
          {categories.map((category) => (
            <button
              key={category}
              className={activeCategory === category ? "active" : ""}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="menu-grid">
          {visibleItems.map((item) => (
            <article className="food-card" key={item.id}>
              <div className="food-image-wrap">
                {item.badge && <span className="badge">{item.badge}</span>}
                <img src={item.image} alt={item.name} />
              </div>
              <div className="food-card-body">
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <div className="price-line">
                  <small>From</small>
                  <strong>{naira(Math.min(...item.portions.map((p) => p.price)))}</strong>
                </div>
                <button onClick={() => openPortionModal(item)}>
                  Choose Portion
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="about" className="trust-section">
        <div>
          <span className="mini-label">WHY TASTYBITES</span>
          <h2>Food that arrives fresh, hot and exactly as ordered.</h2>
          <p>
            This sample restaurant experience is designed around quick ordering:
            customers browse the menu, pick portions, enter delivery details and
            send the complete order to the restaurant on WhatsApp.
          </p>
        </div>
        <div className="trust-cards">
          <article><b>01</b><h3>Freshly Prepared</h3><p>Your meal is prepared after your order is received.</p></article>
          <article><b>02</b><h3>Flexible Portions</h3><p>Order by portion, piece, wrap, bowl or size.</p></article>
          <article><b>03</b><h3>Direct Communication</h3><p>Your full order goes straight to the restaurant’s WhatsApp.</p></article>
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
          <a href="#" className="brand">
            <span className="brand-mark">♨</span>
            <span><strong>TastyBites</strong><small>Good food, good mood</small></span>
          </a>
          <p>Fresh meals, flexible portions and fast WhatsApp ordering.</p>
        </div>
        <div><h4>Quick Links</h4><a href="#home">Home</a><a href="#menu">Menu</a><a href="#about">About</a></div>
        <div><h4>Contact</h4><p>0812 345 6789</p><p>hello@tastybites.com</p><p>Lagos, Nigeria</p></div>
        <div><h4>Opening Hours</h4><p>Mon–Sat: 8:00AM–10:00PM</p><p>Sunday: 12:00PM–9:00PM</p></div>
      </footer>

      <button className="floating-whatsapp" onClick={() => window.open(`https://wa.me/${WHATSAPP_NUMBER}`, "_blank")}>
        ◉
      </button>

      {selectedItem && selectedPortion && (
        <div className="modal-backdrop" onMouseDown={() => setSelectedItem(null)}>
          <div className="portion-modal" onMouseDown={(e) => e.stopPropagation()}>
            <button className="close-button" onClick={() => setSelectedItem(null)}>×</button>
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
                    <strong>{naira(portion.price)}</strong>
                  </button>
                ))}
              </div>

              <div className="modal-bottom">
                <div className="quantity-box">
                  <button onClick={() => setPortionQuantity((q) => Math.max(1, q - 1))}>−</button>
                  <span>{portionQuantity}</span>
                  <button onClick={() => setPortionQuantity((q) => q + 1)}>+</button>
                </div>
                <button className="primary-button grow" onClick={addToCart}>
                  Add to Cart — {naira(selectedPortion.price * portionQuantity)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {cartOpen && (
        <>
          <div className="drawer-backdrop" onClick={() => setCartOpen(false)} />
          <aside className="cart-drawer">
            <div className="drawer-header">
              <div>
                <span className="mini-label">YOUR ORDER</span>
                <h2>Cart</h2>
              </div>
              <button className="close-button static" onClick={() => setCartOpen(false)}>×</button>
            </div>

            <div className="cart-content">
              {!cart.length ? (
                <div className="empty-cart">
                  <span>🛒</span>
                  <h3>Your cart is empty</h3>
                  <p>Add a meal from the menu to begin your order.</p>
                  <button className="primary-button" onClick={() => setCartOpen(false)}>Browse Menu</button>
                </div>
              ) : (
                <>
                  <div className="cart-items">
                    {cart.map((item) => (
                      <article className="cart-item" key={item.key}>
                        <img src={item.image} alt="" />
                        <div>
                          <h4>{item.name}</h4>
                          <p>{item.portion}</p>
                          <strong>{naira(item.unitPrice)}</strong>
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
                    <h3>Order details</h3>
                    <div className="toggle-row">
                      {["Delivery", "Pickup"].map((type) => (
                        <button
                          key={type}
                          className={customer.fulfilment === type ? "active" : ""}
                          onClick={() => setCustomer({ ...customer, fulfilment: type })}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                    <input
                      placeholder="Full name"
                      value={customer.name}
                      onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                    />
                    <input
                      placeholder="Phone number"
                      value={customer.phone}
                      onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                    />
                    {customer.fulfilment === "Delivery" && (
                      <>
                        <textarea
                          placeholder="Delivery address"
                          value={customer.address}
                          onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                        />
                        <input
                          placeholder="Landmark (optional)"
                          value={customer.landmark}
                          onChange={(e) => setCustomer({ ...customer, landmark: e.target.value })}
                        />
                      </>
                    )}
                    <textarea
                      placeholder="Order note (optional)"
                      value={customer.notes}
                      onChange={(e) => setCustomer({ ...customer, notes: e.target.value })}
                    />
                  </div>

                  <div className="totals">
                    <p><span>Subtotal</span><strong>{naira(subtotal)}</strong></p>
                    {deliveryFee > 0 && <p><span>Delivery</span><strong>{naira(deliveryFee)}</strong></p>}
                    <p className="grand-total"><span>Total</span><strong>{naira(total)}</strong></p>
                  </div>

                  <button
                    className="whatsapp-order"
                    onClick={sendToWhatsApp}
                    disabled={!customer.name || !customer.phone || (customer.fulfilment === "Delivery" && !customer.address)}
                  >
                    ◉ Order on WhatsApp
                  </button>
                  <p className="form-hint">
                    Enter your name, phone number{customer.fulfilment === "Delivery" ? " and delivery address" : ""} to continue.
                  </p>
                </>
              )}
            </div>
          </aside>
        </>
      )}
    </main>
  );
}
