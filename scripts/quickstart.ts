/**
 * Quickstart — deploy HelloFloat, deposit 1 USDC, recall it.
 *
 * The smallest end-to-end flow you can run on Arc Testnet. Watch the
 * console output to see USDC enter the contract, park into FLOAT,
 * earn yield (briefly), and come back out.
 *
 * Requires the deployer wallet to hold ≥ 1 USDC on Arc Testnet.
 * Faucet: https://faucet.circle.com
 *
 * Run:
 *   npx hardhat run scripts/quickstart.ts --network arcTestnet
 */
import { ethers } from "hardhat";

const USDC_ADDRESS = "0x3600000000000000000000000000000000000000";
const ONE_USDC     = 1_000_000n;

const ERC20_ABI = [
  "function approve(address spender, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
];

async function main() {
  const [user] = await ethers.getSigners();
  const userAddr = await user.getAddress();
  console.log(`Wallet:  ${userAddr}`);
  console.log(`Network: ${(await ethers.provider.getNetwork()).chainId}\n`);

  /* ─── 1. Deploy HelloFloat ─── */
  console.log("Deploying HelloFloat…");
  const Factory = await ethers.getContractFactory("HelloFloat");
  const hello   = await Factory.deploy();
  await hello.waitForDeployment();
  const helloAddr = await hello.getAddress();
  console.log(`  ✓ ${helloAddr}\n`);

  /* ─── 2. Approve + deposit 1 USDC ─── */
  const usdc = new ethers.Contract(USDC_ADDRESS, ERC20_ABI, user);

  console.log("Approving 1 USDC to HelloFloat…");
  await (await usdc.approve(helloAddr, ONE_USDC)).wait();

  console.log("Depositing 1 USDC…");
  await (await hello.deposit(ONE_USDC)).wait();

  /* ─── 3. Show the balance split ─── */
  const [liquid1, parked1] = await hello.balance();
  console.log("\nAfter deposit:");
  console.log(`  Liquid in contract: ${fmt(liquid1)} USDC`);
  console.log(`  Parked in FLOAT:    ${fmt(parked1)} USDC  ← earning USYC yield`);

  /* ─── 4. Let it sit briefly (yield is daily NAV, won't be visible in 10s) ─── */
  console.log("\nLetting it sit for 10s…");
  await sleep(10_000);

  /* ─── 5. Withdraw ─── */
  console.log("Withdrawing everything back to wallet…");
  await (await hello.withdraw()).wait();

  /* ─── 6. Final state ─── */
  const [liquid2, parked2] = await hello.balance();
  console.log("\nAfter withdraw:");
  console.log(`  Liquid in contract: ${fmt(liquid2)} USDC  (should be 0)`);
  console.log(`  Parked in FLOAT:    ${fmt(parked2)} USDC  (should be 0)`);
  console.log("\n✓ done — USDC made the round trip through FLOAT.");
  console.log("  In a real app, your contract's business logic happens");
  console.log("  between deposit and withdraw. The funds earn yield");
  console.log("  the entire time they're parked.");
}

function fmt(amount: bigint): string {
  return (Number(amount) / 1_000_000).toFixed(6);
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
