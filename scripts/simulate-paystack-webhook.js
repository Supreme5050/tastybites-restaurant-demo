const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function readEnv(file) {
  const env = {};
  if (!fs.existsSync(file)) return env;

  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index < 1) continue;
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

async function main() {
  const reference = process.argv[2];
  if (!reference) {
    console.log("Usage: node scripts\\simulate-paystack-webhook.js PAYSTACK_REFERENCE");
    process.exit(1);
  }

  const env = { ...readEnv(path.join(process.cwd(), ".env.local")), ...process.env };
  const secret = env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error("PAYSTACK_SECRET_KEY was not found in .env.local");

  console.log("Fetching the real test transaction from Paystack...");
  const verify = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  const verified = await verify.json();

  if (!verify.ok || !verified?.data) {
    console.error(verified);
    throw new Error("Could not fetch the transaction from Paystack.");
  }

  if (verified.data.status !== "success") {
    throw new Error(`Transaction is ${verified.data.status}, not success.`);
  }

  const rawBody = JSON.stringify({ event: "charge.success", data: verified.data });
  const signature = crypto.createHmac("sha512", secret).update(rawBody).digest("hex");

  console.log("Sending a correctly signed webhook to localhost:3002...");
  const response = await fetch("http://localhost:3002/api/paystack/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-paystack-signature": signature,
    },
    body: rawBody,
  });

  const result = await response.json();
  console.log("HTTP", response.status);
  console.log(JSON.stringify(result, null, 2));
  if (!response.ok) process.exitCode = 1;
}

main().catch((error) => {
  console.error("SIMULATOR ERROR:", error.message);
  process.exit(1);
});
