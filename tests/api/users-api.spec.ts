import { test, expect } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import dotenv from 'dotenv';
import { Routes } from '../../api/endpoints/routes.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';

dotenv.config();

/** User as returned by the FakeStore API */
interface User {
    id: number;
    email: string;
    username: string;
    password: string;
    name: { firstname: string; lastname: string };
    phone: string;
}

test.describe('Users API Tests', () => {

    // ---------------------------------------------------------
    // Configuration
    // ---------------------------------------------------------

    const BASE_URL: string = process.env.API_BASE_URL || Routes.BASE_URL;
    const USER_ID: number = Number(process.env.USER_ID ?? 1);
    const LIMIT: number = Number(process.env.LIMIT ?? 3);

    /**
     * Fetches users sorted in the given order and returns their IDs
     * @param request - Playwright API request context
     * @param order - 'asc' or 'desc'
     * @returns Promise<number[]> - User IDs in the order returned
     */
    async function getSortedUserIds(request: APIRequestContext, order: 'asc' | 'desc'): Promise<number[]> {
        const response = await request.get(`${BASE_URL}${Routes.GET_USERS_SORTED.replace('{order}', order)}`);

        expect(response.status(), `Get users sorted ${order} should return 200`).toBe(200);

        const users: User[] = await response.json();
        return users.map((user: User) => user.id);
    }

    // ---------------------------------------------------------
    // GET - Users
    // ---------------------------------------------------------

    test('GET - All Users @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_USERS}`);

        expect(response.status(), 'Get all users should return 200').toBe(200);

        const users: User[] = await response.json();

        expect(Array.isArray(users), 'Response should be an array').toBeTruthy();
        expect(users.length, 'At least one user should be returned').toBeGreaterThan(0);
        users.forEach((user: User) => {
            expect(typeof user.id, 'Each user should have a numeric id').toBe('number');
            expect(typeof user.username, `User ${user.id} should have a username`).toBe('string');
            expect(typeof user.email, `User ${user.id} should have an email`).toBe('string');
        });
    });

    test('GET - User by ID @master @sanity @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_USER_BY_ID.replace('{id}', String(USER_ID))}`;
        const response = await request.get(url);

        expect(response.status(), 'Get user by ID should return 200').toBe(200);

        const user: User = await response.json();

        expect(user.id, 'Returned user ID should match the requested ID').toBe(USER_ID);
        expect(user.email, 'User should have an email address').toContain('@');
    });

    test('GET - Users with Limit @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_USERS_WITH_LIMIT.replace('{limit}', String(LIMIT))}`;
        const response = await request.get(url);

        expect(response.status(), 'Get users with limit should return 200').toBe(200);

        const users: User[] = await response.json();

        expect(Array.isArray(users), 'Response should be an array').toBeTruthy();
        expect(users.length, `Exactly ${LIMIT} users should be returned`).toBe(LIMIT);
    });

    test('GET - Users Sorted Ascending @master @regression @api', async ({ request }) => {
        const ids: number[] = await getSortedUserIds(request, 'asc');

        expect(ids.length, 'At least one user should be returned').toBeGreaterThan(0);
        expect(ids, 'User IDs should be in ascending order').toEqual([...ids].sort((a: number, b: number) => a - b));
    });

    test('GET - Users Sorted Descending @master @regression @api', async ({ request }) => {
        const ids: number[] = await getSortedUserIds(request, 'desc');

        expect(ids.length, 'At least one user should be returned').toBeGreaterThan(0);
        expect(ids, 'User IDs should be in descending order').toEqual([...ids].sort((a: number, b: number) => b - a));
    });

    // ---------------------------------------------------------
    // POST / PUT / DELETE - User CRUD
    // ---------------------------------------------------------

    test('POST - Create User @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateUserPayload();

        const response = await request.post(`${BASE_URL}${Routes.CREATE_USER}`, { data: payload });

        expect(response.status(), 'Create user should return 201').toBe(201);

        // The API contract for create user returns only the generated ID
        const created: { id: number } = await response.json();

        expect(typeof created.id, 'A numeric user ID should be returned').toBe('number');
        expect(created.id, 'User ID should be positive').toBeGreaterThan(0);
    });

    test('PUT - Update User @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateUserUpdatePayload();
        const url: string = `${BASE_URL}${Routes.UPDATE_USER.replace('{id}', String(USER_ID))}`;

        const response = await request.put(url, { data: payload });

        expect(response.status(), 'Update user should return 200').toBe(200);

        const updated: Partial<User> = await response.json();

        expect(updated, 'Response should contain the updated user data').toMatchObject(payload);
        expect(updated.username, 'Username should be updated').toBe(payload.username);
    });

    test('DELETE - Delete User @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.DELETE_USER.replace('{id}', String(USER_ID))}`;

        const response = await request.delete(url);

        expect(response.status(), 'Delete user should return 200').toBe(200);

        // For an existing user the API returns the deleted user
        const deleted: User = await response.json();

        expect(deleted.id, 'Deleted user ID should match the requested ID').toBe(USER_ID);
    });

    // ---------------------------------------------------------
    // Workflow - User CRUD (create → update → delete)
    // ---------------------------------------------------------

    test('Workflow - User CRUD @master @regression @end-to-end @api', async ({ request }) => {
        const createPayload = RandomDataUtil.generateUserPayload();
        const updatePayload = RandomDataUtil.generateUserUpdatePayload();
        let userId: number = 0;

        await test.step('1) Create a user', async () => {
            const response = await request.post(`${BASE_URL}${Routes.CREATE_USER}`, { data: createPayload });

            expect(response.status(), 'Create user should return 201').toBe(201);

            const created: { id: number } = await response.json();

            expect(typeof created.id, 'A numeric user ID should be returned').toBe('number');
            userId = created.id;
        });

        await test.step('2) Update the same user', async () => {
            const url: string = `${BASE_URL}${Routes.UPDATE_USER.replace('{id}', String(userId))}`;
            const response = await request.put(url, { data: updatePayload });

            expect(response.status(), 'Update user should return 200').toBe(200);

            const updated: Partial<User> = await response.json();

            expect(updated, 'Response should contain the updated user data').toMatchObject(updatePayload);
        });

        await test.step('3) Delete the same user', async () => {
            const url: string = `${BASE_URL}${Routes.DELETE_USER.replace('{id}', String(userId))}`;
            const response = await request.delete(url);

            // FakeStore does not persist created users, so no user body is returned for them
            expect(response.status(), 'Delete user should return 200').toBe(200);
        });

        console.log(`✅ User CRUD workflow completed for user ID ${userId}`);
    });
});
