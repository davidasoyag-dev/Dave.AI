// Accuracy tests for the Research calculators (netlify/lib/search.js).
// Run with Node:  node netlify/tests/calculators.test.js
// Redundancy cases were checked against GOV.UK's own calculator
// (scripts/check-redundancy-against-govuk.py re-runs that comparison; re-run it each April
// when the weekly pay cap changes). Notice and time-limit cases come from the statutory rules.
const assert = require('assert');
const c = require('../lib/search.js');
const has = (out, text) => assert.ok(out.indexOf(text) !== -1, 'expected "' + text + '" in:\n' + out);

// Redundancy (s.162): verified against GOV.UK
has(c.calcRedundancy({ age_at_dismissal: 43, start_date: '2014-10-27', dismissal_date: '2026-10-27', weekly_pay: 620, weekly_pay_cap: 751 }), '= £8,060.00');
has(c.calcRedundancy({ age_at_dismissal: 43, start_date: '2014-10-27', dismissal_date: '2026-10-27', weekly_pay: 620, weekly_pay_cap: 751 }), 'Total: 13 week');
has(c.calcRedundancy({ age_at_dismissal: 42, start_date: '2007-10-27', dismissal_date: '2026-10-27', weekly_pay: 150, weekly_pay_cap: 751 }), '= £2,925.00');
has(c.calcRedundancy({ age_at_dismissal: 30, start_date: '2025-10-28', dismissal_date: '2026-10-27', weekly_pay: 500 }), '£0.00');
// Service counts both the first and the last day (s.211(1))
has(c.calcRedundancy({ age_at_dismissal: 30, start_date: '2024-03-01', dismissal_date: '2026-02-28', weekly_pay: 600 }), '= £1,200.00');
has(c.calcRedundancy({ age_at_dismissal: 30, start_date: '2024-03-01', dismissal_date: '2026-02-27', weekly_pay: 600 }), '£0.00');

// Notice (s.86) boundaries
has(c.calcNotice({ start_date: '2024-10-27', notice_given_date: '2026-10-27' }), 'Statutory minimum notice: 2 week');
has(c.calcNotice({ start_date: '2024-10-28', notice_given_date: '2026-10-27' }), 'Statutory minimum notice: 2 week');
has(c.calcNotice({ start_date: '2024-10-29', notice_given_date: '2026-10-27' }), 'Statutory minimum notice: 1 week');
has(c.calcNotice({ start_date: '2026-09-27', notice_given_date: '2026-10-27' }), 'Statutory minimum notice: 1 week');
has(c.calcNotice({ start_date: '2026-09-28', notice_given_date: '2026-10-27' }), 'Statutory minimum notice: 1 week');
has(c.calcNotice({ start_date: '2026-09-29', notice_given_date: '2026-10-27' }), 'Statutory minimum notice: 0 week');
has(c.calcNotice({ start_date: '2014-10-28', notice_given_date: '2026-10-27' }), 'Statutory minimum notice: 12 week');
has(c.calcNotice({ start_date: '2014-10-29', notice_given_date: '2026-10-27' }), 'Statutory minimum notice: 11 week');
has(c.calcNotice({ start_date: '2020-01-01', notice_given_date: '2021-12-31' }), 'Statutory minimum notice: 2 week');
has(c.calcNotice({ start_date: '2020-02-29', notice_given_date: '2024-02-28' }), 'Statutory minimum notice: 4 week');
has(c.calcNotice({ start_date: '2020-02-29', notice_given_date: '2024-02-27' }), 'Statutory minimum notice: 3 week');
has(c.calcNotice({ start_date: '2026-01-31', notice_given_date: '2026-02-28' }), 'Statutory minimum notice: 1 week');
has(c.calcNotice({ start_date: '2026-01-31', notice_given_date: '2026-02-27' }), 'Statutory minimum notice: 0 week');
has(c.calcNotice({ start_date: '2024-02-29', notice_given_date: '2026-02-28' }), 'Statutory minimum notice: 2 week');
has(c.calcNotice({ start_date: '2024-02-29', notice_given_date: '2026-02-27' }), 'Statutory minimum notice: 1 week');
has(c.calcNotice({ start_date: '2026-01-01', notice_given_date: '2026-01-31' }), 'Statutory minimum notice: 1 week');
has(c.calcNotice({ start_date: '2026-01-01', notice_given_date: '2026-01-30' }), 'Statutory minimum notice: 0 week');

