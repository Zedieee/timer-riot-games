import type { PortableTextBlockInput } from './types';

function randomKey(): string {
  return Math.random().toString(36).slice(2, 10);
}

function block(
  style: PortableTextBlockInput['style'],
  text: string,
  listItem?: PortableTextBlockInput['listItem']
): PortableTextBlockInput {
  return {
    _type: 'block',
    _key: randomKey(),
    style,
    ...(listItem ? { listItem, level: 1 } : {}),
    children: [{ _type: 'span', _key: randomKey(), text }],
    markDefs: [],
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function contentToPortableBlocks(content: string): PortableTextBlockInput[] {
  const plain = content.includes('<') ? stripHtml(content) : content;
  const parts = plain
    .split(/\n\n+/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter((part) => part.length > 30);

  if (parts.length === 0) {
    return [block('normal', plain.slice(0, 500) || 'No content available.')];
  }

  const blocks: PortableTextBlockInput[] = [block('normal', parts[0])];

  for (let i = 1; i < parts.length; i += 1) {
    if (i % 3 === 1 && parts[i].length < 80) {
      blocks.push(block('h2', parts[i]));
    } else {
      blocks.push(block('normal', parts[i]));
    }
  }

  return blocks;
}
