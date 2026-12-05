/* 커리어 나침반 도구함 - 계산 로직 (브라우저에서 실행되며 서버로 전송되지 않습니다) */
(function (global) {
  'use strict';

  var DAY = 86400000;

  /* ===================== 공통 ===================== */
  function num(v) {
    if (!isFinite(v)) return 0;
    return Math.round(v);
  }
  function manwonToWon(v) { return (Number(v) || 0) * 10000; }
  function subMonths(d, m) {
    var x = new Date(d.getTime());
    var day = x.getDate();
    x.setMonth(x.getMonth() - m);
    if (x.getDate() !== day) x.setDate(0);
    return x;
  }
  function diffDays(a, b) { return Math.floor((b - a) / DAY); }

  /* ===================== 1. 연봉 실수령액 ===================== */
  // 2025년 기준 근로자 부담 요율 (2026년도 큰 틀 유지, 고시에 따라 달라질 수 있음)
  var RATE = {
    pension: 0.045,      // 국민연금 근로자 4.5%
    health: 0.03545,     // 건강보험 근로자 3.545% (총 7.09%)
    ltcOfHealth: 0.1295, // 장기요양 = 건강보험료의 12.95% (근로자분)
    employment: 0.009    // 고용보험 근로자 0.9%
  };
  var PENSION_BASE_MIN = 390000;   // 국민연금 기준소득월액 하한 (2025.7~2026.6)
  var PENSION_BASE_MAX = 6370000;  // 국민연금 기준소득월액 상한
  var MEAL_LIMIT = 200000;         // 비과세 식대 월 한도

  function earnedIncomeDeduction(w) {
    if (w <= 5000000) return Math.min(w * 0.7, 3500000);
    if (w <= 15000000) return 3500000 + (w - 5000000) * 0.4;
    if (w <= 45000000) return 7500000 + (w - 15000000) * 0.15;
    if (w <= 100000000) return 12000000 + (w - 45000000) * 0.05;
    return Math.min(14750000 + (w - 100000000) * 0.02, 20000000);
  }

  // 종합소득세 기본세율 (2025년)
  var BRACKETS = [
    { upTo: 14000000, rate: 0.06, sub: 0 },
    { upTo: 50000000, rate: 0.15, sub: 1260000 },
    { upTo: 88000000, rate: 0.24, sub: 5760000 },
    { upTo: 150000000, rate: 0.35, sub: 15440000 },
    { upTo: 300000000, rate: 0.38, sub: 19940000 },
    { upTo: 500000000, rate: 0.40, sub: 25940000 },
    { upTo: 1000000000, rate: 0.42, sub: 35940000 },
    { upTo: Infinity, rate: 0.45, sub: 65940000 }
  ];
  function incomeTaxByBracket(base) {
    if (base <= 0) return 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      if (base <= BRACKETS[i].upTo) {
        return Math.max(0, base * BRACKETS[i].rate - BRACKETS[i].sub);
      }
    }
    return 0;
  }

  function earnedTaxCredit(calcTax, totalWage) {
    var credit = calcTax <= 1300000 ? calcTax * 0.55 : 715000 + (calcTax - 1300000) * 0.3;
    var limit;
    if (totalWage <= 33000000) limit = 740000;
    else if (totalWage <= 70000000) limit = Math.max(660000, 740000 - (totalWage - 33000000) * 0.008);
    else if (totalWage <= 120000000) limit = Math.max(500000, 660000 - (totalWage - 70000000) * 0.5);
    else limit = Math.max(200000, 500000 - (totalWage - 120000000) * 0.5);
    return Math.min(credit, Math.max(0, limit));
  }

  function salary(input) {
    var annualGross = Math.max(0, Number(input.annual) || 0);
    var mealMonthly = Math.min(Math.max(0, Number(input.meal) || 0), MEAL_LIMIT);
    var dependents = Math.max(1, Math.round(Number(input.dependents) || 1));
    if (annualGross <= 0) {
      return { annualGross: 0, nonTaxable: 0, mealMonthly: mealMonthly, totalWage: 0, dependents: dependents,
        pensionBase: 0, mPension: 0, mHealth: 0, mLtc: 0, mEmploy: 0, mInsurance: 0, annualInsurance: 0,
        laborIncome: 0, personalDeduction: 0, annualPension: 0, taxBase: 0, calcTax: 0, credit: 0,
        incomeTax: 0, mIncomeTax: 0, localTax: 0, mLocalTax: 0, netMonthly: 0, netAnnual: 0, effectiveRate: 0 };
    }
    var nonTaxable = mealMonthly * 12;
    var totalWage = Math.max(0, annualGross - nonTaxable); // 총급여(과세)
    var monthlyTaxable = totalWage / 12;

    var pensionBase = Math.min(Math.max(monthlyTaxable, PENSION_BASE_MIN), PENSION_BASE_MAX);
    var mPension = pensionBase * RATE.pension;
    var mHealth = monthlyTaxable * RATE.health;
    var mLtc = mHealth * RATE.ltcOfHealth;
    var mEmploy = monthlyTaxable * RATE.employment;

    var annualPension = mPension * 12;
    var laborIncome = totalWage - earnedIncomeDeduction(totalWage);
    var personalDeduction = dependents * 1500000;
    var taxBase = Math.max(0, laborIncome - personalDeduction - annualPension);
    var calcTax = incomeTaxByBracket(taxBase);
    var credit = earnedTaxCredit(calcTax, totalWage) + 130000; // 표준세액공제 13만 원 반영
    var incomeTax = Math.max(0, calcTax - credit);
    var localTax = incomeTax * 0.1;

    var mIncomeTax = incomeTax / 12;
    var mLocalTax = localTax / 12;
    var mInsurance = mPension + mHealth + mLtc + mEmploy;
    var netMonthly = annualGross / 12 - mInsurance - mIncomeTax - mLocalTax;
    var netAnnual = netMonthly * 12;

    return {
      annualGross: annualGross,
      nonTaxable: nonTaxable,
      mealMonthly: mealMonthly,
      totalWage: totalWage,
      dependents: dependents,
      pensionBase: pensionBase,
      mPension: mPension,
      mHealth: mHealth,
      mLtc: mLtc,
      mEmploy: mEmploy,
      mInsurance: mInsurance,
      annualInsurance: mInsurance * 12,
      laborIncome: laborIncome,
      personalDeduction: personalDeduction,
      annualPension: annualPension,
      taxBase: taxBase,
      calcTax: calcTax,
      credit: credit,
      incomeTax: incomeTax,
      mIncomeTax: mIncomeTax,
      localTax: localTax,
      mLocalTax: mLocalTax,
      netMonthly: netMonthly,
      netAnnual: netAnnual,
      effectiveRate: annualGross > 0 ? (annualGross - netAnnual) / annualGross : 0
    };
  }

  /* ===================== 2. 실업급여(구직급여) ===================== */
  var UI_UPPER_2025 = 66000;      // 2025년 1일 상한액
  var UI_LOWER_2025 = 64192;      // 2025년 1일 하한액 (10,030원×80%×8h)
  var UI_LOWER_2026 = 66048;      // 2026년 최저임금 10,320원 기준 하한액
  var UI_WAIT_DAYS = 7;           // 대기기간

  function benefitDays(months, age) {
    var old = age >= 50;
    if (months < 12) return 120;
    if (months < 36) return old ? 180 : 150;
    if (months < 60) return old ? 210 : 180;
    if (months < 120) return old ? 240 : 210;
    return old ? 270 : 240;
  }

  function unemployment(input) {
    var age = Math.max(15, Math.min(99, Math.round(Number(input.age) || 0)));
    var months = Math.max(0, Math.round(Number(input.months) || 0));
    var monthlyWage = Math.max(0, Number(input.monthlyWage) || 0);
    var year = input.year === 2026 ? 2026 : 2025;
    var upper = UI_UPPER_2025;
    var lower = year === 2026 ? UI_LOWER_2026 : UI_LOWER_2025;

    var avgDaily = monthlyWage > 0 ? (monthlyWage * 3) / 91.25 : 0;
    var rawDaily = avgDaily * 0.6;
    // 하한액은 소정근로시간 8시간 기준이며, 상한액이 하한액보다 낮아지면 상한액을 적용
    var daily = Math.min(Math.max(rawDaily, lower), upper);
    var capped = daily >= upper ? 'upper' : (daily <= lower ? 'lower' : null);
    var days = benefitDays(months, age);
    var total = daily * days;

    return {
      age: age,
      months: months,
      monthlyWage: monthlyWage,
      year: year,
      avgDaily: avgDaily,
      rawDaily: rawDaily,
      daily: daily,
      lower: lower,
      upper: upper,
      capped: capped,
      days: days,
      total: total,
      monthsPaid: days / 30,
      eligibleBase: months >= 12
    };
  }

  /* ===================== 3. 퇴직금 ===================== */
  function severanceTax(sevPay, serviceYears) {
    var y = Math.max(1, serviceYears);
    var serviceDed;
    if (y <= 5) serviceDed = 1000000 * y;
    else if (y <= 10) serviceDed = 5000000 + (y - 5) * 2000000;
    else if (y <= 20) serviceDed = 15000000 + (y - 10) * 2500000;
    else serviceDed = 40000000 + (y - 20) * 3000000;

    var afterService = Math.max(0, sevPay - serviceDed);
    var converted = (afterService / y) * 12; // 환산급여

    var convertedDed;
    if (converted <= 8000000) convertedDed = converted;
    else if (converted <= 70000000) convertedDed = 8000000 - (converted - 8000000) * 0.6;
    else if (converted <= 100000000) convertedDed = 41200000 - (converted - 70000000) * 0.55;
    else if (converted <= 300000000) convertedDed = 24700000 - (converted - 100000000) * 0.45;
    else convertedDed = 114700000 - (converted - 300000000) * 0.35;
    convertedDed = Math.max(0, convertedDed);

    var taxBase = Math.max(0, converted - convertedDed);
    var calcTax = incomeTaxByBracket(taxBase);
    var tax = (calcTax / 12) * y; // 2024년 이후 근속연수 곱셈 방식(÷12×근속연수)
    tax = Math.max(0, tax);
    var local = tax * 0.1;
    return {
      serviceYears: y,
      serviceDeduction: serviceDed,
      afterService: afterService,
      converted: converted,
      convertedDeduction: convertedDed,
      taxBase: taxBase,
      calcTax: calcTax,
      tax: tax,
      local: local,
      totalTax: tax + local
    };
  }

  function severance(input) {
    var start = input.start ? new Date(input.start) : null;
    var end = input.end ? new Date(input.end) : null;
    var monthly = Math.max(0, Number(input.monthly) || 0);
    var bonusAnnual = Math.max(0, Number(input.bonus) || 0);

    if (!start || !end || isNaN(start.getTime()) || isNaN(end.getTime())) {
      return { ok: false, reason: 'date' };
    }
    if (end <= start) return { ok: false, reason: 'order' };
    if (monthly <= 0) return { ok: false, reason: 'wage' };

    var serviceDays = diffDays(start, end) + 1;
    var from = subMonths(end, 3);
    var periodDays = diffDays(from, end);
    if (periodDays <= 0) periodDays = 90;

    var wages3 = monthly * 3 + (bonusAnnual / 12) * 3;
    var avgDaily = wages3 / periodDays;
    var pay = avgDaily * 30 * (serviceDays / 365);
    var years = serviceDays / 365;
    var taxInfo = severanceTax(pay, years);

    return {
      ok: true,
      serviceDays: serviceDays,
      serviceYears: years,
      periodDays: periodDays,
      wages3: wages3,
      avgDaily: avgDaily,
      pay: pay,
      tax: taxInfo,
      afterTax: pay - taxInfo.totalTax
    };
  }

  /* ===================== 4. 글자수 ===================== */
  function charStats(text) {
    var t = String(text == null ? '' : text);
    var withSpace = t.length;
    var noSpace = t.replace(/\s/g, '').length;
    var words = t.trim() ? t.trim().split(/\s+/).length : 0;
    var lines = t.length ? t.split(/\r\n|\r|\n/).length : 0;
    var euckr = 0;
    for (var i = 0; i < t.length; i++) {
      var c = t.charCodeAt(i);
      if (c === 10 || c === 13) euckr += 2;
      else if (c < 128) euckr += 1;
      else euckr += 2;
    }
    var utf8 = 0;
    if (global.TextEncoder) {
      utf8 = new TextEncoder().encode(t).length;
    } else {
      for (var j = 0; j < t.length; j++) {
        var ch = t.charCodeAt(j);
        utf8 += ch < 128 ? 1 : ch < 2048 ? 2 : 3;
      }
    }
    return {
      withSpace: withSpace,
      noSpace: noSpace,
      words: words,
      lines: lines,
      euckrBytes: euckr,
      utf8Bytes: utf8,
      paper: Math.ceil(withSpace / 200)
    };
  }

  /* ===================== 5. 근로장려금 ===================== */
  var EITC = {
    single: { label: '단독가구', limit: 22000000, max: 1650000, upTo: 4000000, flatTo: 9000000 },
    one: { label: '홑벌이 가구', limit: 32000000, max: 2850000, upTo: 7000000, flatTo: 14000000 },
    dual: { label: '맞벌이 가구', limit: 44000000, max: 3300000, upTo: 8000000, flatTo: 17000000 }
  };
  var EITC_PROPERTY_LIMIT = 240000000; // 가구원 합산 재산 2.4억 원 미만

  function eitc(input) {
    var type = EITC[input.type] ? input.type : 'single';
    var cfg = EITC[type];
    var income = Math.max(0, Number(input.income) || 0);
    var property = Math.max(0, Number(input.property) || 0);

    var incomeOk = income > 0 && income < cfg.limit;
    var propertyOk = property < EITC_PROPERTY_LIMIT;
    var amount = 0;
    var phase = 'none';

    if (incomeOk) {
      if (income <= cfg.upTo) {
        amount = cfg.max * (income / cfg.upTo);
        phase = 'increase';
      } else if (income <= cfg.flatTo) {
        amount = cfg.max;
        phase = 'flat';
      } else {
        amount = cfg.max * ((cfg.limit - income) / (cfg.limit - cfg.flatTo));
        phase = 'decrease';
      }
    }
    if (!propertyOk) amount = 0;
    amount = Math.max(0, Math.round(amount / 10) * 10);

    return {
      type: type,
      label: cfg.label,
      cfg: cfg,
      income: income,
      property: property,
      incomeOk: incomeOk,
      propertyOk: propertyOk,
      eligible: incomeOk && propertyOk,
      amount: amount,
      phase: phase
    };
  }

  global.CT = global.CT || {};
  global.CT.salary = salary;
  global.CT.unemployment = unemployment;
  global.CT.benefitDays = benefitDays;
  global.CT.severance = severance;
  global.CT.severanceTax = severanceTax;
  global.CT.charStats = charStats;
  global.CT.eitc = eitc;
  global.CT.util = {
    manwonToWon: manwonToWon, subMonths: subMonths, diffDays: diffDays,
    earnedIncomeDeduction: earnedIncomeDeduction, incomeTaxByBracket: incomeTaxByBracket
  };
})(typeof window !== 'undefined' ? window : globalThis);
