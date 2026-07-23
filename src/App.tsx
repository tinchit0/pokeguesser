import { DesktopGame } from "./components/DesktopGame";
import { MobileGame } from "./components/mobile/MobileGame";
import { useMediaQuery } from "./hooks/useMediaQuery";
import { useSvdGame } from "./hooks/useSvdGame";

export function App() {
  const game = useSvdGame();
  const isMobile = useMediaQuery("(pointer: coarse) and (max-width: 639px)");

  return isMobile ? <MobileGame game={game} /> : <DesktopGame game={game} />;
}
