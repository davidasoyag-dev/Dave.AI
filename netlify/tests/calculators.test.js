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
console.log('all calculator tests passed');
