/**
 * Test Cases: FakeStore Users API
 *
 * GET    - All users, user by ID, users with limit, sorted asc/desc
 * POST   - Create user
 * PUT    - Update user
 * DELETE - Delete user
 * E2E    - User CRUD workflow (create → update → delete with the created ID)
 *
 * Note: FakeStore does not persist changes. Creating a user returns only the new ID,
 * an update returns the submitted fields without an ID, and deleting a created user returns null.
 *
 * Tags: @master @sanity @regression @e2e @api
 */

import { test, expect } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import dotenv from 'dotenv';
import { Routes } from '../../api/endpoints/routes.js';
import { RandomDataUtil } from '../../utils/dataGenerator.js';

dotenv.config();

interface User {
    id: number;
    email: string;
    username: string;
}

test.describe('Users API Tests', () => {

    // ---------------------------------------------------------
    // Configuration
    // ---------------------------------------------------------

    const BASE_URL: string = process.env.API_BASE_URL || Routes.BASE_URL;
    const USER_ID: number = Number(process.env.USER_ID || 1);
    const LIMIT: number = Number(process.env.LIMIT || 3);

    /**
     * Gets user IDs from a sorted users request
     * @param request - Playwright API request context
     * @param order - "asc" or "desc"
     * @returns User IDs in the order returned by the API
     */
    async function getSortedUserIds(request: APIRequestContext, order: string): Promise<number[]> {
        const response = await request.get(`${BASE_URL}${Routes.GET_USERS_SORTED.replace('{order}', order)}`);
        expect(response.status(), `Get users sorted ${order} should return 200`).toBe(200);
        const users: User[] = await response.json();
        return users.map((user: User) => user.id);
    }

    // ---------------------------------------------------------
    // GET - All Users
    // ---------------------------------------------------------

    test('GET - All Users @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_USERS}`);

        expect(response.status(), 'Get all users should return 200').toBe(200);

        const users: User[] = await response.json();

        expect(Array.isArray(users), 'Response should be an array').toBeTruthy();
        expect(users.length, 'At least one user should be returned').toBeGreaterThan(0);
        users.forEach((user: User) => {
            expect(typeof user.id, 'User id should be a number').toBe('number');
            expect(user.email, `User ${user.id} email should look like an email`).toContain('@');
        });
    });

    // ---------------------------------------------------------
    // GET - User by ID
    // ---------------------------------------------------------

    test('GET - User by ID @master @sanity @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_USER_BY_ID.replace('{id}', String(USER_ID))}`;

        const response = await request.get(url);

        expect(response.status(), 'Get user by ID should return 200').toBe(200);

        const user: User = await response.json();

        expect(user.id, 'Returned user ID should match the requested ID').toBe(USER_ID);
        expect(user.username.length, 'Username should not be empty').toBeGreaterThan(0);
    });

    // ---------------------------------------------------------
    // GET - Users with Limit
    // ---------------------------------------------------------

    test('GET - Users with Limit @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.GET_USERS_WITH_LIMIT.replace('{limit}', String(LIMIT))}`;

        const response = await request.get(url);

        expect(response.status(), 'Get users with limit should return 200').toBe(200);

        const users: User[] = await response.json();

        expect(Array.isArray(users), 'Response should be an array').toBeTruthy();
        expect(users.length, `Exactly ${LIMIT} users should be returned`).toBe(LIMIT);
    });

    // ---------------------------------------------------------
    // GET - Sorted Users
    // ---------------------------------------------------------

    test('GET - Users Sorted Ascending and Descending @master @regression @api', async ({ request }) => {
        await test.step('1) Ascending order', async () => {
            const ids: number[] = await getSortedUserIds(request, 'asc');
            expect(ids.length, 'At least one user should be returned').toBeGreaterThan(0);
            expect(ids, 'User IDs should be in ascending order').toEqual([...ids].sort((a: number, b: number) => a - b));
        });

        await test.step('2) Descending order', async () => {
            const ids: number[] = await getSortedUserIds(request, 'desc');
            expect(ids.length, 'At least one user should be returned').toBeGreaterThan(0);
            expect(ids, 'User IDs should be in descending order').toEqual([...ids].sort((a: number, b: number) => b - a));
        });
    });

    // ---------------------------------------------------------
    // POST - Create User
    // ---------------------------------------------------------

    test('POST - Create User @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateUserPayload();

        const response = await request.post(`${BASE_URL}${Routes.CREATE_USER}`, { data: payload });

        expect(response.status(), 'Create user should return 201').toBe(201);

        // The API contract for a created user is { id }
        const createdUser: { id: number } = await response.json();

        expect(typeof createdUser.id, 'A numeric user ID should be returned').toBe('number');
        expect(createdUser.id, 'Generated user ID should be positive').toBeGreaterThan(0);
    });

    // ---------------------------------------------------------
    // PUT - Update User
    // ---------------------------------------------------------

    test('PUT - Update User @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateUserUpdatePayload();
        const url: string = `${BASE_URL}${Routes.UPDATE_USER.replace('{id}', String(USER_ID))}`;

        const response = await request.put(url, { data: payload });

        expect(response.status(), 'Update user should return 200').toBe(200);

        const updatedUser: User = await response.json();

        expect(updatedUser, 'Updated user should contain the new values').toMatchObject(payload);
        expect(updatedUser.username, 'Updated username should start with "updated-"').toMatch(/^updated-/);
    });

    // ---------------------------------------------------------
    // DELETE - Delete User
    // ---------------------------------------------------------

    test('DELETE - Delete User @master @regression @api', async ({ request }) => {
        const url: string = `${BASE_URL}${Routes.DELETE_USER.replace('{id}', String(USER_ID))}`;

        const response = await request.delete(url);

        expect(response.status(), 'Delete user should return 200').toBe(200);

        // For an existing user the API returns the deleted user
        const deletedUser: User = await response.json();

        expect(deletedUser.id, 'Deleted user ID should match the requested ID').toBe(USER_ID);
    });

    // ---------------------------------------------------------
    // E2E - User CRUD Workflow
    // ---------------------------------------------------------

    test('E2E - User CRUD Workflow @master @e2e @api', async ({ request }) => {
        let userId: number = 0;

        await test.step('1) Create a user', async () => {
            const payload = RandomDataUtil.generateUserPayload();

            const response = await request.post(`${BASE_URL}${Routes.CREATE_USER}`, { data: payload });

            expect(response.status(), 'Create user should return 201').toBe(201);

            const createdUser: { id: number } = await response.json();

            expect(typeof createdUser.id, 'A numeric user ID should be returned').toBe('number');
            userId = createdUser.id;
        });

        await test.step('2) Update the created user', async () => {
            const payload = RandomDataUtil.generateUserUpdatePayload();
            const url: string = `${BASE_URL}${Routes.UPDATE_USER.replace('{id}', String(userId))}`;

            const response = await request.put(url, { data: payload });

            expect(response.status(), 'Update user should return 200').toBe(200);

            const updatedUser: User = await response.json();

            expect(updatedUser, 'Updated user should contain the new values').toMatchObject(payload);
        });

        await test.step('3) Delete the created user', async () => {
            const url: string = `${BASE_URL}${Routes.DELETE_USER.replace('{id}', String(userId))}`;

            const response = await request.delete(url);

            expect(response.status(), 'Delete user should return 200').toBe(200);
        });

        console.log(`✅ ✔️ User CRUD workflow completed for user ID ${userId}`);
    });
});
