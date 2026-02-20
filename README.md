# Solana Pay Demo

A simple web app for sending SPL tokens on Solana blockchain (Devnet).

## Features

- 🔌 **Connect Wallet** - Connect your Phantom or Solflare wallet
- 💰 **Check Balances** - View SOL and token balances (USDC, KTTY, ECPC)
- 💸 **Send Tokens** - Transfer KTTY tokens to any Solana wallet
- ✅ **Transaction Verification** - View confirmed transactions on Solana Explorer

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/landing-page.png" alt="Landing Page" width="100%"/>
      <p align="center"><b>Landing Page</b></p>
    </td>
    <td width="50%">
      <img src="docs/dashboard.png" alt="Dashboard" width="100%"/>
      <p align="center"><b>Dashboard</b></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/check-balances.png" alt="Check Balances" width="100%"/>
      <p align="center"><b>Check Balances</b></p>
    </td>
    <td width="50%">
      <img src="docs/payment.png" alt="Payment Modal" width="100%"/>
      <p align="center"><b>Make Payment</b></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/payment-signing.png" alt="Payment Signing" width="100%"/>
      <p align="center"><b>Payment Signing</b></p>
    </td>
    <td width="50%">
      <img src="docs/payment-completed.png" alt="Payment Completed" width="100%"/>
      <p align="center"><b>Payment Completed</b></p>
    </td>
  </tr>
</table>

## Prerequisites

- [Phantom](https://phantom.app/) or [Solflare](https://solflare.com/) wallet extension
- Some Devnet SOL (get from [Solana Faucet](https://faucet.solana.com/))

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start development server**

   ```bash
   npm run dev
   ```

3. **Open your browser**
   - Navigate to `http://localhost:5173`
   - Connect your wallet when prompted

## How to Use

1. **Connect your wallet** - Click "Connect Wallet" and approve the connection
2. **Check balances** - Click "Check All Balances" to see your SOL and token holdings
3. **Send tokens** - Enter recipient address and amount, then click "Send KTTY"
4. **Verify transaction** - Click the transaction signature to view it on Solana Explorer

## Tech Stack

- **React 19** + **TypeScript** - Frontend framework
- **Vite** - Build tool
- **@solana/web3.js** - Solana blockchain interaction
- **@solana/spl-token** - SPL token operations

## Network

This app runs on **Solana Devnet** - a test network where you can experiment without using real tokens.

## How Payments Work

1. Transaction is created and signed locally in your wallet
2. Signed transaction is sent to Solana network
3. Validators confirm the transaction (~400ms)
4. Transaction is permanently recorded on blockchain
5. No server needed - blockchain handles all verification
