import React from "react";
import { useTheme } from "../contexts/ThemeContext";

/* ── SVG Icons ── */
const PaletteIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="13.5" cy="6.5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="8" cy="21" r="2.5" />
    <circle cx="17.5" cy="17.5" r="2.5" />
    <path d="M12 2a10 10 0 010 20 10 10 0 010-20z" />
  </svg>
);

const ChevronDown = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

/* ── Section Component ── */
const SettingsSection = ({ icon, title, description, children }) => (
  <div
    className="page-card"
    style={{
      padding: 0,
      marginBottom: 16,
      overflow: "hidden",
      borderRadius: 20,
    }}
  >
    <div
      style={{
        padding: "18px 24px 14px",
        display: "flex",
        alignItems: "center",
        gap: 10,
        borderBottom: "1px solid var(--border)",
      }}
    >
      <span style={{ color: "var(--blue)" }}>{icon}</span>
      <div>
        <div
          style={{ fontSize: "0.9375rem", fontWeight: 600, color: "var(--text-pri)" }}
        >
          {title}
        </div>
        {description && (
          <div
            style={{ color: "var(--text-sec)", marginTop: 2, fontSize: "0.78rem" }}
          >
            {description}
          </div>
        )}
      </div>
    </div>
    <div style={{ padding: "16px 24px 20px" }}>{children}</div>
  </div>
);

/* ── Select Row ── */
const SettingSelect = ({ label, desc, value, onChange, options }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "10px 0",
      gap: 16,
    }}
  >
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: "0.875rem", fontWeight: 500, color: "var(--text-pri)" }}>
        {label}
      </div>
      {desc && (
        <div style={{ fontSize: "0.78rem", color: "var(--text-sec)", marginTop: 2 }}>
          {desc}
        </div>
      )}
    </div>
    <div className="custom-select" style={{ minWidth: 160 }}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <span className="custom-select-arrow">
        <ChevronDown />
      </span>
    </div>
  </div>
);

function SettingsPage() {
  const { theme, setTheme, fontSize, setFontSize } = useTheme();

  return (
    <div className="anim-hero">
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">
          Customize your application appearance and preferences.
        </p>
      </div>

      {/* Appearance */}
      <SettingsSection
        icon={<PaletteIcon />}
        title="Appearance"
        description="Customize the look and feel"
      >
        <SettingSelect
          label="Theme"
          desc="Select your preferred color scheme"
          value={theme}
          onChange={setTheme}
          options={[
            { value: "dark", label: "Dark" },
            { value: "light", label: "Light" },
            { value: "system", label: "System Default" },
          ]}
        />
        <div style={{ borderTop: "1px solid var(--border)" }} />
        <SettingSelect
          label="Font Size"
          desc="Adjust the base text size"
          value={fontSize}
          onChange={setFontSize}
          options={[
            { value: "small", label: "Small" },
            { value: "medium", label: "Medium" },
            { value: "large", label: "Large" },
          ]}
        />
      </SettingsSection>

      {/* Info Card */}
      <div
        className="page-card"
        style={{
          padding: "20px 24px",
          marginTop: 20,
          background: "var(--surface2)",
        }}
      >
        <div style={{ fontSize: "0.875rem", color: "var(--text-sec)", lineHeight: 1.6 }}>
          <strong style={{ color: "var(--text-pri)" }}>About this application:</strong>
          <br />
          AI-powered document analysis system using RAG (Retrieval-Augmented Generation).
          Upload documents and get instant insights with semantic search powered by FAISS and LangChain.
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
