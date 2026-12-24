import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

const reader =
  new URLSearchParams(location.search).has("reader") ||
  ["#feeds", "#journals", "#literature", "#top"].includes(location.hash);
if (reader) {
  document.title = "Brilliant Reader";
  void import("./reader");
} else {
  void import("./Discover").then(({ default: Discover }) => {
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <Discover />
      </StrictMode>,
    );
  });
}
