import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

// Browser entrypoint: mount the React app and global stylesheet once.
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
