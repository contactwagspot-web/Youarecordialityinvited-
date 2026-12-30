export const WEDDING_DETAILS = {
  bismillahArabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
  bismillahTransliteration: 'Bismillahir Rahmanir Raheem',
  eyebrow: 'Together with their families',
  bride: {
    name: 'Dr. Minha Subair',
    parentsLine: 'Daughter of Dr. Subair K. S and Beena Subair',
    father: 'Dr. Subair K. S',
    mother: 'Beena Subair',
  },
  groom: {
    name: 'Ehsan Basheer',
    parentsLine: 'Son of Mr. P.K.M. Basheer and Noorjahan',
    father: 'Mr. P.K.M. Basheer',
    mother: 'Noorjahan',
  },
  inviteLine: 'Cordially invite you to celebrate their wedding',
  date: '21 March 2027',
  time: '11:30 AM',
  venueLabel: 'Venue',
  venueSectionTitle: 'Wedding Venue',
  venueName: 'Keechery Holy Family Church Auditorium',
  directionsLabel: 'GET DIRECTIONS',
  mapsUrl: 'https://maps.app.goo.gl/1FtwQegNC9xXX2yX8?g_st=ic',
  inshaAllahArabic: 'إن شاء الله',
  inshaAllahTransliteration: 'Insha Allah',
  coupleShort: 'Ehsan & Minha',
  footerCredit: 'Crafted with love by ZEVAR',
} as const;

export const OPENING_SEQUENCE = {
  totalFrames: 96,
  frameWidth: 720,
  frameHeight: 1280,
  getFrameUrl(index: number): string {
    const clamped = Math.max(0, Math.min(this.totalFrames - 1, Math.round(index)));
    return `/assets/opening/frame_${String(clamped).padStart(3, '0')}.webp`;
  },
} as const;

export const QURAN_BLESSING = {
  photoUrl: '/src/assets/images/quran_wedding_blessing_1798047403424.jpg',
  photoAlt:
    'Open illuminated Holy Quran resting on a carved dark walnut wooden rehal stand beside a softly glowing pierced brass candle lantern, burgundy velvet drapery, and delicate crimson rose petals on ivory marble',
  arabicVerse:
    'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً',
  translation:
    'And of His signs is that He created for you from yourselves mates that you may find tranquillity in them; and He placed between you affection and mercy.',
  reference: 'Surah Ar-Rum · 30:21',
} as const;

export const NASHEED_AUDIO = {
  title: 'Tabsirah Nasheed',
  url: '/assets/aistudio/vidssave.com_20Tabsirah_20_Slowed_20__20reverb__20__20nasheed_20128KBPS_5e63e311.mp3',
  type: 'audio/mpeg',
} as const;
