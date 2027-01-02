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

const main = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const solve = async (page: Page) => {
  await main(page, "Find the best rotation");
  await expect(page).toHaveURL(/\/results\/$/);
  await expect(page.getByTestId("proof")).toBeVisible();
};
/** Fills a row. On a phone only one row is open, so the row is opened first when it is shut. */
const fillRow = async (page: Page, i: number, name: string, tags: string) => {
  const row = page.locator("form ul > li").nth(i);
  const nameBox = row.getByLabel(/name, row/);
  if (!(await nameBox.isVisible())) await row.getByRole("button").first().click();
  await nameBox.fill(name);
  await row.getByLabel(/separated by commas/).fill(tags);
};
const paste = async (page: Page, text: string, how = "Replace the list") => {
  await main(page, "Paste a list");
  await page.getByLabel(/^Your (hosts|fams)$/).fill(text);
  await main(page, how);
};

test("the landing page says what it does and leads to planning", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Match alumni to student tables by shared interests");
  await expect(page.locator('[data-k="hand_total"]')).toHaveText("309");
  await expect(page.locator('[data-k="total_score"]')).toHaveText("341");
  const line = page.locator("figure svg path").first();
  const before = await line.getAttribute("d");
  await expect(page.getByText("Round 1 has none.")).toBeVisible();
  await page.getByRole("tab", { name: "Round 2" }).click();
  await expect(page.getByText("Round 2 has 2.")).toBeVisible();
  await expect.poll(() => line.getAttribute("d")).not.toBe(before);
  await page.getByRole("link", { name: "Start planning" }).click();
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
  await page.goto("/optimize/#night");
  await solve(page);
  await expect(page.getByTestId("proof")).toContainText("Proven best. No plan under these rules scores higher than 341.");
  await expect(page.getByText("Solved in this browser in")).toBeVisible();
  await expect(page.getByTestId("shared")).toHaveText("18 of 20 conversations share an interest.");
  // The result survives a reload.
  await page.reload();
  await expect(page.getByText("Solved in this browser in")).toBeVisible();
});

test("a visitor's own event solves in three steps, with a rule kept", async ({ page }) => {
  await page.goto("/optimize/");
  await main(page, "Clear and start mine");
  for (const [i, [n, t]] of [["Law", "law, policy"], ["Medicine", "biology"], ["Design", "art"]].entries()) await fillRow(page, i, n, t);
  await main(page, "Continue to fams");
  for (const [i, [n, t]] of [["Red", "biology"], ["Blue", "law"], ["Gold", "art"]].entries()) await fillRow(page, i, n, t);
  await main(page, "Continue to the night");
  await page.getByLabel("Event name").fill("Career night");
  await main(page, "Add a must meet or never meet");
  await page.getByLabel("Host", { exact: true }).selectOption("Medicine");
  await page.getByLabel("Rule", { exact: true }).selectOption("never meets");
  await page.getByLabel("Fam", { exact: true }).selectOption("Red");
  await main(page, "Add rule");
  await expect(page.getByRole("radio", { name: "4" })).toBeDisabled();
  await page.getByRole("radio", { name: "2" }).press("ArrowRight");
  await expect(page.getByRole("radio", { name: "3" })).toBeChecked();
  await expect(page.getByText("9 conversations")).toBeVisible();
  await page.getByText("2", { exact: true }).click();
  await noSideScroll(page);
  await solve(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Career night");
  await page.getByRole("tab", { name: "By host" }).click();
  const medicine = page.getByRole("listitem").filter({ hasText: /^Medicine/ });
  await expect(medicine).toContainText("Round 2");
  await expect(medicine).not.toContainText("Red");
});

test("the form points at what is missing, and says which rules clash", async ({ page }) => {
  await page.goto("/optimize/");
  await fillRow(page, 1, "", "law");
  await main(page, "Continue to fams");
  await expect(page.getByText("Add a name")).toBeVisible();
  await expect(page.getByLabel("Host or table name, row 2", { exact: true })).toBeFocused();
  // Solving from the last step goes back to the row that needs a fix.
  await page.getByRole("button", { name: /^The night/ }).click();
  await main(page, "Find the best rotation");
  await expect(page).toHaveURL(/#hosts$/);
  await expect(page.getByLabel("Host or table name, row 2", { exact: true })).toBeFocused();

  // One host cannot meet three fams in two rounds.
  await main(page, "Load the example");
  await page.getByRole("button", { name: /^The night/ }).click();
  for (const n of [1, 2, 3]) {
    await main(page, "Add a must meet or never meet");
    await page.getByLabel("Host", { exact: true }).selectOption({ index: 1 });
    await page.getByLabel("Fam", { exact: true }).selectOption({ index: n });
    await main(page, "Add rule");
  }
  await main(page, "Find the best rotation");
  await expect(page.getByRole("alert").filter({ hasText: "No rotation fits" })).toContainText("cannot all hold at once");
});

test("work survives a reload, Back goes to the step before, and clearing can be undone", async ({ page }) => {
  await page.goto("/optimize/");
  await fillRow(page, 0, "Night shift nurses", "healthcare, nursing");
  await main(page, "Continue to fams");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Which groups are seated?");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Which groups are seated?");
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Who is hosting?");
  const name = page.getByLabel("Host or table name, row 1", { exact: true });
  await expect(name).toHaveValue("Night shift nurses");
  await main(page, "Start over");
  await expect(name).toHaveValue("");
  await main(page, "Undo");
  await expect(name).toHaveValue("Night shift nurses");
  // A broken save falls back to the example.
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("rotation-")) localStorage.setItem(k, '{"hosts":7}'); });
  await page.reload();
  await expect(page.getByText("Showing the example dinner")).toBeVisible();
});

