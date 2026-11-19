import React from 'react';
import { FileText } from 'lucide-react';

interface MarkdownAnswerProps {
  content: string;
  onCitationClick?: (docId: string) => void;
  className?: string;
}

type CitationHandler = (docId: string) => void;

/* -------------------------------------------------------------------------- */
/*  Table helpers                                                             */
/* -------------------------------------------------------------------------- */

function splitTableRow(row: string): string[] {
  const trimmed = row.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let current = '';

  for (let i = 0; i < trimmed.length; i += 1) {
    const char = trimmed[i];
    if (char === '\\' && trimmed[i + 1] === '|') {
      current += '|';
      i += 1;
    } else if (char === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

function isTableSeparator(line: string): boolean {
  if (!line.includes('|')) return false;
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell.replace(/\s/g, '')));
}

/* -------------------------------------------------------------------------- */
/*  Inline rendering                                                          */
/* -------------------------------------------------------------------------- */

const INLINE_TOKEN_PATTERN =
  /(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|\[[^\]\n]+\]\([^)\s]+\)|\[(?:doc_[A-Za-z0-9_]+(?:\s*,\s*)?)+\]|https?:\/\/[^\s<]+)/g;

function trimTrailingPunctuation(value: string): { url: string; trailing: string } {
  let url = value;
  let trailing = '';
  while (/[.,;:!?]$/.test(url)) {
    trailing = url.slice(-1) + trailing;
    url = url.slice(0, -1);
  }
  return { url, trailing };
}

