// Tests for Research's legislation parsing and dossier (netlify/lib/search.js).
// Run with Node:  node netlify/tests/legislation.test.js
// The <ukm:UnappliedEffect> fixtures are trimmed from legislation.gov.uk data.xml files
// (ERA 1996, Companies Act 2006, S.I. 2006/246) retrieved on 2026-11-28. No network is used.
const assert = require('assert');
const s = require('../lib/search.js');
const has = (out, text) => assert.ok(out.indexOf(text) !== -1, 'expected "' + text + '" in:\n' + out);
const hasNot = (out, text) => assert.ok(out.indexOf(text) === -1, 'did not expect "' + text + '" in:\n' + out);

const FX = {
  s1081: '<ukm:UnappliedEffect RequiresApplied="true" AffectingProvisions="s. 25(2)(a)" AffectedProvisions="s. 108(1)" Type="words substituted"><ukm:AffectedProvisions><ukm:Section Ref="section-108-1">s. 108(1)</ukm:Section></ukm:AffectedProvisions><ukm:AffectingTitle>Employment Rights Act 2025</ukm:AffectingTitle><ukm:InForceDates><ukm:InForce Applied="false" Prospective="true" Qualification=""/><ukm:InForce Date="2027-01-01" Qualification="wholly in force" CommencingYear="2026" CommencingNumber="559"><ukm:CommencingProvisions><ukm:Section Ref="regulation-3-a">reg. 3(a)</ukm:Section></ukm:CommencingProvisions><ukm:CommencingSavings><ukm:Section Ref="regulation-4-1">reg. 4(1)</ukm:Section></ukm:CommencingSavings></ukm:InForce></ukm:InForceDates></ukm:UnappliedEffect>',
  s108go: '<ukm:UnappliedEffect AffectingProvisions="s. 28(5)" RequiresApplied="true" Type="inserted" AffectedProvisions="s. 108(3)(go)(gp)"><ukm:AffectedProvisions><ukm:Section Ref="section-108-3-go" FoundRef="section-108">s. 108(3)(go)</ukm:Section><ukm:Section Ref="section-108-3-gp" FoundRef="section-108">(gp)</ukm:Section></ukm:AffectedProvisions><ukm:AffectingTitle>Employment Rights Act 2025</ukm:AffectingTitle><ukm:InForceDates><ukm:InForce Applied="false" Prospective="true" Qualification=""/></ukm:InForceDates></ukm:UnappliedEffect>',
  s43K: '<ukm:UnappliedEffect AffectingProvisions="s. 20(5)" AffectedProvisions="s. 43K(1)(ca) and word" RequiresApplied="false" Type="omitted"><ukm:AffectedProvisions><ukm:Section Ref="section-43K-1-ca" FoundRef="section-43K">s. 43K(1)(ca)</ukm:Section> and word</ukm:AffectedProvisions><ukm:AffectingTitle>Enterprise and Regulatory Reform Act 2013</ukm:AffectingTitle><ukm:Savings><ukm:Section Ref="section-24-6">s. 24(6)</ukm:Section></ukm:Savings><ukm:InForceDates><ukm:InForce Date="2013-06-25" Qualification="wholly in force"/></ukm:InForceDates></ukm:UnappliedEffect>',
  range199: '<ukm:UnappliedEffect AffectingProvisions="Sch. 2 para. 22(2)" RequiresApplied="true" Type="substituted for s. 199(8)(b)" AffectedProvisions="s. 199(8)(b)-(bzb)"><ukm:AffectedProvisions><ukm:SectionRange Start="section-199-8-b" End="section-199-8-bzb" FoundEnd="section-199" MissingEnd="true"><ukm:Section Ref="section-199-8-b">s. 199(8)(b)</ukm:Section>-<ukm:Section Ref="section-199-8-bzb" FoundRef="section-199">(bzb)</ukm:Section></ukm:SectionRange></ukm:AffectedProvisions><ukm:AffectingTitle>Employment Rights Act 2025</ukm:AffectingTitle><ukm:InForceDates><ukm:InForce Applied="false" Prospective="true" Qualification=""/></ukm:InForceDates></ukm:UnappliedEffect>',
  s203: '<ukm:UnappliedEffect RequiresApplied="true" AffectingProvisions="s. 5(3)" Type="inserted" AffectedProvisions="s. 203(2)(za)"><ukm:AffectedProvisions><ukm:Section Ref="section-203-2-za" FoundRef="section-203">s. 203(2)(za)</ukm:Section></ukm:AffectedProvisions><ukm:AffectingTitle>Employment Rights Act 2025</ukm:AffectingTitle><ukm:InForceDates><ukm:InForce Applied="false" Prospective="true" Qualification=""/></ukm:InForceDates></ukm:UnappliedEffect>',
  schA1: '<ukm:UnappliedEffect RequiresApplied="true" Type="inserted" AffectingProvisions="Sch. 1" AffectedProvisions="Sch. A1"><ukm:AffectedProvisions><ukm:Section Ref="schedule-A1" Missing="true">Sch. A1</ukm:Section></ukm:AffectedProvisions><ukm:AffectingTitle>Employment Rights Act 2025</ukm:AffectingTitle><ukm:InForceDates><ukm:InForce Applied="false" Prospective="true" Qualification=""/></ukm:InForceDates></ukm:UnappliedEffect>',
  sch11A: '<ukm:UnappliedEffect AffectingProvisions="Sch. 36 para. 35" RequiresApplied="true" AffectedProvisions="Sch. 11A para. 17E-17G" Type="substituted for Sch. 11A para. 17A-17D"><ukm:AffectedProvisions><ukm:Section Ref="schedule-11A">Sch. 11A </ukm:Section><ukm:SectionRange Start="schedule-11A-paragraph-17E" FoundStart="schedule-11A" End="schedule-11A-paragraph-17G" FoundEnd="schedule-11A" MissingEnd="true"><ukm:Section Ref="schedule-11A-paragraph-17E" FoundRef="schedule-11A">para. 17E</ukm:Section>-<ukm:Section Ref="schedule-11A-paragraph-17G" FoundRef="schedule-11A">17G</ukm:Section></ukm:SectionRange></ukm:AffectedProvisions><ukm:AffectingTitle>English Devolution and Community Empowerment Act 2026</ukm:AffectingTitle><ukm:InForceDates><ukm:InForce Applied="false" Prospective="true" Qualification=""/></ukm:InForceDates></ukm:UnappliedEffect>',
  tupeRegs: '<ukm:UnappliedEffect RequiresApplied="true" AffectedProvisions="Regulations" AffectingProvisions="s. 9" Type="applied (with modifications)"><ukm:AffectedProvisions>Regulations</ukm:AffectedProvisions><ukm:AffectingTitle>Defence Reform Act 2014</ukm:AffectingTitle><ukm:InForceDates><ukm:InForce Applied="false" Prospective="true" Qualification=""/></ukm:InForceDates></ukm:UnappliedEffect>'
};
const ALL = Object.keys(FX).map(k => FX[k]).join('');
// a minimal provision page: metadata (the effects) followed by the body
const page = (effects, ids) => '<Legislation><ukm:Metadata><dc:title>Test Act 1996</dc:title><ukm:UnappliedEffects>' + effects + '</ukm:UnappliedEffects></ukm:Metadata>' +
  '<Primary><Body>' + ids.map(i => '<Part id="' + i + '">').join('') + '<P1 id="x"><Pnumber>1</Pnumber><P1para><Text>The wording of this provision, long enough to be read.</Text></P1para></P1></Body></Primary></Legislation>';
