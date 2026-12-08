import { describe, expect, it } from 'vitest';
import {
  buildCropAsciiInfoCard,
  generateQrSvgMarkup,
  MAHARASHTRA_CROPS,
} from '@/lib/domain/crop-guide';

describe('Maharashtra Crop Guide & QR Generator', () => {
  it('covers all 6 Maharashtra crops with ASCII QR cards strictly under 400 chars', () => {
    expect(MAHARASHTRA_CROPS.map((c) => c.id)).toEqual([
      'soybean',
      'jowar',
      'sugarcane',
      'onion',
      'pomegranate',
      'tur',
    ]);

    for (const crop of MAHARASHTRA_CROPS) {
      const ascii = buildCropAsciiInfoCard(crop);
      expect(ascii.length).toBeGreaterThan(80);
      expect(ascii.length).toBeLessThan(400);
      expect(ascii).toContain(crop.name);
      expect(ascii).toContain(crop.season);
    }
  });

  it('generates valid SVG QR code markup for both offline card and URL#cropid', () => {
    const first = MAHARASHTRA_CROPS[0]!;
    const svgText = generateQrSvgMarkup(buildCropAsciiInfoCard(first), 4);
    expect(svgText).toContain('<svg');
    expect(svgText).toContain('</svg>');

    const svgLink = generateQrSvgMarkup(`https://mandisetu.app/crop-guide#${first.id}`, 4);
    expect(svgLink).toContain('<svg');
  });
});
