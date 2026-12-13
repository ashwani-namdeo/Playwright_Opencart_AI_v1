import { test, expect } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import dotenv from 'dotenv';
import { Routes } from '../../api/endpoints/routes.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';

dotenv.config();

/** Cart item as returned by the FakeStore API */
interface CartProduct {
    productId: number;
    quantity: number;
}

/** Cart as returned by the FakeStore API */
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
    const CART_ID: number = Number(process.env.CART_ID ?? 1);
    const USER_ID: number = Number(process.env.USER_ID ?? 1);
    const LIMIT: number = Number(process.env.LIMIT ?? 3);
    const START_DATE: string = process.env.START_DATE ?? '2019-12-10';
    const END_DATE: string = process.env.END_DATE ?? '2020-10-10';

    /**
     * Fetches carts sorted in the given order and returns their IDs
     * @param request - Playwright API request context
     * @param order - 'asc' or 'desc'
     * @returns Promise<number[]> - Cart IDs in the order returned
     */
    async function getSortedCartIds(request: APIRequestContext, order: 'asc' | 'desc'): Promise<number[]> {
        const response = await request.get(`${BASE_URL}${Routes.GET_CARTS_SORTED.replace('{order}', order)}`);

        expect(response.status(), `Get carts sorted ${order} should return 200`).toBe(200);

        const carts: Cart[] = await response.json();
        return carts.map((cart: Cart) => cart.id);
    }

    // ---------------------------------------------------------
    // GET - Carts
    // ---------------------------------------------------------

    test('GET - All Carts @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_CARTS}`);

        expect(response.status(), 'Get all carts should return 200').toBe(200);

        const carts: Cart[] = await response.json();

        expect(Array.isArray(carts), 'Response should be an array').toBeTruthy();
        expect(carts.length, 'At least one cart should be returned').toBeGreaterThan(0);
        carts.forEach((cart: Cart) => {
            expect(typeof cart.id, 'Each cart should have a numeric id').toBe('number');
            expect(Array.isArray(cart.products), `Cart ${cart.id} should have a products array`).toBeTruthy();
        });
    });

    test('GET - Cart by ID @master @sanity @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID))}`;
        const response = await request.get(url);

        expect(response.status(), 'Get cart by ID should return 200').toBe(200);

        const cart: Cart = await response.json();

        expect(cart.id, 'Returned cart ID should match the requested ID').toBe(CART_ID);
        expect(cart.products.length, 'Cart should contain products').toBeGreaterThan(0);
    });

    test('GET - Carts by Date Range @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_CARTS_BY_DATE_RANGE
            .replace('{startdate}', START_DATE)
            .replace('{enddate}', END_DATE)}`;
        const response = await request.get(url);

        expect(response.status(), 'Get carts by date range should return 200').toBe(200);

        const carts: Cart[] = await response.json();

        expect(Array.isArray(carts), 'Response should be an array').toBeTruthy();

        // Cart dates are ISO timestamps; the end date is inclusive (until end of day)
        const start: number = new Date(`${START_DATE}T00:00:00.000Z`).getTime();
        const end: number = new Date(`${END_DATE}T23:59:59.999Z`).getTime();

        carts.forEach((cart: Cart) => {
            const cartDate: number = new Date(cart.date).getTime();
            expect(cartDate, `Cart ${cart.id} date ${cart.date} should be on/after ${START_DATE}`).toBeGreaterThanOrEqual(start);
            expect(cartDate, `Cart ${cart.id} date ${cart.date} should be on/before ${END_DATE}`).toBeLessThanOrEqual(end);
        });
    });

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

    test('GET - Carts with Limit @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_CARTS_WITH_LIMIT.replace('{limit}', String(LIMIT))}`;
        const response = await request.get(url);

        expect(response.status(), 'Get carts with limit should return 200').toBe(200);

        const carts: Cart[] = await response.json();

        expect(Array.isArray(carts), 'Response should be an array').toBeTruthy();
        expect(carts.length, `Exactly ${LIMIT} carts should be returned`).toBe(LIMIT);
    });

    test('GET - Carts Sorted Ascending @master @regression @api', async ({ request }) => {
        const ids: number[] = await getSortedCartIds(request, 'asc');

        expect(ids.length, 'At least one cart should be returned').toBeGreaterThan(0);
        expect(ids, 'Cart IDs should be in ascending order').toEqual([...ids].sort((a: number, b: number) => a - b));
    });

    test('GET - Carts Sorted Descending @master @regression @api', async ({ request }) => {
        const ids: number[] = await getSortedCartIds(request, 'desc');

        expect(ids.length, 'At least one cart should be returned').toBeGreaterThan(0);
        expect(ids, 'Cart IDs should be in descending order').toEqual([...ids].sort((a: number, b: number) => b - a));
    });

    // ---------------------------------------------------------
    // POST / PUT / DELETE - Cart CRUD
    // ---------------------------------------------------------

    test('POST - Create Cart @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateCartPayload(USER_ID);

        const response = await request.post(`${BASE_URL}${Routes.CREATE_CART}`, { data: payload });

        expect(response.status(), 'Create cart should return 201').toBe(201);

        const created: Cart = await response.json();

        expect(typeof created.id, 'A cart ID should be returned').toBe('number');
        expect(created.userId, 'Cart should belong to the submitted user').toBe(USER_ID);
        expect(created.products, 'Cart should contain the submitted products').toEqual(payload.products);
    });

    test('PUT - Update Cart @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.UPDATE_CART.replace('{id}', String(CART_ID))}`;
        let original: Cart = { id: 0, userId: 0, date: '', products: [] };

        await test.step('1) Read the current cart', async () => {
            const response = await request.get(`${BASE_URL}${Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID))}`);
            expect(response.status(), 'Get cart by ID should return 200').toBe(200);
            original = await response.json();
        });

        await test.step('2) Update the cart with a changed product quantity', async () => {
            // Increase every quantity by 1 so the change is guaranteed
            const updatedProducts: CartProduct[] = original.products.map((product: CartProduct) => ({
                productId: product.productId,
                quantity: product.quantity + 1,
            }));
            const payload = { userId: original.userId, date: RandomDataUtil.getCurrentDate(), products: updatedProducts };

            const response = await request.put(url, { data: payload });

            expect(response.status(), 'Update cart should return 200').toBe(200);

            const updated: Cart = await response.json();

            expect(updated.id, 'Updated cart ID should match the requested ID').toBe(CART_ID);
            expect(updated.products, 'Response should contain the updated products').toEqual(updatedProducts);
            expect(updated.products[0]?.quantity, 'First product quantity should have changed')
                .not.toBe(original.products[0]?.quantity);
        });
    });

    test('DELETE - Delete Cart @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.DELETE_CART.replace('{id}', String(CART_ID))}`;

        const response = await request.delete(url);

        expect(response.status(), 'Delete cart should return 200').toBe(200);

        // For an existing cart the API returns the deleted cart
        const deleted: Cart = await response.json();

        expect(deleted.id, 'Deleted cart ID should match the requested ID').toBe(CART_ID);
    });

    // ---------------------------------------------------------
    // Workflow - Cart CRUD (create → update → delete)
    // ---------------------------------------------------------

    test('Workflow - Cart CRUD @master @regression @end-to-end @api', async ({ request }) => {
        const createPayload = RandomDataUtil.generateCartPayload(USER_ID);
        let cartId: number = 0;
        let createdProducts: CartProduct[] = [];

        await test.step('1) Create a cart', async () => {
            const response = await request.post(`${BASE_URL}${Routes.CREATE_CART}`, { data: createPayload });

            expect(response.status(), 'Create cart should return 201').toBe(201);

            const created: Cart = await response.json();

            expect(typeof created.id, 'A cart ID should be returned').toBe('number');
            expect(created.userId, 'Cart should belong to the submitted user').toBe(USER_ID);
            expect(created.products, 'Cart should contain the submitted products').toEqual(createPayload.products);
            cartId = created.id;
            createdProducts = created.products;
        });

        await test.step('2) Update the same cart with a changed quantity', async () => {
            const updatedProducts: CartProduct[] = createdProducts.map((product: CartProduct) => ({
                productId: product.productId,
                quantity: product.quantity + 1,
            }));
            const url: string = `${BASE_URL}${Routes.UPDATE_CART.replace('{id}', String(cartId))}`;

            const response = await request.put(url, {
                data: { userId: USER_ID, date: createPayload.date, products: updatedProducts },
            });

            expect(response.status(), 'Update cart should return 200').toBe(200);

            const updated: Cart = await response.json();

            expect(updated.id, 'Updated cart ID should match the created ID').toBe(cartId);
            expect(updated.products, 'Response should contain the updated quantities').toEqual(updatedProducts);
        });

        await test.step('3) Delete the same cart', async () => {
            const url: string = `${BASE_URL}${Routes.DELETE_CART.replace('{id}', String(cartId))}`;
            const response = await request.delete(url);

            // FakeStore does not persist created carts, so no cart body is returned for them
            expect(response.status(), 'Delete cart should return 200').toBe(200);
        });

        console.log(`✅ Cart CRUD workflow completed for cart ID ${cartId}`);
    });
});
