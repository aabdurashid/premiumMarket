import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app, loginAs, prisma, resetDatabase } from "./helpers.js";
import { TEST_ADMIN_TELEGRAM_ID } from "./test-env.js";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

const loginAdmin = () => loginAs({ id: Number(TEST_ADMIN_TELEGRAM_ID), username: "boss" });
const loginCustomer = () => loginAs({ id: 777000001, username: "customer1" });

describe("Admin: foydalanuvchilarni boshqarish", () => {
  it("kirmagan foydalanuvchi admin API ga kira olmaydi (401)", async () => {
    expect((await request(app).get("/api/v1/admin/users")).status).toBe(401);
  });

  it("oddiy mijoz admin API ga kira olmaydi (403)", async () => {
    const { agent } = await loginCustomer();
    const res = await agent.get("/api/v1/admin/users");
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("admin foydalanuvchilar ro'yxatini ko'radi va qidiradi", async () => {
    await loginCustomer();
    const { agent } = await loginAdmin();

    const all = await agent.get("/api/v1/admin/users");
    expect(all.status).toBe(200);
    expect(all.body.data).toHaveLength(2);
    expect(all.body.meta).toMatchObject({ page: 1, total: 2 });

    const byName = await agent.get("/api/v1/admin/users").query({ search: "@customer" });
    expect(byName.body.data).toHaveLength(1);
    expect(byName.body.data[0].username).toBe("customer1");

    const byId = await agent.get("/api/v1/admin/users").query({ search: "777000001" });
    expect(byId.body.data).toHaveLength(1);
  });

  it("admin mijoz profilini ko'radi", async () => {
    const { user } = await loginCustomer();
    const { agent } = await loginAdmin();
    const res = await agent.get(`/api/v1/admin/users/${user.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ username: "customer1", ordersCount: 0 });
  });

  it("noto'g'ri ID uchun 400, mavjud bo'lmagan uchun 404", async () => {
    const { agent } = await loginAdmin();
    expect((await agent.get("/api/v1/admin/users/not-a-uuid")).status).toBe(400);
    expect((await agent.get("/api/v1/admin/users/00000000-0000-4000-8000-000000000000")).status).toBe(404);
  });

  it("admin rolni o'zgartiradi va bu audit jurnalga yoziladi", async () => {
    const { user } = await loginCustomer();
    const { agent } = await loginAdmin();

    const res = await agent.patch(`/api/v1/admin/users/${user.id}/role`).send({ role: "ADMIN" });
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe("ADMIN");

    const log = await prisma.adminAuditLog.findFirstOrThrow();
    expect(log).toMatchObject({ action: "USER_ROLE_CHANGED", entityId: user.id });
  });

  it("admin o'z rolini o'zgartira olmaydi", async () => {
    const { agent, user } = await loginAdmin();
    const res = await agent.patch(`/api/v1/admin/users/${user.id}/role`).send({ role: "CUSTOMER" });
    expect(res.status).toBe(400);
  });

  it("mijoz boshqalarning rolini o'zgartira olmaydi", async () => {
    const { user: admin } = await loginAdmin();
    const { agent } = await loginCustomer();
    const res = await agent.patch(`/api/v1/admin/users/${admin.id}/role`).send({ role: "CUSTOMER" });
    expect(res.status).toBe(403);
  });

  it("bloklangan foydalanuvchining sessiyalari bekor qilinadi", async () => {
    const customer = await loginCustomer();
    const { agent } = await loginAdmin();

    const res = await agent.patch(`/api/v1/admin/users/${customer.user.id}/block`).send({ isBlocked: true });
    expect(res.status).toBe(200);
    expect(res.body.data.isBlocked).toBe(true);

    expect((await customer.agent.get("/api/v1/auth/me")).status).toBe(401);
  });
});
