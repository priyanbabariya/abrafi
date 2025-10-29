import * as anchor from "@coral-xyz/anchor";
import { Keypair, PublicKey } from "@solana/web3.js";
import { NativeToken } from "../target/types/native_token";
import dotenv from "dotenv";
import { bs58 } from "@coral-xyz/anchor/dist/cjs/utils/bytes";
dotenv.config();
const IDL = require("../target/idl/native_token.json");

jest.setTimeout(20000);

describe("native_token", () => {
  let NATIVE_TOKEN_PROGRAM: anchor.Program<NativeToken>;
  let provider: anchor.Provider;
  let connection: anchor.web3.Connection;
  let plateformOwnerKeyPair: Keypair;

  beforeAll(async () => {
    try {
      connection = new anchor.web3.Connection(
        "https://api.devnet.solana.com",
        "confirmed"
      );

      const ownerPrivateKey = process.env.PLATEFORM_OWNER_PRIVATE_KEY;

      plateformOwnerKeyPair = Keypair.fromSecretKey(bs58.decode(ownerPrivateKey));

      const wallet = new anchor.Wallet(plateformOwnerKeyPair);
      provider = new anchor.AnchorProvider(connection, wallet, {
        preflightCommitment: "confirmed",
      });

      anchor.setProvider(provider);

      NATIVE_TOKEN_PROGRAM = new anchor.Program<NativeToken>(IDL, provider);
    } catch (error) {
      console.log(error, "error");
    }
  });

  it("should init pool", async () => {
    const fortis = new PublicKey("94PegwFcThXWcEa4t4nrAHobmD6iSeLPJXpsebpQPM3k");

    const userKeyPair = Keypair.fromSecretKey(bs58.decode(process.env.USER_PRIVATE_KEY));
  
    try {
      const tx = await NATIVE_TOKEN_PROGRAM.methods
        .mint(new anchor.BN(100))
        .accounts({
          user: userKeyPair.publicKey,
          platformOwner: plateformOwnerKeyPair.publicKey,
        })
        .signers([userKeyPair,plateformOwnerKeyPair])
        .transaction();

      const txSig = await provider.sendAndConfirm(tx, [userKeyPair, plateformOwnerKeyPair]);

      console.log("native_token minted secuessfully", fortis);
    } catch (err) {
      console.log("Error from mint token ", err);
    }
  });
});
