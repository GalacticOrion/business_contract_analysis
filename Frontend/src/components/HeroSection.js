import React from "react";

function HeroSection() {
  return (
    <div className="hero-section anim-hero">
      <h1 className="hero-title">
        <span style={{ color: "var(--text-pri)" }}>Analyze Documents </span>
        <span className="animated-gradient-text">with AI</span>
      </h1>
      <p className="hero-subtitle">
        Upload contracts, business documents, or PDFs and get instant AI-powered
        insights, summaries, and answers to your questions.
      </p>
    </div>
  );
}

export default HeroSection;
