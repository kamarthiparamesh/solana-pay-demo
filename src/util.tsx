import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  getAssociatedTokenAddress,
  getAccount,
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createTransferInstruction,
  createAssociatedTokenAccountInstruction,
} from "@solana/spl-token";

export interface SolanaWallet {
  publicKey: PublicKey;
  signTransaction: (transaction: Transaction) => Promise<Transaction>;
  signAllTransactions: (transactions: Transaction[]) => Promise<Transaction[]>;
  signMessage?: (message: Uint8Array) => Promise<{ signature: Uint8Array }>;
  connect: () => Promise<{ publicKey: PublicKey }>;
  disconnect: () => Promise<void>;
  isConnected: boolean;
}

export function getSolanaWallet(
  walletType?: "phantom" | "solflare" | null,
): SolanaWallet | null {
  if (typeof window === "undefined") return null;

  const windowWithSolana = window as any;

  // If a specific wallet type is requested, return only that one
  if (walletType === "phantom" && windowWithSolana.solana?.isPhantom) {
    return windowWithSolana.solana;
  }

  if (walletType === "solflare" && windowWithSolana.solflare?.isSolflare) {
    return windowWithSolana.solflare;
  }

  // If no specific wallet requested, use preference order
  if (!walletType) {
    // Check for Phantom wallet (preferred)
    if (windowWithSolana.solana?.isPhantom) {
      return windowWithSolana.solana;
    }

    // Check for Solflare
    if (windowWithSolana.solflare?.isSolflare) {
      return windowWithSolana.solflare;
    }

    // Check for any Solana wallet
    if (windowWithSolana.solana) {
      return windowWithSolana.solana;
    }
  }

  return null;
}

export interface TokenConfig {
  symbol: string;
  mint: PublicKey;
  decimals: number;
  programId?: PublicKey; // Token Program or Token-2022 Program
}

// Default token configurations
export const DEFAULT_TOKENS: TokenConfig[] = [
  {
    symbol: "USDC",
    mint: new PublicKey("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"),
    decimals: 6,
    programId: TOKEN_PROGRAM_ID, // Standard SPL Token
  },
  {
    symbol: "KTTY",
    mint: new PublicKey("8dUme7HXtrSp7SaWzdarwHPR4LXHBZ4RdERUYdJDYCT9"),
    decimals: 9,
    programId: TOKEN_PROGRAM_ID, // Standard SPL Token
  },
  {
    symbol: "ECPC",
    mint: new PublicKey("A8W7rYo7X2GSi1ATmGmiFiTy2cwkM6PezHZ45QXDhEWn"),
    decimals: 9,
    programId: TOKEN_2022_PROGRAM_ID, // Token-2022 Program
  },
];

// Get Solana connection for Devnet
export function getConnection(): Connection {
  return new Connection("https://api.devnet.solana.com", "confirmed");
}

// Get SOL balance for a wallet
export async function getSOLBalance(publicKey: string): Promise<number> {
  const connection = getConnection();

  try {
    const walletPublicKey = new PublicKey(publicKey);
    const balance = await connection.getBalance(walletPublicKey);

    // Convert lamports to SOL (1 SOL = 1_000_000_000 lamports)
    return balance / 1_000_000_000;
  } catch (error) {
    console.error("Failed to fetch SOL balance:", error);
    return 0;
  }
}

export interface TokenBalanceInfo {
  balance: number;
  mint: string;
  ata: string;
}

// Get SPL token balance for a wallet with detailed info
export async function getTokenBalance(
  publicKey: string,
  mintAddress: PublicKey,
  decimals: number = 6,
  programId: PublicKey = TOKEN_PROGRAM_ID,
): Promise<TokenBalanceInfo> {
  const connection = getConnection();

  try {
    const walletPublicKey = new PublicKey(publicKey);

    // Get the associated token account address (with correct program ID)
    const tokenAccountAddress = await getAssociatedTokenAddress(
      mintAddress,
      walletPublicKey,
      false, // allowOwnerOffCurve
      programId, // Token program ID
    );

    console.log(`Checking token account for ${mintAddress.toBase58()}`);
    console.log(`  Wallet: ${walletPublicKey.toBase58()}`);
    console.log(`  Token Account: ${tokenAccountAddress.toBase58()}`);
    console.log(`  Program: ${programId.toBase58()}`);

    // Get the token account info (with correct program ID)
    const tokenAccount = await getAccount(
      connection,
      tokenAccountAddress,
      undefined,
      programId,
    );

    // Convert the balance based on token decimals
    const balance = Number(tokenAccount.amount) / Math.pow(10, decimals);

    console.log(`  Balance: ${balance}`);
    return {
      balance,
      mint: mintAddress.toBase58(),
      ata: tokenAccountAddress.toBase58(),
    };
  } catch (error: any) {
    // If the token account doesn't exist, the balance is 0 (normal for tokens you don't own)
    const walletPublicKey = new PublicKey(publicKey);
    const tokenAccountAddress = await getAssociatedTokenAddress(
      mintAddress,
      walletPublicKey,
      false,
      programId,
    );

    if (error.name === "TokenAccountNotFoundError") {
      console.log(
        `No token account found for ${mintAddress.toBase58()} - Balance: 0`,
      );
    } else {
      console.error("Error fetching token balance:", error);
    }

    return {
      balance: 0,
      mint: mintAddress.toBase58(),
      ata: tokenAccountAddress.toBase58(),
    };
  }
}

