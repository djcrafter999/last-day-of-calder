// The player guide (#68): docs/player-guide.md, bundled into the client and drawn as DOM (never as HTML).
import text from '../../docs/player-guide.md?raw';

export const GUIDE = text;

const inline = (line: string, style: string): HTMLElement => {
  const p = document.createElement('div');
  p.setAttribute('style', style);
  // **bold** and `code`; everything else is plain text.
  for (const part of line.split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
    if (part === '') continue;
    if (part.startsWith('**')) {
      const b = document.createElement('b');
      b.textContent = part.slice(2, -2);
      p.append(b);
    } else if (part.startsWith('`')) {
      const c = document.createElement('code');
      c.setAttribute('style', 'background:#e6dcc4;padding:0 3px;border-radius:3px;font-size:0.9em;');
      c.textContent = part.slice(1, -1);
      p.append(c);
    } else p.append(part);
  }
  return p;
};

/** The guide as elements: headings, paragraphs, lists and tables. */
export const renderGuide = (md: string = GUIDE): HTMLElement => {
  const out = document.createElement('div');
  // A paragraph or a list item, gathered over its wrapped lines before it is drawn.
  let para: string[] = [];
  let item = false;
  const flush = () => {
    if (para.length > 0) out.append(item ? inline(`• ${para.join(' ')}`, 'margin:0 0 4px 8px;') : inline(para.join(' '), 'margin:0 0 8px;'));
    para = [];
    item = false;
  };
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd();
    if (line.startsWith('# ')) {
      flush();
      out.append(inline(line.slice(2), 'font-size:20px;font-weight:bold;margin:0 0 10px;'));
    } else if (line.startsWith('## ')) {
      flush();
      out.append(inline(line.slice(3), 'font-size:16px;font-weight:bold;margin:12px 0 6px;color:#5a3d1a;'));
    } else if (line.startsWith('- ')) {
      flush();
      item = true;
      para.push(line.slice(2));
    } else if (line.startsWith('|')) {
      flush();
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.every((c) => /^-+$/.test(c))) continue;
      out.append(inline(cells.map((c, i) => (i === 0 ? `**${c}**` : c)).join(': '), 'margin:0 0 3px 8px;'));
    } else if (line === '') flush();
    else para.push(line.trim());
  }
  flush();
  return out;
};