// Time limits (s.111, s.207B)
has(c.calcTimeLimit({ event_date: '2026-09-03', months: 3 }), 'Wednesday 2 December 2026');
has(c.calcTimeLimit({ event_date: '2026-09-03', months: 3, ec_day_a: '2026-10-01', ec_day_b: '2026-10-15' }), 'Wednesday 16 December 2026');
has(c.calcTimeLimit({ event_date: '2026-09-03', months: 3, ec_day_a: '2026-11-20', ec_day_b: '2026-11-25' }), 'Friday 25 December 2026');
has(c.calcTimeLimit({ event_date: '2026-12-31', months: 6 }), 'MONTH-END EDGE CASE');
has(c.calcTimeLimit({ event_date: '2026-10-01', months: 6 }), 'Wednesday 31 March 2027');
// No default period: without months the calculator must refuse
assert.ok(c.calcTimeLimit({ event_date: '2026-10-01' }).indexOf('Give ') === 0);
// Early conciliation that starts before the event date: only the days after the event date count
const hasNot = (out, text) => assert.ok(out.indexOf(text) === -1, 'did not expect "' + text + '" in:\n' + out);
const limit = (event_date, months, ec_day_a, ec_day_b) => c.calcTimeLimit({ event_date, months, ec_day_a, ec_day_b });
// The facts of Raison v DF Capital Bank [2025] EAT 86: limitation expired on 27 May 2023
const raison = limit('2023-02-17', 3, '2023-02-13', '2023-02-28');
has(raison, 'Extended last day to present the claim: Saturday 27 May 2023.');
has(raison, 'The days after the event date up to and including Day B (11 day(s))');
has(raison, '[2025] EAT 86');
hasNot(raison, '31 May 2023');
// Day B before the event date: the limit stays at the primary date and Step 2 is not applied
const notExtended = (out, date) => {
  has(out, 'Last day to present the claim: ' + date + ' (early conciliation does not extend it).');
  has(out, 'Step 2 (s.207B(4)) has not been applied');
  ['Extended last day', 'That applies here', 'That does not apply here', 'That gives the same date'].forEach(t => hasNot(out, t));
};
notExtended(limit('2026-06-30', 3, '2026-06-01', '2026-06-25'), 'Tuesday 29 September 2026');
// One-month limit at a month end: applying Step 2 here would have added a day (28 February 2023)
notExtended(limit('2023-01-29', 1, '2023-01-25', '2023-01-28'), 'Monday 27 February 2023');
// Day A on the event date: every day after Day A counts
const aOnEvent = limit('2026-09-03', 3, '2026-09-03', '2026-09-20');
has(aOnEvent, 'The days after Day A up to and including Day B (17 day(s))');
has(aOnEvent, 'Extended last day to present the claim: Saturday 19 December 2026.');
hasNot(aOnEvent, 'EAT 86');
// Day B on the event date: no days to add, but Step 2 is still checked
const bOnEvent = limit('2026-09-03', 3, '2026-08-20', '2026-09-03');
has(bOnEvent, 'Day B is the event date, so there are no days to add');
has(bOnEvent, 'That does not apply here.');
has(bOnEvent, 'Last day to present the claim: Wednesday 2 December 2026 (early conciliation does not extend it).');
has(limit('2026-09-03', 1, '2026-08-20', '2026-09-03'), 'Extended last day to present the claim: Saturday 3 October 2026.');
// Day A after the limit, and ACAS dates that cannot be used: no extension is claimed
const tooLate = limit('2026-09-03', 3, '2026-12-10', '2026-12-20');
has(tooLate, 'the limit stays Wednesday 2 December 2026');
hasNot(tooLate, 'Extended last day');
const badDates = limit('2026-09-03', 3, '2026-10-10', '2026-10-01');
has(badDates, 'ACAS dates not understood');
hasNot(badDates, 'Extended last day');
// The late-claim test depends on the claim type, so both are stated, with and without ACAS dates
[raison, badDates, c.calcTimeLimit({ event_date: '2026-11-02', months: 6 })].forEach(out => {
  has(out, 'just and equitable');
  has(out, 'not reasonably practicable');
});
has(raison, 's.140B');
has(c.calcTimeLimit({ event_date: '2026-11-02', months: 6 }), 's.140B');

