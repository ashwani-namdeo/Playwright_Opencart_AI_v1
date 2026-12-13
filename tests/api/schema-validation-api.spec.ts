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
    const PRODUCT_ID: number = Number(process.env.PRODUCT_ID ?? 1);
    const USER_ID: number = Number(process.env.USER_ID ?? 1);
    const CART_ID: number = Number(process.env.CART_ID ?? 1);

    /**
     * Validates a response body against a JSON schema file in api/schemas/
     * @param schemaPath - Path to the schema file
     * @param responseBody - Parsed response body
     * @returns string - Empty when valid, otherwise the validation errors
     */
    function validateSchema(schemaPath: string, responseBody: unknown): string {
        const ajv = new Ajv({ allErrors: true });
        const validate = ajv.compile(DataProvider.readJson(schemaPath));

        if (validate(responseBody)) {
            return '';
        }
        const errors: string = ajv.errorsText(validate.errors);
        console.log(`Schema validation errors (${schemaPath}): ${errors}`);
        return errors;
    }

    // ---------------------------------------------------------
    // GET - Schema Validation
    // ---------------------------------------------------------

    test('GET - Product Response Schema @master @regression @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_PRODUCT_BY_ID.replace('{id}', String(PRODUCT_ID))}`);

        expect(response.status(), 'Get product by ID should return 200').toBe(200);

        const errors: string = validateSchema('./api/schemas/product_api_schema.json', await response.json());

        expect(errors, 'Product response should match product_api_schema.json').toBe('');
    });

    test('GET - User Response Schema @master @regression @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_USER_BY_ID.replace('{id}', String(USER_ID))}`);

        expect(response.status(), 'Get user by ID should return 200').toBe(200);

        const errors: string = validateSchema('./api/schemas/user_api_schema.json', await response.json());

        expect(errors, 'User response should match user_api_schema.json').toBe('');
    });

    test('GET - Cart Response Schema @master @regression @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID))}`);

        expect(response.status(), 'Get cart by ID should return 200').toBe(200);

        const errors: string = validateSchema('./api/schemas/cart_api_schema.json', await response.json());

        expect(errors, 'Cart response should match cart_api_schema.json').toBe('');
    });
});
