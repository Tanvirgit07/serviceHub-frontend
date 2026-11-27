import Favorites from "./_components/Favorites";
import FavoritesLive from "./_components/FavoritesLive";
import { USE_BACKEND_CATALOG } from "@/lib/flags";

export const metadata = { title: "Favorites - ServiceHub" };

export default function Page() {
  return USE_BACKEND_CATALOG ? <FavoritesLive /> : <Favorites />;
}
