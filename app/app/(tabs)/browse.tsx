/**
 * app/(tabs)/browse.tsx
 */
import React, { useState } from "react";
import BrowseScreen from "@/screens/BrowseScreen";
import SurahViewScreen from "@/screens/SurahViewScreen";
import { SurahInfo } from "@/utils/quranData";

export default function BrowseTab() {
  const [selectedSurah, setSelectedSurah] = useState<SurahInfo | null>(null);

  if (selectedSurah) {
    return (
      <SurahViewScreen 
        surah={selectedSurah} 
        onBack={() => setSelectedSurah(null)} 
      />
    );
  }

  return <BrowseScreen onSelectSurah={setSelectedSurah} />;
}
