import { existsSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { REPO } from "../src/lib/links";

// Every test also fails on a page error, a console error, or a missing file.
test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  page.on("response", (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  (page as Page & { problems?: string[] }).problems = problems;
});
test.afterEach(async ({ page }) => {
  expect((page as Page & { problems?: string[] }).problems).toEqual([]);
});

const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

const solve = async (page: Page) => {
  await page.getByRole("button", { name: "Find the best rotation" }).click();
  await expect(page).toHaveURL(/\/results\/$/);
  await expect(page.getByTestId("proof")).toBeVisible();
};

test("the landing page explains the project and leads to the optimizer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("proof that none score higher");
  await expect(page.locator('[data-k="total_score"]')).toHaveText("341");
  await expect(page.getByText("Round 1 has none.")).toBeVisible();
  await page.getByRole("tab", { name: "Round 2" }).click();
  await expect(page.getByText("Round 2 has 2.")).toBeVisible();
  await page.getByRole("button", { name: "Try the optimizer" }).click();
  await expect(page).toHaveURL(/\/optimize\/$/);
});

for (const path of ["/", "/optimize/", "/results/", "/compare/", "/about/"]) {
  test(`${path} loads by itself and fits the screen in both themes`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // A build with missing styles still has all its text, so check a themed color too.
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(251, 250, 247)");
    await noSideScroll(page);
    await page.getByRole("button", { name: /light and dark/ }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });
}

