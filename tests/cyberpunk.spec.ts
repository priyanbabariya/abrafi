import * as anchor from "@coral-xyz/anchor";
import { Keypair, PublicKey } from "@solana/web3.js";
import { Cyberpunk } from "../target/types/cyberpunk";
import {
  amountToUiAmount,
  getAccount,
  TOKEN_2022_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress,
} from "@solana/spl-token";
import { bs58 } from "@coral-xyz/anchor/dist/cjs/utils/bytes";
const IDL = require("../target/idl/cyberpunk.json");
import dotenv from "dotenv";
dotenv.config();

jest.setTimeout(20000);

describe("Nft2", () => {
  let NFT_PROGRAM: anchor.Program<Cyberpunk>;
  let NFT_CONTERCT_ADDRESS: PublicKey;
  let provider: anchor.AnchorProvider;
  let connection: anchor.web3.Connection;
  beforeAll(async () => {
    try {
      NFT_CONTERCT_ADDRESS = new PublicKey(
        process.env.CYBERPUBK_CONTRACT_ADDRESS
      );

      connection = new anchor.web3.Connection(
        "https://api.devnet.solana.com",
        "confirmed"
      );
      const keypair = Keypair.fromSecretKey(
        new Uint8Array([
          50, 161, 120, 214, 3, 125, 254, 154, 105, 116, 60, 204, 57, 174, 25,
          224, 151, 229, 153, 231, 186, 4, 56, 152, 149, 116, 163, 194, 144,
          168, 94, 169, 222, 188, 113, 169, 36, 241, 148, 23, 183, 27, 154, 24,
          72, 251, 104, 157, 69, 234, 65, 245, 144, 126, 134, 58, 74, 219, 2,
          45, 109, 113, 93, 254,
        ])
      );

      const wallet = new anchor.Wallet(keypair);
      provider = new anchor.AnchorProvider(connection, wallet, {
        preflightCommitment: "confirmed",
      });

      anchor.setProvider(provider);

      NFT_PROGRAM = new anchor.Program<Cyberpunk>(IDL, provider);
    } catch (error) {
      console.log(error, "error");
    }
  });

  it("should init pool", async () => {
    const ownerPrivateKey: string = process.env.USER_PRIVATE_KEY;

    const owner = anchor.web3.Keypair.fromSecretKey(
      bs58.decode(ownerPrivateKey)
    );

    const plateformOwner = anchor.web3.Keypair.fromSecretKey(
     bs58.decode(process.env.PLATEFORM_OWNER_PRIVATE_KEY)
    );

    const fortis = new PublicKey(
      "94PegwFcThXWcEa4t4nrAHobmD6iSeLPJXpsebpQPM3k"
    );
    // const userTokenAccountAddress = await getAssociatedTokenAddress(
    //   amoeny.publicKey,
    //   owner.publicKey,
    //   false,
    //   TOKEN_2022_PROGRAM_ID,
    //   ASSOCIATED_TOKEN_PROGRAM_ID
    // );

    // const poolPda = await PublicKey.findProgramAddressSync(
    //   [Buffer.from("pool"), amoeny.publicKey.toBuffer()],
    //   NFT_CONTERCT_ADDRESS
    // );

    const pool_vault = await getAssociatedTokenAddress(
      fortis,
      plateformOwner.publicKey,
      false,
      TOKEN_2022_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    );

    const fortisReceipt = new PublicKey(
      "6BnSnERoUJcy2ewAEh5eRKbUgcorsfCBSxkBXkeaN47V"
    );

    // const amoneyyAccountForUser = await getAssociatedTokenAddress(
    //   amoneyy,
    //   owner.publicKey,
    //   false,
    //   TOKEN_2022_PROGRAM_ID,
    //   ASSOCIATED_TOKEN_PROGRAM_ID
    // );

    // const amoneyyAccountForPoolValut = await getAssociatedTokenAddress(
    //   amoneyy,
    //   plateformOwner.publicKey,
    //   false,
    //   TOKEN_2022_PROGRAM_ID,
    //   ASSOCIATED_TOKEN_PROGRAM_ID
    // );

    try {
      const tx = await NFT_PROGRAM.methods
        .stake()
        .accounts({
          user: owner.publicKey,
        })
        .signers([owner])
        .transaction();

      const txSig = await provider.sendAndConfirm(tx, [owner]);

      console.log("staking token secuessfull");
    } catch (err) {
      console.log("Error from staking token ", err);
    }

    await new Promise((res) => setTimeout(res, 5000));

    try {
      const tx = await NFT_PROGRAM.methods
        .unstake()
        .accounts({
          user: owner.publicKey,
          plateformOwner: plateformOwner.publicKey,
        })
        .signers([owner, plateformOwner])
        .transaction();

      const txSig = await provider.sendAndConfirm(tx, [owner, plateformOwner]);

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
  });
});
