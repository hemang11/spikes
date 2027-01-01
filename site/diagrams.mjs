import { createMermaid } from 'mermaid';

// Reuse the same rendering when a research file is also shown in its folder preview.
export function diagramRenderer(warnings) {
  const mermaid = createMermaid();
  mermaid.initialize({ deterministic: true, securityLevel: 'strict', theme: 'auto' });
  const images = new Map();

  return async (token, file) => {
    const language = token.lang?.split(/\s+/)[0].toLowerCase();
    if (language !== 'mermaid' && language !== 'flowchart') return;

    if (language === 'flowchart' && /^\s*[^\s=>]+=>/m.test(token.text)) {
      token.legacyFlowchart = true;
      return;
    }
    try {
      if (!images.has(token.text)) images.set(token.text, mermaid.render('diagram', token.text));
      const { svg, width, height } = await images.get(token.text);
      token.diagram = {
        src: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'),
        width: Math.ceil(width),
        height: Math.ceil(height),
        alt: token.text.match(/^\s*accTitle:\s*(.+)$/im)?.[1] ?? 'Mermaid diagram',
      };
    } catch (error) {
      token.diagramError = true;
      const message = `${file}: could not render ${language} diagram: ${error.message}`;
      if (!warnings.includes(message)) warnings.push(message);
    }
  };
}