test("every link goes somewhere", async ({ page, request }) => {
  for (const path of ["/", "/optimize/", "/results/", "/compare/", "/about/"]) {
    await page.goto(path);
    for (const href of await page.locator("a").evaluateAll((all) => all.map((a) => a.getAttribute("href") ?? ""))) {
      const where = `${path} links to ${href}`;
      if (href.startsWith("#")) await expect(page.locator(href), where).toHaveCount(1);
      // Files on GitHub are checked in this checkout, so the test needs no network.
      else if (href.startsWith(`${REPO}/blob/main/`)) expect(existsSync(`../${href.slice(`${REPO}/blob/main/`.length)}`), where).toBe(true);
      else if (href !== REPO) {
        expect(href, where).toMatch(/^\//);
        expect((await request.get(href)).status(), where).toBe(200);
      }
    }
  }
});

test("the example solves in the browser and reaches the proven best score", async ({ page }) => {
  await page.goto("/optimize/");
  await solve(page);
  await expect(page.getByTestId("proof")).toContainText("Proven optimal");
  await expect(page.getByText("Solved in this browser.")).toBeVisible();
  await expect(page.locator("dd").first()).toContainText("341");
  // The result survives a reload.
  await page.reload();
  await expect(page.getByText("Solved in this browser.")).toBeVisible();
});

test("a visitor's own event solves, with a rule kept", async ({ page }) => {
  await page.goto("/optimize/");
  await page.getByRole("button", { name: "Start blank" }).click();
  await page.getByLabel("Event name").fill("Career night");
  for (const [i, [n, t]] of [["Law", "law, policy"], ["Medicine", "biology"], ["Design", "art"]].entries()) {
    await page.getByLabel(`Host or table name, row ${i + 1}`).fill(n);
    await page.getByLabel(`Fields they can talk about, row ${i + 1}`).fill(t);
  }
  await page.getByRole("tab", { name: /Fams/ }).click();
  for (const [i, [n, t]] of [["Red", "biology"], ["Blue", "law"], ["Gold", "art"]].entries()) {
    await page.getByLabel(`Fam name, row ${i + 1}`).fill(n);
    await page.getByLabel(`Interests, row ${i + 1}`).fill(t);
  }
  await page.getByRole("tab", { name: "Rules" }).click();
  await page.getByRole("button", { name: "Add a rule" }).click();
  await page.getByLabel("Host", { exact: true }).selectOption("Medicine");
  await page.getByLabel("Rule", { exact: true }).selectOption("never meets");
  await page.getByLabel("Fam", { exact: true }).selectOption("Red");
  await page.getByRole("button", { name: "Add rule", exact: true }).click();
  await page.getByRole("slider").press("End");
  await expect(page.getByTestId("rounds")).toHaveText("3");
  await page.getByRole("slider").press("Home");
  await page.getByRole("slider").press("ArrowRight");
  await expect(page.getByTestId("rounds")).toHaveText("2");
  await solve(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Career night");
  await page.getByRole("tab", { name: "Schedule" }).click();
  await expect(page.getByRole("row", { name: /Red/ })).toHaveCount(2);
  await expect(page.getByRole("row", { name: /Red.*Medicine/ })).toHaveCount(0);
});

test("the form points at what is missing, and says which rules clash", async ({ page }) => {
  await page.goto("/optimize/");
  await page.getByLabel("Host or table name, row 1", { exact: true }).fill("");
  await page.getByRole("tab", { name: "Rules" }).click();
  await page.getByRole("button", { name: "Find the best rotation" }).click();
  await expect(page.getByText("Add a name")).toBeVisible();
  await expect(page).toHaveURL(/\/optimize\/$/);

  // Three fams cannot all be the one host's only visit in two rounds.
  await page.getByRole("button", { name: "Load the example" }).click();
  await page.getByRole("tab", { name: "Rules" }).click();
  for (const n of [1, 2, 3]) {
    await page.getByRole("button", { name: "Add a rule" }).click();
    await page.getByLabel("Host", { exact: true }).selectOption({ index: 1 });
    await page.getByLabel("Fam", { exact: true }).selectOption({ index: n });
    await page.getByRole("button", { name: "Add rule", exact: true }).click();
  }
  await page.getByRole("button", { name: "Find the best rotation" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "No rotation fits" })).toContainText("cannot all hold at once");
});

test("the results page shows the example before anything is solved", async ({ page }) => {
  await page.goto("/results/");
  await expect(page.getByText("This is the example, solved ahead of time in Python.")).toBeVisible();
  await expect(page.getByTestId("room").getByRole("listitem")).toHaveCount(10);
  const first = page.getByTestId("room").getByRole("listitem").first();
  const before = await first.innerText();
  await page.getByRole("tab", { name: "Round 2" }).click();
  await expect.poll(() => first.innerText()).not.toBe(before);
  await first.getByRole("button").click();
  await expect(page.getByRole("dialog")).toContainText("Why this pairing?");
  await page.keyboard.press("Escape");

  await page.getByRole("tab", { name: "Schedule" }).click();
  await page.getByLabel("Filter the schedule").fill("Pharmacy");
  await expect(page.locator("tbody tr")).toHaveCount(2);
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download CSV" }).click()]);
  expect(file.suggestedFilename()).toBe("rotation.csv");

  await page.getByRole("tab", { name: "Charts" }).click();
  await expect(page.locator(".recharts-bar-rectangle")).toHaveCount(10);
  await expect(page.getByRole("region", { name: "Score for every host and fam" }).locator("td.outline-2")).toHaveCount(20);
});

test("the comparison switches between before, after, and difference", async ({ page }) => {
  await page.goto("/compare/");
  await expect(page.getByTestId("totals")).toContainText("+32");
  await expect(page.getByTestId("difference").locator("tbody tr")).toHaveCount(10);
  await page.getByRole("tab", { name: "Before" }).click();
  const hand = await page.getByRole("tabpanel", { name: "Before" }).getByTestId("room").innerText();
  await page.getByRole("tab", { name: "After" }).click();
  const solver = page.getByRole("tabpanel", { name: "After" }).getByTestId("room");
  await expect(solver.getByRole("listitem")).toHaveCount(10);
  expect(await solver.innerText()).not.toBe(hand);
  await page.getByRole("tab", { name: "Difference" }).click();
  await expect(page.getByTestId("difference")).toBeVisible();
});

test("a solved event can be compared with a simple rotation", async ({ page }) => {
  await page.goto("/optimize/");
  await solve(page);
  await page.getByRole("link", { name: "Compare before and after" }).click();
  await expect(page.getByText("Before is a simple rotation")).toBeVisible();
  await page.getByRole("tab", { name: "The alumni dinner" }).click();
  await expect(page.getByText("I built by hand")).toBeVisible();
});

test("lists with no word in common are caught before solving", async ({ page }) => {
  await page.goto("/optimize/");
  for (let i = 1; i <= 10; i++) await page.getByLabel(`Fields they can talk about, row ${i}`, { exact: true }).fill("premed");
  await page.getByRole("button", { name: "Find the best rotation" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "No host and fam share a word yet" })).toContainText("pre-med and premed look like the same word");
  await expect(page).toHaveURL(/\/optimize\/$/);
});
