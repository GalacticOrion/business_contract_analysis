import React, { useState } from "react";
import ReactMarkdown from "react-markdown";

/* ── SVG Icons ── */
const FileIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
    <polyline points="14 2 14 8 20 8" />
  </svg>
);

const SuccessIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#81c995"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const ErrorIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#f28b82"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10" />
    <line x1="15" y1="9" x2="9" y2="15" />
    <line x1="9" y1="9" x2="15" y2="15" />
  </svg>
);

const ChevronDown = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

function MultiAnalysisResults({ results }) {
  const [expandedIndex, setExpandedIndex] = useState(null);

  if (!results || results.length === 0) {
    return null;
  }

  const successCount = results.filter(r => r.success).length;
  const totalCount = results.length;

  const toggleExpand = (index) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <div className="multi-results-container anim-results">
      <div className="multi-results-header">
        <h3 style={{
          fontSize: 16,
          fontWeight: 600,
          color: "var(--text-pri)",
          margin: 0,
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}>
          <SuccessIcon />
          Analysis Complete
        </h3>
        <div style={{
          fontSize: 13,
          color: "var(--text-sec)",
          marginTop: 4,
        }}>
          {successCount} of {totalCount} documents analyzed successfully
        </div>
      </div>

      <div className="multi-results-list">
        {results.map((result, index) => (
          <div key={index} className={`multi-result-item ${result.success ? 'success' : 'error'}`}>
            <div 
              className="multi-result-header"
              onClick={() => result.success && toggleExpand(index)}
              style={{ cursor: result.success ? 'pointer' : 'default' }}
            >
              <div className="multi-result-icon">
                {result.success ? <SuccessIcon /> : <ErrorIcon />}
              </div>
              <div className="multi-result-info">
                <div className="multi-result-filename">{result.filename}</div>
                <div className="multi-result-status">
                  {result.success ? 'Analysis complete' : `Error: ${result.error}`}
                </div>
              </div>
              {result.success && (
                <div className={`chevron ${expandedIndex === index ? 'expanded' : ''}`}>
                  <ChevronDown />
                </div>
              )}
            </div>

            {result.success && expandedIndex === index && (
              <div className="multi-result-content">
                <div className="results-md">
                  <ReactMarkdown>{result.response}</ReactMarkdown>
                </div>
                {result.sources && (
                  <div className="result-sources">
                    <strong style={{ color: "var(--text-pri)" }}>Sources: </strong>
                    {result.sources}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default MultiAnalysisResults;
