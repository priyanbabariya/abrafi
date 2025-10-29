import * as anchor from "@coral-xyz/anchor";
import { bs58 } from "@coral-xyz/anchor/dist/cjs/utils/bytes";
import dotenv from "dotenv";
import { LendToken } from "../target/types/lend_token";
import { PublicKey } from "@solana/web3.js";
const IDL = require("../target/idl/lend_token");
dotenv.config();

describe("lend_token", () => {

    let LEND_PROGRAM: anchor.Program<LendToken>;
    let provider: anchor.AnchorProvider;
    let borrowerKeypair: anchor.web3.Keypair;

    beforeEach(async () => {
        const connection = new anchor.web3.Connection(
            "https://api.devnet.solana.com",
            "confirmed"
        );

        const borrowerPrivateKey = process.env.USER_PRIVATE_KEY;

        borrowerKeypair = anchor.web3.Keypair.fromSecretKey(bs58.decode(borrowerPrivateKey));
        const borrowerWallte = new anchor.Wallet(borrowerKeypair);
        provider = new anchor.AnchorProvider(connection, borrowerWallte, {
          preflightCommitment: "confirmed",  
        });

        LEND_PROGRAM = new anchor.Program<LendToken>(IDL, provider);
    })

    it("should transfer sol", async () => {
        const plateformOwnerPrivateKey = process.env.PLATEFORM_OWNER_PRIVATE_KEY;
        const plateformOwnerKeyPair = anchor.web3.Keypair.fromSecretKey(bs58.decode(plateformOwnerPrivateKey));

        const solUsdPriceAccount = new PublicKey("J83w4HKfqxwcq3BEMMkPFSppX3gqekLyLJBexebFVkix");
    
        try {
            
            const tx = await LEND_PROGRAM.methods.borrow(new anchor.BN(10))
            .accounts({
                borrower: borrowerKeypair.publicKey,
                plateformOwner: plateformOwnerKeyPair.publicKey,
                pythPriceAccount: solUsdPriceAccount
            })
            .signers([borrowerKeypair, plateformOwnerKeyPair])
            .transaction();

            const txSig = provider.sendAndConfirm(tx, [borrowerKeypair, plateformOwnerKeyPair]);

            console.log("sol transfer secuessfull", await txSig);

        } catch (err) {
            console.log("sol transfer failed = ", err);
        }
    })    

})