test("a pasted list fills the rows, and rows can be added and removed", async ({ page }) => {
  await page.goto("/optimize/");
  await paste(page, "Name\tFields\tEmail\nLaw\tlaw; policy\tx@example.com\nMedicine\tbiology");
  const rows = page.locator("form ul > li");
  await expect(rows).toHaveCount(2);
  await expect(page.getByLabel("Fields, separated by commas, row 1")).toHaveValue("law, policy");
  await paste(page, "Design: art, film", "Add to the list");
  await expect(rows).toHaveCount(3);
  await page.getByRole("button", { name: "Add a host" }).click();
  await expect(page.getByLabel("Host or table name, row 4", { exact: true })).toBeFocused();
  await rows.nth(3).getByRole("button", { name: "Remove host 4" }).click();
  await expect(rows).toHaveCount(3);
});

test("the results page shows the example before anything is solved", async ({ page, isMobile }) => {
  await page.goto("/results/");
  await expect(page.getByText("This is the example, solved ahead of time in Python.")).toBeVisible();
  const schedule = page.getByRole("tabpanel", { name: "Schedule" });
  await schedule.getByRole("button", { name: "Pharmacy", exact: true }).first().click();
  await expect(page.getByRole("dialog")).toContainText("Why this pairing?");
  await page.keyboard.press("Escape");
  if (isMobile) {
    const first = schedule.getByRole("listitem").first();
    const before = await first.innerText();
    await schedule.getByRole("tab", { name: "Round 2" }).click();
    await expect.poll(() => first.innerText()).not.toBe(before);
  } else await expect(schedule.locator("tbody tr")).toHaveCount(10);
  const [file] = await Promise.all([page.waitForEvent("download"), main(page, "Download CSV")]);
  expect(file.suggestedFilename()).toBe("rotation.csv");

  await page.getByRole("tab", { name: "By host" }).click();
  await expect(page.getByRole("list", { name: "Each host's night" }).locator("> li")).toHaveCount(10);
  await page.getByRole("tab", { name: "Scores" }).click();
  await expect(page.locator("[data-bar]")).toHaveCount(10);
  await expect(page.getByRole("region", { name: "Score for every host and fam" }).locator("td.outline-2")).toHaveCount(20);
  await noSideScroll(page);

  await page.getByRole("tab", { name: "Room" }).click();
  const table = page.getByTestId("room").getByRole("listitem").first();
  const before = await table.innerText();
  await page.getByRole("tab", { name: "Round 2" }).click();
  await expect.poll(() => table.innerText()).not.toBe(before);
});

test("the example is in the page as built, and hidden from someone with a saved plan", async ({ browser, page }) => {
  const plain = await browser.newPage({ javaScriptEnabled: false });
  for (const [path, text] of [["/results/", "18 of 20 conversations"], ["/compare/", "309"]]) {
    await plain.goto(path);
    await expect(plain.getByText(text).first()).toBeVisible();
  }
  await plain.goto("/optimize/");
  await expect(plain.getByLabel("Host or table name, row 1", { exact: true })).toHaveValue("Physician (MD)");
  await expect(plain.getByLabel("Fields, separated by commas, row 1", { exact: true })).toHaveValue(/endocrinology/);
  await plain.close();
  await page.goto("/optimize/#night");
  await page.getByLabel("Event name").fill("Career night");
  await solve(page);
  await page.addInitScript(() => {
    // Notes any frame that shows the example's title before the saved plan replaces it.
    const look = () => { const h = document.querySelector("h1"); if (h?.textContent === "The alumni dinner" && getComputedStyle(h).visibility === "visible") (window as { flash?: boolean }).flash = true; requestAnimationFrame(look); };
    requestAnimationFrame(look);
  });
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Career night");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => (window as { flash?: boolean }).flash)).toBeUndefined();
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
  await page.goto("/optimize/#night");
  await solve(page);
  await page.getByRole("link", { name: "Compare before and after" }).click();
  await expect(page.getByText("Before is a simple rotation")).toBeVisible();
  await page.getByRole("tab", { name: "The alumni dinner" }).click();
  await expect(page.getByText("I built by hand")).toBeVisible();
});

test("lists with no word in common are caught before solving, with a fix", async ({ page }) => {
  await page.goto("/optimize/");
  await paste(page, Array.from({ length: 10 }, (_, i) => `Host ${i}: premed`).join("\n"));
  await expect(page.getByText("premed matches no fam. 4 fams say pre-med.").first()).toBeVisible();
  await page.getByRole("button", { name: /^The night/ }).click();
  await main(page, "Find the best rotation");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("No host and fam share a word yet");
  await main(page, "Use premed everywhere");
  await solve(page);
});

test("a solved dinner opens in the planner with its plan", async ({ page }) => {
  await page.goto("/optimize/#night");
  await page.getByLabel("Event name").fill("Career night");
  await solve(page);
  const link = page.getByRole("link", { name: "Open this dinner in the planner" });
  await expect(link).toHaveAttribute("href", /#take=/);
  await link.click();
  await expect(page).toHaveURL(/\/app\/index\.html$/);
  await expect(page.getByText("Career night").first()).toBeVisible();
  // The planner saves a moment after it opens.
  await expect.poll(() => page.evaluate(() => localStorage.getItem("rotation-optimizer:event") ?? "")).toContain("total_score");
});