const pending = (ref, effects, ids) => s.provisionFromXml(page(effects === undefined ? ALL : effects, ids || []), 6000, ref).pending;

// Which effects belong to which provision
const p108 = pending('section-108');
assert.strictEqual(p108.length, 2);
has(p108[0], 's. 108(1): words substituted by Employment Rights Act 2025 s. 25(2)(a)');
has(p108[0], '2027-01-01');                       // dated changes come first
has(p108[1], 'no commencement date listed');
assert.strictEqual(pending('section-1').length, 0);     // not s.108, s.199, Sch. 1 or Sch. 11A
assert.strictEqual(pending('section-10').length, 0);
assert.strictEqual(pending('section-108a').length, 0);
assert.strictEqual(pending('section-111').length, 0);
assert.strictEqual(pending('section-203').length, 1);
assert.strictEqual(pending('section-199').length, 1);   // sub-paragraph range
assert.strictEqual(pending('section-43k').length, 0);   // RequiresApplied="false": nothing to apply
assert.strictEqual(pending('schedule-1').length, 0);    // not Sch. A1 or Sch. 11A
assert.strictEqual(pending('schedule-11a').length, 1);
assert.strictEqual(pending('regulation-13').length, 0); // a whole-instrument modification is not an amendment to the text
// ranges of whole sections, and repeal of the containing Part
const eff = (type, inner) => '<ukm:UnappliedEffect RequiresApplied="true" Type="' + type + '" AffectedProvisions="x"><ukm:AffectedProvisions>' + inner + '</ukm:AffectedProvisions></ukm:UnappliedEffect>';
const range = eff('repealed', '<ukm:SectionRange Start="section-100" End="section-105"></ukm:SectionRange>');
assert.strictEqual(pending('section-103', range).length, 1);
assert.strictEqual(pending('section-105a', range).length, 0);
assert.strictEqual(pending('section-10', range).length, 0);
assert.strictEqual(pending('regulation-103', range).length, 0);
assert.strictEqual(pending('section-5', eff('repealed', '<ukm:Section Ref="part-2">Pt. 2</ukm:Section>'), ['part-2']).length, 1);
assert.strictEqual(pending('section-5', eff('words inserted', '<ukm:Section Ref="part-2">Pt. 2</ukm:Section>'), ['part-2']).length, 0);

