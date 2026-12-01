"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  images: string[];
  is_available: boolean;
  size_details: string;
  store_id?: string;
  categories?: string[];
}

export default function AdminPage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [loading, setLoading] = useState(true);

  // Auth form states
  const [loginEmail, setLoginEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Catalog state
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  // Form states for Add/Edit
  const [prodId, setProdId] = useState("");
  const [prodName, setProdName] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodPrice, setProdPrice] = useState(0);
  const [prodSize, setProdSize] = useState("");
  const [prodAvailable, setProdAvailable] = useState(true);
  const [prodPrimaryImage, setProdPrimaryImage] = useState("");
  const [prodGalleryImages, setProdGalleryImages] = useState<string[]>([]);
  const [prodStoreId, setProdStoreId] = useState<"absoluthings" | "trinity">("absoluthings");
  const [storeFilter, setStoreFilter] = useState<"all" | "absoluthings" | "trinity">("all");
  const [categories, setCategories] = useState<string[]>([]);
  const [prodCategory, setProdCategory] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);
  const [categorySaving, setCategorySaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSaving, setFormSaving] = useState(false);

  // Image Cropper / Adjuster state
  const [cropperOpen, setCropperOpen] = useState(false);
  const [cropSrc, setCropSrc] = useState<string>("");
  const [cropZoom, setCropZoom] = useState<number>(1);
  const [cropRotation, setCropRotation] = useState<number>(0);

  const [cropTarget, setCropTarget] = useState<"primary" | "gallery" | null>(null);
  const [galleryIndexToReplace, setGalleryIndexToReplace] = useState<number | null>(null);
  
  // Crop drag state
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const galleryFileInputRef = useRef<HTMLInputElement | null>(null);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    const token = localStorage.getItem("auth_token");
    const email = localStorage.getItem("auth_email");
    if (!token || !email) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/check`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setIsAuthenticated(true);
        setIsAdmin(true);
        setUserEmail(email);
        fetchProducts();
      } else {
        localStorage.removeItem("auth_token");
        localStorage.removeItem("auth_email");
      }
    } catch (err) {
      console.error("Auth check failed", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem("auth_token");
      const res = await fetch(`${API_BASE_URL}/api/admin/products`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
        await fetchCategories();
      }
    } catch (err) {
      console.error("Failed to fetch products", err);
    }
  };

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem("auth_token");
      const res = await fetch(`${API_BASE_URL}/api/admin/trinity/categories`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Could not load Trinity categories.");
      setCategories(await res.json());
      setCategoryError("");
    } catch (err) { setCategoryError(err instanceof Error ? err.message : "Could not load categories."); }
  };

  const createCategory = async () => {
    setCategorySaving(true);
    setCategoryError("");
    try {
      const token = localStorage.getItem("auth_token");
      const res = await fetch(`${API_BASE_URL}/api/admin/trinity/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: newCategory.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create category.");
      setNewCategory("");
      await fetchCategories();
    } catch (err) { setCategoryError(err instanceof Error ? err.message : "Could not create category."); }
    finally { setCategorySaving(false); }
  };

  const deleteCategory = async (name: string) => {
    if (!window.confirm(`Delete category "${name}"? Products must be moved to another category first.`)) return;
    setDeletingCategory(name);
    setCategoryError("");
    try {
      const token = localStorage.getItem("auth_token");
      const res = await fetch(`${API_BASE_URL}/api/admin/trinity/categories`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete category.");
      if (prodCategory === name) setProdCategory("");
      await fetchCategories();
    } catch (err) { setCategoryError(err instanceof Error ? err.message : "Could not delete category."); }
    finally { setDeletingCategory(null); }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/otp/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail }),
      });
      if (res.ok) {
        setOtpSent(true);
      } else {
        const data = await res.json();
        setAuthError(data.error || "Failed to request OTP.");
      }
    } catch (err) {
      setAuthError("Network error. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, code: otpCode }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.is_admin) {
          localStorage.setItem("auth_token", data.token);
          localStorage.setItem("auth_email", data.email);
          setIsAuthenticated(true);
          setIsAdmin(true);
          setUserEmail(data.email);
          fetchProducts();
        } else {
          setAuthError("Access Denied: This email does not have admin permissions.");
        }
      } else {
        setAuthError(data.error || "Failed to verify OTP.");
      }
    } catch (err) {
      setAuthError("Network error. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_email");
    setIsAuthenticated(false);
    setIsAdmin(false);
    setUserEmail("");
  };

  // Open Edit Form
  const startEdit = (product: Product) => {
    setSelectedProduct(product);
    setProdId(product.id);
    setProdCategory(product.categories?.[0] || "");
    setProdName(product.name);
    setProdDesc(product.description || "");
    setProdPrice(product.price);
    setProdSize(product.size_details || "");
    setProdAvailable(product.is_available);
    setProdPrimaryImage(product.image_url || "");
    setProdGalleryImages(product.images || []);
    setProdStoreId((product.store_id as "absoluthings" | "trinity") || "absoluthings");
    setIsEditing(true);
    setIsAdding(false);
    setFormError("");
  };

  // Open Add Form
  const startAdd = () => {
    setSelectedProduct(null);
    setProdId("");
    setProdName("");
    setProdDesc("");
    setProdPrice(0);
    setProdSize("");
    setProdAvailable(true);
    setProdPrimaryImage("");
    setProdGalleryImages([]);
    setProdStoreId(storeFilter === "trinity" ? "trinity" : "absoluthings");
    setProdCategory("");
    setIsAdding(true);
    setIsEditing(false);
    setFormError("");
  };

  const toggleAvailability = async (product: Product) => {
    const token = localStorage.getItem("auth_token");
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/products/${product.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_available: !product.is_available }),
      });
      if (res.ok) {
        fetchProducts();
      }
    } catch (err) {
      console.error("Failed to toggle availability", err);
    }
  };

  const deleteProduct = async (productId: string) => {
    if (!confirm(`Are you sure you want to delete product "${productId}"?`)) return;

    const token = localStorage.getItem("auth_token");
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/products/${productId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        fetchProducts();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete product");
      }
    } catch (err) {
      console.error("Failed to delete product", err);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (prodStoreId === "trinity" && !categories.includes(prodCategory)) {
      setFormError("Select a Trinity category before saving.");
      return;
    }
    setFormSaving(true);

    const token = localStorage.getItem("auth_token");
    const payload = {
      id: prodId,
      name: prodName,
      description: prodDesc,
      price: prodPrice,
      size_details: prodSize,
      is_available: prodAvailable,
      image_url: prodPrimaryImage,
      images: prodGalleryImages,
      store_id: prodStoreId,
      categories: prodStoreId === "trinity" ? [prodCategory] : [],
    };

    try {
      let res;
      if (isAdding) {
        res = await fetch(`${API_BASE_URL}/api/admin/products`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch(`${API_BASE_URL}/api/admin/products/${selectedProduct?.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
      }

      if (res.ok) {
        setIsAdding(false);
        setIsEditing(false);
        fetchProducts();
      } else {
        const data = await res.json();
        setFormError(data.error || "Failed to save product details.");
      }
    } catch (err) {
      setFormError("Network error. Please check your connection.");
    } finally {
      setFormSaving(false);
    }
  };

  // Image Upload & Crop handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, target: "primary" | "gallery", index?: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setCropSrc(reader.result as string);
      setCropTarget(target);
      setGalleryIndexToReplace(index !== undefined ? index : null);
      setCropZoom(1);
      setCropRotation(0);

      setCropOffset({ x: 0, y: 0 });
      setCropperOpen(true);
    };
    reader.readAsDataURL(file);
  };

  // Canvas draw logic — crop, zoom, pan, and rotation
  useEffect(() => {
    if (!cropperOpen || !cropSrc || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.src = cropSrc;
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.translate(canvas.width / 2 + cropOffset.x, canvas.height / 2 + cropOffset.y);
      ctx.rotate((cropRotation * Math.PI) / 180);
      const scale = Math.max(canvas.width / img.width, canvas.height / img.height) * cropZoom;
      ctx.scale(scale, scale);
      ctx.drawImage(img, -img.width / 2, -img.height / 2, img.width, img.height);
      ctx.restore();

      // Rule-of-thirds grid lines
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 1;
      const w3 = canvas.width / 3;
      const h3 = canvas.height / 3;
      for (let i = 1; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(w3 * i, 0); ctx.lineTo(w3 * i, canvas.height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, h3 * i); ctx.lineTo(canvas.width, h3 * i); ctx.stroke();
      }

      // Crop border
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
    };
  }, [cropperOpen, cropSrc, cropZoom, cropRotation, cropOffset]);

  // Mouse drag (desktop)
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX - cropOffset.x, y: e.clientY - cropOffset.y };
  };
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setCropOffset({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
  };
  const handleMouseUp = () => setIsDragging(false);

  // Touch drag (mobile)
  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    const t = e.touches[0];
    setIsDragging(true);
    dragStart.current = { x: t.clientX - cropOffset.x, y: t.clientY - cropOffset.y };
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault();
    if (!isDragging) return;
    const t = e.touches[0];
    setCropOffset({ x: t.clientX - dragStart.current.x, y: t.clientY - dragStart.current.y });
  };
  const handleTouchEnd = () => setIsDragging(false);

  const handleCropSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob(async (blob) => {
      if (!blob) return;

      const formData = new FormData();
      formData.append("image", blob, "uploaded_image.png");

      const token = localStorage.getItem("auth_token");
      try {
        const res = await fetch(`${API_BASE_URL}/api/admin/upload`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        if (res.ok) {
          const data = await res.json();
          if (cropTarget === "primary") {
            setProdPrimaryImage(data.image_url);
          } else if (cropTarget === "gallery") {
            if (galleryIndexToReplace !== null && galleryIndexToReplace !== undefined) {
              const updated = [...prodGalleryImages];
              updated[galleryIndexToReplace] = data.image_url;
              setProdGalleryImages(updated);
            } else {
              setProdGalleryImages([...prodGalleryImages, data.image_url]);
            }
          }
          setCropperOpen(false);
        } else {
          alert("Image upload failed.");
        }
      } catch (err) {
        alert("Upload error.");
      }
    }, "image/png");
  };

  const removeGalleryImage = (idx: number) => {
    setProdGalleryImages(prodGalleryImages.filter((_, i) => i !== idx));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center py-20 bg-background font-body-md">
        <div className="text-ink-black font-label-bold text-[14px] font-bold animate-pulse tracking-[0.2em] uppercase">
          Verifying Admin Access...
        </div>
      </div>
    );
  }

  // ── LOGIN SCREEN ──
  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <main className="max-w-[480px] w-full bg-paper-white border-[4px] border-ink-black rounded-[32px] p-8 md:p-10 shadow-[12px_12px_0_0_#000000] relative">
          {/* Top warning ribbon */}
          <div className="absolute -top-6 left-6 bg-secondary-container text-paper-white font-label-bold text-[12px] font-bold px-4 py-2 border-[3px] border-ink-black rounded-full shadow-[3px_3px_0_0_#000000] uppercase tracking-wider">
            Admin Area
          </div>

          <h1 className="font-headline-lg text-[32px] font-black uppercase tracking-tight mb-2 mt-2 text-ink-black leading-none">
            Secret Portal
          </h1>
          <p className="font-label-bold text-[12px] font-bold text-on-surface-variant mb-8 uppercase tracking-widest">
            Absoluthings Catalog Console
          </p>

          {authError && (
            <div className="mb-6 p-4 bg-error-container border-[3px] border-ink-black text-on-error-container font-body-md text-[14px] rounded-xl flex items-start gap-2.5">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="flex-shrink-0 mt-0.5">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <span>{authError}</span>
            </div>
          )}

          {!otpSent ? (
            <form onSubmit={handleRequestOtp} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label htmlFor="email" className="font-label-bold text-[12px] font-bold uppercase tracking-wider text-ink-black">
                  Admin Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  placeholder="admin@absoluthings.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-body-md text-[15px] bg-background focus:bg-paper-white transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-secondary-container text-paper-white font-button-text text-[15px] font-extrabold py-4 border-[3px] border-ink-black rounded-xl shadow-[4px_4px_0_0_#000000] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px] transition-all disabled:opacity-50 mt-2 cursor-pointer"
              >
                {authLoading ? "Sending OTP..." : "Request Admin OTP"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label className="font-label-bold text-[12px] font-bold uppercase tracking-wider text-ink-black">
                  Verification Code
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-label-bold text-[18px] text-center tracking-[0.4em] bg-background focus:bg-paper-white transition-colors font-bold"
                />
                <p className="text-[12px] text-on-surface-variant font-body-md mt-1">
                  Sent to <span className="font-bold text-ink-black">{loginEmail}</span>. Check your inbox.
                </p>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-ink-black text-paper-white font-button-text text-[15px] font-extrabold py-4 border-[3px] border-ink-black rounded-xl shadow-[4px_4px_0_0_#ffd700] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px] transition-all disabled:opacity-50 mt-2 cursor-pointer"
              >
                {authLoading ? "Verifying..." : "Verify & Access Panel"}
              </button>

              <button
                type="button"
                onClick={() => setOtpSent(false)}
                className="text-[13px] font-label-bold text-on-surface-variant tracking-wider uppercase hover:text-secondary-container transition-colors text-center cursor-pointer mt-1"
              >
                Change Email
              </button>
            </form>
          )}
        </main>
      </div>
    );
  }

  // ── ADMIN DASHBOARD ──
  return (
    <div className="bg-background text-on-background min-h-screen flex flex-col font-body-md">
      <main className="flex-grow w-full">
        <div className="max-w-[1100px] mx-auto px-margin-mobile lg:px-margin-desktop py-12">
          
          {/* Header */}
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center border-b-[4px] border-ink-black pb-8 mb-10 gap-4">
            <div>
              <h1 className="font-headline-xl text-[48px] font-black uppercase leading-none text-ink-black">
                absoluThings
              </h1>
              <p className="font-label-bold text-[12px] font-bold text-secondary-container tracking-widest uppercase mt-2">
                Catalog Administration | {userEmail}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <a
                href="/"
                className="bg-paper-white border-[3px] border-ink-black font-button-text text-[12px] font-bold uppercase tracking-wider py-2.5 px-5 rounded-full shadow-[3px_3px_0_0_#000000] hover:shadow-none hover:translate-x-[3px] hover:translate-y-[3px] transition-all cursor-pointer flex items-center gap-2"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-ink-black">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                  <polyline points="9 22 9 12 15 12 15 22"/>
                </svg>
                Home
              </a>
              <button
                onClick={handleLogout}
                className="bg-paper-white border-[3px] border-red-600 text-red-600 font-button-text text-[12px] font-bold uppercase tracking-wider py-2.5 px-6 rounded-full shadow-[3px_3px_0_0_#93000a] hover:shadow-none hover:translate-x-[3px] hover:translate-y-[3px] transition-all cursor-pointer"
              >
                Logout Console
              </button>
            </div>
          </header>

          {/* Catalog Control list view */}
          {!isEditing && !isAdding ? (
            <div>
              <div className="flex justify-between items-center mb-8">
                <h2 className="font-headline-lg text-[28px] font-bold uppercase text-ink-black">Product Catalog</h2>
                <button
                  onClick={startAdd}
                  className="bg-primary-container text-ink-black border-[3px] border-ink-black font-button-text text-[14px] font-extrabold py-3.5 px-6 rounded-full shadow-[4px_4px_0_0_#000000] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px] transition-all cursor-pointer"
                >
                  + Add Product
                </button>
              </div>

              {/* Store Filter Tabs */}
              <div className="flex gap-2 mb-6 flex-wrap">
                {(["all", "absoluthings", "trinity"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setStoreFilter(f)}
                    className={`font-button-text text-[12px] font-bold uppercase tracking-wider py-2 px-5 rounded-full border-[2px] border-ink-black transition-all cursor-pointer ${
                      storeFilter === f
                        ? "bg-ink-black text-paper-white shadow-none"
                        : "bg-paper-white text-ink-black shadow-[2px_2px_0_0_#000] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5"
                    }`}
                  >
                    {f === "all" ? "All Stores" : f === "absoluthings" ? "AbsoluThings" : "Trinity"}
                    <span className="ml-1.5 bg-ink-black/10 px-1.5 py-0.5 rounded-full text-[10px]">
                      {f === "all" ? products.length : products.filter((p) => (p.store_id || "absoluthings") === f).length}
                    </span>
                  </button>
                ))}
              </div>

              {storeFilter === "trinity" && (
                <div className="mb-6 border-[3px] border-amber-700 rounded-xl p-5 bg-amber-50">
                  <h3 className="font-bold mb-3">Trinity Categories</h3>
                  <div className="flex gap-3 flex-wrap">
                    <input aria-label="New Trinity category" maxLength={100} value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="New category name" className="border-2 rounded-lg p-2" />
                    <button type="button" disabled={categorySaving || !newCategory.trim()} onClick={createCategory} className="bg-amber-700 text-white rounded-lg px-4 py-2 disabled:opacity-50">{categorySaving ? "Creating..." : "Create Category"}</button>
                  </div>
                  {categoryError && <p role="alert" className="text-red-700 mt-2">{categoryError}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {categories.map((category) => (
                      <span key={category} className="inline-flex items-center gap-2 rounded-full border border-amber-700 bg-white px-3 py-1 text-sm">
                        {category}
                        <button type="button" aria-label={`Delete category ${category}`} title="Delete category" disabled={deletingCategory !== null || categorySaving} onClick={() => deleteCategory(category)} className="inline-flex items-center justify-center rounded-full w-7 h-7 text-lg text-red-700 hover:bg-red-50 disabled:opacity-50">
                          {deletingCategory === category ? "…" : "×"}
                        </button>
                      </span>
                    ))}
                    {!categories.length && <p className="text-sm">Create a category before adding Trinity products.</p>}
                  </div>
                </div>
              )}

              {/* Catalog Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {products
                  .filter((p) => storeFilter === "all" || (p.store_id || "absoluthings") === storeFilter)
                  .map((prod) => (
                  <div
                    key={prod.id}
                    className="border-[4px] border-ink-black bg-paper-white p-5 rounded-[32px] flex gap-5 shadow-[8px_8px_0_0_#000000] hover:shadow-[4px_4px_0_0_#000000] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden"
                  >
                    {/* Store badge */}
                    <span className={`absolute top-3 right-3 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      (prod.store_id || "absoluthings") === "trinity"
                        ? "bg-amber-100 border-amber-400 text-amber-800"
                        : "bg-blue-100 border-blue-400 text-blue-800"
                    }`}>
                      {(prod.store_id || "absoluthings") === "trinity" ? "Trinity" : "AbsoluThings"}
                    </span>
                    <div className="w-24 h-24 bg-surface-container border-2 border-ink-black rounded-2xl flex-shrink-0 relative overflow-hidden flex items-center justify-center p-1">
                      {prod.image_url ? (
                        <img
                          src={prod.image_url}
                          alt={prod.name}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] text-on-surface-variant uppercase font-label-bold">
                          No Image
                        </div>
                      )}
                    </div>

                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between">
                          <h3 className="font-headline-md text-[18px] font-bold uppercase text-ink-black leading-tight">{prod.name}</h3>
                          <span className="font-headline-md text-[18px] font-bold text-ink-black">₹{prod.price}</span>
                        </div>
                        <p className="font-label-bold text-[12px] font-bold text-on-surface-variant mt-1.5 uppercase">
                          ID: <code className="font-bold bg-primary-container px-2 py-0.5 border border-ink-black rounded">{prod.id}</code>
                          {prod.size_details && ` | Size: ${prod.size_details}`}
                        </p>
                        
                        {/* Availability toggle */}
                        <div className="mt-3">
                          <span
                            onClick={() => toggleAvailability(prod)}
                            className={`inline-flex items-center gap-1.5 font-label-bold text-[11px] font-bold uppercase py-1.5 px-3 rounded-full border-2 border-ink-black cursor-pointer select-none transition-all duration-200 shadow-[2px_2px_0_0_#000000] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 ${
                              prod.is_available
                                ? "bg-mint-green text-ink-black"
                                : "bg-primary-fixed-dim text-ink-black"
                            }`}
                            title="Click to toggle status"
                          >
                            <span className={`w-2 h-2 rounded-full border border-ink-black ${prod.is_available ? "bg-ink-black" : "bg-paper-white"}`}></span>
                            {prod.is_available ? "Order Now" : "Waiting List / Hidden"}
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-4 border-t-2 border-ink-black/10 pt-3 mt-4">
                        <button
                          onClick={() => startEdit(prod)}
                          className="text-[12px] font-label-bold uppercase text-secondary-container hover:text-ink-black font-bold transition-colors cursor-pointer"
                        >
                          Edit Details
                        </button>
                        <button
                          onClick={() => deleteProduct(prod.id)}
                          className="text-[12px] font-label-bold uppercase text-red-600 hover:text-red-800 font-bold transition-colors cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {products.length === 0 && (
                  <div className="col-span-full border-[3px] border-dashed border-ink-black/20 rounded-[32px] py-16 text-center font-label-bold text-[14px] font-bold text-on-surface-variant uppercase tracking-widest bg-paper-white">
                    No products in database. Add a product above to get started.
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ── ADD/EDIT FORM CONTAINER ── */
            <div className="border-[4px] border-ink-black bg-paper-white p-6 md:p-10 rounded-[48px] shadow-[12px_12px_0_0_#000000]">
              <div className="flex justify-between items-center border-b-2 border-ink-black/10 pb-5 mb-8">
                <h2 className="font-headline-lg text-[24px] font-black uppercase text-ink-black leading-tight">
                  {isAdding ? "Add New Product" : `Edit Product details (${prodId})`}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(false);
                    setIsEditing(false);
                  }}
                  className="font-button-text text-[11px] font-bold uppercase border-2 border-ink-black py-1.5 px-4 rounded-full hover:bg-primary-container transition-colors cursor-pointer"
                >
                  Back to Catalog
                </button>
              </div>

              {formError && (
                <div className="mb-6 p-4 bg-error-container border-[3px] border-ink-black text-on-error-container font-body-md text-[14px] rounded-xl text-center">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSaveProduct} className="flex flex-col gap-6">
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  
                  {/* Left Form Block */}
                  <div className="flex flex-col gap-5">
                    <div className="flex flex-col gap-2">
                      <label htmlFor="prod-name" className="font-label-bold text-[14px] font-bold uppercase text-ink-black">
                        Product Name
                      </label>
                      <input
                        id="prod-name"
                        type="text"
                        required
                        placeholder="e.g. BlockIcon: Jesus"
                        value={prodName}
                        onChange={(e) => setProdName(e.target.value)}
                        className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-body-md text-[15px] bg-background focus:bg-paper-white transition-colors"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-2">
                        <label htmlFor="prod-price" className="font-label-bold text-[14px] font-bold uppercase text-ink-black">
                          Price (in Rupees)
                        </label>
                        <input
                          id="prod-price"
                          type="number"
                          required
                          min={0}
                          placeholder="199"
                          value={prodPrice || ""}
                          onChange={(e) => setProdPrice(Number(e.target.value))}
                          className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-body-md text-[15px] bg-background focus:bg-paper-white transition-colors"
                        />
                      </div>

                      <div className="flex flex-col gap-2">
                        <label htmlFor="prod-size" className="font-label-bold text-[14px] font-bold uppercase text-ink-black">
                          Dimensions / Size details
                        </label>
                        <input
                          id="prod-size"
                          type="text"
                          placeholder="e.g. 60mm Figure"
                          value={prodSize}
                          onChange={(e) => setProdSize(e.target.value)}
                          className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-body-md text-[15px] bg-background focus:bg-paper-white transition-colors"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-3 border-[3px] border-ink-black bg-primary-container/20 p-4 rounded-2xl">
                      <input
                        type="checkbox"
                        id="isAvailable"
                        checked={prodAvailable}
                        onChange={(e) => setProdAvailable(e.target.checked)}
                        className="w-5 h-5 cursor-pointer accent-ink-black"
                      />
                      <label htmlFor="isAvailable" className="font-label-bold text-[12px] font-bold uppercase text-ink-black select-none cursor-pointer">
                        Make available immediately (Order Now status)
                      </label>
                    </div>

                    {/* Store Selector */}
                    <div className="flex flex-col gap-2">
                      <label className="font-label-bold text-[14px] font-bold uppercase text-ink-black">
                        Display On Store
                      </label>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => setProdStoreId("absoluthings")}
                          className={`flex-1 py-3 px-4 rounded-xl border-[3px] border-ink-black font-button-text text-[13px] font-bold uppercase tracking-wide transition-all cursor-pointer ${
                            prodStoreId === "absoluthings"
                              ? "bg-ink-black text-paper-white shadow-none"
                              : "bg-paper-white text-ink-black shadow-[3px_3px_0_0_#000] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5"
                          }`}
                        >
                          AbsoluThings
                        </button>
                        <button
                          type="button"
                          onClick={() => setProdStoreId("trinity")}
                          className={`flex-1 py-3 px-4 rounded-xl border-[3px] font-button-text text-[13px] font-bold uppercase tracking-wide transition-all cursor-pointer ${
                            prodStoreId === "trinity"
                              ? "bg-amber-700 border-amber-700 text-white shadow-none"
                              : "bg-amber-50 border-amber-700 text-amber-800 shadow-[3px_3px_0_0_#b45309] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5"
                          }`}
                        >
                          ✝ Trinity
                        </button>
                      </div>
                      <p className="text-[11px] text-on-surface-variant font-body-md">
                        {prodStoreId === "trinity"
                          ? "This product will appear only on the Trinity sacred decor storefront."
                          : "This product will appear only on the AbsoluThings storefront."}
                      </p>
                    </div>


                    <div className="flex flex-col gap-2">
                      {prodStoreId === "trinity" && (
                        <div className="flex flex-col gap-2 mb-4">
                          <label htmlFor="prod-category" className="font-bold">Trinity Category *</label>
                          <select id="prod-category" required value={prodCategory} onChange={(e) => setProdCategory(e.target.value)} className="border-[3px] border-ink-black rounded-xl px-4 py-3">
                            <option value="">Select a category</option>
                            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                          </select>
                          <p className="text-sm">Create categories in the Trinity tab before assigning products.</p>
                          {categoryError && <p role="alert" className="text-red-700">{categoryError}</p>}
                        </div>
                      )}
                      <label htmlFor="prod-desc" className="font-label-bold text-[14px] font-bold uppercase text-ink-black">
                        Product Description
                      </label>
                      <textarea
                        id="prod-desc"
                        rows={4}
                        placeholder="Describe the product details..."
                        value={prodDesc}
                        onChange={(e) => setProdDesc(e.target.value)}
                        className="w-full px-4 py-3 border-[3px] border-ink-black rounded-xl outline-none font-body-md text-[15px] bg-background focus:bg-paper-white transition-colors resize-none"
                      />
                    </div>
                  </div>

                  {/* Right Form Block (Image management) */}
                  <div className="flex flex-col gap-6">
                    
                    {/* Primary Image */}
                    <div className="border-[3px] border-ink-black bg-surface-container/20 p-5 flex flex-col gap-4 rounded-[24px]">
                      <h3 className="font-label-bold text-[12px] font-bold uppercase text-ink-black">
                        Primary Display Image
                      </h3>

                      <div className="flex gap-4 items-center flex-wrap sm:flex-nowrap">
                        <div className="w-24 h-24 bg-paper-white border-[3px] border-ink-black rounded-2xl flex-shrink-0 flex items-center justify-center overflow-hidden p-1">
                          {prodPrimaryImage ? (
                            <img
                              src={prodPrimaryImage}
                              alt="Primary Product display"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-[10px] uppercase font-label-bold text-on-surface-variant">Empty</span>
                          )}
                        </div>

                        <div className="flex flex-col gap-2 w-full">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="bg-secondary-container text-paper-white font-button-text text-[12px] font-extrabold uppercase py-2.5 px-4 rounded-xl border-[2px] border-ink-black shadow-[3px_3px_0_0_#000000] hover:shadow-none hover:translate-x-[3px] hover:translate-y-[3px] transition-all cursor-pointer w-fit"
                          >
                            Upload & Crop Primary Image
                          </button>
                          <input
                            type="file"
                            ref={fileInputRef}
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileChange(e, "primary")}
                          />
                          <input
                            type="text"
                            placeholder="Or paste external URL"
                            value={prodPrimaryImage}
                            onChange={(e) => setProdPrimaryImage(e.target.value)}
                            className="w-full px-3 py-2 border-2 border-ink-black rounded-lg text-xs focus:outline-none font-body-md"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Gallery Images */}
                    <div className="border-[3px] border-ink-black bg-surface-container/20 p-5 flex flex-col gap-4 rounded-[24px]">
                      <div className="flex justify-between items-center flex-wrap gap-2">
                        <h3 className="font-label-bold text-[12px] font-bold uppercase text-ink-black">
                          Gallery Images
                        </h3>
                        <button
                          type="button"
                          onClick={() => galleryFileInputRef.current?.click()}
                          className="bg-paper-white border-[2px] border-ink-black text-ink-black font-button-text text-[11px] font-bold uppercase py-1.5 px-3 rounded-full shadow-[2px_2px_0_0_#000000] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all cursor-pointer"
                        >
                          + Add Gallery Image
                        </button>
                        <input
                          type="file"
                          ref={galleryFileInputRef}
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileChange(e, "gallery")}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        {prodGalleryImages.map((imgUrl, idx) => (
                          <div key={idx} className="border-[3px] border-ink-black bg-paper-white p-2 relative flex flex-col gap-2 rounded-2xl shadow-[3px_3px_0_0_#000000] group">
                            <div className="aspect-square bg-surface-container flex items-center justify-center overflow-hidden rounded-xl border border-ink-black/10">
                              <img src={imgUrl} alt={`Gallery ${idx}`} className="w-full h-full object-cover" />
                            </div>
                            
                            <div className="flex flex-col gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const input = document.createElement("input");
                                  input.type = "file";
                                  input.accept = "image/*";
                                  input.onchange = (e) => {
                                    handleFileChange(e as any, "gallery", idx);
                                  };
                                  input.click();
                                }}
                                className="text-[10px] font-label-bold uppercase text-center text-ink-black bg-primary-container/30 hover:bg-primary-container py-1 rounded-md border border-ink-black/20 cursor-pointer transition-colors"
                              >
                                Edit/Crop
                              </button>
                              <button
                                type="button"
                                onClick={() => removeGalleryImage(idx)}
                                className="text-[10px] font-label-bold uppercase text-center text-red-600 bg-red-50 hover:bg-red-100 py-1 rounded-md border border-red-200/50 cursor-pointer transition-colors"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {prodGalleryImages.length === 0 && (
                        <p className="text-[11px] text-center text-on-surface-variant uppercase font-label-bold py-3">
                          No gallery images added yet.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4 border-t-2 border-ink-black/10 pt-6 mt-4">
                  <button
                    type="submit"
                    disabled={formSaving}
                    className="bg-secondary-container text-paper-white font-button-text text-[15px] font-extrabold py-4 px-8 border-[3px] border-ink-black rounded-full shadow-[4px_4px_0_0_#000000] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {formSaving ? "Saving changes..." : "Save Product Settings"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAdding(false);
                      setIsEditing(false);
                    }}
                    className="bg-paper-white border-[3px] border-ink-black text-ink-black font-button-text text-[15px] font-extrabold py-4 px-8 rounded-full shadow-[4px_4px_0_0_#000000] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px] transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* ── POPUP IMAGE CROPPER MODAL ── */}
      {cropperOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-paper-white border-[4px] border-ink-black max-w-[500px] w-full p-6 shadow-[12px_12px_0_0_#000000] flex flex-col gap-6 rounded-[32px]">
            <div>
              <h3 className="font-headline-md text-[20px] font-bold uppercase text-ink-black">Crop & Adjust Image</h3>
              <p className="font-label-bold text-[11px] text-on-surface-variant uppercase tracking-wider mt-0.5">
                Drag to reposition. Use sliders to zoom, rotate, and adjust properties.
              </p>
            </div>

            {/* Canvas Crop Container */}
            <div className="bg-surface-container border-[3px] border-ink-black rounded-2xl relative flex items-center justify-center overflow-hidden aspect-square select-none cursor-move">
              <canvas
                ref={canvasRef}
                width={380}
                height={380}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                style={{ touchAction: "none" }}
                className="max-w-full max-h-full"
              />
            </div>

            {/* Controls */}
            <div className="flex flex-col gap-4 font-body-md text-[14px]">
              {/* Zoom Slider */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between font-label-bold text-[12px] font-bold text-ink-black">
                  <span className="uppercase tracking-wider">Zoom</span>
                  <span>{Math.round(cropZoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3"
                  step="0.05"
                  value={cropZoom}
                  onChange={(e) => setCropZoom(parseFloat(e.target.value))}
                  className="w-full accent-ink-black h-2 bg-surface-container rounded-lg cursor-pointer border border-ink-black"
                />
              </div>

              {/* Rotation Slider */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between font-label-bold text-[12px] font-bold text-ink-black">
                  <span className="uppercase tracking-wider">Rotation</span>
                  <span>{cropRotation}°</span>
                </div>
                <input
                  type="range"
                  min="-180"
                  max="180"
                  step="1"
                  value={cropRotation}
                  onChange={(e) => setCropRotation(parseInt(e.target.value))}
                  className="w-full accent-ink-black h-2 bg-surface-container rounded-lg cursor-pointer border border-ink-black"
                />
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 border-t-2 border-ink-black/10 pt-4">
              <button
                type="button"
                onClick={handleCropSave}
                className="flex-1 bg-secondary-container text-paper-white font-button-text text-[12px] font-extrabold uppercase py-3 border-[2px] border-ink-black rounded-xl shadow-[3px_3px_0_0_#000000] hover:shadow-none hover:translate-x-[3px] hover:translate-y-[3px] transition-all cursor-pointer"
              >
                Apply Crop & Upload
              </button>
              <button
                type="button"
                onClick={() => setCropperOpen(false)}
                className="flex-1 bg-paper-white border-[2px] border-ink-black text-ink-black font-button-text text-[12px] font-bold uppercase py-3 rounded-xl shadow-[3px_3px_0_0_#000000] hover:shadow-none hover:translate-x-[3px] hover:translate-y-[3px] transition-all cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
