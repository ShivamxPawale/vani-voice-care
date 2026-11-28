// Simple Devanagari -> Roman transliteration for display (e.g. "सुनीता" -> "Sunita").
const V: Record<string, string> = { अ: "a", आ: "aa", इ: "i", ई: "i", उ: "u", ऊ: "oo", ऋ: "ri", ए: "e", ऐ: "ai", ओ: "o", औ: "au" };
const M: Record<string, string> = { "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "oo", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o" };
const C: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "n", च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "n", ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n",
  त: "t", थ: "th", द: "d", ध: "dh", न: "n", प: "p", फ: "ph", ब: "b", भ: "bh", म: "m", य: "y", र: "r", ल: "l", व: "v",
  श: "sh", ष: "sh", स: "s", ह: "h", क़: "q", ख़: "kh", ग़: "gh", ज़: "z", ड़: "r", ढ़: "rh", फ़: "f",
};
const DIGITS = "०१२३४५६७८९";

export function toRoman(text: string): string {
  const s = text.normalize("NFC");
  let out = "";
  for (let i = 0; i < s.length; i++) {
    let ch = s[i]!;
    if (s[i + 1] === "\u093C") { ch += "\u093C"; i++; } // nukta
    const next = s[i + 1] ?? "";
    if (C[ch] !== undefined) {
      out += C[ch];
      if (M[next] !== undefined) { out += M[next]; i++; }
      else if (next === "्") i++;
      else {
        // drop the inherent 'a' at word end (Hindi schwa deletion)
        const after = s[i + 1] ?? "";
        const wordEnd = !after || /[\s,.।!?]/.test(after) || after === "ं" || after === "ँ";
        if (!wordEnd || after === "ं" || after === "ँ") out += "a";
      }
    } else if (V[ch] !== undefined) out += V[ch];
    else if (ch === "ं" || ch === "ँ") out += "n";
    else if (ch === "ः") out += "h";
    else if (ch === "।") out += ".";
    else if (DIGITS.includes(ch)) out += String(DIGITS.indexOf(ch));
    else out += ch;
  }
  return out.replace(/(^|\s)(\S)/g, (_m, a: string, b: string) => a + b.toUpperCase()).replace(/^./, (c) => c.toUpperCase());
}
