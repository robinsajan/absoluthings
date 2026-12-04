"use client";

import Link from "next/link";

import { useState } from "react";
import { StudioHeader, StudioFooter } from "../../components/studio-shell";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const CONTACT_EMAIL = "theabsoluthings@gmail.com";

export default function CustomPage() {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [description, setDescription] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSuccessMessage("");
    setErrorMessage("");

    try {
      const res = await fetch(`${API_BASE_URL}/api/custom-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, contact, description }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccessMessage(data.message || "Thanks! Our team will reach out to you soon.");
        setName("");
        setContact("");
        setDescription("");
      } else {
        setErrorMessage(data.error || "Something went wrong. Please try again or email us directly.");
      }
    } catch {
      setErrorMessage("Something went wrong. Please try again or email us directly.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return <div className="precision-site storefront-page"><StudioHeader active="custom"/><main className="studio-main custom-main">
<div className="studio-datum"><Link href="/">Studio / Home</Link><span>Custom work / Project inquiry</span></div><section className="collection-intro"><span className="eyebrow">From a first sketch to a finished object</span><div className="collection-title-row"><h1>Give your idea<br/>a dimension.</h1><p>A specific fit. A useful part. An object that doesn’t exist yet. Let’s work through the details together.</p></div></section>
<section className="custom-project-layout" id="start-project"><aside className="project-notes"><span className="eyebrow">01 / The approach</span><h2>Every detail starts<br/>with a conversation.</h2><p>Tell us what you’re trying to make. We’ll discuss the design, dimensions and finish before moving into production.</p><ol className="project-steps">{[["01","Share the idea","Describe the object, its purpose and any dimensions you have."],["02","Resolve the details","We’ll review the design and discuss material, finish and feasibility."],["03","Make it tangible","Once the details are agreed, your object moves into print."]].map(([n,title,text])=><li key={n}><span>{n}</span><div><h3>{title}</h3><p>{text}</p></div></li>)}</ol><a className="project-email" href={"mailto:" + CONTACT_EMAIL}><span className="micro">Prefer email?</span>{CONTACT_EMAIL} ↗</a></aside>
<div className="project-form-panel chamfer"><div className="project-form-heading"><span className="eyebrow">02 / Your project</span><h2>Start a conversation.</h2><p>Leave your details and we’ll get back to you personally.</p></div><form onSubmit={handleSubmit} className="studio-form"><label htmlFor="custom-name">Your name<input id="custom-name" required value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name" autoComplete="name"/></label><label htmlFor="custom-contact">Email or phone number<input id="custom-contact" required value={contact} onChange={e=>setContact(e.target.value)} placeholder="name@email.com or +91…"/><span className="field-note">So we can discuss the project with you.</span></label><label htmlFor="custom-desc">What do you have in mind? <span className="field-note">(optional)</span><textarea id="custom-desc" rows={5} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Tell us about the object, its purpose, approximate dimensions and quantity…"/></label>{errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}{successMessage && <p className="form-success" role="status">{successMessage}</p>}<button className="studio-button" type="submit" disabled={isSubmitting}>{isSubmitting ? "Sending inquiry…" : "Send project inquiry"}<span>↗</span></button><p className="field-note">We’ll review your idea and discuss the next steps with you.</p></form></div></section></main><StudioFooter/></div>;
}
