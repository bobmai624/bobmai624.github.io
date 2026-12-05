import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

function loadPortfolioCopy() {
  const window = {};
  const context = vm.createContext({ window });
  for (const file of ["projects.js", "i18n.js", "student-copy.js", "cv-copy.js"]) {
    vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: file });
  }
  return window.PORTFOLIO_I18N;
}

test("the CV uses the academic label and has a prominent homepage entry in every language", () => {
  const html = fs.readFileSync("index.html", "utf8");
  const styles = fs.readFileSync("style.css", "utf8");
  const i18n = loadPortfolioCopy();

  assert.match(html, /class="cv-primary-link"[^>]*data-resume-open/);
  assert.match(styles, /\.cv-primary-link\s*\{/);
  assert.match(styles, /\.cv-primary-link[^}]*background:\s*var\(--ink\)/s);

  const expected = {
    en: ["CV", "View CV", "Curriculum Vitae (CV)"],
    zh: ["CV", "查看 CV", "学术履历（CV）"],
    ja: ["CV", "CVを見る", "Curriculum Vitae（CV）"],
  };
  for (const [language, [nav, view, title]] of Object.entries(expected)) {
    const site = i18n[language].site;
    assert.equal(site.navResume, nav);
    assert.equal(site.viewResume, view);
    assert.equal(site.resumeTopline, title);
  }
});

test("the English web CV mirrors the supplied two-page CV without old resume-only material", () => {
  const html = fs.readFileSync("index.html", "utf8");
  const cvHtml = html.slice(html.indexOf('id="resume-view"'), html.indexOf('id="contact-view"'));
  const site = loadPortfolioCopy().en.site;

  assert.match(cvHtml, /<h1 id="resume-title">MAI BOWEN<\/h1>/);
  const header = cvHtml.slice(0, cvHtml.indexOf("</header>"));
  assert.match(header, /<a\b[^>]*href="https:\/\/bobmai624\.github\.io\/"/);
  assert.doesNotMatch(cvHtml, /data-i18n="experienceFour/);
  assert.doesNotMatch(cvHtml, /0449 024 862|mai205204/);
  assert.doesNotMatch(cvHtml, /resume-footer/);

  assert.equal(site.resumeFocus, "User Experience Design | HCI Research | Product Management");
  assert.equal(site.educationOneFocus, "Major: User Experience Design");
  assert.equal(
    site.resumeProfileOne,
    "I graduated from the University of Melbourne with a Bachelor of Design, majoring in User Experience Design. I work as a product manager at Linghang Education & Migration Service, where I design AI-assisted workflows for employer research. As an HCI research assistant at the university, I helped design a course questionnaire and coded students’ written feedback. In my own coursework, I used ChatGPT to revise the wording of my Booking.com review. Writing the AI-use declaration made me wonder whether a reader could tell that I had made the observations myself.",
  );
  assert.equal(
    site.resumeProfileTwo,
    "My proposed research asks how readers in Japan interpret AI-use disclosures in Japanese essays. Two essays can contain similar proportions of AI-drafted text even if AI drafted a central claim in one and a transition in the other. I plan to test whether a percentage or a description of AI’s role helps readers identify who drafted those passages. I will check their answers against writing records and separately examine how each disclosure affects their judgements of the writer’s credibility.",
  );

  assert.deepEqual(
    [site.educationOneDate, site.educationTwoDate, site.educationThreeDate],
    ["Feb 2024 - Dec 2026", "Jul 2025 - Aug 2025", "Jan 2026 - Feb 2026"],
  );
  assert.deepEqual(
    [site.experienceOneDate, site.experienceTwoDate, site.experienceThreeDate],
    ["Feb 2026 - Jun 2026", "Feb 2025 - Jul 2025", "May 2026 - Present"],
  );
  assert.deepEqual(
    [site.experienceOneRole, site.experienceTwoRole, site.experienceThreeRole],
    ["HCI Research Assistant", "UI/UX Design Intern", "Product Manager / Digital Consultant"],
  );

  assert.deepEqual(
    [
      site.resumeProjectOneTitle,
      site.resumeProjectTwoTitle,
      site.resumeProjectThreeTitle,
      site.resumeProjectFourTitle,
      site.resumeProjectFiveTitle,
      site.resumeProjectSixTitle,
    ],
    [
      "AI-Supported Education and Student Course Experience Study | University of Melbourne",
      "User Research and Behavioural Analysis | University Coursework",
      "Usability Evaluation and Accessibility | University Coursework",
      "Web Interaction Design and Prototyping | University Coursework",
      "Quantitative Decision Analysis | Australian Multi-Asset Strategy",
      "Human-AI Workflow Design and Product Testing",
    ],
  );

  assert.deepEqual(
    [
      site.resumeCapabilityOneTitle,
      site.resumeCapabilityTwoTitle,
      site.resumeCapabilityThreeTitle,
      site.resumeCapabilityFourTitle,
      site.resumeCapabilityFiveTitle,
      site.resumeCapabilitySixTitle,
    ],
    [
      "UX Research",
      "Interaction Design & Prototyping",
      "Data Analysis",
      "Programming & AI Automation",
      "Project Delivery",
      "Languages",
    ],
  );
});

test("the CV structure and factual item counts remain equal across English, Chinese and Japanese", () => {
  const i18n = loadPortfolioCopy();
  const groups = {
    education: ["One", "Two", "Three"],
    experience: ["One", "Two", "Three"],
    resumeProject: ["One", "Two", "Three", "Four", "Five", "Six"],
    resumeCapability: ["One", "Two", "Three", "Four", "Five", "Six"],
  };

  for (const language of ["en", "zh", "ja"]) {
    const site = i18n[language].site;
    assert.ok(site.resumeProfileOne);
    assert.ok(site.resumeProfileTwo);
    for (const number of groups.education) {
      assert.ok(site[`education${number}Date`]);
      assert.ok(site[`education${number}Degree`]);
      assert.ok(site[`education${number}Place`]);
      assert.ok(site[`education${number}Body`]);
    }
    for (const number of groups.experience) {
      assert.ok(site[`experience${number}Date`]);
      assert.ok(site[`experience${number}Role`]);
      assert.ok(site[`experience${number}Place`]);
      assert.ok(site[`experience${number}BulletOne`]);
    }
    for (const number of groups.resumeProject) {
      assert.ok(site[`resumeProject${number}Date`]);
      assert.ok(site[`resumeProject${number}Title`]);
      assert.ok(site[`resumeProject${number}BulletOne`]);
    }
    for (const number of groups.resumeCapability) {
      assert.ok(site[`resumeCapability${number}Title`]);
      assert.ok(site[`resumeCapability${number}Body`]);
    }
  }
});
