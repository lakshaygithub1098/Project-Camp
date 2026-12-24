import { test } from "node:test";
import assert from "node:assert/strict";
import { startTestApi } from "../test-support/api.js";

test("local signup and login work without SMTP credentials", async (t) => {
  delete process.env.MAILTRAP_SMTP_USER;
  delete process.env.MAILTRAP_SMTP_PASS;
  process.env.ACCESS_TOKEN_EXPIRY = "1h";
  process.env.REFRESH_TOKEN_EXPIRY = "1d";
  process.env.REFRESH_TOKEN_SECRET = "temporary-test-refresh";
  const api = await startTestApi(t);
  const credentials = { email: "lan@example.com", password: "TestOnly123!" };
  const account = { ...credentials, username: "laptop", fullName: "Local Tester" };
  const signup = await api(null, "POST", "/auth/register", account, 201);
  assert.equal(signup.verificationSent, undefined);
  assert.equal(signup.user.fullName, account.fullName);
  assert.equal(signup.user.isEmailVerified, undefined);
  const login = await api(null, "POST", "/auth/login", credentials);
  assert.equal(login.user._id, signup.user._id);
  await api(null, "POST", "/auth/register", account, 409);
});
