'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import PageMasthead from '@/app/components/PageMasthead';
import { Button, InputField, SelectField } from '@/app/design-system/controls';
import layout from '@/app/design-system/legacy-layout.module.css';
import styles from './config.module.css';

const subscribeOrigin = () => () => {};
const getOrigin = () => window.location.origin;
const getServerOrigin = () => 'https://endofseasontracker.com';

export default function EmbedConfigPage() {
  const [width, setWidth] = useState('600');
  const [height, setHeight] = useState('400');
  const [transparent, setTransparent] = useState(false);
  const [targetOption, setTargetOption] = useState<'season' | 'current' | 'split1' | 'split2' | 'split3'>('season');
  const [refreshKey, setRefreshKey] = useState(0);

  const baseUrl = useSyncExternalStore(subscribeOrigin, getOrigin, getServerOrigin);
  const splitQuery = targetOption === 'current'
    ? '&split=current'
    : targetOption === 'split1'
    ? '&split=1'
    : targetOption === 'split2'
    ? '&split=2'
    : targetOption === 'split3'
    ? '&split=3'
    : '';

  const embedPath = `/embed?transparent=${transparent ? '1' : '0'}${splitQuery}`;
  const previewUrl = `${embedPath}&_t=${refreshKey}`;
  const embedCode = `<iframe src="${baseUrl}${embedPath}" width="${width}" height="${height}" frameborder="0"></iframe>`;

  const preview = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);
  const [feedback, setFeedback] = useState<{ code: string; message: string } | null>(null);
  const w = Number(width);
  const h = Number(height);
  const validWidth = Number.isInteger(w) && w >= 300 && w <= 1200;
  const validHeight = Number.isInteger(h) && h >= 200 && h <= 800;
  const valid = validWidth && validHeight;
  const scale = valid && available ? Math.min(1, available / w) : 1;

  useEffect(() => {
    const node = preview.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  async function copy(value: string, label: string) {
    setFeedback(null);
    try {
      await navigator.clipboard.writeText(value);
      setFeedback({ code: embedCode, message: label + ' copied to clipboard.' });
    } catch {
      setFeedback({ code: embedCode, message: 'Copy failed. Select the URL or iframe code and copy it manually.' });
    }
  }

  return (
    <main className={styles.page}>
      <PageMasthead kicker="League of Legends · Stream tools" title="Embed Timer Configuration">
        Customize and integrate the countdown timer into your stream or website
      </PageMasthead>
      <div className={layout.container + ' ' + styles.grid}>
        <section className={styles.settings}>
          <h2>Settings</h2>
          <SelectField label="Countdown Target" value={targetOption}
            hint="The widget uses the NA server cutoff for the ranked season and its final split."
            onChange={event => {
              setTargetOption(event.target.value as typeof targetOption);
              setRefreshKey(key => key + 1);
            }}>
            <option value="season">Full ranked season end</option>
            <option value="current">Current split end (auto-detect)</option>
            {[1, 2, 3].map(number => <option key={number} value={'split' + number}>Split {number} end</option>)}
          </SelectField>
          <div className={styles.dimensions}>
            <InputField label="Width" type="number" value={width} min={300} max={1200} required
              hint="300–1200 px" error={validWidth ? undefined : 'Enter a whole number in range.'}
              onChange={event => setWidth(event.target.value)} />
            <InputField label="Height" type="number" value={height} min={200} max={800} required
              hint="200–800 px" error={validHeight ? undefined : 'Enter a whole number in range.'}
              onChange={event => setHeight(event.target.value)} />
          </div>
          <label className={styles.check}>
            <input type="checkbox" checked={transparent} onChange={event => setTransparent(event.target.checked)} />
            Transparent Background
          </label>
        </section>
        <section className={styles.display}>
          <h2>Live Preview</h2>
          <div ref={preview} className={styles.frame} data-transparent={transparent}>
            {valid ? (
              <div style={{ width: w * scale, height: h * scale }}>
                <iframe src={previewUrl} width={w} height={h} title="Timer Preview"
                  style={{ transform: 'scale(' + scale + ')' }} />
              </div>
            ) : <p>Check the width and height to see the preview.</p>}
          </div>
          {valid && <p>{w} × {h} px{scale < 1 && ' · Scaled to fit preview'}</p>}
        </section>
        <section className={styles.instructions}>
          <h2>Quick Setup for OBS</h2>
          <ol>
            <li>Add a <strong>Browser Source</strong> to your scene.</li>
            <li>Paste the OBS URL into the source.</li>
            <li>Set the width and height to match your configuration.</li>
            <li>Enable “Shutdown source when not visible”.</li>
          </ol>
        </section>
        <section className={styles.export}>
          <h2>Embed Code</h2>
          <code>{valid ? embedCode : 'Enter valid dimensions to generate the iframe.'}</code>
          <Button disabled={!valid} onClick={() => copy(embedCode, 'Embed code')}>Copy to Clipboard</Button>
          <InputField label="OBS URL" readOnly value={baseUrl + embedPath} onFocus={event => event.target.select()} />
          <Button appearance="secondary" onClick={() => copy(baseUrl + embedPath, 'OBS URL')}>Copy OBS URL</Button>
          <p role="status">{feedback?.code === embedCode ? feedback.message : ''}</p>
        </section>
      </div>
    </main>
  );
}
