import { createProductWorker } from './product-worker.mjs';
import { compareMusicXML, example, keyCancellationExample, keyChangeExample, repeatExample } from './musicxml.mjs';
import prepareMusicXml from './prepare-musicxml-request.py';
import repeatScore from './assets/repeat-and-key.musicxml';
import voicesScore from './assets/simultaneous-voices.musicxml';
import partsScore from './assets/part-assignment.musicxml';
import repeatPdf from './assets/repeat-and-key.pdf';
import voicesPdf from './assets/simultaneous-voices.pdf';
import partsPdf from './assets/part-assignment.pdf';

const scores = [
  { name: 'repeat-and-key', label: 'Repeats and a key change', pdf: repeatPdf, musicxml: repeatScore },
  { name: 'simultaneous-voices', label: 'Two voices on one staff', pdf: voicesPdf, musicxml: voicesScore },
  { name: 'part-assignment', label: 'Note and rest placement across two parts', pdf: partsPdf, musicxml: partsScore },
];
const sampleFiles = new Map(scores.flatMap(score => [
  [score.name + '.pdf', { body: score.pdf, type: 'application/pdf' }],
  [score.name + '.musicxml', { body: score.musicxml, type: 'application/vnd.recordare.musicxml+xml; charset=utf-8' }],
]));

const kitCheckout = 'https://shieldz.cash/unlock/5FXYXBGEQgp2jaLVxVoy';
const xml = { type: 'string', maxLength: 100000 };
const app = createProductWorker({
  operationId: 'compare_musicxml',
  name: 'MusicXML Round-Trip Check',
  path: '/v1/compare',
  description: 'Compare pitched notes, rests, timing, voices, staves, ties, repeat marks, traditional key declarations and explicit key cancellations in two partwise MusicXML scores. Aligns parts and measures by position.',
  price: '0.04', example, run: compareMusicXML,
  verificationReceipt: 'https://lumierepaycheck.org/v1/test-receipts?id=rcpt_803bf19f69884cecb0a0&url=https%3A%2F%2Fmusicxml-roundtrip-check.defcronyke.workers.dev%2Fv1%2Fcompare',
  schema: { type: 'object', required: ['before_xml', 'after_xml'],
    properties: { before_xml: xml, after_xml: xml } },
  guide: [
    { href: '/tools/prepare-musicxml-request.py', label: 'Download the MusicXML and MXL request helper' },
    { href: 'https://github.com/defcron/release-data-qa-mcp/tree/main/examples/musicxml-roundtrip',
      label: 'Try the MusicXML export acceptance workflow' },
    { href: kitCheckout, label: 'Download the offline MusicXML QA kit for US$32.22' },
  ],
  review: { href: '/team-review', label: 'Book a C$1,000 MusicXML export review' },
  privacy: 'Compares supplied score text without storing it. Engraving, non-traditional keys, playback settings and compressed archives are outside this check.',
});

app.get('/example/key-signature', c => c.json({
  request: keyChangeExample, result: compareMusicXML(keyChangeExample),
}));
app.get('/example/key-cancellation', c => c.json({
  request: keyCancellationExample, result: compareMusicXML(keyCancellationExample),
}));
app.get('/example/repeat', c => c.json({
  request: repeatExample, result: compareMusicXML(repeatExample),
}));
app.get('/tools/prepare-musicxml-request.py', c => c.text(prepareMusicXml, 200, {
  'Content-Disposition': 'attachment; filename="prepare-musicxml-request.py"',
}));
app.get('/samples/:file', c => {
  const filename = c.req.param('file');
  const sample = sampleFiles.get(filename);
  if (!sample) return c.notFound();
  return c.body(sample.body, 200, {
    'Content-Type': sample.type,
    'Content-Disposition': 'attachment; filename="' + filename + '"',
    'X-Content-Type-Options': 'nosniff',
  });
});

const reviewSubject = encodeURIComponent('MusicXML export acceptance review');
const reviewBrief = encodeURIComponent([
  'Exporter and build:', 'Target notation editor and version:',
  'Release date:', 'Notation or import behavior to verify:',
].join('\r\n'));

app.get('/team-review', c => c.html(`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>MusicXML Export Acceptance Review</title>
<style>body { max-width: 46rem; margin: 3rem auto; padding: 0 1.25rem; font: 1rem/1.55 system-ui; }</style>
<main>
  <h1>MusicXML Export Acceptance Review</h1>
  <p><strong>C$1,000 fixed fee</strong> for one exporter build and one agreed notation editor.</p>
  <p>Validate up to three short original or synthetic scores. I compare the MusicXML exports with the expected notes, timing, voices, staves, ties, repeat marks, and traditional key signatures. I also check that the exports open in the agreed editor and inspect the specific notation behavior we agree to test.</p>
  <h2>What you receive</h2>
  <ul>
    <li>Reusable score fixtures, a comparison report, and reproduction steps.</li>
    <li>One retest on a replacement build submitted within five business days.</li>
  </ul>
  <h2>Sample scores</h2>
  <p>Use the PDF as the scanner input and the matching MusicXML file as the expected notation.</p>
  <ul>
    ${scores.map(({ name, label }) => `<li>${label} · <a href="/samples/${name}.pdf">PDF</a> · <a href="/samples/${name}.musicxml">MusicXML</a></li>`).join('\n    ')}
  </ul>
  <p><a href="/example/key-signature">Missing key signature example</a> · <a href="/example/key-cancellation">Missing key cancellation example</a> · <a href="/example/repeat">Missing repeat mark example</a></p>
  <p>For local fixture checks, <a href="${kitCheckout}">download the offline MusicXML QA kit</a> for US$32.22. The ZIP includes two single-part scores and a Python comparator for ties, rests, and nested tuplets.</p>
  <h2>Book a review</h2>
  <p>Email the exporter build, editor version, release date, and what you need verified. I confirm the test scope and access before invoicing. Delivery is within two business days of receiving payment and the agreed access or files.</p>
  <p><a href="mailto:jeremy@jeremycarter.ca?subject=${reviewSubject}&amp;body=${reviewBrief}">Email Jeremy to book</a> · <a href="/">Use the automated comparison</a></p>
  <h2>Order the export review with USDC</h2>
  <p><a href="https://wurk.fun/store/111d2a49-3483-4394-8578-e54104575351">Order the full export review on WURK</a> for 800 USDC including the platform fee. WURK holds the funds and releases payment after you approve the report.</p>
</main>
</html>`));

export default app;
