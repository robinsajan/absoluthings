"use client";

import { useState } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const CONTACT_EMAIL = "theabsoluthings@gmail.com";

export default function CustomPage() {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [description, setDescription] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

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
            <a
              href="/"
              className="font-button-text text-[14px] font-extrabold uppercase text-ink-black hover:text-secondary-container transition-colors"
            >
              Shop
            </a>
            <span className="font-button-text text-[14px] font-extrabold uppercase bg-primary-container text-ink-black px-4 py-2 rounded-full border-2 border-ink-black shadow-[4px_4px_0_0_#000000]">
              Custom
            </span>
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
                Shop
              </a>
              <span className="font-button-text text-[14px] font-extrabold uppercase py-2 border-b-2 border-ink-black/10 text-secondary-container">
                Custom
              </span>
              <a href="https://www.instagram.com/theabsoluthings/" target="_blank" rel="noopener noreferrer" className="font-button-text text-[14px] font-extrabold uppercase py-2 text-ink-black hover:text-secondary-container" onClick={() => setIsMobileMenuOpen(false)}>
                Instagram
              </a>
            </div>
          </div>
        )}
      </header>

      {/* ── Main Content ── */}
      <main className="flex-grow pt-20 bg-background">

        {/* ── Hero Section ── */}
        <section className="relative w-full px-margin-mobile lg:px-margin-desktop py-stack-lg flex flex-col items-center justify-center min-h-[600px] bg-background overflow-hidden">
          {/* Ambient blobs */}
          <div className="absolute inset-0 opacity-20 pointer-events-none overflow-hidden flex justify-center items-center">
            <div className="w-[80vw] h-[80vw] max-w-[800px] max-h-[800px] rounded-full bg-primary-fixed blur-3xl mix-blend-multiply"></div>
            <div className="absolute w-[60vw] h-[60vw] max-w-[600px] max-h-[600px] rounded-full bg-tertiary-fixed blur-3xl mix-blend-multiply translate-x-1/4 -translate-y-1/4"></div>
          </div>

          <div className="relative z-10 max-w-[1280px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter items-center">
            {/* Left: Copy */}
            <div className="col-span-1 lg:col-span-6 flex flex-col gap-stack-md">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-paper-white border-[3px] border-ink-black rounded-full w-fit shadow-[4px_4px_0_0_#000000]">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-secondary-container">
                  <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                </svg>
                <span className="font-label-bold text-[14px] font-bold uppercase text-ink-black">Custom Workshop</span>
              </div>

              <h1 className="font-headline-xl text-[48px] lg:text-[64px] font-black text-ink-black uppercase leading-[0.9]">
                Bring Your{" "}
                <span className="text-secondary-container relative inline-block">
                  Vision
                  <span className="absolute -bottom-2 left-0 w-full h-4 bg-primary-container -z-10 skew-x-3 transform"></span>
                </span>{" "}
                to Life
              </h1>

              <p className="font-body-lg text-[18px] text-on-surface-variant max-w-[500px] leading-relaxed">
                Precision is the bridge between the digital void and physical permanence. Simply bring your designs or choose your parameters, and we take care of moving it seamlessly from a screen into your hands.
              </p>

              <a
                href="#start-project"
                className="w-fit bg-secondary-container text-paper-white font-button-text text-[16px] font-extrabold uppercase px-8 py-4 border-[4px] border-ink-black rounded-full shadow-[8px_8px_0_0_#000000] hover:shadow-[2px_2px_0_0_#000000] hover:translate-x-[6px] hover:translate-y-[6px] transition-all flex items-center gap-2 group"
              >
                Start a Consultation
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="group-hover:rotate-45 transition-transform duration-200">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </a>
            </div>

            {/* Right: Visual card */}
            <div className="col-span-1 lg:col-span-6 relative mt-stack-lg lg:mt-0">
              <div className="w-full aspect-square bg-surface-container border-[4px] border-ink-black rounded-[48px] p-6 shadow-[12px_12px_0_0_#000000] relative overflow-hidden group">
                <div className="absolute inset-0 bg-primary-fixed/20 group-hover:bg-primary-fixed/0 transition-colors duration-500 z-10 pointer-events-none"></div>
                {/* Image */}
                <div
                  className="w-full h-full bg-cover bg-center rounded-[32px] border-[3px] border-ink-black shadow-[4px_4px_0_0_#000000] grayscale-[20%] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                  style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD_OG1jAhmyzBKCeQOM1B2gbTA643c7vZ3l5CAF0tqgNMhuHFqJO0wsFXU28-1cQTA9XhGm5emVjWUWi0a7smQr9ymuebuqSufX6whFmnG8CFVkXaRO6Ts-03yM6cFsDXpbDs0wmF27-kVhS86foCo240pT3VEKlcjcxfDdBDgSy0SxLHSMErrAjTT2xqVRSW3waJNPszNdaGEFwUiDT-SrsPq9yteEIfFrNKnF_xX4ZIY_TpRt6fAf2Q')" }}
                  role="img"
                  aria-label="3D printer workspace"
                ></div>

                {/* Status badge */}
                <div className="absolute -bottom-6 -left-6 bg-paper-white border-[4px] border-ink-black rounded-[24px] p-4 shadow-[8px_8px_0_0_#000000] flex flex-col gap-1 rotate-[-6deg] z-20">
                  <span className="font-label-bold text-[14px] font-bold text-ink-black uppercase">Status:</span>
                  <span className="font-button-text text-[14px] font-extrabold text-paper-white uppercase px-3 py-1 bg-ink-black rounded-full border-2 border-ink-black w-fit">Printing...</span>
                </div>

                {/* Spinning badge */}
                <div className="absolute -top-6 -right-6 bg-primary-container border-[4px] border-ink-black rounded-full w-24 h-24 shadow-[8px_8px_0_0_#000000] flex items-center justify-center rotate-12 z-20 animate-[spin_10s_linear_infinite]">
                  <svg className="w-full h-full" viewBox="0 0 100 100">
                    <path d="M 50, 50 m -35, 0 a 35,35 0 1,1 70,0 a 35,35 0 1,1 -70,0" fill="transparent" id="curve" />
                    <text className="font-label-bold text-[12px] uppercase fill-ink-black">
                      <textPath href="#curve" startOffset="0%">DIGITAL TO PHYSICAL •</textPath>
                    </text>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Process Steps ── */}
        <section className="w-full px-margin-mobile lg:px-margin-desktop py-stack-md sm:py-stack-lg bg-primary-container border-y-[4px] border-ink-black">
          <div className="max-w-[1280px] mx-auto flex flex-col gap-6 sm:gap-stack-lg">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-2 sm:gap-stack-sm">
              <h2 className="font-headline-lg text-[28px] sm:text-[40px] font-extrabold text-ink-black uppercase leading-tight max-w-[600px]">
                How We Build <br />Your Ideas
              </h2>
              <div className="font-label-bold text-[11px] sm:text-[14px] font-bold text-ink-black px-4 py-2 sm:px-6 sm:py-3 bg-paper-white border-2 sm:border-[3px] border-ink-black rounded-full shadow-[3px_3px_0_0_#000000] sm:shadow-[4px_4px_0_0_#000000]">
                3-STEP PROCESS
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 md:gap-gutter">
              {/* Step 1 */}
              <div className="bg-paper-white border-[3px] md:border-[4px] border-ink-black rounded-2xl md:rounded-[32px] p-3 md:p-8 shadow-[4px_4px_0_0_#000000] md:shadow-[8px_8px_0_0_#000000] md:hover:-translate-y-2 md:hover:shadow-[12px_12px_0_0_#000000] transition-all flex flex-col items-center md:items-start text-center md:text-left h-full group">
                <div className="w-8 h-8 md:w-16 md:h-16 bg-tertiary-fixed border-2 md:border-[3px] border-ink-black rounded-full shadow-[2px_2px_0_0_#000000] md:shadow-[4px_4px_0_0_#000000] flex items-center justify-center mb-2 md:mb-6 group-hover:rotate-12 transition-transform">
                  <span className="font-headline-md text-[14px] md:text-[24px] font-bold text-ink-black">01</span>
                </div>
                <span className="font-label-bold text-[10px] md:text-[14px] font-bold text-ink-black/60 md:text-ink-black/50 uppercase tracking-wider md:tracking-widest md:mb-2">IDEATION</span>
                <h3 className="hidden md:block font-headline-md text-[24px] font-bold text-ink-black uppercase mb-4 group-hover:text-tertiary transition-colors">Digital to Physical</h3>
                <p className="hidden md:block font-body-md text-[16px] text-on-surface-variant flex-grow leading-relaxed">
                  Simply bring your designs or choose your parameters, and we take care of moving it seamlessly from a screen into your hands.
                </p>
                <div className="hidden md:block mt-stack-sm h-2 w-full bg-surface-container-high rounded-full overflow-hidden border-2 border-ink-black">
                  <div className="h-full bg-tertiary-fixed w-1/3"></div>
                </div>
              </div>

              {/* Step 2 */}
              <div className="bg-paper-white border-[3px] md:border-[4px] border-ink-black rounded-2xl md:rounded-[32px] p-3 md:p-8 shadow-[4px_4px_0_0_#000000] md:shadow-[8px_8px_0_0_#000000] md:hover:-translate-y-2 md:hover:shadow-[12px_12px_0_0_#000000] transition-all flex flex-col items-center md:items-start text-center md:text-left h-full group md:mt-8">
                <div className="w-8 h-8 md:w-16 md:h-16 bg-primary border-2 md:border-[3px] border-ink-black rounded-full shadow-[2px_2px_0_0_#000000] md:shadow-[4px_4px_0_0_#000000] flex items-center justify-center mb-2 md:mb-6 group-hover:rotate-12 transition-transform">
                  <span className="font-headline-md text-[14px] md:text-[24px] font-bold text-on-primary">02</span>
                </div>
                <span className="font-label-bold text-[10px] md:text-[14px] font-bold text-ink-black/60 md:text-ink-black/50 uppercase tracking-wider md:tracking-widest md:mb-2">CRAFT</span>
                <h3 className="hidden md:block font-headline-md text-[24px] font-bold text-ink-black uppercase mb-4 group-hover:text-primary transition-colors">Clean, Crisp Finishes</h3>
                <p className="hidden md:block font-body-md text-[16px] text-on-surface-variant flex-grow leading-relaxed">
                  We focus on exceptional execution. Every single item is printed with close care so that the final object looks smooth and handles beautifully.
                </p>
                <div className="hidden md:block mt-stack-sm h-2 w-full bg-surface-container-high rounded-full overflow-hidden border-2 border-ink-black">
                  <div className="h-full bg-primary w-2/3"></div>
                </div>
              </div>

              {/* Step 3 */}
              <div className="bg-paper-white border-[3px] md:border-[4px] border-ink-black rounded-2xl md:rounded-[32px] p-3 md:p-8 shadow-[4px_4px_0_0_#000000] md:shadow-[8px_8px_0_0_#000000] md:hover:-translate-y-2 md:hover:shadow-[12px_12px_0_0_#000000] transition-all flex flex-col items-center md:items-start text-center md:text-left h-full group md:mt-16">
                <div className="w-8 h-8 md:w-16 md:h-16 bg-secondary-container border-2 md:border-[3px] border-ink-black rounded-full shadow-[2px_2px_0_0_#000000] md:shadow-[4px_4px_0_0_#000000] flex items-center justify-center mb-2 md:mb-6 group-hover:rotate-12 transition-transform">
                  <span className="font-headline-md text-[14px] md:text-[24px] font-bold text-on-secondary">03</span>
                </div>
                <span className="font-label-bold text-[10px] md:text-[14px] font-bold text-ink-black/60 md:text-ink-black/50 uppercase tracking-wider md:tracking-widest md:mb-2">PURPOSE</span>
                <h3 className="hidden md:block font-headline-md text-[24px] font-bold text-ink-black uppercase mb-4 group-hover:text-secondary transition-colors">Built for Utility</h3>
                <p className="hidden md:block font-body-md text-[16px] text-on-surface-variant flex-grow leading-relaxed">
                  Whether you are trying to make a highly useful organizational holder or custom structural piece, we emphasize everyday real-world utility.
                </p>
                <div className="hidden md:block mt-stack-sm h-2 w-full bg-surface-container-high rounded-full overflow-hidden border-2 border-ink-black">
                  <div className="h-full bg-secondary-container w-full"></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Project Form Section ── */}
        <section id="start-project" className="w-full px-margin-mobile lg:px-margin-desktop py-stack-lg bg-background relative overflow-hidden">
          {/* Background decorative elements */}
          <div className="absolute top-20 right-10 w-32 h-32 bg-primary-fixed border-[4px] border-ink-black rounded-[32px] rotate-45 -z-0 opacity-50 pointer-events-none"></div>
          <div className="absolute bottom-20 left-10 w-48 h-48 rounded-full border-[4px] border-ink-black border-dashed -z-0 opacity-30 animate-[spin_20s_linear_infinite] pointer-events-none"></div>

          <div className="max-w-[800px] mx-auto bg-paper-white border-[4px] border-ink-black rounded-[48px] shadow-[16px_16px_0_0_#000000] relative z-10 overflow-hidden">

            {/* Header strip */}
            <div className="bg-primary-container border-b-[4px] border-ink-black px-8 lg:px-12 py-8">
              <h2 className="font-headline-lg text-[32px] sm:text-[40px] font-extrabold text-ink-black uppercase leading-tight mb-2">
                Start a Consultation
              </h2>
              <p className="font-body-md text-[16px] text-on-primary-container">
                Drop your name and how to reach you — our team will get back to you personally.
              </p>
            </div>

            {/* Form body */}
            <div className="p-8 lg:p-12 flex flex-col gap-6">
              <form onSubmit={handleSubmit} className="flex flex-col gap-6">

                {/* Name */}
                <div className="flex flex-col gap-2">
                  <label htmlFor="custom-name" className="font-label-bold text-[14px] font-bold text-ink-black uppercase">
                    Your Name
                  </label>
                  <input
                    id="custom-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Smith"
                    className="w-full px-6 py-4 bg-background border-[3px] border-ink-black rounded-xl font-body-md text-[16px] text-ink-black focus:outline-none focus:border-secondary-container focus:shadow-[4px_4px_0_0_#000000] transition-all placeholder:text-outline"
                  />
                </div>

                {/* Contact — email or phone */}
                <div className="flex flex-col gap-2">
                  <label htmlFor="custom-contact" className="font-label-bold text-[14px] font-bold text-ink-black uppercase">
                    Email or Phone Number
                  </label>
                  <input
                    id="custom-contact"
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="name@email.com  or  +91 98765 43210"
                    className="w-full px-6 py-4 bg-background border-[3px] border-ink-black rounded-xl font-body-md text-[16px] text-ink-black focus:outline-none focus:border-secondary-container focus:shadow-[4px_4px_0_0_#000000] transition-all placeholder:text-outline"
                  />
                  <span className="font-body-md text-[13px] text-on-surface-variant">
                    We&apos;ll reach out to discuss your idea — no spam, ever.
                  </span>
                </div>

                {/* Optional description */}
                <div className="flex flex-col gap-2">
                  <label htmlFor="custom-desc" className="font-label-bold text-[14px] font-bold text-ink-black uppercase">
                    What do you have in mind?{" "}
                    <span className="font-normal normal-case text-on-surface-variant">(optional)</span>
                  </label>
                  <textarea
                    id="custom-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Briefly describe your idea, material preference, or any specifics..."
                    className="w-full px-6 py-4 bg-background border-[3px] border-ink-black rounded-xl font-body-md text-[16px] text-ink-black focus:outline-none focus:border-secondary-container focus:shadow-[4px_4px_0_0_#000000] transition-all resize-none placeholder:text-outline"
                  />
                </div>

                {/* Error / Success */}
                {errorMessage && (
                  <div className="flex items-start gap-3 bg-error-container border-[3px] border-ink-black rounded-xl px-5 py-4">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-on-error-container flex-shrink-0 mt-0.5">
                      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                    <p className="font-body-md text-[14px] text-on-error-container">{errorMessage}</p>
                  </div>
                )}
                {successMessage && (
                  <div className="flex items-start gap-3 bg-mint-green border-[3px] border-ink-black rounded-xl px-5 py-4 shadow-[4px_4px_0_0_#000000]">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-ink-black flex-shrink-0 mt-0.5">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    <p className="font-body-md text-[14px] text-ink-black font-medium">{successMessage}</p>
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full mt-2 bg-ink-black text-paper-white font-button-text text-[16px] font-extrabold uppercase px-8 py-5 border-[4px] border-ink-black rounded-full shadow-[6px_6px_0_0_#d83900] hover:shadow-[0px_0px_0_0_#d83900] hover:translate-x-[6px] hover:translate-y-[6px] transition-all flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-[6px_6px_0_0_#d83900]"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                      </svg>
                      Sending...
                    </>
                  ) : (
                    <>
                      Get in Touch
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                      </svg>
                    </>
                  )}
                </button>
              </form>

              {/* Direct email divider */}
              <div className="flex items-center gap-4 mt-2">
                <div className="flex-1 h-[2px] bg-ink-black/10"></div>
                <span className="font-label-bold text-[13px] font-bold text-ink-black/40 uppercase">or</span>
                <div className="flex-1 h-[2px] bg-ink-black/10"></div>
              </div>

              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="flex items-center justify-center gap-3 w-full border-[3px] border-ink-black rounded-xl py-4 bg-background hover:bg-primary-container transition-colors group shadow-[4px_4px_0_0_#000000] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px] transition-all"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-ink-black">
                  <rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="2,4 12,13 22,4"/>
                </svg>
                <span className="font-button-text text-[14px] font-extrabold uppercase text-ink-black">
                  Mail us directly — {CONTACT_EMAIL}
                </span>
              </a>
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
    </div>
  );
}
