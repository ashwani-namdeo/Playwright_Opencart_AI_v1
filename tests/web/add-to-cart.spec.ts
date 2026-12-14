/**
 * Test Case: Add Product to Cart
 *
 * Tags: @master @regression @web
 *
 * Steps:
 * 1) Open the application and search for a known product
 * 2) Open the product details page and verify it
 * 3) Set the quantity and click Add to Cart
 * 4) Verify the "Success: You have added ..." message
 * 5) Open the shopping cart and verify the product and its quantity
 *
 * Runs as a guest, so every run starts with an empty cart (a logged-in customer's cart is kept between sessions).
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { Helper } from '../../utils/helper.js';

test('Add product to cart test @master @regression @web', async ({
    homePage,
    searchResultsPage,
    productPage,
    shoppingCartPage,
}) => {
    const { productName, productQuantity } = Helper.getProductDetails();

    await test.step('1) Search for the product', async () => {
        await homePage.enterProductName(productName);
        await homePage.clickSearch();
        expect(await searchResultsPage.isProductExist(productName)).toBeTruthy();
    });

    await test.step('2) Open the product details page', async () => {
        await searchResultsPage.selectProduct(productName);
        expect(await productPage.isProductPageExists(productName)).toBeTruthy();
    });

    await test.step('3) Set the quantity and add the product to the cart', async () => {
        await productPage.setQuantity(productQuantity);
        await productPage.addToCart();
        expect(await productPage.isConfirmationMessageVisible()).toBeTruthy();
    });

    await test.step('4) Verify the product and quantity in the shopping cart', async () => {
        await productPage.clickShoppingCart();
        expect(await shoppingCartPage.isShoppingCartPageExists()).toBeTruthy();
        expect(await shoppingCartPage.isProductInCart(productName)).toBeTruthy();
        expect(await shoppingCartPage.getProductQuantity(productName)).toBe(productQuantity);
    });

    console.log(`✅ ✔️ ${productQuantity} x ${productName} added to the cart successfully!`);
});
