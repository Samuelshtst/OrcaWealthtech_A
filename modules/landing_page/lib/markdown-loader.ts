import fs from 'node:fs';
import path from 'node:path';

export interface DocumentTocItem {
  id: string;
  title: string;
}

export interface LoadedMarkdownDocument {
  title: string;
  lastUpdated: string | null;
  markdown: string;
  toc: DocumentTocItem[];
}

const GENERAL_DOCS_DIR = path.join(process.cwd(), 'product', 'general');

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[*_`~()[\]]/g, '')
    .replace(/&/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export function loadGeneralMarkdownDocument(filename: string): LoadedMarkdownDocument {
  const fullPath = path.join(GENERAL_DOCS_DIR, filename);
  const raw = fs.readFileSync(fullPath, 'utf8').replace(/\r\n/g, '\n');
  const lines = raw.split('\n');

  let title = filename.replace(/\.md$/i, '');
  let lastUpdated: string | null = null;
  const toc: DocumentTocItem[] = [];
  const bodyLines: string[] = [];

  let skippedTitle = false;
  let skippedUpdated = false;

  for (const line of lines) {
    if (!skippedTitle && /^#\s+/.test(line)) {
      title = line.replace(/^#\s+/, '').trim();
      skippedTitle = true;
      continue;
    }

    if (!skippedUpdated && /^\*\*Terakhir diperbarui:\*\*/i.test(line.trim())) {
      lastUpdated = line.replace(/^\*\*Terakhir diperbarui:\*\*/i, '').trim();
      skippedUpdated = true;
      continue;
    }

    if (/^##\s+/.test(line)) {
      const headingText = line.replace(/^##\s+/, '').trim();
      toc.push({
        id: slugifyHeading(headingText),
        title: headingText,
      });
    }

    bodyLines.push(line);
  }

  return {
    title,
    lastUpdated,
    markdown: bodyLines.join('\n').trim(),
    toc,
  };
}
