'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function EmbedConfigPage() {
  const [width, setWidth] = useState(600);
  const [height, setHeight] = useState(400);
  const [transparent, setTransparent] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const baseUrl = typeof window !== 'undefined' 
    ? window.location.origin 
    : 'https://timer-riot-games.vercel.app';
  const embedUrl = `${baseUrl}/embed?transparent=${transparent ? '1' : '0'}`;
  const previewUrl = `${embedUrl}&_t=${refreshKey}`;
  const embedCode = `<iframe src="${embedUrl}" width="${width}" height="${height}" frameborder="0"></iframe>`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(embedCode);
    alert('Embed code copied to clipboard!');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12] text-[#F0E6D2]">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 backdrop-blur-xl bg-black/40 border-b border-[rgba(200,170,110,0.12)]">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 py-4">
          <div className="flex justify-between items-center">
            <Link href="/" className="text-2xl font-bold text-[#C8AA6E] tracking-wider hover:text-[#F0E6D2] transition-colors">
              LoL Timer
            </Link>
            <div className="flex gap-8 text-sm">
              <Link href="/" className="text-[#A09B8C] hover:text-[#F0E6D2] transition-colors font-semibold">
                Home
              </Link>
              <Link href="/about" className="text-[#A09B8C] hover:text-[#F0E6D2] transition-colors font-semibold">
                About
              </Link>
              <Link href="/contact" className="text-[#A09B8C] hover:text-[#F0E6D2] transition-colors font-semibold">
                Contact
              </Link>
              <Link href="/embed/config" className="text-[#C8AA6E] hover:text-[#F0E6D2] transition-colors font-semibold">
                Embed
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 sm:px-8 py-16">
        {/* Título */}
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-[#F0E6D2] tracking-tight mb-3">Embed Timer Configuration</h1>
          <p className="text-[#A09B8C] text-sm">Customize and integrate the countdown timer into your stream or website</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column - Configuration */}
          <div className="space-y-6">
            {/* Configuration Card */}
            <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
              <h2 className="text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Settings</h2>
              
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
                    className="w-full px-4 py-2.5 bg-black border border-[rgba(200,170,110,0.12)] rounded-lg focus:ring-2 focus:ring-[#C8AA6E] focus:border-transparent outline-none text-[#F0E6D2] text-sm"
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
                    className="w-full px-4 py-2.5 bg-black border border-[rgba(200,170,110,0.12)] rounded-lg focus:ring-2 focus:ring-[#C8AA6E] focus:border-transparent outline-none text-[#F0E6D2] text-sm"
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
              </div>
            </div>

            {/* Instructions Card */}
            <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
              <h3 className="text-lg font-bold text-[#F0E6D2] mb-4 tracking-tight">Quick Setup for OBS</h3>
              <ul className="space-y-3">
                <li className="flex gap-3">
                  <span className="text-[#C8AA6E] font-bold text-sm flex-shrink-0">1.</span>
                  <span className="text-[#A09B8C] text-sm">Add a <strong className="text-[#F0E6D2]">Browser Source</strong> to your scene</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-[#C8AA6E] font-bold text-sm flex-shrink-0">2.</span>
                  <span className="text-[#A09B8C] text-sm">Copy the URL from the embed code below</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-[#C8AA6E] font-bold text-sm flex-shrink-0">3.</span>
                  <span className="text-[#A09B8C] text-sm">Set width and height to match your configuration</span>
                </li>
                <li className="flex gap-3">
                  <span className="text-[#C8AA6E] font-bold text-sm flex-shrink-0">4.</span>
                  <span className="text-[#A09B8C] text-sm">Enable <strong className="text-[#F0E6D2]">&quot;Shutdown source when not visible&quot;</strong></span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column - Preview & Code */}
          <div className="space-y-6">
            {/* Preview Card */}
            <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
              <h2 className="text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Live Preview</h2>
              <div className="flex items-center justify-center min-h-[200px]">
                <div className="rounded-lg overflow-hidden shadow-xl" style={{
                  background: transparent ? '#111318' : 'linear-gradient(to bottom, #000000, #0A0E12)'
                }}>
                  <iframe
                    key={refreshKey}
                    src={previewUrl}
                    width="400"
                    height="100"
                    className="border-0 block"
                    title="Timer Preview"
                  />
                </div>
              </div>
              <p className="text-xs text-[#5B5A56] text-center mt-4">Preview updates automatically</p>
            </div>

            {/* Embed Code Card */}
            <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
              <h2 className="text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Embed Code</h2>
              
              <div className="bg-black rounded-lg border border-[rgba(200,170,110,0.12)] p-4 mb-4">
                <pre className="whitespace-pre-wrap break-words text-xs text-[#0BC6E3] font-mono">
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
