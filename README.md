# FLOAT Arc Starter Kit

**A starter kit for Arc builders who want to add yield routing to idle USDC.**

If your Arc app holds USDC and waits — for a payment, a vote, a release, a
resolution, a settlement — this repo shows you how to make that idle USDC
earn yield via [USYC](https://usyc.hashnote.com/) until it's needed.

The whole FLOAT integration is **6 lines of Solidity** or **one npm call**
on the agent side. The rest of this repo teaches you why and how.

---

## Pick your path

You're an Arc builder. You're holding USDC somewhere. Where?

| Where the USDC lives | Use this |
|---|---|
| **In a smart contract** (escrow, market, treasury, auction, etc.) | The Solidity examples below |
| **In a Circle Agent Wallet** (off-chain trading bot, AI agent, dispatcher) | [`@floatrouter/sdk`](https://github.com/ronkenx9/floatrouter-sdk) — `npm install` |

If you're not sure, you're probably contract-side. Read on.

---

## The 6-line contract integration

This is the entire FLOAT integration. Paste it into any contract you write
on Arc.

```solidity
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./interfaces/IFloatVault.sol";

contract YourContract {
    using SafeERC20 for IERC20;

    IERC20 public constant USDC =
        IERC20(0x3600000000000000000000000000000000000000);
    IFloatVault public constant FLOAT_VAULT =
        IFloatVault(0xfAe6a9D5b0835ca7e9B090eCe0f57C14899BeDA6);

    // ───── Park (on deposit) ─────
    USDC.forceApprove(address(FLOAT_VAULT), amount);
    FLOAT_VAULT.park(amount);

    // ───── Recall (before payout) ─────
    uint256 parked = FLOAT_VAULT.deposits(address(this));
    if (parked > 0) FLOAT_VAULT.withdraw(parked);
    USDC.safeTransfer(recipient, USDC.balanceOf(address(this)));
}
```

That's it. Park on deposit, recall before payout. Three lines each.

For a runnable version, see [`contracts/HelloFloat.sol`](./contracts/HelloFloat.sol)
in this repo — the smallest possible FLOAT integration, ~40 lines including
imports, comments, and a withdraw permission check.

---

## Quick start — clone, deploy, run

```bash
git clone https://github.com/ronkenx9/float-arc-starter-kit.git
cd float-arc-starter-kit
cp .env.example .env
# fill in PRIVATE_KEY with a wallet that has testnet USDC + gas

npm install
npx hardhat compile
npx hardhat run scripts/quickstart.ts --network arcTestnet
```

You'll watch USDC enter the contract, park into FLOAT, sit briefly, then
come back out — with every event printed live.

Grab testnet USDC from [the Circle faucet](https://faucet.circle.com).

---

## What you'll learn from this repo

| File | What it teaches |
|---|---|
| [`contracts/HelloFloat.sol`](./contracts/HelloFloat.sol) | The 6-line integration in isolation, no business logic |
| [`contracts/interfaces/IFloatVault.sol`](./contracts/interfaces/IFloatVault.sol) | The minimal vault interface you need |
| [`scripts/quickstart.ts`](./scripts/quickstart.ts) | Deploy + deposit + recall flow, end-to-end |
| [`sdk-examples/wrap-agent.ts`](./sdk-examples/wrap-agent.ts) | The off-chain agent path, for builders who don't write Solidity |
| [`INTEGRATION_PATTERNS.md`](./INTEGRATION_PATTERNS.md) | Six common patterns — escrow, market, treasury, auction, payroll, agent |

Read in that order if you're new. Or jump straight to whichever file
matches your use case.

---

## Risk model — 5 rules every integration follows

These show up in every template. If you remember nothing else from this
repo, remember these:

1. **Reserve buffer.** Never park 100% of the pool. Keep ~5% liquid as a
   safety buffer against any USYC NAV underperformance and to let small
   operations complete without a FLOAT round-trip.

2. **Recall before distribute.** Never assume parked funds are instantly
   available. Always call `FLOAT_VAULT.withdraw()` *before* the
   `safeTransfer` out.

3. **Shortfall handling.** Wrap `withdraw()` in `try/catch` and degrade
   gracefully if it fails. Pay out whatever's recoverable rather than
   reverting the whole transaction and locking funds forever.

4. **Single source of truth.** Use `FLOAT_VAULT.deposits(address(this))`
   for the parked amount — never a contract-local cache. Vault state is
   ground truth.

5. **Reentrancy.** Add `nonReentrant` to anything that touches USDC plus
   external contracts in the same flow.

The two template repos below ship with all 5 baked in. The `HelloFloat`
contract in this repo is intentionally minimal — it skips the safety
layers so you can see the integration in its purest form. **Don't ship
HelloFloat as-is.** Use it to learn, then fork a template.

---

## Production-ready templates (with the safety rules baked in)

When you're ready to ship something real, fork one of these:

- **[`float-arc-prediction-market-template`](https://github.com/ronkenx9/float-arc-prediction-market-template)**
  Binary prediction market. Many depositors, one outcome, parimutuel
  payout. Four-layer risk model with shortfall + single-sided protection.

- **[`float-arc-escrow-template`](https://github.com/ronkenx9/float-arc-escrow-template)**
  2-party escrow with optional arbiter. Timeout-refund, dispute flow,
  shortfall-safe payout.

For other patterns (treasury, auction, payroll), see
[`INTEGRATION_PATTERNS.md`](./INTEGRATION_PATTERNS.md) — same shape,
different business logic.

---

## Off-chain agents (no Solidity needed)

If your USDC lives in a Circle Agent Wallet, skip the contracts entirely:

```bash
npm install @floatrouter/sdk
```

```ts
import { wrapAgent } from '@floatrouter/sdk';

const flo = wrapAgent(myAgent, { strategy: 'balanced', vault: 'USYC' });
const safePay = flo.wrapPayment(executePayment);
// FLOAT auto-recalls from USYC if your wallet is short, then pays.
```

Full docs: [`floatrouter-sdk`](https://github.com/ronkenx9/floatrouter-sdk).
Example in this repo: [`sdk-examples/wrap-agent.ts`](./sdk-examples/wrap-agent.ts).

---

## Arc Testnet addresses

| Contract | Address |
|---|---|
| USDC | `0x3600000000000000000000000000000000000000` |
| FloatVault | `0xfAe6a9D5b0835ca7e9B090eCe0f57C14899BeDA6` |

Chain ID: `5042002` · RPC: `https://rpc.testnet.arc.network` · Explorer: `https://explorer.testnet.arc.network`

---

## How FLOAT works (one paragraph)

`FloatVault.sol` accepts USDC and credits an internal `deposits[addr]`
balance. The vault uses that USDC to mint USYC (Hashnote's tokenized
US Treasury fund), which appreciates in NAV daily. On `withdraw()`,
the vault redeems USYC back to USDC and sends it to the caller in a
single onchain instruction — <5 seconds end-to-end on Arc. There's no
AMM, no bridge, no oracle dependency for the redemption. Just NAV-based
mint/redeem.

That's the whole thing. You park USDC, it earns yield, you recall it
when you need it.

---

## Where FLOAT fits in the Arc ecosystem

The Arc ecosystem has two reference codebases shipped by Circle:

| Repo | Layer |
|---|---|
| [`circlefin/arc-commerce`](https://github.com/circlefin/arc-commerce) | Checkout + commerce flows |
| [`circlefin/arc-p2p-payments`](https://github.com/circlefin/arc-p2p-payments) | P2P USDC transfers |

FLOAT covers the **layer in between**: what USDC does when it's *not*
being spent. The idle moments between actions.

---

## License

MIT. Fork freely.

---

## Submitting to Arc OSS?

This repo is the canonical starter kit. If you build something with FLOAT
and want to submit to Arc OSS, reference this repo in your submission and
the related repos:

- SDK: [`floatrouter-sdk`](https://github.com/ronkenx9/floatrouter-sdk)
- Prediction market template: [`float-arc-prediction-market-template`](https://github.com/ronkenx9/float-arc-prediction-market-template)
- Escrow template: [`float-arc-escrow-template`](https://github.com/ronkenx9/float-arc-escrow-template)
- Managed orchestrator: [`float-yield-router`](https://github.com/ronkenx9/float-yield-router)
