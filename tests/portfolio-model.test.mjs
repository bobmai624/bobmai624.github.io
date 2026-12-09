import assert from "node:assert/strict";
import test from "node:test";
import { loadPortfolio } from "../scripts/load-portfolio.mjs";

test("the home model keeps four featured cases and fifteen distinct archive entries", () => {
  const window = loadPortfolio();

  const model = window.PortfolioModel.partitionProjects(window.PORTFOLIO_PROJECTS);
  assert.deepEqual(
    Array.from(model.selected, (project) => project.id),
    ["ai-for-education", "vita", "signal-aftershock", "financial-feasibility"],
  );
  assert.equal(model.archive.length, 15);
  assert.equal(new Set([...model.selected, ...model.archive].map((project) => project.id)).size, 19);
});

test("the archive groups fourteen supporting projects and one article by practice category", () => {
  const window = loadPortfolio();

  const partition = window.PortfolioModel.partitionProjects(window.PORTFOLIO_PROJECTS);
  const groups = window.PortfolioModel.groupProjectsByCategory(
    partition.archive,
    window.PORTFOLIO_CATEGORIES,
  );

  assert.deepEqual(
    Array.from(groups, (group) => group.category.id),
    ["digital-interaction", "ux-research", "visual-editorial", "spatial-material", "strategy"],
  );
  assert.equal(groups.flatMap((group) => group.projects).length, 15);
  assert.deepEqual(
    Array.from(groups.flatMap((group) => group.projects), (project) => project.id),
    [
      "tidyteddy",
      "cove",
      "library-evaluation",
      "booking-systems",
      "ai-futures",
      "ai-education-survey",
      "film-to-book",
      "colour-systems",
      "melbourne-motion",
      "words-unleashed",
      "light-performance",
      "pyrrha",
      "trace-exaggeration",
      "investment-strategy",
      "linghang",
    ],
  );
});

test("the survey article has its own catalogue identity and translated introduction", () => {
  const window = loadPortfolio();
  const id = "ai-education-survey";
  const article = window.PORTFOLIO_PROJECTS.find((project) => project.id === id);
  assert.equal(article?.category, "ux-research");
  assert.equal(article.caseHref, undefined, "the article should open in the native project viewer");
  assert.equal(window.PORTFOLIO_PROJECTS.indexOf(article) + 1, 19);
  assert.equal(window.PortfolioModel.projectSharePath(article), "projects/ai-education-survey.html");
  const copy = ["en", "zh", "ja"].map((language) => window.PORTFOLIO_I18N[language].projects[id]);
  for (const project of copy) {
    assert.ok(project.summary?.trim());
    assert.ok(project.surveyArticle.status?.trim());
  }
  assert.equal(new Set(copy.map((project) => project.surveyArticle.status)).size, 3);
});

test("every project exposes a comparable responsibility and evidence record", () => {
  const window = loadPortfolio();
  for (const project of window.PORTFOLIO_PROJECTS) {
    assert.ok(project.caseFacts, `${project.id} is missing caseFacts`);
    for (const key of ["context", "ownership", "contribution", "evidence", "outcome"]) {
      assert.ok(project.caseFacts[key]?.trim(), `${project.id} is missing caseFacts.${key}`);
    }
  }
});

test("selected projects provide concise homepage contribution and evidence in every language", () => {
  const window = loadPortfolio();
  const selected = window.PortfolioModel.partitionProjects(window.PORTFOLIO_PROJECTS).selected;

  for (const project of selected) {
    assert.ok(project.caseFacts.homeContribution?.trim(), `${project.id} needs an English homepage contribution`);
    assert.ok(project.caseFacts.homeEvidence?.trim(), `${project.id} needs English homepage evidence`);
    for (const language of ["zh", "ja"]) {
      const facts = window.PORTFOLIO_I18N[language].caseFacts[project.id];
      assert.ok(facts.homeContribution?.trim(), `${language} ${project.id} needs a homepage contribution`);
      assert.ok(facts.homeEvidence?.trim(), `${language} ${project.id} needs homepage evidence`);
    }
  }
});

