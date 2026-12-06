import { XMLParser, XMLValidator } from 'fast-xml-parser';

const parser = new XMLParser({ preserveOrder: true, ignoreAttributes: false,
  parseTagValue: false, processEntities: false });
const zero = [0n, 1n];

function fraction(numerator, denominator) {
  let a = numerator < 0n ? -numerator : numerator;
  let b = denominator;
  while (b) [a, b] = [b, a % b];
  return [numerator / a, denominator / a];
}

function add([a, b], [c, d], sign = 1n) {
  return fraction(a * d + sign * c * b, b * d);
}

function decimal(value) {
  if (typeof value !== 'string' || !/^[+-]?(?:\d{1,9}(?:\.\d{0,6})?|\.\d{1,6})$/.test(value)) {
    throw new Error('Expected a bounded decimal for pitch or timing.');
  }
  return fraction(BigInt(value.replace('.', '')), 10n ** BigInt(value.split('.')[1]?.length ?? 0));
}

const children = (nodes, key) => nodes.filter(node => key in node);
const first = (nodes, key) => children(nodes, key)[0]?.[key];
const value = (nodes, key) => first(nodes, key)?.[0]?.['#text'];

function traditionalKey(node) {
  const fifths = value(node.key, 'fifths');
  if (fifths === undefined) return undefined;
  if (!/^[+-]?\d{1,4}$/.test(fifths)) throw new Error('Key signature fifths must be an integer.');
  const staff = node[':@']?.['@_number'] ?? null;
  return { fifths: Number(fifths), mode: value(node.key, 'mode') ?? null, staff };
}

function duration(nodes, divisions) {
  const [n, d] = decimal(value(nodes, 'duration'));
  if (n <= 0n || !divisions) throw new Error('Timed events require positive duration and divisions.');
  return fraction(n * divisions[1], d * divisions[0]);
}

function readScore(xml) {
  if (typeof xml !== 'string' || xml.length > 100_000) {
    throw new Error('Supply two uncompressed partwise MusicXML files, up to 100,000 characters each.');
  }
  // Recognize the standard exporter declaration without resolving the external DTD.
  xml = xml.replace(/<!DOCTYPE\s+score-partwise\s+PUBLIC\s+"-\/\/Recordare\/\/DTD MusicXML [1234]\.\d Partwise\/\/EN"\s+"(?:https?:\/\/www\.musicxml\.org\/dtds\/)?partwise\.dtd"\s*>/, '');
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml) || XMLValidator.validate(xml) !== true) {
    throw new Error('Expected well-formed MusicXML without custom DTDs or entity declarations.');
  }
  const score = first(parser.parse(xml), 'score-partwise');
  const parts = children(score ?? [], 'part');
  if (!parts.length) throw new Error('Expected a score-partwise document with at least one part.');
  const rows = [];
  function append(row) {
    if (rows.length >= 2500) throw new Error('Each score may contain up to 2,500 events and measure markers.');
    rows.push(row);
  }
  for (const [partIndex, part] of parts.entries()) {
    let divisions;
    const measures = children(part.part, 'measure');
    if (!measures.length) throw new Error('Each part must contain at least one measure.');
    for (const [measureIndex, measure] of measures.entries()) {
      const position = { part: partIndex + 1, measure: measureIndex + 1 };
      append({ ...position, kind: 'measure' });
      let cursor = zero;
      let lastOnset;
      for (const node of measure.measure) {
        const scale = node.attributes && value(node.attributes, 'divisions');
        if (scale !== undefined) {
          divisions = decimal(scale);
          if (divisions[0] <= 0n) throw new Error('Divisions must be positive.');
        }
        for (const key of children(node.attributes ?? [], 'key')) {
          const signature = traditionalKey(key);
          if (!signature) continue;
          const onset = cursor.join('/');
          append({ ...position, kind: 'key_signature', onset, ...signature });
          const cancellation = children(key.key, 'cancel')[0];
          if (!cancellation) continue;
          const fifths = cancellation.cancel[0]?.['#text'];
          if (!/^[+-]?\d{1,4}$/.test(fifths)) throw new Error('Key cancellation fifths must be an integer.');
          let location = cancellation[':@']?.['@_location'] ?? 'left';
          if (!['left', 'right', 'before-barline'].includes(location)) {
            throw new Error('Invalid key cancellation location.');
          }
          if (location === 'before-barline' && cursor[0] !== 0n) location = 'left';
          append({ ...position, kind: 'key_cancellation', onset,
            fifths: Number(fifths), staff: signature.staff, location });
        }
        const repeat = children(node.barline ?? [], 'repeat')[0];
        if (repeat) {
          const direction = repeat[':@']?.['@_direction'];
          const location = node[':@']?.['@_location'] ?? 'right';
          if (!['forward', 'backward'].includes(direction) || !['left', 'middle', 'right'].includes(location)) {
            throw new Error('Repeat marks require a valid direction and barline location.');
          }
          append({ ...position, kind: 'repeat', direction, location,
            ...(location === 'middle' ? { onset: cursor.join('/') } : {}), });
        }
        if (node.backup || node.forward) {
          cursor = add(cursor, duration(node.backup ?? node.forward, divisions), node.backup ? -1n : 1n);
          if (cursor[0] < 0n) throw new Error('A backup moved before the measure start.');
          lastOnset = undefined;
        }
        if (!node.note) continue;
        const note = node.note;
        const chord = first(note, 'chord') !== undefined;
        const grace = first(note, 'grace') !== undefined;
        if (chord && !lastOnset) throw new Error('Chord notes require a preceding note in the same cursor segment.');
        const onset = chord ? lastOnset : cursor;
        const length = grace ? zero : duration(note, divisions);
        if (!chord) {
          lastOnset = cursor;
          cursor = add(cursor, length);
        }
        const pitch = first(note, 'pitch');
        if (first(note, 'unpitched') !== undefined || first(note, 'cue') !== undefined) {
          throw new Error('Use scores with pitched notes and rests, without cue notes.');
        }
        const step = pitch && value(pitch, 'step');
        const octave = pitch && value(pitch, 'octave');
        if (pitch ? !/^[A-G]$/.test(step) || !/^\d$/.test(octave) : first(note, 'rest') === undefined) {
          throw new Error('Each event must contain a spelled pitch or a rest.');
        }
        append({ ...position, kind: pitch ? 'note' : 'rest', onset: onset.join('/'), duration: length.join('/'),
          voice: value(note, 'voice') ?? '1', staff: value(note, 'staff') ?? '1', grace,
          ...(pitch ? { pitch: step + octave, alter: decimal(value(pitch, 'alter') ?? '0').join('/') } : {}),
          ties: children(note, 'tie').map(tie => tie[':@']?.['@_type']).sort(),
        });
      }
    }
  }
  return rows;
}

