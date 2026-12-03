import { render } from "preact";
import { App } from "./app";
import { SalonInfo } from "./components/salon-info";
import "./styles.css";

render(
  <div className="flex min-h-[calc(100dvh-var(--demo-banner-height))] flex-col">
    <div className="flex flex-1 flex-col">
      <App />
    </div>
    <SalonInfo />
  </div>,
  document.getElementById("app")!,
);
