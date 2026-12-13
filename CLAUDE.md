# Project Overview
- **Framework:** Playwright Test with TypeScript
- **Target Browser:** Chromium (default)
- **Architecture:** Page Object Model (POM)

## Directory Structure
- `tests/` — UI and E2E test specifications (`*.spec.ts`)
- `api/` — API service helpers and request payloads
- `pages/` — Page Object Model classes (`*Page.ts`)
- `fixtures/` — Custom Playwright fixtures and setup hooks
- `testdata/` — Static JSON/CSV test data and user credentials
- `utils/` — Reusable helper functions and assertions
- `prompts/` — Reusable prompt templates for test generation
- `reports/` & `custom-reports/` — Test execution outputs

## Key Commands
- Run all Chromium tests: `npx playwright test --project=chromium`
- Run a single test file (headed): `npx playwright test tests/<file>.spec.ts --headed`
- View HTML report: `npx playwright show-report`
- Type-check TypeScript: `npx tsc --noEmit`

## Locator & Selector Rules
- **Priority Order:** Always prefer user-facing locators in this exact order:
  1. `page.getByRole()`
  2. `page.getByLabel()`
  3. `page.getByPlaceholder()`
  4. `page.getByText()`
  5. `page.getByTestId()`
- **Strictly Forbidden:** Never use XPath (`//div/...`) or brittle, auto-generated CSS selectors unless no accessible attribute exists.

## Waiting & Assertions
- Always use web-first auto-retrying assertions (e.g., `await expect(locator).toBeVisible()`, `await expect(page).toHaveURL()`).
- **Never** use hard waits (`await page.waitForTimeout()`).
- Rely on Playwright's built-in actionability checks instead of manual `waitForSelector` calls.

## TypeScript & Coding Standards
- Strictly type all function parameters, return types, and fixtures; avoid `any`.
- Follow the Page Object Model: keep all locators and page actions inside `pages/`, and keep assertions inside `tests/*.spec.ts`.
- Group related tests using `test.describe()` and use `test.beforeEach()` for shared navigation or setup.
- Keep tests independent—no test should rely on the state left behind by a previous test.

## Browser Verification Workflow
- When writing or debugging tests for a live URL, use the `playwright-cli` skill to inspect the DOM and verify locators before generating code.
- Always close any open browser sessions (`playwright-cli close`) after finishing verification.
