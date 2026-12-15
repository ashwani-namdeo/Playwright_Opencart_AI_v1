/**
 * Mock of https://fakestoreapi.com for CI, where the real site returns 403 to GitHub-hosted runners.
 *
 * Playwright starts it (see webServer in playwright.config.ts) when MOCK_API=1.
 * Run it by hand with: node api/mock/server.ts
 *
 * Like the real API, writes are not saved: POST, PUT and DELETE only return what the API would answer,
 * so tests cannot affect each other. The seed data in ./data is a copy of the real API's data.
 */

import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';

type Entity = { id: number } & Record<string, unknown>;
type JsonObject = Record<string, unknown>;

const PORT: number = Number(process.env.MOCK_API_PORT || 4010);

function loadData(name: string): Entity[] {
    return JSON.parse(readFileSync(new URL(`./data/${name}.json`, import.meta.url), 'utf-8')) as Entity[];
}

const collections = new Map<string, Entity[]>(
    ['products', 'carts', 'users'].map((name: string): [string, Entity[]] => [name, loadData(name)]),
);

function sendJson(res: ServerResponse, status: number, body: unknown): void {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    // undefined means an empty body
    res.end(body === undefined ? '' : JSON.stringify(body));
}

function sendText(res: ServerResponse, status: number, body: string): void {
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(body);
}

async function readBody(req: IncomingMessage): Promise<JsonObject> {
    let text: string = '';
    for await (const chunk of req) {
        text += String(chunk);
    }
    return text ? (JSON.parse(text) as JsonObject) : {};
}

/**
 * Applies the startdate, enddate, sort and limit query parameters.
 * The real API limits products before sorting them, but sorts carts and users before limiting them.
 */
function applyQuery(items: Entity[], query: URLSearchParams, limitFirst: boolean): Entity[] {
    const startDate: string | null = query.get('startdate');
    const endDate: string | null = query.get('enddate');
    const limit: number = Number(query.get('limit')) || items.length;

    let result: Entity[] = items.filter((item: Entity) => {
        const day: string = String(item.date ?? '').slice(0, 10);
        return (!startDate || day >= startDate) && (!endDate || day <= endDate);
    });
    if (limitFirst) {
        result = result.slice(0, limit);
    }
    result.sort((a: Entity, b: Entity) => (query.get('sort') === 'desc' ? b.id - a.id : a.id - b.id));
    return result.slice(0, limit);
}

function login(res: ServerResponse, body: JsonObject): void {
    const user: Entity | undefined = collections.get('users')!.find(
        (item: Entity) => item.username === body.username && item.password === body.password,
    );
    if (user) {
        sendJson(res, 201, { token: `mock-token-${user.id}` });
    } else {
        sendText(res, 401, 'username or password is incorrect');
    }
}

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
    const [resource = '', key, value, ...rest] = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const route: string = `${req.method} ${url.pathname}`;

    if (route === 'POST /auth/login') {
        return login(res, await readBody(req));
    }

    const items: Entity[] | undefined = collections.get(resource);
    if (!items || rest.length > 0) {
        return sendText(res, 404, `Mock API has no route for ${route}`);
    }

    // /products, /carts, /users
    if (key === undefined) {
        if (req.method === 'GET') {
            return sendJson(res, 200, applyQuery(items, url.searchParams, resource === 'products'));
        }
        if (req.method === 'POST') {
            const body: JsonObject = await readBody(req);
            const id: number = items.length + (resource === 'carts' ? 4 : 1); // The real API returns 21, 11 and 11
            // The real API returns only the ID of a created user
            return sendJson(res, 201, resource === 'users' ? { id } : { id, ...body });
        }
    }

    // /products/categories, /products/category/{category}, /carts/user/{userId}
    if (req.method === 'GET' && resource === 'products' && key === 'categories' && value === undefined) {
        return sendJson(res, 200, [...new Set(items.map((item: Entity) => String(item.category)))].sort());
    }
    if (req.method === 'GET' && resource === 'products' && key === 'category' && value !== undefined) {
        const matches: Entity[] = items.filter((item: Entity) => item.category === value);
        return sendJson(res, 200, applyQuery(matches, url.searchParams, resource === 'products'));
    }
    if (req.method === 'GET' && resource === 'carts' && key === 'user' && value !== undefined) {
        const matches: Entity[] = items.filter((item: Entity) => item.userId === Number(value));
        return sendJson(res, 200, applyQuery(matches, url.searchParams, false));
    }

    // /products/{id}, /carts/{id}, /users/{id}
    if (key !== undefined && /^\d+$/.test(key) && value === undefined) {
        const id: number = Number(key);
        if (req.method === 'GET' || req.method === 'DELETE') {
            // For a missing item the real API sends an empty body for products and null for carts and users
            const missing: null | undefined = resource === 'products' ? undefined : null;
            return sendJson(res, 200, items.find((item: Entity) => item.id === id) ?? missing);
        }
        if (req.method === 'PUT') {
            const body: JsonObject = await readBody(req);
            // The real API does not return the ID of an updated user
            return sendJson(res, 200, resource === 'users' ? body : { id, ...body });
        }
    }

    sendText(res, 404, `Mock API has no route for ${route}`);
}

createServer((req: IncomingMessage, res: ServerResponse) => {
    handle(req, res).catch((error: unknown) => sendText(res, 400, `Mock API error: ${String(error)}`));
}).listen(PORT, '127.0.0.1', () => {
    console.log(`Mock API listening on http://127.0.0.1:${PORT}`);
});
