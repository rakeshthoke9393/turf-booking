import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { checkoutSignatureOk, webhookSignatureOk } from "./razorpay.mjs";

test("checkout signature", () => {
  const sig = createHmac("sha256", "sec").update("order_1|pay_1").digest("hex");
  assert.equal(checkoutSignatureOk("order_1", "pay_1", sig, "sec"), true);
  assert.equal(checkoutSignatureOk("order_1", "pay_2", sig, "sec"), false);
  assert.equal(checkoutSignatureOk("order_1", "pay_1", "bad", "sec"), false);
  assert.equal(checkoutSignatureOk("order_1", "pay_1", sig, ""), false);
});
test("webhook signature", () => {
  const body = '{"event":"order.paid"}';
  const sig = createHmac("sha256", "wh").update(body).digest("hex");
  assert.equal(webhookSignatureOk(body, sig, "wh"), true);
  assert.equal(webhookSignatureOk(body + " ", sig, "wh"), false);
});
