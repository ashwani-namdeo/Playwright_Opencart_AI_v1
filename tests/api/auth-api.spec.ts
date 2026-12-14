/**
 * Test Cases: FakeStore Authentication API
 *
 * 1) Successful login  - POST AUTH_LOGIN with valid credentials returns 201 and a token
 * 2) Invalid login     - POST AUTH_LOGIN with invalid credentials returns 401 and an error message
 *
 * Tags: @master @sanity @regression @api
 */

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
    const API_USERNAME: string = process.env.API_USERNAME ?? '';
    const API_PASSWORD: string = process.env.API_PASSWORD ?? '';

    // ---------------------------------------------------------
    // POST - Successful Login
    // ---------------------------------------------------------

    test('POST - Login with valid credentials @master @sanity @api', async ({ request }) => {
        expect(API_USERNAME, 'API_USERNAME must be set in .env').not.toBe('');
        expect(API_PASSWORD, 'API_PASSWORD must be set in .env').not.toBe('');

        const response = await request.post(`${BASE_URL}${Routes.AUTH_LOGIN}`, {
            data: { username: API_USERNAME, password: API_PASSWORD },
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
        const payload = RandomDataUtil.generateInvalidLoginPayload();

        const response = await request.post(`${BASE_URL}${Routes.AUTH_LOGIN}`, { data: payload });

        expect(response.status(), 'Invalid login should return 401').toBe(401);

        // The API returns the error as plain text, not JSON
        const errorMessage: string = await response.text();

        expect(errorMessage, 'Invalid login error message').toBe('username or password is incorrect');
    });
});
