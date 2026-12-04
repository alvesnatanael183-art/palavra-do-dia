import { and, desc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, personalNotes, userHistory, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;
let _themeColumnChecked = false;

async function ensureThemePreferenceColumn(db: ReturnType<typeof drizzle>) {
  if (_themeColumnChecked) return;
  try {
    await db.execute(sql`ALTER TABLE users ADD COLUMN themePreference varchar(32) NULL`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/duplicate|already exists|ER_DUP_FIELDNAME/i.test(message)) {
      console.warn("[Database] Theme preference migration will be handled by the fallback:", message);
    }
  } finally {
    _themeColumnChecked = true;
  }
}

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  if (_db) await ensureThemePreferenceColumn(_db);
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  let result;
  try {
    result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/themePreference|unknown column|ER_BAD_FIELD_ERROR/i.test(message)) {
      throw error;
    }

    // Keep authentication working while an already deployed database receives
    // the additive theme migration. The local preference remains available
    // until the profile column is present.
    const legacyResult = await db.select({
      id: users.id,
      openId: users.openId,
      name: users.name,
      email: users.email,
      loginMethod: users.loginMethod,
      role: users.role,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
      lastSignedIn: users.lastSignedIn,
    }).from(users).where(eq(users.openId, openId)).limit(1);
    result = legacyResult.map(user => ({ ...user, themePreference: null }));
  }

  return result.length > 0 ? result[0] : undefined;
}

export async function updateUserTheme(openId: string, themePreference: string): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  try {
    await db.update(users).set({ themePreference }).where(eq(users.openId, openId));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/themePreference|unknown column|ER_BAD_FIELD_ERROR/i.test(message)) throw error;
    console.warn("[Database] Theme preference migration is pending; local storage remains active");
  }
}

async function getUserId(openId: string) {
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("Authenticated user was not found");
  return user.id;
}

export async function getPersonalNote(openId: string, storageId: string) {
  const db = await getDb();
  if (!db) return null;
  const userId = await getUserId(openId);
  const rows = await db.select().from(personalNotes)
    .where(and(eq(personalNotes.userId, userId), eq(personalNotes.storageId, storageId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function savePersonalNote(openId: string, storageId: string, note: string) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const userId = await getUserId(openId);
  await db.insert(personalNotes).values({ userId, storageId, note }).onDuplicateKeyUpdate({
    set: { note },
  });
  return getPersonalNote(openId, storageId);
}

export async function recordUserHistory(
  openId: string,
  kind: "reading" | "search",
  contentId: string,
  query?: string,
) {
  const db = await getDb();
  if (!db) return;
  const userId = await getUserId(openId);
  await db.insert(userHistory).values({ userId, kind, contentId, query: query ?? null });
}

export async function listUserHistory(openId: string, kind?: "reading" | "search") {
  const db = await getDb();
  if (!db) return [];
  const userId = await getUserId(openId);
  const filters = kind
    ? and(eq(userHistory.userId, userId), eq(userHistory.kind, kind))
    : eq(userHistory.userId, userId);
  return db.select().from(userHistory).where(filters).orderBy(desc(userHistory.viewedAt)).limit(100);
}
