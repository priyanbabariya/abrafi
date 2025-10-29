import * as anchor from "@coral-xyz/anchor";
import { Keypair, PublicKey } from "@solana/web3.js";
import { Fortis } from "../target/types/fortis";
import {
  amountToUiAmount,
  getAccount,
  TOKEN_2022_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { bs58 } from "@coral-xyz/anchor/dist/cjs/utils/bytes";
const IDL = require("../target/idl/fortis.json");
import dotenv from "dotenv";
dotenv.config();

jest.setTimeout(20000);

describe("fortis", () => {
  let FORTIS_PROGRAM: anchor.Program<Fortis>;
  let provider: anchor.AnchorProvider;
  let connection: anchor.web3.Connection;
  let plateformOwner: Keypair;

  beforeAll(async () => {
    try {
      connection = new anchor.web3.Connection(
        "https://api.devnet.solana.com",
        "confirmed"
      );

      const plateformOwnerPrivateKey = process.env.PLATEFORM_OWNER_PRIVATE_KEY;

      plateformOwner = anchor.web3.Keypair.fromSecretKey(
        bs58.decode(plateformOwnerPrivateKey)
      );

      const wallet = new anchor.Wallet(plateformOwner);
      provider = new anchor.AnchorProvider(connection, wallet, {
        preflightCommitment: "confirmed",
      });

      anchor.setProvider(provider);

      FORTIS_PROGRAM = new anchor.Program<Fortis>(IDL, provider);
    } catch (error) {
      console.log(error, "error");
    }
  });

  it("should init pool", async () => {
    const userPrivateKey: string = process.env.USER_PRIVATE_KEY;

    const user = anchor.web3.Keypair.fromSecretKey(bs58.decode(userPrivateKey));

    try {
      const tx = await FORTIS_PROGRAM.methods
        .stake(new anchor.BN(100))
        .accounts({
          user: user.publicKey,
        })
        .signers([user])
        .transaction();

      const txSig = await provider.sendAndConfirm(tx, [user]);

      console.log("staking token secuessfull");
    } catch (err) {
      console.log("Error from staking token ", err);
    }

    await new Promise((res) => setTimeout(res, 5000));

    try {
      const tx = await FORTIS_PROGRAM.methods
        .unstake(new anchor.BN(100), new anchor.BN(0))
        .accounts({
          user: user.publicKey,
        })
        .signers([user, plateformOwner])
        .transaction();

      const txSig = await provider.sendAndConfirm(tx, [user, plateformOwner]);

      console.log("unstaking secuessfull");

      //   const tokenInfo = await getAccount(
      //     connection,
      //     amoneyyAccountForUser,
      //     undefined,
      //     TOKEN_2022_PROGRAM_ID
      //   );
      //   // console.log(tokenInfo)
      //   const uiAmount = await amountToUiAmount(
      //     connection,
      //     owner,
      //     amoneyy.publicKey,
      //     tokenInfo.amount,
      //     TOKEN_2022_PROGRAM_ID
      //   );

      //   console.log("UI Amount is:", uiAmount);
    } catch (err) {
      console.log(err, "unstaking token fail");

      //   const tokenInfo = await getAccount(
      //     connection,
      //     amoneyyAccountForUser,
      //     undefined,
      //     TOKEN_2022_PROGRAM_ID
      //   );
      //   // console.log(tokenInfo)
      //   const uiAmount = await amountToUiAmount(
      //     connection,
      //     owner,
      //     amoneyy,
      //     tokenInfo.amount,
      //     TOKEN_2022_PROGRAM_ID
      //   );

      //   console.log("UI Amount is:", uiAmount);
    }

    const [withdrawRequestPda] = PublicKey.findProgramAddressSync(
  [
    Buffer.from("withdraw"),
    user.publicKey.toBuffer(),
    new anchor.BN(0).toArrayLike(Buffer, "le", 8)
  ],
  FORTIS_PROGRAM.programId
);

    try {
      const tx = await FORTIS_PROGRAM.methods
        .withdraw(new anchor.BN(100), new anchor.BN(0))
        .accounts({
          user: user.publicKey,
          plateformOwner: plateformOwner.publicKey,
        })
        .signers([user, plateformOwner])
        .transaction();

        const txHash = await provider.sendAndConfirm(tx, [user, plateformOwner]);
    } catch (err) {
      console.log("error from withdraw = ", err);
    }
  });
});
