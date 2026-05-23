// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

import "./interfaces/IFloatVault.sol";

/// @title  HelloFloat — the smallest possible FLOAT integration
/// @notice Deposit USDC. It earns USYC yield via FLOAT. Withdraw anytime.
///         No business logic, no edge cases, no production guarantees —
///         just the 6 lines of FLOAT integration in their purest form.
///
///         For real use cases (escrow, prediction markets, treasuries,
///         auctions, payroll), see:
///           - https://github.com/ronkenx9/float-arc-prediction-market-template
///           - https://github.com/ronkenx9/float-arc-escrow-template
///           - https://github.com/ronkenx9/floatrouter-sdk (off-chain agents)
///
/// @dev The 6 lines of FLOAT integration you actually need are clearly
///      marked with `── FLOAT ──`. Everything else is glue.
contract HelloFloat {
    using SafeERC20 for IERC20;

    /* ──────────────────────────────────────────────────────────────
       Arc Testnet addresses — copy these to any contract you write
       ────────────────────────────────────────────────────────────── */

    IERC20 public constant USDC =
        IERC20(0x3600000000000000000000000000000000000000);

    IFloatVault public constant FLOAT_VAULT =
        IFloatVault(0xfAe6a9D5b0835ca7e9B090eCe0f57C14899BeDA6);

    address public immutable owner;

    event Deposited (address indexed from, uint256 amount);
    event Withdrawn (address indexed to,   uint256 amount);

    constructor() {
        owner = msg.sender;
    }

    /// @notice Deposit USDC and park it in FLOAT.
    function deposit(uint256 amount) external {
        require(amount > 0, "zero amount");

        // Pull USDC from the caller.
        USDC.safeTransferFrom(msg.sender, address(this), amount);

        // ───────────────── FLOAT ─────────────────
        // This is half of the FLOAT integration. Three lines.
        USDC.forceApprove(address(FLOAT_VAULT), amount);
        FLOAT_VAULT.park(amount);
        // ─────────────────────────────────────────

        emit Deposited(msg.sender, amount);
    }

    /// @notice Withdraw everything parked + any yield, back to the owner.
    function withdraw() external {
        require(msg.sender == owner, "not owner");

        // ───────────────── FLOAT ─────────────────
        // This is the other half. Three lines.
        uint256 parked = FLOAT_VAULT.deposits(address(this));
        if (parked > 0) FLOAT_VAULT.withdraw(parked);
        // ─────────────────────────────────────────

        uint256 liquid = USDC.balanceOf(address(this));
        USDC.safeTransfer(owner, liquid);

        emit Withdrawn(owner, liquid);
    }

    /// @notice View the current liquid + parked balances.
    function balance() external view returns (uint256 liquid, uint256 parked) {
        liquid = USDC.balanceOf(address(this));
        parked = FLOAT_VAULT.deposits(address(this));
    }
}
