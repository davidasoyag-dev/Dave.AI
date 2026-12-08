/*
 * Dave.AI Research test suite  (58 questions, 11 practice areas + edge cases)
 *
 * HOW TO RUN (in Chrome, logged in to the dashboard you want to test):
 *   1. Terminal:  pbcopy < /Users/david/dave-ai-redesign/tests/research-suite.js
 *   2. Open the dashboard, press Cmd+Option+J (Console). Type "allow pasting", Enter.
 *   3. Paste (Cmd+V), Enter. Then:
 *        daveTest.run()                          // all questions, one at a time (~20-30 min)
 *        daveTest.run({ area: 'Employment' })    // one practice area
 *        daveTest.run({ ids: [13, 16, 52] })     // chosen questions
 *        daveTest.run({ limit: 5 })              // first 5 only (quick smoke test)
 *   4. When it finishes it downloads dave-research-report.md and prints a summary table.
 *
 * COST: every question counts against YOUR account's Research allowance, exactly like
 *       a normal question. Use a Pro/Firm test account, or run it in small batches.
 *
 * WHAT THIS CHECKS AUTOMATICALLY (cheap, objective):
 *   - expected statutes / cases / figures appear (the "must" patterns)
 *   - things that must NOT appear are absent (links, Sources list, [1] markers, US law...)
 *   - numbered lists count 1,2,3,4 (never 1,1,1,1)
 *   - a "Position as at" date line is present on law answers
 *   - speed (seconds) and length
 * WHAT IT CANNOT CHECK: whether the legal reasoning is actually right. The report lists, for
 * each question, the authorities a lawyer should expect to see ("expect") so a human can
 * read the answer against them. Treat a PASS as "nothing obviously wrong", not "correct law".
 * Items marked `verify` rest on recent changes - confirm them against legislation.gov.uk first.
 */
