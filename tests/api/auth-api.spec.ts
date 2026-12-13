import { test, expect } from '@playwright/test';
import dotenv from 'dotenv';
import { Routes } from '../../api/endpoints/routes.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';

dotenv.config();

test.describe('Auth API Tests', () => {

    // ---------------------------------------------------------
    // Configuration
    // ---------------------------------------------------------

    const BASE_URL: string = process.env.API_BASE_URL || Routes.BASE_URL;
    const USERNAME: string = process.env.API_USERNAME ?? '';
    const PASSWORD: string = process.env.API_PASSWORD ?? '';

    // ---------------------------------------------------------
    // POST - Successful Login
    // ---------------------------------------------------------

    test('POST - Login with valid credentials @master @sanity @regression @api', async ({ request }) => {
        expect(USERNAME, 'API_USERNAME must be set in .env').not.toBe('');
        expect(PASSWORD, 'API_PASSWORD must be set in .env').not.toBe('');

        const response = await request.post(`${BASE_URL}${Routes.AUTH_LOGIN}`, {
            data: { username: USERNAME, password: PASSWORD },
        });

        expect(response.status(), 'Valid login should return 201').toBe(201);

        const responseBody: { token: string } = await response.json();

        expect(responseBody, 'Response should contain a token').toHaveProperty('token');
        expect(typeof responseBody.token, 'Token should be a string').toBe('string');
        expect(responseBody.token.length, 'Token should not be empty').toBeGreaterThan(0);
    });

    // ---------------------------------------------------------
    // POST - Invalid Login
    // ---------------------------------------------------------

    test('POST - Login with invalid credentials @master @regression @api', async ({ request }) => {
        const invalidCredentials = RandomDataUtil.generateInvalidLoginPayload();

        const response = await request.post(`${BASE_URL}${Routes.AUTH_LOGIN}`, {
            data: invalidCredentials,
        });

        expect(response.status(), 'Invalid login should return 401').toBe(401);

        // The API returns the error as plain text, not JSON
        const errorMessage: string = await response.text();

        expect(errorMessage, 'Invalid login should return the expected error').toBe('username or password is incorrect');
    });
});
