import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

function loadCopy() {
  const window = {};
  const context = vm.createContext({ window });
  for (const file of ["projects.js", "i18n.js", "student-copy.js", "cv-copy.js"]) {
    vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: file });
  }
  return window.PORTFOLIO_I18N;
}

test("the public summary presents AI ethics and policy as a developing research direction", () => {
  const copy = loadCopy();

  assert.match(copy.en.site.aboutParagraphTwo, /AI ethics and (?:technology )?policy/i);
  assert.match(copy.en.site.aboutParagraphTwo, /autonomy|transparency|accountab/i);
  assert.match(copy.zh.site.aboutParagraphTwo, /AI 伦理|人工智能伦理/);
  assert.match(copy.zh.site.aboutParagraphTwo, /政策/);
  assert.match(copy.ja.site.aboutParagraphTwo, /AI倫理/);
  assert.match(copy.ja.site.aboutParagraphTwo, /政策/);
});

test("the CV describes a proposed study of how readers interpret AI-use disclosures in Japanese essays", () => {
  const copy = loadCopy();
  const concepts = {
    en: [/proposed research/i, /readers in Japan/i, /AI.use disclosures/i, /writing records/i, /credibility/i],
    zh: [/研究/, /日本/, /AI/, /写作记录|写作过程记录/, /信任|可信度/],
    ja: [/研究/, /日本/, /AI/, /執筆記録|執筆過程の記録|作成記録/, /信頼/],
  };

  for (const [language, terms] of Object.entries(concepts)) {
    for (const term of terms) {
      assert.match(copy[language].site.resumeProfileTwo, term, language);
    }
  }
});

test("static metadata identifies the same research direction", () => {
  const html = fs.readFileSync("index.html", "utf8");
  assert.match(html, /AI ethics and technology policy/i);
  assert.match(html, /Human.AI Interaction/i);
});
