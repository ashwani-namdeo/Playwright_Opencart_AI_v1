/**
 * Test Case: End-to-End Shopping Flow
 *
 * Tags: @master @e2e @regression @web
 *
 * Steps:
 * 1) Register a new customer with unique random data and verify the confirmation
 * 2) Log out
 * 3) Log in again with the new credentials and verify the My Account page
 * 4) Search for a known product and open its details page
 * 5) Add the product to the cart
 * 6) Open the cart and verify the product, quantity, unit price, line total and cart total
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';
import { Helper } from '../../utils/helper.js';
import type { RegistrationData } from '../../pages/RegistrationPage.js';

test('End-to-end shopping test @master @e2e @regression @web', async ({
    homePage,
    registrationPage,
    loginPage,
    myAccountPage,
    logoutPage,
    searchResultsPage,
    productPage,
    shoppingCartPage,
}) => {
    const { productName, productQuantity, totalPrice } = Helper.getProductDetails();
    const userData: RegistrationData = {
        firstName: RandomDataUtil.getFirstName(),
        lastName: RandomDataUtil.getLastName(),
        email: RandomDataUtil.getEmail(),
        telephone: RandomDataUtil.getPhoneNumber(),
        password: RandomDataUtil.getPassword(),
    };
    let productPrice: string = '';

    await test.step('1) Register a new customer', async () => {
        await homePage.clickMyAccount();
        await homePage.clickRegister();
        expect(await registrationPage.isRegistrationPageExists()).toBeTruthy();
        await registrationPage.completeRegistration(userData);
        expect(await registrationPage.getConfirmationMsg()).toBe('Your Account Has Been Created!');
    });

    await test.step('2) Log out', async () => {
        await homePage.clickMyAccount();
        await homePage.clickLogout();
        expect(await logoutPage.isLogoutPageExists()).toBeTruthy();
        await logoutPage.clickContinue();
        expect(await homePage.isHomePageExists()).toBeTruthy();
    });

    await test.step('3) Log in again with the new credentials', async () => {
        await homePage.clickMyAccount();
        await homePage.clickLogin();
        expect(await loginPage.isLoginPageExists()).toBeTruthy();
        await loginPage.login(userData.email, userData.password);
        expect(await myAccountPage.isMyAccountPageExists()).toBeTruthy();
    });

    await test.step('4) Search for the product and open its details page', async () => {
        await homePage.enterProductName(productName);
        await homePage.clickSearch();
        expect(await searchResultsPage.isProductExist(productName)).toBeTruthy();
        await searchResultsPage.selectProduct(productName);
        expect(await productPage.isProductPageExists(productName)).toBeTruthy();
        productPrice = await productPage.getProductPrice();
    });

    await test.step('5) Add the product to the cart', async () => {
        await productPage.setQuantity(productQuantity);
        await productPage.addToCart();
        expect(await productPage.isConfirmationMessageVisible()).toBeTruthy();
    });

    await test.step('6) Verify the shopping cart', async () => {
        await productPage.clickShoppingCart();
        expect(await shoppingCartPage.isShoppingCartPageExists()).toBeTruthy();
        expect(await shoppingCartPage.isProductInCart(productName)).toBeTruthy();
        expect(await shoppingCartPage.getProductQuantity(productName)).toBe(productQuantity);

        const unitPrice: string = await shoppingCartPage.getUnitPrice(productName);
        expect(unitPrice).toBe(productPrice);

        const lineTotal: number = Helper.convertPriceToNumber(await shoppingCartPage.getProductTotal(productName));
        expect(lineTotal).toBeCloseTo(Helper.convertPriceToNumber(unitPrice) * Number(productQuantity), 2);

        expect(await shoppingCartPage.getCartTotal()).toBe(totalPrice);
    });

    console.log(`✅ ✔️ End-to-end shopping journey completed for ${userData.email}!`);
});
