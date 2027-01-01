import flowchart from "flowchart.js";

function renderFlowchart(source, container, diagramIndex) {
  // The parser stores symbols and path options in ordinary JavaScript objects.
  // Keep inherited names out of structural tokens while allowing them in labels.
  for (const line of source.split(/\r?\n/)) {
    const definitionEnd = line.indexOf("=>");
    const structural = definitionEnd >= 0 ? line.slice(0, definitionEnd) : line;
    if (definitionEnd < 0 && !/->|@>/.test(line)) continue;
    const words = structural.match(/[\w$]+/g) || [];
    if (words.some(word => Object.hasOwn(Object.prototype, word))) {
      throw new Error("Reserved flowchart identifier");
    }
  }

  const chart = flowchart.parse(source);
  if (!chart.start) throw new Error("Flowchart needs a connected starting node");

  const descriptions = [];
  const symbols = Object.values(chart.symbols);
  for (const [index, symbol] of symbols.entries()) {
    const name = symbol.text || symbol.symbolType;
    const edges = [];
    for (const branch of ["next", "yes", "no", "path1", "path2", "path3"]) {
      const destination = symbol[branch];
      if (!destination) continue;
      const label = destination.text || destination.symbolType;
      const annotation = symbol[branch + "_annotation"] || branch;
      edges.push(branch === "next" ? label : annotation + " → " + label);
    }
    descriptions.push(edges.length ? name + " → " + edges.join(", ") : name);

    // Links, JS callbacks and arbitrary Raphaël attributes have no place in a
    // static diagram. Also keep author-supplied IDs out of the containing page.
    symbol.link = null;
    symbol.function = null;
    symbol.target = null;
    symbol.lineStyle = {};
    symbol.key = "flowchart-" + diagramIndex + "-node-" + index;
  }

  const theme = getComputedStyle(container);
  const ink = theme.getPropertyValue("--text").trim() || "#1d1c1a";
  const stroke = theme.getPropertyValue("--muted").trim() || "#6b6860";
  chart.drawSVG(container, {
    "font-family": "system-ui, sans-serif",
    "font-size": 14,
    "font-color": ink,
    "line-color": stroke,
    "element-color": stroke,
    "line-width": 2,
    "line-length": 30,
    fill: theme.getPropertyValue("--surface").trim() || "#ffffff",
  });

  const svg = chart.diagram.paper.canvas;
  // Raphaël already sets the viewBox (including negative origins).
  const bounds = svg.viewBox.baseVal;
  if (!(bounds.width > 0 && bounds.height > 0)) throw new Error("Empty flowchart");
  svg.style.maxWidth = "100%";
  svg.style.height = "auto";
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Flowchart. " + descriptions.join(". "));
}

document.querySelectorAll(".doc [data-flowchart] pre > code").forEach((code, index) => {
  const pre = code.parentElement;
  const frame = document.createElement("div");
  frame.className = "diagram-frame";
  // Raphaël needs live SVG text measurements to position the nodes.
  pre.before(frame);
  try {
    renderFlowchart(code.textContent, frame, index);
    pre.remove();
  } catch {
    const message = document.createElement("p");
    message.className = "diagram-error";
    message.textContent = "This flowchart could not be rendered. Its source is shown below.";
    frame.replaceWith(message);
  }
});
