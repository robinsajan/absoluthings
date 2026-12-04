"use client";

import Link from "next/link";

import { useEffect, useState } from "react";
import { StudioHeader, StudioFooter } from "../../components/studio-shell";

interface Product { id: string; name: string; description: string; price: number; image_url: string; is_available: boolean; size_details?: string; }
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [availability, setAvailability] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/products`, { signal: controller.signal });
        if (!res.ok) throw new Error("Catalog request failed");
        const data = await res.json();
        if (!controller.signal.aborted) { setProducts(data); setError(false); }
      } catch { if (!controller.signal.aborted) setError(true); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }
    load();
    return () => controller.abort();
  }, [attempt]);
  const filtered = products.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()) && (availability === "all" || (availability === "available" ? p.is_available : !p.is_available)));
  return <div className="precision-site storefront-page">
    <StudioHeader active="products" />
    <main className="studio-main collection-main">
      <div className="studio-datum"><Link href="/">Studio / Home</Link><span>01 / Object collection</span></div>
      <section className="collection-intro"><span className="eyebrow">Designed with intent. Printed with precision.</span><div className="collection-title-row"><h1>Objects for<br/>the everyday.</h1><p>Considered forms. Useful details.<br/>Explore our collection of 3D printed objects, made to earn their place.</p></div></section>
      <section className="collection-section" aria-label="Product catalog">
        <div className="catalog-toolbar"><div className="catalog-filters" aria-label="Filter availability">{[["all","All objects"],["available","Available"],["waitlist","Waitlist"]].map(([value,label]) => <button key={value} aria-pressed={availability === value} onClick={() => setAvailability(value)}>{label}</button>)}</div><label className="catalog-search"><span className="sr-only">Search objects</span><input value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} placeholder="Search objects…"/><span aria-hidden="true">↗</span></label></div>
        <div className="catalog-index micro"><span>{loading ? "Loading collection" : error ? "Connection unavailable" : `${String(filtered.length).padStart(2,"0")} objects`}</span><span>Digital → Physical</span></div>
        {loading ? <div className="collection-grid" aria-label="Loading products">{[1,2,3].map(i=><div className="collection-skeleton chamfer" key={i}><span className="micro">Loading object / 00{i}</span></div>)}</div> : error ? <div className="store-empty chamfer" role="status"><span className="eyebrow">Catalog / Connection unavailable</span><h2>The collection is out of reach.</h2><p>We couldn’t load our objects right now. Please try again shortly, or contact the studio about a custom print.</p><div className="empty-actions"><button className="studio-button" onClick={()=>{setLoading(true);setAttempt(a=>a+1);}}>Try again <span>↗</span></button><Link className="studio-button secondary" href="/custom">Custom work <span>↗</span></Link></div></div> : filtered.length === 0 ? <div className="store-empty chamfer"><span className="eyebrow">Collection / No matches</span><h2>{products.length ? "No objects match your search." : "The next series is taking shape."}</h2><p>{products.length ? "Try another name or explore the full collection." : "Have an object in mind? Tell us what you’d like to make."}</p>{products.length ? <button className="studio-button" onClick={()=>{setSearchQuery("");setAvailability("all");}}>Reset filters ↗</button> : <Link className="studio-button" href="/custom">Start a project ↗</Link>}</div> : <div className="collection-grid">{filtered.map((product,i)=><article className="collection-card chamfer" key={product.id}><Link className="collection-image" href={`/product/${product.id}`}><div className="object-labels micro"><span>{String(i+1).padStart(2,"0")} / {product.id}</span><span>{product.is_available ? "Available" : "Waitlist"}</span></div>{product.image_url ? <img src={product.image_url} alt={product.name}/> : <div className="object-no-image micro">Image coming soon</div>}</Link><div className="collection-card-body"><h2><Link href={`/product/${product.id}`}>{product.name}</Link></h2><div className="object-spec"><span>₹{product.price}</span><span className="micro">{product.size_details || "3D printed / Made with care"}</span></div><Link className="studio-button" href={`/product/${product.id}`}>{product.is_available ? "View object" : "View & join waitlist"}<span>↗</span></Link></div></article>)}</div>}
      </section>
      <section className="collection-cta"><div><span className="eyebrow">Beyond the collection</span><h2>Your idea. Our next object.</h2></div><Link href="/custom" className="studio-button">Discuss a custom print <span>↗</span></Link></section>
    </main><StudioFooter/>
  </div>;
}
