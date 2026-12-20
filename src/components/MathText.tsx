import React from 'react';
import katex from 'katex';

interface MathTextProps {
  text?: string | null;
  className?: string;
}

const MATH_TOKEN_RE = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;

/**
 * Hiển thị văn bản tiếng Việt có xen lẫn công thức LaTeX ($...$ và $$...$$) bằng KaTeX.
 * An toàn với chuỗi thường (không dùng HTML thô cho text thông thường).
 */
export const MathText: React.FC<MathTextProps> = ({ text, className = '' }) => {
  if (!text) return null;
  if (!text.includes('$')) {
    return <span className={className}>{text}</span>;
  }

  const parts = text.split(MATH_TOKEN_RE);
  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
          const expr = part.slice(2, -2).trim();
          const html = katex.renderToString(expr, { displayMode: true, throwOnError: false, strict: false });
          return <span key={idx} className="block my-1.5" dangerouslySetInnerHTML={{ __html: html }} />;
        }
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          const expr = part.slice(1, -1).trim();
          const html = katex.renderToString(expr, { displayMode: false, throwOnError: false, strict: false });
          return <span key={idx} className="inline-block align-baseline mx-0.5" dangerouslySetInnerHTML={{ __html: html }} />;
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
};
