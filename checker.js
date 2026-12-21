// packages/rules/src/missions.ts
var MISSIONS = [
  {
    destination: "UK",
    city: "London",
    adminFee: 20,
    adminFeeCurrency: "GBP",
    expectedAdminFee: 20,
    expectedAdminFeeCurrency: "GBP",
    adminFeeNote: "Postal order payable to the Nigeria High Commission, London. Lost-passport charge of \xA3150 is published on the same official requirements page.",
    address: "Nigeria High Commission, 9 Northumberland Avenue, London",
    verification: "published",
    sourceUrl: "https://www.nigeriahc.org.uk/requirements-for-e-passport/",
    lastVerifiedAt: "2026-12-21",
    notes: "Single mission for the UK. Contactless available since Feb 2025 for eligible renewals."
  },
  {
    destination: "US",
    city: "Washington DC",
    adminFee: 50,
    adminFeeCurrency: "USD",
    expectedAdminFee: 50,
    expectedAdminFeeCurrency: "USD",
    adminFeeNote: "Officially published on the Embassy's consular fee page: Admin Charge for Passport Application $50.00, paid online. Lost-passport penalty of $350 is published on the Embassy's passport page.",
    address: "Embassy of Nigeria, 3519 International Court NW, Washington, DC",
    verification: "published",
    sourceUrl: "https://nigeriaembassyusa.org/consular-services-fee/",
    lastVerifiedAt: "2026-12-21",
    notes: "All US booklets are printed in Washington DC. One of only three US missions for Nigerian passports."
  },
  {
    destination: "US",
    city: "New York",
    adminFee: 50,
    adminFeeCurrency: "USD",
    expectedAdminFee: 50,
    expectedAdminFeeCurrency: "USD",
    adminFeeNote: "Officially published on the Consulate's passport page: administrative fee $50 (credit/debit card in person; USPS money order for contactless renewal). Lost-passport penalty of $350 is published on the same page.",
    address: "Consulate General of Nigeria, 828 Second Avenue, New York",
    verification: "published",
    sourceUrl: "https://nigeriaconsulatenewyork.org/apply-for-a-nigerian-passport/",
    lastVerifiedAt: "2026-12-14",
    notes: "Covers 20 states. Reports of up to 12 weeks after enrolment \u2014 secondary."
  },
  {
    destination: "US",
    city: "Atlanta",
    adminFee: 50,
    adminFeeCurrency: "USD",
    expectedAdminFee: 50,
    expectedAdminFeeCurrency: "USD",
    adminFeeNote: "Officially published on the Consulate's passport/consular fees page: the Notice of Consular Fee Charges Review (25 Apr 2025, effective 1 May 2025) lists Admin Charges for Passport Application $50.00. Lost-passport additional fee of $370 is officially published on that page.",
    address: "Consulate General of Nigeria, 8060 Roswell Road, Atlanta",
    verification: "published",
    sourceUrl: "https://www.nigeriaconsulateatlanta.org/passport-consular-fees/",
    lastVerifiedAt: "2026-12-21",
    notes: "One of only three US missions. No consulate in Houston, Los Angeles, Chicago, San Francisco or Miami \u2014 OIS offices there are visas only."
  },
  {
    destination: "CANADA",
    city: "Ottawa",
    adminFee: 50,
    adminFeeCurrency: "CAD",
    expectedAdminFee: 50,
    expectedAdminFeeCurrency: "CAD",
    adminFeeNote: "Non-refundable. Money order/bank draft payable to Nigeria High Commission, Ottawa, or PayPal via the confirmation link.",
    address: "Nigeria High Commission, 295 Metcalfe Street, Ottawa, ON K2P 1R9",
    verification: "published",
    sourceUrl: "https://nigeriahcottawa.ca/passport-services/",
    lastVerifiedAt: "2026-12-21",
    notes: "Renewal hours 9:30am\u20132:30pm Mon\u2013Fri. Average 4\u20136 weeks from biometric capture. In-person biometrics are captured at the Nigeria High Commission, Ottawa \u2014 295 Metcalfe Street, Ottawa, ON K2P 1R9."
  }
];

// packages/checker/src/fees.ts
var NIS_BOOKLET_FEES = {
  "32_page_5_year": { usd: 150, label: "32-page, 5-year" },
  "64_page_10_year": { usd: 230, label: "64-page, 10-year (18+ only)" }
};
var NIS_PORTAL_URL = "https://passport.immigration.gov.ng";
var NIS_TEST_PHOTO_URL = "https://passport.immigration.gov.ng/image-compliance";
var NIS_TRACK_URL = "https://track.immigration.gov.ng";
var OTTAWA_HC_URL = "https://nigeriahcottawa.ca/passport-services/";
var FX_WARNING = "The NIS booklet fee is charged in USD; the CAD cost moves with your card's exchange rate. Do not treat any CAD total as fixed \u2014 confirm on the portal before you pay.";
function missionAdmin(destination, city) {
  const m = MISSIONS.find((x) => x.destination === destination && x.city === city);
  if (!m || m.adminFee == null) return null;
  return {
    label: `${city} mission admin fee`,
    amount: m.adminFee,
    currency: m.adminFeeCurrency ?? "",
    note: m.adminFeeNote
  };
}
function missionSource(destination, city) {
  const m = MISSIONS.find((x) => x.destination === destination && x.city === city);
  if (!m || m.verification !== "published" || !m.sourceUrl) return null;
  const labels = {
    Ottawa: "Nigeria High Commission Ottawa \u2014 passport services",
    London: "Nigeria High Commission, London \u2014 requirements for e-passport"
  };
  return {
    label: labels[city] ?? `${city} mission \u2014 official requirements page`,
    url: m.sourceUrl,
    lastVerified: m.lastVerifiedAt
  };
}
function calculateFees(input) {
  const lines = [];
  const booklet = NIS_BOOKLET_FEES[input.booklet];
  lines.push({
    label: `NIS booklet fee \u2014 ${booklet.label}`,
    amount: booklet.usd,
    currency: "USD",
    note: "Diaspora fee, NIS notice 28 Aug 2025, effective 1 Sept 2025. In Nigeria: \u20A6100,000 (32p/5yr) / \u20A6200,000 (64p/10yr)."
  });
  const admin = missionAdmin(input.destination, input.city);
  if (admin) lines.push(admin);
  if (input.route === "lost") {
    if (input.destination === "CANADA") {
      lines.push({
        label: "Lost passport caution / replacement fee",
        amount: 400,
        currency: "CAD",
        note: "Ottawa HC, verified live (CAD $50 admin + CAD $400). Police report required."
      });
    } else if (input.destination === "UK") {
      lines.push({
        label: "Lost passport caution / replacement fee",
        amount: 150,
        currency: "GBP",
        note: "London HC official requirements page: charges of \xA3150 United Kingdom Postal Order payable to the Nigeria High Commission, London."
      });
    } else {
      const atlanta = input.city === "Atlanta";
      lines.push({
        label: "Lost passport caution / replacement fee",
        amount: atlanta ? 370 : 350,
        currency: "USD",
        note: input.city === "Atlanta" ? "Atlanta Consulate official passport/consular fees page: additional fee for lost/stolen passport $370." : input.city === "Washington DC" ? "Washington DC Embassy official passport page: penalty fee of $350 for replacement of a lost passport." : "New York Consulate official passport page: lost or stolen e-passport penalty fee of $350."
      });
    }
  }
  if (input.route === "change_of_data") {
    if (input.destination === "CANADA") {
      lines.push({
        label: "Change-of-data additional fee (on top of admin)",
        amount: 100,
        currency: "CAD",
        note: "Ottawa HC: marriage/divorce CAD $150 incl. admin (= $50 + $100); other changes CAD $200 incl. admin (= $50 + $150). Amount shown is the marriage/divorce additional fee \u2014 confirm the other-change figure with the mission."
      });
    } else {
      lines.push({
        label: "Change-of-data additional fee (on top of admin)",
        amount: null,
        currency: "",
        unverified: true,
        note: "Change-of-data fees outside Canada are not verified \u2014 confirm with the mission."
      });
    }
  }
  const sources = [
    { label: "NIS fee notice (28 Aug 2025)", url: NIS_PORTAL_URL, lastVerified: "2026-12-21" }
  ];
  const ms = missionSource(input.destination, input.city);
  if (ms) sources.push(ms);
  return {
    lines,
    fxWarning: FX_WARNING,
    sources
  };
}