function renderInline(
  text: string,
  keyPrefix: string,
  onCitationClick?: CitationHandler
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = new RegExp(INLINE_TOKEN_PATTERN.source, 'g');
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIndex = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-tok-${tokenIndex}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="rounded border border-[#EBEBEB] bg-[#F5F5F5] px-1.5 py-0.5 font-mono text-[12px] text-[#171717]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      nodes.push(
        <strong key={key} className="font-semibold text-[#171717]">
          {renderInline(token.slice(2, -2), key, onCitationClick)}
        </strong>
      );
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      nodes.push(
        <em key={key} className="italic">
          {renderInline(token.slice(1, -1), key, onCitationClick)}
        </em>
      );
    } else if (token.startsWith('[') && token.includes('](')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const isExternal = /^https?:\/\//i.test(href);
        nodes.push(
          <a
            key={key}
            href={href}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="font-medium text-[#0070F3] underline-offset-2 hover:underline"
          >
            {renderInline(label, key, onCitationClick)}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith('[doc_')) {
      const docIds = token
        .slice(1, -1)
        .split(',')
        .map((docId) => docId.trim())
        .filter((docId) => /^doc_[A-Za-z0-9_]+$/.test(docId));

      docIds.forEach((docId, index) => {
        nodes.push(
          <button
            key={`${key}-cite-${index}`}
            type="button"
            onClick={() => onCitationClick?.(docId)}
            className="mx-0.5 inline-flex items-center rounded bg-[#D3E5FF] px-1.5 py-0.5 align-baseline font-mono text-[11.5px] font-medium text-[#0070F3] transition-colors hover:bg-[#0070F3] hover:text-white"
            title={`Jump to source record ${docId}`}
          >
            [{docId}]
          </button>
        );
      });
    } else if (/^https?:\/\//i.test(token)) {
      const { url, trailing } = trimTrailingPunctuation(token);
      nodes.push(
        <a
          key={key}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="break-words font-medium text-[#0070F3] underline-offset-2 hover:underline"
        >
          {url}
        </a>
      );
      if (trailing) nodes.push(trailing);
    } else {
      nodes.push(token);
    }

    lastIndex = pattern.lastIndex;
    tokenIndex += 1;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

/* -------------------------------------------------------------------------- */
/*  Block rendering                                                           */
/* -------------------------------------------------------------------------- */

function renderSourceStrip(documentName: string, fileName: string, key: string): React.ReactNode {
  return (
    <div
      key={key}
      className="flex items-start gap-2.5 rounded-md border border-[#EBEBEB] bg-[#FAFAFA] px-3 py-2.5"
    >
      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#888888]" />
      <div className="min-w-0 flex-1">
        <div className="text-[12.5px] font-medium leading-[17px] text-[#171717]">{documentName}</div>
        <div className="mt-0.5 truncate font-mono text-[10.5px] text-[#888888]" title={fileName}>
          {fileName}
        </div>
      </div>
    </div>
  );
}

function renderTable(rows: string[], keyPrefix: string, onCitationClick?: CitationHandler): React.ReactNode {
  const headerCells = splitTableRow(rows[0]);
  const bodyRows = rows.slice(1).map((row) => splitTableRow(row));
  const columnCount = Math.max(headerCells.length, ...bodyRows.map((row) => row.length), 1);

  const pad = (cells: string[]) => {
    const next = [...cells];
    while (next.length < columnCount) next.push('');
    return next;
  };

  return (
    <div key={keyPrefix} className="w-full">
      <div className="mb-1 flex justify-end sm:hidden">
        <span className="font-mono text-[9.5px] uppercase tracking-[0.4px] text-[#A1A1A1]">
          Swipe table →
        </span>
      </div>
      <div className="w-full overflow-x-auto rounded-md border border-[#EBEBEB]">
        <table className="w-full min-w-[440px] border-collapse text-left text-[12.5px] leading-[18px]">
        <thead>
          <tr className="bg-[#FAFAFA]">
            {pad(headerCells).map((cell, index) => (
              <th
                key={`${keyPrefix}-th-${index}`}
                scope="col"
                className="border-b border-[#EBEBEB] px-3 py-2 align-top font-semibold text-[#4D4D4D]"
              >
                {renderInline(cell, `${keyPrefix}-th-${index}`, onCitationClick)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bodyRows.map((row, rowIndex) => (
            <tr key={`${keyPrefix}-tr-${rowIndex}`} className="even:bg-[#FCFCFC]">
              {pad(row).map((cell, cellIndex) => (
                <td
                  key={`${keyPrefix}-td-${rowIndex}-${cellIndex}`}
                  className="border-b border-[#F0F0F0] px-3 py-2 align-top text-[#333333] last:border-b-0"
                >
                  {cell ? renderInline(cell, `${keyPrefix}-td-${rowIndex}-${cellIndex}`, onCitationClick) : ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

function parseBlocks(content: string, onCitationClick?: CitationHandler): React.ReactNode[] {
  const lines = content.replace(/\r\n?/g, '\n').replace(/\t/g, '  ').split('\n');
  const blocks: React.ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const blockKey = `md-${index}`;

    if (!line.trim()) {
      index += 1;
      continue;
    }

    /* Fenced code blocks */
    if (/^\s*```/.test(line)) {
      const language = line.replace(/^\s*```/, '').trim();
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !/^\s*```/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      index += 1;
      blocks.push(
        <div key={blockKey} className="overflow-hidden rounded-md border border-[#EBEBEB]">
          {language && (
            <div className="border-b border-[#EBEBEB] bg-[#FAFAFA] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#888888]">
              {language}
            </div>
          )}
          <pre className="overflow-x-auto bg-[#FAFAFA] p-3 font-mono text-[12px] leading-[18px] text-[#171717]">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    /* Headings */
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].trim();
      const headingClass =
        level <= 2
          ? 'text-[17px] font-semibold leading-[24px] tracking-[-0.3px] text-[#171717]'
          : level === 3
            ? 'text-[14.5px] font-semibold leading-[21px] text-[#171717]'
            : 'text-[12.5px] font-semibold uppercase leading-[18px] tracking-[0.4px] text-[#4D4D4D]';
      blocks.push(
        React.createElement(
          `h${Math.min(level + 1, 6)}`,
          { key: blockKey, className: headingClass },
          renderInline(headingText, blockKey, onCitationClick)
        )
      );
      index += 1;
      continue;
    }

    /* Horizontal rule */
    if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(line)) {
      blocks.push(<hr key={blockKey} className="border-0 border-t border-[#EBEBEB]" />);
      index += 1;
      continue;
    }

    /* Markdown table */
    if (line.includes('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1])) {
      const tableRows: string[] = [line];
      index += 2;
      while (index < lines.length && lines[index].includes('|') && lines[index].trim()) {
        tableRows.push(lines[index]);
        index += 1;
      }
      blocks.push(renderTable(tableRows, blockKey, onCitationClick));
      continue;
    }

    /* Blockquote */
    if (/^\s*>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^\s*>\s?/, ''));
        index += 1;
      }
      blocks.push(
        <blockquote
          key={blockKey}
          className="border-l-2 border-[#D4D4D4] pl-3 text-[14px] leading-[22px] text-[#4D4D4D]"
        >
          {renderInline(quoteLines.join(' '), blockKey, onCitationClick)}
        </blockquote>
      );
      continue;
    }

    /* Unordered list */
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index])) {
        let item = lines[index].replace(/^\s*[-*+]\s+/, '');
        index += 1;
        while (index < lines.length && lines[index].trim() && !/^\s*[-*+]\s+/.test(lines[index]) && !/^\s*\d+\.\s+/.test(lines[index])) {
          item += ` ${lines[index].trim()}`;
          index += 1;
        }
        items.push(item);
      }
      blocks.push(
        <ul key={blockKey} className="list-disc space-y-1 pl-5 text-[14.5px] leading-[22px] text-[#333333] marker:text-[#888888]">
          {items.map((item, itemIndex) => (
            <li key={`${blockKey}-li-${itemIndex}`}>
              {renderInline(item, `${blockKey}-li-${itemIndex}`, onCitationClick)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    /* Ordered list */
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\s*\d+\.\s+/.test(lines[index])) {
        let item = lines[index].replace(/^\s*\d+\.\s+/, '');
        index += 1;
        while (
          index < lines.length &&
          lines[index].trim() &&
          !/^\s*\d+\.\s+/.test(lines[index]) &&
          !/^\s*[-*+]\s+/.test(lines[index])
        ) {
          item += ` ${lines[index].trim()}`;
          index += 1;
        }
        items.push(item);
      }
      blocks.push(
        <ol key={blockKey} className="list-decimal space-y-1 pl-5 text-[14.5px] leading-[22px] text-[#333333] marker:font-mono marker:text-[11px] marker:text-[#888888]">
          {items.map((item, itemIndex) => (
            <li key={`${blockKey}-oli-${itemIndex}`}>
              {renderInline(item, `${blockKey}-oli-${itemIndex}`, onCitationClick)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    /* Extracted-document source strip */
    const sourceMatch = line.match(/^\[Document:\s*(.+?)\s*\|\s*File:\s*(.+?)\]$/);
    if (sourceMatch) {
      blocks.push(renderSourceStrip(sourceMatch[1], sourceMatch[2], blockKey));
      index += 1;
      continue;
    }

    /* Paragraph */
    const paragraphLines: string[] = [line.trim()];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^\s*```/.test(lines[index]) &&
      !/^#{1,6}\s+/.test(lines[index]) &&
      !/^\s*>\s?/.test(lines[index]) &&
      !/^\s*[-*+]\s+/.test(lines[index]) &&
      !/^\s*\d+\.\s+/.test(lines[index]) &&
      !isTableSeparator(lines[index]) &&
      !(lines[index].includes('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1]))
    ) {
      paragraphLines.push(lines[index].trim());
      index += 1;
    }
    blocks.push(
      (() => {
        const text = paragraphLines.join(' ');

        // Table provenance metadata reads better as a compact caption.
        if (/^Source:\s/i.test(text) && /Dimensions:/i.test(text)) {
          return (
            <p
              key={blockKey}
              className="break-words font-mono text-[11px] leading-[18px] text-[#888888]"
            >
              {renderInline(text, `${blockKey}-meta`, onCitationClick)}
            </p>
          );
        }

        // The backend flattens PDF bullet glyphs into running paragraphs.
        // Promote them back into a readable list when they appear.
        if (text.includes('●')) {
          const segments = text
            .split(/\s*●\s*/)
            .map((segment) => segment.trim())
            .filter(Boolean);
          const lead = segments.shift();
          return (
            <div key={blockKey} className="flex flex-col gap-2">
              {lead && (
                <p className="break-words text-[15px] leading-[24px] text-[#171717]">
                  {renderInline(lead, `${blockKey}-lead`, onCitationClick)}
                </p>
              )}
              {segments.length > 0 && (
                <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-[23px] text-[#333333] marker:text-[#A1A1A1]">
                  {segments.map((item, itemIndex) => (
                    <li key={`${blockKey}-bullet-${itemIndex}`}>
                      {renderInline(item, `${blockKey}-bullet-${itemIndex}`, onCitationClick)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        }
        return (
          <p key={blockKey} className="break-words text-[15px] leading-[24px] text-[#171717]">
            {renderInline(text, blockKey, onCitationClick)}
          </p>
        );
      })()
    );
  }

  return blocks;
}

/**
 * Lightweight, dependency-free markdown renderer tuned for the grounded
 * ABV-IIITM corpus answers: tables, headings, extracted-document source strips,
 * lists, inline code, links and clickable [doc_*] citation chips.
 */
export const MarkdownAnswer: React.FC<MarkdownAnswerProps> = ({
  content,
  onCitationClick,
  className = '',
}) => (
  <div className={`flex flex-col gap-3 ${className}`.trim()}>
    {parseBlocks(content, onCitationClick)}
  </div>
);

export default MarkdownAnswer;
