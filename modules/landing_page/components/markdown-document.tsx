import * as React from 'react';
import Link from 'next/link';
import { slugifyHeading } from '../lib/markdown-loader';

interface MarkdownDocumentProps {
  markdown: string;
}

const INTERNAL_DOC_LINK_MAP: Record<string, string> = {
  'Kebijakan-Privasi-Orca-Wealthtech.md': '/kebijakan-privasi',
  'Syarat-dan-Ketentuan-Orca-Wealthtech.md': '/syarat-ketentuan',
  'FAQ-Orca-Wealthtech-Brand-Guidelines.md': '/faq',
};

function resolveHref(rawHref: string): { href: string; isInternal: boolean } {
  const mapped = INTERNAL_DOC_LINK_MAP[rawHref];
  if (mapped) {
    return { href: mapped, isInternal: true };
  }
  if (rawHref.startsWith('#') || rawHref.startsWith('/')) {
    return { href: rawHref, isInternal: true };
  }
  return { href: rawHref, isInternal: false };
}

/** Render inline markdown: **bold**, *italic*, `code`, [label](href), and plain email/url. */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex =
    /(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.filter(Boolean).map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, rawHref] = linkMatch;
      const { href, isInternal } = resolveHref(rawHref);
      const className =
        'font-semibold text-orca-secondary underline underline-offset-2 transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent rounded-sm';
      if (isInternal) {
        return (
          <Link key={key} href={href} className={className}>
            {label}
          </Link>
        );
      }
      return (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={className}
        >
          {label}
        </a>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      const code = part.slice(1, -1);
      const isHexColor = /^#[0-9A-Fa-f]{6}$/.test(code);
      return (
        <code
          key={key}
          className="inline-flex items-center gap-1.5 rounded bg-orca-surface-muted px-1.5 py-0.5 font-mono text-[13px] text-orca-primary border border-orca-border-subtle"
        >
          {isHexColor && (
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 rounded-sm border border-black/15"
              style={{ backgroundColor: code }}
            />
          )}
          {code}
        </code>
      );
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={key} className="font-semibold text-orca-ink-heading">
          {renderInline(part.slice(2, -2), `${key}-b`)}
        </strong>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <em key={key} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function isTableSeparator(line: string): boolean {
  return /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(line.trim());
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

/**
 * Renderer Markdown server-side tanpa dependensi eksternal, mengikuti
 * sistem desain Orca Wealthtech (Plus Jakarta Sans + Inter).
 */
export function MarkdownDocument({ markdown }: MarkdownDocumentProps) {
  const lines = markdown.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line)) {
      blocks.push(
        <hr key={`hr-${i}`} className="my-6 border-orca-border-subtle" />
      );
      i += 1;
      continue;
    }

    // Heading 2
    if (/^##\s+/.test(line)) {
      const text = line.replace(/^##\s+/, '').trim();
      const id = slugifyHeading(text);
      blocks.push(
        <h2
          key={`h2-${i}`}
          id={id}
          className="scroll-mt-24 pt-6 first:pt-0 font-heading text-xl font-bold leading-7 text-orca-ink-heading sm:text-2xl sm:leading-8"
        >
          {text}
        </h2>
      );
      i += 1;
      continue;
    }

    // Heading 3
    if (/^###\s+/.test(line)) {
      const text = line.replace(/^###\s+/, '').trim();
      const id = slugifyHeading(text);
      blocks.push(
        <h3
          key={`h3-${i}`}
          id={id}
          className="scroll-mt-24 pt-4 font-heading text-base font-bold leading-6 text-orca-ink-heading sm:text-lg"
        >
          {text}
        </h3>
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      const startIdx = i;
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`bq-${startIdx}`}
          className="my-4 rounded-orca-input border-l-4 border-orca-accent bg-orca-surface-canvas px-4 py-3 text-sm leading-6 text-orca-ink-body"
        >
          {renderInline(quoteLines.join(' '), `bq-${startIdx}`)}
        </blockquote>
      );
      continue;
    }

    // Table
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const startIdx = i;
      const headers = splitTableRow(lines[i]);
      i += 2; // skip header & separator
      const rows: string[][] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        lines[i].includes('|')
      ) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div
          key={`tbl-${startIdx}`}
          className="my-4 overflow-x-auto rounded-orca-input border border-orca-border-subtle"
        >
          <table className="w-full min-w-[480px] border-collapse text-left text-sm">
            <thead className="bg-orca-surface-canvas">
              <tr>
                {headers.map((header, hIdx) => (
                  <th
                    key={`th-${startIdx}-${hIdx}`}
                    className="border-b border-orca-border-subtle px-4 py-3 font-heading text-xs font-bold uppercase tracking-wide text-orca-ink-heading"
                  >
                    {renderInline(header, `th-${startIdx}-${hIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-orca-border-subtle bg-white">
              {rows.map((row, rIdx) => (
                <tr key={`tr-${startIdx}-${rIdx}`} className="align-top">
                  {headers.map((_, cIdx) => (
                    <td
                      key={`td-${startIdx}-${rIdx}-${cIdx}`}
                      className="px-4 py-3 leading-6 text-orca-ink-body"
                    >
                      {renderInline(row[cIdx] ?? '', `td-${startIdx}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(line)) {
      const startIdx = i;
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul
          key={`ul-${startIdx}`}
          className="my-3 list-disc space-y-2 pl-5 text-sm leading-6 text-orca-ink-body sm:text-[15px]"
        >
          {items.map((item, idx) => (
            <li key={`uli-${startIdx}-${idx}`}>
              {renderInline(item, `uli-${startIdx}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (with optional indented sub-bullets)
    if (/^\d+\.\s+/.test(line)) {
      const startIdx = i;
      const items: { text: string; subItems: string[] }[] = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (/^\d+\.\s+/.test(curTrim)) {
          items.push({
            text: curTrim.replace(/^\d+\.\s+/, ''),
            subItems: [],
          });
          i += 1;
        } else if (/^\s+[-*]\s+/.test(cur) && items.length > 0) {
          items[items.length - 1].subItems.push(curTrim.replace(/^[-*]\s+/, ''));
          i += 1;
        } else {
          break;
        }
      }
      blocks.push(
        <ol
          key={`ol-${startIdx}`}
          className="my-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-orca-ink-body sm:text-[15px]"
        >
          {items.map((item, idx) => (
            <li key={`oli-${startIdx}-${idx}`}>
              <span>{renderInline(item.text, `oli-${startIdx}-${idx}`)}</span>
              {item.subItems.length > 0 && (
                <ul className="mt-2 list-disc space-y-1.5 pl-5">
                  {item.subItems.map((sub, sIdx) => (
                    <li key={`olsub-${startIdx}-${idx}-${sIdx}`}>
                      {renderInline(sub, `olsub-${startIdx}-${idx}-${sIdx}`)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const startIdx = i;
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^#{2,3}\s+/.test(lines[i].trim()) &&
      !/^---+$/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !(
        lines[i].includes('|') &&
        i + 1 < lines.length &&
        isTableSeparator(lines[i + 1])
      )
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    blocks.push(
      <p
        key={`p-${startIdx}`}
        className="my-3 text-sm leading-6 text-orca-ink-body sm:text-[15px] sm:leading-7"
      >
        {paraLines.map((pLine, pIdx) => (
          <React.Fragment key={`pl-${startIdx}-${pIdx}`}>
            {pIdx > 0 && <br />}
            {renderInline(pLine, `p-${startIdx}-${pIdx}`)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className="space-y-1">{blocks}</div>;
}