// Arithmetic
has(c.calcArithmetic({ expression: 'min(620, 700) * 13' }), '= 8060');
has(c.calcArithmetic({ expression: 'process.exit()' }), 'Could not');
// Court level labels and the approved-source allowlist
has(c.courtLevel('uksc/2011/58'), 'Supreme Court');
has(c.courtLevel('ewca/civ/2019/704'), 'Court of Appeal');
has(c.courtLevel('eat/2026/146'), 'Employment Appeal Tribunal');
assert.ok(c.isApproved('https://www.gov.uk/foo') && c.isApproved('https://ico.org.uk/x') && c.isApproved('https://www.judiciary.uk/y'));
assert.ok(!c.isApproved('https://www.bailii.org/x') && !c.isApproved('https://www.davidsonmorris.com/x') && !c.isApproved('https://evilgov.uk.example.com/'));
// Court level labels and the approved-source allowlist
has(c.courtLevel('uksc/2011/58'), 'Supreme Court');
has(c.courtLevel('ewca/civ/2019/704'), 'Court of Appeal');
has(c.courtLevel('eat/2026/146'), 'Employment Appeal Tribunal');
assert.ok(c.isApproved('https://www.gov.uk/foo') && c.isApproved('https://ico.org.uk/x') && c.isApproved('https://www.judiciary.uk/y'));
assert.ok(!c.isApproved('https://www.bailii.org/x') && !c.isApproved('https://www.davidsonmorris.com/x') && !c.isApproved('https://evilgov.uk.example.com/'));
// Relevant date (s.145(5)-(6)): statutory notice is counted from the date notice was given
const shortNotice = { age_at_dismissal: 45, start_date: '2015-03-01', dismissal_date: '2026-12-29', weekly_pay: 500 };
const withShort = x => c.calcRedundancy(Object.assign({}, shortNotice, x));
has(withShort({ notice_shorter_than_statutory: true, notice_given_date: '2026-12-01' }), 'to the relevant date 2027-02-16 = 11 complete year');
has(withShort({ notice_given_date: '2026-12-01' }), 'to the relevant date 2027-02-16 = 11 complete year');
has(withShort({ notice_given_date: '2026-09-01' }), 'Relevant date not moved from 2026-12-29');
// No notice at all: counted from the date employment ended
has(withShort({ payment_in_lieu: true, dismissal_date: '2026-12-01' }), 'to the relevant date 2027-02-16 = 11 complete year');
// Moved relevant date and age (F-20261218-1): age_at_dismissal is the age at the dismissal date, so without a date of
// birth both possible figures are given; with one, the exact figure (41 at dismissal, 42 at the moved relevant date)
const movedAge = { age_at_dismissal: 41, start_date: '2010-01-01', dismissal_date: '2026-03-31', payment_in_lieu: true, weekly_pay: 500, weekly_pay_cap: 751 };
const withDob = c.calcRedundancy(Object.assign({}, movedAge, { date_of_birth: '1984-05-01' }));
has(withDob, 'to the relevant date 2026-06-23');
has(withDob, 'Statutory redundancy pay: 16.5 x £500.00 = £8,250.00');
assert.ok(withDob.indexOf('£8,000.00') === -1, 'DOB result must be one exact figure:\n' + withDob);
const noDob = c.calcRedundancy(movedAge);
has(noDob, 'TWO POSSIBLE FIGURES');
has(noDob, '= £8,000.00');
has(noDob, '= £8,250.00');
has(noDob, 'after 2026-03-31 and on or before 2026-06-23');
has(noDob, 'Give date_of_birth for one exact figure');
assert.ok(noDob.indexOf('Statutory redundancy pay: ') === -1, 'no single headline figure without date_of_birth:\n' + noDob);
// Relevant date not moved: one figure, and the age is stated to be at the dismissal date
const notMoved = c.calcRedundancy({ age_at_dismissal: 43, start_date: '2014-10-27', dismissal_date: '2026-10-27', weekly_pay: 620, weekly_pay_cap: 751 });
has(notMoved, 'age at the dismissal date');
assert.ok(notMoved.indexOf('TWO POSSIBLE FIGURES') === -1);
// Refusals start with "Give " so that failed results can be detected
assert.ok(withShort({ notice_shorter_than_statutory: true }).indexOf('Give ') === 0);
assert.ok(withShort({ payment_in_lieu: true, notice_shorter_than_statutory: true }).indexOf('Give ') === 0);
assert.ok(withShort({ notice_given_date: '2027-01-05' }).indexOf('Give ') === 0);
assert.ok(withShort({ notice_given_date: '1 December' }).indexOf('Give ') === 0);
// F-20261220-1: dismissal before 1 Oct 2026 with ACAS dates. Old three-month rule: 2 Jun + 21 days = 23 Jun, then s.207B(4)
// one month after Day B = 10 Jul. New six-month rule: 2 Sep + 21 days = 23 Sep. Research must run both when unsettled.
has(c.calcTimeLimit({ event_date: '2026-03-03', months: 3, ec_day_a: '2026-05-20', ec_day_b: '2026-06-10' }), 'Friday 10 July 2026');
has(c.calcTimeLimit({ event_date: '2026-03-03', months: 6, ec_day_a: '2026-05-20', ec_day_b: '2026-06-10' }), 'Wednesday 23 September 2026');
// F-20261220-1: deadline questions with dates trigger the calculator-only round; others do not
const ask = q => c.needsDeadlineCalc([{ role: 'user', content: q }]);
assert.ok(ask('Dismissed on 3 March 2026, ACAS 20 May 2026. What is the last day to present an unfair dismissal claim?'));
assert.ok(ask('EDT 2026-03-03: what is the time limit for a tribunal claim?'));
assert.ok(!ask('What is the time limit for an unfair dismissal claim?'));
assert.ok(!ask('What notice is due after 5 years of service, starting 3 March 2021?'));

