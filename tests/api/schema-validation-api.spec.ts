/**
 * Test Cases: FakeStore JSON Schema Validation
 *
 * 1) Product response (GET_PRODUCT_BY_ID) matches api/schemas/product_api_schema.json
 * 2) User response    (GET_USER_BY_ID)    matches api/schemas/user_api_schema.json
 * 3) Cart response    (GET_CART_BY_ID)    matches api/schemas/cart_api_schema.json
 *
 * Tags: @master @regression @api
 */

import { test, expect } from '@playwright/test';
import { Ajv } from 'ajv';
import dotenv from 'dotenv';
import { Routes } from '../../api/endpoints/routes.js';
import { DataProvider } from '../../utils/DataReader.js';

dotenv.config();

test.describe('Schema Validation API Tests', () => {

    // ---------------------------------------------------------
    // Configuration
    // ---------------------------------------------------------

    const BASE_URL: string = process.env.API_BASE_URL || Routes.BASE_URL;
    const PRODUCT_ID: number = Number(process.env.PRODUCT_ID || 1);
    const USER_ID: number = Number(process.env.USER_ID || 1);
    const CART_ID: number = Number(process.env.CART_ID || 1);

    /**
     * Validates a response body against a JSON schema file
     * @param schemaPath - Path to the schema file
     * @param responseBody - Parsed response body
     */
    function verifySchema(schemaPath: string, responseBody: unknown): void {
        const ajv = new Ajv({ allErrors: true });
        const validate = ajv.compile(DataProvider.readJson(schemaPath));
        const isValid: boolean = validate(responseBody);

        if (!isValid) {
            console.log(`Schema validation errors for ${schemaPath}:`, validate.errors);
        }
        expect(isValid, `Response should match ${schemaPath}: ${ajv.errorsText(validate.errors)}`).toBeTruthy();
    }

    // ---------------------------------------------------------
    // Product Schema
    // ---------------------------------------------------------

    test('SCHEMA - Product Response @master @regression @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_PRODUCT_BY_ID.replace('{id}', String(PRODUCT_ID))}`);

        expect(response.status(), 'Get product by ID should return 200').toBe(200);

        verifySchema('./api/schemas/product_api_schema.json', await response.json());
    });

    // ---------------------------------------------------------
    // User Schema
    // ---------------------------------------------------------

    test('SCHEMA - User Response @master @regression @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_USER_BY_ID.replace('{id}', String(USER_ID))}`);

        expect(response.status(), 'Get user by ID should return 200').toBe(200);

        verifySchema('./api/schemas/user_api_schema.json', await response.json());
    });

    // ---------------------------------------------------------
    // Cart Schema
    // ---------------------------------------------------------

    test('SCHEMA - Cart Response @master @regression @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID))}`);

        expect(response.status(), 'Get cart by ID should return 200').toBe(200);

        verifySchema('./api/schemas/cart_api_schema.json', await response.json());
    });
});
