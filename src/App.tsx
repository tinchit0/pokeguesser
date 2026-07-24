import { useCallback, useState } from "react";
import { DesktopGame } from "./components/DesktopGame";
import { HomeScreen } from "./components/HomeScreen";
import { MobileGame } from "./components/mobile/MobileGame";
import { useMediaQuery } from "./hooks/useMediaQuery";
import { useSvdGame } from "./hooks/useSvdGame";
import { loadSettings, type GameSettings } from "./lib/settings";

export function App() {
  const [screen, setScreen] = useState<"home" | "game">("home");
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const game = useSvdGame(settings);
  const isMobile = useMediaQuery("(pointer: coarse) and (max-width: 639px)");

  const onStart = useCallback(
    (next: GameSettings) => {
      setSettings(next);
      setScreen("game");
      void game.newGame(next);
    },
    [game],
  );

  const onBack = useCallback(() => {
    game.returnToMenu();
    setScreen("home");
  }, [game]);

  if (screen === "home") {
    return (
      <HomeScreen
        settings={settings}
        stats={game.stats}
        onStart={onStart}
        onResetStats={game.resetStats}
      />
    );
  }

  return isMobile ? (
    <MobileGame game={game} onBack={onBack} />
  ) : (
    <DesktopGame game={game} onBack={onBack} />
  );
}
