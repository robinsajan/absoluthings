"use client";

import { useEffect, useState } from "react";

interface Product {
  id: string;
  name: string;
  description: string;
  price: number; // in Rupees
  image_url: string;
  is_available: boolean;
  size_details?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Cycle through these card accent backgrounds for visual variety
const CARD_BG_ACCENTS = [
  "bg-primary-container",
  "bg-paper-white",
  "bg-tertiary-fixed",
  "bg-paper-white",
  "bg-secondary-fixed",
  "bg-paper-white",
];

const IMAGE_BG_ACCENTS = [
  "bg-surface-container",
  "bg-sky-blue",
  "bg-surface-container",
  "bg-secondary-fixed",
  "bg-surface-variant",
  "bg-primary-fixed",
];

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Toast notification state
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 5000);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/products`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (err) {
      console.error("Error fetching products:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async (product: Product) => {
    const shareUrl = `${window.location.origin}/product/${product.id}`;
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

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
            <span className="font-button-text text-[14px] font-extrabold uppercase bg-primary-container text-ink-black px-4 py-2 rounded-full border-2 border-ink-black shadow-[4px_4px_0_0_#000000]">
              Products
            </span>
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
          </nav>

          {/* Mobile hamburger */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden text-ink-black p-1 text-[24px]"
            aria-label="Toggle Menu"
          >
            {isMobileMenuOpen ? "×" : "☰"}
          </button>
        </div>

        {/* Mobile Dropdown */}
        {isMobileMenuOpen && (
          <div className="md:hidden w-full bg-paper-white border-t-[4px] border-ink-black animate-fade-in">
            <div className="flex flex-col px-margin-mobile py-6 gap-4">
              <a href="/" className="font-button-text text-[14px] font-extrabold uppercase py-2 border-b-2 border-ink-black/10 text-ink-black hover:text-secondary-container" onClick={() => setIsMobileMenuOpen(false)}>
                Home
              </a>
              <span className="font-button-text text-[14px] font-extrabold uppercase py-2 border-b-2 border-ink-black/10 text-secondary-container">
                Products
              </span>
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
      <main className="flex-grow pt-20 bg-background">

        {/* ── Hero / Title Section ── */}
        <section className="w-full pt-stack-lg pb-stack-md px-margin-mobile lg:px-margin-desktop max-w-[1280px] mx-auto flex flex-col items-center justify-center text-center">
          {/* Live badge */}
          <div className="inline-flex items-center gap-2 bg-ink-black text-paper-white px-4 py-2 rounded-full font-label-bold text-[14px] font-bold uppercase border-2 border-ink-black shadow-[4px_4px_0_0_#000000] mb-stack-md rotate-[-2deg]">
            <span className="w-2 h-2 rounded-full bg-mint-green animate-pulse"></span>
            Exclusive Series
          </div>

          <h1 className="font-headline-xl text-[48px] lg:text-[64px] font-black text-ink-black uppercase max-w-4xl relative leading-[0.95]">
            The Collection
            {/* Decorative star badge */}
            <div className="absolute -top-6 -right-6 w-16 h-16 bg-primary-container rounded-full border-4 border-ink-black flex items-center justify-center rotate-12 shadow-[4px_4px_0_0_#000000]">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="currentColor" className="text-ink-black">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            </div>
          </h1>

          <blockquote className="mt-stack-md font-body-lg text-[18px] text-on-background max-w-2xl italic relative z-10 leading-relaxed">
            &ldquo;Precision is the bridge between the digital void and physical permanence.&rdquo;
            <footer className="mt-2 text-on-surface-variant font-label-bold text-[14px] font-bold not-italic">— ChatGPT</footer>
          </blockquote>

          {/* Search Bar */}
          <div className="mt-stack-md w-full max-w-md relative">
            <input
              id="product-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search the collection..."
              className="w-full pl-6 pr-14 py-4 bg-paper-white border-[3px] border-ink-black rounded-full font-body-md text-[16px] text-ink-black focus:outline-none focus:shadow-[4px_4px_0_0_#000000] transition-all shadow-[4px_4px_0_0_#000000] placeholder:text-outline"
            />
            <div className="absolute right-5 top-1/2 -translate-y-1/2 text-ink-black pointer-events-none">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </div>
          </div>
        </section>

        {/* ── Products Grid ── */}
        <section className="w-full py-stack-md px-margin-mobile lg:px-margin-desktop max-w-[1280px] mx-auto">
          {isLoading ? (
            /* Skeleton loading grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-stack-md lg:gap-gutter">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="bg-paper-white border-[4px] border-ink-black rounded-[32px] shadow-[8px_8px_0_0_#000000] overflow-hidden animate-pulse">
                  <div className="h-64 bg-surface-container border-b-[4px] border-ink-black"></div>
                  <div className="p-6 flex flex-col gap-3 bg-surface-container-low">
                    <div className="h-6 bg-surface-container rounded-lg w-3/4"></div>
                    <div className="h-4 bg-surface-container rounded-lg w-1/2"></div>
                    <div className="h-12 bg-surface-container rounded-xl mt-2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-20 flex flex-col items-center gap-6">
              <div className="w-24 h-24 bg-primary-container border-[4px] border-ink-black rounded-[32px] rotate-12 shadow-[8px_8px_0_0_#000000] flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-ink-black">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </div>
              <div>
                <p className="font-headline-md text-[24px] font-bold uppercase text-ink-black mb-2">
                  {searchQuery ? "No Products Found" : "No Products Yet"}
                </p>
                <p className="font-body-md text-[16px] text-on-surface-variant">
                  {searchQuery ? `No results for "${searchQuery}"` : "Check back soon for new things!"}
                </p>
              </div>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="font-button-text text-[14px] font-extrabold uppercase text-ink-black bg-primary-container px-6 py-3 rounded-full border-[3px] border-ink-black shadow-[4px_4px_0_0_#000000] hover:shadow-[0_0_0_0_#000000] hover:translate-x-[4px] hover:translate-y-[4px] transition-all"
                >
                  Clear Search
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-stack-md lg:gap-gutter auto-rows-fr">
              {filteredProducts.map((product, idx) => {
                const cardBg = CARD_BG_ACCENTS[idx % CARD_BG_ACCENTS.length];
                const imgBg = IMAGE_BG_ACCENTS[idx % IMAGE_BG_ACCENTS.length];
                // Stagger effect: offset only the second card to add neo-brutalist asymmetry without row overlap
                const staggerClass = idx === 1 ? "lg:translate-y-8" : "";

                return (
                  <article
                    key={product.id}
                    className={`group bg-paper-white border-[3px] sm:border-[4px] border-ink-black rounded-[20px] sm:rounded-[32px] shadow-[8px_8px_0_0_#000000] hover:shadow-[2px_2px_0_0_#000000] hover:translate-x-[6px] hover:translate-y-[6px] transition-all duration-200 flex flex-col overflow-hidden relative ${staggerClass}`}
                  >
                    {/* Badges */}
                    <div className="absolute top-2 left-2 sm:top-4 sm:left-4 z-30 flex gap-1 sm:gap-2">
                      {product.is_available ? (
                        <span className="bg-mint-green text-ink-black px-2 py-0.5 sm:px-3 sm:py-1 rounded-full font-label-bold text-[9px] sm:text-[12px] font-bold border-2 border-ink-black">
                          IN STOCK
                        </span>
                      ) : (
                        <span className="bg-primary-container text-ink-black px-2 py-0.5 sm:px-3 sm:py-1 rounded-full font-label-bold text-[9px] sm:text-[12px] font-bold border-2 border-ink-black">
                          WAITLIST
                        </span>
                      )}
                      <span className="bg-paper-white text-ink-black px-2 py-0.5 sm:px-3 sm:py-1 rounded-full font-label-bold text-[9px] sm:text-[12px] font-bold border-2 border-ink-black">
                        {product.id}
                      </span>
                    </div>

                    {/* Share button */}
                    <button
                      onClick={() => handleShare(product)}
                      className="absolute top-2 right-2 sm:top-4 sm:right-4 z-30 w-7 h-7 sm:w-9 sm:h-9 bg-paper-white border-2 border-ink-black rounded-full flex items-center justify-center shadow-[2px_2px_0_0_#000000] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
                      aria-label={`Share ${product.name}`}
                      title="Share"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-ink-black w-[12px] h-[12px] sm:w-[14px] sm:h-[14px]">
                        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                      </svg>
                    </button>

                    {/* Product Image */}
                    <div className={`h-36 sm:h-64 ${imgBg} border-b-[3px] sm:border-b-[4px] border-ink-black overflow-hidden relative`}>
                      <a href={`/product/${product.id}`} className="w-full h-full block">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 relative z-0"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-surface-container">
                            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-on-surface-variant opacity-40">
                              <rect x="3" y="3" width="18" height="18" rx="2"/><path d="m9 9 6 6m0-6-6 6"/>
                            </svg>
                          </div>
                        )}
                      </a>
                    </div>

                    {/* Card Body */}
                    <div className={`p-3 sm:p-6 flex flex-col flex-grow ${cardBg} justify-between gap-2 sm:gap-4`}>
                      <h2 className="font-headline-md text-[15px] sm:text-[24px] font-bold text-ink-black uppercase leading-tight">
                        <a href={`/product/${product.id}`} className="hover:underline decoration-4 underline-offset-2">
                          {product.name}
                        </a>
                      </h2>

                      <div className="flex justify-between items-end sm:flex-col sm:items-stretch mt-auto gap-2">
                        {/* Price & Size Details */}
                        <div className="flex flex-col gap-0.5 sm:gap-1.5 min-w-0">
                          <span className="font-headline-md text-[14px] sm:text-[24px] font-bold text-ink-black">₹{product.price}</span>
                          {product.size_details && (
                            <p className="font-label-bold text-[9px] sm:text-[14px] font-bold text-ink-black/80 truncate">
                              Size: {product.size_details}
                            </p>
                          )}
                        </div>

                        {/* Action Button */}
                        <a
                          href={`/product/${product.id}`}
                          className="w-9 h-9 sm:w-full sm:h-auto border-[3px] sm:border-[4px] border-ink-black rounded-full sm:rounded-xl py-0 sm:py-3 font-button-text text-[14px] sm:text-[16px] font-extrabold uppercase shadow-[2px_2px_0_0_#000000] sm:shadow-[4px_4px_0_0_#000000] hover:shadow-none hover:translate-x-[2px] sm:hover:translate-x-[4px] hover:translate-y-[2px] sm:hover:translate-y-[4px] transition-all flex items-center justify-center gap-1 sm:gap-2 bg-secondary-container text-paper-white group-hover:bg-ink-black flex-shrink-0"
                        >
                          <span className="hidden sm:inline">{product.is_available ? "View & Order" : "Join Waitlist"}</span>
                          <span className="sm:hidden font-black text-[16px] leading-none">→</span>
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="hidden sm:block w-[18px] h-[18px]">
                            {product.is_available ? (
                              <>
                                <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                              </>
                            ) : (
                              <>
                                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                                <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                              </>
                            )}
                          </svg>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* Decorative "Coming Soon" filler card */}
              <article className="bg-primary-container border-[3px] sm:border-[4px] border-ink-black rounded-[20px] sm:rounded-[32px] shadow-[8px_8px_0_0_#000000] p-4 sm:p-8 flex flex-col items-center justify-center text-center relative overflow-hidden h-full min-h-[200px] sm:min-h-[400px]">
                {/* Grid SVG pattern */}
                <div className="absolute inset-0 opacity-10 pointer-events-none">
                  <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="black" strokeWidth="2"></path>
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#grid)"></rect>
                  </svg>
                </div>

                <div className="w-12 h-12 sm:w-24 sm:h-24 bg-paper-white rounded-full border-2 sm:border-4 border-ink-black shadow-[4px_4px_0_0_#000000] flex items-center justify-center mb-4 sm:mb-6 relative z-10 animate-bounce">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-secondary-container w-[24px] h-[24px] sm:w-[48px] sm:h-[48px]">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
                  </svg>
                </div>
                <h3 className="font-headline-md text-[15px] sm:text-[24px] font-bold text-ink-black uppercase mb-2 sm:mb-4 relative z-10">
                  More Things<br/>Coming Soon
                </h3>
                <p className="font-body-md text-[12px] sm:text-[16px] text-on-primary-container relative z-10 leading-relaxed">
                  We&apos;re always building new physical permanence in the void.
                </p>
              </article>
            </div>
          )}
        </section>

        {/* ── Process / Features Band ── */}
        <section className="w-full py-stack-lg px-margin-mobile lg:px-margin-desktop bg-surface-container border-t-[4px] border-b-[4px] border-ink-black mt-stack-lg">
          <div className="max-w-[1280px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-stack-md divide-y-4 md:divide-y-0 md:divide-x-4 divide-ink-black/20">
              <div className="flex flex-col gap-4 md:pr-gutter py-6 md:py-0">
                <span className="font-label-bold text-[14px] font-bold bg-ink-black text-paper-white px-3 py-1.5 rounded-lg w-fit">01 / IDEATION</span>
                <h3 className="font-headline-md text-[24px] font-bold text-ink-black uppercase">Digital to Physical</h3>
                <p className="font-body-md text-[16px] text-on-surface-variant leading-relaxed">Simply bring your designs or choose your parameters, and we take care of moving it seamlessly from a screen into your hands.</p>
              </div>
              <div className="flex flex-col gap-4 md:px-gutter py-6 md:py-0">
                <span className="font-label-bold text-[14px] font-bold bg-ink-black text-paper-white px-3 py-1.5 rounded-lg w-fit">02 / CRAFT</span>
                <h3 className="font-headline-md text-[24px] font-bold text-ink-black uppercase">Clean, Crisp Finishes</h3>
                <p className="font-body-md text-[16px] text-on-surface-variant leading-relaxed">We focus on exceptional execution. Every single item is printed with close care so that the final object looks smooth and handles beautifully.</p>
              </div>
              <div className="flex flex-col gap-4 md:pl-gutter py-6 md:py-0">
                <span className="font-label-bold text-[14px] font-bold bg-ink-black text-paper-white px-3 py-1.5 rounded-lg w-fit">03 / PURPOSE</span>
                <h3 className="font-headline-md text-[24px] font-bold text-ink-black uppercase">Built for Utility</h3>
                <p className="font-body-md text-[16px] text-on-surface-variant leading-relaxed">Whether you are trying to make a highly useful organizational holder or custom structural piece, we emphasize everyday real-world utility.</p>
              </div>
            </div>
          </div>
        </section>

      </main>

      {/* ── Footer ── */}
      <footer className="w-full bg-primary-container border-t-[4px] border-ink-black py-stack-lg">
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

      <style>{`
        @keyframes toastProgress {
          from { width: 100%; }
          to   { width: 0%; }
        }
      `}</style>
    </div>
  );
}
