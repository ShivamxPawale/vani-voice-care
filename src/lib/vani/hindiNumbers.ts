// Hindi / Hinglish number normalizer: "ek sau chalees" -> "140", "aathva" -> "8", "१४०" -> "140".

const UNITS: Record<string, number> = {
  zero: 0, shunya: 0, शून्य: 0,
  ek: 1, एक: 1, do: 2, दो: 2, teen: 3, tin: 3, तीन: 3, char: 4, chaar: 4, चार: 4,
  paanch: 5, panch: 5, पांच: 5, पाँच: 5, chhe: 6, chhah: 6, che: 6, छह: 6, छः: 6, छे: 6,
  saat: 7, sat: 7, सात: 7, aath: 8, ath: 8, आठ: 8, nau: 9, नौ: 9, das: 10, दस: 10,
  gyarah: 11, ग्यारह: 11, barah: 12, baarah: 12, बारह: 12, terah: 13, तेरह: 13,
  chaudah: 14, चौदह: 14, pandrah: 15, पंद्रह: 15, solah: 16, सोलह: 16,
  satrah: 17, सत्रह: 17, atharah: 18, अठारह: 18, unnis: 19, उन्नीस: 19,
  bees: 20, bis: 20, बीस: 20, chaubees: 24, चौबीस: 24, chhabbis: 26, छब्बीस: 26, pachchis: 25, pachis: 25, पच्चीस: 25,
  tees: 30, tis: 30, तीस: 30, paintees: 35, पैंतीस: 35,
  chalees: 40, chalis: 40, chaalis: 40, चालीस: 40, paintalis: 45, पैंतालीस: 45,
  pachaas: 50, pachas: 50, पचास: 50, pachpan: 55, पचपन: 55, chhappan: 56, छप्पन: 56, athavan: 58, atthavan: 58, अट्ठावन: 58,
  saath: 60, साठ: 60, painsath: 65, पैंसठ: 65,
  sattar: 70, सत्तर: 70, pachattar: 75, पचहत्तर: 75,
  assi: 80, अस्सी: 80, pachasi: 85, पचासी: 85,
  nabbe: 90, नब्बे: 90, पंचानवे: 95,
};

const MULTIPLIERS: Record<string, number> = { sau: 100, सौ: 100, hundred: 100 };

const ORDINALS: Record<string, number> = {
  pehla: 1, pahla: 1, पहला: 1, पहले: 1, doosra: 2, dusra: 2, दूसरा: 2, teesra: 3, tisra: 3, तीसरा: 3,
  chautha: 4, चौथा: 4, paanchva: 5, panchva: 5, pachva: 5, पांचवां: 5, पाँचवाँ: 5, पांचवा: 5,
  chhatha: 6, chhata: 6, छठा: 6, saatva: 7, satva: 7, सातवां: 7, सातवा: 7,
  aathva: 8, athva: 8, aathvan: 8, aathvaan: 8, आठवां: 8, आठवा: 8, आठवाँ: 8,
  nauva: 9, nauvan: 9, नौवां: 9, नौवा: 9,
};

const DEV_DIGITS = "०१२३४५६७८९";

export function devanagariDigitsToAscii(s: string): string {
  return s.replace(/[०-९]/g, (d) => String(DEV_DIGITS.indexOf(d)));
}

function wordValue(w: string): number | undefined {
  return UNITS[w];
}

/** Replace spelled-out Hindi numbers and ordinals in text with digits. */
export function normalizeNumbers(input: string): string {
  const text = devanagariDigitsToAscii(input);
  const tokens = text.split(/(\s+)/);
  const out: string[] = [];
  let acc: number | null = null;
  let pendingSpace = "";

  const flush = () => {
    if (acc !== null) {
      out.push(String(acc));
      acc = null;
    }
  };

  for (const tok of tokens) {
    if (/^\s+$/.test(tok)) {
      pendingSpace = tok;
      continue;
    }
    const lower = tok.toLowerCase();
    const bare = lower.replace(/[.,!?।]+$/, "");
    const trail = lower.slice(bare.length);
    const ord = ORDINALS[bare];
    const unit = wordValue(bare);
    const mult = MULTIPLIERS[bare];

    if (ord !== undefined && acc === null) {
      if (out.length) out.push(pendingSpace);
      out.push(String(ord) + trail);
    } else if (unit !== undefined) {
      if (acc === null) {
        if (out.length) out.push(pendingSpace);
        acc = unit;
      } else if (acc >= 100 && acc % 100 === 0) {
        acc += unit;
      } else {
        flush();
        out.push(pendingSpace);
        acc = unit;
      }
      if (trail) {
        flush();
        out.push(trail);
      }
    } else if (mult !== undefined) {
      if (acc === null) {
        if (out.length) out.push(pendingSpace);
        acc = mult;
      } else acc *= mult;
      if (trail) {
        flush();
        out.push(trail);
      }
    } else {
      flush();
      if (out.length) out.push(pendingSpace);
      out.push(tok);
    }
    pendingSpace = "";
  }
  flush();
  return out.join("");
}

const HI_ORDINAL_OUT = ["", "पहला", "दूसरा", "तीसरा", "चौथा", "पांचवां", "छठा", "सातवां", "आठवां", "नौवां"];
export function hindiOrdinal(n: number): string {
  return HI_ORDINAL_OUT[n] ?? `${n}वां`;
}
