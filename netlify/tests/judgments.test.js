// Tests for Research's read_judgment judge labels (F-20261217-3) and recent_legislation title search (F-20261217-4).
// Run with Node:  node netlify/tests/judgments.test.js
// fixtures/bti-v-sequana-2022-uksc-25.xml is trimmed from the official data.xml (it names its source). No network is used.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const s = require('../lib/search.js');
const fixture = name => fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');
const has = (out, text) => assert.ok(out.indexOf(text) !== -1, 'expected "' + text + '" in:\n' + out);
const hasNot = (out, text) => assert.ok(out.indexOf(text) === -1, 'did not expect "' + text + '" in:\n' + out);

const reply = (status, body) => Promise.resolve({ ok: status === 200, status, text: () => Promise.resolve(body), json: () => Promise.resolve(body) });
let source = () => reply(503, '');
const urls = [];
global.fetch = url => { urls.push(String(url)); return source(String(url)); };
const run = (name, input) => s.runTool(name, input, s.makeClock(5000), 'key');
const feed = (entries, more) => '<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom" xmlns:leg="http://www.legislation.gov.uk/namespaces/legislation">' +
  (more !== undefined ? '<leg:page>1</leg:page><leg:morePages>' + more + '</leg:morePages>' : '') + entries + '</feed>';
const entry = (id, title, date) => '<entry><id>http://www.legislation.gov.uk/id/' + id + '</id><title>' + title + '</title>' +
  '<link rel="self" href="http://www.legislation.gov.uk/id/' + id + '"/><published>' + date + 'T00:00:00Z</published></entry>';