// packages/checker/src/triage.ts
var OTTAWA_LOCATION_NOTE = "In-person biometrics are captured at the Nigeria High Commission, Ottawa \u2014 295 Metcalfe Street, Ottawa, ON K2P 1R9.";
var CBSA_HARD_STOP = "Your current passport is held by CBSA (Canada Border Services Agency). The Nigeria High Commission cannot issue a new passport until the held passport is retrieved. Contact CBSA and the High Commission before applying.";
var CHECKLIST_LABELS = {
  nin_slip: "NIN slip (NIN is mandatory for all applicants, adults and children)",
  guarantor_form: "Guarantor form (completed and signed)",
  guarantor_epassport_data_page: "Guarantor's e-passport data page (photocopy)",
  guarantor_photo: "Guarantor's passport photograph",
  npc_birth_certificate_or_age_declaration: "NPC birth certificate or age declaration",
  lga_state_of_origin_letter: "LGA / state-of-origin letter",
  old_passport_original: "Old passport (original)",
  old_passport_biodata_photocopy: "Old passport biodata page (photocopy)",
  npc_birth_certificate_or_high_court_age_declaration: "NPC birth certificate or High Court age declaration",
  state_of_origin_certificate: "State-of-origin certificate",
  express_post_envelope: "Express Post envelope (pre-paid, self-addressed, for return of your passport)",
  police_report: "Police report for the lost passport",
  signed_request_letter: "Signed request letter explaining the loss",
  old_passport_photocopy_if_available: "Photocopy of the lost passport biodata page, if available",
  marriage_certificate: "Marriage certificate (for a name change by marriage)",
  spouse_consent: "Spouse consent letter (where applicable)",
  spouse_passport: "Spouse's passport data page (where applicable)",
  court_affidavit: "Court affidavit (for a name change / correction)",
  newspaper_publication: "Newspaper publication of the name change (where applicable)",
  supporting_documentary_evidence: "Supporting documentary evidence for the correction",
  parental_consent_letter: "Parental consent letter (for a minor)",
  parent_citizenship_evidence: "Parent's evidence of Nigerian citizenship (passport data page)",
  minor_photo_1: "1 passport photograph of the minor"
};
var ROUTE_LABELS = {
  fresh: "Fresh (first) passport",
  renewal: "Renewal / reissue",
  lost: "Lost passport replacement",
  change_of_data: "Change of data (e.g. name change)",
  correction: "Correction of passport details"
};
function baseChecklist(route) {
  switch (route) {
    case "fresh":
      return [
        "nin_slip",
        "guarantor_form",
        "guarantor_epassport_data_page",
        "guarantor_photo",
        "npc_birth_certificate_or_age_declaration",
        "lga_state_of_origin_letter"
      ];
    case "renewal":
      return [
        "nin_slip",
        "old_passport_original",
        "old_passport_biodata_photocopy",
        "npc_birth_certificate_or_high_court_age_declaration",
        "state_of_origin_certificate",
        "express_post_envelope"
      ];
    case "lost":
      return [
        "nin_slip",
        "police_report",
        "signed_request_letter",
        "old_passport_photocopy_if_available",
        "npc_birth_certificate_or_high_court_age_declaration",
        "state_of_origin_certificate",
        "express_post_envelope"
      ];
    case "change_of_data":
      return [
        "nin_slip",
        "old_passport_original",
        "old_passport_biodata_photocopy",
        "npc_birth_certificate_or_high_court_age_declaration",
        "state_of_origin_certificate",
        "express_post_envelope",
        "marriage_certificate",
        "spouse_consent",
        "spouse_passport",
        "court_affidavit",
        "newspaper_publication"
      ];
    case "correction":
      return [
        "nin_slip",
        "old_passport_original",
        "old_passport_biodata_photocopy",
        "npc_birth_certificate_or_high_court_age_declaration",
        "state_of_origin_certificate",
        "express_post_envelope",
        "court_affidavit",
        "newspaper_publication",
        "supporting_documentary_evidence"
      ];
  }
}
function contactlessBlockers(input) {
  const blockers = [];
  if (!input.isAdult) blockers.push("the applicant is under 18");
  if (input.route !== "renewal")
    blockers.push(
      `contactless is for renewal/reissue only (your route is ${ROUTE_LABELS[input.route].toLowerCase()})`
    );
  if (!input.expiringWithin6Months)
    blockers.push("the old passport is not expiring within 6 months");
  if (!input.hasAndroid)
    blockers.push("no Android device (the NIS Mobile app is Android only)");
  return blockers;
}
function triageRoute(input) {
  const notes = [];
  const checklistIds = baseChecklist(input.route);
  if (!input.isAdult) {
    checklistIds.push(
      "parental_consent_letter",
      "parent_citizenship_evidence",
      "minor_photo_1"
    );
    notes.push(
      "Minors apply in person with a parent/guardian. NIN is mandatory for children as well as adults."
    );
  }
  if (input.nameChanged) {
    notes.push(
      "Your name has changed since your last passport/NIN: bring the court affidavit and newspaper publication, and expect a change-of-data fee. Fix the name on your NIN first if the NIN still shows the old name."
    );
  }
  if (input.paymentDate) {
    const paid = new Date(input.paymentDate).getTime();
    if (!Number.isNaN(paid)) {
      const ageDays = (Date.now() - paid) / (1e3 * 60 * 60 * 24);
      if (ageDays > 365) {
        notes.push(
          "Payment warning: your NIS payment was made more than 12 months ago. Payment is valid for 1 year only, and NIS does not refund post-payment errors \u2014 you may need to pay again. Confirm with the mission before paying again."
        );
      }
    }
  }
  if (input.route === "renewal") {
    notes.push(
      "NIS service standard (secondary source): 21 days for renewal/reissue from successful enrolment. Ottawa reports an average of 4\u20136 weeks from biometric capture."
    );
  } else if (input.route === "fresh") {
    notes.push(
      "NIS service standard (secondary source): 42 days for a fresh passport from successful enrolment."
    );
  }
  notes.push(OTTAWA_LOCATION_NOTE);
  notes.push(
    "NIN is mandatory for all applicants. Your full name must match exactly across your passport and your NIN (Nigeria High Commission, Ottawa)."
  );
  if (input.passportHeldByCbsa) {
    return {
      route: input.route,
      isAdult: input.isAdult,
      channel: "in_person_only",
      hardStop: CBSA_HARD_STOP,
      checklistIds,
      notes: [CBSA_HARD_STOP, ...notes]
    };
  }
  const blockers = contactlessBlockers(input);
  if (blockers.length === 0) {
    notes.unshift(
      "You look eligible for contactless renewal via the NIS Mobile app (Android only). Confirm on the NIS portal \u2014 in-person biometrics in Ottawa remains available as an alternative."
    );
    return {
      route: input.route,
      isAdult: input.isAdult,
      channel: "contactless",
      checklistIds,
      notes
    };
  }
  notes.unshift(
    `Contactless renewal is not available because ${blockers.join("; ")}. In-person biometrics in Ottawa is required.`
  );
  return {
    route: input.route,
    isAdult: input.isAdult,
    channel: "in_person_only",
    checklistIds,
    notes
  };
}