export function compareMusicXML({ before_xml, after_xml } = {}) {
  const before = readScore(before_xml);
  const after = readScore(after_xml);
  const counts = new Map();
  for (const [rows, delta] of [[before, 1], [after, -1]]) {
    for (const row of rows) {
      const key = JSON.stringify(row);
      counts.set(key, (counts.get(key) ?? 0) + delta);
    }
  }
  const differences = [...counts].filter(([, count]) => count !== 0);
  return { matches: differences.length === 0, difference_count: differences.length,
    differences: differences.slice(0, 200).map(([key, count]) => ({
      ...JSON.parse(key), change: count > 0 ? 'missing' : 'added', count: Math.abs(count),
    })),
  };
}

const score = (step, divisions) => `<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>${divisions}</divisions></attributes><note><pitch><step>${step}</step><octave>4</octave></pitch><duration>${divisions}</duration></note></measure></part></score-partwise>`;
export const example = { before_xml: score('C', 4), after_xml: score('D', 8) };

function keyChangeScore(includeReturn, cancelPreviousKey = false) {
  const note = '<note><pitch><step>A</step><octave>4</octave></pitch><duration>4</duration></note>';
  const key = (fifths, cancel = '') => `<key>${cancel}<fifths>${fifths}</fifths></key>`;
  const returnKey = key(1, cancelPreviousKey ? '<cancel>2</cancel>' : '');
  return `<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Keys</part-name></score-part></part-list>
    <part id="P1">
      <measure number="1"><attributes><divisions>1</divisions>${key(1)}</attributes>${note}</measure>
      <measure number="2"><attributes>${key(2)}</attributes>${note}<barline location="right"><repeat direction="backward"/></barline></measure>
      <measure number="3">${includeReturn ? `<attributes>${returnKey}</attributes>` : ''}${note}</measure>
    </part></score-partwise>`;
}

export const keyChangeExample = { before_xml: keyChangeScore(true), after_xml: keyChangeScore(false) };

export const repeatExample = {
  before_xml: keyChangeScore(true),
  after_xml: keyChangeScore(true).replace('<barline location="right"><repeat direction="backward"/></barline>', ''),
};

export const keyCancellationExample = {
  before_xml: keyChangeScore(true, true), after_xml: keyChangeScore(true),
};
