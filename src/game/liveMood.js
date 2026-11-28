// Live light for normal play. Photo Mode can still override this.
// Radii are in world metres. The wider exit radius stops the mood
// flickering when you walk along a boundary.

const PLACES = [
  { id: 'moonlit', si: 'රුවන්වැලිසෑය', en: 'Moonlit stupa', x: -96, z: -138, enter: 46, exit: 64 },
  { id: 'sunset', si: 'ගාලු වෙරළ', en: 'Galle coast', x: 0, z: 162, enter: 72, exit: 92 },
  { id: 'sunset', si: 'කෝණේශ්වරම්', en: 'Koneswaram cliff', x: 168, z: -56, enter: 42, exit: 58 },
  { id: 'village', si: 'මහනුවර', en: 'Kandy village', x: 88, z: 12, enter: 44, exit: 60 },
  { id: 'village', si: 'දඹුල්ල', en: 'Dambulla village', x: 0, z: -158, enter: 42, exit: 58 },
  { id: 'golden', si: 'ශ්‍රී පාදය', en: 'Sri Pada', x: -168, z: 128, enter: 52, exit: 70 },
  { id: 'golden', si: 'ඇල්ල', en: 'Ella bridge', x: -118, z: 48, enter: 36, exit: 50 },
  { id: 'dawn', si: 'රාවණ ඇල්ල', en: 'Ravana Falls', x: -112, z: -42, enter: 34, exit: 48 },
  { id: 'golden', si: 'සීගිරිය', en: 'Sigiriya', x: 0, z: -34, enter: 80, exit: 98 }
];

export function moodForPlace(pos, flying, current = null) {
  if (flying && pos.y > 11) {
    return { id: 'flight', si: 'අහස', en: 'Above the island', line: 'අහස • Above the island' };
  }
  for (const place of PLACES) {
    const d = Math.hypot(pos.x - place.x, pos.z - place.z);
    const limit = current === place.id ? place.exit : place.enter;
    if (d < limit) {
      return { id: place.id, si: place.si, en: place.en, line: `${place.si} • ${place.en}` };
    }
  }
  return { id: 'jungle', si: 'වනාන්තරය', en: 'Jungle', line: 'වනාන්තරය • Jungle' };
}
