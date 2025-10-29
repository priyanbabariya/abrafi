import * as anchor from "@coral-xyz/anchor";
import { Keypair } from "@solana/web3.js";
import { ReceiptToken } from "../target/types/receipt_token";
const IDL = require("../target/idl/receipt_token.json");
import dotenv from "dotenv";
import { bs58 } from "@coral-xyz/anchor/dist/cjs/utils/bytes";
dotenv.config();

jest.setTimeout(20000);

describe("receipt_token", () => {
  let RECEIPT_TOKEN_PROGRAM: anchor.Program<ReceiptToken>;
  let provider: anchor.Provider;
  let connection: anchor.web3.Connection;
  let ownerKeypair: Keypair;

  beforeAll(async () => {
    try {
      connection = new anchor.web3.Connection(
        "https://api.devnet.solana.com",
        "confirmed"
      );

      const ownerPrivateKey = process.env.PLATEFORM_OWNER_PRIVATE_KEY;

      ownerKeypair = Keypair.fromSecretKey(bs58.decode(ownerPrivateKey));

      const wallet = new anchor.Wallet(ownerKeypair);
      provider = new anchor.AnchorProvider(connection, wallet, {
        preflightCommitment: "confirmed",
      });

      anchor.setProvider(provider);

      RECEIPT_TOKEN_PROGRAM = new anchor.Program<ReceiptToken>(IDL, provider);
    } catch (error) {
      console.log(error, "error");
    }
  });

  it("should init pool", async () => {
    const fortisReceipt = anchor.web3.Keypair.generate();
    try {
      const tx = await RECEIPT_TOKEN_PROGRAM.methods
        .init()
        .accounts({
          plateformOwner: ownerKeypair.publicKey,
          fortisReceipt: fortisReceipt.publicKey,
        })
        .signers([ownerKeypair, fortisReceipt])
        .transaction();

      const txSig = await provider.sendAndConfirm(tx, [ownerKeypair, fortisReceipt]);

      console.log("receipt_token initted secuessfully", fortisReceipt.publicKey);
    } catch (err) {
      console.log("Error from init Token  ", err);
    }
  });
});
