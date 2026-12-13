import { test, expect } from '@playwright/test';
import dotenv from 'dotenv';
import { Routes } from '../../api/endpoints/routes.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';

dotenv.config();

/** Product as returned by the FakeStore API */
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
    const PRODUCT_ID: number = Number(process.env.PRODUCT_ID ?? 1);
    const LIMIT: number = Number(process.env.LIMIT ?? 3);
    const CATEGORY: string = 'electronics';

    /**
     * Checks the important fields every product must have
     * @param product - Product to validate
     */
    function validateProductFields(product: Product): void {
        expect(typeof product.id, `Product id should be a number`).toBe('number');
        expect(typeof product.title, `Product ${product.id} title should be a string`).toBe('string');
        expect(product.title.length, `Product ${product.id} title should not be empty`).toBeGreaterThan(0);
        expect(typeof product.price, `Product ${product.id} price should be a number`).toBe('number');
        expect(product.price, `Product ${product.id} price should be positive`).toBeGreaterThan(0);
        expect(typeof product.category, `Product ${product.id} category should be a string`).toBe('string');
        expect(typeof product.image, `Product ${product.id} image should be a string`).toBe('string');
        expect(product.image, `Product ${product.id} image should be a URL`).toMatch(/^https?:\/\//);
    }

    // ---------------------------------------------------------
    // GET - Products
    // ---------------------------------------------------------

    test('GET - All Products @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_PRODUCTS}`);

        expect(response.status(), 'Get all products should return 200').toBe(200);

        const products: Product[] = await response.json();

        expect(Array.isArray(products), 'Response should be an array').toBeTruthy();
        expect(products.length, 'At least one product should be returned').toBeGreaterThan(0);
        products.forEach((product: Product) => validateProductFields(product));
    });

    test('GET - Product by ID @master @sanity @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_PRODUCT_BY_ID.replace('{id}', String(PRODUCT_ID))}`;
        const response = await request.get(url);

        expect(response.status(), 'Get product by ID should return 200').toBe(200);

        const product: Product = await response.json();

        expect(product.id, 'Returned product ID should match the requested ID').toBe(PRODUCT_ID);
        validateProductFields(product);
    });

    test('GET - Products with Limit @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_PRODUCTS_WITH_LIMIT.replace('{limit}', String(LIMIT))}`;
        const response = await request.get(url);

        expect(response.status(), 'Get products with limit should return 200').toBe(200);

        const products: Product[] = await response.json();

        expect(Array.isArray(products), 'Response should be an array').toBeTruthy();
        expect(products.length, `Exactly ${LIMIT} products should be returned`).toBe(LIMIT);
    });

    test('GET - Products Sorted Ascending @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_PRODUCTS_SORTED.replace('{order}', 'asc')}`;
        const response = await request.get(url);

        expect(response.status(), 'Get products sorted asc should return 200').toBe(200);

        const products: Product[] = await response.json();
        const ids: number[] = products.map((product: Product) => product.id);
        const expectedIds: number[] = [...ids].sort((a: number, b: number) => a - b);

        expect(ids.length, 'At least one product should be returned').toBeGreaterThan(0);
        expect(ids, 'Product IDs should be in ascending order').toEqual(expectedIds);
    });

    test('GET - Products Sorted Descending @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_PRODUCTS_SORTED.replace('{order}', 'desc')}`;
        const response = await request.get(url);

        expect(response.status(), 'Get products sorted desc should return 200').toBe(200);

        const products: Product[] = await response.json();
        const ids: number[] = products.map((product: Product) => product.id);
        const expectedIds: number[] = [...ids].sort((a: number, b: number) => b - a);

        expect(ids.length, 'At least one product should be returned').toBeGreaterThan(0);
        expect(ids, 'Product IDs should be in descending order').toEqual(expectedIds);
    });

    test('GET - All Product Categories @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_CATEGORIES}`);

        expect(response.status(), 'Get all categories should return 200').toBe(200);

        const categories: string[] = await response.json();

        expect(Array.isArray(categories), 'Response should be an array').toBeTruthy();
        expect(categories.length, 'Category list should not be empty').toBeGreaterThan(0);
        categories.forEach((category: string) => {
            expect(typeof category, 'Each category should be a string').toBe('string');
        });
    });

    test('GET - Products by Category @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_PRODUCTS_BY_CATEGORY.replace('{category}', CATEGORY)}`;
        const response = await request.get(url);

        expect(response.status(), 'Get products by category should return 200').toBe(200);

        const products: Product[] = await response.json();

        expect(Array.isArray(products), 'Response should be an array').toBeTruthy();
        expect(products.length, `At least one '${CATEGORY}' product should be returned`).toBeGreaterThan(0);
        products.forEach((product: Product) => {
            expect(product.category, `Product ${product.id} should belong to '${CATEGORY}'`).toBe(CATEGORY);
        });
    });

    // ---------------------------------------------------------
    // POST / PUT / DELETE - Product CRUD
    // ---------------------------------------------------------

    test('POST - Create Product @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateProductPayload();

        const response = await request.post(`${BASE_URL}${Routes.CREATE_PRODUCT}`, { data: payload });

        expect(response.status(), 'Create product should return 201').toBe(201);

        const created: Product = await response.json();

        expect(typeof created.id, 'A product ID should be returned').toBe('number');
        expect(created, 'Response should contain the submitted product data').toMatchObject(payload);
    });

    test('PUT - Update Product @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateUpdatedProductPayload();
        const url: string = `${BASE_URL}${Routes.UPDATE_PRODUCT.replace('{id}', String(PRODUCT_ID))}`;

        const response = await request.put(url, { data: payload });

        expect(response.status(), 'Update product should return 200').toBe(200);

        const updated: Product = await response.json();

        expect(updated.id, 'Returned product ID should match the requested ID').toBe(PRODUCT_ID);
        expect(updated, 'Response should contain the updated product data').toMatchObject(payload);
    });

    test('DELETE - Delete Product @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.DELETE_PRODUCT.replace('{id}', String(PRODUCT_ID))}`;

        const response = await request.delete(url);

        expect(response.status(), 'Delete product should return 200').toBe(200);

        // For an existing product the API returns the deleted product
        const deleted: Product = await response.json();

        expect(deleted.id, 'Deleted product ID should match the requested ID').toBe(PRODUCT_ID);
    });

    // ---------------------------------------------------------
    // Workflow - Product CRUD (create → update → delete)
    // ---------------------------------------------------------

    test('Workflow - Product CRUD @master @regression @end-to-end @api', async ({ request }) => {
        const createPayload = RandomDataUtil.generateProductPayload();
        const updatePayload = RandomDataUtil.generateUpdatedProductPayload();
        let productId: number = 0;

        await test.step('1) Create a product', async () => {
            const response = await request.post(`${BASE_URL}${Routes.CREATE_PRODUCT}`, { data: createPayload });

            expect(response.status(), 'Create product should return 201').toBe(201);

            const created: Product = await response.json();

            expect(typeof created.id, 'A product ID should be returned').toBe('number');
            productId = created.id;
        });

        await test.step('2) Update the same product', async () => {
            const url: string = `${BASE_URL}${Routes.UPDATE_PRODUCT.replace('{id}', String(productId))}`;
            const response = await request.put(url, { data: updatePayload });

            expect(response.status(), 'Update product should return 200').toBe(200);

            const updated: Product = await response.json();

            expect(updated.id, 'Updated product ID should match the created ID').toBe(productId);
            expect(updated, 'Response should contain the updated product data').toMatchObject(updatePayload);
        });

        await test.step('3) Delete the same product', async () => {
            const url: string = `${BASE_URL}${Routes.DELETE_PRODUCT.replace('{id}', String(productId))}`;
            const response = await request.delete(url);

            // FakeStore does not persist created products, so no body is returned for them
            expect(response.status(), 'Delete product should return 200').toBe(200);
        });

        console.log(`✅ Product CRUD workflow completed for product ID ${productId}`);
    });
});