// packages/checker/src/consistency.ts
function normalizeName(value) {
  return value.toLowerCase().replace(/['’`´-]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
}
function rawForm(value) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}
function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = cur;
  }
  return prev[n];
}
function isNin(doc) {
  return doc.toLowerCase().includes("nin");
}
function isBirthCert(doc) {
  return doc.toLowerCase().includes("birth");
}
function fixFor(a, b, nameChange = false) {
  if (nameChange) {
    return {
      fix: "affidavit",
      fixDetail: "This looks like a name change: get a court affidavit (and a newspaper publication for a change-of-data application) and apply under change-of-data. Do not apply until the NIN, birth certificate and passport all carry the new name."
    };
  }
  if (isNin(a) && isBirthCert(b) || isNin(b) && isBirthCert(a)) {
    return {
      fix: "nimc",
      fixDetail: "Fix the NIN via NIMC self-service so it matches the NPC birth certificate, then re-check. Do not apply for the passport until the NIN matches."
    };
  }
  if (isNin(a) || isNin(b)) {
    return {
      fix: "nis",
      fixDetail: "Fix the passport / application form (via NIS) so it matches the NIN. The full name on the passport must match the NIN exactly (Nigeria High Commission, Ottawa)."
    };
  }
  if (isBirthCert(a) || isBirthCert(b)) {
    return {
      fix: "nis",
      fixDetail: "Fix the passport / application form (via NIS) so it matches the birth certificate \u2014 and check the NIN matches the birth certificate too, fixing the NIN via NIMC self-service if it does not."
    };
  }
  return {
    fix: "check",
    fixDetail: "Check both documents against the originals and confirm which spelling or date is correct before applying."
  };
}
function dobFixFor(a, b) {
  if (isNin(a) && isBirthCert(b) || isNin(b) && isBirthCert(a)) {
    return {
      fix: "nimc",
      fixDetail: "Fix the date of birth on the NIN via NIMC self-service so it matches the NPC birth certificate, then re-check."
    };
  }
  if (isNin(a) || isNin(b)) {
    return {
      fix: "nis",
      fixDetail: "Fix the date of birth on the passport / application form (via NIS) so it matches the NIN and birth certificate."
    };
  }
  return {
    fix: "check",
    fixDetail: "Check both documents against the originals and confirm which date of birth is correct before applying."
  };
}
function tokens(value) {
  const n = normalizeName(value);
  return n ? n.split(" ") : [];
}
function comparePair(a, b) {
  const flags = [];
  const pair = [a.document, b.document];
  const push = (field, detail, fix) => {
    flags.push({ documents: pair, field, detail, fix: fix.fix, fixDetail: fix.fixDetail });
  };
  const dobA = (a.dateOfBirth || "").trim();
  const dobB = (b.dateOfBirth || "").trim();
  if (dobA && dobB && dobA !== dobB) {
    const fix = dobFixFor(a.document, b.document);
    push(
      "date_of_birth",
      `Date of birth differs: ${a.document} shows ${dobA}, ${b.document} shows ${dobB}.`,
      fix
    );
  }
  const surnameA = normalizeName(a.surname);
  const surnameB = normalizeName(b.surname);
  const givenA = tokens(a.givenNames);
  const givenB = tokens(b.givenNames);
  if (!surnameA || !surnameB) return flags;
  const surnameInGivenB = givenB.includes(surnameA);
  const surnameInGivenA = givenA.includes(surnameB);
  if (surnameA !== surnameB && surnameInGivenA && surnameInGivenB) {
    push(
      "name_order",
      `Surname and given names look swapped: ${a.document} lists surname "${a.surname}" and given names "${a.givenNames}", ${b.document} lists surname "${b.surname}" and given names "${b.givenNames}".`,
      fixFor(a.document, b.document)
    );
    return flags;
  }
  if (surnameA !== surnameB) {
    const aInitial = surnameA.length === 1 && surnameB.startsWith(surnameA);
    const bInitial = surnameB.length === 1 && surnameA.startsWith(surnameB);
    if (aInitial || bInitial) {
      push(
        "name",
        `Surname is an initial on one document and full on the other: "${a.surname}" (${a.document}) vs "${b.surname}" (${b.document}). Use the full name everywhere.`,
        fixFor(a.document, b.document)
      );
    } else if (levenshtein(surnameA, surnameB) === 1) {
      push(
        "spelling",
        `Surname differs by one character: "${a.surname}" (${a.document}) vs "${b.surname}" (${b.document}).`,
        fixFor(a.document, b.document)
      );
    } else {
      push(
        "name",
        `Surname differs entirely: "${a.surname}" (${a.document}) vs "${b.surname}" (${b.document}).`,
        fixFor(a.document, b.document, true)
      );
    }
  } else if (rawForm(a.surname) !== rawForm(b.surname)) {
    push(
      "name",
      `Surname matches after normalisation but is written differently: "${a.surname}" (${a.document}) vs "${b.surname}" (${b.document}). Hyphen, space and apostrophe variants can still block a passport \u2014 use one spelling everywhere.`,
      fixFor(a.document, b.document)
    );
  }
  if (givenA.length > 0 && givenB.length > 0) {
    if (normalizeName(a.givenNames) === normalizeName(b.givenNames) && rawForm(a.givenNames) !== rawForm(b.givenNames)) {
      push(
        "name",
        `Given names match after normalisation but are written differently: "${a.givenNames}" (${a.document}) vs "${b.givenNames}" (${b.document}). Hyphen, space and apostrophe variants can still block a passport \u2014 use one spelling everywhere.`,
        fixFor(a.document, b.document)
      );
    } else if (givenA.join(" ") !== givenB.join(" ")) {
      const sortedA = [...givenA].sort().join(" ");
      const sortedB = [...givenB].sort().join(" ");
      if (sortedA === sortedB) {
        push(
          "name_order",
          `Given names are in a different order: "${a.givenNames}" (${a.document}) vs "${b.givenNames}" (${b.document}).`,
          fixFor(a.document, b.document)
        );
      } else {
        const maxLen = Math.max(givenA.length, givenB.length);
        let flagged = false;
        for (let i = 0; i < maxLen; i++) {
          const ta = givenA[i];
          const tb = givenB[i];
          if (ta === void 0 || tb === void 0) {
            const extra = ta ?? tb;
            const owner = ta !== void 0 ? a.document : b.document;
            push(
              "middle_name",
              `A middle name appears on one document only: "${extra}" appears on ${owner} but not on ${owner === a.document ? b.document : a.document}.`,
              fixFor(a.document, b.document)
            );
            flagged = true;
            break;
          }
          if (ta === tb) continue;
          const initial = ta.length === 1 && tb.startsWith(ta) || tb.length === 1 && ta.startsWith(tb);
          if (initial) {
            push(
              "name",
              `A given name is an initial on one document and full on the other: "${ta}" (${a.document}) vs "${tb}" (${b.document}). Use the full name everywhere.`,
              fixFor(a.document, b.document)
            );
          } else if (levenshtein(ta, tb) === 1) {
            push(
              "spelling",
              `A given name differs by one character: "${ta}" (${a.document}) vs "${tb}" (${b.document}).`,
              fixFor(a.document, b.document)
            );
          } else if (i === 0) {
            push(
              "name",
              `First given name differs: "${ta}" (${a.document}) vs "${tb}" (${b.document}).`,
              fixFor(a.document, b.document)
            );
          } else {
            push(
              "middle_name",
              `Middle name differs: "${ta}" (${a.document}) vs "${tb}" (${b.document}).`,
              fixFor(a.document, b.document)
            );
          }
          flagged = true;
          break;
        }
        void flagged;
      }
    }
  }
  const midA = normalizeName(a.middleName ?? "");
  const midB = normalizeName(b.middleName ?? "");
  if (midA && !midB || !midA && midB) {
    const present = midA ? a.document : b.document;
    const absent = midA ? b.document : a.document;
    if (!flags.some((f) => f.field === "middle_name")) {
      push(
        "middle_name",
        `Middle name "${midA || midB}" appears on ${present} but not on ${absent}.`,
        fixFor(a.document, b.document)
      );
    }
  } else if (midA && midB && midA !== midB) {
    if (!flags.some((f) => f.field === "middle_name" || f.field === "spelling")) {
      const initial = midA.length === 1 && midB.startsWith(midA) || midB.length === 1 && midA.startsWith(midB);
      push(
        initial ? "name" : "middle_name",
        initial ? `Middle name is an initial on one document and full on the other: "${a.middleName}" (${a.document}) vs "${b.middleName}" (${b.document}). Use the full name everywhere.` : `Middle name differs: "${a.middleName}" (${a.document}) vs "${b.middleName}" (${b.document}).`,
        fixFor(a.document, b.document)
      );
    }
  }
  return flags;
}
function compareIdentities(docs) {
  const flags = [];
  for (let i = 0; i < docs.length; i++) {
    for (let j = i + 1; j < docs.length; j++) {
      flags.push(...comparePair(docs[i], docs[j]));
    }
  }
  return { consistent: flags.length === 0, flags };
}

