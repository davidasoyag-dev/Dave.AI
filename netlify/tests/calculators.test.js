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
// Refusals start with "Give " so that failed results can be detected
assert.ok(withShort({ notice_shorter_than_statutory: true }).indexOf('Give ') === 0);
assert.ok(withShort({ payment_in_lieu: true, notice_shorter_than_statutory: true }).indexOf('Give ') === 0);
assert.ok(withShort({ notice_given_date: '2027-01-05' }).indexOf('Give ') === 0);
assert.ok(withShort({ notice_given_date: '1 December' }).indexOf('Give ') === 0);
console.log('all calculator tests passed');