export interface AllBalancesInfo {
  [symbol: string]: TokenBalanceInfo;
}

// Get all token balances at once
// Example with custom tokens:
// const customTokens = [
//   { symbol: "BONK", mint: new PublicKey("..."), decimals: 5, programId: TOKEN_PROGRAM_ID },
//   { symbol: "T22", mint: new PublicKey("..."), decimals: 6, programId: TOKEN_2022_PROGRAM_ID },
// ];
// const balances = await getAllBalances(publicKey, customTokens);
export async function getAllBalances(
  publicKey: string,
  tokens?: TokenConfig[],
): Promise<AllBalancesInfo> {
  const tokensToFetch = tokens || DEFAULT_TOKENS;

  // Always fetch SOL balance
  const solBalance = await getSOLBalance(publicKey);

  // Fetch all token balances in parallel
  const tokenBalances = await Promise.all(
    tokensToFetch.map((token) =>
      getTokenBalance(
        publicKey,
        token.mint,
        token.decimals,
        token.programId || TOKEN_PROGRAM_ID,
      ),
    ),
  );

  // Build result object
  const result: AllBalancesInfo = {
    SOL: {
      balance: solBalance,
      mint: "Native SOL",
      ata: publicKey,
    },
  };

  tokensToFetch.forEach((token, index) => {
    result[token.symbol] = tokenBalances[index];
  });

  return result;
}

// Send SPL Token to a recipient
export async function sendToken(
  wallet: SolanaWallet,
  recipientAddress: string,
  amount: number,
  tokenConfig: TokenConfig,
): Promise<string> {
  if (!wallet.publicKey) {
    throw new Error("Wallet not connected");
  }

  const connection = getConnection();

  try {
    // Convert recipient address to PublicKey
    const recipientPublicKey = new PublicKey(recipientAddress);

    // Get sender's token account
    const senderTokenAccount = await getAssociatedTokenAddress(
      tokenConfig.mint,
      wallet.publicKey,
      false,
      tokenConfig.programId || TOKEN_PROGRAM_ID,
    );

    // Get or create recipient's token account
    const recipientTokenAccount = await getAssociatedTokenAddress(
      tokenConfig.mint,
      recipientPublicKey,
      false,
      tokenConfig.programId || TOKEN_PROGRAM_ID,
    );

    // Check if recipient's token account exists
    const recipientAccountInfo = await connection.getAccountInfo(
      recipientTokenAccount,
    );

    const transaction = new Transaction();

    // If recipient doesn't have a token account, create one
    if (!recipientAccountInfo) {
      console.log("Creating associated token account for recipient...");
      const createATAInstruction = createAssociatedTokenAccountInstruction(
        wallet.publicKey, // payer
        recipientTokenAccount, // associated token account
        recipientPublicKey, // owner
        tokenConfig.mint, // mint
        tokenConfig.programId || TOKEN_PROGRAM_ID, // program ID
      );
      transaction.add(createATAInstruction);
    }

    // Calculate amount in smallest unit (based on decimals)
    const transferAmount = amount * Math.pow(10, tokenConfig.decimals);

    // Create transfer instruction
    const transferInstruction = createTransferInstruction(
      senderTokenAccount,
      recipientTokenAccount,
      wallet.publicKey,
      transferAmount,
      [],
      tokenConfig.programId || TOKEN_PROGRAM_ID,
    );

    transaction.add(transferInstruction);

    // Get recent blockhash
    const { blockhash } = await connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = wallet.publicKey;

    // Sign transaction with wallet
    const signedTransaction = await wallet.signTransaction(transaction);

    // Send transaction
    const signature = await connection.sendRawTransaction(
      signedTransaction.serialize(),
    );

    // Confirm transaction
    await connection.confirmTransaction(signature, "confirmed");

    console.log("Token transfer successful! Signature:", signature);
    return signature;
  } catch (error) {
    console.error("Token transfer failed:", error);
    throw error;
  }
}

// Send SOL to a recipient
export async function sendSOL(
  wallet: SolanaWallet,
  recipientAddress: string,
  amount: number,
): Promise<string> {
  if (!wallet.publicKey) {
    throw new Error("Wallet not connected");
  }

  const connection = getConnection();

  try {
    // Convert recipient address to PublicKey
    const recipientPublicKey = new PublicKey(recipientAddress);

    // Create transfer instruction
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: wallet.publicKey,
        toPubkey: recipientPublicKey,
        lamports: amount * LAMPORTS_PER_SOL,
      }),
    );

    // Get recent blockhash
    const { blockhash } = await connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = wallet.publicKey;

    // Sign transaction with wallet
    const signedTransaction = await wallet.signTransaction(transaction);

    // Send transaction
    const signature = await connection.sendRawTransaction(
      signedTransaction.serialize(),
    );

    // Confirm transaction
    await connection.confirmTransaction(signature, "confirmed");

    console.log("SOL transfer successful! Signature:", signature);
    return signature;
  } catch (error) {
    console.error("SOL transfer failed:", error);
    throw error;
  }
}
