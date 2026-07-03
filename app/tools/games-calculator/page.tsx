'use client';

import { useState, useEffect } from 'react';
import Navigation from '@/app/components/Navigation';
import SideRailAds from '@/app/components/SideRailAds';
import { 
  RANKS, 
  getDivisionsBetween, 
  calculateGamesNeeded,
  LP_PER_DIVISION,
  type Rank
} from '@/lib/rankData';

export default function GamesCalculatorPage() {
  const [currentRank, setCurrentRank] = useState<Rank>('Silver I');
  const [targetRank, setTargetRank] = useState<Rank>('Gold IV');
  const [winrate, setWinrate] = useState(52);
  const [games, setGames] = useState({ best: 0, average: 0, worst: 0 });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    calculateGames();
  }, [currentRank, targetRank, winrate]);

  const calculateGames = () => {
    const currentIndex = RANKS.indexOf(currentRank);
    const targetIndex = RANKS.indexOf(targetRank);
    
    if (targetIndex <= currentIndex) {
      setError('Target rank must be higher than current rank');
      setGames({ best: 0, average: 0, worst: 0 });
      return;
    }

    setError(null);

    // Calculate LP needed (assume starting at 0 LP for simplicity)
    const divisionsBetween = getDivisionsBetween(currentRank, targetRank);
    const totalLpNeeded = divisionsBetween * LP_PER_DIVISION;

    const calculatedGames = calculateGamesNeeded(totalLpNeeded, winrate);
    setGames(calculatedGames);
  };

  // Calculate time estimates
  const getTimeEstimate = (numGames: number) => {
    const hours = (numGames * 35) / 60; // 35 min per game
    return hours;
  };

  const getDivisions = () => {
    return getDivisionsBetween(currentRank, targetRank);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
      <Navigation />
      <SideRailAds />

      <main className="max-w-5xl mx-auto px-6 sm:px-8 py-16">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-[#F0E6D2] mb-4 tracking-tight">
            Games Required Calculator
          </h1>
          <p className="text-[#A09B8C] text-lg">
            Quick calculator to see how many games you need to climb ranks
          </p>
        </div>

        {/* Input Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {/* Current Rank Card */}
          <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
            <label className="block text-[#A09B8C] text-sm uppercase tracking-wider mb-3">Current Rank</label>
            <select
              value={currentRank}
              onChange={(e) => setCurrentRank(e.target.value as Rank)}
              className="w-full bg-[#0A0E12] border border-[rgba(200,170,110,0.2)] rounded-lg px-4 py-3 text-[#F0E6D2] text-lg font-semibold focus:border-[#C8AA6E] focus:outline-none"
            >
              {RANKS.map(rank => (
                <option key={rank} value={rank}>{rank}</option>
              ))}
            </select>
          </div>

          {/* Target Rank Card */}
          <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
            <label className="block text-[#A09B8C] text-sm uppercase tracking-wider mb-3">Target Rank</label>
            <select
              value={targetRank}
              onChange={(e) => setTargetRank(e.target.value as Rank)}
              className="w-full bg-[#0A0E12] border border-[rgba(200,170,110,0.2)] rounded-lg px-4 py-3 text-[#F0E6D2] text-lg font-semibold focus:border-[#C8AA6E] focus:outline-none"
            >
              {RANKS.map(rank => (
                <option key={rank} value={rank}>{rank}</option>
              ))}
            </select>
          </div>

          {/* Winrate Card */}
          <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
            <label className="block text-[#A09B8C] text-sm uppercase tracking-wider mb-3">
              Winrate: <span className={winrate < 47 ? "text-red-400" : "text-[#C8AA6E]"}>{winrate}%</span>
            </label>
            <input
              type="range"
              min="40"
              max="70"
              value={winrate}
              onChange={(e) => setWinrate(Number(e.target.value))}
              className="w-full h-3 bg-[#0A0E12] rounded-lg appearance-none cursor-pointer accent-[#C8AA6E] mt-4"
            />
            <div className="flex justify-between text-[#5B5A56] text-xs mt-2">
              <span>40%</span>
              <span>70%</span>
            </div>
            {winrate < 47 && (
              <div className="mt-2 text-red-400 text-xs">
                ⚠️ Low winrate - climbing will be very difficult
              </div>
            )}
          </div>
        </div>

        {/* Results */}
        {error ? (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-12 text-center">
            <p className="text-red-400 text-xl">{error}</p>
          </div>
        ) : (
          <>
            {/* Main Result */}
            <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-12 text-center mb-8">
              <div className="text-[#A09B8C] text-sm uppercase tracking-wider mb-4">Most Likely Scenario</div>
              <div className="text-[#C8AA6E] text-7xl font-bold mb-4">{games.average}</div>
              <div className="text-[#F0E6D2] text-2xl font-semibold">Games Needed</div>
              <div className="text-[#A09B8C] text-lg mt-4">
                ≈ {getTimeEstimate(games.average).toFixed(1)} hours total
              </div>
            </div>

            {/* Scenarios Grid */}
            <div className="grid md:grid-cols-3 gap-6 mb-12">
              {/* Best Case */}
              <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8 text-center">
                <div className="text-emerald-400 text-sm uppercase tracking-wider mb-3">Best Case</div>
                <div className="text-[#F0E6D2] text-5xl font-bold mb-2">{games.best}</div>
                <div className="text-[#A09B8C]">games</div>
                <div className="text-[#5B5A56] text-sm mt-3">
                  {getTimeEstimate(games.best).toFixed(1)} hours
                </div>
                <div className="text-[#5B5A56] text-xs mt-2">
                  (Winning streak)
                </div>
              </div>

              {/* Average Case */}
              <div className="bg-[#111318] border border-[#C8AA6E] rounded-xl p-8 text-center">
                <div className="text-[#C8AA6E] text-sm uppercase tracking-wider mb-3">Realistic</div>
                <div className="text-[#F0E6D2] text-5xl font-bold mb-2">{games.average}</div>
                <div className="text-[#A09B8C]">games</div>
                <div className="text-[#5B5A56] text-sm mt-3">
                  {getTimeEstimate(games.average).toFixed(1)} hours
                </div>
                <div className="text-[#5B5A56] text-xs mt-2">
                  ({winrate}% WR)
                </div>
              </div>

              {/* Worst Case */}
              <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8 text-center">
                <div className="text-red-400 text-sm uppercase tracking-wider mb-3">Worst Case</div>
                <div className="text-[#F0E6D2] text-5xl font-bold mb-2">{games.worst}</div>
                <div className="text-[#A09B8C]">games</div>
                <div className="text-[#5B5A56] text-sm mt-3">
                  {getTimeEstimate(games.worst).toFixed(1)} hours
                </div>
                <div className="text-[#5B5A56] text-xs mt-2">
                  (Bad luck streak)
                </div>
              </div>
            </div>

            {/* Additional Info */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
                <h3 className="text-xl font-bold text-[#F0E6D2] mb-4">📊 Climb Details</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-[#A09B8C]">From</span>
                    <span className="text-[#F0E6D2] font-semibold">{currentRank}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A09B8C]">To</span>
                    <span className="text-[#C8AA6E] font-semibold">{targetRank}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A09B8C]">Divisions to climb</span>
                    <span className="text-[#F0E6D2] font-semibold">{getDivisions()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A09B8C]">Your winrate</span>
                    <span className="text-[#F0E6D2] font-semibold">{winrate}%</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
                <h3 className="text-xl font-bold text-[#F0E6D2] mb-4">⏱️ Time Breakdown</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-[#A09B8C]">Per game (avg)</span>
                    <span className="text-[#F0E6D2] font-semibold">35 minutes</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A09B8C]">Total time (realistic)</span>
                    <span className="text-[#C8AA6E] font-semibold">{getTimeEstimate(games.average).toFixed(1)} hours</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A09B8C]">If 2 hours/day</span>
                    <span className="text-[#F0E6D2] font-semibold">{Math.ceil(getTimeEstimate(games.average) / 2)} days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A09B8C]">If 4 hours/day</span>
                    <span className="text-[#F0E6D2] font-semibold">{Math.ceil(getTimeEstimate(games.average) / 4)} days</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Note */}
        <div className="mt-12 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
          <h3 className="text-lg font-bold text-[#F0E6D2] mb-3">📝 Note</h3>
          <p className="text-[#A09B8C] text-sm leading-relaxed">
            These calculations assume you start at 0 LP in your current division and need to reach 0 LP in your target division. 
            For more precise calculations including your exact LP, use the <a href="/tools/rank-calculator" className="text-[#C8AA6E] hover:underline">Rank Climb Calculator</a>.
            Average game time is estimated at 35 minutes including queue and champion select.
          </p>
        </div>

        {/* Other Tools */}
        <div className="mt-6 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#F0E6D2] mb-1">Want detailed analysis?</h3>
              <p className="text-[#A09B8C] text-sm">Check out our advanced Rank Climb Calculator with LP tracking</p>
            </div>
            <a 
              href="/tools/rank-calculator"
              className="bg-[#C8AA6E] hover:bg-[#F0E6D2] text-black font-bold px-6 py-3 rounded-lg transition-colors whitespace-nowrap"
            >
              Rank Calculator →
            </a>
          </div>
        </div>
      </main>

      <footer className="text-center py-8 text-[#5B5A56] text-xs border-t border-[rgba(200,170,110,0.12)] mt-16">
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
