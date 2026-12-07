import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { loadPortfolio } from "../scripts/load-portfolio.mjs";

const recordValues = {
  en: ["Motel manager", "Jora", "Not found", "Not contacted"],
  zh: ["汽车旅馆经理", "Jora", "未找到", "未联系"],
  ja: ["モーテル支配人", "Jora", "見つからず", "未連絡"],
};

test("Linghang presents one anonymised workbook entry with a screening decision and a reflection", () => {
  const window = loadPortfolio();
  const project = window.PORTFOLIO_PROJECTS.find((item) => item.id === "linghang");
  const study = project.linghangStudy;

  assert.match(study.action, /duties/i);
  assert.match(study.action, /colleagues/i);
  assert.match(study.learn, /sponsor/i);
  assert.match(study.learn, /stopped/i);
  assert.match(study.caption, /employer details omitted/i);
  assert.doesNotMatch(JSON.stringify(study), /216,566|3,291|bob@|\+61\s*449|Yangfan@/i);
});

test("each language displays the record, authorship caption and reflection in the case itself", () => {
  const window = loadPortfolio();
  const narrativeSections = ["title", "intro", "action", "handoff", "planning", "tool", "learn"];
  const english = window.PORTFOLIO_I18N.en.projects.linghang.linghangStudy;

  for (const [language, expected] of Object.entries(recordValues)) {
    const project = window.PORTFOLIO_I18N[language].projects.linghang;
    const study = project.linghangStudy;
    const html = window.CaseComponents.linghangStudy(project);
    const values = Array.from(study.fields, ([, value]) => value);
    assert.deepEqual(values, expected, language);
    for (const [label, value] of study.fields) {
      assert.ok(html.includes(label) && html.includes(value), `${language} is missing ${label}`);
    }
    for (const field of ["sampleTitle", "caption", "actionTitle", "action", "handoffTitle", "handoff", "planningTitle", "planning", "toolTitle", "tool", "learnTitle", "learn"]) {
      assert.ok(study[field].trim() && html.includes(study[field]), `${language} is missing ${field}`);
    }
    if (language !== "en") {
      for (const field of narrativeSections) assert.notEqual(study[field], english[field], `${language}.${field}`);
    }
    assert.doesNotMatch(html, /216,566|3,291|<details|data-modal|data-dialog/i);
  }
});

test("small education study labels keep AA contrast on light and dark panels", () => {
  const styles = fs.readFileSync("style.css", "utf8");
  assert.match(styles, /\.case-article--education\s*\{[^}]*--education-blue:\s*#415761/s);
  assert.match(styles, /\.education-analysis-step\s*>\s*span\s*\{[^}]*color:\s*#8eabbc/s);
});
