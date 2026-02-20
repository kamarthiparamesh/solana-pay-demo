import { useState } from "react";
import "./App.css";
import {
  getSolanaWallet,
  getAllBalances,
  sendToken,
  DEFAULT_TOKENS,
} from "./util";
import type { AllBalancesInfo } from "./util";

export default function App() {
  const [connected, setConnected] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [balances, setBalances] = useState<AllBalancesInfo | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [recipientAddress, setRecipientAddress] = useState(
    "8CG2Loqk8GeSsCDArrkeA32ZXx5Da7nJHXJZizDRKFnx",
  );
  const [sendAmount, setSendAmount] = useState("0.01");
  const [sending, setSending] = useState(false);
  const [txSignature, setTxSignature] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const wallet = getSolanaWallet();

  const handleConnect = async () => {
    if (!wallet) {
      alert("No Solana wallet found! Please install Phantom or Solflare.");
      return;
    }

    try {
      // Connect to wallet - this populates wallet.publicKey
      await wallet.connect();

      // After connection, the publicKey is available on the wallet object
      if (!wallet.publicKey) {
        throw new Error(
          "Wallet connection succeeded but publicKey is not available",
        );
      }

      const address = wallet.publicKey.toBase58();

      setConnected(true);
      setPublicKey(address);
      console.log("Connected to wallet:", address);
    } catch (err) {
      console.error("Failed to connect to wallet:", err);
      alert("Failed to connect to wallet. Please try again.");
    }
  };

  const handleDisconnect = async () => {
    if (!wallet) return;

    try {
      await wallet.disconnect();
      setConnected(false);
      setPublicKey(null);
      setBalances(null);
      console.log("Disconnected from wallet");
    } catch (err) {
      console.error("Failed to disconnect from wallet:", err);
    }
  };

  const handleCheckBalance = async () => {
    if (!publicKey) return;

    try {
      setLoadingBalance(true);
      // Fetch default tokens (USDC, KTTY, ECPC)
      const allBalances = await getAllBalances(publicKey);

      // To fetch custom tokens, pass them as second parameter:
      // const customTokens = [
      //   { symbol: "BONK", mint: new PublicKey("..."), decimals: 5 },
      // ];
      // const allBalances = await getAllBalances(publicKey, customTokens);

      setBalances(allBalances);
      console.log("All Balances:", allBalances);
    } catch (err) {
      console.error("Failed to fetch balances:", err);
      alert("Failed to fetch balances. Please try again.");
    } finally {
      setLoadingBalance(false);
    }
  };

  const handleSendToken = async () => {
    if (!wallet || !recipientAddress || !sendAmount) {
      alert("Please fill in recipient address and amount");
      return;
    }

    const amount = parseFloat(sendAmount);
    if (isNaN(amount) || amount <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    // Find KTTY token config
    const kttyToken = DEFAULT_TOKENS.find((t) => t.symbol === "KTTY");
    if (!kttyToken) {
      alert("KTTY token configuration not found");
      return;
    }

    try {
      setSending(true);
      setTxSignature(null);

      const signature = await sendToken(
        wallet,
        recipientAddress,
        amount,
        kttyToken,
      );

      setTxSignature(signature);
      alert(`Successfully sent ${amount} KTTY!\nSignature: ${signature}`);

      // Refresh balances after successful transfer
      if (publicKey) {
        await handleCheckBalance();
      }

      // Clear form
      setRecipientAddress("8CG2Loqk8GeSsCDArrkeA32ZXx5Da7nJHXJZizDRKFnx");
      setSendAmount("");
    } catch (err: any) {
      console.error("Failed to send token:", err);
      alert(`Failed to send token: ${err.message || "Unknown error"}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page-container">
      <div className="content-wrapper">
        <div className="card">
          <h1 className="title">Solana Pay</h1>
          <p className="subtitle">Devnet Environment</p>

          {!connected ? (
            <div className="connect-section">
              <div className="wallet-icon">👛</div>
              <h3 className="connect-title">Connect Your Wallet</h3>
              <p className="connect-description">
                Connect your Solana wallet to get started
              </p>
              <button onClick={handleConnect} className="btn-connect">
                Connect Wallet
              </button>
            </div>
          ) : (
            <div>
              <div className="connected-container">
                <div className="connected-header">
                  <span className="check-icon">✓</span>
                  <div className="connected-text-wrapper">
                    <p className="connected-text">Wallet Connected</p>
                  </div>
                </div>
                <div className="public-key-box">{publicKey}</div>
              </div>

              {balances && (
                <div className="balances-grid">
                  {Object.entries(balances).map(([token, info]) => (
                    <div
                      key={token}
                      className={`balance-card balance-${token.toLowerCase()}`}
                    >
                      <div className="balance-label">{token}</div>
                      <div className="balance-amount">
                        {token === "SOL"
                          ? info.balance.toFixed(4)
                          : info.balance.toFixed(2)}
                      </div>
                      <div className="balance-details">
                        <div className="balance-detail-item">
                          <span className="balance-detail-label">Mint:</span>
                          <span
                            className="balance-detail-value"
                            title={info.mint}
                          >
                            {info.mint === "Native SOL"
                              ? "Native SOL"
                              : `${info.mint.slice(0, 4)}...${info.mint.slice(-4)}`}
                          </span>
                        </div>
                        <div className="balance-detail-item">
                          <span className="balance-detail-label">ATA:</span>
                          <span
                            className="balance-detail-value"
                            title={info.ata}
                          >
                            {info.ata.slice(0, 4)}...{info.ata.slice(-4)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={handleCheckBalance}
                className="btn-check-balance"
                disabled={loadingBalance}
              >
                {loadingBalance ? "Checking..." : "Check All Balances"}
              </button>

              <button
                onClick={() => setIsModalOpen(true)}
                className="btn-send-token"
              >
                💸 Send KTTY Token
              </button>

              <button onClick={handleDisconnect} className="btn-disconnect">
                Disconnect Wallet
              </button>
            </div>
          )}
        </div>

        <p className="footer">Powered by Solana</p>
      </div>

      {/* Payment Modal */}
      {isModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setIsModalOpen(false)}
            >
              ×
            </button>
            <div className="payment-section">
              <h3 className="payment-title">Send KTTY Token</h3>
              <p className="payment-subtitle">
                Transfer tokens to any Solana wallet on Devnet
              </p>
              <div className="payment-form">
                <div className="form-group">
                  <label className="form-label">Recipient Address</label>
                  <input
                    type="text"
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    placeholder="Enter Solana wallet address"
                    className="form-input"
                    disabled={sending}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Amount (KTTY)</label>
                  <input
                    type="number"
                    value={sendAmount}
                    onChange={(e) => setSendAmount(e.target.value)}
                    placeholder="0.00"
                    className="form-input"
                    disabled={sending}
                    step="0.01"
                    min="0"
                  />
                  {balances?.KTTY && (
                    <p className="balance-hint">
                      Available: {balances.KTTY.balance.toFixed(2)} KTTY
                    </p>
                  )}
                </div>
                <button
                  onClick={handleSendToken}
                  className="btn-send"
                  disabled={sending || !recipientAddress || !sendAmount}
                >
                  {sending ? "Sending..." : "Send KTTY"}
                </button>
              </div>

              {txSignature && (
                <div className="tx-success">
                  <p className="tx-success-title">✓ Transaction Successful!</p>
                  <div className="tx-signature">
                    <p className="tx-label">Signature:</p>
                    <a
                      href={`https://explorer.solana.com/tx/${txSignature}?cluster=devnet`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tx-link"
                    >
                      {txSignature.slice(0, 8)}...{txSignature.slice(-8)}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
