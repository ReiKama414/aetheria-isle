import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import "./app/styles.css";

const blockCopy = (event: Event) => event.preventDefault();
const blockDrag = (event: DragEvent) => {
  const target = event.target;
  if (
    target instanceof HTMLImageElement ||
    target instanceof HTMLCanvasElement ||
    target instanceof SVGElement ||
    target instanceof HTMLVideoElement
  ) {
    event.preventDefault();
  }
};
document.addEventListener("copy", blockCopy);
document.addEventListener("cut", blockCopy);
document.addEventListener("dragstart", blockDrag);

createRoot(document.getElementById("root")!).render(<App />);