// packages/checker/src/photo.ts
var PHOTO_DISCLAIMER = "Passing this check does not guarantee NIS acceptance \u2014 the NIS Test Photo Upload is the arbiter.";
var ILLINOIS_MESSAGE = "The photo check is unavailable for Illinois residents pending legal review (Illinois Biometric Privacy Act). Please use the NIS Test Photo Upload instead: " + NIS_TEST_PHOTO_URL;
var MAX_PHOTO_BYTES = 2 * 1024 * 1024;
function checkPhoto(geometry, isIllinoisResident) {
  if (isIllinoisResident) {
    return {
      verdict: "needs_retake",
      issues: [ILLINOIS_MESSAGE],
      testUploadUrl: NIS_TEST_PHOTO_URL
    };
  }
  const issues = [];
  let hardFail = false;
  let retake = false;
  if (geometry.width !== 600 || geometry.height !== 800) {
    issues.push(
      `Photo must be exactly 600\xD7800 px \u2014 yours is ${geometry.width}\xD7${geometry.height} px. The NIS portal requires exactly 600\xD7800.`
    );
    hardFail = true;
  }
  if (geometry.sizeBytes > MAX_PHOTO_BYTES) {
    issues.push(
      `Photo must be 2 MB or smaller \u2014 yours is ${(geometry.sizeBytes / (1024 * 1024)).toFixed(2)} MB.`
    );
    hardFail = true;
  }
  const mime = (geometry.mimeType || "").toLowerCase();
  if (mime !== "image/jpeg" && mime !== "image/jpg" && mime !== "image/png") {
    issues.push(
      `Photo must be JPEG or PNG \u2014 yours is ${geometry.mimeType || "an unknown format"}.`
    );
    hardFail = true;
  }
  if (geometry.headHeightPct === void 0) {
    issues.push(
      "Head height was not measured \u2014 enter the head height as a % of the image height (NIS rule: 50\u201369%)."
    );
    retake = true;
  } else if (geometry.headHeightPct < 50 || geometry.headHeightPct > 69) {
    issues.push(
      `Head height must be 50\u201369% of the image height \u2014 yours is ${geometry.headHeightPct}%.`
    );
    retake = true;
  }
  if (geometry.eyeLinePct === void 0) {
    issues.push(
      "Eye line was not measured \u2014 enter the eye line height from the bottom as a % of the image height (NIS rule: 56\u201369%)."
    );
    retake = true;
  } else if (geometry.eyeLinePct < 56 || geometry.eyeLinePct > 69) {
    issues.push(
      `Eye line must be 56\u201369% from the bottom of the image \u2014 yours is ${geometry.eyeLinePct}%.`
    );
    retake = true;
  }
  if (geometry.centred === false) {
    issues.push("Head must be centred in the frame.");
    retake = true;
  }
  if (geometry.glassesDetected) {
    issues.push("Glasses must be removed for the passport photo.");
    retake = true;
  }
  if (geometry.mouthOpenOrSmiling) {
    issues.push("Mouth must be closed with a neutral expression (no smiling).");
    retake = true;
  }
  if (geometry.hairCoveringEars) {
    issues.push("Hair must not cover the ears.");
    retake = true;
  }
  if (geometry.backgroundPlainWhite === false) {
    issues.push(
      "Background must be plain white or off-white. Do not use background-replacement editing \u2014 the NIS portal rejects it."
    );
    retake = true;
  }
  const verdict = issues.length === 0 ? "likely_pass" : hardFail ? "likely_fail" : retake ? "needs_retake" : "likely_fail";
  return { verdict, issues, testUploadUrl: NIS_TEST_PHOTO_URL };
}

// packages/checker/src/readiness.ts
function formatLastChecked(date = /* @__PURE__ */ new Date()) {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}
function scoreReadiness(input) {
  const { triage, consistency, photo } = input;
  const fixes = [];
  const cannotAttendInPerson = triage.notes.some(
    (n) => n.toLowerCase().includes("cannot attend in person")
  );
  if (triage.hardStop || cannotAttendInPerson) {
    fixes.push(
      triage.hardStop ?? "You cannot attend in person and contactless is not available for this application \u2014 this route cannot proceed as planned."
    );
    return {
      status: "not_eligible",
      score: 0,
      fixes,
      lastChecked: formatLastChecked(),
      checklist: buildChecklist(triage)
    };
  }
  let score = 100;
  for (const flag of consistency.flags) {
    fixes.push(
      `${flag.detail} Fix: ${flag.fixDetail}`
    );
  }
  score -= Math.min(consistency.flags.length * 15, 45);
  if (photo) {
    if (photo.verdict === "likely_fail") {
      score -= 25;
      for (const issue of photo.issues) fixes.push(`Photo: ${issue}`);
    } else if (photo.verdict === "needs_retake") {
      score -= 15;
      for (const issue of photo.issues) fixes.push(`Photo: ${issue}`);
    }
  }
  const total = Math.max(input.documentsTotal, 0);
  const ticked = Math.min(Math.max(input.documentsTicked, 0), total);
  if (total > 0 && ticked < total) {
    const missing = total - ticked;
    score -= Math.round(missing / total * 40);
    fixes.push(
      `${missing} of ${total} checklist document${missing === 1 ? "" : "s"} still unticked \u2014 gather the originals and photocopies before your appointment.`
    );
  }
  if (!input.feesDone) {
    fixes.push(
      "Fees not yet reviewed \u2014 check the fee estimate (step 4) so you pay the right amount on the NIS portal. NIS does not refund post-payment errors."
    );
  }
  score = Math.max(0, Math.min(100, score));
  let status;
  if (consistency.flags.length === 0 && score >= 90) {
    status = "ready";
  } else {
    status = "fix_first";
  }
  if (status === "ready") {
    fixes.unshift(
      "Nothing blocking found \u2014 but this is a readiness check only. NIS/NIMC decides."
    );
  }
  return {
    status,
    score,
    fixes,
    lastChecked: formatLastChecked(),
    checklist: buildChecklist(triage)
  };
}
function buildChecklist(triage) {
  const items = triage.checklistIds.map(
    (id) => CHECKLIST_LABELS[id] ?? id
  );
  items.push("Bring the original AND a photocopy of each document.");
  items.push(
    "Express Post envelope (pre-paid, self-addressed) for return of your passport."
  );
  items.push(
    'If applying in Canada/Ottawa: CAD $50 money order/bank draft payable to "Nigeria High Commission, Ottawa" (admin fee, non-refundable).'
  );
  return items;
}

// packages/rules/src/pii.ts
var NIN_PATTERN = /\d{11}/;
var PASSPORT_PATTERN = /[A-Za-z]\d{8}/;
var ID9_PATTERN = /\d{9}/;
function compact(value) {
  return value.replace(/[\s\-.]/g, "");
}
function findPiiLike(value) {
  if (!value) return [];
  const c = compact(value);
  const hits = [];
  if (NIN_PATTERN.test(c)) {
    hits.push({ kind: "nin_or_bvn_11_digits", redacted: "\u2022".repeat(11) });
  }
  if (PASSPORT_PATTERN.test(c)) {
    hits.push({ kind: "passport_number", redacted: "\u2022" + "\u2022".repeat(8) });
  }
  if (!NIN_PATTERN.test(c) && ID9_PATTERN.test(c)) {
    hits.push({ kind: "id_9_digits", redacted: "\u2022".repeat(9) });
  }
  return hits;
}
function assertNoPii(value, fieldLabel = "This field") {
  const hits = findPiiLike(value);
  if (hits.length === 0) return null;
  const kinds = [...new Set(hits.map((h) => h.kind))].join(", ");
  return new Error(
    `${fieldLabel} looks like it contains an identity number (${kinds}). For your privacy, never enter your full NIN, BVN, or passport number here. The checker only needs names and dates as they appear on your documents \u2014 not the numbers themselves.`
  );
}

// packages/rules/src/deadlines.ts
function daysUntil(date, today) {
  const [y1, m1, d1] = date.split("-").map(Number);
  const [y2, m2, d2] = today.split("-").map(Number);
  const a = Date.UTC(y1, m1 - 1, d1);
  const b = Date.UTC(y2, m2 - 1, d2);
  return Math.round((a - b) / 864e5);
}
function todayIso(d = /* @__PURE__ */ new Date()) {
  return d.toISOString().slice(0, 10);
}

// packages/rules/src/disclaimer.ts
var FULL_DISCLAIMER = [
  "This is an independent readiness and information tool. We are not a government body, a law firm, or an immigration adviser.",
  "Nothing here is legal or immigration advice, and nothing here guarantees approval, a fee, or a processing time.",
  "Immigration rules change frequently and individual circumstances vary. Always confirm current requirements with the official source linked beside each fact before you pay, travel, or advise a client.",
  "The consultant using this tool is the regulated adviser of record for their client. Please review every assessment before acting on it."
].join(" ");
var PASSPORT_DISCLAIMER = "This is an independent readiness check. We are not the Nigeria Immigration Service (NIS), the National Identity Management Commission (NIMC), the National Population Commission (NPC), or the Nigeria High Commission. We do not issue passports, NINs, or birth certificates, and we cannot guarantee approval or a processing time. Always confirm fees, documents and appointments on passport.immigration.gov.ng and nigeriahcottawa.ca before you pay or travel.";
var CHECK_PASS_LABEL = "Looks consistent \u2014 NIS/NIMC decides.";
var STALE_LABEL = "Stale \u2014 re-checking";
var REVERIFY_INTERVAL_DAYS = {
  fee: 7,
  processing_time: 14,
  document_list: 30,
  eligibility_criterion: 30,
  threshold: 30,
  form_edition: 30,
  appointment: 14,
  other: 30
};
function isStale(field, lastVerifiedAt) {
  const interval = REVERIFY_INTERVAL_DAYS[field] ?? 30;
  const last = lastVerifiedAt instanceof Date ? todayIso(lastVerifiedAt) : String(lastVerifiedAt).slice(0, 10);
  const ageDays = -daysUntil(last, todayIso());
  return ageDays > interval;
}
function verifiedStamp(lastVerifiedAt) {
  const d = new Date(lastVerifiedAt);
  return `Verified ${d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  })}`;
}

