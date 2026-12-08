import { describe, expect, it } from 'vitest';
import {
  buildCropAsciiInfoCard,
  CROP_CATEGORIES,
  generateQrSvgMarkup,
  INDIA_CROPS,
} from '@/lib/domain/crop-guide';
import { DEMO_COMMODITIES, DEMO_STATES } from '@/lib/data/seed';

describe('All-India Crop Guide, Seed Coverage & QR Generator', () => {
  it('covers 24 major Indian crops across all 6 categories with ASCII QR cards strictly under 400 chars', () => {
    expect(INDIA_CROPS.length).toBe(24);
    expect(CROP_CATEGORIES.length).toBe(6);

    const ids = INDIA_CROPS.map((c) => c.id);
    expect(ids).toContain('paddy');
    expect(ids).toContain('wheat');
    expect(ids).toContain('soybean');
    expect(ids).toContain('turmeric');
    expect(ids).toContain('cotton');
    expect(ids).toContain('mango');

    for (const crop of INDIA_CROPS) {
      const ascii = buildCropAsciiInfoCard(crop, 'India');
      expect(ascii.length).toBeGreaterThan(80);
      expect(ascii.length).toBeLessThan(400);
      expect(ascii).toContain(crop.name);
      expect(ascii).toContain(crop.season);
    }

    expect(DEMO_STATES.length).toBe(10);
    expect(DEMO_COMMODITIES.length).toBe(24);
  });

  it('generates valid SVG QR code markup for both offline card and URL#cropid', () => {
    const paddy = INDIA_CROPS[0]!;
    const svgText = generateQrSvgMarkup(buildCropAsciiInfoCard(paddy, 'India'), 4);
    expect(svgText).toContain('<svg');
    expect(svgText).toContain('</svg>');

    const svgLink = generateQrSvgMarkup(`https://mandisetu.app/crop-guide#${paddy.id}`, 4);
    expect(svgLink).toContain('<svg');
  });
});
