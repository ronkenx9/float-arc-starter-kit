/**
 * SDK quickstart — wrap a Circle Agent Wallet with FLOAT.
 *
 * If your USDC lives in a Circle Agent Wallet (not a Solidity contract),
 * you don't need this repo's contracts. Use `@floatrouter/sdk` instead.
 *
 * This example shows the 5-line integration.
 *
 * Setup:
 *   npm install @floatrouter/sdk
 *   ensure Circle CLI is logged in: `circle whoami`, `circle wallet login --testnet`
 *   accept Circle's Terms: `circle terms accept`  (one-time)
 *
 * Run:
 *   npx tsx sdk-examples/wrap-agent.ts
 *
 * Full SDK docs: https://github.com/ronkenx9/floatrouter-sdk
 */

// import { wrapAgent } from '@floatrouter/sdk';

async function main() {
  // ─── 1. Describe your existing Circle Agent Wallet ───
  const myAgent = {
    walletId: 'a1b2c3d4-e5f6-7890-1234-567890abcdef', // ← your Circle Agent Wallet UUID
    address:  '0xYourAgentAddressHere',
    chain:    'ARC-TESTNET' as const,
  };

  // ─── 2. Wrap it ───
  // const flo = wrapAgent(myAgent, { strategy: 'balanced', vault: 'USYC' });

  // ─── 3. (Optional) Park idle funds manually ───
  // await flo.park(50);    // park 50 USDC into USYC

  // ─── 4. Define your existing payment function ───
  async function payVendor(amount: number, recipient: string) {
    // your existing payment logic — Circle CLI, ethers, fetch, anything
    console.log(`paying ${amount} USDC to ${recipient}`);
  }

  // ─── 5. Wrap the payment ───
  // const safePay = flo.wrapPayment(payVendor);

  // Now call it like normal. FLOAT will auto-recall from USYC if your
  // wallet is short, then run payVendor.
  // await safePay(50, '0xRecipient');

  console.log("This is a SHOWCASE template — uncomment the SDK calls and");
  console.log("plug in your real Circle Agent Wallet credentials to run it.");
  console.log("");
  console.log("Strategies available:");
  console.log("  - aggressive    (40% liquid reserve, high-frequency agents)");
  console.log("  - balanced      (35% liquid reserve, most trading/portfolio agents) ← default");
  console.log("  - conservative  (55% liquid reserve, treasury/settlement agents)");
  console.log("");
  console.log("Vaults available: USYC (more coming)");
  console.log("");
  console.log("Full SDK docs: https://github.com/ronkenx9/floatrouter-sdk");
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
