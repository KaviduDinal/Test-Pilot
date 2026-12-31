import { drizzle } from "drizzle-orm/mysql2";
import mysql, { type Pool } from "mysql2/promise";
import * as schema from "@/db/schema";

const globalForMysql = globalThis as typeof globalThis & {
  mysqlPool?: Pool;
};

function getPool() {
  const uri = process.env.MYSQL_URL;
  if (!uri) {
    throw new Error("MYSQL_URL is not configured");
  }

  if (!globalForMysql.mysqlPool) {
    globalForMysql.mysqlPool = mysql.createPool(uri);
  }

  return globalForMysql.mysqlPool;
}

export function getDb() {
  return drizzle(getPool(), { schema, mode: "default" });
}

export * from "@/db/schema";