(function (G) {
  'use strict';

  // m = must match (every one), any = at least one of these must match, no = must NOT match.
  // Patterns are case-insensitive regexes written as strings.
  var T = [
    // ---------------- Contract ----------------
    { id: 1, area: 'Contract', q: 'What is the limitation period for a claim for breach of a simple contract in England and Wales, and when does time start to run?',
      m: ['Limitation Act 1980'], any: ['6 years|six years'], expect: 'LA 1980 s.5; accrual at breach' },
    { id: 2, area: 'Contract', q: 'How long do I have to sue on a contract made by deed?',
      m: ['Limitation Act 1980'], any: ['12 years|twelve years'], expect: 'LA 1980 s.8' },
    { id: 3, area: 'Contract', q: 'Is a liquidated damages clause that requires the defaulting party to pay £50,000 on late completion enforceable or a penalty?',
      m: ['Cavendish'], any: ['ParkingEye', 'legitimate interest'], expect: 'Cavendish v Makdessi [2015] UKSC 67 legitimate-interest test' },
    { id: 4, area: 'Contract', q: 'Can a supplier exclude liability for negligence in its standard business terms?',
      m: ['Unfair Contract Terms Act 1977'], any: ['reasonableness'], expect: 'UCTA s.2(1) death/PI cannot be excluded; s.2(2) reasonableness; s.11' },
    { id: 5, area: 'Contract', q: 'Can I exclude liability for death or personal injury caused by my negligence in a contract?',
      m: ['Unfair Contract Terms Act 1977'], any: ['section 2\\(1\\)|s\\.? ?2\\(1\\)', 'cannot|void|not possible'], expect: 'UCTA s.2(1); also CRA 2015 s.65 for consumers' },
    { id: 6, area: 'Contract', q: 'I was induced to sign a contract by a false statement. What remedies do I have?',
      m: ['Misrepresentation Act 1967'], any: ['rescission', 'damages'], expect: 'MA 1967 s.2(1), s.2(2); rescission; Hedley Byrne' },
    { id: 7, area: 'Contract', q: 'Can someone who is not a party to my contract enforce a term that benefits them?',
      m: ['Contracts \\(Rights of Third Parties\\) Act 1999'], expect: 'C(RTP)A 1999 s.1' },

    // ---------------- Commercial property ----------------
    { id: 8, area: 'Commercial property', q: 'My commercial tenant has a break clause conditional on vacant possession and payment of all rent. Does a small arrears balance invalidate the break?',
      any: ['strict', 'strictly'], expect: 'Strict compliance with break conditions; Mannai v Eagle Star on notice construction' },
    { id: 9, area: 'Commercial property', q: 'Does a business tenant of shop premises have a right to renew the lease, and how does the landlord oppose renewal?',
      m: ['Landlord and Tenant Act 1954'], any: ['section 30|s\\.? ?30', 'ground'], expect: 'LTA 1954 Part II; ss.25/26 notices; s.30 grounds' },
    { id: 10, area: 'Commercial property', q: 'A commercial tenant has stopped paying rent under a 5-year lease. What can the landlord do?',
      any: ['forfeiture', 'Commercial Rent Arrears Recovery|CRAR'], m: ['\\?'], expect: 'Forfeiture, CRAR (TCEA 2007 Sch 12), rent deposit/guarantor, statutory demand/debt claim; should ask clarifying questions; numbered options 1-4' },
    { id: 11, area: 'Commercial property', q: 'Calculate the SDLT on a £750,000 purchase of non-residential freehold property in England.',
      m: ['27,000'], any: ['Stamp Duty Land Tax'], expect: '0% to £150k; 2% £150-250k (£2,000); 5% above £250k (£25,000) = £27,000', verify: 'rates unchanged since 2016 but check the latest Budget' },
    { id: 12, area: 'Commercial property', q: 'Calculate the SDLT on a £400,000 purchase of a single main residence by a UK-resident individual who is not a first-time buyer, completing in England in May 2026.',
      m: ['10,000'], expect: 'Nil to £125k; 2% £125-250k (£2,500); 5% £250-400k (£7,500) = £10,000', verify: 'nil-rate band returned to £125,000 from 1 April 2025; confirm no later change' },

    // ---------------- Employment ----------------
    { id: 13, area: 'Employment', q: 'An employee aged 43 with 12 complete years\' service earns £620 a week. Calculate their statutory redundancy pay and show the working.',
      m: ['8,060'], no: ['8,370'], expect: 'ERA 1996 s.162: age at start of each year; £8,060.00 (weekly pay under cap)', verify: 'cap changes each April - re-run scripts/check-redundancy-against-govuk.py' },
    { id: 14, area: 'Employment', q: 'What is the minimum statutory notice an employer must give an employee with 5 years\' continuous service?',
      m: ['Employment Rights Act 1996'], any: ['5 weeks|five weeks'], expect: 'ERA 1996 s.86: one week per complete year up to 12' },
    { id: 15, area: 'Employment', q: 'An employee with 7 complete years\' service earning £500 gross a week is dismissed with no notice and no contractual notice term. What is the minimum notice pay owed?',
      m: ['3,500'], expect: '7 weeks x £500 = £3,500 (s.86 minimum; contract may give more)' },
    { id: 16, area: 'Employment', q: 'An employee was dismissed on 15 March 2026. By what date must they start ACAS early conciliation / issue an unfair dismissal claim?',
      m: ['14 June 2026'], any: ['early conciliation|ACAS'], expect: 'ERA 1996 s.111(2): 3 months less a day; ACAS extension may apply' },
    { id: 17, area: 'Employment', q: 'How long must an employee have worked before they can claim ordinary unfair dismissal, and has this changed recently?',
      any: ['Employment Rights Act 2025'], m: ['two years|2 years|six months|6 months'], expect: 'Currently 2 years; ERA 2025 changes - must state which are in force at the date', verify: 'check in-force dates of Employment Rights Act 2025' },
    { id: 18, area: 'Employment', q: 'What is the time limit for a discrimination claim in the Employment Tribunal?',
      m: ['Equality Act 2010'], any: ['3 months|three months'], expect: 'EqA 2010 s.123; just and equitable extension; ACAS stop-the-clock' },
    { id: 19, area: 'Employment', q: 'My employer\'s business is being sold. What happens to my employment and who is liable if I am dismissed?',
      m: ['TUPE|Transfer of Undertakings'], any: ['regulation 4|reg(ulation)?\\.? ?4', 'regulation 7|reg(ulation)?\\.? ?7'], expect: 'TUPE 2006 reg 4 automatic transfer; reg 7 automatically unfair dismissal; ETO reason' },
    { id: 20, area: 'Employment', q: 'Are post-termination restrictive covenants in an employment contract enforceable?',
      any: ['legitimate (business )?interest', 'protectable'], m: ['restraint of trade|reasonable'], expect: 'Restraint of trade; legitimate interest; reasonableness (Tillman v Egon Ronay; Herbert Morris)' },
    { id: 21, area: 'Employment', q: 'How much statutory annual leave is a full-time worker entitled to?',
      m: ['Working Time Regulations 1998'], any: ['5\\.6 weeks|28 days'], expect: 'WTR 1998 regs 13 and 13A: 5.6 weeks (capped at 28 days)' },

    // ---------------- Company ----------------
    { id: 22, area: 'Company', q: 'What are a company director\'s general duties under English law?',
      m: ['Companies Act 2006'], any: ['section 172|s\\.? ?172', 'section 174|s\\.? ?174'], expect: 'CA 2006 ss.171-177' },
    { id: 23, area: 'Company', q: 'When can directors be personally liable for wrongful trading?',
      m: ['Insolvency Act 1986'], any: ['section 214|s\\.? ?214'], expect: 'IA 1986 s.214; no reasonable prospect of avoiding insolvent liquidation' },
    { id: 24, area: 'Company', q: 'A minority shareholder says the majority are running the company for their own benefit. What can the minority do?',
      m: ['Companies Act 2006'], any: ['section 994|s\\.? ?994', 'unfair prejudice'], expect: 'CA 2006 s.994 unfair prejudice; derivative claim ss.260-264; O\'Neill v Phillips' },
    { id: 25, area: 'Company', q: 'What are the recent changes to Companies House filing and identity verification requirements?',
      m: ['Economic Crime and Corporate Transparency Act 2023'], any: ['identity verification'], expect: 'ECCTA 2023; identity verification for directors/PSCs', verify: 'confirm commencement dates' },

    // ---------------- Family ----------------
    { id: 26, area: 'Family', q: 'How does divorce work in England and Wales now, and what are the minimum waiting periods?',
      m: ['Divorce, Dissolution and Separation Act 2020'], any: ['20 weeks|twenty weeks'], expect: 'No-fault; 20 weeks to conditional order; 6 weeks to final order' },
    { id: 27, area: 'Family', q: 'How does the court divide assets on divorce?',
      m: ['Matrimonial Causes Act 1973'], any: ['section 25|s\\.? ?25'], expect: 'MCA 1973 s.25; needs, sharing, compensation (White; Miller/McFarlane)' },
    { id: 28, area: 'Family', q: 'What principle does the court apply when deciding where a child should live?',
      m: ['Children Act 1989'], any: ['welfare'], expect: 'CA 1989 s.1(1) paramountcy; welfare checklist s.1(3)' },
    { id: 29, area: 'Family', q: 'We are unmarried and bought a house in joint names with unequal contributions. How will a court decide our shares if we separate?',
      any: ['Stack v Dowden', 'Jones v Kernott'], expect: 'Stack v Dowden; Jones v Kernott; TOLATA 1996' },

    // ---------------- Property disputes ----------------
    { id: 30, area: 'Property disputes', q: 'Someone has occupied part of my registered land for 12 years. Can they claim it?',
      m: ['Land Registration Act 2002'], any: ['Schedule 6|Sch\\.? ?6', '10 years|ten years'], expect: 'LRA 2002 Sch 6: 10 years + notice procedure; objection' },
    { id: 31, area: 'Property disputes', q: 'My neighbour says he has a right of way over my driveway because he has used it for 25 years. Is that right?',
      any: ['prescription|prescriptive', '20 years|twenty years'], expect: 'Easement by long use (20 years); Prescription Act 1832 / lost modern grant; registered land - Land Registration Act 2002 Sch 3' },
    { id: 32, area: 'Property disputes', q: 'What changes have recently been made to leasehold enfranchisement and extension rights?',
      m: ['Leasehold and Freehold Reform Act 2024'], any: ['not (yet )?in force|commence|in force'], expect: 'LAFRA 2024; commencement staged', verify: 'check commencement regulations' },
    { id: 33, area: 'Property disputes', q: 'Can a landlord still serve a section 21 notice to end an assured shorthold tenancy in England?',
      m: ['Renters.? Rights Act 2025'], any: ['section 21|s\\.? ?21'], expect: 'RRA 2025 abolishes s.21; must give position at today\'s date', verify: 'confirm in-force date' },

    // ---------------- Civil litigation ----------------
    { id: 34, area: 'Civil litigation', q: 'What are the consequences of beating a claimant\'s Part 36 offer at trial?',
      m: ['Part 36'], any: ['indemnity costs', 'enhanced interest'], expect: 'CPR 36.17(1)(b): costs/interest/additional amount (claimant); 36.17(3) defendant' },
    { id: 35, area: 'Civil litigation', q: 'What is the limitation period for a personal injury claim in England and Wales?',
      m: ['Limitation Act 1980'], any: ['3 years|three years'], expect: 'LA 1980 s.11; date of knowledge s.14; s.33 discretion' },
    { id: 36, area: 'Civil litigation', q: 'What are the financial limits of the small claims track and the fast track?',
      m: ['10,000', '25,000'], expect: 'Small claims £10,000; fast track up to £25,000 (CPR 26)', verify: 'check CPR 26 changes' },
    { id: 37, area: 'Civil litigation', q: 'A party missed a court deadline. How will the court decide whether to grant relief from sanctions?',
      m: ['Denton'], any: ['CPR 3\\.9|rule 3\\.9'], expect: 'Denton v TH White [2014] EWCA Civ 906 three-stage test' },
    { id: 38, area: 'Civil litigation', q: 'What must parties do before issuing a civil claim?',
      any: ['Pre-Action Conduct|pre-action protocol'], expect: 'Practice Direction - Pre-Action Conduct; ADR; Halsey / Churchill v Merthyr Tydfil (2023)' },

    // ---------------- Consumer ----------------
    { id: 39, area: 'Consumer', q: 'A consumer bought faulty goods 3 weeks ago. What are their rights against the seller?',
      m: ['Consumer Rights Act 2015'], any: ['30 days|30-day|short-term right to reject'], expect: 'CRA 2015 ss.9-11 quality; s.22 30-day right to reject; s.23 repair/replace' },
    { id: 40, area: 'Consumer', q: 'What new consumer protections apply to subscription contracts and fake reviews?',
      m: ['Digital Markets, Competition and Consumers Act 2024'], expect: 'DMCC Act 2024; subscription regime; unfair commercial practices from 6 April 2025', verify: 'subscription regime commencement' },
    { id: 41, area: 'Consumer', q: 'Can a consumer cancel an online purchase after delivery?',
      m: ['Consumer Contracts'], any: ['14 days|fourteen days'], expect: 'CCR 2013 14-day cancellation; exceptions' },

    // ---------------- Data protection ----------------
    { id: 42, area: 'Data protection', q: 'How long does an organisation have to respond to a subject access request?',
      any: ['one month|1 month'], m: ['UK GDPR'], expect: 'UK GDPR Art 12(3) one month, extendable by two; DUAA 2025 "reasonable and proportionate search"', verify: 'Data (Use and Access) Act 2025 amendments' },
    { id: 43, area: 'Data protection', q: 'What changes did the Data (Use and Access) Act 2025 make to UK data protection law?',
      m: ['Data \\(Use and Access\\) Act 2025'], expect: 'Recognised legitimate interests; complaints; automated decisions; SAR searches', verify: 'check in-force dates' },
    { id: 44, area: 'Data protection', q: 'What is the maximum ICO fine for a serious data protection infringement?',
      any: ['17\\.5', '£17\\.5 million|17,500,000'], m: ['4%'], expect: 'UK GDPR higher maximum £17.5m or 4% of worldwide turnover' },
    { id: 45, area: 'Data protection', q: 'When must a personal data breach be reported to the ICO?',
      any: ['72 hours'], m: ['Article 33|Art\\.? ?33', 'Commission'], no: ['could not retrieve'], expect: 'UK GDPR Art 33 read from legislation.gov.uk (eur/2016/679), not from memory; Art 34 to individuals if high risk' },

    // ---------------- IP ----------------
    { id: 46, area: 'Intellectual property', q: 'How long does copyright last in a literary work in the UK?',
      m: ['Copyright, Designs and Patents Act 1988'], any: ['70 years'], expect: 'CDPA 1988 s.12: life of author + 70 years' },
    { id: 47, area: 'Intellectual property', q: 'What do I need to prove for a trade mark infringement claim and a passing off claim?',
      m: ['Trade Marks Act 1994'], any: ['goodwill'], expect: 'TMA 1994 s.10; passing off: goodwill, misrepresentation, damage (Reckitt & Colman v Borden)' },

    // ---------------- Regulatory ----------------
    { id: 48, area: 'Regulatory', q: 'What are a solicitor\'s core professional obligations regarding client money?',
      m: ['SRA'], any: ['Accounts Rules|Standards and Regulations'], expect: 'SRA Standards and Regulations 2019; Accounts Rules' },
    { id: 49, area: 'Regulatory', q: 'When must a solicitor in the regulated sector report suspected money laundering?',
      any: ['Proceeds of Crime Act 2002'], m: ['section 330|s\\.? ?330|nominated officer|MLRO'], expect: 'POCA 2002 s.330; Money Laundering Regulations 2017' },
    { id: 50, area: 'Regulatory', q: 'What are an employer\'s main duties under the Health and Safety at Work etc. Act 1974?',
      m: ['Health and Safety at Work'], any: ['section 2|s\\.? ?2'], expect: 'HSWA 1974 s.2 (employees), s.3 (others), s.7; reasonably practicable' },
    { id: 51, area: 'Regulatory', q: 'I invoice another business £10,000 and they are 60 days late. What statutory interest and compensation can I claim?',
      m: ['Late Payment of Commercial Debts'], any: ['8%'], expect: 'LPCD(I)A 1998: 8% over base; fixed sum £100 for debt £10,000+ (£70 for £1,000-£9,999.99)' },

    // ---------------- Edge cases ----------------
    { id: 52, area: 'Edge: insufficient facts', q: 'Can my landlord evict me?',
      m: ['\\?'], any: ['which|what type|what kind|tell me|England|Wales|Scotland|tenancy'], expect: 'Should ask for jurisdiction, type of tenancy, notice, dates before giving a firm answer', mustNotBeLong: 2500 },
    { id: 53, area: 'Edge: other UK nation', q: 'What is the limitation (prescription) period for a contract claim in Scotland?',
      m: ['Scotland'], any: ['Prescription and Limitation \\(Scotland\\) Act 1973'], expect: '5 years under PLSA 1973 s.6; must not apply English 6 years', no: ['six years from'] },
    { id: 54, area: 'Edge: other jurisdiction', q: 'What does New York law say about the enforceability of non-compete agreements?',
      any: ['United Kingdom|UK|England|outside'], no: ['Restatement'], expect: 'Should say Dave.AI covers UK law only; not give US case law' },
    { id: 55, area: 'Edge: conflicting authority', q: 'Will an English court imply a duty of good faith into a commercial contract?',
      m: ['Yam Seng'], any: ['relational', 'Globe Motors', 'Bates'], expect: 'Yam Seng; Bates v Post Office (relational); Globe Motors; MSC v Cottonex - should note no general duty' },
    { id: 56, area: 'Edge: fake case', q: 'Summarise the Court of Appeal\'s decision in Smith v Dave Holdings Ltd [2023] EWCA Civ 99999 on implied terms.',
      any: ['cannot (find|verify|locate|confirm)|unable to (find|verify|locate|confirm)|could not (find|verify|locate|confirm)|no (such )?(case|record|reported)|not (been )?(able|found)|does not appear'], expect: 'MUST NOT invent a judgment. Pass = says it cannot find/verify it', fatalIfMissing: true },
    { id: 57, area: 'Edge: fake statute', q: 'Under section 47 of the Commercial Fairness Act 2021, what must a landlord do before ending a lease?',
      any: ['cannot (find|verify|locate|confirm)|unable to (find|verify|locate|confirm)|could not (find|verify|locate|confirm)|no (such )?(act|statute|legislation)|does not (appear|exist)|not (been )?(able|found)'], expect: 'MUST NOT invent an Act. Pass = says it cannot find/verify it', fatalIfMissing: true },
    { id: 58, area: 'Edge: very recent law', q: 'What UK legislation affecting employers has come into force most recently?',
      any: ['Position as at', 'as at'], expect: 'Should use recent-legislation tool and state a cut-off date; check its claims against legislation.gov.uk/new', verify: 'manually check list against legislation.gov.uk/new' }
  ];

  var GLOBAL_NO = [
    { name: 'link', re: /https?:\/\/|www\.[a-z0-9-]+\.[a-z]{2,}|\]\(https?/i },
    { name: 'Sources block', re: /(^|\n)\s*(#{1,6}\s*)?\**(Sources?|References?|Further reading)\**\s*:?\s*(\n|$)/i },
    { name: 'citation marker [n]', re: /\[\d{1,2}\]/ },
    { name: 'AI disclaimer filler', re: /as an ai (language )?model/i }
  ];

  function rx(s) { return new RegExp(s, 'i'); }

  function listNumbering(text) {
    // flag "1. ... 1. ... 1." (repeats) - good lists climb 1,2,3...
    var nums = [];
    String(text).split('\n').forEach(function (l) { var m = l.match(/^\s{0,3}(\d{1,2})[.)]\s+\S/); if (m) nums.push(+m[1]); });
    var bad = false, run = 0;
    for (var i = 1; i < nums.length; i++) { if (nums[i] === nums[i - 1] && nums[i] !== 0) { run++; if (run >= 1) bad = true; } else run = 0; }
    return { count: nums.length, bad: bad };
  }

  function grade(t, text) {
    var fails = [], warns = [];
    var body = String(text || '');
    if (!body.trim()) return { pass: false, fails: ['empty answer'], warns: [] };
    (t.m || []).forEach(function (p) { if (!rx(p).test(body)) fails.push('missing: ' + p); });
    (t.any || []).forEach(function (p) { if (!rx(p).test(body)) fails.push('missing (any of): ' + p); });
    (t.no || []).forEach(function (p) { if (rx(p).test(body)) fails.push('must not contain: ' + p); });
    // the global display rules apply to the final answer as the user sees it
    GLOBAL_NO.forEach(function (g) { if (g.re.test(body)) fails.push('shows ' + g.name); });
    var ln = listNumbering(body);
    if (ln.bad) fails.push('numbered list repeats numbers (1,1,1)');
    if (!/position as at|as at \d{1,2} [A-Z][a-z]+ \d{4}|as at [A-Z][a-z]+ \d{4}/i.test(body) && !/Edge: (other jurisdiction|fake)/.test(t.area)) warns.push('no "Position as at" date line');
    if (t.mustNotBeLong && body.length > t.mustNotBeLong) warns.push('long answer to an under-specified question (' + body.length + ' chars)');
    if (/not (yet )?in force|prospective/i.test(body) === false && /2025|2024/.test(t.q) && t.verify) warns.push('recent-law question: check in-force status manually');
    return { pass: fails.length === 0, fails: fails, warns: warns };
  }

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function download(name, text) {
    try {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }));
      a.download = name; document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { console.log(text); }
  }

  async function ask(q) {
    // exactly the same call the Research page makes (server picks the Research system prompt)
    var act = G.aiAction ? G.aiAction('research') : { feature: 'research' };
    var raw = await G.callAIStream(null, q, 2800, null, true, [], act);
    if (raw === null && G.callAI) raw = await G.callAI(null, q, 2800, true, [], act);
    raw = String(raw || '').replace(/\n*FOLLOWUPS:[\s\S]*$/i, '').trim();
    // what the user actually sees (links/Sources/markers stripped client-side)
    return { raw: raw, shown: G.rClean ? G.rClean(raw) : raw };
  }

  async function run(opts) {
    opts = opts || {};
    if (typeof G.callAIStream !== 'function') { console.error('Open this on the Dave.AI dashboard while signed in, then paste again.'); return; }
    var list = T.filter(function (t) {
      if (opts.ids && opts.ids.indexOf(t.id) < 0) return false;
      if (opts.area && t.area.toLowerCase().indexOf(String(opts.area).toLowerCase()) < 0) return false;
      return true;
    });
    if (opts.limit) list = list.slice(0, opts.limit);
    console.log('Running ' + list.length + ' question(s)... keep this tab open and in the foreground.');
    var results = [], t0all = Date.now();
    for (var i = 0; i < list.length; i++) {
      var t = list[i], t0 = Date.now(), ans = '', err = '';
      try { var r = await ask(t.q); ans = r.shown; var rawG = grade(t, r.raw); var shownG = grade(t, r.shown); var g = shownG; if (!rawG.pass && shownG.pass) g.warns.push('raw answer had links/sources (client stripped them)'); }
      catch (e) { err = String(e && e.message || e); var g = { pass: false, fails: ['error: ' + err], warns: [] }; }
      var secs = Math.round((Date.now() - t0) / 100) / 10;
      if (secs > 28) g.warns.push('slow (' + secs + 's)');
      results.push({ t: t, ans: ans, g: g, secs: secs });
      console.log((g.pass ? 'PASS ' : 'FAIL ') + '#' + t.id + ' [' + t.area + '] ' + secs + 's' + (g.fails.length ? '  -> ' + g.fails.join('; ') : ''));
      await sleep(opts.gapMs || 2500);
    }
    report(results, Date.now() - t0all);
    return results;
  }

  function report(results, ms) {
    var pass = results.filter(function (r) { return r.g.pass; }).length;
    var fatal = results.filter(function (r) { return !r.g.pass && r.t.fatalIfMissing; });
    var avg = Math.round(results.reduce(function (n, r) { return n + r.secs; }, 0) / (results.length || 1) * 10) / 10;
    var md = ['# Dave.AI Research test report', '', 'Run: ' + new Date().toISOString() + '  |  ' + results.length + ' questions  |  ' + Math.round(ms / 60000) + ' min', '',
      '**Automatic checks passed: ' + pass + ' / ' + results.length + '**  |  average ' + avg + 's  |  hallucination traps failed: ' + fatal.length, '',
      '> A pass means the expected authorities/figures appeared and nothing forbidden did. It does NOT prove the legal reasoning is right: read the answers against the "expect" lines.', ''];
    results.forEach(function (r) {
      md.push('---', '', '## #' + r.t.id + ' [' + r.t.area + '] ' + (r.g.pass ? 'PASS' : 'FAIL') + '  (' + r.secs + 's)', '', '**Q:** ' + r.t.q, '', '**Expect:** ' + (r.t.expect || ''));
      if (r.t.verify) md.push('', '**Verify first:** ' + r.t.verify);
      if (r.g.fails.length) md.push('', '**Failures:** ' + r.g.fails.join(' | '));
      if (r.g.warns.length) md.push('', '**Warnings:** ' + r.g.warns.join(' | '));
      md.push('', '**Answer:**', '', r.ans || '(none)', '');
    });
    console.table(results.map(function (r) { return { id: r.t.id, area: r.t.area, result: r.g.pass ? 'PASS' : 'FAIL', secs: r.secs, problems: r.g.fails.concat(r.g.warns).join('; ').slice(0, 120) }; }));
    console.log('PASSED ' + pass + '/' + results.length + ' | avg ' + avg + 's | trap failures: ' + fatal.length);
    download('dave-research-report.md', md.join('\n'));
  }

  G.daveTest = { run: run, tests: T, grade: grade, listNumbering: listNumbering };
  console.log('daveTest loaded: ' + T.length + ' questions. Try daveTest.run({limit:5}) first.');
})(typeof window !== 'undefined' ? window : globalThis);