async function main(){
  let out;
  // ───────── read_judgment: each paragraph names its judge (F-20261217-3) ─────────
  const seq = fixture('bti-v-sequana-2022-uksc-25.xml');
  source = () => reply(200, seq);
  out = await run('read_judgment', { path: 'uksc/2022/25', focus: 'creditors duty insolvency probable' });
  has(out, 'BTI 2014 LLC v Sequana SA and others (2022-10-05) [uksc/2022/25]');
  has(out, 'Several judges gave judgments here: each paragraph is labelled [with the judge who wrote it]. ');
  has(out, '\n[LORD BRIGGS (with whom Lord Kitchin agrees)] 202. I am more cautious');
  has(out, '\n[LORD HODGE] 218. ');
  has(out, '\n[LADY ARDEN] 332. ');
  assert.ok(out.length <= 6000, 'read_judgment result too long: ' + out.length);
  // "Lady Arden's judgment" and "Lord Reed's judgment" are headings inside Lord Hodge's judgment, not new judges
  out = await run('read_judgment', { path: 'uksc/2022/25', focus: 'substantial lucid' });
  has(out, '[LORD HODGE] 240. Lady Arden, who was involved');
  has(out, '[LORD HODGE] 246. ');
  hasNot(out, '[Lady Arden');
  hasNot(out, '[Lord Reed');
  assert.ok(out.length <= 6000, 'read_judgment result too long: ' + out.length);
  // without focus words the opening paragraphs are labelled too
  out = await run('read_judgment', { path: 'uksc/2022/25' });
  has(out, 'EXTRACT (opening paragraphs):\n[LORD REED] 1. ');
  // a judgment by one judge with no author headings gets no labels and no note
  source = () => reply(200, '<akomaNtoso><FRBRname value="A v B"/><judgmentBody><decision>' +
    [1, 2, 3, 4, 5].map(n => '<paragraph><num>' + n + '.</num><content><p>Paragraph ' + n + ' about the regulation.</p></content></paragraph>').join('') + '</decision></judgmentBody></akomaNtoso>');
  out = await run('read_judgment', { path: 'eat/2024/19', focus: 'regulation' });
  has(out, ':\n1. Paragraph 1 about the regulation.');
  hasNot(out, 'Several judges');
  hasNot(out, '] 1. Paragraph');
  // the label stops at the author heading even if the paragraphs were nested inside the author level
  source = () => reply(200, '<akomaNtoso><FRBRname value="C v D"/><judgmentBody><decision>' +
    '<level class="author"><content><p class="NewSpeech">LORD ONE:</p></content><paragraph><num>1.</num><content><p>First judge reasoning.</p></content></paragraph></level>' +
    '<level class="author"><content><p class="NewSpeech">LADY TWO:</p></content></level><paragraph><num>2.</num><content><p>Second judge reasoning.</p></content></paragraph>' +
    '</decision></judgmentBody></akomaNtoso>');
  out = await run('read_judgment', { path: 'uksc/2026/1' });
  has(out, '\n[LORD ONE] 1. First judge reasoning.\n[LADY TWO] 2. Second judge reasoning.');

  // ───────── recent_legislation: a filter searches titles over two years (F-20261217-4) ─────────
  const year = new Date().getFullYear();
  urls.length = 0;
  source = url => reply(200, url.indexOf('/ukpga+uksi/') !== -1 ? feed(
    entry('ukpga/' + (year - 1) + '/36', 'Employment Rights Act ' + (year - 1), (year - 1) + '-12-18') +
    entry('uksi/' + year + '/1294', 'The Employment Tribunals (Amendment) Regulations ' + year, year + '-12-10') +
    entry('uksi/' + year + '/559', 'The Employment Rights Act (Commencement No. 4) Regulations ' + year, year + '-05-29') +
    entry('uksi/' + year + '/1', 'Correction slip: The Employment Regulations', year + '-12-11'), 2) : feed(''));
  out = await run('recent_legislation', { filter: 'employment' });
  assert.deepStrictEqual(urls, ['https://www.legislation.gov.uk/ukpga+uksi/' + (year - 1) + '-' + year + '/data.feed?title=employment']);
  has(out, 'Searched titles of Acts and SIs from ' + (year - 1) + '-' + year + ' for "employment"');
  has(out, '- The Employment Tribunals (Amendment) Regulations ' + year + ' (' + year + '-12-10) [id: uksi/' + year + '/1294]\n- The Employment Rights Act (Commencement');
  has(out, '[id: ukpga/' + (year - 1) + '/36]');
  hasNot(out, 'Correction slip');
  has(out, 'More matches exist');
  // only SIs
  out = await run('recent_legislation', { filter: 'employment', type: 'secondary' });
  has(out, 'Searched titles of SIs');
  hasNot(out, 'ukpga/');
  // nothing matched: still recognised as "the source answered, nothing matched", and says what was searched
  source = () => reply(200, feed('', 0));
  out = await run('recent_legislation', { filter: 'zzqq words' });
  assert.ok(/^No recent legislation matched\. Searched titles of Acts and SIs from /.test(out), out);
  hasNot(out, 'More matches');
  // the source is down: never reported as "nothing changed"
  source = () => reply(503, '');
  out = await run('recent_legislation', { filter: 'employment' });
  assert.ok(/^Could not check recent legislation/.test(out), out);
  // no filter: the newest items, saying how far back they go
  urls.length = 0;
  source = url => reply(200, feed(url.indexOf('/new/uksi/') !== -1 ?
    entry('uksi/' + year + '/1300', 'The Newest Regulations ' + year, year + '-12-16') + entry('uksi/' + year + '/1299', 'The Older Regulations ' + year, year + '-12-15') :
    entry('ukpga/' + year + '/40', 'Some Act ' + year, year + '-12-01')));
  out = await run('recent_legislation', {});
  assert.deepStrictEqual(urls.sort(), ['https://www.legislation.gov.uk/new/ukpga/data.feed', 'https://www.legislation.gov.uk/new/uksi/data.feed']);
  has(out, 'newest 20 items of each feed only, back to ' + year + '-12-01');
  has(out, '- The Newest Regulations ' + year);
  // the tool description and research prompt tell the model the filter searches titles over two years
  const def = s.toolDefs(false).filter(t => t.name === 'recent_legislation')[0];
  has(def.description, 'searches the TITLES of all UK Acts and statutory instruments from last year and this year');

  console.log('judgments.test.js: all passed');
}
main().catch(e => { console.error(e); process.exit(1); });
