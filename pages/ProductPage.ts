import { expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';
import { ShoppingCartPage } from './ShoppingCartPage.js';

export class ProductPage {
    private readonly page: Page;

    // Locators
    private readonly headingProductName: Locator;
    private readonly headingPrice: Locator;
    private readonly txtQuantity: Locator;
    private readonly btnAddToCart: Locator;
    private readonly msgSuccess: Locator;
    private readonly lnkShoppingCart: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators
        // Page content only: some stores (e.g. tutorialsninja) render the logo as an <h1> in the header
        this.headingProductName = page.locator('#content').getByRole('heading', { level: 1 });
        this.headingPrice = page.getByRole('heading', { level: 2, name: /^\$[\d,.]+$/ });
        // The Qty textbox has no associated label, so its id is used
        this.txtQuantity = page.locator('#input-quantity');
        this.btnAddToCart = page.getByRole('button', { name: 'Add to Cart' });
        this.msgSuccess = page.getByText(/Success: You have added/);
        // Suffix match: in OpenCart 3.x the Font Awesome icon glyph is part of the accessible name (" Shopping Cart")
        this.lnkShoppingCart = page.locator('#top').getByRole('link', { name: /Shopping Cart$/ });
    }

    /**
     * Verifies the product details page is displayed for the given product
     * @param productName - Expected product name
     * @returns Promise<boolean> - true if the product page shows the product name and price
     */
    async isProductPageExists(productName: string): Promise<boolean> {
        try {
            await expect(this.headingProductName).toHaveText(productName);
            await expect(this.headingPrice).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking product page: ${error}`);
            return false;
        }
    }

    /**
     * Gets the displayed product price
     * @returns Promise<string> - Price text, e.g. "$602.00"
     */
    async getProductPrice(): Promise<string> {
        return (await this.headingPrice.textContent())?.trim() ?? '';
    }

    /**
     * Sets the quantity to add to the cart
     * @param quantity - Quantity to enter
     */
    async setQuantity(quantity: string): Promise<void> {
        await this.txtQuantity.fill(quantity);
    }

    /**
     * Clicks the "Add to Cart" button
     */
    async addToCart(): Promise<void> {
        // OpenCart's ajax form handler only works once the page is ready (DOMContentLoaded);
        // submitting earlier throws "$(...).button is not a function" and no request is sent
        await this.page.waitForLoadState('domcontentloaded');
        await this.btnAddToCart.click();
    }

    /**
     * Verifies the "Success: You have added ..." message is displayed
     * @returns Promise<boolean> - true if the success message is visible
     */
    async isConfirmationMessageVisible(): Promise<boolean> {
        try {
            await expect(this.msgSuccess).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking add-to-cart message: ${error}`);
            return false;
        }
    }

    /**
     * Opens the shopping cart from the top navigation
     * @returns Promise<ShoppingCartPage> - Instance of the shopping cart page
     */
    async clickShoppingCart(): Promise<ShoppingCartPage> {
        await this.lnkShoppingCart.click();
        return new ShoppingCartPage(this.page);
    }
}
