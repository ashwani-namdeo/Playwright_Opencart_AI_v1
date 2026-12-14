/**
 * Test Cases: FakeStore Carts API
 *
 * GET    - All carts, cart by ID, carts by date range, user cart, carts with limit, sorted asc/desc
 * POST   - Create cart
 * PUT    - Update cart (product quantity changed)
 * DELETE - Delete cart
 * E2E    - Cart CRUD workflow (create → update → delete with the created ID)
 *
 * Note: FakeStore does not persist changes. A created cart always gets the next free ID,
 * and deleting it afterwards returns 200 with a null body.
 *
 * Tags: @master @sanity @regression @e2e @api
 */

import { test, expect } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import dotenv from 'dotenv';
import { Routes } from '../../api/endpoints/routes.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';

dotenv.config();

interface CartProduct {
    productId: number;
    quantity: number;
}

interface Cart {
    id: number;
    userId: number;
    date: string;
    products: CartProduct[];
}

test.describe('Carts API Tests', () => {

    // ---------------------------------------------------------
    // Configuration
    // ---------------------------------------------------------

    const BASE_URL: string = process.env.API_BASE_URL || Routes.BASE_URL;
    const CART_ID: number = Number(process.env.CART_ID || 1);
    const USER_ID: number = Number(process.env.USER_ID || 1);
    const LIMIT: number = Number(process.env.LIMIT || 3);
    const START_DATE: string = process.env.START_DATE || '2019-12-10';
    const END_DATE: string = process.env.END_DATE || '2020-10-10';

    /**
     * Gets cart IDs from a sorted carts request
     * @param request - Playwright API request context
     * @param order - "asc" or "desc"
     * @returns Cart IDs in the order returned by the API
     */
    async function getSortedCartIds(request: APIRequestContext, order: string): Promise<number[]> {
        const response = await request.get(`${BASE_URL}${Routes.GET_CARTS_SORTED.replace('{order}', order)}`);
        expect(response.status(), `Get carts sorted ${order} should return 200`).toBe(200);
        const carts: Cart[] = await response.json();
        return carts.map((cart: Cart) => cart.id);
    }

    // ---------------------------------------------------------
    // GET - All Carts
    // ---------------------------------------------------------

    test('GET - All Carts @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_CARTS}`);

        expect(response.status(), 'Get all carts should return 200').toBe(200);

        const carts: Cart[] = await response.json();

        expect(Array.isArray(carts), 'Response should be an array').toBeTruthy();
        expect(carts.length, 'At least one cart should be returned').toBeGreaterThan(0);
        carts.forEach((cart: Cart) => {
            expect(typeof cart.userId, `Cart ${cart.id} userId should be a number`).toBe('number');
            expect(Array.isArray(cart.products), `Cart ${cart.id} products should be an array`).toBeTruthy();
        });
    });

    // ---------------------------------------------------------
    // GET - Cart by ID
    // ---------------------------------------------------------

    test('GET - Cart by ID @master @sanity @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID))}`;

        const response = await request.get(url);

        expect(response.status(), 'Get cart by ID should return 200').toBe(200);

        const cart: Cart = await response.json();

        expect(cart.id, 'Returned cart ID should match the requested ID').toBe(CART_ID);
        expect(cart.products.length, 'Cart should contain products').toBeGreaterThan(0);
    });

    // ---------------------------------------------------------
    // GET - Carts by Date Range
    // ---------------------------------------------------------

    test('GET - Carts by Date Range @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_CARTS_BY_DATE_RANGE
            .replace('{startdate}', START_DATE)
            .replace('{enddate}', END_DATE)}`;

        const response = await request.get(url);

        expect(response.status(), 'Get carts by date range should return 200').toBe(200);

        const carts: Cart[] = await response.json();

        expect(Array.isArray(carts), 'Response should be an array').toBeTruthy();
        expect(carts.length, 'At least one cart should be in the date range').toBeGreaterThan(0);

        // Cart dates are ISO timestamps (e.g. "2020-03-02T00:00:00.000Z"); compare by calendar day
        carts.forEach((cart: Cart) => {
            const cartDay: string = cart.date.slice(0, 10);
            expect(cartDay >= START_DATE && cartDay <= END_DATE,
                `Cart ${cart.id} date ${cartDay} should be between ${START_DATE} and ${END_DATE}`).toBeTruthy();
        });
    });

    // ---------------------------------------------------------
    // GET - User Cart
    // ---------------------------------------------------------

    test('GET - User Cart @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_USER_CART.replace('{userId}', String(USER_ID))}`;

        const response = await request.get(url);

        expect(response.status(), 'Get user cart should return 200').toBe(200);

        const carts: Cart[] = await response.json();

        expect(Array.isArray(carts), 'Response should be an array').toBeTruthy();
        expect(carts.length, `User ${USER_ID} should have at least one cart`).toBeGreaterThan(0);
        carts.forEach((cart: Cart) => {
            expect(cart.userId, `Cart ${cart.id} should belong to user ${USER_ID}`).toBe(USER_ID);
        });
    });

    // ---------------------------------------------------------
    // GET - Carts with Limit
    // ---------------------------------------------------------

    test('GET - Carts with Limit @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_CARTS_WITH_LIMIT.replace('{limit}', String(LIMIT))}`;

        const response = await request.get(url);

        expect(response.status(), 'Get carts with limit should return 200').toBe(200);

        const carts: Cart[] = await response.json();

        expect(Array.isArray(carts), 'Response should be an array').toBeTruthy();
        expect(carts.length, `Exactly ${LIMIT} carts should be returned`).toBe(LIMIT);
    });

    // ---------------------------------------------------------
    // GET - Sorted Carts
    // ---------------------------------------------------------

    test('GET - Carts Sorted Ascending and Descending @master @regression @api', async ({ request }) => {
        await test.step('1) Ascending order', async () => {
            const ids: number[] = await getSortedCartIds(request, 'asc');
            expect(ids.length, 'At least one cart should be returned').toBeGreaterThan(0);
            expect(ids, 'Cart IDs should be in ascending order').toEqual([...ids].sort((a: number, b: number) => a - b));
        });

        await test.step('2) Descending order', async () => {
            const ids: number[] = await getSortedCartIds(request, 'desc');
            expect(ids.length, 'At least one cart should be returned').toBeGreaterThan(0);
            expect(ids, 'Cart IDs should be in descending order').toEqual([...ids].sort((a: number, b: number) => b - a));
        });
    });

    // ---------------------------------------------------------
    // POST - Create Cart
    // ---------------------------------------------------------

    test('POST - Create Cart @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateCartPayload(USER_ID);

        const response = await request.post(`${BASE_URL}${Routes.CREATE_CART}`, { data: payload });

        expect(response.status(), 'Create cart should return 201').toBe(201);

        const createdCart: Cart = await response.json();

        expect(typeof createdCart.id, 'A numeric cart ID should be returned').toBe('number');
        expect(createdCart.userId, 'Created cart should have the submitted user ID').toBe(USER_ID);
        expect(createdCart.products, 'Created cart should have the submitted products').toEqual(payload.products);
    });

    // ---------------------------------------------------------
    // PUT - Update Cart
    // ---------------------------------------------------------

    test('PUT - Update Cart @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.UPDATE_CART.replace('{id}', String(CART_ID))}`;
        const payload = RandomDataUtil.generateUpdatedCartPayload(USER_ID);
        const firstProduct: CartProduct = payload.products[0]!;
        // Change the quantity so the update is always different from the generated value
        const updatedQuantity: number = firstProduct.quantity + 1;
        payload.products[0] = { productId: firstProduct.productId, quantity: updatedQuantity };

        const response = await request.put(url, { data: payload });

        expect(response.status(), 'Update cart should return 200').toBe(200);

        const updatedCart: Cart = await response.json();

        expect(updatedCart.id, 'Updated cart ID should match the requested ID').toBe(CART_ID);
        expect(updatedCart.userId, 'Updated cart should have the submitted user ID').toBe(USER_ID);
        expect(updatedCart.products[0]?.quantity, 'Product quantity should be updated').toBe(updatedQuantity);
    });

    // ---------------------------------------------------------
    // DELETE - Delete Cart
    // ---------------------------------------------------------

    test('DELETE - Delete Cart @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.DELETE_CART.replace('{id}', String(CART_ID))}`;

        const response = await request.delete(url);

        expect(response.status(), 'Delete cart should return 200').toBe(200);

        // For an existing cart the API returns the deleted cart
        const deletedCart: Cart = await response.json();

        expect(deletedCart.id, 'Deleted cart ID should match the requested ID').toBe(CART_ID);
    });

    // ---------------------------------------------------------
    // E2E - Cart CRUD Workflow
    // ---------------------------------------------------------

    test('E2E - Cart CRUD Workflow @master @e2e @api', async ({ request }) => {
        let cartId: number = 0;
        let createdProducts: CartProduct[] = [];

        await test.step('1) Create a cart', async () => {
            const payload = RandomDataUtil.generateCartPayload(USER_ID);

            const response = await request.post(`${BASE_URL}${Routes.CREATE_CART}`, { data: payload });

            expect(response.status(), 'Create cart should return 201').toBe(201);

            const createdCart: Cart = await response.json();

            expect(typeof createdCart.id, 'A numeric cart ID should be returned').toBe('number');
            expect(createdCart.userId, 'Created cart should have the submitted user ID').toBe(USER_ID);
            expect(createdCart.products, 'Created cart should have the submitted products').toEqual(payload.products);
            cartId = createdCart.id;
            createdProducts = createdCart.products;
        });

        await test.step('2) Update the product quantity in the created cart', async () => {
            const firstProduct: CartProduct = createdProducts[0]!;
            const updatedQuantity: number = firstProduct.quantity + 1;
            const payload = {
                userId: USER_ID,
                date: RandomDataUtil.getCurrentDate(),
                products: [{ productId: firstProduct.productId, quantity: updatedQuantity }],
            };
            const url: string = `${BASE_URL}${Routes.UPDATE_CART.replace('{id}', String(cartId))}`;

            const response = await request.put(url, { data: payload });

            expect(response.status(), 'Update cart should return 200').toBe(200);

            const updatedCart: Cart = await response.json();

            expect(updatedCart.id, 'Updated cart ID should match the created ID').toBe(cartId);
            expect(updatedCart.products[0]?.quantity, 'Product quantity should be updated').toBe(updatedQuantity);
        });

        await test.step('3) Delete the created cart', async () => {
            const url: string = `${BASE_URL}${Routes.DELETE_CART.replace('{id}', String(cartId))}`;

            const response = await request.delete(url);

            expect(response.status(), 'Delete cart should return 200').toBe(200);
        });

        console.log(`✅ ✔️ Cart CRUD workflow completed for cart ID ${cartId}`);
    });
});
