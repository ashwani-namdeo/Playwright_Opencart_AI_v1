import { expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';
import { ProductPage } from './ProductPage.js';

export class SearchResultsPage {
    private readonly page: Page;

    // Locators
    private readonly headingSearch: Locator;
    private readonly productTitles: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators
        this.headingSearch = page.getByRole('heading', { name: /^Search - /, level: 1 });
        this.productTitles = page.getByRole('heading', { level: 4 });
    }

    /**
     * Returns the product title link for a product in the results
     * @param productName - Exact product name
     * @returns Locator - Product title link
     */
    private productLink(productName: string): Locator {
        return this.productTitles.getByRole('link', { name: productName, exact: true });
    }

    /**
     * Verifies the search results page is displayed
     * @returns Promise<boolean> - true if the "Search - ..." heading is displayed
     */
    async isSearchResultsPageExists(): Promise<boolean> {
        try {
            await expect(this.headingSearch).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking search results page: ${error}`);
            return false;
        }
    }

    /**
     * Verifies a product with the exact given name appears in the results
     * @param productName - Exact product name
     * @returns Promise<boolean> - true if the product is listed
     */
    async isProductExist(productName: string): Promise<boolean> {
        try {
            await expect(this.productLink(productName)).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking product in results: ${error}`);
            return false;
        }
    }

    /**
     * Gets the names of all products listed in the results.
     * Call after the results are displayed (e.g. after isProductExist()).
     * @returns Promise<string[]> - Product names
     */
    async getProductNames(): Promise<string[]> {
        const names: string[] = await this.productTitles.getByRole('link').allTextContents();
        return names.map((name: string) => name.trim());
    }

    /**
     * Opens the product details page for the given product
     * @param productName - Exact product name
     * @returns Promise<ProductPage> - Instance of the product page
     */
    async selectProduct(productName: string): Promise<ProductPage> {
        await this.productLink(productName).click();
        return new ProductPage(this.page);
    }
}
