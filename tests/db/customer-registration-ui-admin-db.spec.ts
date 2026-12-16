/**
 * Test Case: Customer Registration – UI + Admin Portal + MySQL
 *
 * Tags: @master @regression @db
 *
 * Steps:
 * 1) Register a new customer with unique random data on the local storefront
 * 2) Log in to the Admin Portal, search Customers by the email and verify
 *    first name, last name, email and status on the customer form
 * 3) Query oc_customer by the email and verify exactly one matching record with
 *    firstname, lastname, email, status and date_added
 *
 * The storefront, Admin Portal and database must share the same OpenCart installation:
 * LOCAL_WEB_APP_URL, ADMIN_APP_URL and DB_* in .env.
 * CI machines and containers normally have no such installation, so when CI is set the test
 * is skipped unless RUN_DB_TESTS=1.
 * The created customer is deleted from the database after the test so runs stay repeatable.
 */

// using custom fixtures
import { test, expect } from '../../fixtures/pageFixtures.js';
import dotenv from 'dotenv';
import { RandomDataUtil } from '../../utils/dataGenerator.js';
import { executeQuery } from '../../utils/dbClient.js';
import type { RegistrationData } from '../../pages/RegistrationPage.js';

dotenv.config();

interface CustomerRow {
    customer_id: number;
    firstname: string;
    lastname: string;
    email: string;
    status: number;
    date_added: Date | null;
}

test.describe('Customer Registration UI + Admin + DB Tests', () => {

    test.skip(
        !!process.env.CI && process.env.RUN_DB_TESTS !== '1',
        'Needs a local OpenCart store, Admin Portal and MySQL. Set RUN_DB_TESTS=1 to run it in CI.',
    );

    // ---------------------------------------------------------
    // Configuration
    // ---------------------------------------------------------

    const ADMIN_APP_URL: string = process.env.ADMIN_APP_URL || 'http://localhost/opencart/upload/admin/index.php';
    const ADMIN_USERNAME: string = process.env.ADMIN_USERNAME ?? '';
    const ADMIN_PASSWORD: string = process.env.ADMIN_PASSWORD ?? '';
    // The default customer group needs no approval, so a new registration is enabled (status = 1)
    const EXPECTED_STATUS: number = 1;

    let registeredEmail: string = '';

    // ---------------------------------------------------------
    // Cleanup – remove the customer created by the test
    // ---------------------------------------------------------

    test.afterEach(async () => {
        if (registeredEmail === '') {
            return;
        }
        // Registration writes oc_customer and oc_customer_ip
        await executeQuery(
            'DELETE FROM oc_customer_ip WHERE customer_id IN (SELECT customer_id FROM oc_customer WHERE email = ?)',
            [registeredEmail],
        );
        await executeQuery('DELETE FROM oc_customer WHERE email = ?', [registeredEmail]);
        console.log(`🧹 Removed test customer ${registeredEmail} from the database`);
        registeredEmail = '';
    });

    test('Customer registration verified in UI, Admin Portal and DB @master @regression @db', async ({
        localHomePage,
        registrationPage,
        adminLoginPage,
        adminDashboardPage,
        adminCustomersPage,
        adminCustomerFormPage,
    }) => {
        expect(ADMIN_USERNAME, 'ADMIN_USERNAME must be set in .env').not.toBe('');
        expect(ADMIN_PASSWORD, 'ADMIN_PASSWORD must be set in .env').not.toBe('');

        const customer: RegistrationData = {
            firstName: RandomDataUtil.getFirstName(),
            lastName: RandomDataUtil.getLastName(),
            email: RandomDataUtil.getEmail().toLowerCase(),
            telephone: RandomDataUtil.getPhoneNumber(),
            password: RandomDataUtil.getPassword(),
        };

        await test.step('1) Register the customer on the storefront', async () => {
            await localHomePage.clickMyAccount();
            await localHomePage.clickRegister();
            expect(await registrationPage.isRegistrationPageExists(), 'Registration page should be displayed').toBeTruthy();

            await registrationPage.completeRegistration(customer);
            const confirmationMsg: string = await registrationPage.getConfirmationMsg();
            expect(confirmationMsg, 'Account-created confirmation').toBe('Your Account Has Been Created!');

            // From here on the customer exists and must be cleaned up
            registeredEmail = customer.email;
        });

        await test.step('2) Verify the customer in the Admin Portal', async () => {
            await adminLoginPage.navigateTo(ADMIN_APP_URL);
            expect(await adminLoginPage.isAdminLoginPageExists(), 'Admin login page should be displayed').toBeTruthy();
            await adminLoginPage.login(ADMIN_USERNAME, ADMIN_PASSWORD);
            expect(await adminDashboardPage.isDashboardPageExists(), 'Admin dashboard should be displayed').toBeTruthy();
            await adminDashboardPage.closeSecurityNotificationIfShown();

            await adminDashboardPage.navigateToCustomers();
            expect(await adminCustomersPage.isCustomersPageExists(), 'Customers page should be displayed').toBeTruthy();

            await adminCustomersPage.filterByEmail(customer.email);
            expect(await adminCustomersPage.isCustomerListed(customer.email),
                `Customer ${customer.email} should be listed in Admin`).toBeTruthy();
            expect(await adminCustomersPage.getCustomerRowCount(customer.email),
                'Exactly one customer should match the email in Admin').toBe(1);
            expect(await adminCustomersPage.getCustomerName(customer.email), 'Admin list customer name')
                .toBe(`${customer.firstName} ${customer.lastName}`);

            await adminCustomersPage.clickEdit(customer.email);
            expect(await adminCustomerFormPage.isCustomerFormExists(), 'Customer form should be displayed').toBeTruthy();
            expect(await adminCustomerFormPage.getFirstName(), 'Admin first name').toBe(customer.firstName);
            expect(await adminCustomerFormPage.getLastName(), 'Admin last name').toBe(customer.lastName);
            expect(await adminCustomerFormPage.getEmail(), 'Admin email').toBe(customer.email);
            expect(await adminCustomerFormPage.isStatusEnabled(), 'Admin status should be Enabled').toBeTruthy();
        });

        await test.step('3) Verify the customer in MySQL (oc_customer)', async () => {
            const rows = await executeQuery(
                'SELECT customer_id, firstname, lastname, email, status, date_added FROM oc_customer WHERE email = ?',
                [customer.email],
            ) as CustomerRow[];

            expect(rows.length, `Exactly one oc_customer row should exist for ${customer.email}`).toBe(1);

            const row: CustomerRow = rows[0]!;
            expect(row.firstname, 'DB firstname').toBe(customer.firstName);
            expect(row.lastname, 'DB lastname').toBe(customer.lastName);
            expect(row.email, 'DB email').toBe(customer.email);
            expect(row.status, 'DB status').toBe(EXPECTED_STATUS);
            expect(row.date_added, 'DB date_added should be set').toBeInstanceOf(Date);
            expect(Number.isNaN(row.date_added!.getTime()), 'DB date_added should be a valid date').toBeFalsy();
        });

        console.log(`✅ ✔️ Customer ${customer.email} verified in the UI, Admin Portal and database`);
    });
});
