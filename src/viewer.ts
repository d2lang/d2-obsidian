import { App, Modal, Platform } from "obsidian";

type Point = { x: number; y: number };

// Use the rendered SVG itself. A second copy would duplicate marker, mask and
// animation IDs. Keep its place in the note so closing won't move the reader.
export class DiagramViewer extends Modal {
  private placeholder?: HTMLElement;
  private resize?: ResizeObserver;
  private readonly dismiss = () => this.close();

  constructor(app: App, private svg: SVGSVGElement, private signal: AbortSignal) {
    super(app);
  }

  onOpen() {
    if (this.signal.aborted) return this.close();
    this.signal.addEventListener("abort", this.dismiss);
    this.modalEl.classList.add("D2__Viewer");
    this.titleEl.textContent = "D2 diagram";
    const controls = this.contentEl.createDiv({ cls: "D2__Controls" });
    const view = this.contentEl.createDiv({ cls: "D2__Viewport" });
    view.tabIndex = 0;
    view.setAttribute("role", "group");
    view.setAttribute(
      "aria-label",
      "Diagram. Drag or use arrow keys to pan. Use + and − to zoom, 0 to fit."
    );
    const paper = view.createDiv({ cls: "D2__Paper" });
    paper.setAttribute("inert", "");
    const { width, height } = this.svg.viewBox.baseVal;
    this.placeholder = this.svg.ownerDocument.createElement("div");
    this.placeholder.style.height = `${this.svg.parentElement!.offsetHeight}px`;
    this.svg.replaceWith(this.placeholder);
    paper.appendChild(this.svg);

    let scale = 1,
      fit = 1,
      x = 0,
      y = 0;
    let w = 0,
      h = 0;
    const max = 8;
    const center = (): Point => ({ x: w / 2, y: h / 2 });
    const limit = (offset: number, space: number) =>
      space >= 0 ? space / 2 : Math.min(0, Math.max(space, offset));

    // Keep the diagram point under the cursor (or pinch midpoint) stationary
    // while zooming. Center a short axis, clamp a long one to its edges.
    function move(target: number, from = center(), to = from) {
      const next = Math.min(max, Math.max(fit, target));
      x = limit(to.x - (from.x - x) * (next / scale), w - width * next);
      y = limit(to.y - (from.y - y) * (next / scale), h - height * next);
      scale = next;
      paper.style.width = `${width * scale}px`;
      paper.style.height = `${height * scale}px`;
      paper.style.transform = `translate(${x}px, ${y}px)`;
      percent.textContent = scale < 0.01 ? "<1%" : `${Math.round(scale * 100)}%`;
      zoomOut.disabled = scale === fit;
      zoomIn.disabled = scale === max;
    }

    function button(text: string, label: string, run: () => void) {
      const el = controls.createEl("button", { text });
      el.type = "button";
      el.setAttribute("aria-label", label);
      el.onclick = run;
      return el;
    }
    const zoomOut = button("−", "Zoom out", () => move(scale / 1.25));
    const percent = controls.createEl("output");
    percent.setAttribute("aria-label", "Zoom");
    const zoomIn = button("+", "Zoom in", () => move(scale * 1.25));
    button("Fit", "Fit diagram", () => move(fit));
    button("100%", "Actual size", () => move(1));
    if (!Platform.isDesktopApp) button("Done", "Close diagram", this.dismiss);

    function resize() {
      const wasFit = scale === fit;
      const previous = center();
      w = view.clientWidth;
      h = view.clientHeight;
      if (!w || !h) return;
      fit = Math.min(1, w / width, h / height);
      move(wasFit ? fit : scale, previous, center());
    }
    this.resize = new ResizeObserver(resize);
    this.resize.observe(view);
    resize();

    function local(e: MouseEvent): Point {
      const rect = view.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
    view.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? h : 1);
        move(scale * Math.exp(-pixels * 0.002), local(e));
      },
      { passive: false }
    );

    const pointers = new Map<number, Point>();
    const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
    const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    view.onpointerdown = (e) => {
      if (e.button !== 0 || pointers.size >= 2) return;
      view.focus({ preventScroll: true });
      view.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, local(e));
    };
    view.onpointermove = (e) => {
      const from = pointers.get(e.pointerId);
      if (!from) return;
      const to = local(e);
      pointers.set(e.pointerId, to);
      for (const [id, other] of pointers) {
        if (id === e.pointerId) continue;
        const old = distance(from, other);
        if (old > 0)
          move(
            (scale * distance(to, other)) / old,
            midpoint(from, other),
            midpoint(to, other)
          );
        return;
      }
      move(scale, from, to);
    };
    const release = (e: PointerEvent) => pointers.delete(e.pointerId);
    view.onpointerup = view.onpointercancel = view.onlostpointercapture = release;

    this.contentEl.onkeydown = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const to = center();
      let target = scale;
      switch (e.key) {
        case "+":
        case "=":
          target *= 1.25;
          break;
        case "-":
          target /= 1.25;
          break;
        case "0":
          target = fit;
          break;
        case "1":
          target = 1;
          break;
        case "ArrowLeft":
          to.x += 48;
          break;
        case "ArrowRight":
          to.x -= 48;
          break;
        case "ArrowUp":
          to.y += 48;
          break;
        case "ArrowDown":
          to.y -= 48;
          break;
        default:
          return;
      }
      e.preventDefault();
      e.stopPropagation();
      move(target, center(), to);
    };
    view.focus({ preventScroll: true });
  }

  onClose() {
    this.signal.removeEventListener("abort", this.dismiss);
    this.resize?.disconnect();
    this.placeholder?.replaceWith(this.svg);
    this.contentEl.onkeydown = null;
    this.contentEl.empty();
  }
}
