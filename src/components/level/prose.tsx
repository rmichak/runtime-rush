import type { ReactNode } from "react";

/** Turns `code` and **bold** into elements. Everything else is plain text. */
export function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((piece, i) => {
    if (piece.startsWith("`") && piece.endsWith("`") && piece.length > 2) {
      return (
        <code key={i} className="rounded-[5px] bg-ink/[0.08] px-1.5 py-0.5 font-mono text-[0.9em] font-medium">
          {piece.slice(1, -1)}
        </code>
      );
    }
    if (piece.startsWith("**") && piece.endsWith("**") && piece.length > 4) {
      return <strong key={i}>{piece.slice(2, -2)}</strong>;
    }
    return piece;
  });
}

/**
 * Renders the light markdown that level statements are written in:
 * paragraphs separated by blank lines, and "- " bullet lists.
 */
export function Prose({ text, className = "" }: { text: string; className?: string }) {
  const blocks: ReactNode[] = [];
  text
    .trim()
    .split(/\n{2,}/)
    .forEach((block, b) => {
      const lines = block.split("\n");
      let bullets: string[] = [];
      let para: string[] = [];
      const flush = (key: string) => {
        if (para.length) blocks.push(<p key={`p${key}`}>{inline(para.join(" "))}</p>);
        if (bullets.length) {
          blocks.push(
            <ul key={`u${key}`} className="list-disc space-y-1.5 pl-5 marker:text-flame-600">
              {bullets.map((item, i) => (
                <li key={i}>{inline(item)}</li>
              ))}
            </ul>,
          );
        }
        para = [];
        bullets = [];
      };
      lines.forEach((line, l) => {
        if (line.startsWith("- ")) {
          if (para.length) flush(`${b}-${l}a`);
          bullets.push(line.slice(2));
        } else {
          if (bullets.length) flush(`${b}-${l}b`);
          para.push(line);
        }
      });
      flush(`${b}-end`);
    });
  return <div className={`space-y-3.5 ${className}`}>{blocks}</div>;
}
