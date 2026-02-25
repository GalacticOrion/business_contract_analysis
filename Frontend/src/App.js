import React, { useState } from "react";
import Sidebar from "./components/Sidebar";
import HeroSection from "./components/HeroSection";
import SuggestionChips from "./components/SuggestionChips";
import UploadCard from "./components/UploadCard";
import AnalysisResultsCard from "./components/AnalysisResultsCard";
import MultiAnalysisResults from "./components/MultiAnalysisResults";
import PromptBar from "./components/PromptBar";
import DashboardPage from "./components/DashboardPage";
import PreviousAnalysesPage from "./components/PreviousAnalysesPage";
import ExportsPage from "./components/ExportsPage";
import SettingsPage from "./components/SettingsPage";

/* ── SVG Icons for inline use ── */
const SearchIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <circle cx="11" cy="11" r="6" />
    <path d="M21 21l-4.35-4.35" />
  </svg>
);

function App() {
  /* ── State ── */
  const [activeTab, setActiveTab] = useState("analyze");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [useOnlyDocument, setUseOnlyDocument] = useState(true);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [multiResults, setMultiResults] = useState([]);
  const [promptText, setPromptText] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [sessionIds, setSessionIds] = useState([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeUploadTab, setActiveUploadTab] = useState("upload");
  const [pasteText, setPasteText] = useState("");
  const [urlText, setUrlText] = useState("");
  const [settings, setSettings] = useState({
    documentType: "auto",
    domain: "auto",
    analysisDepth: "standard",
    includeCitations: "yes",
    outputStyle: "bullets",
    outputLanguage: "english",
  });

  /* ── History State ── */
  const [recentAnalyses, setRecentAnalyses] = useState(() => {
    try {
      const saved = localStorage.getItem("recentAnalyses");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load history", e);
      return [];
    }
  });

  const addToHistory = (newItem) => {
    setRecentAnalyses((prev) => {
      const updated = [newItem, ...prev].slice(0, 50);
      localStorage.setItem("recentAnalyses", JSON.stringify(updated));
      return updated;
    });
  };

  const loadHistoryItem = (item) => {
    setResults(item.results);
    setSessionId(item.results.session_id);
    setChatMessages([]);
    setActiveTab("analyze");
  };

  const handleDeleteHistoryItem = (id) => {
    setRecentAnalyses((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      localStorage.setItem("recentAnalyses", JSON.stringify(updated));
      return updated;
    });
  };

  const handleRenameHistoryItem = (id, newTitle) => {
    setRecentAnalyses((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, title: newTitle } : item
      );
      localStorage.setItem("recentAnalyses", JSON.stringify(updated));
      return updated;
    });
  };

  /* ── Derive a meaningful title from the AI response ── */
  const generateMeaningfulTitle = (responseText, fallback) => {
    if (!responseText) return fallback;

    // 1. Try to find "Paper:" or "Title:" label
    const titleLabelMatch = responseText.match(
      /(?:paper|title|document)[:\s]+([^\n]{10,100})/i
    );
    if (titleLabelMatch) return titleLabelMatch[1].trim().replace(/[*_#]/g, "");

    // 2. Try the first markdown heading (## or #)
    const headingMatch = responseText.match(/^#{1,3}\s+(.{10,100})$/m);
    if (headingMatch) return headingMatch[1].trim().replace(/[*_]/g, "");

    // 3. Try the first bold phrase (**text**)
    const boldMatch = responseText.match(/\*\*([^*]{10,100})\*\*/);
    if (boldMatch) return boldMatch[1].trim();

    // 4. Extract first meaningful sentence (≥30 chars, not a gap description)
    const sentences = responseText
      .split(/\n/)
      .map((s) => s.replace(/^[-*#>\s]+/, "").trim())
      .filter((s) => s.length >= 30 && s.length <= 120 && !s.startsWith("Gap"));
    if (sentences.length > 0) return sentences[0];

    return fallback;
  };

  /* ── Analyze handler ── */
  const handleAnalyze = async () => {
    // Validate based on active tab
    if (activeUploadTab === "upload" && selectedFiles.length === 0) {
      console.error("Please upload at least one document");
      return;
    }
    if (activeUploadTab === "paste" && !pasteText.trim()) {
      console.error("Please paste your document text");
      return;
    }
    if (activeUploadTab === "url" && !urlText.trim()) {
      console.error("Please enter a document URL or DOI");
      return;
    }

    setLoading(true);
    setResults(null);
    setMultiResults([]);

    try {
      let response;

      if (activeUploadTab === "paste") {
        // Pasted text analysis
        response = await fetch("http://localhost:8001/api/analyze-text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: pasteText,
            query_type: "Contract Analysis",
          }),
        });
      } else if (activeUploadTab === "url") {
        // URL / DOI analysis
        response = await fetch("http://localhost:8001/api/analyze-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: urlText,
            query_type: "Contract Analysis",
          }),
        });
      } else {
        // File upload analysis - handle multiple files
        if (selectedFiles.length === 1) {
          // Single file - use existing endpoint
          const formData = new FormData();
          formData.append("file", selectedFiles[0]);
          formData.append("query_type", "Contract Analysis");
          response = await fetch("http://localhost:8001/api/analyze", {
            method: "POST",
            body: formData,
          });
        } else {
          // Multiple files - use batch endpoint
          const formData = new FormData();
          selectedFiles.forEach((file) => {
            formData.append("files", file);
          });
          formData.append("query_type", "Contract Analysis");
          response = await fetch("http://localhost:8001/api/analyze-multiple", {
            method: "POST",
            body: formData,
          });
        }
      }

      // Check if response is ok
      if (!response.ok) {
        throw new Error(`Server returned ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success) {
        // Handle multiple results
        if (data.results && Array.isArray(data.results)) {
          setMultiResults(data.results);
          setResults(null);
          // Store ALL session IDs for multi-document chat
          const allSessionIds = data.results
            .filter(r => r.success && r.session_id)
            .map(r => r.session_id);
          setSessionIds(allSessionIds);
          if (allSessionIds.length > 0) {
            setSessionId(allSessionIds[0]); // Keep first for compatibility
          }
          
          // Create history items for multiple files
          const palette = ["#4285f4", "#34a853", "#fbbc05", "#ea4335", "#a142f4", "#24c1e0"];
          
          data.results.forEach((result, index) => {
            if (result.success) {
              const rawTitle = result.filename?.replace(/\.[^/.]+$/, "") || `Document ${index + 1}`;
              const meaningfulTitle = generateMeaningfulTitle(result.response, rawTitle);
              const dotColor = palette[(recentAnalyses.length + index) % palette.length];
              
              const newItem = {
                id: result.session_id || `${Date.now()}-${index}`,
                title: meaningfulTitle,
                date: new Date().toLocaleDateString(),
                type: "Contract Analysis",
                results: result,
                paperName: rawTitle,
                domain: settings.domain !== "auto" ? settings.domain : "General",
                gapsFound: (result.response?.match(/##/g) || []).length,
                dotColor,
              };
              
              addToHistory(newItem);
            }
          });
        } else {
          // Single result
          setResults(data);
          setMultiResults([]);
          setSessionId(data.session_id);
          setSessionIds([data.session_id]);
          
          // Create history item for single file
          const rawTitle =
            activeUploadTab === "upload"
              ? selectedFiles[0]?.name.replace(/\.[^/.]+$/, "")
              : activeUploadTab === "url"
                ? urlText
                : "Text Analysis";

          const meaningfulTitle = generateMeaningfulTitle(data.response, rawTitle);

          // Assign a dot colour cycling through a palette
          const palette = ["#4285f4", "#34a853", "#fbbc05", "#ea4335", "#a142f4", "#24c1e0"];
          const dotColor = palette[recentAnalyses.length % palette.length];

          const newItem = {
            id: data.session_id || Date.now().toString(),
            title: meaningfulTitle,
            date: new Date().toLocaleDateString(),
            type: "Contract Analysis",
            results: data,
            paperName: rawTitle,
            domain: settings.domain !== "auto" ? settings.domain : "General",
            gapsFound: (data.response?.match(/##/g) || []).length,
            dotColor,
          };

          addToHistory(newItem);
        }
        setChatMessages([]);
      } else {
        console.error(data.error || "An error occurred during analysis");
      }
    } catch (err) {
      console.error("Analysis error:", err);
      // Errors are logged to console only, not displayed in UI
      if (err.message?.includes("fetch") || err.message?.includes("Failed to fetch") || err.name === "TypeError") {
        console.error("Failed to connect to the server. Make sure the backend is running on port 8001.");
      } else if (err.message?.includes("Server returned")) {
        console.error(`Server error: ${err.message}`);
      } else {
        console.error(err.message || "An unexpected error occurred. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  /* ── Chat handler ── */
  const handleSendMessage = async (message) => {
    if (!sessionId) return;

    const userMsg = { role: "user", content: message };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatLoading(true);

    try {
      const response = await fetch("http://localhost:8001/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: message,
          session_id: sessionId,
          session_ids: sessionIds.length > 0 ? sessionIds : [sessionId],
          chat_history: [...chatMessages, userMsg],
        }),
      });

      const data = await response.json();

      if (data.success) {
        setChatMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.answer },
        ]);
      } else {
        setChatMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `Error: ${data.error || "Failed to get a response."}`,
          },
        ]);
      }
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Failed to connect to the server. Please try again.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  /* ── Render content based on active sidebar tab ── */
  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <DashboardPage recentAnalyses={recentAnalyses} />;
      case "history":
        return (
          <PreviousAnalysesPage
            setActiveTab={setActiveTab}
            recentAnalyses={recentAnalyses}
            onLoadHistory={loadHistoryItem}
            onDeleteHistory={handleDeleteHistoryItem}
            onRenameHistory={handleRenameHistoryItem}
          />
        );
      case "exports":
        return <ExportsPage results={results} />;
      case "settings":
        return <SettingsPage />;
      default:
        return (
          <>
            <UploadCard
              activeUploadTab={activeUploadTab}
              setActiveUploadTab={setActiveUploadTab}
              selectedFiles={selectedFiles}
              onFilesSelect={setSelectedFiles}
              pasteText={pasteText}
              setPasteText={setPasteText}
              urlText={urlText}
              setUrlText={setUrlText}
            />

            {/* Run Gap Analysis Button */}
            <div className="anim-run" style={{ marginTop: 20 }}>
              <button
                className="run-btn"
                onClick={handleAnalyze}
                disabled={
                  loading ||
                  (activeUploadTab === "upload" && selectedFiles.length === 0) ||
                  (activeUploadTab === "paste" && !pasteText.trim()) ||
                  (activeUploadTab === "url" && !urlText.trim())
                }
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <SearchIcon />
                    Analyze Documents
                  </>
                )}
              </button>
            </div>



            {/* Display single or multiple results */}
            {multiResults.length > 0 ? (
              <MultiAnalysisResults results={multiResults} />
            ) : (
              <AnalysisResultsCard results={results} />
            )}
          </>
        );
    }
  };

  return (
    <div className="app-layout">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        recentAnalyses={recentAnalyses}
        onLoadHistory={loadHistoryItem}
      />

      <div className="main-wrapper">
        <div className="main-content">{renderContent()}</div>
        {activeTab === "analyze" && (results || multiResults.length > 0) && sessionId && (
          <>
            {isChatOpen && (
              <PromptBar
                promptText={promptText}
                setPromptText={setPromptText}
                chatMessages={chatMessages}
                onSendMessage={handleSendMessage}
                chatLoading={chatLoading}
              />
            )}
            <button
              className={`chat-toggle-fab ${isChatOpen ? "open" : ""}`}
              onClick={() => setIsChatOpen((v) => !v)}
              title={isChatOpen ? "Hide chat" : "Ask about analyzed documents"}
            >
              {isChatOpen ? (
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                </svg>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
