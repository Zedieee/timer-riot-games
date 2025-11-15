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
    <div className="h-screen overflow-hidden bg-linear-to-br from-slate-900 via-blue-950 to-slate-900 text-white flex flex-col">
      {/* Patrón de fondo */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.3),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(168,85,247,0.3),transparent_50%)]" />
      </div>
      <div className="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent" />
      
      {/* Navbar igual al diseño principal */}
      <nav className="relative z-10 flex justify-between items-center px-8 py-4">
        <Link href="/" className="text-2xl font-bold text-white tracking-wider hover:text-blue-400 transition-colors">
          LoL Timer
        </Link>
        <div className="flex gap-6 text-sm text-gray-300">
          <Link href="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <Link href="/embed/config" className="hover:text-white transition-colors">
            Embed
          </Link>
          <a href="https://twitter.com/leagueoflegends" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
            Twitter
          </a>
          <a href="https://discord.gg/leagueoflegends" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
            Discord
          </a>
        </div>
      </nav>

      <div className="relative flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-8 py-6">
          {/* Título centrado */}
          <h1 className="text-2xl font-bold text-center mb-6">Embed Timer Configuration</h1>

          {/* Preview */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 mb-6 border border-slate-700">
            <h2 className="text-lg font-semibold mb-3">Preview</h2>
            <div className="flex items-center justify-center">
              <div className={`rounded-lg overflow-hidden inline-block p-4 ${
                transparent ? 'bg-gradient-to-br from-gray-100 to-gray-200' : 'bg-slate-900'
              }`}>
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
          </div>

          {/* Configuration */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 mb-6 border border-slate-700">
            <h2 className="text-lg font-semibold mb-4">Configuration</h2>
            
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              {/* Width */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Width (pixels)
                </label>
                <input
                  type="number"
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                  min="300"
                  max="1200"
                />
              </div>

              {/* Height */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Height (pixels)
                </label>
                <input
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                  min="200"
                  max="800"
                />
              </div>
            </div>

            {/* Transparent Background */}
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="transparent"
                checked={transparent}
                onChange={(e) => {
                  setTransparent(e.target.checked);
                  setRefreshKey(prev => prev + 1);
                }}
                className="w-5 h-5 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-2 focus:ring-blue-500"
              />
              <label htmlFor="transparent" className="text-sm font-medium cursor-pointer">
                Transparent Background
              </label>
            </div>
          </div>

          {/* Embed Code */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700">
            <h2 className="text-lg font-semibold mb-3">Embed Code</h2>
            
            <div className="bg-slate-900 rounded-lg border border-slate-700 p-3 mb-3">
              <pre className="whitespace-pre-wrap break-words text-xs text-green-400 mb-2">
                <code>{embedCode}</code>
              </pre>
              <button
                onClick={copyToClipboard}
                className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm font-medium transition-colors"
              >
                Copy Embed Code
              </button>
            </div>

            {/* Instructions */}
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
              <h3 className="text-yellow-400 font-semibold mb-2 text-sm">Instructions for Streamers</h3>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• Copy the embed code above</li>
                <li>• In OBS, add a <strong>Browser Source</strong></li>
                <li>• Set the <strong>URL</strong> to: <code className="bg-slate-900 px-2 py-1 rounded">{embedUrl}</code></li>
                <li>• Set <strong>width</strong> and <strong>height</strong> to match your settings</li>
                <li>• Enable <strong>&quot;Shutdown source when not visible&quot;</strong> for performance</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