// build/wizard-ui.ts
var DOC_LABELS = [
  {
    id: "nin",
    label: "NIN slip",
    hint: "Names and dates as they appear on the NIN slip, not the NIN number."
  },
  {
    id: "passport",
    label: "Old passport",
    hint: "Names and dates as they appear on the old passport, not the passport number."
  },
  {
    id: "birth_certificate",
    label: "Birth certificate / attestation",
    hint: "Names and dates as they appear on the NPC birth certificate or attestation, not any certificate number."
  }
];
var MISSION_OPTIONS = [
  { destination: "UK", city: "London" },
  { destination: "US", city: "Washington DC" },
  { destination: "US", city: "New York" },
  { destination: "US", city: "Atlanta" },
  { destination: "CANADA", city: "Ottawa" }
];
var STEP_LABELS = ["Route", "Names & dates", "Photo", "Fees", "Result"];
function stamp(field, lastVerified) {
  return isStale(field, lastVerified) ? STALE_LABEL : verifiedStamp(lastVerified);
}
var EMPTY_DOC = (document2) => ({
  document: document2,
  surname: "",
  givenNames: "",
  middleName: "",
  dateOfBirth: ""
});
function createInitialState() {
  return {
    step: 1,
    route: "renewal",
    isAdult: true,
    expiringWithin6Months: true,
    hasAndroid: false,
    passportHeldByCbsa: false,
    nameChanged: false,
    paymentDate: "",
    cannotAttendInPerson: false,
    ticked: [],
    docs: [EMPTY_DOC("nin"), EMPTY_DOC("passport"), EMPTY_DOC("birth_certificate")],
    fieldErrors: {},
    consistencyChecked: false,
    illinoisAttested: false,
    fileMeta: null,
    headHeightPct: "",
    eyeLinePct: "",
    centred: true,
    glasses: false,
    mouthOpen: false,
    hairCoveringEars: false,
    backgroundPlain: true,
    photoChecked: false,
    mission: "CANADA|Ottawa",
    booklet: "32_page_5_year",
    feesDone: false
  };
}
function computeDerived(s) {
  const triage = triageRoute({
    route: s.route,
    isAdult: s.isAdult,
    expiringWithin6Months: s.expiringWithin6Months,
    hasAndroid: s.hasAndroid,
    passportHeldByCbsa: s.passportHeldByCbsa,
    nameChanged: s.nameChanged,
    paymentDate: s.paymentDate || void 0
  });
  let triageForResult = triage;
  if (s.cannotAttendInPerson && triage.channel === "in_person_only" && !triage.hardStop) {
    triageForResult = {
      ...triage,
      hardStop: "You cannot attend in person and contactless renewal is not available for this application, so this route cannot proceed as planned. Contact the mission about your options.",
      notes: [
        ...triage.notes,
        "You indicated you cannot attend in person, and contactless is not available for this application."
      ]
    };
  }
  const situationAnswered = s.hasAndroid || s.passportHeldByCbsa || s.nameChanged || s.cannotAttendInPerson || s.paymentDate !== "";
  const filled = s.docs.filter((d) => d.surname.trim() && d.givenNames.trim());
  const consistency = filled.length >= 2 ? compareIdentities(filled) : null;
  const photoGeometry = s.fileMeta ? {
    ...s.fileMeta,
    headHeightPct: s.headHeightPct === "" ? void 0 : Number(s.headHeightPct),
    eyeLinePct: s.eyeLinePct === "" ? void 0 : Number(s.eyeLinePct),
    centred: s.centred,
    glassesDetected: s.glasses,
    mouthOpenOrSmiling: s.mouthOpen,
    hairCoveringEars: s.hairCoveringEars,
    backgroundPlainWhite: s.backgroundPlain
  } : null;
  const photoResult = s.photoChecked && photoGeometry ? checkPhoto(photoGeometry, false) : null;
  const [dest, city] = s.mission.split("|");
  const fees = calculateFees({ route: s.route, booklet: s.booklet, destination: dest, city });
  const missionInfo = MISSIONS.find((m) => m.destination === dest && m.city === city);
  const readiness = scoreReadiness({
    triage: triageForResult,
    consistency: consistency ?? { consistent: true, flags: [] },
    photo: photoResult ?? void 0,
    feesDone: s.feesDone,
    documentsTicked: s.ticked.filter((id) => triage.checklistIds.includes(id)).length,
    documentsTotal: triage.checklistIds.length
  });
  const statusLabel = readiness.status === "ready" ? "Ready" : readiness.status === "fix_first" ? "Fix first" : "Not eligible";
  return {
    triage,
    triageForResult,
    situationAnswered,
    consistency,
    photoGeometry,
    photoResult,
    fees,
    missionInfo,
    dest,
    city,
    readiness,
    statusLabel
  };
}
function setDocField(s, docIndex, field, value) {
  const label = `${DOC_LABELS[docIndex].label} \u2014 ${field}`;
  const err = assertNoPii(value, label);
  const key = `${docIndex}:${field}`;
  if (err) {
    s.fieldErrors = { ...s.fieldErrors, [key]: err.message };
    return err.message;
  }
  const next = { ...s.fieldErrors };
  delete next[key];
  s.fieldErrors = next;
  s.docs = s.docs.map((d, i) => i === docIndex ? { ...d, [field]: value } : d);
  s.consistencyChecked = false;
  return null;
}

