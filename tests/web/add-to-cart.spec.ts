/**
 * Test Case: Add Product to Cart
 *
 * Tags: @master @regression @web
 *
 * Steps:
 * 1) Open the application and search for a known product
 * 2) Open the product details page and verify the details are displayed
 * 3) Set the quantity and click Add to Cart
 * 4) Verify the success message
 * 5) Open the shopping cart
 * 6) Verify the product is present with the requested quantity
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

    await test.step('1) Search for a known product', async () => {
        await homePage.enterProductName(productName);
        await homePage.clickSearch();
        expect(await searchResultsPage.isProductExist(productName)).toBeTruthy();
    });

    await test.step('2) Open the product details page', async () => {
        await searchResultsPage.selectProduct(productName);
        expect(await productPage.isProductPageExists(productName)).toBeTruthy();
    });

    await test.step('3) Set the quantity and add to cart', async () => {
        await productPage.setQuantity(productQuantity);
        await productPage.addToCart();
    });

    await test.step('4) Verify the success message', async () => {
        expect(await productPage.isConfirmationMessageVisible()).toBeTruthy();
    });

    await test.step('5) Open the shopping cart', async () => {
        await productPage.clickShoppingCart();
        expect(await shoppingCartPage.isShoppingCartPageExists()).toBeTruthy();
    });

    await test.step('6) Verify the product and quantity in the cart', async () => {
        expect(await shoppingCartPage.isProductInCart(productName)).toBeTruthy();
        expect(await shoppingCartPage.getProductQuantity(productName)).toBe(productQuantity);
    });

    console.log('✅ ✔️ Product added to cart successfully!');
});
