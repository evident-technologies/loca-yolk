/** Progressive navigation enhancement; no storage, network or identity authority. */
export function initializeNavigation(doc: Document, view: Window): () => void {
  const nav = doc.getElementById("main-nav");
  if (!nav) return () => {};
  const update = (): void => { nav.classList.toggle("scrolled", view.scrollY > 60); };
  update();
  view.addEventListener("scroll", update, { passive: true });
  return () => view.removeEventListener("scroll", update);
}
if (typeof document !== "undefined" && typeof window !== "undefined") {
  let cleanup = initializeNavigation(document, window);
  window.addEventListener("pagehide", () => cleanup());
  window.addEventListener("pageshow", () => { cleanup(); cleanup = initializeNavigation(document, window); });
}
