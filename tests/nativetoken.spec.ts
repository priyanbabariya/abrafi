import * as anchor from "@coral-xyz/anchor";
import { Keypair, PublicKey } from "@solana/web3.js";
import { NativeToken } from "../target/types/native_token";
import dotenv from "dotenv";
import { bs58 } from "@coral-xyz/anchor/dist/cjs/utils/bytes";
dotenv.config();
const IDL = require("../target/idl/native_token.json");

jest.setTimeout(20000);

describe("amoney", () => {
  let AMONEY_PROGRAM: anchor.Program<NativeToken>;
  let AMONEY_CONTERCT_ADDRESS: PublicKey;
  let provider: anchor.Provider;
  let connection: anchor.web3.Connection;
  let owner: Keypair;

  beforeAll(async () => {
    try {
      const contractAddress = process.env.NATIVE_TOKEN_CONTARCT_ADDRESS;

      AMONEY_CONTERCT_ADDRESS = new PublicKey(contractAddress);

      connection = new anchor.web3.Connection(
        "https://api.devnet.solana.com",
        "confirmed"
      );

      const ownerPrivateKey = process.env.USER_PRIVATE_KEY;

      owner = anchor.web3.Keypair.fromSecretKey(bs58.decode(ownerPrivateKey));

      const wallet = new anchor.Wallet(owner);
      provider = new anchor.AnchorProvider(connection, wallet, {
        preflightCommitment: "confirmed",
      });

      anchor.setProvider(provider);

      AMONEY_PROGRAM = new anchor.Program<NativeToken>(IDL, provider);
    } catch (error) {
      console.log(error, "error");
    }
  });

  it("should init pool", async () => {
    const fortis = new PublicKey("94PegwFcThXWcEa4t4nrAHobmD6iSeLPJXpsebpQPM3k");

    const plateformOwnerKeyPair = Keypair.fromSecretKey(bs58.decode(process.env.PLATEFORM_OWNER_PRIVATE_KEY));

    try {
      const tx = await AMONEY_PROGRAM.methods
        .mint()
        .accounts({
          user: owner.publicKey,
          platformOwner: plateformOwnerKeyPair.publicKey,
        })
        .signers([owner,plateformOwnerKeyPair])
        .transaction();

      const txSig = await provider.sendAndConfirm(tx, [owner, plateformOwnerKeyPair]);

      console.log("native_token minted secuessfully", fortis);
    } catch (err) {
      console.log("Error from mint token ", err);
    }
  });
});
