import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFullCaption,
  computeBlockMotion,
  computeStoryLayout,
  formatTagsCsv,
  formatTimeMMSS,
  makeExportFileName,
  validateTopicInput,
  wrapTextLines,
} from './render-math';
import { createInitialProject } from './presets';

const mockMeasure = (fontSize: number) => (text: string) => text.length * fontSize * 0.52;

test('wrapTextLines wraps long Indonesian paragraph and preserves explicit newlines', () => {
  const text = 'Suatu ketika Rasulullah Saw menjelaskan kepada sahabat.\nBeliau bersabda:';
  const lines = wrapTextLines(text, 160, mockMeasure(16));
  assert.ok(lines.length >= 3, 'Expected paragraph to wrap across multiple lines');
  assert.equal(lines[lines.length - 1], 'Beliau bersabda:');
});

test('computeBlockMotion returns instant visibility for langsung mode', () => {
  const result = computeBlockMotion(3, 'langsung', 0, 12);
  assert.deepEqual(result, { alpha: 1, offsetY: 0 });
});

test('computeBlockMotion staggers entrance in bertahap mode', () => {
  const firstAtStart = computeBlockMotion(0, 'bertahap', 0.3, 12);
  const laterAtStart = computeBlockMotion(3, 'bertahap', 0.3, 12);
  assert.ok(firstAtStart.alpha > 0.5);
  assert.equal(laterAtStart.alpha, 0);

  const laterSettled = computeBlockMotion(3, 'bertahap', 3.0, 12);
  assert.equal(laterSettled.alpha, 1);
  assert.equal(laterSettled.offsetY, 0);
});

test('computeStoryLayout auto-fits long content above watermark zone', () => {
  const project = createInitialProject();
  const longContent = {
    ...project.content,
    openingCard: project.content.openingCard.repeat(3),
    closingCard: project.content.closingCard.repeat(2),
  };

  const layout = computeStoryLayout(
    longContent,
    {
      topOffsetPercent: 30,
      fontScale: 1.05,
      showQuoteMarks: true,
    },
    (_spec, fontSize) => mockMeasure(fontSize)
  );

  assert.equal(layout.blocks.length, 5);
  assert.ok(layout.effectiveScale < 1.05, 'Expected font scale to shrink for very long content');
  const lastBlock = layout.blocks[layout.blocks.length - 1];
  assert.ok(
    lastBlock.y + lastBlock.height <= layout.watermarkY,
    'Last card must not overlap the bottom watermark'
  );
});

test('buildFullCaption formats body and hashtags properly', () => {
  const out = buildFullCaption('Pesan singkat.', ['#Islam', 'Reels Islami', '']);
  assert.equal(out, 'Pesan singkat.\n\n#Islam #ReelsIslami');
});

test('makeExportFileName strips Arabic ligature and creates safe slug', () => {
  const file = makeExportFileName('DOA RASULULLAH ﷺ', 'UNTUK UMAT!', 'mp4');
  assert.equal(file, 'doa-rasulullah-untuk-umat.mp4');
});

test('formatTimeMMSS pads seconds cleanly', () => {
  assert.equal(formatTimeMMSS(0), '0:00');
  assert.equal(formatTimeMMSS(12), '0:12');
  assert.equal(formatTimeMMSS(75), '1:15');
});

test('validateTopicInput rejects empty or overly short topics', () => {
  assert.ok(validateTopicInput('') !== null);
  assert.ok(validateTopicInput('  ab ') !== null);
  assert.equal(validateTopicInput('Kisah keikhlasan Abu Bakar'), null);
});

test('formatTagsCsv trims, strips hashes, deduplicates, and joins with commas', () => {
  const csv = formatTagsCsv(['#kisah islami', 'Kisah Islami', 'hadits pilihan', ' ', '#hilalfurqan']);
  assert.equal(csv, 'kisah islami, hadits pilihan, hilalfurqan');
});

