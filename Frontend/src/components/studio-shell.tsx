"use client";

import Link from "next/link";

import { useState } from "react";

export function StudioHeader({ active, onOrders, orderCount = 0 }: { active?: "products" | "custom"; onOrders?: () => void; orderCount?: number }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return <header className="studio-header">
    <Link href="/" className="studio-brand">Absoluthings<span>3D PRINTING / DESIGN STUDIO</span></Link>
    <nav aria-label="Main navigation" className={`studio-nav${menuOpen ? " is-open" : ""}`}>
      <Link href="/products" aria-current={active === "products" ? "page" : undefined}>01 / Our objects</Link>
      <Link href="/#process">02 / The process</Link>
      <Link href="/custom" aria-current={active === "custom" ? "page" : undefined}>Custom work ↗</Link>
    </nav>
    <div className="header-actions">{onOrders ? <button onClick={onOrders}>Orders [{orderCount}]</button> : <a className="header-contact" href="https://www.instagram.com/theabsoluthings/" target="_blank" rel="noopener noreferrer">Studio ↗</a>}<button className="menu-toggle" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? "Close −" : "Menu +"}</button></div>
  </header>;
}

export function StudioFooter() {
  return <footer className="studio-footer"><span>Precision / 3D printed</span><a href="https://www.instagram.com/theabsoluthings/" target="_blank" rel="noopener noreferrer">Follow the studio ↗</a><span>© {new Date().getFullYear()} Absoluthings</span></footer>;
}