// build/main.ts
function esc(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function initWizard(root) {
  const s = createInitialState();
  let previewUrl = null;
  root.innerHTML = `
    <div class="page-head">
      <p class="lede">Check whether you are ready to apply for a Nigerian passport \u2014
        route, name and date-of-birth consistency, photo, fees and a
        printable checklist. Everything is computed in your browser and
        discarded when you leave. Your photo is never uploaded, and we
        never ask for full NIN, BVN or passport numbers.</p>
      <div class="callout">
        <strong>In-person biometrics are captured at the Nigeria High
          Commission, Ottawa \u2014 295 Metcalfe Street, Ottawa, ON K2P 1R9.</strong>
        <a href="${OTTAWA_HC_URL}">nigeriahcottawa.ca \u2014 passport services</a>
      </div>
    </div>
    <div class="stepper">
      <div class="bar"><span data-bar></span></div>
      <ol data-stepper></ol>
    </div>
    <div data-steps></div>`;
  const barEl = root.querySelector("[data-bar]");
  const stepperEl = root.querySelector("[data-stepper]");
  const stepsEl = root.querySelector("[data-steps]");
  function renderStepper() {
    barEl.style.width = `${s.step / STEP_LABELS.length * 100}%`;
    stepperEl.innerHTML = STEP_LABELS.map(
      (label, i) => `
      <li class="${s.step === i + 1 ? "current" : ""}">
        <button type="button" data-goto="${i + 1}" ${s.step === i + 1 ? 'aria-current="step"' : ""}>
          <b class="n">${i + 1}</b> <span class="lbl">${label}</span>
        </button>
      </li>`
    ).join("");
    stepperEl.querySelectorAll("[data-goto]").forEach((b) => {
      b.addEventListener("click", () => {
        s.step = Number(b.dataset.goto);
        render();
      });
    });
  }
  function routeCardHtml(d) {
    if (!d.situationAnswered) return "";
    const t = d.triage;
    return `
      <div class="route-card">
        <h4>Your route</h4>
        <p><strong>Channel: </strong>${t.channel === "contactless" ? "Contactless renewal may be available" : "In-person biometrics in Ottawa"}</p>
        ${t.hardStop ? `<div class="warn"><strong>Hard stop:</strong> ${esc(t.hardStop)}</div>` : ""}
        <ul class="notes">${t.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
        <p>Nigeria High Commission, Ottawa \u2014 295 Metcalfe St, Ottawa, ON
          K2P 1R9. Average 4\u20136 weeks from biometric capture.
          
          <a href="${OTTAWA_HC_URL}">nigeriahcottawa.ca \u2014 passport services</a></p>
      </div>`;
  }
  function renderStep1(d) {
    const t = d.triage;
    const routeCard = routeCardHtml(d);
    return `
    <section class="wiz">
      <h3>Step 1 \u2014 Your route</h3>
      <label class="fld">Application route
        <select data-f="route">
          <option value="fresh" ${s.route === "fresh" ? "selected" : ""}>Fresh (first passport)</option>
          <option value="renewal" ${s.route === "renewal" ? "selected" : ""}>Renewal / reissue</option>
          <option value="lost" ${s.route === "lost" ? "selected" : ""}>Lost passport replacement</option>
          <option value="change_of_data" ${s.route === "change_of_data" ? "selected" : ""}>Change of data (e.g. name change)</option>
          <option value="correction" ${s.route === "correction" ? "selected" : ""}>Correction of passport details</option>
        </select>
      </label>
      <p>Applicant age</p>
      <div class="radio-pills">
        <label class="pill"><input type="radio" name="applicant-age" data-f="adult" ${s.isAdult ? "checked" : ""}> <span>18 or older</span></label>
        <label class="pill"><input type="radio" name="applicant-age" data-f="minor" ${!s.isAdult ? "checked" : ""}> <span>Under 18 (minor)</span></label>
      </div>
      ${s.route === "renewal" ? `<label class="chk"><input type="checkbox" data-f="expiring" ${s.expiringWithin6Months ? "checked" : ""}> <span>My old passport expires within 6 months</span></label>` : ""}
      <label class="chk"><input type="checkbox" data-f="android" ${s.hasAndroid ? "checked" : ""}> <span>I have an Android device (contactless renewal uses the NIS Mobile app, Android only)</span></label>
      <label class="chk"><input type="checkbox" data-f="cbsa" ${s.passportHeldByCbsa ? "checked" : ""}> <span>My current passport is held by CBSA / Canadian immigration</span></label>
      <label class="chk"><input type="checkbox" data-f="nameChanged" ${s.nameChanged ? "checked" : ""}> <span>My name has changed since my last passport / NIN</span></label>
      <label class="chk"><input type="checkbox" data-f="cannotAttend" ${s.cannotAttendInPerson ? "checked" : ""}> <span>I cannot travel to Ottawa for in-person biometrics</span></label>
      <label class="fld">NIS payment date (if already paid)
        <input type="date" data-f="paymentDate" value="${esc(s.paymentDate)}">
      </label>
      <p>Payment is valid for 1 year only, and NIS does not refund
        post-payment errors. </p>
      <div data-routecard aria-live="polite">${routeCard}</div>
      <h4>Checklist \u2014 tick each document you have ready</h4>
      <div class="checklist">
        ${t.checklistIds.map(
      (id) => `
        <label class="chk"><input type="checkbox" data-tick="${esc(id)}" ${s.ticked.includes(id) ? "checked" : ""}> <span>${esc(CHECKLIST_LABELS[id] ?? id)}</span></label>`
    ).join("")}
      </div>
      <div class="wiz-nav">
        <span></span>
        <button type="button" class="btn" data-goto="2">Continue to names &amp; dates \u2192</button>
      </div>
    </section>`;
  }
  function bindStep1(container) {
    const q = (sel) => container.querySelector(sel);
    q('[data-f="route"]')?.addEventListener("change", (e) => {
      s.route = e.target.value;
      s.ticked = [];
      render();
    });
    q('[data-f="adult"]')?.addEventListener("change", () => {
      s.isAdult = true;
      refreshDynamic();
    });
    q('[data-f="minor"]')?.addEventListener("change", () => {
      s.isAdult = false;
      refreshDynamic();
    });
    const bindChk = (name, apply, rerender = false) => {
      q(`[data-f="${name}"]`)?.addEventListener("change", (e) => {
        apply(e.target.checked);
        if (rerender) render();
        else refreshDynamic();
      });
    };
    bindChk("expiring", (v) => s.expiringWithin6Months = v);
    bindChk("android", (v) => s.hasAndroid = v);
    bindChk("cbsa", (v) => s.passportHeldByCbsa = v);
    bindChk("nameChanged", (v) => s.nameChanged = v);
    bindChk("cannotAttend", (v) => s.cannotAttendInPerson = v);
    q('[data-f="paymentDate"]')?.addEventListener("change", (e) => {
      s.paymentDate = e.target.value;
      refreshDynamic();
    });
    container.querySelectorAll("[data-tick]").forEach((box) => {
      box.addEventListener("change", () => {
        const id = box.dataset.tick;
        s.ticked = s.ticked.includes(id) ? s.ticked.filter((x) => x !== id) : [...s.ticked, id];
      });
    });
  }
  function refreshDynamic() {
    if (s.step !== 1) return;
    const holder = stepsEl.querySelector("[data-routecard]");
    if (!holder) return;
    const d = computeDerived(s);
    const t = d.triage;
    holder.innerHTML = routeCardHtml(d);
    const list = stepsEl.querySelector(".wiz .checklist");
    if (list) {
      list.innerHTML = t.checklistIds.map(
        (id) => `
        <label class="chk"><input type="checkbox" data-tick="${esc(id)}" ${s.ticked.includes(id) ? "checked" : ""}> <span>${esc(CHECKLIST_LABELS[id] ?? id)}</span></label>`
      ).join("");
      list.querySelectorAll("[data-tick]").forEach((box) => {
        box.addEventListener("change", () => {
          const id = box.dataset.tick;
          s.ticked = s.ticked.includes(id) ? s.ticked.filter((x) => x !== id) : [...s.ticked, id];
        });
      });
    }
  }
  function consistencyResultHtml(d) {
    const c = d.consistency;
    if (!s.consistencyChecked || !c) return "";
    return c.consistent ? `<p><strong>${esc(CHECK_PASS_LABEL)}</strong> Your names and dates
           match across the documents you entered.</p>` : `<p><strong>Fix these first \u2014 a mismatch can block your
           passport.</strong> Your full name must match exactly
           across your passport and your NIN (Nigeria High
           Commission, Ottawa).</p>
         <ul class="notes">${c.flags.map(
      (f) => `<li><strong>${esc(f.documents.join(" vs "))} \u2014 ${esc(f.field)}:</strong> ${esc(f.detail)} <em>Fix: ${esc(f.fixDetail)}</em></li>`
    ).join("")}</ul>`;
  }
  function renderStep2(d) {
    const c = d.consistency;
    const result = consistencyResultHtml(d);
    return `
    <section class="wiz">
      <h3>Step 2 \u2014 Names &amp; dates as they appear on your documents</h3>
      <p>Type the names and dates <strong>as they appear on each
        document, not the numbers</strong>. We never ask for your full
        NIN, BVN or passport number \u2014 anything shaped like one is
        refused on the spot. Fill in at least two documents to compare.</p>
      <div class="doc-grid">
        ${DOC_LABELS.map(
      (doc, i) => `
        <div class="doc-card">
          <h4>${esc(doc.label)}</h4>
          <p>${esc(doc.hint)}</p>
          <label class="fld">Surname
            <input type="text" data-doc="${i}" data-field="surname" value="${esc(s.docs[i].surname)}" autocomplete="off">
          </label>
          ${s.fieldErrors[`${i}:surname`] ? `<p class="warn">${esc(s.fieldErrors[`${i}:surname`])}</p>` : ""}
          <label class="fld">Given names
            <input type="text" data-doc="${i}" data-field="givenNames" value="${esc(s.docs[i].givenNames)}" autocomplete="off">
          </label>
          ${s.fieldErrors[`${i}:givenNames`] ? `<p class="warn">${esc(s.fieldErrors[`${i}:givenNames`])}</p>` : ""}
          <label class="fld">Middle name (if shown separately)
            <input type="text" data-doc="${i}" data-field="middleName" value="${esc(s.docs[i].middleName ?? "")}" autocomplete="off">
          </label>
          ${s.fieldErrors[`${i}:middleName`] ? `<p class="warn">${esc(s.fieldErrors[`${i}:middleName`])}</p>` : ""}
          <label class="fld">Date of birth
            <input type="date" data-doc="${i}" data-field="dateOfBirth" value="${esc(s.docs[i].dateOfBirth)}">
          </label>
          ${s.fieldErrors[`${i}:dateOfBirth`] ? `<p class="warn">${esc(s.fieldErrors[`${i}:dateOfBirth`])}</p>` : ""}
        </div>`
    ).join("")}
      </div>
      <p><button type="button" class="btn ghost-btn" data-act="check-consistency" ${!c ? "disabled" : ""}>Check consistency</button></p>
      <div data-consistency-result aria-live="polite">${result}</div>
      <div class="wiz-nav">
        <button type="button" class="btn ghost-btn" data-goto="1">\u2190 Back</button>
        <button type="button" class="btn" data-goto="3">Continue to photo \u2192</button>
      </div>
    </section>`;
  }
  function bindStep2(container) {
    container.querySelectorAll("input[data-doc]").forEach((input) => {
      input.addEventListener("input", () => {
        const i = Number(input.dataset.doc);
        const field = input.dataset.field;
        const err = setDocField(s, i, field, input.value);
        if (err) {
          input.value = s.docs[i][field] ?? "";
        }
        refreshStep2(container);
      });
    });
    container.querySelector('[data-act="check-consistency"]')?.addEventListener("click", () => {
      s.consistencyChecked = true;
      refreshStep2(container);
    });
  }
  function refreshStep2(container) {
    const d = computeDerived(s);
    const holder = container.querySelector("[data-consistency-result]");
    if (holder) holder.innerHTML = consistencyResultHtml(d);
    const btn = container.querySelector('[data-act="check-consistency"]');
    if (btn) btn.disabled = !d.consistency;
    container.querySelectorAll("input[data-doc]").forEach((input) => {
      const key = `${input.dataset.doc}:${input.dataset.field}`;
      const card = input.closest(".doc-card");
      if (!card) return;
      let slot = card.querySelector(`[data-err="${key}"]`);
      const msg = s.fieldErrors[key];
      if (msg && !slot) {
        slot = document.createElement("p");
        slot.className = "warn";
        slot.dataset.err = key;
        input.closest("label")?.after(slot);
      }
      if (slot) {
        slot.textContent = msg ?? "";
        slot.style.display = msg ? "" : "none";
      }
    });
  }
  function renderStep3(d) {
    const fm = s.fileMeta;
    const pr = d.photoResult;
    const photoUi = !s.illinoisAttested ? `<div class="warn">${esc(ILLINOIS_MESSAGE)}</div>` : `
      <label class="photo-drop">
        <span>Drop your photo here, or click to choose</span>
        <span class="fineprint">JPEG/PNG \xB7 read on this device only \u2014 never uploaded</span>
        <input type="file" data-f="photoFile" accept="image/jpeg,image/png">
      </label>
      ${previewUrl ? `<p><img src="${previewUrl}" alt="Your passport photo preview (on-device only, never uploaded)" style="max-width:300px;height:auto"></p>` : ""}
      ${fm ? `<p>Measured on your device: ${fm.width}\xD7${fm.height} px, ${(fm.sizeBytes / (1024 * 1024)).toFixed(2)} MB, ${esc(fm.mimeType)}.</p>` : ""}
      <label class="fld">Head height \u2014 % of image height (NIS rule: 50\u201369%)
        <input type="number" min="0" max="100" data-f="headHeightPct" value="${esc(s.headHeightPct)}" placeholder="e.g. 60">
      </label>
      <p class="fineprint">Measure from the top of the head (including hair) to the chin,
        as a share of the full image height. If you are unsure, use
        the NIS Test Photo Upload below \u2014 it measures for you.</p>
      <label class="fld">Eye line \u2014 height from the bottom, % of image height (NIS rule: 56\u201369%)
        <input type="number" min="0" max="100" data-f="eyeLinePct" value="${esc(s.eyeLinePct)}" placeholder="e.g. 62">
      </label>
      <p class="fineprint">Measure from the bottom of the image up to the line through
        the centre of the eyes, as a share of the full image height.</p>
      <div class="photo-checks">
        <label class="chk"><input type="checkbox" data-f="centred" ${s.centred ? "checked" : ""}> <span>Head is centred in the frame</span></label>
        <label class="chk"><input type="checkbox" data-f="glasses" ${s.glasses ? "checked" : ""}> <span>Wearing glasses</span></label>
        <label class="chk"><input type="checkbox" data-f="mouthOpen" ${s.mouthOpen ? "checked" : ""}> <span>Mouth open or smiling</span></label>
        <label class="chk"><input type="checkbox" data-f="hairCoveringEars" ${s.hairCoveringEars ? "checked" : ""}> <span>Hair covering the ears</span></label>
        <label class="chk"><input type="checkbox" data-f="backgroundPlain" ${s.backgroundPlain ? "checked" : ""}> <span>Plain white / off-white background</span></label>
      </div>
      <p><button type="button" class="btn" data-act="check-photo" ${!d.photoGeometry ? "disabled" : ""}>Check my photo</button></p>
      <div data-photo-result aria-live="polite">${s.photoChecked && pr ? `<p><strong>Verdict: ${pr.verdict === "likely_pass" ? "Likely to pass" : pr.verdict === "likely_fail" ? "Likely to fail" : "Needs a retake"}</strong></p>
             ${pr.issues.length > 0 ? `<ul class="notes">${pr.issues.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}
             <p class="fineprint">${esc(PHOTO_DISCLAIMER)}</p>
             <p><a href="${esc(pr.testUploadUrl)}">NIS Test Photo Upload (passport.immigration.gov.ng/image-compliance)</a></p>` : ""}</div>`;
    return `
    <section class="wiz">
      <h3>Step 3 \u2014 Photo pre-check (on your device only)</h3>
      <p>Your photo file is <strong>never sent anywhere</strong>. It is
        read in your browser to measure it, and the measurements are
        checked against the NIS portal spec: exactly 600\xD7800 px, max
        2 MB, JPEG/PNG, plain white/off-white background, head height
        50\u201369% of image height, eye line 56\u201369% from the bottom, no
        glasses, mouth closed, hair not covering the ears. No
        background-replacement editing \u2014 the portal rejects it.</p>
      <label class="chk"><input type="checkbox" data-f="illinois" ${s.illinoisAttested ? "checked" : ""}> <span>I confirm I am not a resident of Illinois, USA</span></label>
      ${photoUi}
      <div class="wiz-nav">
        <button type="button" class="btn ghost-btn" data-goto="2">\u2190 Back</button>
        <button type="button" class="btn" data-goto="4">Continue to fees \u2192</button>
      </div>
    </section>`;
  }
  function bindStep3(container) {
    container.querySelector('[data-f="illinois"]')?.addEventListener("change", (e) => {
      s.illinoisAttested = e.target.checked;
      render();
    });
    const fileInput = container.querySelector('[data-f="photoFile"]');
    const loadPhotoFile = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result);
        previewUrl = url;
        const img = new Image();
        img.onload = () => {
          s.fileMeta = {
            width: img.naturalWidth,
            height: img.naturalHeight,
            sizeBytes: file.size,
            mimeType: file.type
          };
          s.photoChecked = false;
          render();
        };
        img.src = url;
      };
      reader.readAsDataURL(file);
    };
    fileInput?.addEventListener("change", () => loadPhotoFile(fileInput.files?.[0]));
    const dropZone = container.querySelector(".photo-drop");
    dropZone?.addEventListener("dragover", (e) => e.preventDefault());
    dropZone?.addEventListener("drop", (e) => {
      e.preventDefault();
      loadPhotoFile(e.dataTransfer?.files?.[0]);
    });
    const bindPct = (name, apply) => {
      container.querySelector(`[data-f="${name}"]`)?.addEventListener("input", (e) => {
        apply(e.target.value);
        s.photoChecked = false;
        refreshPhotoResult(container);
      });
    };
    bindPct("headHeightPct", (v) => s.headHeightPct = v);
    bindPct("eyeLinePct", (v) => s.eyeLinePct = v);
    const bindChk = (name, apply) => {
      container.querySelector(`[data-f="${name}"]`)?.addEventListener("change", (e) => {
        apply(e.target.checked);
        refreshPhotoResult(container);
      });
    };
    bindChk("centred", (v) => s.centred = v);
    bindChk("glasses", (v) => s.glasses = v);
    bindChk("mouthOpen", (v) => s.mouthOpen = v);
    bindChk("hairCoveringEars", (v) => s.hairCoveringEars = v);
    bindChk("backgroundPlain", (v) => s.backgroundPlain = v);
    container.querySelector('[data-act="check-photo"]')?.addEventListener("click", () => {
      s.photoChecked = true;
      refreshPhotoResult(container);
    });
  }
  function refreshPhotoResult(container) {
    const d = computeDerived(s);
    const holder = container.querySelector("[data-photo-result]");
    if (!holder) return;
    const pr = d.photoResult;
    holder.innerHTML = s.photoChecked && pr ? `<p><strong>Verdict: ${pr.verdict === "likely_pass" ? "Likely to pass" : pr.verdict === "likely_fail" ? "Likely to fail" : "Needs a retake"}</strong></p>
           ${pr.issues.length > 0 ? `<ul class="notes">${pr.issues.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}
           <p class="fineprint">${esc(PHOTO_DISCLAIMER)}</p>
           <p><a href="${esc(pr.testUploadUrl)}">NIS Test Photo Upload (passport.immigration.gov.ng/image-compliance)</a></p>` : "";
    const btn = container.querySelector('[data-act="check-photo"]');
    if (btn) btn.disabled = !d.photoGeometry;
  }
  function renderStep4(d) {
    const fees = d.fees;
    const mi = d.missionInfo;
    return `
    <section class="wiz">
      <h3>Step 4 \u2014 Fees</h3>
      <p>Fees below are from the NIS fee notice of 28 Aug 2025 (effective
        1 Sept 2025) and the missions' published pages.
        </p>
      <label class="fld">Mission
        <select data-f="mission">
          ${MISSION_OPTIONS.map(
      (m) => `
          <option value="${m.destination}|${m.city}" ${s.mission === `${m.destination}|${m.city}` ? "selected" : ""}>${m.city}, ${m.destination === "UK" ? "UK" : m.destination === "US" ? "USA" : "Canada"}</option>`
    ).join("")}
        </select>
      </label>
      <label class="fld">Booklet
        <select data-f="booklet">
          <option value="32_page_5_year" ${s.booklet === "32_page_5_year" ? "selected" : ""}>32-page, 5-year \u2014 US$150</option>
          <option value="64_page_10_year" ${s.booklet === "64_page_10_year" ? "selected" : ""}>64-page, 10-year \u2014 US$230 (18+ only)</option>
        </select>
      </label>
      <p class="fineprint">The 64-page/5-year price is not published in the NIS fee notice,
        so it is not offered here.</p>
      <div data-fee-table aria-live="polite">${feeTableHtml(d)}</div>
      <p><button type="button" class="btn" data-act="fees-done">I have reviewed the fees \u2014 see my result \u2192</button></p>
      <p class="sources">Sources: ${fees.sources.map(
      (src, i) => `${i > 0 ? "; " : ""}<a href="${esc(src.url)}">${esc(src.label)}</a>`
    ).join("")}</p>
      <div class="wiz-nav">
        <button type="button" class="btn ghost-btn" data-goto="3">\u2190 Back</button>
        <span></span>
      </div>
    </section>`;
  }
  function feeTableHtml(d) {
    const fees = d.fees;
    const mi = d.missionInfo;
    return `
      <div class="fee-table">
        <table>
          <thead><tr><th>Fee</th><th>Amount</th><th>Note</th></tr></thead>
          <tbody>
            ${fees.lines.map(
      (line) => `
            <tr>
              <td>${esc(line.label)}</td>
              <td>${line.amount == null ? `<span class="fee-unverified">Not verified</span>` : `${esc(line.currency)} ${line.amount}`}${line.conflict ? ` <span class="fee-conflict">Reported figure \u2014 conflicts across missions</span>` : ""}</td>
              <td>${esc(line.note ?? "")}</td>
            </tr>`
    ).join("")}
          </tbody>
        </table>
      </div>
      <p><strong>${esc(fees.fxWarning)}</strong></p>
      ${mi?.adminFeeNote ? `<p><strong>Admin fee note (${esc(d.city)}):</strong> ${esc(mi.adminFeeNote)}
               ${mi.verification === "conflict" ? "This figure conflicts across sources \u2014 verify with the mission before quoting it." : ""}</p>` : ""}
      ${d.dest === "CANADA" ? `<p>Same-day service (CAD $200) is currently unavailable. Lost
              passport: CAD $400 in addition to the admin fee. Change of
              data: marriage CAD $150 including admin; other changes CAD $200
              including admin.</p>` : ""}`;
  }
  function bindStep4(container) {
    container.querySelector('[data-f="mission"]')?.addEventListener("change", (e) => {
      s.mission = e.target.value;
      const holder = container.querySelector("[data-fee-table]");
      if (holder) holder.innerHTML = feeTableHtml(computeDerived(s));
      const src = container.querySelector(".sources");
      if (src) {
        const d = computeDerived(s);
        src.innerHTML = `Sources: ${d.fees.sources.map(
          (x, i) => `${i > 0 ? "; " : ""}<a href="${esc(x.url)}">${esc(x.label)}</a>`
        ).join("")}`;
      }
    });
    container.querySelector('[data-f="booklet"]')?.addEventListener("change", (e) => {
      s.booklet = e.target.value;
      const holder = container.querySelector("[data-fee-table]");
      if (holder) holder.innerHTML = feeTableHtml(computeDerived(s));
    });
    container.querySelector('[data-act="fees-done"]')?.addEventListener("click", () => {
      s.feesDone = true;
      s.step = 5;
      render();
    });
  }
  function renderStep5(d) {
    const r = d.readiness;
    return `
    <section class="wiz">
      <h3>Step 5 \u2014 Your readiness result</h3>
      <div class="result" aria-live="polite">
        <div class="ring">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle class="ring-bg" cx="60" cy="60" r="54"></circle>
            <circle class="ring-fg" cx="60" cy="60" r="54" pathLength="100"
              stroke-dasharray="${r.score} 100" transform="rotate(-90 60 60)"></circle>
          </svg>
          <span class="score-num">${r.score}</span>
          <span class="score-of">/ 100</span>
        </div>
        <div>
          <span class="status-pill ${r.status === "ready" ? "pill-ready" : "pill-fix"}">${esc(d.statusLabel)}</span>
          <p class="fineprint">Last checked ${esc(r.lastChecked)}</p>
          ${r.status === "ready" ? `<p>${esc(CHECK_PASS_LABEL)}</p>` : ""}
          <h4>What to fix, in order</h4>
          ${r.fixes.length === 0 ? `<p>Nothing blocking found.</p>` : `<ol>${r.fixes.map((f) => `<li>${esc(f)}</li>`).join("")}</ol>`}
        </div>
      </div>
      <h4>Printable checklist</h4>
      <ul class="notes">${r.checklist.map((item) => item === CHECKLIST_LABELS.nin_slip ? `<li>${esc(item)} — <a href="/update/">Get your NIN slip</a></li>` : `<li>${esc(item)}</li>`).join("")}</ul>
      <p><button type="button" class="btn ghost-btn" data-act="print">Print checklist</button></p>
      <h4>Sources</h4>
      <ul class="notes">
        <li><a href="${NIS_PORTAL_URL}">NIS passport portal \u2014 passport.immigration.gov.ng</a></li>
        <li><a href="${NIS_TEST_PHOTO_URL}">NIS Test Photo Upload</a></li>
        <li><a href="${NIS_TRACK_URL}">NIS passport tracking \u2014 track.immigration.gov.ng</a></li>
        <li><a href="${OTTAWA_HC_URL}">Nigeria High Commission, Ottawa \u2014 passport services</a></li>
      </ul>
      <div class="callout">${esc(PASSPORT_DISCLAIMER)}</div>
      <div class="wiz-nav">
        <span></span>
        <button type="button" class="btn ghost-btn" data-goto="1">Start again</button>
      </div>
    </section>`;
  }
  function bindStep5(container) {
    container.querySelector('[data-act="print"]')?.addEventListener("click", () => {
      window.print();
    });
  }
  function render() {
    renderStepper();
    const d = computeDerived(s);
    stepsEl.innerHTML = s.step === 1 ? renderStep1(d) : s.step === 2 ? renderStep2(d) : s.step === 3 ? renderStep3(d) : s.step === 4 ? renderStep4(d) : renderStep5(d);
    if (s.step === 1) bindStep1(stepsEl);
    if (s.step === 2) bindStep2(stepsEl);
    if (s.step === 3) bindStep3(stepsEl);
    if (s.step === 4) bindStep4(stepsEl);
    if (s.step === 5) bindStep5(stepsEl);
    stepsEl.querySelectorAll("[data-goto]").forEach((b) => {
      b.addEventListener("click", () => {
        s.step = Number(b.dataset.goto);
        render();
      });
    });
  }
  render();
}
if (typeof document !== "undefined") {
  const boot = () => {
    const root = document.getElementById("checker-wizard");
    if (root) initWizard(root);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
}
export {
  DOC_LABELS,
  MISSION_OPTIONS,
  STEP_LABELS,
  assertNoPii,
  calculateFees,
  checkPhoto,
  compareIdentities,
  computeDerived,
  createInitialState,
  scoreReadiness,
  setDocField,
  stamp,
  triageRoute
};
