import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export async function executeQuery(sql: string, params?: any[]) {
    const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;

    // Only pass the settings that are defined in .env (required by "exactOptionalPropertyTypes")
    const connection = await mysql.createConnection({
        ...(DB_HOST !== undefined ? { host: DB_HOST } : {}),
        ...(DB_PORT ? { port: Number(DB_PORT) } : {}),
        ...(DB_USER !== undefined ? { user: DB_USER } : {}),
        ...(DB_PASSWORD !== undefined ? { password: DB_PASSWORD } : {}),
        ...(DB_NAME !== undefined ? { database: DB_NAME } : {}),
    });

    try {
        const [result] = await connection.execute(sql, params);
        return result;
    } finally {
        // Always release the connection, even when the query fails
        await connection.end();
    }
}