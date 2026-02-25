import React from "react";

const chips = [
  { color: "#4285f4", label: "Analyze contract terms" },
  { color: "#81c995", label: "Extract key clauses" },
  { color: "#c58af9", label: "Compare documents" },
  { color: "#fdd663", label: "Ask questions" },
];

function SuggestionChips() {
  return (
    <div className="chips-container anim-chips">
      {chips.map((chip, i) => (
        <button key={i} className="chip">
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: chip.color,
              flexShrink: 0,
            }}
          />
          {chip.label}
        </button>
      ))}
    </div>
  );
}

export default SuggestionChips;
