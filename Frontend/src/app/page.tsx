"use client";

import { useEffect, useState } from "react";

interface Product {
  id: string;
  name: string;
  description: string;
  price: number; // in cents
  image_url: string;
  is_available: boolean;
  size_details?: string;
}

interface WaitingListEntry {
  id: number;
  product_id: string;
  created_at: string;
  product: Product;
}

interface PastOrder {
  id: number;
  order_no: string;
  product_id: string;
  quantity: number;
  status: string;
  created_at: string;
  product: Product;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function Home() {
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [waitingList, setWaitingList] = useState<WaitingListEntry[]>([]);
  const [pastOrders, setPastOrders] = useState<PastOrder[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [token, setToken] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  // UI state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [waitlistProductId, setWaitlistProductId] = useState<string | null>(null);
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistPincode, setWaitlistPincode] = useState("");
  const [waitlistMessage, setWaitlistMessage] = useState("");
  const [waitlistError, setWaitlistError] = useState("");

  // Order Now modal state
  const [orderProductId, setOrderProductId] = useState<string | null>(null);
  const [orderEmail, setOrderEmail] = useState("");
  const [orderPincode, setOrderPincode] = useState("");
  const [orderQty, setOrderQty] = useState(1);
  const [orderMessage, setOrderMessage] = useState("");
  const [orderError, setOrderError] = useState("");

  // OTP Auth state
  const [authEmail, setAuthEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpStep, setOtpStep] = useState<"email" | "code">("email");
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  // Toast notification state
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 5000);
  };

  // Load products and local session
  useEffect(() => {
    fetchProducts();
    const storedToken = localStorage.getItem("auth_token");
    const storedEmail = localStorage.getItem("auth_email");
    const storedIsAdmin = localStorage.getItem("auth_is_admin") === "true";
    if (storedToken && storedEmail) {
      setToken(storedToken);
      setUserEmail(storedEmail);
      setIsAdmin(storedIsAdmin);
      setIsAuthenticated(true);
      fetchOrders(storedToken);
    }
  }, []);

  // Set waitlistEmail and orderEmail automatically if authenticated
  useEffect(() => {
    if (isAuthenticated && userEmail) {
      setWaitlistEmail(userEmail);
      setOrderEmail(userEmail);
    }
  }, [isAuthenticated, userEmail]);

  const fetchProducts = async () => {
    setProductsLoading(true);
    setProductsError(false);
    try {
      const res = await fetch(`${API_BASE_URL}/api/products`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      } else { setProductsError(true); }
    } catch {
      setProductsError(true);
    } finally {
      setProductsLoading(false);
    }
  };

  const fetchOrders = async (authToken: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/orders`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWaitingList(data.waiting_list || []);
        setPastOrders(data.past_orders || []);
      } else if (res.status === 401) {
        handleLogout();
      }
    } catch (err) {
      console.error("Error fetching orders:", err);
    }
  };

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    setWaitlistError("");
    setWaitlistMessage("");

    if (!waitlistEmail.trim() || !waitlistProductId) {
      setWaitlistError("Please enter a valid email address.");
      return;
    }
    if (!waitlistPincode.trim() || waitlistPincode.trim().length < 6) {
      setWaitlistError("Please enter a valid 6-digit pincode.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/waitinglist/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: waitlistEmail,
          product_id: waitlistProductId,
          pincode: waitlistPincode,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setWaitlistMessage(data.message || "Successfully joined!");
        setWaitlistPincode("");
        showToast("You've been added to the waiting list! Our team will reach out to you shortly with confirmation.");
        setTimeout(() => setWaitlistProductId(null), 3000);
        if (token) {
          fetchOrders(token);
        }
      } else {
        setWaitlistError(data.error || "An error occurred.");
      }
    } catch (err) {
      setWaitlistError("Failed to connect to backend server.");
    }
  };

  const handleOrderNow = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError("");
    setOrderMessage("");

    if (!orderEmail.trim() || !orderProductId) {
      setOrderError("Please enter a valid email address.");
      return;
    }
    if (!orderPincode.trim() || orderPincode.trim().length < 6) {
      setOrderError("Please enter a valid 6-digit pincode.");
      return;
    }
    if (orderQty < 1) {
      setOrderError("Quantity must be at least 1.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/orders/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: orderEmail,
          product_id: orderProductId,
          pincode: orderPincode,
          quantity: orderQty,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setOrderMessage(data.message || "Order placed successfully!");
        setOrderPincode("");
        setOrderQty(1);
        showToast("Your order has been placed! Our team will reach out to you shortly with confirmation.");
        setTimeout(() => setOrderProductId(null), 4000);
        if (token) {
          fetchOrders(token);
        }
      } else {
        setOrderError(data.error || "An error occurred.");
      }
    } catch (err) {
      setOrderError("Failed to connect to backend server.");
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthMessage("");

    if (!authEmail.trim()) {
      setAuthError("Email is required.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/otp/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail }),
      });

      const data = await res.json();
      if (res.ok) {
        setOtpStep("code");
        setAuthMessage(data.message || "OTP requested. Please check your email inbox.");
      } else {
        setAuthError(data.error || "Failed to request OTP.");
      }
    } catch (err) {
      setAuthError("Failed to connect to backend server.");
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthMessage("");

    if (!otpCode.trim()) {
      setAuthError("OTP Code is required.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail, code: otpCode }),
      });

      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("auth_token", data.token);
        localStorage.setItem("auth_email", data.email);
        localStorage.setItem("auth_is_admin", data.is_admin ? "true" : "false");
        setToken(data.token);
        setUserEmail(data.email);
        setIsAdmin(!!data.is_admin);
        setIsAuthenticated(true);
        setAuthEmail("");
        setOtpCode("");
        setOtpStep("email");
        fetchOrders(data.token);
      } else {
        setAuthError(data.error || "Invalid OTP code.");
      }
    } catch (err) {
      setAuthError("Failed to verify OTP.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_email");
    localStorage.removeItem("auth_is_admin");
    setToken("");
    setUserEmail("");
    setIsAdmin(false);
    setIsAuthenticated(false);
    setWaitingList([]);
    setPastOrders([]);
    setOtpStep("email");
  };

  return (
    <div className="precision-site bg-background text-on-background min-h-screen flex flex-col font-body-md">

      <header className="studio-header">
        <a href="/" className="studio-brand">Absoluthings<span>3D PRINTING / DESIGN STUDIO</span></a>
        <nav aria-label="Main navigation" className={isMobileMenuOpen ? "studio-nav is-open" : "studio-nav"}><a href="#catalog" onClick={() => setIsMobileMenuOpen(false)}>01 / Our objects</a><a href="#process" onClick={() => setIsMobileMenuOpen(false)}>02 / The process</a><a href="/custom">Custom work ↗</a></nav>
        <div className="header-actions"><button onClick={() => setIsCartOpen(true)}>Orders [{waitingList.length + pastOrders.length}]</button><button className="menu-toggle" aria-label="Toggle navigation" aria-expanded={isMobileMenuOpen} onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>{isMobileMenuOpen ? "Close −" : "Menu +"}</button></div>
      </header>
      <main className="studio-main">
        <div className="studio-datum" aria-hidden="true"><span>Absoluthings / Object studies</span><span>Form · Detail · Function</span></div>
        <section className="studio-hero" aria-labelledby="hero-title"><div className="hero-copy chamfer"><div className="eyebrow ruled">+ Precision in practice</div><h1 id="hero-title">Considered design.<br/>Made tangible.</h1><p>From digital dimensions to physical objects.<br/>3D printed with purpose, down to the last detail.</p><div className="hero-bottom"><a href="#catalog" className="studio-button">Explore the catalog <span>↗</span></a><span className="micro">Digital → Physical</span></div></div><div className="hero-art chamfer"><div className="eyebrow ruled">Form study / 001 <span>XYZ</span></div><div className="drawing-frame"><svg viewBox="0 0 300 240" fill="none" stroke="currentColor" strokeWidth="0.8" aria-hidden="true"><path d="M15 28V16h12M273 16h12v12M15 212v12h12M273 224h12v-12" opacity=".6"/><ellipse cx="150" cy="110" rx="100" ry="100"/><ellipse cx="150" cy="118" rx="91" ry="91"/><ellipse cx="150" cy="126" rx="82" ry="82"/><ellipse cx="150" cy="134" rx="73" ry="73"/><ellipse cx="150" cy="142" rx="64" ry="64"/><ellipse cx="150" cy="150" rx="55" ry="55"/><ellipse cx="150" cy="158" rx="46" ry="46"/><ellipse cx="150" cy="166" rx="37" ry="37"/><ellipse cx="150" cy="174" rx="28" ry="28"/></svg></div><div className="art-caption micro"><span>[ + ]</span><span>From dimension to object.</span><span>[ + ]</span></div></div></section>
        <section className="studio-manifesto chamfer"><span className="eyebrow">+ The philosophy</span><blockquote>“Precision is the bridge between the digital void<br className="desktop-break"/> and physical permanence.”</blockquote><span className="micro">Built by Absoluthings</span></section>
        <section id="process" className="studio-section"><div className="section-heading"><div><span className="eyebrow">02 / Our process</span><h2>How we make it</h2></div><span className="micro">01 — 03</span></div><div className="process-grid"><article className="process-card chamfer"><span className="eyebrow">01 / Translate</span><h3>Digital to physical</h3><div className="process-drawing drawing-frame"><svg viewBox="0 0 300 240" fill="none" stroke="currentColor" strokeWidth="0.8" aria-hidden="true"><path d="M15 28V16h12M273 16h12v12M15 212v12h12M273 224h12v-12" opacity=".6"/><ellipse cx="150" cy="110" rx="100" ry="100"/><ellipse cx="150" cy="118" rx="91" ry="91"/><ellipse cx="150" cy="126" rx="82" ry="82"/><ellipse cx="150" cy="134" rx="73" ry="73"/><ellipse cx="150" cy="142" rx="64" ry="64"/><ellipse cx="150" cy="150" rx="55" ry="55"/><ellipse cx="150" cy="158" rx="46" ry="46"/><ellipse cx="150" cy="166" rx="37" ry="37"/><ellipse cx="150" cy="174" rx="28" ry="28"/></svg></div><p>Design begins in dimensions. We turn precise digital models into physical objects, layer by considered layer.</p></article><article className="process-card chamfer"><span className="eyebrow">02 / Refine</span><h3>Clean, crisp finishes</h3><div className="process-drawing drawing-frame"><svg viewBox="0 0 300 240" fill="none" stroke="currentColor" strokeWidth="0.8" aria-hidden="true"><path d="M15 28V16h12M273 16h12v12M15 212v12h12M273 224h12v-12" opacity=".6"/><path d="M150 22 L45 200 L255 200 Z"/><path d="M150 22 L57 195 L255 200 Z"/><path d="M150 22 L69 190 L255 200 Z"/><path d="M150 22 L81 185 L255 200 Z"/><path d="M150 22 L93 180 L255 200 Z"/><path d="M150 22 L105 175 L255 200 Z"/><path d="M150 22 L117 170 L255 200 Z"/><path d="M150 22 L129 165 L255 200 Z"/><path d="M150 22 L141 160 L255 200 Z"/></svg></div><p>Every contour matters. Thoughtful print settings and careful finishing bring clarity to every surface.</p></article><article className="process-card chamfer"><span className="eyebrow">03 / Purpose</span><h3>Built for utility</h3><div className="process-drawing drawing-frame"><svg viewBox="0 0 300 240" fill="none" stroke="currentColor" strokeWidth="0.8" aria-hidden="true"><path d="M15 28V16h12M273 16h12v12M15 212v12h12M273 224h12v-12" opacity=".6"/><circle cx="150" cy="93" r="57"/><circle cx="117" cy="150" r="57"/><circle cx="183" cy="150" r="57"/></svg></div><p>Objects that earn their place. Designed to be useful, made to be handled, and built for the everyday.</p></article></div></section>
        {/* ── Product Catalog Teaser ── */}
        <section id="catalog" className="w-full max-w-[1280px] mx-auto px-margin-mobile lg:px-margin-desktop py-stack-lg">
          <div className="flex flex-col md:flex-row justify-between items-end mb-stack-md gap-4 border-b-[4px] border-ink-black pb-8">
            <div className="flex flex-col gap-2">
              <span className="font-label-bold text-[14px] font-bold uppercase text-secondary-container">03 / Selected objects</span>
              <h2 className="font-headline-lg text-[40px] font-extrabold uppercase text-ink-black leading-tight">Featured Series</h2>
            </div>
            <a
              href="/products"
              className="font-label-bold text-[14px] font-bold uppercase text-paper-white bg-secondary-container px-6 py-3 rounded-full border-[3px] border-ink-black shadow-[4px_4px_0_0_#000000] hover:shadow-[0px_0px_0_0_#000000] hover:translate-x-[4px] hover:translate-y-[4px] transition-all duration-200"
            >
              Explore Full Catalog
            </a>
          </div>

          {!productsLoading && products.length === 0 ? (
            <div className="catalog-empty chamfer"><span className="eyebrow">{productsError ? "Catalog temporarily unavailable" : "The next series is taking shape"}</span><p>{productsError ? "We couldn’t load the objects. Please try again shortly." : "Have something specific in mind? Let’s make it tangible."}</p>{productsError && <button className="studio-button" onClick={fetchProducts}>Try again ↗</button>} <a className="studio-button" href="/custom">Discuss a custom print ↗</a></div>
          ) : productsLoading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-gutter">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col bg-paper-white border-[3px] border-ink-black rounded-[20px] sm:rounded-[32px] shadow-[8px_8px_0_0_#000000] overflow-hidden animate-pulse">
                  <div className="h-36 sm:h-64 bg-surface-container-high border-b-[3px] border-ink-black"></div>
                  <div className="p-3 sm:p-6 flex flex-col gap-3">
                    <div className="h-6 bg-surface-container rounded-lg w-3/4"></div>
                    <div className="h-4 bg-surface-container rounded-lg w-1/2"></div>
                    <div className="h-12 bg-surface-container rounded-xl mt-2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-gutter">
              {products.slice(0, 3).map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col bg-paper-white border-[3px] border-ink-black rounded-[20px] sm:rounded-[32px] shadow-[8px_8px_0_0_#000000] overflow-hidden group"
                >
                  {/* Product Image */}
                  <div className="relative h-36 sm:h-64 bg-surface-container-high border-b-[3px] border-ink-black overflow-hidden">
                    <a href={`/product/${product.id}`} className="relative w-full h-full block bg-paper-white">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-surface-container">
                          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-on-surface-variant opacity-40">
                            <rect x="3" y="3" width="18" height="18" rx="2"/><path d="m9 9 6 6m0-6-6 6"/>
                          </svg>
                        </div>
                      )}
                    </a>
                    {/* Badges */}
                    <div className="absolute top-2 left-2 sm:top-4 sm:left-4 font-label-bold text-[9px] sm:text-[12px] font-bold bg-ink-black text-paper-white px-2 py-0.5 sm:py-1 rounded-full border-2 border-ink-black z-30">
                      {product.id}
                    </div>
                    {product.is_available ? (
                      <div className="absolute top-2 right-2 sm:top-4 sm:right-4 font-label-bold text-[9px] sm:text-[12px] font-bold bg-mint-green text-ink-black px-2 py-0.5 sm:py-1 rounded-full border-2 border-ink-black z-30">
                        IN STOCK
                      </div>
                    ) : (
                      <div className="absolute top-2 right-2 sm:top-4 sm:right-4 font-label-bold text-[9px] sm:text-[12px] font-bold bg-primary-container text-ink-black px-2 py-0.5 sm:py-1 rounded-full border-2 border-ink-black z-30">
                        WAITLIST
                      </div>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="p-3 sm:p-6 flex flex-col flex-grow bg-primary-container/20 justify-between gap-2 sm:gap-4">
                    <h3 className="font-headline-md text-[15px] sm:text-[24px] font-bold uppercase text-ink-black leading-tight">
                      <a href={`/product/${product.id}`} className="hover:text-primary transition-colors">
                        {product.name}
                      </a>
                    </h3>

                    <div className="flex justify-between items-end sm:flex-col sm:items-stretch mt-auto gap-2">
                      {/* Price & Size details */}
                      <div className="flex flex-col gap-0.5 sm:gap-1.5 min-w-0">
                        <span className="font-headline-md text-[14px] sm:text-[24px] font-bold text-ink-black">₹{product.price}</span>
                        {product.size_details && (
                          <span className="font-label-bold text-[9px] sm:text-[12px] font-bold text-on-surface-variant truncate">
                            Size: {product.size_details}
                          </span>
                        )}
                      </div>

                      {product.is_available ? (
                        <button
                          id={`order-btn-${product.id}`}
                          onClick={() => {
                            setOrderProductId(product.id);
                            setOrderError("");
                            setOrderMessage("");
                          }}
                          className="w-9 h-9 sm:w-full sm:h-auto border-[3px] border-ink-black rounded-full sm:rounded-xl py-0 sm:py-3 font-button-text text-[14px] sm:text-[16px] font-extrabold uppercase shadow-[2px_2px_0_0_#000000] sm:shadow-[4px_4px_0_0_#000000] hover:shadow-none hover:translate-x-[2px] sm:hover:translate-x-[4px] hover:translate-y-[2px] sm:hover:translate-y-[4px] transition-all flex items-center justify-center bg-secondary-container text-paper-white group-hover:bg-ink-black flex-shrink-0"
                        >
                          <span className="hidden sm:inline">Order Now</span>
                          <span className="sm:hidden font-black text-[16px] leading-none">→</span>
                        </button>
                      ) : (
                        <button
                          id={`waitlist-btn-${product.id}`}
                          onClick={() => {
                            setWaitlistProductId(product.id);
                            setWaitlistError("");
                            setWaitlistMessage("");
                          }}
                          className="w-9 h-9 sm:w-full sm:h-auto border-[3px] border-ink-black rounded-full sm:rounded-xl py-0 sm:py-3 font-button-text text-[14px] sm:text-[16px] font-extrabold uppercase shadow-[2px_2px_0_0_#000000] sm:shadow-[4px_4px_0_0_#000000] hover:shadow-none hover:translate-x-[2px] sm:hover:translate-x-[4px] hover:translate-y-[2px] sm:hover:translate-y-[4px] transition-all flex items-center justify-center bg-sky-blue text-ink-black group-hover:bg-ink-black flex-shrink-0"
                        >
                          <span className="hidden sm:inline">Join Waitlist</span>
                          <span className="sm:hidden font-black text-[16px] leading-none">→</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* ── Modals ── */}

        {/* Modal: Join Waiting List */}
        {waitlistProductId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-black/40 backdrop-blur-sm p-4">
            <div className="bg-paper-white w-full max-w-md p-8 rounded-[32px] border-[4px] border-ink-black shadow-[12px_12px_0_0_#000000] relative animate-fade-in">
              <button
                onClick={() => setWaitlistProductId(null)}
                className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center text-[20px] text-ink-black border-2 border-ink-black rounded-full hover:bg-primary-container transition-colors"
              >
                &times;
              </button>
              <span className="font-label-bold text-[14px] font-bold uppercase text-secondary-container mb-2 block">
                Join Waiting List
              </span>
              <h3 className="font-headline-md text-[24px] font-bold uppercase text-ink-black mb-6">
                {products.find((p) => p.id === waitlistProductId)?.name || waitlistProductId}
              </h3>

              <form onSubmit={handleJoinWaitlist} className="flex flex-col gap-4">
                <div>
                  <label className="font-label-bold text-[12px] font-bold uppercase text-on-surface-variant mb-1.5 block">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={waitlistEmail}
                    onChange={(e) => setWaitlistEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-body-md text-[16px] bg-background focus:bg-paper-white transition-colors"
                  />
                </div>
                <div>
                  <label className="font-label-bold text-[12px] font-bold uppercase text-on-surface-variant mb-1.5 block">
                    Pincode
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={waitlistPincode}
                    onChange={(e) => setWaitlistPincode(e.target.value.replace(/\D/g, ""))}
                    placeholder="6-digit pincode"
                    className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-label-bold text-[16px] bg-background focus:bg-paper-white transition-colors tracking-widest"
                  />
                </div>

                {waitlistError && <p className="text-red-600 font-body-md text-[14px]">{waitlistError}</p>}
                {waitlistMessage && <p className="text-green-600 font-body-md text-[14px] font-medium">{waitlistMessage}</p>}

                <button
                  type="submit"
                  className="w-full bg-sky-blue text-ink-black font-button-text text-[16px] font-extrabold uppercase py-4 border-[3px] border-ink-black rounded-xl shadow-[4px_4px_0_0_#000000] hover:shadow-[0_0_0_0_#000000] hover:translate-x-[4px] hover:translate-y-[4px] transition-all mt-2"
                >
                  Confirm Registration
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Order Now */}
        {orderProductId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-black/40 backdrop-blur-sm p-4">
            <div className="bg-paper-white w-full max-w-md p-8 rounded-[32px] border-[4px] border-ink-black shadow-[12px_12px_0_0_#000000] relative animate-fade-in">
              <button
                onClick={() => setOrderProductId(null)}
                className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center text-[20px] text-ink-black border-2 border-ink-black rounded-full hover:bg-primary-container transition-colors"
              >
                &times;
              </button>
              <span className="font-label-bold text-[14px] font-bold uppercase text-secondary-container mb-2 block">
                Place Order
              </span>
              <h3 className="font-headline-md text-[24px] font-bold uppercase text-ink-black mb-1">
                {products.find((p) => p.id === orderProductId)?.name || orderProductId}
              </h3>
              <p className="font-body-md text-[14px] text-on-surface-variant mb-6">
                ₹{products.find((p) => p.id === orderProductId)?.price || 0} per unit
              </p>

              <form onSubmit={handleOrderNow} className="flex flex-col gap-4">
                <div>
                  <label className="font-label-bold text-[12px] font-bold uppercase text-on-surface-variant mb-1.5 block">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={orderEmail}
                    onChange={(e) => setOrderEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-body-md text-[16px] bg-background focus:bg-paper-white transition-colors"
                  />
                </div>
                <div>
                  <label className="font-label-bold text-[12px] font-bold uppercase text-on-surface-variant mb-1.5 block">
                    Delivery Pincode
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={orderPincode}
                    onChange={(e) => setOrderPincode(e.target.value.replace(/\D/g, ""))}
                    placeholder="6-digit pincode"
                    className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-label-bold text-[16px] bg-background focus:bg-paper-white transition-colors tracking-widest"
                  />
                </div>
                <div>
                  <label className="font-label-bold text-[12px] font-bold uppercase text-on-surface-variant mb-1.5 block">
                    Quantity
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setOrderQty((q) => Math.max(1, q - 1))}
                      className="w-10 h-10 border-[3px] border-ink-black font-headline-md text-[18px] font-bold hover:bg-primary-container transition-colors rounded-xl"
                    >
                      −
                    </button>
                    <span className="font-headline-md text-[18px] font-bold text-ink-black w-8 text-center">
                      {orderQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOrderQty((q) => q + 1)}
                      className="w-10 h-10 border-[3px] border-ink-black font-headline-md text-[18px] font-bold hover:bg-primary-container transition-colors rounded-xl"
                    >
                      +
                    </button>
                    <span className="font-body-md text-[14px] text-on-surface-variant ml-2">
                      = ₹{(products.find((p) => p.id === orderProductId)?.price || 0) * orderQty}
                    </span>
                  </div>
                </div>

                {orderError && <p className="text-red-600 font-body-md text-[14px]">{orderError}</p>}
                {orderMessage && <p className="text-green-600 font-body-md text-[14px] font-medium">{orderMessage}</p>}

                <button
                  type="submit"
                  className="w-full bg-secondary-container text-paper-white font-button-text text-[16px] font-extrabold uppercase py-4 border-[3px] border-ink-black rounded-xl shadow-[4px_4px_0_0_#000000] hover:shadow-[0_0_0_0_#000000] hover:translate-x-[4px] hover:translate-y-[4px] transition-all mt-2"
                >
                  Confirm Order — ₹{(products.find((p) => p.id === orderProductId)?.price || 0) * orderQty}
                </button>
              </form>
            </div>
          </div>
        )}

      </main>

      <footer className="studio-footer"><span>Precision / 3D printed</span><a href="https://www.instagram.com/theabsoluthings/" target="_blank" rel="noopener noreferrer">Follow the studio ↗</a><span>© {new Date().getFullYear()} Absoluthings</span></footer>
      {/* ── Cart / Orders Drawer ── */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink-black/40 backdrop-blur-sm">
          {/* Backdrop */}
          <div className="flex-grow" onClick={() => setIsCartOpen(false)}></div>

          {/* Drawer Panel */}
          <div className="w-full max-w-md bg-paper-white h-full flex flex-col border-l-[4px] border-ink-black shadow-[-8px_0_0_0_#000000] relative animate-slide-in">
            <header className="px-8 py-6 border-b-[4px] border-ink-black flex justify-between items-center bg-primary-container">
              <h2 className="font-headline-md text-[24px] font-bold uppercase text-ink-black">Your Orders</h2>
              <button
                onClick={() => setIsCartOpen(false)}
                className="w-10 h-10 flex items-center justify-center text-[20px] text-ink-black border-[3px] border-ink-black rounded-full hover:bg-paper-white transition-colors"
              >
                &times;
              </button>
            </header>

            <div className="flex-grow overflow-y-auto p-8">
              {!isAuthenticated ? (
                // Authentication Form
                <div className="flex flex-col gap-6 py-6">
                  <p className="font-body-md text-[15px] text-on-surface-variant leading-relaxed">
                    To protect your orders and view your selected items, please authenticate using a One-Time Password (OTP) sent to your email.
                  </p>

                  {otpStep === "email" ? (
                    <form onSubmit={handleRequestOtp} className="flex flex-col gap-4">
                      <div>
                        <label className="font-label-bold text-[12px] font-bold uppercase text-on-surface-variant mb-1.5 block">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={authEmail}
                          onChange={(e) => setAuthEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-body-md text-[15px] bg-background focus:bg-paper-white transition-colors"
                        />
                      </div>
                      {authError && <p className="text-red-600 font-body-md text-[13px]">{authError}</p>}
                      <button
                        type="submit"
                        className="w-full bg-ink-black text-paper-white font-button-text text-[14px] font-extrabold uppercase py-4 border-[3px] border-ink-black rounded-xl shadow-[4px_4px_0_0_#000000] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px] transition-all"
                      >
                        Send Verification Code
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
                      <p className="font-body-md text-[14px] text-green-600 font-medium">{authMessage}</p>
                      <div>
                        <label className="font-label-bold text-[12px] font-bold uppercase text-on-surface-variant mb-1.5 block">
                          Enter 6-Digit Code
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          placeholder="123456"
                          className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-label-bold text-[16px] bg-background focus:bg-paper-white transition-colors tracking-[0.5em] text-center font-bold"
                        />
                      </div>
                      {authError && <p className="text-red-600 font-body-md text-[13px]">{authError}</p>}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setOtpStep("email")}
                          className="w-1/3 border-[3px] border-ink-black font-button-text text-[12px] font-extrabold uppercase py-4 rounded-xl hover:bg-primary-container transition-colors"
                        >
                          Back
                        </button>
                        <button
                          type="submit"
                          className="w-2/3 bg-ink-black text-paper-white font-button-text text-[14px] font-extrabold uppercase py-4 border-[3px] border-ink-black rounded-xl shadow-[4px_4px_0_0_#000000] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px] transition-all"
                        >
                          Verify Code
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                // Orders Drawer lists
                <div className="flex flex-col gap-8">
                  {/* User info & Logout */}
                  <div className="flex justify-between items-center pb-4 border-b-[3px] border-ink-black">
                    <div className="flex flex-col gap-1.5">
                      <p className="font-body-md text-[13px] text-on-surface-variant">
                        Logged in as: <strong className="text-ink-black">{userEmail}</strong>
                      </p>
                      {isAdmin && (
                        <a
                          href="/adminadds101xxyyz101"
                          className="font-label-bold text-[11px] font-bold tracking-wider uppercase text-ink-black hover:text-secondary-container transition-colors border-2 border-ink-black px-2.5 py-1.5 max-w-fit hover:bg-primary-container rounded-full"
                        >
                          Admin Console
                        </a>
                      )}
                    </div>
                    <button
                      onClick={handleLogout}
                      className="font-label-bold text-[12px] font-bold tracking-wider uppercase text-red-600 hover:text-red-800 transition-colors cursor-pointer border-2 border-red-600 px-3 py-1.5 rounded-full hover:bg-red-50"
                    >
                      Logout
                    </button>
                  </div>

                  {/* Waiting List */}
                  <div>
                    <h3 className="font-label-bold text-[13px] font-bold uppercase text-on-surface-variant mb-4 pb-2 border-b-2 border-ink-black/10">
                      Waiting List ({waitingList.length})
                    </h3>
                    {waitingList.length === 0 ? (
                      <p className="font-body-md text-[14px] text-on-surface-variant italic py-2">
                        Not registered on any waiting lists.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {waitingList.map((entry) => (
                          <div key={entry.id} className="flex gap-4 items-center bg-background border-[3px] border-ink-black p-3 rounded-2xl shadow-[3px_3px_0_0_#000000]">
                            <img
                              src={entry.product?.image_url}
                              alt={entry.product?.name}
                              className="w-12 h-12 object-cover bg-surface-container rounded-xl flex-shrink-0 border-2 border-ink-black"
                            />
                            <div className="flex-grow">
                              <h4 className="font-headline-md text-[14px] font-bold uppercase text-ink-black">
                                {entry.product?.name}
                              </h4>
                              <p className="font-body-md text-[12px] text-on-surface-variant">
                                Status: <span className="text-green-600 font-bold">Waitlist - Active</span>
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Confirmed Orders */}
                  <div>
                    <h3 className="font-label-bold text-[13px] font-bold uppercase text-on-surface-variant mb-4 pb-2 border-b-2 border-ink-black/10">
                      Confirmed Orders ({pastOrders.filter((o) => o.status !== "Delivered").length})
                    </h3>
                    {pastOrders.filter((o) => o.status !== "Delivered").length === 0 ? (
                      <p className="font-body-md text-[14px] text-on-surface-variant italic py-2">No active orders.</p>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {pastOrders.filter((o) => o.status !== "Delivered").map((order) => (
                          <div key={order.id} className="flex gap-4 items-start bg-background border-[3px] border-ink-black p-3 rounded-2xl shadow-[3px_3px_0_0_#000000]">
                            <img
                              src={order.product?.image_url}
                              alt={order.product?.name}
                              className="w-12 h-12 object-cover bg-surface-container rounded-xl flex-shrink-0 border-2 border-ink-black"
                            />
                            <div className="flex-grow min-w-0">
                              <h4 className="font-headline-md text-[14px] font-bold uppercase text-ink-black truncate">{order.product?.name}</h4>
                              <p className="font-label-bold text-[11px] font-bold text-secondary-container mt-0.5">{order.order_no}</p>
                              <p className="font-body-md text-[12px] text-on-surface-variant mt-1">
                                Qty: {order.quantity} · ₹{order.product ? order.product.price * order.quantity : 0}
                              </p>
                              <p className="font-body-md text-[11px] text-on-surface-variant">
                                Status: <strong className="text-green-600">{order.status}</strong>
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Past Orders */}
                  <div>
                    <h3 className="font-label-bold text-[13px] font-bold uppercase text-on-surface-variant mb-4 pb-2 border-b-2 border-ink-black/10">
                      Past Orders ({pastOrders.filter((o) => o.status === "Delivered").length})
                    </h3>
                    {pastOrders.filter((o) => o.status === "Delivered").length === 0 ? (
                      <p className="font-body-md text-[14px] text-on-surface-variant italic py-2">No past orders found.</p>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {pastOrders.filter((o) => o.status === "Delivered").map((order) => (
                          <div key={order.id} className="flex gap-4 items-start bg-background border-[3px] border-ink-black p-3 rounded-2xl shadow-[3px_3px_0_0_#000000] opacity-70">
                            <img
                              src={order.product?.image_url}
                              alt={order.product?.name}
                              className="w-12 h-12 object-cover bg-surface-container rounded-xl flex-shrink-0 border-2 border-ink-black"
                            />
                            <div className="flex-grow min-w-0">
                              <h4 className="font-headline-md text-[14px] font-bold uppercase text-ink-black truncate">{order.product?.name}</h4>
                              <p className="font-label-bold text-[11px] font-bold text-secondary-container mt-0.5">{order.order_no}</p>
                              <p className="font-body-md text-[12px] text-on-surface-variant mt-1">
                                Qty: {order.quantity} · ₹{order.product ? order.product.price * order.quantity : 0}
                              </p>
                              <p className="font-body-md text-[11px] text-on-surface-variant">
                                Status: <strong className="text-green-600">{order.status}</strong>
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Toast Notification ── */}
      <div
        style={{
          position: "fixed",
          bottom: "2rem",
          left: "50%",
          transform: toastVisible ? "translateX(-50%) translateY(0)" : "translateX(-50%) translateY(120%)",
          opacity: toastVisible ? 1 : 0,
          transition: "transform 0.45s cubic-bezier(0.34,1.56,0.64,1), opacity 0.35s ease",
          zIndex: 9999,
          pointerEvents: toastVisible ? "auto" : "none",
          maxWidth: "min(480px, calc(100vw - 2rem))",
          width: "100%",
        }}
      >
        <div style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "14px",
          background: "#ffffff",
          border: "4px solid #000000",
          borderRadius: "24px",
          padding: "18px 20px",
          boxShadow: "8px 8px 0px #000000",
        }}>
          {/* Icon */}
          <div style={{
            flexShrink: 0,
            width: "32px",
            height: "32px",
            background: "#ffd700",
            border: "2px solid #000000",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "15px",
            color: "#000000",
            fontWeight: 700,
          }}>
            ✓
          </div>
          {/* Text */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{
              margin: 0,
              fontWeight: 700,
              fontSize: "12px",
              color: "#000000",
              letterSpacing: "0.02em",
              lineHeight: "1.5",
              textTransform: "uppercase",
            }}>
              {toastMessage}
            </p>
            <p style={{
              margin: "4px 0 0",
              fontSize: "10px",
              color: "rgba(0,0,0,0.45)",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
            }}>
              absoluThings
            </p>
          </div>
          {/* Close */}
          <button
            onClick={() => setToastVisible(false)}
            style={{
              flexShrink: 0,
              background: "none",
              border: "none",
              color: "rgba(0,0,0,0.4)",
              fontSize: "20px",
              cursor: "pointer",
              padding: "0",
              lineHeight: 1,
              marginTop: "-1px",
            }}
          >
            ×
          </button>
        </div>
        {/* Progress bar */}
        {toastVisible && (
          <div style={{ height: "4px", background: "rgba(0,0,0,0.08)", overflow: "hidden", borderRadius: "0 0 24px 24px" }}>
            <div style={{
              height: "100%",
              background: "#000000",
              animation: "toastProgress 5s linear forwards",
            }} />
          </div>
        )}
      </div>
    </div>
  );
}
