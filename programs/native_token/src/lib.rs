use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::{AssociatedToken},
    token_2022::{self, Token2022, MintTo},
    token_interface,
};

declare_id!("CTLKW1ujxLp5JN4mFmqgy8Fmhng8RHqXMZfDEWFycFL9");

pub const USDC_TOKEN: Pubkey = pubkey!("ArPQMGVwpmW6ZrbhaCEcS7ViDWV28zGKwU3MA2YyxmZH");
pub const FORTIS: Pubkey = pubkey!("94PegwFcThXWcEa4t4nrAHobmD6iSeLPJXpsebpQPM3k");

#[program]

pub mod native_token {

    use anchor_spl::token_2022::TransferChecked;

    use super::*;

    pub fn mint(_ctx: Context<Mint>, _amount: u64) -> Result<()> {

        token_2022::transfer_checked(
            CpiContext::new(
                _ctx.accounts.token_program.to_account_info(),
               TransferChecked {
                from: _ctx.accounts.user_usdc_token_account.to_account_info(),
                to: _ctx.accounts.plateform_owner_usdc_token_account.to_account_info(),
                mint: _ctx.accounts.usdc.to_account_info(),
                authority: _ctx.accounts.user.to_account_info()
               }
            ), 
            _amount,
            0
        )?;


        token_2022::mint_to(
            CpiContext::new(
                _ctx.accounts.token_program.to_account_info(),
                MintTo {
                    mint: _ctx.accounts.fortis.to_account_info(),
                    to: _ctx.accounts.user_fortis_token_account.to_account_info(),
                    authority: _ctx.accounts.platform_owner.to_account_info(),
                },
            ),
            _amount,
        )?;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct Mint<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut)]
    pub platform_owner: Signer<'info>,
    #[account(mut, address = FORTIS)]
    pub fortis: InterfaceAccount<'info, token_interface::Mint>,
    #[account(mut, address = USDC_TOKEN)]
    pub usdc: InterfaceAccount<'info, token_interface::Mint>,
    #[account(init_if_needed, payer = user, associated_token::mint = fortis, associated_token::authority = user, associated_token::token_program = token_program)]
    pub user_fortis_token_account: InterfaceAccount<'info, token_interface::TokenAccount>,
    #[account(mut, associated_token::mint = usdc, associated_token::authority = user, associated_token::token_program = token_program)]
    pub user_usdc_token_account: InterfaceAccount<'info, token_interface::TokenAccount>,
    #[account(init_if_needed, payer = platform_owner, associated_token::mint = usdc, associated_token::authority = platform_owner, associated_token::token_program = token_program )]
    pub plateform_owner_usdc_token_account: InterfaceAccount<'info, token_interface::TokenAccount>,
    pub token_program: Program<'info, Token2022>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}
