/**
 * Test Case: Customer registration validated across UI, Admin Portal and MySQL
 *
 * Tags: @master @regression @end-to-end @db
 *
 * Steps:
 * 1) Register a new customer with unique random data through the storefront
 * 2) Find and validate the same customer in the OpenCart Admin Portal
 * 3) Find and validate the same customer in the oc_customer MySQL table
 *
 * Notes:
 * - This store's registration form has no Telephone or Password Confirmation fields.
 * - Newly registered customers are created enabled (oc_customer.status = 1).
 * - Database connections are opened and always closed by utils/dbClient.ts (executeQuery).
 * - Registers on LOCAL_WEB_APP_URL (not WEB_APP_URL), the store whose admin and DB are checked.
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';
import { executeQuery } from '../../utils/dbClient.js';

/** Row selected from oc_customer */
interface CustomerRow {
    customer_id: number;
    firstname: string;
    lastname: string;
    email: string;
    status: number;
    date_added: Date | null;
}

const ADMIN_URL: string = process.env.ADMIN_APP_URL || 'http://localhost/opencart/upload/admin/index.php';
const ADMIN_USERNAME: string = process.env.ADMIN_USERNAME ?? '';
const ADMIN_PASSWORD: string = process.env.ADMIN_PASSWORD ?? '';

// Status OpenCart gives a newly registered customer in this store: enabled
const EXPECTED_STATUS: number = 1;

test.skip(
    process.env.SKIP_DB_TESTS === 'true'
        || !process.env.ADMIN_APP_URL
        || !process.env.ADMIN_USERNAME
        || !process.env.ADMIN_PASSWORD
        || !process.env.DB_HOST,
    'Requires a local OpenCart storefront, admin credentials, and MySQL configuration',
);

test('Customer registration validated in UI, Admin and DB @master @regression @end-to-end @db', async ({
    localHomePage: homePage,
    registrationPage,
    adminLoginPage,
    adminDashboardPage,
    adminCustomersPage,
    adminCustomerFormPage,
}) => {
    // Storefront + admin + DB journey: triple the default timeout for a slow local server
    test.slow();

    const customer = RandomDataUtil.generateCustomerRegistrationPayload();
    // Prefix with a timestamp so the email is unique on every run
    const email: string = `${Date.now()}_${customer.email}`.toLowerCase();
    const { firstName, lastName, password } = customer;

    await test.step('1) Register a new customer through the storefront', async () => {
        await homePage.clickMyAccount();
        await homePage.clickRegister();
        expect(await registrationPage.isRegistrationPageExists(), 'Registration page should be displayed').toBeTruthy();

        await registrationPage.completeRegistration({ firstName, lastName, email, password });

        const confirmationMsg: string = await registrationPage.getConfirmationMsg();
        expect(confirmationMsg, 'Registration should succeed').toBe('Your Account Has Been Created!');
    });

    await test.step('2) Verify the customer in the Admin Portal', async () => {
        expect(ADMIN_USERNAME, 'ADMIN_USERNAME must be set in .env').not.toBe('');
        expect(ADMIN_PASSWORD, 'ADMIN_PASSWORD must be set in .env').not.toBe('');

        await adminLoginPage.navigateTo(ADMIN_URL);
        expect(await adminLoginPage.isAdminLoginPageExists(), 'Admin login page should be displayed').toBeTruthy();

        await adminLoginPage.login(ADMIN_USERNAME, ADMIN_PASSWORD);
        expect(await adminDashboardPage.isDashboardPageExists(), 'Admin should be logged in').toBeTruthy();

        await adminDashboardPage.closeSecurityNotificationIfShown();
        await adminDashboardPage.navigateToCustomers();
        expect(await adminCustomersPage.isCustomersPageExists(), 'Admin Customers page should be displayed').toBeTruthy();

        await adminCustomersPage.filterByEmail(email);
        expect(await adminCustomersPage.isCustomerListed(email), `Customer ${email} should be listed in Admin`).toBeTruthy();
        expect(await adminCustomersPage.getCustomerRowCount(email), 'Exactly one customer should match the email').toBe(1);
        expect(await adminCustomersPage.getCustomerName(email), 'Admin list should show the customer name')
            .toBe(`${firstName} ${lastName}`);

        await adminCustomersPage.clickEdit(email);
        expect(await adminCustomerFormPage.isCustomerFormExists(), 'Customer edit form should be displayed').toBeTruthy();
        expect(await adminCustomerFormPage.getFirstName(), 'Admin First Name should match').toBe(firstName);
        expect(await adminCustomerFormPage.getLastName(), 'Admin Last Name should match').toBe(lastName);
        expect(await adminCustomerFormPage.getEmail(), 'Admin E-Mail should match').toBe(email);
        expect(await adminCustomerFormPage.isStatusEnabled(), 'Admin Status should be Enabled').toBe(EXPECTED_STATUS === 1);
    });

    await test.step('3) Verify the customer in the oc_customer table', async () => {
        const rows = await executeQuery(
            'SELECT customer_id, firstname, lastname, email, status, date_added FROM oc_customer WHERE email = ?',
            [email],
        ) as unknown as CustomerRow[];

        expect(rows.length, `Exactly one oc_customer row should exist for ${email}`).toBe(1);

        const row = rows[0] as CustomerRow;

        expect(row.firstname, 'DB firstname should match').toBe(firstName);
        expect(row.lastname, 'DB lastname should match').toBe(lastName);
        expect(row.email, 'DB email should match').toBe(email);
        expect(Number(row.status), 'DB status should match the registration status').toBe(EXPECTED_STATUS);
        expect(row.date_added, 'DB date_added should be set').toBeInstanceOf(Date);
        expect(Number.isNaN(row.date_added?.getTime()), 'DB date_added should be a valid date').toBeFalsy();
    });

    console.log(`✅ ✔️ Customer ${email} validated in UI, Admin and DB!`);
});
