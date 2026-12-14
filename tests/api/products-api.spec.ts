/**
 * Test Cases: FakeStore Products API
 *
 * GET    - All products, product by ID, products with limit, sorted asc/desc,
 *          all categories, products by category
 * POST   - Create product
 * PUT    - Update product
 * DELETE - Delete product
 * E2E    - Product CRUD workflow (create → update → delete with the created ID)
 *
 * Note: FakeStore does not persist changes. A created product always gets the next free ID,
 * and deleting it afterwards returns 200 with an empty body.
 *
 * Tags: @master @sanity @regression @e2e @api
 */

import { test, expect } from '@playwright/test';
import dotenv from 'dotenv';
import { Routes } from '../../api/endpoints/routes.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';

dotenv.config();

interface Product {
    id: number;
    title: string;
    price: number;
    description: string;
    category: string;
    image: string;
}

test.describe('Products API Tests', () => {

    // ---------------------------------------------------------
    // Configuration
    // ---------------------------------------------------------

    const BASE_URL: string = process.env.API_BASE_URL || Routes.BASE_URL;
    const PRODUCT_ID: number = Number(process.env.PRODUCT_ID || 1);
    const LIMIT: number = Number(process.env.LIMIT || 3);
    const CATEGORY: string = 'electronics';

    /**
     * Checks the fields every product must have
     * @param product - Product from an API response
     */
    function verifyProductFields(product: Product): void {
        expect(typeof product.id, `Product id should be a number`).toBe('number');
        expect(typeof product.title, `Product ${product.id} title should be a string`).toBe('string');
        expect(product.title.length, `Product ${product.id} title should not be empty`).toBeGreaterThan(0);
        expect(typeof product.price, `Product ${product.id} price should be a number`).toBe('number');
        expect(product.price, `Product ${product.id} price should be positive`).toBeGreaterThan(0);
        expect(typeof product.category, `Product ${product.id} category should be a string`).toBe('string');
        expect(product.image, `Product ${product.id} image should be a URL`).toMatch(/^https?:\/\//);
    }

    // ---------------------------------------------------------
    // GET - All Products
    // ---------------------------------------------------------

    test('GET - All Products @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_PRODUCTS}`);

        expect(response.status(), 'Get all products should return 200').toBe(200);

        const products: Product[] = await response.json();

        expect(Array.isArray(products), 'Response should be an array').toBeTruthy();
        expect(products.length, 'At least one product should be returned').toBeGreaterThan(0);
        products.forEach((product: Product) => verifyProductFields(product));
    });

    // ---------------------------------------------------------
    // GET - Product by ID
    // ---------------------------------------------------------

    test('GET - Product by ID @master @sanity @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_PRODUCT_BY_ID.replace('{id}', String(PRODUCT_ID))}`;

        const response = await request.get(url);

        expect(response.status(), 'Get product by ID should return 200').toBe(200);

        const product: Product = await response.json();

        expect(product.id, 'Returned product ID should match the requested ID').toBe(PRODUCT_ID);
        verifyProductFields(product);
    });

    // ---------------------------------------------------------
    // GET - Products with Limit
    // ---------------------------------------------------------

    test('GET - Products with Limit @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_PRODUCTS_WITH_LIMIT.replace('{limit}', String(LIMIT))}`;

        const response = await request.get(url);

        expect(response.status(), 'Get products with limit should return 200').toBe(200);

        const products: Product[] = await response.json();

        expect(Array.isArray(products), 'Response should be an array').toBeTruthy();
        expect(products.length, `Exactly ${LIMIT} products should be returned`).toBe(LIMIT);
    });

    // ---------------------------------------------------------
    // GET - Sorted Products
    // ---------------------------------------------------------

    test('GET - Products Sorted Ascending @master @regression @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_PRODUCTS_SORTED.replace('{order}', 'asc')}`);

        expect(response.status(), 'Get sorted products should return 200').toBe(200);

        const products: Product[] = await response.json();
        const ids: number[] = products.map((product: Product) => product.id);
        const expectedIds: number[] = [...ids].sort((a: number, b: number) => a - b);

        expect(ids.length, 'At least one product should be returned').toBeGreaterThan(0);
        expect(ids, 'Product IDs should be in ascending order').toEqual(expectedIds);
    });

    test('GET - Products Sorted Descending @master @regression @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_PRODUCTS_SORTED.replace('{order}', 'desc')}`);

        expect(response.status(), 'Get sorted products should return 200').toBe(200);

        const products: Product[] = await response.json();
        const ids: number[] = products.map((product: Product) => product.id);
        const expectedIds: number[] = [...ids].sort((a: number, b: number) => b - a);

        expect(ids.length, 'At least one product should be returned').toBeGreaterThan(0);
        expect(ids, 'Product IDs should be in descending order').toEqual(expectedIds);
    });

    // ---------------------------------------------------------
    // GET - Categories
    // ---------------------------------------------------------

    test('GET - All Product Categories @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_CATEGORIES}`);

        expect(response.status(), 'Get all categories should return 200').toBe(200);

        const categories: string[] = await response.json();

        expect(Array.isArray(categories), 'Response should be an array').toBeTruthy();
        expect(categories.length, 'At least one category should be returned').toBeGreaterThan(0);
        expect(categories, `Categories should include "${CATEGORY}"`).toContain(CATEGORY);
    });

    test('GET - Products by Category @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_PRODUCTS_BY_CATEGORY.replace('{category}', CATEGORY)}`;

        const response = await request.get(url);

        expect(response.status(), 'Get products by category should return 200').toBe(200);

        const products: Product[] = await response.json();

        expect(Array.isArray(products), 'Response should be an array').toBeTruthy();
        expect(products.length, `At least one "${CATEGORY}" product should be returned`).toBeGreaterThan(0);
        products.forEach((product: Product) => {
            expect(product.category, `Product ${product.id} should belong to "${CATEGORY}"`).toBe(CATEGORY);
        });
    });

    // ---------------------------------------------------------
    // POST - Create Product
    // ---------------------------------------------------------

    test('POST - Create Product @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateProductPayload();

        const response = await request.post(`${BASE_URL}${Routes.CREATE_PRODUCT}`, { data: payload });

        expect(response.status(), 'Create product should return 201').toBe(201);

        const createdProduct: Product = await response.json();

        expect(typeof createdProduct.id, 'A numeric product ID should be returned').toBe('number');
        expect(createdProduct, 'Created product should contain the submitted data').toMatchObject(payload);
    });

    // ---------------------------------------------------------
    // PUT - Update Product
    // ---------------------------------------------------------

    test('PUT - Update Product @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateUpdatedProductPayload();
        const url: string = `${BASE_URL}${Routes.UPDATE_PRODUCT.replace('{id}', String(PRODUCT_ID))}`;

        const response = await request.put(url, { data: payload });

        expect(response.status(), 'Update product should return 200').toBe(200);

        const updatedProduct: Product = await response.json();

        expect(updatedProduct.id, 'Updated product ID should match the requested ID').toBe(PRODUCT_ID);
        expect(updatedProduct, 'Updated product should contain the new values').toMatchObject(payload);
        expect(updatedProduct.title, 'Updated title should start with "Updated "').toMatch(/^Updated /);
    });

    // ---------------------------------------------------------
    // DELETE - Delete Product
    // ---------------------------------------------------------

    test('DELETE - Delete Product @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.DELETE_PRODUCT.replace('{id}', String(PRODUCT_ID))}`;

        const response = await request.delete(url);

        expect(response.status(), 'Delete product should return 200').toBe(200);

        // For an existing product the API returns the deleted product
        const deletedProduct: Product = await response.json();

        expect(deletedProduct.id, 'Deleted product ID should match the requested ID').toBe(PRODUCT_ID);
    });

    // ---------------------------------------------------------
    // E2E - Product CRUD Workflow
    // ---------------------------------------------------------

    test('E2E - Product CRUD Workflow @master @e2e @api', async ({ request }) => {
        let productId: number = 0;

        await test.step('1) Create a product', async () => {
            const payload = RandomDataUtil.generateProductPayload();

            const response = await request.post(`${BASE_URL}${Routes.CREATE_PRODUCT}`, { data: payload });

            expect(response.status(), 'Create product should return 201').toBe(201);

            const createdProduct: Product = await response.json();

            expect(typeof createdProduct.id, 'A numeric product ID should be returned').toBe('number');
            expect(createdProduct, 'Created product should contain the submitted data').toMatchObject(payload);
            productId = createdProduct.id;
        });

        await test.step('2) Update the created product', async () => {
            const payload = RandomDataUtil.generateUpdatedProductPayload();
            const url: string = `${BASE_URL}${Routes.UPDATE_PRODUCT.replace('{id}', String(productId))}`;

            const response = await request.put(url, { data: payload });

            expect(response.status(), 'Update product should return 200').toBe(200);

            const updatedProduct: Product = await response.json();

            expect(updatedProduct.id, 'Updated product ID should match the created ID').toBe(productId);
            expect(updatedProduct, 'Updated product should contain the new values').toMatchObject(payload);
        });

        await test.step('3) Delete the created product', async () => {
            const url: string = `${BASE_URL}${Routes.DELETE_PRODUCT.replace('{id}', String(productId))}`;

            const response = await request.delete(url);

            expect(response.status(), 'Delete product should return 200').toBe(200);
        });

        console.log(`✅ ✔️ Product CRUD workflow completed for product ID ${productId}`);
    });
});
