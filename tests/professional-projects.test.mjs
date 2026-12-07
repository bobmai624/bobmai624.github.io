import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { loadPortfolio } from "../scripts/load-portfolio.mjs";

const expectedProjects = {
  "ai-for-education": "ux-research",
  tidyteddy: "digital-interaction",
  linghang: "strategy",
};

test("the professional projects remain independent cases in their requested categories", () => {
  const window = loadPortfolio();
  const partition = window.PortfolioModel.partitionProjects(window.PORTFOLIO_PROJECTS);

  assert.deepEqual(
    Array.from(partition.selected, (project) => project.id),
    ["ai-for-education", "vita", "signal-aftershock", "financial-feasibility"],
  );
  assert.equal(partition.selected.length, 4);
  assert.equal(partition.archive.length, 14);
  assert.equal(window.PORTFOLIO_PROJECTS.length, 18);

  for (const [id, category] of Object.entries(expectedProjects)) {
    const project = window.PORTFOLIO_PROJECTS.find((item) => item.id === id);
    assert.ok(project, `${id} must be a separate project`);
    assert.equal(project.category, category);
    const isSelected = id === "ai-for-education";
    assert.equal(partition.selected.some((item) => item.id === id), isSelected);
    assert.equal(partition.archive.some((item) => item.id === id), !isSelected);
  }
});

test("each new case has a complete visual and evidence record", () => {
  const window = loadPortfolio();

  const education = window.PORTFOLIO_PROJECTS.find((item) => item.id === "ai-for-education");
  assert.ok(education.cover?.src.endsWith(".svg"), "Education needs an SVG cover");
  assert.ok(fs.existsSync(education.cover.src));
  assert.ok(education.media.length >= 2, "Education needs cover and process visuals");
  for (const item of education.media) assert.ok(fs.existsSync(item.src), `${item.src} is missing`);
  assert.equal(education.sections.length, 3, "Education needs a three-part case narrative");
  const educationSources = Array.from(education.sources, (source) => source.href);
  assert.equal(educationSources[0], "files/course-feedback-survey.pdf");
  assert.equal(educationSources.filter((href) => href.startsWith("https://")).length, 3);
  const linghang = window.PORTFOLIO_PROJECTS.find((item) => item.id === "linghang");
  assert.ok(linghang.cover?.src && fs.existsSync(linghang.cover.src));
  assert.equal(linghang.sources.length, 0, "Linghang must not publish confidential work files");

  const tidyTeddy = window.PORTFOLIO_PROJECTS.find((item) => item.id === "tidyteddy");
  assert.ok(tidyTeddy.cover?.src.endsWith(".png"), "TidyTeddy needs the supplied interface cover");
  assert.ok(tidyTeddy.tidyTeddyStudy, "TidyTeddy needs its detailed interface study");
  assert.equal(tidyTeddy.tidyTeddyStudy.boards.length, 13);
  assert.equal(tidyTeddy.tidyTeddyStudy.captures.items.length, 13);

  for (const id of Object.keys(expectedProjects)) {
    const project = window.PORTFOLIO_PROJECTS.find((item) => item.id === id);
    for (const key of ["context", "ownership", "contribution", "evidence", "outcome", "limitation"]) {
      assert.ok(project.caseFacts[key]?.trim(), `${id} is missing caseFacts.${key}`);
    }
  }
});

test("the new cases preserve the supplied evidence boundaries", () => {
  const window = loadPortfolio();
  const byId = Object.fromEntries(window.PORTFOLIO_PROJECTS.map((project) => [project.id, project]));

  assert.match(byId["ai-for-education"].caseFacts.limitation, /not proof|did not test|did not establish/i);
  assert.match(byId.tidyteddy.caseFacts.limitation, /no verified post-launch conversion data/i);
  assert.match(byId.linghang.caseFacts.limitation, /ongoing/i);
  assert.match(byId.linghang.caseFacts.limitation, /completed before submission/i);
});

test("English, Chinese and Japanese expose complete project pages for all three cases", () => {
  const window = loadPortfolio();

  for (const language of ["en", "zh", "ja"]) {
    for (const id of Object.keys(expectedProjects)) {
      const project = window.PORTFOLIO_I18N[language].projects[id];
      const facts = window.PORTFOLIO_I18N[language].caseFacts[id];
      assert.ok(project?.title?.trim(), `${language}.${id} needs a title`);
      assert.ok(project.summary?.trim(), `${language}.${id} needs a summary`);
      assert.ok(project.meaning?.trim(), `${language}.${id} needs a reflection`);
      assert.ok(project.role?.trim(), `${language}.${id} needs a responsibility statement`);
      assert.ok(project.methods?.length, `${language}.${id} needs methods`);
      if (id === "linghang") {
        assert.ok(project.linghangStudy?.action && project.linghangStudy.learn);
      } else {
        assert.equal(project.sections?.length, 3, `${language}.${id} needs three sections`);
      }
      for (const key of ["context", "ownership", "contribution", "evidence", "outcome", "limitation"]) {
        assert.ok(facts?.[key]?.trim(), `${language}.${id} needs caseFacts.${key}`);
      }
    }
  }

  assert.match(window.PORTFOLIO_I18N.en.site.archiveDescription, /14|fourteen/i);
  assert.match(window.PORTFOLIO_I18N.zh.site.archiveDescription, /14|十四/);
  assert.match(window.PORTFOLIO_I18N.ja.site.archiveDescription, /14|14件/);
});

test("long Japanese case titles provide deliberate phrase-level wrap points", () => {
  const window = loadPortfolio();
  const app = fs.readFileSync("app.js", "utf8");
  const styles = fs.readFileSync("style.css", "utf8");

  assert.match(app, /project\.displayTitle\s*\|\|\s*project\.title/);
  for (const id of Object.keys(expectedProjects)) {
    const project = window.PORTFOLIO_I18N.ja.projects[id];
    assert.match(project.displayTitle, /<wbr\s*\/>/, `${id} needs explicit Japanese phrase boundaries`);
    assert.match(
      styles,
      new RegExp(`case-article--${id}[^}]+word-break:\\s*keep-all`, "s"),
      `${id} needs Japanese keep-all wrapping`,
    );
  }
});
