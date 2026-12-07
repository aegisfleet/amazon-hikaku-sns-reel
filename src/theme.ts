// B-design constants ported 1:1 from make_cover_b.py
export const NAVY = '#172B4A'; // (23,43,74)
export const GOLD = '#FFD34D'; // (255,211,77)
export const YELLOW = '#FFD81A'; // (255,216,26)
export const YELLOW2 = '#F4C50A'; // (244,197,10)
export const RED = '#E8313C'; // (232,49,60)
export const WHITE = '#FFFFFF';
export const FRAME_BORDER = '#AAB4C3'; // (170,180,195)

export const SITE_NAME = 'ポちのAmazon商品徹底比較.com';

export const FONT_FAMILY = '"M PLUS Rounded 1c", sans-serif';

// PIL stripes: 40px-wide YELLOW2 lines every 84px at 45deg (\ direction).
// Perpendicular period = 84*cos45 ~= 59px, band ~= 28px.
export const stripeBackground = `repeating-linear-gradient(45deg, ${YELLOW} 0px, ${YELLOW} 31px, ${YELLOW2} 31px, ${YELLOW2} 59px)`;
