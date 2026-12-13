import { expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';

export class ShoppingCartPage {
    private readonly page: Page;

    // Locators
    private readonly headingShoppingCart: Locator;
    private readonly rowCartHeader: Locator;
    private readonly rowCartTotal: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators
        this.headingShoppingCart = page.getByRole('heading', { name: /^Shopping Cart/, level: 1 });
        // Cart columns differ between OpenCart versions, so they are looked up by header text:
        //   4.x: Image | Product | Quantity | Unit Price | Total            (<th> headers)
        //   3.x: Image | Product Name | Model | Quantity | Unit Price | Total (<td> headers)
        this.rowCartHeader = page.getByRole('row').filter({ hasText: 'Unit Price' });
        // The summary label is "Total" in 4.x and "Total:" in 3.x. Requiring a price in the row
        // skips the cart header row, which also has a "Total" column.
        this.rowCartTotal = page
            .getByRole('row')
            .filter({ has: page.getByRole('cell', { name: /^Total:?$/ }) })
            .filter({ hasText: /\d+\.\d{2}/ });
    }

    /**
     * Returns the cart table row for the given product
     * @param productName - Exact product name
     * @returns Locator - The product row
     */
    private productRow(productName: string): Locator {
        return this.page.getByRole('row').filter({
            has: this.page.getByRole('link', { name: productName, exact: true }),
        });
    }

    /**
     * Finds the position of a cart column by its header text
     * @param header - Column header, e.g. "Unit Price"
     * @returns Promise<number> - Zero-based column index
     */
    private async columnIndex(header: string): Promise<number> {
        const headerCells: Locator = this.rowCartHeader
            .getByRole('columnheader')
            .or(this.rowCartHeader.getByRole('cell'));
        const headers: string[] = (await headerCells.allTextContents()).map((text: string) => text.trim());
        const index: number = headers.indexOf(header);
        if (index === -1) {
            throw new Error(`Cart column "${header}" not found. Columns: ${headers.join(' | ')}`);
        }
        return index;
    }

    /**
     * Gets the text of a product row cell by column header
     * @param productName - Exact product name
     * @param header - Column header, e.g. "Unit Price"
     * @returns Promise<string> - Trimmed cell text
     */
    private async getProductCell(productName: string, header: string): Promise<string> {
        const index: number = await this.columnIndex(header);
        return (await this.productRow(productName).getByRole('cell').nth(index).textContent())?.trim() ?? '';
    }

    /**
     * Verifies the shopping cart page is displayed
     * @returns Promise<boolean> - true if the "Shopping Cart" heading is displayed
     */
    async isShoppingCartPageExists(): Promise<boolean> {
        try {
            await expect(this.headingShoppingCart).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking shopping cart page: ${error}`);
            return false;
        }
    }

    /**
     * Verifies the given product is present in the cart
     * @param productName - Exact product name
     * @returns Promise<boolean> - true if the product row is visible
     */
    async isProductInCart(productName: string): Promise<boolean> {
        try {
            await expect(this.productRow(productName)).toBeVisible();
            return true;
        } catch (error) {
            console.log(`Error checking product in cart: ${error}`);
            return false;
        }
    }

    /**
     * Gets the quantity entered for the given product
     * @param productName - Exact product name
     * @returns Promise<string> - Quantity value
     */
    async getProductQuantity(productName: string): Promise<string> {
        return await this.productRow(productName).getByRole('textbox').inputValue();
    }

    /**
     * Gets the unit price shown for the given product.
     * Call after the cart is displayed (e.g. after isProductInCart()).
     * @param productName - Exact product name
     * @returns Promise<string> - Unit price text, e.g. "$602.00"
     */
    async getUnitPrice(productName: string): Promise<string> {
        return await this.getProductCell(productName, 'Unit Price');
    }

    /**
     * Gets the line total shown for the given product.
     * Call after the cart is displayed (e.g. after isProductInCart()).
     * @param productName - Exact product name
     * @returns Promise<string> - Line total text, e.g. "$602.00"
     */
    async getProductTotal(productName: string): Promise<string> {
        return await this.getProductCell(productName, 'Total');
    }

    /**
     * Gets the cart grand total ("Total" row in the cart summary)
     * @returns Promise<string> - Cart total text, e.g. "$602.00"
     */
    async getCartTotal(): Promise<string> {
        return (await this.rowCartTotal.getByRole('cell').last().textContent())?.trim() ?? '';
    }
}
