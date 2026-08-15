"use client";

import { useEffect, useState, use } from "react";

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  is_available: boolean;
  images: string[];
  size_details?: string;
}

interface WaitingListEntry {
  id: number;
  product_id: string;
  pincode: string;
  created_at: string;
  product: Product;
}

interface PastOrder {
  id: number;
  order_no: string;
  product_id: string;
  quantity: number;
  pincode: string;
  status: string;
  created_at: string;
  product: Product;
}

interface Review {
  id: number;
  product_id: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface PageProps {
  params: Promise<{ id: string }>;
}

function StarRating({ rating, interactive = false, onRate }: {
  rating: number;
  interactive?: boolean;
  onRate?: (r: number) => void;
}) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type={interactive ? "button" : undefined}
          onClick={() => interactive && onRate && onRate(star)}
          onMouseEnter={() => interactive && setHovered(star)}
          onMouseLeave={() => interactive && setHovered(0)}
          className={`text-[20px] transition-colors ${
            interactive ? "cursor-pointer" : "cursor-default"
          } ${star <= (hovered || rating) ? "text-amber-400 drop-shadow-[1px_1px_0_#000000]" : "text-ink-black/20"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function ProductDetailPage({ params }: PageProps) {
  const { id: productId } = use(params);

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Reviews
  const [reviews, setReviews] = useState<Review[]>([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Auth/Orders
  const [waitingList, setWaitingList] = useState<WaitingListEntry[]>([]);
  const [pastOrders, setPastOrders] = useState<PastOrder[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [token, setToken] = useState("");

  // UI
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Waitlist modal
  const [isWaitlistOpen, setIsWaitlistOpen] = useState(false);
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistPincode, setWaitlistPincode] = useState("");
  const [waitlistMessage, setWaitlistMessage] = useState("");
  const [waitlistError, setWaitlistError] = useState("");

  // Order Now modal
  const [isOrderOpen, setIsOrderOpen] = useState(false);
  const [orderEmail, setOrderEmail] = useState("");
  const [orderPincode, setOrderPincode] = useState("");
  const [orderQty, setOrderQty] = useState(1);
  const [orderMessage, setOrderMessage] = useState("");
  const [orderError, setOrderError] = useState("");

  // OTP Auth
  const [authEmail, setAuthEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpStep, setOtpStep] = useState<"email" | "code">("email");
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  // Toast notification
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 5000);
  };

  useEffect(() => {
    fetchProduct();
    fetchReviews();
    const storedToken = localStorage.getItem("auth_token");
    const storedEmail = localStorage.getItem("auth_email");
    if (storedToken && storedEmail) {
      setToken(storedToken);
      setUserEmail(storedEmail);
      setIsAuthenticated(true);
      fetchOrders(storedToken);
    }
  }, [productId]);

  useEffect(() => {
    if (isAuthenticated && userEmail) {
      setWaitlistEmail(userEmail);
      setOrderEmail(userEmail);
    }
  }, [isAuthenticated, userEmail]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/products/${productId}`);
      if (res.ok) setProduct(await res.json());
    } catch (err) {
      console.error("Error fetching product:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/products/${productId}/reviews`);
      if (res.ok) setReviews(await res.json());
    } catch (err) {
      console.error("Error fetching reviews:", err);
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
    if (!waitlistEmail.trim()) return setWaitlistError("Email is required.");
    if (!waitlistPincode.trim() || waitlistPincode.trim().length < 6)
      return setWaitlistError("Please enter a valid 6-digit pincode.");

    try {
      const res = await fetch(`${API_BASE_URL}/api/waitinglist/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: waitlistEmail,
          product_id: productId,
          pincode: waitlistPincode,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setWaitlistMessage(data.message || "Successfully joined!");
        showToast("You've been added to the waiting list! Our team will reach out to you shortly with confirmation.");
        setTimeout(() => setIsWaitlistOpen(false), 3000);
        if (token) fetchOrders(token);
      } else {
        setWaitlistError(data.error || "An error occurred.");
      }
    } catch {
      setWaitlistError("Failed to connect to server.");
    }
  };

  const handleOrderNow = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError("");
    setOrderMessage("");
    if (!orderEmail.trim()) return setOrderError("Email is required.");
    if (!orderPincode.trim() || orderPincode.trim().length < 6)
      return setOrderError("Please enter a valid 6-digit pincode.");

    try {
      const res = await fetch(`${API_BASE_URL}/api/orders/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: orderEmail,
          product_id: productId,
          pincode: orderPincode,
          quantity: orderQty,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrderMessage(data.message || "Order placed!");
        showToast("Your order has been placed! Our team will reach out to you shortly with confirmation.");
        setTimeout(() => setIsOrderOpen(false), 4000);
        if (token) fetchOrders(token);
      } else {
        setOrderError(data.error || "An error occurred.");
      }
    } catch {
      setOrderError("Failed to connect to server.");
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError("");
    setReviewSuccess("");
    if (!reviewName.trim()) return setReviewError("Name is required.");
    if (reviewRating < 1) return setReviewError("Please select a star rating.");
    if (!reviewComment.trim()) return setReviewError("Comment is required.");

    setReviewSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/products/${productId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewer_name: reviewName,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setReviewSuccess("Thank you for your review!");
        setReviewName("");
        setReviewRating(0);
        setReviewComment("");
        setShowReviewForm(false);
        fetchReviews();
      } else {
        setReviewError(data.error || "Failed to submit review.");
      }
    } catch {
      setReviewError("Failed to connect to server.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthMessage("");
    if (!authEmail.trim()) return setAuthError("Email is required.");
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/otp/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setOtpStep("code");
        setAuthMessage(data.message || "OTP sent — check your email.");
      } else {
        setAuthError(data.error || "Failed to request OTP.");
      }
    } catch {
      setAuthError("Failed to connect to server.");
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!otpCode.trim()) return setAuthError("OTP Code is required.");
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
        setToken(data.token);
        setUserEmail(data.email);
        setIsAuthenticated(true);
        setAuthEmail("");
        setOtpCode("");
        setOtpStep("email");
        fetchOrders(data.token);
      } else {
        setAuthError(data.error || "Invalid OTP code.");
      }
    } catch {
      setAuthError("Failed to verify OTP.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_email");
    setToken("");
    setUserEmail("");
    setIsAuthenticated(false);
    setWaitingList([]);
    setPastOrders([]);
    setOtpStep("email");
  };

  const handleShare = async () => {
    if (!product) return;
    const shareUrl = window.location.href;
    const shareText = `Check out this 3D-printed creation: ${product.name}!`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: shareText,
          url: shareUrl,
        });
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          copyToClipboard(shareText, shareUrl);
        }
      }
    } else {
      copyToClipboard(shareText, shareUrl);
    }
  };

  const copyToClipboard = async (text: string, url: string) => {
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      showToast("Link copied to clipboard!");
    } catch (err) {
      console.error("Failed to copy link:", err);
      showToast("Could not copy link automatically.");
    }
  };

  const avgRating =
    reviews.length > 0
      ? Math.round(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length)
      : 0;

  if (loading) {
    return (
      <div className="bg-background text-on-background min-h-screen flex items-center justify-center font-body-md">
        <p className="font-label-bold text-[14px] font-bold animate-pulse uppercase tracking-[0.2em] text-ink-black">
          Loading Product Details...
        </p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-background text-on-background min-h-screen flex flex-col items-center justify-center font-body-md p-6 text-center">
        <h2 className="font-headline-lg text-[32px] font-black uppercase text-ink-black mb-4">Product Not Found</h2>
        <p className="font-body-md text-[16px] text-on-surface-variant max-w-md mb-8">
          The product you are looking for does not exist or has been removed.
        </p>
        <a
          href="/"
          className="bg-primary-container text-ink-black font-button-text text-[14px] font-extrabold uppercase px-6 py-3 rounded-full border-[3px] border-ink-black shadow-[4px_4px_0_0_#000000] hover:shadow-[0_0_0_0_#000000] hover:translate-x-[4px] hover:translate-y-[4px] transition-all duration-200"
        >
          Return to Catalog
        </a>
      </div>
    );
  }

  return (
    <div className="bg-background text-on-background min-h-screen flex flex-col font-body-md">

      {/* ── Header ── */}
      <header className="fixed top-0 w-full z-50 bg-paper-white border-b-[4px] border-ink-black">
        <div className="h-20 max-w-[1280px] mx-auto px-margin-mobile lg:px-margin-desktop flex items-center justify-between">
          {/* Logo */}
          <a href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-primary-container border-2 border-ink-black rounded-lg shadow-[2px_2px_0_0_#000000] flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-ink-black">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
              </svg>
            </div>
            <span className="font-headline-md text-[20px] font-extrabold uppercase tracking-tighter text-ink-black">absoluThings</span>
          </a>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-gutter">
            <a href="/" className="font-button-text text-[14px] font-extrabold uppercase text-ink-black hover:text-secondary-container transition-colors">
              Shop
            </a>
            <a href="/custom" className="font-button-text text-[14px] font-extrabold uppercase text-ink-black hover:text-secondary-container transition-colors">
              Custom
            </a>
            <a
              href="https://www.instagram.com/theabsoluthings/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-button-text text-[14px] font-extrabold uppercase text-ink-black hover:text-secondary-container transition-colors"
            >
              Instagram
            </a>
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative w-12 h-12 bg-secondary-container border-2 border-ink-black rounded-full shadow-[4px_4px_0_0_#000000] flex items-center justify-center hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all"
              aria-label="View Orders"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-on-secondary-container">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
              {(waitingList.length + pastOrders.length) > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-ink-black text-paper-white font-label-bold text-[9px] w-5 h-5 rounded-full flex items-center justify-center font-bold shadow-sm">
                  {waitingList.length + pastOrders.length}
                </span>
              )}
            </button>
          </nav>

          {/* Mobile hamburger & cart */}
          <div className="flex md:hidden items-center gap-3">
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative w-12 h-12 bg-secondary-container border-2 border-ink-black rounded-full shadow-[4px_4px_0_0_#000000] flex items-center justify-center hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all"
              aria-label="View Orders"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-on-secondary-container">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
              {(waitingList.length + pastOrders.length) > 0 && (
                <span className="absolute -top-1 -right-1 bg-ink-black text-paper-white font-label-bold text-[8px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold shadow-sm">
                  {waitingList.length + pastOrders.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-ink-black p-1 text-[24px]"
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? "×" : "☰"}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {isMobileMenuOpen && (
          <div className="md:hidden w-full bg-paper-white border-t-[4px] border-ink-black animate-fade-in">
            <div className="flex flex-col px-margin-mobile py-6 gap-4">
              <a href="/" className="font-button-text text-[14px] font-extrabold uppercase py-2 border-b-2 border-ink-black/10 text-ink-black hover:text-secondary-container" onClick={() => setIsMobileMenuOpen(false)}>
                Shop
              </a>
              <a href="/custom" className="font-button-text text-[14px] font-extrabold uppercase py-2 border-b-2 border-ink-black/10 text-ink-black hover:text-secondary-container" onClick={() => setIsMobileMenuOpen(false)}>
                Custom Printing
              </a>
              <a href="https://www.instagram.com/theabsoluthings/" target="_blank" rel="noopener noreferrer" className="font-button-text text-[14px] font-extrabold uppercase py-2 text-ink-black hover:text-secondary-container" onClick={() => setIsMobileMenuOpen(false)}>
                Instagram
              </a>
            </div>
          </div>
        )}
      </header>

      {/* ── Main Content ── */}
      <main className="flex-grow pt-28 pb-16 bg-background">
        <div className="w-full max-w-[1280px] mx-auto px-margin-mobile lg:px-margin-desktop">
          <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 pt-8">

            {/* Gallery Side */}
            <div className="w-full lg:w-7/12 flex flex-col gap-4">
              <div className="relative w-full aspect-4/3 bg-surface-container-high border-[4px] border-ink-black rounded-[32px] overflow-hidden shadow-[8px_8px_0_0_#000000] p-4 flex items-center justify-center">
                <img
                  src={product.images[activeImageIndex] || product.image_url}
                  alt={product.name}
                  className="w-full h-full object-contain transition-all duration-500 rounded-[20px] bg-paper-white border-2 border-ink-black"
                />
                <div className="absolute top-6 left-6 bg-ink-black text-paper-white font-label-bold text-[12px] font-bold px-3 py-1 rounded-full border-2 border-ink-black">
                  {product.id}
                </div>
                {product.is_available ? (
                  <div className="absolute top-6 right-6 bg-mint-green text-ink-black font-label-bold text-[12px] font-bold px-3 py-1 rounded-full border-2 border-ink-black shadow-[2px_2px_0_0_#000000]">
                    IN STOCK
                  </div>
                ) : (
                  <div className="absolute top-6 right-6 bg-primary-container text-ink-black font-label-bold text-[12px] font-bold px-3 py-1 rounded-full border-2 border-ink-black shadow-[2px_2px_0_0_#000000]">
                    WAITLIST
                  </div>
                )}
              </div>

              {/* Thumbnails */}
              {product.images.length > 1 && (
                <div className="grid grid-cols-6 gap-3">
                  {product.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`aspect-square bg-paper-white border-[3px] overflow-hidden rounded-xl transition-all duration-300 ${
                        idx === activeImageIndex
                          ? "border-ink-black scale-[1.05] shadow-[3px_3px_0_0_#000000]"
                          : "border-ink-black/25 opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img src={img} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info Side */}
            <div className="w-full lg:w-5/12 flex flex-col py-2 bg-primary-container/20 border-[4px] border-ink-black rounded-[32px] p-8 shadow-[8px_8px_0_0_#000000]">
              <span className="font-label-bold text-[12px] font-bold text-secondary-container uppercase mb-3">
                Series / {product.id}
              </span>
              <div className="flex justify-between items-start gap-4 mb-3">
                <h1 className="font-headline-lg text-[32px] md:text-[40px] font-black text-ink-black uppercase leading-none">
                  {product.name}
                </h1>
                <button
                  onClick={handleShare}
                  className="w-10 h-10 border-2 border-ink-black bg-paper-white rounded-full flex items-center justify-center shadow-[3px_3px_0_0_#000000] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex-shrink-0"
                  aria-label="Share product"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-ink-black">
                    <circle cx="18" cy="5" r="3"></circle>
                    <circle cx="6" cy="12" r="3"></circle>
                    <circle cx="18" cy="19" r="3"></circle>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                  </svg>
                </button>
              </div>

              <p className="font-headline-md text-[28px] font-bold text-ink-black mb-4">
                ₹{product.price}
              </p>

              {/* Avg rating */}
              {reviews.length > 0 && (
                <div className="flex items-center gap-2 mb-6">
                  <StarRating rating={avgRating} />
                  <span className="font-label-bold text-[12px] font-bold text-on-surface-variant">
                    {avgRating}/5 ({reviews.length} review{reviews.length !== 1 ? "s" : ""})
                  </span>
                </div>
              )}

              <p className="font-body-md text-[16px] text-on-surface-variant leading-relaxed mb-6">
                {product.description}
              </p>

              {product.size_details && (
                <div className="flex flex-col gap-1 mb-8">
                  <span className="font-label-bold text-[12px] font-bold text-on-surface-variant uppercase">Dimensions</span>
                  <span className="font-body-md text-[16px] text-ink-black font-semibold">{product.size_details}</span>
                </div>
              )}

              <div className="flex flex-col gap-3 mt-auto">
                {product.is_available ? (
                  <button
                    onClick={() => { setIsOrderOpen(true); setOrderError(""); setOrderMessage(""); }}
                    className="w-full bg-secondary-container text-paper-white font-button-text text-[16px] font-extrabold uppercase py-4 border-[3px] border-ink-black rounded-xl shadow-[4px_4px_0_0_#000000] hover:shadow-[0_0_0_0_#000000] hover:translate-x-[4px] hover:translate-y-[4px] transition-all"
                  >
                    Order Now
                  </button>
                ) : (
                  <button
                    onClick={() => { setIsWaitlistOpen(true); setWaitlistError(""); setWaitlistMessage(""); }}
                    className="w-full bg-sky-blue text-ink-black font-button-text text-[16px] font-extrabold uppercase py-4 border-[3px] border-ink-black rounded-xl shadow-[4px_4px_0_0_#000000] hover:shadow-[0_0_0_0_#000000] hover:translate-x-[4px] hover:translate-y-[4px] transition-all"
                  >
                    Join Waiting List
                  </button>
                )}
                <button
                  onClick={() => setShowReviewForm(!showReviewForm)}
                  className="w-full bg-paper-white border-[3px] border-ink-black text-ink-black font-button-text text-[16px] font-extrabold uppercase py-3.5 rounded-xl shadow-[4px_4px_0_0_#000000] hover:shadow-[0_0_0_0_#000000] hover:translate-x-[4px] hover:translate-y-[4px] transition-all"
                >
                  {showReviewForm ? "Cancel Review" : "Write a Review"}
                </button>
              </div>
            </div>
          </div>

          {/* ── Reviews Section ── */}
          <div className="mt-20">
            <div className="border-t-[4px] border-ink-black my-10"></div>
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
              <div>
                <p className="font-label-bold text-[14px] font-bold text-secondary-container uppercase mb-1">Customer Feedback</p>
                <h2 className="font-headline-lg text-[32px] font-black uppercase text-ink-black">
                  Reviews {reviews.length > 0 && `(${reviews.length})`}
                </h2>
              </div>
              {reviews.length > 0 && (
                <div className="flex items-center gap-3 bg-primary-container border-[3px] border-ink-black px-5 py-3 rounded-full shadow-[3px_3px_0_0_#000000]">
                  <StarRating rating={avgRating} />
                  <span className="font-label-bold text-[14px] font-bold text-ink-black">{avgRating}.0 / 5</span>
                </div>
              )}
            </div>

            {/* Review Form */}
            {showReviewForm && (
              <form onSubmit={handleSubmitReview} className="bg-paper-white border-[4px] border-ink-black rounded-[32px] shadow-[8px_8px_0_0_#000000] p-8 mb-10 animate-fade-in flex flex-col gap-6 max-w-xl">
                <span className="font-label-bold text-[14px] font-bold text-secondary-container uppercase">Share Your Experience</span>
                <div>
                  <label className="font-label-bold text-[12px] font-bold uppercase text-on-surface-variant mb-1.5 block">Your Name</label>
                  <input
                    type="text"
                    required
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="e.g. Rahul S."
                    className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-body-md text-[15px] bg-background focus:bg-paper-white transition-colors"
                  />
                </div>
                <div>
                  <label className="font-label-bold text-[12px] font-bold uppercase text-on-surface-variant mb-2 block">Rating</label>
                  <StarRating rating={reviewRating} interactive onRate={setReviewRating} />
                </div>
                <div>
                  <label className="font-label-bold text-[12px] font-bold uppercase text-on-surface-variant mb-1.5 block">Your Review</label>
                  <textarea
                    required
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="What did you think of this product?"
                    className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-body-md text-[15px] bg-background focus:bg-paper-white transition-colors resize-none"
                  />
                </div>

                {reviewError && <p className="text-red-600 font-body-md text-[13px]">{reviewError}</p>}
                {reviewSuccess && <p className="text-green-600 font-body-md text-[13px] font-medium">{reviewSuccess}</p>}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="bg-ink-black text-paper-white font-button-text text-[14px] font-extrabold uppercase py-4 border-[3px] border-ink-black rounded-xl shadow-[4px_4px_0_0_#ffd700] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px] transition-all disabled:opacity-60"
                >
                  {reviewSubmitting ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            )}

            {reviewSuccess && !showReviewForm && (
              <div className="bg-mint-green border-[3px] border-ink-black rounded-xl px-5 py-4 mb-6 shadow-[3px_3px_0_0_#000000] max-w-xl">
                <p className="text-ink-black font-body-md text-[14px] font-medium">✓ {reviewSuccess}</p>
              </div>
            )}

            {/* Reviews List */}
            {reviews.length === 0 ? (
              <div className="text-center py-16 border-[3px] border-ink-black rounded-[32px] bg-paper-white shadow-[6px_6px_0_0_#000000] max-w-xl">
                <span className="font-label-bold text-[14px] font-bold text-secondary-container uppercase">No Reviews Yet</span>
                <p className="font-body-md text-[15px] text-on-surface-variant mt-2">Be the first to share your experience!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {reviews.map((review) => (
                  <div key={review.id} className="border-[3px] border-ink-black rounded-[32px] p-6 bg-paper-white hover:shadow-[4px_4px_0_0_#000000] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="font-headline-md text-[16px] font-bold uppercase text-ink-black">{review.reviewer_name}</p>
                        <p className="font-body-md text-[12px] text-on-surface-variant mt-0.5">
                          {new Date(review.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </p>
                      </div>
                      <StarRating rating={review.rating} />
                    </div>
                    <p className="font-body-md text-[14px] text-on-surface-variant leading-relaxed">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="w-full bg-primary-container border-t-[4px] border-ink-black py-stack-lg mt-auto">
        <div className="max-w-[1280px] mx-auto px-margin-mobile lg:px-margin-desktop">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-stack-lg items-center text-center lg:text-left">
            <div className="flex flex-col gap-2">
              <span className="font-headline-lg text-[40px] font-extrabold uppercase text-ink-black leading-none">Stay Curious</span>
              <p className="font-body-md text-[16px] text-on-primary-container">Crafting precision for digital makers.</p>
            </div>
            <div className="flex justify-center">
              <a
                href="https://www.instagram.com/theabsoluthings/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-button-text text-[14px] font-extrabold uppercase text-ink-black border-[3px] border-ink-black px-6 py-3 rounded-full shadow-[4px_4px_0_0_#000000] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px] transition-all bg-paper-white"
              >
                Instagram ↗
              </a>
            </div>
            <div className="flex flex-col gap-2 lg:items-end">
              <span className="font-label-bold text-[14px] font-bold uppercase bg-ink-black text-paper-white px-4 py-2 rounded-full">© 2026 absoluThings</span>
              <span className="text-ink-black/60 text-[12px]">All Rights Reserved / Global Workshop</span>
            </div>
          </div>
        </div>
      </footer>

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
                    </div>
                    <button
                      onClick={handleLogout}
                      className="font-label-bold text-[12px] font-bold tracking-wider uppercase text-red-600 hover:text-red-800 transition-colors cursor-pointer border-2 border-red-600 px-3 py-1.5 rounded-full hover:bg-red-50"
                    >
                      Logout
                    </button>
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
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Join Waiting List ── */}
      {isWaitlistOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-black/40 backdrop-blur-sm p-4">
          <div className="bg-paper-white w-full max-w-md p-8 rounded-[32px] border-[4px] border-ink-black shadow-[12px_12px_0_0_#000000] relative animate-fade-in">
            <button
              onClick={() => setIsWaitlistOpen(false)}
              className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center text-[20px] text-ink-black border-2 border-ink-black rounded-full hover:bg-primary-container transition-colors"
            >
              &times;
            </button>
            <span className="font-label-bold text-[14px] font-bold uppercase text-secondary-container mb-2 block">
              Join Waiting List
            </span>
            <h3 className="font-headline-md text-[24px] font-bold uppercase text-ink-black mb-6">
              {product.name}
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

      {/* ── Modal: Order Now ── */}
      {isOrderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-black/40 backdrop-blur-sm p-4">
          <div className="bg-paper-white w-full max-w-md p-8 rounded-[32px] border-[4px] border-ink-black shadow-[12px_12px_0_0_#000000] relative animate-fade-in">
            <button
              onClick={() => setIsOrderOpen(false)}
              className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center text-[20px] text-ink-black border-2 border-ink-black rounded-full hover:bg-primary-container transition-colors"
            >
              &times;
            </button>
            <span className="font-label-bold text-[14px] font-bold uppercase text-secondary-container mb-2 block">
              Place Order
            </span>
            <h3 className="font-headline-md text-[24px] font-bold uppercase text-ink-black mb-1">
              {product.name}
            </h3>
            <p className="font-body-md text-[14px] text-on-surface-variant mb-6">
              ₹{product.price} per unit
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
                    className="w-10 h-10 border-[3px] border-ink-black font-headline-md text-[18px] font-bold hover:bg-primary-container transition-colors rounded-xl flex items-center justify-center"
                  >
                    −
                  </button>
                  <span className="font-headline-md text-[18px] font-bold text-ink-black w-8 text-center">
                    {orderQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOrderQty((q) => q + 1)}
                    className="w-10 h-10 border-[3px] border-ink-black font-headline-md text-[18px] font-bold hover:bg-primary-container transition-colors rounded-xl flex items-center justify-center"
                  >
                    +
                  </button>
                  <span className="font-body-md text-[14px] text-on-surface-variant ml-2">
                    = ₹{product.price * orderQty}
                  </span>
                </div>
              </div>

              {orderError && <p className="text-red-600 font-body-md text-[14px]">{orderError}</p>}
              {orderMessage && <p className="text-green-600 font-body-md text-[14px] font-medium">{orderMessage}</p>}

              <button
                type="submit"
                className="w-full bg-secondary-container text-paper-white font-button-text text-[16px] font-extrabold uppercase py-4 border-[3px] border-ink-black rounded-xl shadow-[4px_4px_0_0_#000000] hover:shadow-[0_0_0_0_#000000] hover:translate-x-[4px] hover:translate-y-[4px] transition-all mt-2"
              >
                Confirm Order — ₹{product.price * orderQty}
              </button>
            </form>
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
