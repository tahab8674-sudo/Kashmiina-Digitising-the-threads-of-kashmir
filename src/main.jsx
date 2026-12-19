import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

class PageErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error("Kashmiina render error:", error); }
  render() {
    if (this.state.error) return <main className="fatal"><h1>Kashmiina could not load</h1><p>The page hit an error. Refresh once. If it continues, send a screenshot of this message.</p><pre>{String(this.state.error?.message || this.state.error)}</pre></main>;
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode><PageErrorBoundary><App /></PageErrorBoundary></React.StrictMode>
);
