import { GameLayout } from "@/components/GameLayout";
import { TutorialOverlay } from "@/components/TutorialOverlay";
import { LocaleProvider, useLocale } from "@/contexts/LocaleContext";
import { getTutorialPassed } from "@/lib/profile";
import { Achievements } from "@/pages/Achievements";
import { Leaderboard } from "@/pages/Leaderboard";
import { Lobby } from "@/pages/Lobby";
import { Profile } from "@/pages/Profile";
import { Setup } from "@/pages/Setup";
import { Shop } from "@/pages/Shop";
import { useEffect, useState } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";

function HomePage() {
  const { messages, locale } = useLocale();
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    setShowTutorial(!getTutorialPassed());
  }, []);

  return (
    <div className="min-h-screen bg-page flex flex-col items-center justify-center gap-4 p-6">
      {showTutorial && (
        <TutorialOverlay
          locale={locale}
          onClose={() => setShowTutorial(false)}
        />
      )}
      <nav className="flex flex-wrap justify-center gap-3">
        <Link
          to="/setup"
          className="px-6 py-3 rounded-xl bg-amber-500 text-stone-900 font-semibold hover:bg-amber-400 transition min-h-[44px] flex items-center justify-center"
        >
          {messages.home.playSolo}
        </Link>
        <Link
          to="/lobby"
          className="px-6 py-3 rounded-xl bg-panel text-text-primary hover:bg-panel-hover transition min-h-[44px] flex items-center justify-center"
        >
          {messages.home.multiplayer}
        </Link>
        <Link
          to="/profile"
          className="px-6 py-3 rounded-xl bg-panel text-text-primary hover:bg-panel-hover transition min-h-[44px] flex items-center justify-center"
        >
          {messages.home.profile}
        </Link>
        <Link
          to="/leaderboard"
          className="px-6 py-3 rounded-xl bg-panel text-text-primary hover:bg-panel-hover transition min-h-[44px] flex items-center justify-center"
        >
          {messages.home.leaderboard}
        </Link>
        <Link
          to="/shop"
          className="px-6 py-3 rounded-xl bg-panel text-text-primary hover:bg-panel-hover transition min-h-[44px] flex items-center justify-center"
        >
          {messages.home.shop}
        </Link>
        <Link
          to="/achievements"
          className="px-6 py-3 rounded-xl bg-panel text-text-primary hover:bg-panel-hover transition min-h-[44px] flex items-center justify-center"
        >
          {messages.home.achievements}
        </Link>
      </nav>
    </div>
  );
}

function GamePage() {
  return <GameLayout />;
}

export default function App() {
  return (
    <BrowserRouter>
      <LocaleProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/lobby" element={<Lobby />} />
          <Route path="/game" element={<GamePage />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/achievements" element={<Achievements />} />
        </Routes>
      </LocaleProvider>
    </BrowserRouter>
  );
}
