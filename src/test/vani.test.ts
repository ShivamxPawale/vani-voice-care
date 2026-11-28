import { describe, expect, it } from "vitest";

import { mergeForm, missingRequired } from "@/lib/vani/form";
import { normalizeNumbers } from "@/lib/vani/hindiNumbers";
import { parseUtterance } from "@/lib/vani/parser";
import { guard } from "@/lib/vani/plausibility";
import { checkDanger } from "@/lib/vani/rules";
import { emptyForm } from "@/lib/vani/types";

const formFrom = (t: string) => mergeForm(emptyForm(), parseUtterance(t)).form;

describe("Hindi numbers", () => {
  it("ek sau chalees -> 140, aathva -> 8", () => {
    expect(normalizeNumbers("ek sau chalees")).toBe("140");
    expect(normalizeNumbers("aathva mahina")).toBe("8 mahina");
  });
});

describe("parser", () => {
  it("parses the demo narration", () => {
    const f = formFrom("Sunita, aathva mahina, BP 140/90, pair mein soojan hai, iron ki goli di");
    expect(f.name).toBe("Sunita");
    expect(f.pregnancy_month).toBe(8);
    expect([f.bp_systolic, f.bp_diastolic]).toEqual([140, 90]);
    expect(f.symptoms).toContain("swelling");
    expect(f.iron_tablets_given).toBe(true);
  });
});

describe("danger rules", () => {
  it("high BP alone does not flag; with swelling it does", () => {
    expect(checkDanger(formFrom("BP 150/95"))).toHaveLength(0);
    expect(checkDanger(formFrom("BP 120/90 aur soojan hai")).map((r) => r.id)).toEqual(["high_bp_swelling"]);
  });
  it("bleeding and no fetal movement flag", () => {
    expect(checkDanger(formFrom("khoon aa raha hai")).map((r) => r.id)).toContain("heavy_bleeding");
    expect(checkDanger(formFrom("bachcha nahi hil raha")).map((r) => r.id)).toContain("no_fetal_movement");
  });
});

describe("plausibility", () => {
  it("rejects BP above 250 and weight under 30", () => {
    expect(guard({ bp_systolic: 300, bp_diastolic: 90 }).rejected).toHaveLength(1);
    expect(guard({ weight_kg: 25 }).accepted.weight_kg).toBeUndefined();
  });
});

describe("checklist", () => {
  it("lists missing weight, household illness and TT", () => {
    expect(missingRequired(emptyForm())).toEqual(["weight_kg", "household_illness", "tt_vaccine_status"]);
  });
});

describe("checklist answers", () => {
  it("a TT answer is not stored as household illness", () => {
    const ex = parseUtterance("TT dusra lag gaya", "household_illness");
    expect(ex.household_illness).toBeUndefined();
    expect(ex.tt_vaccine_status).toBe("TT2 given");
  });
});

describe("BP heard as baat", () => {
  it("140 बात 90 -> 140/90", () => {
    for (const t of ["BP 140 बात 90", "140 baat 90", "बीपी 140 बाट 90"]) {
      const f = formFrom(t);
      expect([f.bp_systolic, f.bp_diastolic]).toEqual([140, 90]);
    }
  });
});

describe("yes / no in Hindi script", () => {
  it("recognises हाँ, हां। and नहीं", async () => {
    const { isYes, isNo } = await import("@/lib/vani/parser");
    expect(isYes("हाँ")).toBe(true);
    expect(isYes("हां।")).toBe(true);
    expect(isYes("Yes.")).toBe(true);
    expect(isNo("नहीं")).toBe(true);
    expect(isNo("नहीं BP 130/90")).toBe(true);
    expect(isYes("हाथ")).toBe(false);
  });
});

describe("supervisor shows English letters", () => {
  it("transliterates Hindi names and notes", async () => {
    const { toRoman } = await import("@/lib/vani/translit");
    expect(toRoman("सुनीता")).toBe("Sunita");
    expect(toRoman("Saas ko bukhar")).toBe("Saas Ko Bukhar");
    expect(toRoman("सास को बुखार")).toBe("Sas Ko Bukhar");
  });
});