// ───────── which questions force the calculator, and which only get the "no date calculated" line (F-20261221-2, -3, -4) ─────────
const kind = msgs => c.deadlineQuestion([].concat(msgs).map(q => ({ role: 'user', content: q })));
const expectKind = (msgs, dated, force) => assert.deepStrictEqual(kind(msgs), { dated, force }, JSON.stringify(msgs));
// Employment tribunal deadlines with a full date: forced
[
  'Dismissed on 3 March 2026. How long does she have to bring a claim?',
  'Dismissed 3 March 2026, when must the ET1 be submitted?',
  'Dismissed 3 March 2026. When must the ET1 be presented by?',
  'dismissed 3/3/26, what is the deadline for a tribunal claim?',
  'Is my client still in time? Dismissed on the 3rd of March 2026',
  'Dismissed on the 3rd of March 2026, what is the last day to claim?',
  'EDT was April 10, 2026. What is the last day to claim?',
  'dismissed on March 3, 2026. What is the last day to claim?',
  'What are the time limits? Dismissed 3 March 2026',
  'List the deadlines: dismissed 3 March 2026, ACAS 20 May 2026 to 10 June 2026',
  'EDT 03.03.2026, what is the deadline?',
  'EDT 3/3/26, what is the deadline?',
  'Dismissed 3 March 2026. Can she still bring a claim?',
  'Resigned on 3 March 2026. How long does he have to bring a claim?',
  'Dismissed 3 March 2026. When does time run out?',
  "Dismissed 3 March '26, last day to claim?",
  'Dismissed 3-Mar-2026, last day to claim?',
  'Dismissed 3 March 2026. What is her last day to claim?',
  'Dismissed 3 March 2026. What is the last day to claim if her appeal was rejected on 20 March 2026?',
  'Dismissed 3 March 2026; her internal appeal was rejected on 20 March 2026. What is the last day to claim unfair dismissal?',
  'Dismissed 3 March 2026 in breach of contract. What is the deadline for an unfair dismissal claim?'
].forEach(q => expectKind(q, true, true));
// Other deadlines with a date: never forced, even where they mention a tribunal or a dismissal
[
  'Tribunal decision sent to parties 3 December 2026. What is the deadline to appeal to the EAT?',
  'Unfair dismissal claim rejected by the tribunal, judgment sent 3 December 2026. How long do we have to appeal?',
  'The tribunal dismissed her claim on 3 December 2026. What is the last day to challenge it?',
  'Claim form served on 7 December 2026, last day to file acknowledgment of service?',
  'Claim form served on 2 November 2026. What is the deadline for filing the defence?',
  'County court claim about a dismissal served on 2 November 2026. What is the deadline for filing the defence?',
  'Possession order made on 3 December 2026. What is the last day to appeal?',
  'Possession order made on 3 December 2026 after the tribunal hearing. What is the time limit to challenge it?',
  'Tribunal ordered on 3 March 2026: what is the deadline to exchange documents?',
  'Tribunal judgment 3 December 2026 on dismissal. What is the time limit to pay the award?',
  'Tribunal hearing on 3 December 2026. What is the deadline for costs?',
  'Rent tribunal decision 3 December 2026, last day to challenge?',
  'Contract breached on 4 May 2021: what is the limitation period?',
  'Contract breached on 4 May 2021, and the manager was dismissed. What is the limitation period?',
  'ET1 sent to the employer on 3 December 2026. When must the ET3 be filed?',
  'Dismissed 3 March 2026. What is the deadline for an interim relief application?'
].forEach(q => expectKind(q, true, false));
// A date without a year is not enough to calculate from, but the answer must not state a last day
expectKind('Dismissed 3 March, ACAS 20 May to 10 June. Last day to claim?', true, false);
// Not deadline questions, or no date at all
[
  'What is the notice period under s.86?',
  'Is a contract dated 3 March 2026 enforceable without a signature?',
  'How long must she have worked to claim unfair dismissal? She started on 3 March 2026.',
  'Her last day of employment was 3 March 2026 and she was dismissed. What notice pay is due?',
  'Notice of dismissal given 3 March 2026. What is her last day?',
  'Does clause 3.3.26 set a deadline?',
  'What is the time limit for an unfair dismissal claim?'
].forEach(q => expectKind(q, false, false));
// Follow-ups use the earlier user messages
const first = 'Dismissed on 3 March 2026, ACAS 20 May 2026 to 10 June 2026. What is the last day to claim unfair dismissal?';
const ecFirst = 'My client was dismissed on 3 March 2026. What is the deadline for an unfair dismissal claim?';
[
  [first, 'What if Day B was 20 June instead?'],
  [first, 'and if Day B was 12 June?'],
  [first, 'What if it was 20 June 2026 instead?'],
  [first, 'What notice was she due?', 'What if Day B was 20 June instead?'],
  ['She was dismissed on 3 March 2026. Was it fair?', 'What is the last day for her to bring a claim?'],
  [first, 'Actually Day B was 20 June'],
  [first, 'Sorry, she was dismissed on 5 March 2026'],
  [first, 'So what is the deadline now?'],
  // F-20261222-3: early conciliation dates added later, and a bare "time limit?" after the facts of a tribunal case
  [ecFirst, 'She contacted ACAS on 25 May 2026 and got the certificate on 10 June 2026. Does that change it?'],
  [ecFirst, 'Early conciliation started 25 May 2026 and the certificate was issued 10 June 2026. Does that extend it?'],
  [ecFirst, 'She has now been to ACAS: Day A 25 May 2026, Day B 10 June 2026.'],
  [ecFirst, 'Does early conciliation from 25 May 2026 to 10 June 2026 extend that?'],
  ['Client dismissed 3 March 2026 for whistleblowing.', 'What is the time limit?']
].forEach(m => expectKind(m, true, true));
// An unrelated later question must not pick up the old date
[
  [first, 'What is the time limit for appealing to the EAT?'],
  [first, 'What is the deadline for filing company accounts?'],
  [first, 'How long do they have to file accounts at Companies House?'],
  [first, 'How long does he have to respond to a subject access request?'],
  [first, 'What notice must an employer give?'],
  [first, 'What if the lease was signed on 20 June 2026?'],
  [first, 'A lease was signed on 20 June 2026. Is it valid?']
].forEach(m => expectKind(m, false, false));
expectKind([first, 'Contract breached on 4 May 2021. What is the limitation period?'], true, false);
expectKind(['Tribunal decision sent 3 December 2026. What is the deadline to appeal to the EAT?', 'What if it was 5 December 2026 instead?'], true, false);
expectKind(['Tribunal judgment sent to the parties on 3 December 2026.', 'What is the time limit?'], true, false);
[
  [first, 'She was dismissed on 5 March 2026. Was it fair?'],
  [first, 'Does a possession order made on 20 June 2026 change that?'],
  ['Possession order made 3 December 2026.', 'What is the time limit?'],
  ['Contract breached on 4 May 2021.', 'What is the time limit?']
].forEach(m => expectKind(m, false, false));

