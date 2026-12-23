export const WEDDING_DETAILS = {
  eyebrow: 'Together with their families',
  bride: {
    name: 'Dr. Minha Subair',
    parentsLine: 'Daughter of Dr. Subair K. S and Beena Subair',
    father: 'Dr. Subair K. S',
    mother: 'Beena Subair',
  },
  groom: {
    name: 'Ehsan Basheer',
    parentsLine: 'Son of Mr. P. Basheer and Noorjahan',
    father: 'Mr. P. Basheer',
    mother: 'Noorjahan',
  },
  inviteLine: 'Cordially invite you to celebrate their wedding',
  date: '14 March 2027',
  time: '11:30 AM',
  venueLabel: 'Venue',
  venueSectionTitle: 'Wedding Venue',
  venueName: 'Keechery Holy Family Church Auditorium',
  directionsLabel: 'GET DIRECTIONS',
  mapsUrl: 'https://maps.app.goo.gl/1FtwQegNC9xXX2yX8?g_st=ic',
  coupleShort: 'Minha & Ehsan',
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