// ───────── tools and dossier, with a stubbed fetch ─────────
const feed = entries => '<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">' + entries + '</feed>';
const reply = (status, body) => Promise.resolve({ ok: status === 200, status, text: () => Promise.resolve(body), json: () => Promise.resolve(body) });
let source = () => reply(503, '');
let plan = [];     // tool calls the stubbed research model asks for
let asked = 0;
global.fetch = url => {
  if(String(url).indexOf('api.anthropic.com') === -1) return source(String(url));
  return reply(200, asked++ ? { content: [], stop_reason: 'end_turn' } :
    { stop_reason: 'tool_use', content: plan.map((p, i) => ({ type: 'tool_use', id: 't' + i, name: p[0], input: p[1] })) });
};
const run = (name, input) => s.runTool(name, input, s.makeClock(5000), 'key');
const research = calls => { plan = calls; asked = 0; return s.researchSources([{ role: 'user', content: 'q' }], 'k', 'key', { latestNews: true }); };

const LOOKUPS = [
  ['search_legislation', { query: 'redundancy' }],
  ['legislation_contents', { id: 'ukpga/1996/18' }],
  ['read_legislation', { id: 'ukpga/1996/18', provision: 'section 108' }],
  ['recent_legislation', {}],
  ['search_case_law', { query: 'unfair dismissal' }],
  ['read_judgment', { path: 'eat/2026/1' }],
  ['search_govuk', { query: 'redundancy' }]
];

