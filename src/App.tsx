import React, { useEffect, useState } from "react";
import Globe from "./Globe";
import "./index.css"; // put your loading-container/loading-gif styles here

const App: React.FC = () => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 2000); // show loading for 2s
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="loading-container">
        <img src="/loading.png" alt="Loading..." className="rotating loading-image" />
      </div>
    );
  }

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        background: "#fcebde",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Main globe area fills available space */}
      <div style={{ flex: 1 }}>
        <Globe />
      </div>

      {/* Footer */}
      <footer
        className="footer"
        // style={{
        //   textAlign: "center",
        //   padding: "12px",
        //   background: "#071827",
        //   color: "white",
        //   fontSize: "14px",
        // }}
      >
        Caffeinated with 🤎 by{" "}
        <a
          href="https://x.com/snicholasxiv"
          target="_blank"
          rel="noopener noreferrer"
          style={{ cursor: "pointer", textDecoration: "none" }}
        >
          @Bandz (✧ᴗ✧)
        </a>
      </footer>
    </div>
  );
};

export default App;