"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// The 5 workflow states specified
const STAGES = ["Designed", "Printed", "Packagng", "Delivery", "Payement"] as const;
type OrderStage = (typeof STAGES)[number];

type PriorityLevel = "Urgent" | "High" | "Medium" | "Low";

interface TrackedOrder {
  id: number;
  order_no: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  product_id?: string | null;
  item_title: string;
  quantity: number;
  past_order_id?: number | null;
  status: OrderStage;
  priority: PriorityLevel;
  raw_priority: PriorityLevel;
  manual_priority: boolean;
  deadline: string | null;
  price: number;
  notes: string;
  calc_breakdown: Record<string, any>;
  created_at: string;
  updated_at?: string;
  product?: {
    id: string;
    name: string;
    price: number;
    image_url?: string;
  };
}

interface FormulaSetting {
  id: number;
  name: string;
  formula_expression: string;
  parameters: Record<string, number>;
  updated_at?: string;
}

interface CatalogProduct {
  id: string;
  name: string;
  price: number;
  image_url?: string;
}

export default function AdminWorksPage() {
  const router = useRouter();

  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [loading, setLoading] = useState(true);

  // Auth Form State
  const [adminPassword, setAdminPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Active Tab: "tracker" | "calculator"
  const [activeTab, setActiveTab] = useState<"tracker" | "calculator">("tracker");

  // Tracker View Mode: "table" | "board"
  const [trackerViewMode, setTrackerViewMode] = useState<"table" | "board">("table");

  // Orders State
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [isSyncing, setIsSyncing] = useState(false);

  // Available Catalog Products for Manual Order Entry
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>([]);
  const [selectedCatalogProductId, setSelectedCatalogProductId] = useState<string>("custom");
  const [formProductId, setFormProductId] = useState<string | null>(null);

  // Selected Order for Edit Drawer / Modal
  const [selectedOrder, setSelectedOrder] = useState<TrackedOrder | null>(null);
  const [isEditingOrder, setIsEditingOrder] = useState(false);
  const [isCreatingManual, setIsCreatingManual] = useState(false);
  const [orderModalSaving, setOrderModalSaving] = useState(false);

  // Manual / Edit Order Form
  const [formOrderNo, setFormOrderNo] = useState("");
  const [formCustName, setFormCustName] = useState("");
  const [formCustEmail, setFormCustEmail] = useState("");
  const [formCustPhone, setFormCustPhone] = useState("");
  const [formItemTitle, setFormItemTitle] = useState("");
  const [formQuantity, setFormQuantity] = useState(1);
  const [formStatus, setFormStatus] = useState<OrderStage>("Designed");
  const [formPriority, setFormPriority] = useState<PriorityLevel>("Medium");
  const [formManualPriority, setFormManualPriority] = useState(false);
  const [formDeadline, setFormDeadline] = useState("");
  const [formPrice, setFormPrice] = useState<number>(0);
  const [formNotes, setFormNotes] = useState("");

  // Formula Settings & Calculator State
  const [formulaSetting, setFormulaSetting] = useState<FormulaSetting | null>(null);
  const [formulaExpression, setFormulaExpression] = useState("");
  const [formulaParams, setFormulaParams] = useState<Record<string, number>>({});
  const [newParamKey, setNewParamKey] = useState("");
  const [newParamVal, setNewParamVal] = useState<number | "">("");
  const [formulaSaving, setFormulaSaving] = useState(false);
  const [formulaMsg, setFormulaMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Live Test Calculator Inputs
  const [calcInputs, setCalcInputs] = useState<Record<string, number>>({
    weight: 85,
    print_time_hours: 4.5,
  });
  const [calculatedResult, setCalculatedResult] = useState<number | null>(null);
  const [calcError, setCalcError] = useState("");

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
        setIsAuthenticated(true);
        setIsAdmin(true);
        setUserEmail(email);
        fetchOrders();
        fetchFormula();
        fetchCatalogProducts();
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

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("auth_token", data.token);
        localStorage.setItem("auth_email", data.email);
        setIsAuthenticated(true);
        setIsAdmin(true);
        setUserEmail(data.email);
        fetchOrders();
        fetchFormula();
      } else {
        setAuthError(data.error || "Invalid admin password.");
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

  // --- Orders & Catalog API ---

  const fetchCatalogProducts = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/products`);
      if (res.ok) {
        const data = await res.json();
        setCatalogProducts(data);
      }
    } catch (err) {
      console.error("Failed to fetch catalog products", err);
    }
  };

  const fetchOrders = async () => {
    const token = localStorage.getItem("auth_token");
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/works/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (err) {
      console.error("Failed to fetch orders", err);
    }
  };

  const handleSyncPastOrders = async () => {
    const token = localStorage.getItem("auth_token");
    setIsSyncing(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/works/sync-past-orders`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders);
      }
    } catch (err) {
      console.error("Failed to sync past orders", err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, nextStatus: OrderStage) => {
    const token = localStorage.getItem("auth_token");
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/works/orders/${orderId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        const updated = await res.json();
        setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      }
    } catch (err) {
      console.error("Failed to transition status", err);
    }
  };

  const getNextStage = (currentStage: OrderStage): OrderStage | null => {
    const idx = STAGES.indexOf(currentStage);
    if (idx >= 0 && idx < STAGES.length - 1) {
      return STAGES[idx + 1];
    }
    return null;
  };

  const handlePromoteStage = (orderId: number, currentStage: OrderStage) => {
    const next = getNextStage(currentStage);
    if (next) {
      handleUpdateOrderStatus(orderId, next);
    }
  };

  const handleDeleteOrder = async (orderId: number) => {
    if (!confirm("Are you sure you want to remove this order tracker entry?")) return;
    const token = localStorage.getItem("auth_token");
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/works/orders/${orderId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
        if (selectedOrder?.id === orderId) {
          setIsEditingOrder(false);
          setSelectedOrder(null);
        }
      }
    } catch (err) {
      console.error("Failed to delete order", err);
    }
  };

  const handleProductSelectChange = (val: string) => {
    setSelectedCatalogProductId(val);
    if (val === "custom" || !val) {
      setFormProductId(null);
      return;
    }
    const found = catalogProducts.find((p) => p.id === val);
    if (found) {
      setFormItemTitle(found.name);
      setFormPrice(found.price);
      setFormProductId(found.id);
    }
  };

  const openEditOrderModal = (order: TrackedOrder) => {
    setSelectedOrder(order);
    setFormOrderNo(order.order_no);
    setFormCustName(order.customer_name);
    setFormCustEmail(order.customer_email);
    setFormCustPhone(order.customer_phone);
    setFormItemTitle(order.item_title);
    setFormProductId(order.product_id || null);
    setSelectedCatalogProductId(order.product_id || "custom");
    setFormQuantity(order.quantity);
    setFormStatus(order.status);
    setFormPriority(order.raw_priority || order.priority);
    setFormManualPriority(order.manual_priority);
    setFormDeadline(order.deadline ? order.deadline.substring(0, 16) : "");
    setFormPrice(order.price || 0);
    setFormNotes(order.notes);
    setIsEditingOrder(true);
    setIsCreatingManual(false);
  };

  const openCreateManualModal = () => {
    setSelectedOrder(null);
    setFormOrderNo(`MAN-${Math.floor(1000 + Math.random() * 9000)}`);
    setFormCustName("");
    setFormCustEmail("");
    setFormCustPhone("");
    setFormItemTitle("");
    setFormProductId(null);
    setSelectedCatalogProductId("custom");
    setFormQuantity(1);
    setFormStatus("Designed");
    setFormPriority("Medium");
    setFormManualPriority(false);
    setFormDeadline("");
    setFormPrice(0);
    setFormNotes("");
    setIsCreatingManual(true);
    setIsEditingOrder(false);
  };

  const handleSaveOrderForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderModalSaving(true);
    const token = localStorage.getItem("auth_token");

    const payload = {
      order_no: formOrderNo,
      customer_name: formCustName,
      customer_email: formCustEmail,
      customer_phone: formCustPhone,
      item_title: formItemTitle,
      product_id: formProductId,
      quantity: formQuantity,
      status: formStatus,
      priority: formPriority,
      manual_priority: formManualPriority,
      deadline: formDeadline ? new Date(formDeadline).toISOString() : null,
      price: formPrice,
      notes: formNotes,
    };

    try {
      if (isCreatingManual) {
        const res = await fetch(`${API_BASE_URL}/api/admin/works/orders`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const newOrder = await res.json();
          setOrders((prev) => [newOrder, ...prev]);
          setIsCreatingManual(false);
        }
      } else if (selectedOrder) {
        const res = await fetch(`${API_BASE_URL}/api/admin/works/orders/${selectedOrder.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const updated = await res.json();
          setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? updated : o)));
          setIsEditingOrder(false);
        }
      }
    } catch (err) {
      console.error("Save order failed", err);
    } finally {
      setOrderModalSaving(false);
    }
  };

  // --- Formula Settings API ---

  const fetchFormula = async () => {
    const token = localStorage.getItem("auth_token");
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/works/formula`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data: FormulaSetting = await res.json();
        setFormulaSetting(data);
        setFormulaExpression(data.formula_expression);
        setFormulaParams(data.parameters || {});
        runTestCalculation(data.formula_expression, data.parameters, calcInputs);
      }
    } catch (err) {
      console.error("Failed to fetch formula", err);
    }
  };

  const handleSaveFormula = async () => {
    setFormulaSaving(true);
    setFormulaMsg(null);
    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/works/formula`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          formula_expression: formulaExpression,
          parameters: formulaParams,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFormulaSetting(data.formula);
        setFormulaMsg({ type: "success", text: "Formula & Parameters saved permanently!" });
        runTestCalculation(formulaExpression, formulaParams, calcInputs);
      } else {
        setFormulaMsg({ type: "error", text: data.error || "Failed to save formula." });
      }
    } catch (err) {
      setFormulaMsg({ type: "error", text: "Network error saving formula." });
    } finally {
      setFormulaSaving(false);
    }
  };

  const runTestCalculation = async (
    expr = formulaExpression,
    params = formulaParams,
    inputs = calcInputs
  ) => {
    setCalcError("");
    const token = localStorage.getItem("auth_token");
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/works/formula/calculate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          formula_expression: expr,
          inputs: { ...params, ...inputs },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCalculatedResult(data.calculated_price);
      } else {
        setCalcError(data.error || "Calculation failed");
        setCalculatedResult(null);
      }
    } catch (err) {
      setCalcError("Error calculating");
    }
  };

  const handleAddParam = () => {
    if (!newParamKey.trim() || newParamVal === "") return;
    const cleanKey = newParamKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
    setFormulaParams((prev) => ({
      ...prev,
      [cleanKey]: Number(newParamVal),
    }));
    setNewParamKey("");
    setNewParamVal("");
  };

  const handleRemoveParam = (key: string) => {
    const updated = { ...formulaParams };
    delete updated[key];
    setFormulaParams(updated);
  };

  // Helper priority badge styles
  const getPriorityBadge = (p: PriorityLevel, manual: boolean) => {
    switch (p) {
      case "Urgent":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-red-500 text-white shadow-[2px_2px_0_0_#000]">
            ⚡ Urgent {manual && "•"}
          </span>
        );
      case "High":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-orange-500 text-white shadow-[2px_2px_0_0_#000]">
            ▲ High {manual && "•"}
          </span>
        );
      case "Medium":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-400 text-black shadow-[2px_2px_0_0_#000]">
            ■ Med {manual && "•"}
          </span>
        );
      case "Low":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-zinc-200 text-zinc-800 shadow-[2px_2px_0_0_#000]">
            ▼ Low
          </span>
        );
    }
  };

  // Filtered orders
  const filteredOrders = orders.filter((ord) => {
    const matchesSearch =
      ord.order_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ord.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ord.customer_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ord.item_title.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPriority =
      priorityFilter === "all" || ord.priority.toLowerCase() === priorityFilter.toLowerCase();

    return matchesSearch && matchesPriority;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center bg-[#FDFBF7] font-mono">
        <div className="text-black text-sm font-bold animate-pulse tracking-widest uppercase">
          Verifying Admin Access...
        </div>
      </div>
    );
  }

  // ── ADMIN LOGIN SCREEN ──
  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7] px-4">
        <main className="max-w-[480px] w-full bg-white border-[4px] border-black rounded-[28px] p-8 md:p-10 shadow-[10px_10px_0_0_#000000] relative">
          <div className="absolute -top-5 left-6 bg-yellow-400 text-black font-black text-xs px-4 py-1.5 border-[3px] border-black rounded-full shadow-[3px_3px_0_0_#000000] uppercase tracking-wider">
            Restricted Admin Zone
          </div>

          <h1 className="text-3xl font-black uppercase tracking-tight mb-1 mt-3 text-black leading-none">
            Admin Works
          </h1>
          <p className="text-xs font-bold text-zinc-500 mb-8 uppercase tracking-wider">
            Order Tracker & Pricing Engine
          </p>

          {authError && (
            <div className="mb-6 p-4 bg-red-100 border-[3px] border-black rounded-xl text-red-800 text-xs font-bold shadow-[4px_4px_0_0_#000000]">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-black mb-2">
                Admin Password
              </label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full bg-[#f8f9fa] border-[3px] border-black rounded-xl px-4 py-3 font-mono text-sm text-black focus:outline-none focus:bg-white focus:shadow-[4px_4px_0_0_#000000] transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-black text-white hover:bg-zinc-800 border-[3px] border-black rounded-xl py-3.5 font-black text-xs uppercase tracking-widest shadow-[4px_4px_0_0_#000000] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50"
            >
              {authLoading ? "Authenticating..." : "Enter Workspace"}
            </button>
          </form>
        </main>
      </div>
    );
  }

  // ── MAIN ADMIN WORKS DASHBOARD ──
  return (
    <div className="min-h-screen bg-[#F8F7F4] text-black font-sans pb-24">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-30 bg-white border-b-[3px] border-black px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-[0_4px_0_0_#000000]">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="font-black text-lg sm:text-xl uppercase tracking-tight hover:opacity-80 flex items-center gap-2"
          >
            <span className="bg-black text-white px-2 py-0.5 rounded-lg text-sm">AT</span>
            AbsoluThings
          </Link>
          <span className="text-zinc-300">/</span>
          <span className="bg-yellow-400 border-[2px] border-black px-2.5 py-0.5 rounded-full font-black text-xs uppercase tracking-wider shadow-[2px_2px_0_0_#000]">
            Admin Works
          </span>
        </div>

        {/* Tab Switcher & Actions */}
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          <div className="bg-[#EFECE6] p-1 border-[2px] border-black rounded-xl flex gap-1 shadow-[2px_2px_0_0_#000]">
            <button
              onClick={() => setActiveTab("tracker")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                activeTab === "tracker"
                  ? "bg-white text-black border-[2px] border-black shadow-[2px_2px_0_0_#000]"
                  : "text-zinc-600 hover:text-black"
              }`}
            >
              📋 Order Tracker (JIRA)
            </button>
            <button
              onClick={() => setActiveTab("calculator")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                activeTab === "calculator"
                  ? "bg-white text-black border-[2px] border-black shadow-[2px_2px_0_0_#000]"
                  : "text-zinc-600 hover:text-black"
              }`}
            >
              ⚡ Pricing Calculator
            </button>
          </div>

          <Link
            href="/adminadds101xxyyz101"
            className="px-3 py-1.5 bg-white hover:bg-zinc-100 border-[2px] border-black rounded-xl text-xs font-bold uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
          >
            Catalog Console →
          </Link>

          <button
            onClick={handleLogout}
            className="px-3 py-1.5 bg-red-100 hover:bg-red-200 border-[2px] border-black rounded-xl text-xs font-bold text-red-700 uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
          >
            Logout
          </button>
        </div>
      </header>

      {/* ── SECTION 1: ORDER TRACKER (JIRA BOARD) ── */}
      {activeTab === "tracker" && (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 mt-6">
          {/* Subheader Toolbar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 bg-white p-4 sm:p-5 border-[3px] border-black rounded-2xl shadow-[6px_6px_0_0_#000000]">
            <div>
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight">
                Production Order Flow
              </h2>
              <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider mt-0.5">
                5 Workflow Stages • Priority Queue • Past Orders Sync
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* View Switcher Toggle */}
              <div className="bg-[#FAF9F6] p-1 border-[2px] border-black rounded-xl flex gap-1 shadow-[2px_2px_0_0_#000]">
                <button
                  onClick={() => setTrackerViewMode("table")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                    trackerViewMode === "table"
                      ? "bg-black text-white border border-black shadow-[1px_1px_0_0_#000]"
                      : "text-zinc-600 hover:text-black"
                  }`}
                >
                  📊 Table View
                </button>
                <button
                  onClick={() => setTrackerViewMode("board")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                    trackerViewMode === "board"
                      ? "bg-black text-white border border-black shadow-[1px_1px_0_0_#000]"
                      : "text-zinc-600 hover:text-black"
                  }`}
                >
                  📋 Board View
                </button>
              </div>

              {/* Search */}
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search orders, customers..."
                className="bg-[#F8F7F4] border-[2px] border-black rounded-xl px-3 py-2 text-xs font-bold text-black placeholder-zinc-400 focus:outline-none focus:shadow-[2px_2px_0_0_#000]"
              />

              {/* Priority Filter */}
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="bg-[#F8F7F4] border-[2px] border-black rounded-xl px-3 py-2 text-xs font-bold text-black focus:outline-none focus:shadow-[2px_2px_0_0_#000]"
              >
                <option value="all">All Priorities</option>
                <option value="urgent">⚡ Urgent Only</option>
                <option value="high">▲ High Only</option>
                <option value="medium">■ Medium Only</option>
                <option value="low">▼ Low Only</option>
              </select>

              {/* Sync Past Orders & Waitlist */}
              <button
                onClick={handleSyncPastOrders}
                disabled={isSyncing}
                className="bg-purple-100 hover:bg-purple-200 border-[2px] border-black rounded-xl px-3.5 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-50"
              >
                {isSyncing ? "Syncing..." : "🔄 Sync Orders & Waitlist"}
              </button>

              {/* Manual Order Creation */}
              <button
                onClick={openCreateManualModal}
                className="bg-yellow-400 hover:bg-yellow-300 border-[2px] border-black rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all"
              >
                + Manual Order
              </button>
            </div>
          </div>

          {/* ── TABLE VIEW (DEFAULT SIMPLE VIEW) ── */}
          {trackerViewMode === "table" && (
            <div className="bg-white border-[3px] border-black rounded-2xl shadow-[6px_6px_0_0_#000000] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF9F6] border-b-[3px] border-black text-[11px] font-black uppercase tracking-wider text-black">
                      <th className="p-4">Order / Priority</th>
                      <th className="p-4">Item & Customer</th>
                      <th className="p-4 text-center">Qty</th>
                      <th className="p-4">Price</th>
                      <th className="p-4 text-center">Promote Stage</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-[2px] divide-black/10 text-xs font-bold">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-12 text-center text-zinc-400 font-bold uppercase tracking-wider">
                          No orders found matching filters.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((ord) => {
                        const nextStage = getNextStage(ord.status);
                        const isOverdue =
                          ord.deadline && new Date(ord.deadline).getTime() < Date.now();

                        return (
                          <tr
                            key={ord.id}
                            className={`hover:bg-[#FAF9F6] transition-colors ${
                              isOverdue ? "bg-red-50/50" : ""
                            }`}
                          >
                            {/* Order # & Priority */}
                            <td className="p-4 align-middle">
                              <div className="flex flex-col items-start gap-1.5">
                                <span className="font-mono font-black text-black bg-zinc-200 px-2 py-0.5 rounded border border-black text-[11px]">
                                  {ord.order_no}
                                </span>
                                {getPriorityBadge(ord.priority, ord.manual_priority)}
                              </div>
                            </td>

                            {/* Item & Customer Info */}
                            <td className="p-4 align-middle">
                              <div className="font-black text-sm text-black leading-snug">
                                {ord.item_title}
                              </div>
                              <div className="text-[11px] text-zinc-600 font-bold mt-0.5">
                                👤 {ord.customer_name || ord.customer_email || "Direct Customer"}
                                {ord.customer_phone && ` • 📞 ${ord.customer_phone}`}
                              </div>
                              {ord.notes && (
                                <div className="text-[10px] text-zinc-400 font-normal italic line-clamp-1 mt-0.5">
                                  "{ord.notes}"
                                </div>
                              )}
                            </td>

                            {/* Quantity */}
                            <td className="p-4 align-middle text-center font-mono font-black text-sm">
                              {ord.quantity}
                            </td>

                            {/* Price */}
                            <td className="p-4 align-middle font-mono font-black text-sm text-black">
                              {ord.price > 0 ? `₹${ord.price.toFixed(0)}` : "—"}
                            </td>

                            {/* Promote Stage Ahead Action Button */}
                            <td className="p-4 align-middle text-center">
                              <div className="flex flex-col items-center gap-1.5">
                                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 bg-zinc-100 border border-zinc-300 px-2 py-0.5 rounded-full">
                                  {ord.status}
                                </span>
                                {nextStage ? (
                                  <button
                                    onClick={() => handlePromoteStage(ord.id, ord.status)}
                                    className="bg-black text-white hover:bg-zinc-800 border-[2px] border-black rounded-xl px-3.5 py-1 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all flex items-center gap-1.5 cursor-pointer"
                                  >
                                    Promote → {nextStage}
                                  </button>
                                ) : (
                                  <span className="bg-emerald-100 text-emerald-800 border-[2px] border-black px-2.5 py-0.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-[2px_2px_0_0_#000] inline-flex items-center gap-1">
                                    ✓ Paid & Complete
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Edit / Delete Actions */}
                            <td className="p-4 align-middle text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => openEditOrderModal(ord)}
                                  className="px-2.5 py-1.5 bg-white hover:bg-zinc-100 border-[2px] border-black rounded-xl text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
                                  title="Edit Order"
                                >
                                  ✏️ Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteOrder(ord.id)}
                                  className="px-2.5 py-1.5 bg-red-100 hover:bg-red-200 text-red-800 border-[2px] border-black rounded-xl text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
                                  title="Delete Order"
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── KANBAN BOARD VIEW ── */}
          {trackerViewMode === "board" && (
            <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 items-start">
              {STAGES.map((stage, stageIdx) => {
                const stageOrders = filteredOrders.filter((o) => o.status === stage);

                return (
                  <div
                    key={stage}
                    className="bg-white border-[3px] border-black rounded-2xl p-3.5 shadow-[5px_5px_0_0_#000000] flex flex-col min-h-[500px]"
                  >
                    {/* Column Header */}
                    <div className="flex items-center justify-between pb-3 mb-3 border-b-[2px] border-black">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-black text-white font-black text-xs flex items-center justify-center">
                          {stageIdx + 1}
                        </span>
                        <h3 className="font-black text-sm uppercase tracking-wide">{stage}</h3>
                      </div>
                      <span className="bg-[#EFECE6] border border-black font-black text-xs px-2 py-0.5 rounded-full">
                        {stageOrders.length}
                      </span>
                    </div>

                    {/* Cards List */}
                    <div className="space-y-3 flex-1 overflow-y-auto max-h-[700px] pr-1">
                      {stageOrders.length === 0 ? (
                        <div className="h-32 flex items-center justify-center border-[2px] border-dashed border-zinc-200 rounded-xl text-zinc-400 text-xs font-bold uppercase tracking-wider">
                          No orders
                        </div>
                      ) : (
                        stageOrders.map((ord) => {
                          const isOverdue =
                            ord.deadline && new Date(ord.deadline).getTime() < Date.now();

                          return (
                            <div
                              key={ord.id}
                              className={`group relative bg-[#FCFBF9] hover:bg-white border-[2px] border-black rounded-xl p-3 shadow-[3px_3px_0_0_#000000] transition-all hover:-translate-y-0.5 ${
                                isOverdue ? "border-red-600 ring-2 ring-red-400" : ""
                              }`}
                            >
                              {/* Top row: Order # & Priority */}
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="font-mono text-xs font-black text-black bg-zinc-200 px-1.5 py-0.5 rounded border border-black">
                                  {ord.order_no}
                                </span>
                                {getPriorityBadge(ord.priority, ord.manual_priority)}
                              </div>

                              {/* Title & Customer */}
                              <h4 className="font-black text-sm text-black leading-snug mb-1 line-clamp-1">
                                {ord.item_title}
                              </h4>
                              <div className="text-[11px] text-zinc-600 font-bold mb-2">
                                👤 {ord.customer_name || ord.customer_email || "Direct Customer"}
                              </div>

                              {/* Details meta (Deadline & Price) */}
                              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold text-zinc-700 bg-[#F1EFEA] p-1.5 rounded-lg border border-black/30 mb-2.5">
                                <span>Qty: {ord.quantity}</span>
                                {ord.price > 0 && <span>₹{ord.price.toFixed(0)}</span>}
                                {ord.deadline && (
                                  <span
                                    className={
                                      isOverdue
                                        ? "text-red-700 font-black animate-pulse"
                                        : "text-zinc-600"
                                    }
                                  >
                                    ⏳ {new Date(ord.deadline).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                                  </span>
                                )}
                              </div>

                              {/* Action Buttons: Transitions & Edit */}
                              <div className="flex items-center justify-between gap-1 pt-1 border-t border-dashed border-zinc-300">
                                {/* Move Left */}
                                {stageIdx > 0 ? (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(ord.id, STAGES[stageIdx - 1])}
                                    title={`Move back to ${STAGES[stageIdx - 1]}`}
                                    className="px-2 py-1 bg-zinc-100 hover:bg-zinc-200 border border-black rounded text-[10px] font-black"
                                  >
                                    ← {STAGES[stageIdx - 1].substring(0, 4)}
                                  </button>
                                ) : (
                                  <div />
                                )}

                                {/* Quick Edit */}
                                <button
                                  onClick={() => openEditOrderModal(ord)}
                                  className="px-2 py-1 bg-white hover:bg-yellow-200 border border-black rounded text-[10px] font-black uppercase tracking-wider"
                                >
                                  Edit / View
                                </button>

                                {/* Move Right */}
                                {stageIdx < STAGES.length - 1 ? (
                                  <button
                                    onClick={() => handleUpdateOrderStatus(ord.id, STAGES[stageIdx + 1])}
                                    title={`Move forward to ${STAGES[stageIdx + 1]}`}
                                    className="px-2 py-1 bg-black text-white hover:bg-zinc-800 border border-black rounded text-[10px] font-black"
                                  >
                                    {STAGES[stageIdx + 1].substring(0, 4)} →
                                  </button>
                                ) : (
                                  <span className="text-[10px] font-black text-green-700 px-1">✓ Complete</span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── SECTION 2: PERMANENT PRICING CALCULATOR ── */}
      {activeTab === "calculator" && (
        <div className="max-w-[1300px] mx-auto px-4 sm:px-8 mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Permanent Formula Editor & Variables */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white border-[3px] border-black rounded-2xl p-6 shadow-[6px_6px_0_0_#000000]">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-xl font-black uppercase tracking-tight">
                      Permanent Pricing Formula
                    </h2>
                    <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider mt-0.5">
                      Configured once, stored in DB, applied to all orders
                    </p>
                  </div>
                  <span className="bg-green-100 text-green-800 border-[2px] border-black px-2.5 py-0.5 rounded-full font-black text-xs uppercase tracking-wider shadow-[2px_2px_0_0_#000]">
                    Active
                  </span>
                </div>

                {formulaMsg && (
                  <div
                    className={`mb-4 p-3 rounded-xl border-[2px] border-black text-xs font-bold shadow-[3px_3px_0_0_#000] ${
                      formulaMsg.type === "success"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {formulaMsg.text}
                  </div>
                )}

                {/* Expression Input */}
                <div className="mb-5">
                  <label className="block text-xs font-black uppercase tracking-wider mb-1.5">
                    Mathematical Formula Expression
                  </label>
                  <textarea
                    rows={3}
                    value={formulaExpression}
                    onChange={(e) => setFormulaExpression(e.target.value)}
                    placeholder="(weight * material_cost_per_g) + (print_time_hours * machine_cost_per_hr) + packaging_cost + fixed_margin"
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-3 font-mono text-xs text-black focus:outline-none focus:bg-white focus:shadow-[3px_3px_0_0_#000]"
                  />
                  <p className="text-[11px] text-zinc-500 font-bold mt-1">
                    Supports arithmetic (+, -, *, /), parentheses, and any custom variable defined below.
                  </p>
                </div>

                {/* Stored Parameters */}
                <div className="mb-6">
                  <h3 className="text-xs font-black uppercase tracking-wider mb-3">
                    Formula Default Parameters & Rates
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                    {Object.entries(formulaParams).map(([key, val]) => (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-2 bg-[#F6F5F2] border-[2px] border-black rounded-xl px-3 py-2"
                      >
                        <span className="font-mono text-xs font-black text-black">{key}:</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            step="any"
                            value={val}
                            onChange={(e) =>
                              setFormulaParams((prev) => ({
                                ...prev,
                                [key]: parseFloat(e.target.value) || 0,
                              }))
                            }
                            className="w-20 bg-white border border-black rounded px-2 py-0.5 text-xs font-mono font-bold text-right focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveParam(key)}
                            className="text-zinc-400 hover:text-red-600 font-black text-sm px-1"
                            title="Remove variable"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add New Parameter */}
                  <div className="flex flex-wrap gap-2 items-center bg-[#ECE9E2] p-2.5 border-[2px] border-black rounded-xl">
                    <input
                      type="text"
                      value={newParamKey}
                      onChange={(e) => setNewParamKey(e.target.value)}
                      placeholder="Variable name (e.g. shipping)"
                      className="flex-1 bg-white border border-black rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold focus:outline-none"
                    />
                    <input
                      type="number"
                      step="any"
                      value={newParamVal}
                      onChange={(e) => setNewParamVal(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="Value (e.g. 50)"
                      className="w-28 bg-white border border-black rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddParam}
                      className="bg-black text-white hover:bg-zinc-800 border border-black rounded-lg px-3 py-1.5 text-xs font-black uppercase tracking-wider"
                    >
                      + Add Var
                    </button>
                  </div>
                </div>

                {/* Save Button */}
                <button
                  onClick={handleSaveFormula}
                  disabled={formulaSaving}
                  className="w-full bg-yellow-400 hover:bg-yellow-300 border-[3px] border-black rounded-xl py-3 text-xs font-black uppercase tracking-widest shadow-[4px_4px_0_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-50"
                >
                  {formulaSaving ? "Saving Permanently..." : "💾 Save Formula as Permanent Standard"}
                </button>
              </div>
            </div>

            {/* Right Column: Live Sandbox & Price Tester */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border-[3px] border-black rounded-2xl p-6 shadow-[6px_6px_0_0_#000000]">
                <h2 className="text-xl font-black uppercase tracking-tight mb-1">
                  Live Calculator Sandbox
                </h2>
                <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider mb-5">
                  Test custom dimensions and print times instantly
                </p>

                {/* Dynamic Inputs */}
                <div className="space-y-3.5 mb-6">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider mb-1">
                      Material Weight (grams)
                    </label>
                    <input
                      type="number"
                      value={calcInputs.weight ?? 0}
                      onChange={(e) => {
                        const next = { ...calcInputs, weight: parseFloat(e.target.value) || 0 };
                        setCalcInputs(next);
                        runTestCalculation(formulaExpression, formulaParams, next);
                      }}
                      className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 font-mono text-xs font-bold text-black focus:outline-none focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider mb-1">
                      Print Time (hours)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={calcInputs.print_time_hours ?? 0}
                      onChange={(e) => {
                        const next = { ...calcInputs, print_time_hours: parseFloat(e.target.value) || 0 };
                        setCalcInputs(next);
                        runTestCalculation(formulaExpression, formulaParams, next);
                      }}
                      className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 font-mono text-xs font-bold text-black focus:outline-none focus:bg-white"
                    />
                  </div>

                  {/* Other Inputs */}
                  {Object.keys(formulaParams).map((k) => (
                    <div key={k} className="flex items-center justify-between text-xs font-bold text-zinc-600">
                      <span className="font-mono">{k}</span>
                      <span className="font-mono bg-zinc-100 px-2 py-0.5 rounded border border-zinc-300">
                        {formulaParams[k]}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Output Result Card */}
                <div className="bg-[#FAF9F6] border-[3px] border-black rounded-2xl p-5 shadow-[4px_4px_0_0_#000]">
                  <div className="text-xs font-black uppercase tracking-wider text-zinc-500 mb-1">
                    Calculated Quotation Price
                  </div>
                  {calculatedResult !== null ? (
                    <div className="text-3xl font-black text-black font-mono">
                      ₹{calculatedResult.toFixed(2)}
                    </div>
                  ) : (
                    <div className="text-sm font-bold text-red-600">{calcError || "Calculating..."}</div>
                  )}

                  <div className="mt-3 pt-3 border-t border-zinc-200 text-[11px] text-zinc-600 font-mono line-clamp-2">
                    Used: {formulaExpression}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: CREATE MANUAL / EDIT ORDER ── */}
      {(isCreatingManual || isEditingOrder) && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white border-[4px] border-black rounded-3xl p-6 sm:p-8 max-w-[650px] w-full shadow-[10px_10px_0_0_#000000] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b-[2px] border-black">
              <h3 className="text-xl font-black uppercase tracking-tight">
                {isCreatingManual ? "Create Manual Order Entry" : `Edit Order ${formOrderNo}`}
              </h3>
              <button
                onClick={() => {
                  setIsCreatingManual(false);
                  setIsEditingOrder(false);
                }}
                className="w-8 h-8 rounded-full border-[2px] border-black font-black text-sm hover:bg-zinc-100 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveOrderForm} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Order / Tracking ID
                  </label>
                  <input
                    type="text"
                    required
                    value={formOrderNo}
                    onChange={(e) => setFormOrderNo(e.target.value)}
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 text-xs font-mono font-bold focus:outline-none focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Select Product / Custom Item
                  </label>
                  <select
                    value={selectedCatalogProductId}
                    onChange={(e) => handleProductSelectChange(e.target.value)}
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2 text-xs font-bold focus:outline-none focus:bg-white mb-2"
                  >
                    <option value="custom">✨ Custom Item / Special Order</option>
                    <optgroup label="Available Catalog Items">
                      {catalogProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — ₹{p.price} ({p.id})
                        </option>
                      ))}
                    </optgroup>
                  </select>

                  <input
                    type="text"
                    required
                    value={formItemTitle}
                    onChange={(e) => setFormItemTitle(e.target.value)}
                    placeholder="Enter item name or custom title"
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 text-xs font-bold focus:outline-none focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={formCustName}
                    onChange={(e) => setFormCustName(e.target.value)}
                    placeholder="Robin"
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 text-xs font-bold focus:outline-none focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Customer Email
                  </label>
                  <input
                    type="email"
                    value={formCustEmail}
                    onChange={(e) => setFormCustEmail(e.target.value)}
                    placeholder="customer@example.com"
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 text-xs font-mono font-bold focus:outline-none focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={formCustPhone}
                    onChange={(e) => setFormCustPhone(e.target.value)}
                    placeholder="+91..."
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 text-xs font-mono font-bold focus:outline-none focus:bg-white"
                  />
                </div>
              </div>

              {/* Workflow Stage & Priority */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Workflow Stage
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as OrderStage)}
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 text-xs font-black focus:outline-none focus:bg-white"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Priority
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as PriorityLevel)}
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 text-xs font-black focus:outline-none focus:bg-white"
                  >
                    <option value="Urgent">⚡ Urgent</option>
                    <option value="High">▲ High</option>
                    <option value="Medium">■ Medium</option>
                    <option value="Low">▼ Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Manual Priority Override?
                  </label>
                  <label className="flex items-center gap-2 mt-2 font-bold text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formManualPriority}
                      onChange={(e) => setFormManualPriority(e.target.checked)}
                      className="w-4 h-4 accent-black"
                    />
                    <span>Lock custom priority</span>
                  </label>
                </div>
              </div>

              {/* Deadline & Price & Qty */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Deadline (Date & Time)
                  </label>
                  <input
                    type="datetime-local"
                    value={formDeadline}
                    onChange={(e) => setFormDeadline(e.target.value)}
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2 text-xs font-mono font-bold focus:outline-none focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formPrice}
                    onChange={(e) => setFormPrice(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 text-xs font-mono font-bold focus:outline-none focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formQuantity}
                    onChange={(e) => setFormQuantity(parseInt(e.target.value) || 1)}
                    className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 text-xs font-mono font-bold focus:outline-none focus:bg-white"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider mb-1">
                  Production Notes / Filament Details
                </label>
                <textarea
                  rows={3}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Material: PLA Black, Infill: 20%, Layer height: 0.2mm..."
                  className="w-full bg-[#FAF9F6] border-[2px] border-black rounded-xl p-2.5 text-xs font-bold focus:outline-none focus:bg-white"
                />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-black">
                {isEditingOrder && selectedOrder && (
                  <button
                    type="button"
                    onClick={() => handleDeleteOrder(selectedOrder.id)}
                    className="px-4 py-2.5 bg-red-100 hover:bg-red-200 text-red-800 border-[2px] border-black rounded-xl text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
                  >
                    Delete Entry
                  </button>
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingManual(false);
                      setIsEditingOrder(false);
                    }}
                    className="px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 border-[2px] border-black rounded-xl text-xs font-black uppercase tracking-wider"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={orderModalSaving}
                    className="px-6 py-2.5 bg-yellow-400 hover:bg-yellow-300 border-[2px] border-black rounded-xl text-xs font-black uppercase tracking-wider shadow-[3px_3px_0_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-50"
                  >
                    {orderModalSaving ? "Saving..." : "Save Order"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