async function main(){
  // outage: every message says it could not check, and nothing reaches the dossier
  for(const [name, input] of LOOKUPS){
    const out = await run(name, input);
    assert.ok(/^Could not /.test(out), name + ' on outage: ' + out);
  }
  assert.strictEqual(await research(LOOKUPS), '');
  source = () => Promise.reject(new Error('timeout'));
  assert.strictEqual(await research(LOOKUPS), '');

  // the source answers but has nothing: reported differently from an outage
  source = url => url.indexOf('brave') !== -1 ? reply(200, { web: { results: [] } }) : reply(200, feed(''));
  has(await run('search_legislation', { query: 'zzzz' }), 'No legislation found');
  has(await run('recent_legislation', {}), 'No recent legislation matched');
  has(await run('search_case_law', { query: 'zzzz' }), 'No judgments found');
  has(await run('search_govuk', { query: 'zzzz' }), 'No recent official pages found');
  assert.strictEqual(await research([LOOKUPS[0], LOOKUPS[4]]), '');
  source = () => reply(404, '');
  has(await run('read_legislation', { id: 'ukpga/1996/18', provision: 'section 999' }), 'Could not find section 999');
  has(await run('read_judgment', { path: 'eat/2026/1' }), 'Judgment not found');

  // a calculation alone is kept, but is not "primary text read"
  source = () => reply(503, '');
  const calc = ['calc_arithmetic', { expression: '2+2' }];
  let d = await research([calc, ['calc_notice', {}], LOOKUPS[4]]);
  assert.ok(d.indexOf('NO PRIMARY TEXT READ') === 0, d);
  has(d, '= 4');
  has(d, 'RESEARCH LIMITATIONS');
  has(d, '- calc_notice: Give ');
  has(d, '- search_case_law: Could not search Find Case Law');
  hasNot(d.split('\n\n').slice(1).join('\n\n'), 'Could not search');

  // a provision that is read: cut-off header, warning ahead of the text, failures and empties apart
  source = url => url.indexOf('/section/108/') !== -1 ? reply(200, page(ALL, [])) : (url.indexOf('nationalarchives') !== -1 ? reply(200, feed('')) : reply(503, ''));
  d = await research([LOOKUPS[2], LOOKUPS[4], LOOKUPS[3]]);
  assert.ok(d.indexOf('RESEARCH CUT-OFF:') === 0, d);
  has(d, 'UNAPPLIED AMENDMENTS. legislation.gov.uk lists 2 change(s)');
  assert.ok(d.indexOf('UNAPPLIED AMENDMENTS') < d.indexOf('The wording of this provision'));
  has(d, 'SEARCHES WITH NO MATCHES');
  has(d, '- search_case_law: No judgments found');
  has(d, '- recent_legislation: Could not check recent legislation');

  // successful results that merely mention failure words are kept
  source = () => reply(200, feed('<entry><id>http://www.legislation.gov.uk/id/ukpga/2000/1</id><title>Invalid Care (Could not) Act</title><link rel="alternate" href="x"/></entry>'));
  d = await research([LOOKUPS[0]]);
  has(d, 'Legislation matching');
  hasNot(d, 'RESEARCH LIMITATIONS');

  // lettered provisions: legislation.gov.uk needs a capital suffix and lower-case path words
  let urls = [];
  source = url => { urls.push(url); return reply(200, page(eff('words inserted', '<ukm:Section Ref="section-27I-1">s. 27I(1)</ukm:Section>'), [])); };
  for(const [provision, path] of [['section 27I', 'section/27I'], ['Section 27i(2)(a)', 'section/27I'], ['section 98za', 'section/98ZA'],
    ['regulation 15b', 'regulation/15B'], ['article 67A', 'article/67A'], ['schedule 12a', 'schedule/12A'], ['paragraph 80f', 'section/80F'], ['section 86', 'section/86']]){
    urls = [];
    const out = await run('read_legislation', { id: 'ukpga/1996/18', provision });
    assert.strictEqual(urls[0], 'https://www.legislation.gov.uk/ukpga/1996/18/' + path + '/data.xml');
    has(out, ', ' + path.replace('/', ' '));
    // amendments are still matched without regard to case
    assert.strictEqual(out.indexOf('UNAPPLIED AMENDMENTS') !== -1, path === 'section/27I', out);
  }

  // calculator results survive a full dossier, and come first
  source = () => reply(200, page('', []).replace('long enough to be read.', 'long enough to be read. ' + 'x'.repeat(7000)));
  const reads = [1, 2, 3, 4, 5, 6].map(n => ['read_legislation', { id: 'ukpga/1996/18', provision: 'section ' + n }]);
  const notice = ['calc_notice', { start_date: '2020-01-01', notice_given_date: '2026-10-27' }];
  d = await research(reads.concat([notice, notice]));
  assert.ok(d.indexOf('RESEARCH CUT-OFF:') === 0, d.slice(0, 200));
  assert.strictEqual(d.split('Statutory minimum notice: 6 week(s)').length, 2, 'calculation kept, once');
  assert.ok(d.indexOf('CALCULATION') < d.indexOf('Test Act 1996, section 1'));
  has(d, 'Test Act 1996, section 6');
  has(d, '(s.211(1)).');                    // the calculator output is whole
}

// The version date shown must be the provision's own, not the whole Act's dct:valid (F-20261206-18).
// Trimmed from legislation.gov.uk/ukpga/2015/15/section/62/data.xml, retrieved 2026-12-06.
{
  const cra = (p1group, p1) => '<Legislation><ukm:Metadata><dc:title>Consumer Rights Act 2015</dc:title><dct:valid>2026-10-29</dct:valid></ukm:Metadata>' +
    '<Primary><Body><Part id="part-2" RestrictExtent="E+W+S+N.I." RestrictStartDate="2024-01-01"><Pblock id="part-2-crossheading-x" RestrictStartDate="2015-10-01">' +
    '<P1group' + p1group + '><Title>Requirement for contract terms and notices to be fair</Title><P1 id="section-62"' + p1 + '><Pnumber>62</Pnumber><P1para><Text>An unfair term of a consumer contract is not binding on the consumer.</Text></P1para></P1></P1group>' +
    '</Pblock></Part></Body></Primary></Legislation>';
  assert.strictEqual(s.provisionFromXml(cra(' RestrictStartDate="2015-10-01"', ''), 6000, 'section-62').since, '2015-10-01');
  assert.strictEqual(s.provisionFromXml(cra(' RestrictStartDate="2015-10-01"', ' RestrictStartDate="2020-01-01"'), 6000, 'section-62').since, '2020-01-01');
  assert.strictEqual(s.provisionFromXml(cra('', ''), 6000, 'section-62').since, '');           // no provision date: none invented
  assert.strictEqual(s.provisionFromXml(cra(' RestrictStartDate="2015-10-01"', ''), 6000, 'section-63').since, '');
}

main().then(() => console.log('all legislation tests passed'))
  .catch(e => { console.error(e && e.stack || String(e)); process.exit(1); });
