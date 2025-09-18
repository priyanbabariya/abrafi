use anchor_lang::prelude::*;
use anchor_lang::system_program;
use anchor_spl::{
    token_2022::{
        self,
        spl_token_2022::{extension::ExtensionType, pod::PodMint},
        InitializeMint2, Token2022,
    },
    token_interface::{interest_bearing_mint_initialize, InterestBearingMintInitialize},
};

declare_id!("AevimrVfZDGDCCDcRBQ5EdS8gaqBPf9mQpzr8m1jjzbU");

#[program]

pub mod receipt_token {

    use super::*;

    pub fn init(_ctx: Context<Init>) -> Result<()> {
        let mint_size = ExtensionType::try_calculate_account_len::<PodMint>(&[
            ExtensionType::InterestBearingConfig,
        ])?;

        system_program::create_account(
            CpiContext::new(
                _ctx.accounts.system_program.to_account_info(),
                system_program::CreateAccount {
                    from: _ctx.accounts.plateform_owner.to_account_info(),
                    to: _ctx.accounts.fortis_receipt.to_account_info(),
                },
            ),
            10000000,
            mint_size as u64,
            &_ctx.accounts.token_program.key(),
        )?;

        interest_bearing_mint_initialize(
            CpiContext::new(
                _ctx.accounts.token_program.to_account_info(),
                InterestBearingMintInitialize {
                    token_program_id: _ctx.accounts.token_program.to_account_info(),
                    mint: _ctx.accounts.fortis_receipt.to_account_info(),
                },
            ),
            Some(_ctx.accounts.plateform_owner.key()),
            10000,
        )?;

        token_2022::initialize_mint2(
            CpiContext::new(
                _ctx.accounts.token_program.to_account_info(),
                InitializeMint2 {
                    mint: _ctx.accounts.fortis_receipt.to_account_info(),
                },
            ),
            0,
            &_ctx.accounts.plateform_owner.key(),
            Some(&_ctx.accounts.plateform_owner.key()),
        )?;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct Init<'info> {
    #[account(mut)]
    pub plateform_owner: Signer<'info>,
    #[account(mut)]
    pub fortis_receipt: Signer<'info>,
    pub token_program: Program<'info, Token2022>,
    pub system_program: Program<'info, System>,
}
