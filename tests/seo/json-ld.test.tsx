import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import JsonLd from '@/app/components/JsonLd';
import TftJsonLd from '@/app/components/TftJsonLd';
import { FaqJsonLd } from '@/lib/seo/faq-json-ld';
import { JsonLdScript } from '@/lib/seo/json-ld';

const text = '</ScRiPt><span>contenido & "citas" 🏆</span>';

function scriptData(markup: string): unknown {
  const match = /^<script type="application\/ld\+json">([^<]*)<\/script>$/.exec(markup);
  expect(match).not.toBeNull();
  return JSON.parse(match![1]);
}

describe('structured data script rendering', () => {
  it('keeps markup-shaped text inside the script while preserving the JSON value', () => {
    const data = { title: text, nested: ['a > b', 'línea\nnueva'] };
    const markup = renderToStaticMarkup(<JsonLdScript data={data} />);
    expect(markup).toContain('\\u003c');
    expect(scriptData(markup)).toEqual(data);
  });

  it('preserves FAQ shape and renders nothing for an empty list', () => {
    expect(renderToStaticMarkup(<FaqJsonLd items={[]} />)).toBe('');
    const markup = renderToStaticMarkup(<FaqJsonLd items={[{ question: text, answer: text }]} />);
    expect(scriptData(markup)).toMatchObject({
      '@type': 'FAQPage',
      mainEntity: [{ name: text, acceptedAnswer: { text } }],
    });
  });

  it('uses the shared serializer for the LoL and TFT countdowns', () => {
    const startDate = '2026-01-01T00:00:00Z';
    const lol = renderToStaticMarkup(<JsonLd season={{ year: 2026, summary: text }} faqs={[{ question: text, answer: text }]} />);
    const tft = renderToStaticMarkup(<TftJsonLd seasonName={text} startDate={startDate} />);
    const scripts = lol.match(/<script type="application\/ld\+json">[^<]*<\/script>/g) ?? [];
    expect(scripts).toHaveLength(2);
    const [application = '', faq = ''] = scripts;
    expect(scriptData(application)).toEqual(expect.arrayContaining([
      expect.objectContaining({ '@type': 'WebApplication', description: text }),
    ]));
    expect(scriptData(faq)).toMatchObject({
      '@type': 'FAQPage', mainEntity: [expect.objectContaining({ name: text })],
    });
    expect(scriptData(tft)).toEqual(expect.arrayContaining([
      expect.objectContaining({ '@type': 'WebApplication', keywords: expect.stringContaining(text) }),
    ]));
  });
});
