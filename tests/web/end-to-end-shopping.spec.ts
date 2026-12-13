/**
 * Test Case: End-to-End Shopping Flow
 *
 * Tags: @master @regression @end-to-end @web
 *
 * Steps:
 * 1) Open the application
 * 2) Register a new customer using dynamically generated unique data
 * 3) Verify successful registration
 * 4) Log out
 * 5) Log in again using the newly created credentials and verify authentication
 * 6) Search for a known product
 * 7) Open the product details page
 * 8) Add the product to the cart
 * 9) Open the shopping cart
 * 10) Verify product, quantity, price and cart total
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';
import { Helper } from '../../utils/helper.js';

test('End-to-end shopping flow test @master @regression @end-to-end @web', async ({
    homePage,
    registrationPage,
    logoutPage,
    loginPage,
    myAccountPage,
    searchResultsPage,
    productPage,
    shoppingCartPage,
}) => {
    // Long journey (~15 page loads): triple the default test timeout so a slow local server doesn't cut it short
    test.slow();

    const customer = RandomDataUtil.generateCustomerRegistrationPayload();
    // Prefix with a timestamp so the email is unique on every run
    const email: string = `${Date.now()}_${customer.email}`;
    const { productName, productQuantity, totalPrice } = Helper.getProductDetails();
    let productPrice: string = '';

    await test.step('1) Open the application', async () => {
        expect(await homePage.isHomePageExists()).toBeTruthy();
    });

    await test.step('2) Register a new customer with unique data', async () => {
        await homePage.clickMyAccount();
        await homePage.clickRegister();
        expect(await registrationPage.isRegistrationPageExists()).toBeTruthy();

        await registrationPage.completeRegistration({
            firstName: customer.firstName,
            lastName: customer.lastName,
            email,
            password: customer.password,
        });
    });

    await test.step('3) Verify successful registration', async () => {
        const confirmationMsg: string = await registrationPage.getConfirmationMsg();
        expect(confirmationMsg).toBe('Your Account Has Been Created!');
    });

    await test.step('4) Log out', async () => {
        await homePage.clickMyAccount();
        await homePage.clickLogout();
        expect(await logoutPage.isLogoutPageExists()).toBeTruthy();

        await logoutPage.clickContinue();
        expect(await homePage.isHomePageExists()).toBeTruthy();

        await homePage.clickMyAccount();
        expect(await homePage.isLoginOptionAvailable()).toBeTruthy();
        expect(await homePage.isLogoutOptionAvailable()).toBeFalsy();
    });

    await test.step('5) Log in again with the new credentials', async () => {
        await homePage.clickLogin();
        expect(await loginPage.isLoginPageExists()).toBeTruthy();

        await loginPage.login(email, customer.password);
        expect(await myAccountPage.isMyAccountPageExists()).toBeTruthy();
    });

    await test.step('6) Search for a known product', async () => {
        await homePage.enterProductName(productName);
        await homePage.clickSearch();
        expect(await searchResultsPage.isSearchResultsPageExists()).toBeTruthy();
        expect(await searchResultsPage.isProductExist(productName)).toBeTruthy();
    });

    await test.step('7) Open the product details page', async () => {
        await searchResultsPage.selectProduct(productName);
        expect(await productPage.isProductPageExists(productName)).toBeTruthy();
        productPrice = await productPage.getProductPrice();
        expect(productPrice).toBe(totalPrice);
    });

    await test.step('8) Add the product to the cart', async () => {
        await productPage.setQuantity(productQuantity);
        await productPage.addToCart();
        expect(await productPage.isConfirmationMessageVisible()).toBeTruthy();
    });

    await test.step('9) Open the shopping cart', async () => {
        await productPage.clickShoppingCart();
        expect(await shoppingCartPage.isShoppingCartPageExists()).toBeTruthy();
    });

    await test.step('10) Verify product, quantity, price and cart total', async () => {
        expect(await shoppingCartPage.isProductInCart(productName)).toBeTruthy();
        expect(await shoppingCartPage.getProductQuantity(productName)).toBe(productQuantity);

        const unitPrice: string = await shoppingCartPage.getUnitPrice(productName);
        expect(unitPrice).toBe(productPrice);

        const productTotal: string = await shoppingCartPage.getProductTotal(productName);
        expect(Helper.convertPriceToNumber(productTotal)).toBeCloseTo(
            Helper.convertPriceToNumber(unitPrice) * Number(productQuantity),
            2,
        );

        const cartTotal: string = await shoppingCartPage.getCartTotal();
        expect(cartTotal).toBe(totalPrice);
    });

    console.log('✅ ✔️ End-to-end shopping flow completed successfully!');
});
