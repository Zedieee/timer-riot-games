'use client';

import { useState } from 'react';
import Navigation from '@/app/components/Navigation';
import SideRailAds from '@/app/components/SideRailAds';
import { 
  RANKS, 
  getDivisionsBetween, 
  calculateGamesNeeded, 
  calculateSuccessProbability,
  LP_PER_DIVISION,
  type Rank
} from '@/lib/rankData';

interface Results {
  lpNeeded: number;
  divisionsBetween: number;
  games: { best: number; average: number; worst: number };
  gamesPerDay: { best: number; average: number; worst: number };
  timePerDay: { best: number; average: number; worst: number };
  probability: number;
  winsNeeded: number;
  totalTime: { best: number; average: number; worst: number };
}

export default function RankCalculatorPage() {
  const [currentRank, setCurrentRank] = useState<Rank>('Gold III');
  const [currentLP, setCurrentLP] = useState(45);
  const [targetRank, setTargetRank] = useState<Rank>('Platinum IV');
  const [winrate, setWinrate] = useState(52);
  const [daysRemaining, setDaysRemaining] = useState(23);
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);

  const calculateResults = () => {
    // Validate target is higher than current
    const currentIndex = RANKS.indexOf(currentRank);
    const targetIndex = RANKS.indexOf(targetRank);
    
    if (targetIndex <= currentIndex) {
      setError('Target rank must be higher than current rank');
      setResults(null);
      return;
    }

    setError(null);

    // Calculate LP needed
    const divisionsBetween = getDivisionsBetween(currentRank, targetRank);
    const lpToNextDivision = LP_PER_DIVISION - currentLP;
    const totalLpNeeded = lpToNextDivision + ((divisionsBetween - 1) * LP_PER_DIVISION);

    // Calculate games needed
    const games = calculateGamesNeeded(totalLpNeeded, winrate);
    
    // Calculate games per day
    const gamesPerDay = {
      best: games.best / daysRemaining,
      average: games.average / daysRemaining,
      worst: games.worst / daysRemaining,
    };

    // Calculate time needed (assuming 35 min per game)
    const timePerDay = {
      best: (gamesPerDay.best * 35) / 60,
      average: (gamesPerDay.average * 35) / 60,
      worst: (gamesPerDay.worst * 35) / 60,
    };

    // Check if time requirements are physically impossible (more than 18 hours/day)
    if (timePerDay.average > 18) {
      setError('Impossible: You would need more than 18 hours per day. Increase days remaining or adjust your goal.');
      setResults(null);
      return;
    }

    // Check if it's extremely unrealistic (more than 12 hours/day)
    if (timePerDay.average > 12 && daysRemaining < 7) {
      setError('Unrealistic: You would need ' + timePerDay.average.toFixed(1) + ' hours per day. Consider increasing days or adjusting your goal.');
      setResults(null);
      return;
    }

    // Calculate success probability
    const probability = calculateSuccessProbability(games.average, daysRemaining, winrate);

    // Calculate wins needed
    const winsNeeded = Math.ceil(games.average * (winrate / 100));

    setResults({
      lpNeeded: totalLpNeeded,
      divisionsBetween,
      games,
      gamesPerDay,
      timePerDay,
      probability,
      winsNeeded,
      totalTime: {
        best: (games.best * 35) / 60,
        average: (games.average * 35) / 60,
        worst: (games.worst * 35) / 60,
      }
    });
  };

  const getProbabilityColor = (prob: number) => {
    if (prob >= 75) return 'text-emerald-400';
    if (prob >= 50) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getProbabilityMessage = (prob: number) => {
    if (prob >= 80) return "🎉 Highly Achievable!";
    if (prob >= 60) return "✅ Definitely Possible!";
    if (prob >= 40) return "⚠️ Challenging but doable";
    return "❌ Very Difficult - Consider adjusting goals";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
      <Navigation />
      <SideRailAds />

      <main className="max-w-6xl mx-auto px-6 sm:px-8 py-16">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-[#F0E6D2] mb-4 tracking-tight">
            Rank Climb Calculator
          </h1>
          <p className="text-[#A09B8C] text-lg">
            Calculate exactly how many games you need to reach your target rank before the season ends
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Input Section */}
          <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#F0E6D2] mb-6">Your Information</h2>

            {/* Current Rank */}
            <div className="mb-6">
              <label className="block text-[#F0E6D2] font-semibold mb-2">Current Rank</label>
              <select
                value={currentRank}
                onChange={(e) => { setCurrentRank(e.target.value as Rank); setTimeout(calculateResults, 0); }}
                className="w-full bg-[#0A0E12] border border-[rgba(200,170,110,0.2)] rounded-lg px-4 py-3 text-[#F0E6D2] focus:border-[#C8AA6E] focus:outline-none"
              >
                {RANKS.map(rank => (
                  <option key={rank} value={rank}>{rank}</option>
                ))}
              </select>
            </div>

            {/* Current LP */}
            <div className="mb-6">
              <label className="block text-[#F0E6D2] font-semibold mb-2">
                Current LP: <span className="text-[#C8AA6E]">{currentLP}</span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={currentLP}
                onChange={(e) => { setCurrentLP(Number(e.target.value)); setTimeout(calculateResults, 0); }}
                className="w-full h-2 bg-[#0A0E12] rounded-lg appearance-none cursor-pointer accent-[#C8AA6E]"
              />
              <div className="flex justify-between text-[#5B5A56] text-xs mt-1">
                <span>0 LP</span>
                <span>100 LP</span>
              </div>
            </div>

            {/* Target Rank */}
            <div className="mb-6">
              <label className="block text-[#F0E6D2] font-semibold mb-2">Target Rank</label>
              <select
                value={targetRank}
                onChange={(e) => { setTargetRank(e.target.value as Rank); setTimeout(calculateResults, 0); }}
                className="w-full bg-[#0A0E12] border border-[rgba(200,170,110,0.2)] rounded-lg px-4 py-3 text-[#F0E6D2] focus:border-[#C8AA6E] focus:outline-none"
              >
                {RANKS.map(rank => (
                  <option key={rank} value={rank}>{rank}</option>
                ))}
              </select>
            </div>

            {/* Winrate */}
            <div className="mb-6">
              <label className="block text-[#F0E6D2] font-semibold mb-2">
                Average Winrate: <span className={winrate < 47 ? "text-red-400" : "text-[#C8AA6E]"}>{winrate}%</span>
              </label>
              <input
                type="range"
                min="40"
                max="70"
                value={winrate}
                onChange={(e) => { setWinrate(Number(e.target.value)); setTimeout(calculateResults, 0); }}
                className="w-full h-2 bg-[#0A0E12] rounded-lg appearance-none cursor-pointer accent-[#C8AA6E]"
              />
              <div className="flex justify-between text-[#5B5A56] text-xs mt-1">
                <span>40%</span>
                <span>70%</span>
              </div>
              {winrate < 47 && (
                <div className="mt-2 text-red-400 text-xs">
                  ⚠️ With winrate below 47%, climbing is extremely difficult and may require many games
                </div>
              )}
            </div>

            {/* Days Remaining */}
            <div className="mb-6">
              <label className="block text-[#F0E6D2] font-semibold mb-2">
                Days Remaining: <span className="text-[#C8AA6E]">{daysRemaining}</span>
              </label>
              <input
                type="range"
                min="1"
                max="60"
                value={daysRemaining}
                onChange={(e) => { setDaysRemaining(Number(e.target.value)); setTimeout(calculateResults, 0); }}
                className="w-full h-2 bg-[#0A0E12] rounded-lg appearance-none cursor-pointer accent-[#C8AA6E]"
              />
              <div className="flex justify-between text-[#5B5A56] text-xs mt-1">
                <span>1 day</span>
                <span>60 days</span>
              </div>
            </div>
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {error ? (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-8 text-center">
                <p className="text-red-400 text-lg">{error}</p>
              </div>
            ) : results ? (
              <>
                {/* Success Probability */}
                <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8 text-center">
                  <h3 className="text-[#A09B8C] text-sm uppercase tracking-wider mb-2">Success Probability</h3>
                  <div className={`text-6xl font-bold mb-2 ${getProbabilityColor(results.probability)}`}>
                    {Math.round(results.probability)}%
                  </div>
                  <p className="text-[#F0E6D2] text-lg font-semibold">
                    {getProbabilityMessage(results.probability)}
                  </p>
                </div>

                {/* Games Needed */}
                <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
                  <h3 className="text-xl font-bold text-[#F0E6D2] mb-4">Games Required</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-[#A09B8C]">Best Case (win streak)</span>
                      <span className="text-[#C8AA6E] font-bold text-xl">{results.games.best} games</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#A09B8C]">Most Likely</span>
                      <span className="text-[#F0E6D2] font-bold text-2xl">{results.games.average} games</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#A09B8C]">Worst Case</span>
                      <span className="text-[#5B5A56] font-bold text-xl">{results.games.worst} games</span>
                    </div>
                  </div>
                </div>

                {/* Daily Requirements */}
                <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
                  <h3 className="text-xl font-bold text-[#F0E6D2] mb-4">Daily Requirements</h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[#A09B8C]">Games per day</span>
                        <span className="text-[#C8AA6E] font-bold">{results.gamesPerDay.average.toFixed(1)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[#A09B8C]">Time per day</span>
                        <span className="text-[#C8AA6E] font-bold">{results.timePerDay.average.toFixed(1)} hours</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Key Stats */}
                <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
                  <h3 className="text-xl font-bold text-[#F0E6D2] mb-4">Summary</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-[#A09B8C]">LP Needed</span>
                      <span className="text-[#F0E6D2] font-semibold">{results.lpNeeded} LP</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A09B8C]">Divisions to Climb</span>
                      <span className="text-[#F0E6D2] font-semibold">{results.divisionsBetween}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A09B8C]">Wins Needed</span>
                      <span className="text-[#F0E6D2] font-semibold">~{results.winsNeeded} wins</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A09B8C]">Total Time (avg)</span>
                      <span className="text-[#F0E6D2] font-semibold">{results.totalTime.average.toFixed(1)} hours</span>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>

        {/* Other Tools */}
        <div className="mt-12 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#F0E6D2] mb-1">Need a quick estimate?</h3>
              <p className="text-[#A09B8C] text-sm">Try our simpler Games Calculator</p>
            </div>
            <a 
              href="/tools/games-calculator"
              className="bg-[#C8AA6E] hover:bg-[#F0E6D2] text-black font-bold px-6 py-3 rounded-lg transition-colors"
            >
              Games Calculator →
            </a>
          </div>
        </div>

        {/* Tips Section */}
        <div className="mt-6 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
          <h3 className="text-xl font-bold text-[#F0E6D2] mb-4">💡 Pro Tips</h3>
          <ul className="space-y-2 text-[#A09B8C]">
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">
              Play during your peak performance hours for better winrate
            </li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">
              Take breaks between games to avoid tilt and maintain focus
            </li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">
              Focus on 2-3 champions you&apos;re confident with
            </li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">
              Consider duo queue with a trusted partner to increase consistency
            </li>
          </ul>
        </div>
      </main>

      <footer className="text-center py-8 text-[#5B5A56] text-xs border-t border-[rgba(200,170,110,0.12)] mt-16">
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
