'use client';

import { useState } from 'react';
import Navigation from '../../components/Navigation';

export default function EmbedConfigPage() {
  const [width, setWidth] = useState(600);
  const [height, setHeight] = useState(400);
  const [transparent, setTransparent] = useState(false);
  const [targetOption, setTargetOption] = useState<'season' | 'current' | 'split1' | 'split2' | 'split3'>('season');
  const [refreshKey, setRefreshKey] = useState(0);

  const baseUrl = typeof window !== 'undefined' 
    ? window.location.origin 
    : 'https://endofseasontracker.com';
  const splitQuery = targetOption === 'current'
    ? '&split=current'
    : targetOption === 'split1'
    ? '&split=1'
    : targetOption === 'split2'
    ? '&split=2'
    : targetOption === 'split3'
    ? '&split=3'
    : '';

  const embedUrl = `${baseUrl}/embed?transparent=${transparent ? '1' : '0'}${splitQuery}`;
  const previewUrl = `${embedUrl}&_t=${refreshKey}`;
  const embedCode = `<iframe src="${embedUrl}" width="${width}" height="${height}" frameborder="0"></iframe>`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(embedCode);
    alert('Embed code copied to clipboard!');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12] text-[#F0E6D2]">
      <Navigation />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {/* Título */}
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F0E6D2] tracking-tight mb-3">Embed Timer Configuration</h1>
          <p className="text-[#A09B8C] text-sm px-4">Customize and integrate the countdown timer into your stream or website</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Left Column - Configuration */}
          <div className="space-y-4 sm:space-y-6">
            {/* Configuration Card */}
            <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-4 sm:p-6">
              <h2 className="text-lg sm:text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Settings</h2>
              
              <div className="space-y-4">
                {/* Width */}
                <div>
                  <label className="block text-sm font-semibold mb-2 text-[#F0E6D2]">
                    Width
                  </label>
                  <input
                    type="number"
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                    className="w-full px-3 sm:px-4 py-2.5 bg-black border border-[rgba(200,170,110,0.12)] rounded-lg focus:ring-2 focus:ring-[#C8AA6E] focus:border-transparent outline-none text-[#F0E6D2] text-sm"
                    min="300"
                    max="1200"
                  />
                  <p className="text-xs text-[#5B5A56] mt-1">300 - 1200 pixels</p>
                </div>

                {/* Height */}
                <div>
                  <label className="block text-sm font-semibold mb-2 text-[#F0E6D2]">
                    Height
                  </label>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="w-full px-3 sm:px-4 py-2.5 bg-black border border-[rgba(200,170,110,0.12)] rounded-lg focus:ring-2 focus:ring-[#C8AA6E] focus:border-transparent outline-none text-[#F0E6D2] text-sm"
                    min="200"
                    max="800"
                  />
                  <p className="text-xs text-[#5B5A56] mt-1">200 - 800 pixels</p>
                </div>

                {/* Transparent Background */}
                <div className="pt-2">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="transparent"
                      checked={transparent}
                      onChange={(e) => {
                        setTransparent(e.target.checked);
                        setRefreshKey(prev => prev + 1);
                      }}
                      className="w-4 h-4 rounded border-[rgba(200,170,110,0.12)] bg-black text-[#C8AA6E] focus:ring-2 focus:ring-[#C8AA6E]"
                    />
                    <label htmlFor="transparent" className="text-sm font-semibold cursor-pointer text-[#F0E6D2]">
                      Transparent Background
                    </label>
                  </div>
                  <p className="text-xs text-[#5B5A56] mt-1 ml-7">Best for OBS overlays</p>
                </div>

                {/* Target: Season vs Split */}
                <div className="pt-4 border-t border-[rgba(200,170,110,0.12)] mt-4">
                  <p className="block text-sm font-semibold mb-2 text-[#F0E6D2]">
                    Countdown Target
                  </p>
                  <div className="space-y-2 text-sm text-[#A09B8C]">
                    <select
                      value={targetOption}
                      onChange={(e) => {
                        const value = e.target.value as typeof targetOption;
                        setTargetOption(value);
                        setRefreshKey(prev => prev + 1);
                      }}
                      className="w-full px-3 sm:px-4 py-2.5 bg-black border border-[rgba(200,170,110,0.25)] rounded-lg focus:ring-2 focus:ring-[#C8AA6E] focus:border-transparent outline-none text-[#F0E6D2] text-sm"
                    >
                      <option value="season">Full ranked season end</option>
                      <option value="current">Current split end (auto-detect)</option>
                      <option value="split1">Split 1 end</option>
                      <option value="split2">Split 2 end</option>
                      <option value="split3">Split 3 end</option>
                    </select>
                    <p className="text-xs text-[#5B5A56] mt-1">Splits are configured from Riot season data (1–3).</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Instructions Card */}
            <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-bold text-[#F0E6D2] mb-4 tracking-tight">Quick Setup for OBS</h3>
              <ul className="space-y-2.5">
                <li className="flex gap-2 sm:gap-3">
                  <span className="text-[#C8AA6E] font-bold text-xs sm:text-sm flex-shrink-0">1.</span>
                  <span className="text-[#A09B8C] text-xs sm:text-sm break-words">Add a <strong className="text-[#F0E6D2]">Browser Source</strong> to your scene</span>
                </li>
                <li className="flex gap-2 sm:gap-3">
                  <span className="text-[#C8AA6E] font-bold text-xs sm:text-sm flex-shrink-0">2.</span>
                  <span className="text-[#A09B8C] text-xs sm:text-sm break-words">Copy the URL from the embed code below</span>
                </li>
                <li className="flex gap-2 sm:gap-3">
                  <span className="text-[#C8AA6E] font-bold text-xs sm:text-sm flex-shrink-0">3.</span>
                  <span className="text-[#A09B8C] text-xs sm:text-sm break-words">Set width and height to match your configuration</span>
                </li>
                <li className="flex gap-2 sm:gap-3">
                  <span className="text-[#C8AA6E] font-bold text-xs sm:text-sm flex-shrink-0">4.</span>
                  <span className="text-[#A09B8C] text-xs sm:text-sm break-words">Enable <strong className="text-[#F0E6D2]">&quot;Shutdown source when not visible&quot;</strong></span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column - Preview & Code */}
          <div className="space-y-4 sm:space-y-6">
            {/* Preview Card */}
            <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-4 sm:p-6">
              <h2 className="text-lg sm:text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Live Preview</h2>
              <div className="flex items-center justify-center min-h-[150px] sm:min-h-[200px] overflow-hidden">
                <div className="rounded-lg overflow-hidden shadow-xl w-full max-w-[350px] sm:max-w-none" style={{
                  background: transparent ? '#111318' : 'linear-gradient(to bottom, #000000, #0A0E12)'
                }}>
                  <iframe
                    key={refreshKey}
                    src={previewUrl}
                    width="100%"
                    height="100"
                    className="border-0 block max-w-full"
                    title="Timer Preview"
                  />
                </div>
              </div>
              <p className="text-xs text-[#5B5A56] text-center mt-3 sm:mt-4">Preview updates automatically</p>
            </div>

            {/* Embed Code Card */}
            <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-4 sm:p-6">
              <h2 className="text-lg sm:text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Embed Code</h2>
              
              <div className="bg-black rounded-lg border border-[rgba(200,170,110,0.12)] p-3 sm:p-4 mb-4 overflow-x-auto">
                <pre className="whitespace-pre-wrap break-all text-xs text-[#0BC6E3] font-mono">
                  <code>{embedCode}</code>
                </pre>
              </div>

              <button
                onClick={copyToClipboard}
                className="w-full px-5 py-2.5 bg-[#C8AA6E] hover:bg-[#F0E6D2] text-black rounded-lg font-bold text-sm transition-colors"
              >
                Copy to Clipboard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
