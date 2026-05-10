import { EB_Garamond, Crimson_Text } from "next/font/google";
import { MatchTheFollowing } from "@/features/match-the-following";

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  variable: "--font-eb-garamond",
});
const crimsonText = Crimson_Text({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-crimson",
});

export default function MatchTheFollowingPage() {
  return (
    <div className={`${ebGaramond.variable} ${crimsonText.variable}`}>
      <MatchTheFollowing />
    </div>
  );
}