// ───────── calc_arithmetic refuses dates; ordinary sums still work (F-20261221-4) ─────────
['2026-12-03 + 42', '03/12/2026 + 42', '3/12/2026', '3.12.2026 + 1', '03-12-2026 + 42', '03/12/26 + 42', '2026/12/03 + 14'].forEach(expression => {
  const out = c.calcArithmetic({ expression });
  assert.ok(out.indexOf('Could not') === 0, expression + ' -> ' + out);
  assert.strictEqual(c.resultKind('calc_arithmetic', out), 'failed');
});
[['2026 - 2021', '= 5'], ['5000 - 20 - 10', '= 4970'], ['2026 - 12 - 3', '= 2011'], ['31200/12/4', '= 650'], ['20/12/52', '= 0.032051'], ['620.50 * 13.5', '= 8376.75'], ['12000-10-20', '= 11970']]
  .forEach(x => has(c.calcArithmetic({ expression: x[0] }), x[1]));

// ───────── the model is told what the calculator is for ─────────
const limitTool = c.toolDefs(false).filter(t => t.name === 'calc_time_limit')[0];
has(limitTool.description, 'EMPLOYMENT TRIBUNAL claims only');
// The two research prompts must stay the same, and every no-material notice must carry the no-date rule
const fs = require('fs'), path = require('path');
const source = f => fs.readFileSync(path.join(__dirname, '..', 'functions', f), 'utf8');
const RULE = 'say the exact date was not calculated, give no calendar date as the deadline, and ask for any missing dates (with the year)';
const prompts = ['ai-stream.mjs', 'ai-proxy.js'].map(f => {
  const text = source(f);
  const notices = text.match(/<search_notice>Live[^\n]*?<\/search_notice>/g);
  assert.strictEqual(notices.length, f === 'ai-proxy.js' ? 2 : 1);
  notices.forEach(n => has(n, RULE));
  has(text, 'If no CALCULATION covers a deadline the user asks about, give the rule and the period, ' + RULE);
  const prompt = text.split('\n').filter(l => /^ {2}research: '/.test(l))[0];
  has(prompt, 'If there is no CALCULATION for a deadline you are asked about, give the rule and the period, ' + RULE);
  return prompt;
});
assert.strictEqual(prompts[0], prompts[1]);

// ───────── researchSources with a stubbed fetch: no network (F-20261221-1, -2) ─────────
const LINE = 'no exact deadline was calculated';
const reply = (status, body) => Promise.resolve({ ok: status === 200, status, text: () => Promise.resolve(''), json: () => Promise.resolve(body) });
const use = (id, name, input) => ({ type: 'tool_use', id, name, input });
const modelSays = (content, stop_reason) => reply(200, { content, stop_reason });
// Each round returns a thinking block and its calls (`calls` is one round, or a list of rounds), then DONE; `forced` answers a request that has a tool_choice.
// legislation.gov.uk answers with an empty feed or a 503.
async function research(question, calls, forced, opts){
  const sent = [], logs = [];
  const old = { fetch: global.fetch, error: console.error, warn: console.warn };
  global.fetch = (url, init) => {
    if(String(url).indexOf('https://api.anthropic.com/') !== 0) return reply(503, '');
    const body = JSON.parse(init.body);
    sent.push(body);
    if(body.tool_choice) return forced();
    const now = (Array.isArray(calls[0]) ? calls : [calls])[sent.length - 1];
    return now ? modelSays([{ type: 'thinking', thinking: 'x', signature: 'sig' }].concat(now), 'tool_use') : modelSays([{ type: 'text', text: 'DONE' }], 'end_turn');
  };
  console.error = console.warn = (...a) => { logs.push(a.map(String).join(' ')); };
  try {
    const out = await c.researchSources([{ role: 'user', content: question }], 'key', '', Object.assign({ budgetMs: 5000 }, opts));
    return { out, sent, logs };
  } finally { global.fetch = old.fetch; console.error = old.error; console.warn = old.warn; }
}
const Q = 'Mrs Example was dismissed on 3 March 2026. What is the last day to bring a claim?';
const sum = [use('t1', 'calc_arithmetic', { expression: '620 * 2' })];       // something for the material, so the result is not ''
const firstLimit = (out, text) => {
  const m = out.match(/RESEARCH LIMITATIONS[^\n]*\n([^\n]*)/);
  assert.ok(m && m[1].indexOf(text) !== -1, 'expected the first limitation to contain "' + text + '" in:\n' + out);
};
const noFacts = logs => logs.forEach(l => ['Example', 'dismissed', 'March', '2026', 'claim'].forEach(w => hasNot(l, w)));

async function main(){
  // A successful forced round: same tools as round 1, thinking block sent back unchanged, both dates given, no limitation line
  const ok = () => modelSays([use('f1', 'calc_time_limit', { event_date: '2026-03-03', months: 3 }), use('f2', 'calc_time_limit', { event_date: '2026-03-03', months: 6 })], 'tool_use');
  let r = await research(Q, sum, ok, { calcGraceMs: 3500 });
  const forced = r.sent[r.sent.length - 1];
  assert.deepStrictEqual(forced.tool_choice, { type: 'tool', name: 'calc_time_limit' });
  assert.deepStrictEqual(forced.tools, r.sent[0].tools);
  assert.strictEqual(forced.system, r.sent[0].system);
  assert.strictEqual(forced.messages[1].content[0].type, 'thinking');
  has(r.out, 'Tuesday 2 June 2026');
  has(r.out, 'Wednesday 2 September 2026');
  hasNot(r.out, LINE);
  assert.deepStrictEqual(r.logs, []);

  // Failures: the limitation line is first, and one log line holds the cause but nothing from the question
  const timeout = () => { const e = new Error('dismissed on 3 March 2026'); e.name = 'TimeoutError'; return Promise.reject(e); };
  const failures = [
    [() => reply(529, {}), '529'], [() => reply(400, {}), '400'], [timeout, 'TimeoutError'],
    [() => modelSays([use('f1', 'calc_time_limit', { event_date: '', months: 3 })], 'tool_use'), 'no usable inputs']
  ];
  for(const [answer, cause] of failures){
    r = await research(Q, sum, answer, { calcGraceMs: 3500 });
    firstLimit(r.out, LINE);
    hasNot(r.out, 'CALCULATION: time limit');
    assert.strictEqual(r.logs.length, 1, r.logs.join('\n'));
    has(r.logs[0], '[research] forced deadline calculation failed');
    has(r.logs[0], cause);
    noFacts(r.logs);
  }

  // More than 8 failed lookups cannot push the line out
  const bad = 'abcdefghijkl'.split('').map((x, i) => use('b' + i, 'read_legislation', { id: 'bad-' + x, provision: 'section 1' }));
  r = await research(Q, [sum.concat(bad.slice(0, 6)), bad.slice(6)], () => reply(529, {}), { calcGraceMs: 3500 });
  firstLimit(r.out, LINE);
  assert.strictEqual(r.out.match(/\n- read_legislation: Invalid id/g).length, 1);      // 12 identical refusals are listed once

  // No calcGraceMs (ai-proxy.js): no forced round, and the line is there
  r = await research(Q, sum, ok, {});
  assert.ok(r.sent.every(b => !b.tool_choice));
  firstLimit(r.out, LINE);

  // An EAT appeal: never forced, but the line is there
  r = await research('Tribunal decision sent to parties 3 December 2026. What is the deadline to appeal to the EAT?', sum, ok, { calcGraceMs: 3500 });
  assert.ok(r.sent.every(b => !b.tool_choice));
  firstLimit(r.out, LINE);

  // Calculated in round 1: no forced round and no line. No deadline asked about: no line
  r = await research(Q, [use('t1', 'calc_time_limit', { event_date: '2026-03-03', months: 3 })], ok, { calcGraceMs: 3500 });
  assert.ok(r.sent.every(b => !b.tool_choice));
  hasNot(r.out, LINE);
  r = await research('What notice must an employer give?', sum, ok, { calcGraceMs: 3500 });
  hasNot(r.out, LINE);

  // Nothing found and nothing calculated: '' as before (the callers' <search_notice> carries the rule)
  r = await research(Q, [use('t1', 'read_legislation', { id: 'bad', provision: 'section 1' })], () => reply(529, {}), { calcGraceMs: 3500 });
  assert.strictEqual(r.out, '');
}
process.exitCode = 1;       // stays 1 if main() never finishes
main().then(() => { process.exitCode = 0; console.log('all calculator tests passed'); })
  .catch(e => { console.error(e && e.stack || String(e)); process.exit(1); });