test("project share paths are stable HTML URLs", () => {
  const window = loadPortfolio();
  assert.equal(
    window.PortfolioModel.projectSharePath({ id: "library-evaluation" }),
    "projects/library-evaluation.html",
  );
});

test("shared submissions and public derivatives remain secondary project evidence", () => {
  const window = loadPortfolio();
  const expectedSources = {
    vita: [
      "files/aip-conceptual-design.pdf",
      "files/aip-future-scenario.pdf",
      "files/aip-vita-refined-prototype.pdf",
    ],
    "library-evaluation": ["files/unimelb-library-evaluation-public-summary.pdf"],
    "financial-feasibility": [
      "files/financial-feasibility-public-summary.pdf",
      "files/financial-feasibility-public-model.xlsx",
    ],
  };

  for (const [projectId, paths] of Object.entries(expectedSources)) {
    const project = window.PORTFOLIO_PROJECTS.find((item) => item.id === projectId);
    assert.equal(project.sourcePolicy, "shared");
    for (const href of paths) {
      const source = project.sources.find((item) => item.href === href);
      assert.ok(source, `${projectId} must retain ${href}`);
      assert.equal(source.supplementary, true, `${href} must remain visually secondary`);
      assert.equal(source.sharedAttribution, true, `${href} must retain group-work attribution`);
      assert.equal(source.restricted, false, `${href} must remain available from its case study`);
      assert.ok(source.labels?.zh?.trim(), `${href} needs a Chinese secondary-material label`);
      assert.ok(source.labels?.ja?.trim(), `${href} needs a Japanese secondary-material label`);
    }
  }
});

test("the futures course case gives readers access to all three assignments in every language", () => {
  const window = loadPortfolio();
  const course = window.PORTFOLIO_PROJECTS.find((project) => project.id === "ai-futures");
  assert.ok(course);
  assert.equal(course.category, "ux-research");
  const available = course.sources.filter((source) => !source.restricted);
  const assignments = [
    "files/booking-com-critical-review.pdf",
    "files/aip-future-scenario.pdf",
    "files/aip-conceptual-design.pdf",
  ];
  for (const path of assignments) {
    const source = available.find((item) => item.href === path);
    assert.ok(source, `course case is missing ${path}`);
    assert.ok(source.label?.trim());
    for (const language of ["zh", "ja"]) {
      assert.ok(source.labels?.[language]?.trim(), `${path} needs a ${language} link label`);
    }
  }
});

test("confidential originals are never referenced by the public portfolio", () => {
  const window = loadPortfolio();
  const publicPaths = window.PORTFOLIO_PROJECTS.flatMap((project) =>
    project.sources.map((source) => source.href),
  );
  for (const privatePath of [
    "files/unimelb-library-evaluation-report.pdf",
    "files/financial-feasibility-report.pdf",
    "files/financial-feasibility-model.xlsx",
  ]) {
    assert.equal(publicPaths.includes(privatePath), false, `${privatePath} must remain private`);
  }
});

test("shared-source notes describe retained group materials without claiming sole authorship", () => {
  const window = loadPortfolio();
  const notes = [
    window.PORTFOLIO_I18N.en.ui.sharedSourceNote,
    window.PORTFOLIO_I18N.zh.ui.sharedSourceNote,
    window.PORTFOLIO_I18N.ja.ui.sharedSourceNote,
  ];
  for (const note of notes) {
    assert.match(note, /group|小组|共同/);
    assert.match(note, /supplementary|补充|補足/);
  }
});

test("Chinese and Japanese provide complete project evidence records", () => {
  const window = loadPortfolio();
  const ids = window.PORTFOLIO_PROJECTS.map((project) => project.id);
  for (const language of ["zh", "ja"]) {
    for (const id of ids) {
      const facts = window.PORTFOLIO_I18N[language].caseFacts[id];
      assert.ok(facts, `${language} is missing ${id} case facts`);
      for (const key of ["context", "ownership", "contribution", "evidence", "outcome"]) {
        assert.ok(facts[key]?.trim(), `${language} ${id} is missing ${key}`);
      }
    }
  }
});
