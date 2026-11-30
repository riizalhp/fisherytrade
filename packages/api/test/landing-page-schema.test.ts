import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LANDING_PAGE_DOCUMENT,
  LANDING_SECTION_KEYS,
  buildDefaultLandingDocumentFromHero,
  collectLandingMediaUrls,
  isSafeHref,
  landingPageDocumentSchema,
  normalizeLandingPageDocument,
  normalizeSectionOrder,
  sanitizeHref,
  type LandingPageDocument,
} from '../src/services/landing-page-schema.ts';
import { createPreviewToken, verifyPreviewToken } from '../src/services/preview-token.ts';

test('isSafeHref & sanitizeHref block dangerous URL schemes', () => {
  assert.equal(isSafeHref('javascript:alert(1)'), false);
  assert.equal(isSafeHref('  DATA:text/html,<script> '), false);
  assert.equal(isSafeHref('vbscript:msgbox(1)'), false);
  assert.equal(isSafeHref('//evil.example.com'), false);

  assert.equal(isSafeHref('/produk'), true);
  assert.equal(isSafeHref('#contact-cta'), true);
  assert.equal(isSafeHref('https://fisherytrade.com/id/produk'), true);

  assert.equal(sanitizeHref('javascript:alert(1)', '/produk'), '/produk');
  assert.equal(sanitizeHref('#our-journey', '/produk'), '#our-journey');
});

test('normalizeSectionOrder deduplicates and preserves all canonical sections', () => {
  const result = normalizeSectionOrder(['contactCta', 'hero', 'hero']);
  assert.equal(result[0], 'contactCta');
  assert.equal(result[1], 'hero');
  assert.equal(result.length, LANDING_SECTION_KEYS.length);
  assert.equal(new Set(result).size, LANDING_SECTION_KEYS.length);
});

test('normalizeLandingPageDocument enforces maxActiveSlides and clamps limits', () => {
  const doc: LandingPageDocument = structuredClone(DEFAULT_LANDING_PAGE_DOCUMENT);
  doc.hero.maxActiveSlides = 2;
  doc.hero.slideIntervalSec = 99;
  doc.featuredCatalog.maxItems = 20;
  doc.hero.slides = [
    { id: '1', imageUrl: '/api/media/banners/a.webp', isActive: true, order: 10 },
    { id: '2', imageUrl: '/api/media/banners/b.webp', isActive: true, order: 20 },
    { id: '3', imageUrl: '/api/media/banners/c.webp', isActive: true, order: 30 },
  ];

  const normalized = normalizeLandingPageDocument(doc);
  assert.equal(normalized.hero.slideIntervalSec, 30);
  assert.equal(normalized.featuredCatalog.maxItems, 8);
  assert.deepEqual(
    normalized.hero.slides.map((s) => ({ id: s.id, isActive: s.isActive, order: s.order })),
    [
      { id: '1', isActive: true, order: 1 },
      { id: '2', isActive: true, order: 2 },
      { id: '3', isActive: false, order: 3 },
    ]
  );
});

test('landingPageDocumentSchema validates default document cleanly', () => {
  const parsed = landingPageDocumentSchema.safeParse(DEFAULT_LANDING_PAGE_DOCUMENT);
  assert.equal(parsed.success, true);
});

test('collectLandingMediaUrls finds all SeaweedFS /api/media/ paths across sections', () => {
  const doc: LandingPageDocument = structuredClone(DEFAULT_LANDING_PAGE_DOCUMENT);
  doc.seo.ogImageUrl = '/api/media/banners/og.webp';
  doc.whoWeAre.imageUrl = '/api/media/banners/who.webp';
  doc.hero.slides = [{ id: 's1', imageUrl: '/api/media/banners/hero1.webp', isActive: true, order: 1 }];
  doc.ourJourney.steps[0].imageUrl = '/api/media/banners/step1.webp';
  doc.ourCommitment.pillars[1].imageUrl = '/api/media/banners/commit2.webp';

  const urls = collectLandingMediaUrls(doc);
  assert.deepEqual(
    Array.from(urls).sort(),
    [
      '/api/media/banners/commit2.webp',
      '/api/media/banners/hero1.webp',
      '/api/media/banners/og.webp',
      '/api/media/banners/step1.webp',
      '/api/media/banners/who.webp',
    ]
  );
});

test('buildDefaultLandingDocumentFromHero merges legacy hero settings and slides', () => {
  const doc = buildDefaultLandingDocumentFromHero(
    {
      titleId: 'Judul Khusus ID',
      titleEn: 'Custom Title EN',
      subtitleId: 'Sub ID',
      subtitleEn: 'Sub EN',
      showPrimaryBtn: false,
      primaryBtnLabelId: 'Lihat',
      primaryBtnLabelEn: 'View',
      primaryBtnUrl: '/produk',
      showSecondaryBtn: true,
      secondaryBtnLabelId: 'Kontak',
      secondaryBtnLabelEn: 'Contact',
      secondaryBtnUrl: '#contact-cta',
      slideIntervalSec: 8,
      maxActiveSlides: 3,
    },
    [{ id: 'legacy-1', imageUrl: '/api/media/banners/legacy.webp', isActive: true, order: 1 }]
  );

  assert.equal(doc.hero.title.id, 'Judul Khusus ID');
  assert.equal(doc.hero.title.en, 'Custom Title EN');
  assert.equal(doc.hero.showPrimaryBtn, false);
  assert.equal(doc.hero.slideIntervalSec, 8);
  assert.equal(doc.hero.slides.length, 1);
  assert.equal(doc.hero.slides[0].imageUrl, '/api/media/banners/legacy.webp');
});

test('preview token verifies valid token and rejects tampered or wrong-scope token', () => {
  const token = createPreviewToken('landing-page', 300);
  assert.equal(verifyPreviewToken(token, 'landing-page'), true);
  assert.equal(verifyPreviewToken(token, 'other-scope'), false);
  assert.equal(verifyPreviewToken(`${token}tampered`, 'landing-page'), false);
  assert.equal(verifyPreviewToken('1000.deadbeef', 'landing-page'), false);
});
