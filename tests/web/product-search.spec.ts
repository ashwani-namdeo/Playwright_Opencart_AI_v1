/**
 * Test Case: Product Search Flow
 *
 * Tags: @master @sanity @regression @web
 *
 * Steps:
 * 1) Open the application
 * 2) Enter a known product name in the header search field and submit
 * 3) Verify the search results page is displayed
 * 4) Verify the expected product appears in the results
 * 5) Verify the displayed product names match the search criteria
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { Helper } from '../../utils/helper.js';

test('Product search test @master @sanity @regression @web', async ({ homePage, searchResultsPage }) => {
    const { productName } = Helper.getProductDetails();

    await test.step('1) Search for a known product', async () => {
        await homePage.enterProductName(productName);
        await homePage.clickSearch();
    });

    await test.step('2) Verify the search results page is displayed', async () => {
        expect(await searchResultsPage.isSearchResultsPageExists()).toBeTruthy();
    });

    await test.step('3) Verify the expected product appears in the results', async () => {
        expect(await searchResultsPage.isProductExist(productName)).toBeTruthy();
    });

    await test.step('4) Verify the product names match the search criteria', async () => {
        const productNames: string[] = await searchResultsPage.getProductNames();
        expect(productNames.length).toBeGreaterThan(0);
        productNames.forEach((name: string) => {
            expect(name).toContain(productName);
        });
    });

    console.log('✅ ✔️ Product search completed successfully!');
});
