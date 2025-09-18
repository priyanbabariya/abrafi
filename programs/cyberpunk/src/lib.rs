use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::{AssociatedToken},
    token_2022::{self, MintTo, Token2022, TransferChecked},
    token_interface,
};
use spl_token_2022::{
    extension::{
        interest_bearing_mint::InterestBearingConfig, BaseStateWithExtensions, StateWithExtensions,
    },
    state::Mint as SplMint,
};

declare_id!("8idTK5Qdy48gMR9zaszb74nBZf42zGGqgxNLcijX8qo3");

pub const FORTIS: Pubkey = pubkey!("94PegwFcThXWcEa4t4nrAHobmD6iSeLPJXpsebpQPM3k");
pub const FORTIS_RECEIPT: Pubkey = pubkey!("6BnSnERoUJcy2ewAEh5eRKbUgcorsfCBSxkBXkeaN47V");

#[program]
pub mod cyberpunk {
    use super::*;

    const DEFAULT_COOLDOWN: u64 = 7 * 24 * 60 * 60;
    pub fn stake(_ctx: Context<Stake>, _amount: u64) -> Result<()> {
        token_2022::transfer_checked(
            CpiContext::new_with_signer(
                _ctx.accounts.token_program.to_account_info(),
                TransferChecked {
                    from: _ctx.accounts.user_fortis_token_account.to_account_info(),
                    to: _ctx.accounts.plateform_owner_fortis_token_account.to_account_info(),
                    authority: _ctx.accounts.user.to_account_info(),
                    mint: _ctx.accounts.fortis.to_account_info(),
                },
                &[],
            ),
            _amount,
            0,  
        )?;

        token_2022::mint_to(
            CpiContext::new(
                _ctx.accounts.token_program.to_account_info(),
                MintTo {
                    mint: _ctx.accounts.fortis_receipt.to_account_info(),
                    to: _ctx.accounts.user_fortis_reciept_token_account.to_account_info(),
                    authority: _ctx.accounts.plateform_owner.to_account_info(),
                },
            ),
            _amount,
        )?;

        Ok(())
    }

    pub fn unstake(_ctx: Context<Unstake>, _amount: u64) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;

        let ui_amount = {
            let mint = _ctx.accounts.fortis_receipt.to_account_info();
            let mint_data = &mint.try_borrow_data()?;
            let base = StateWithExtensions::<SplMint>::unpack(&mint_data)?;
            let config = base.get_extension::<InterestBearingConfig>()?;
            config.amount_to_ui_amount(_amount, 0, now)
        };

        msg!("ui amount : {} ", ui_amount.clone().unwrap());

        token_2022::burn(
            CpiContext::new(
                _ctx.accounts.token_program.to_account_info(),
                token_2022::Burn {
                    mint: _ctx.accounts.fortis_receipt.to_account_info(),
                    from: _ctx.accounts.user_forsit_receipt_token_account.to_account_info(),
                    authority: _ctx.accounts.user.to_account_info(),
                },
            ),
            _amount,
        )?;

        let transfer_amount = ui_amount.unwrap().parse::<u64>();
        let transfer_amount2 = transfer_amount.unwrap();

        token_2022::transfer_checked(
            CpiContext::new_with_signer(
                _ctx.accounts.token_program.to_account_info(),
                TransferChecked { 
                    from: _ctx.accounts.plateform_owner_forsit_token_account.to_account_info(),
                    to: _ctx.accounts.user_forsit_token_account.to_account_info(),
                    mint: _ctx.accounts.fortis.to_account_info(),
                    authority: _ctx.accounts.plateform_owner.to_account_info(),
                },
                &[],
            ),
            transfer_amount2,
            0,
        )?;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct Stake<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut)]
    pub plateform_owner: Signer<'info>,
    #[account(mut, address = FORTIS)]
    pub fortis: InterfaceAccount<'info, token_interface::Mint>,
    #[account(mut, address = FORTIS_RECEIPT)]
    pub fortis_receipt: InterfaceAccount<'info, token_interface::Mint>,
    #[account(mut, associated_token::mint = fortis, associated_token::authority = user , associated_token::token_program = token_program)]
    pub user_fortis_token_account: InterfaceAccount<'info, token_interface::TokenAccount>,
    #[account(init_if_needed, payer = plateform_owner, associated_token::mint = fortis, associated_token::authority = plateform_owner, associated_token::token_program = token_program)]
    pub plateform_owner_fortis_token_account: InterfaceAccount<'info, token_interface::TokenAccount>,
    #[account(init_if_needed, payer = user , associated_token::mint = fortis_receipt, associated_token::authority = user, associated_token::token_program = token_program)]
    pub user_fortis_reciept_token_account: InterfaceAccount<'info, token_interface::TokenAccount>,
    pub token_program: Program<'info, Token2022>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Unstake<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut, signer)]
    pub plateform_owner: Signer<'info>,
    #[account(mut, address = FORTIS)]
    pub fortis: InterfaceAccount<'info, token_interface::Mint>,
    #[account(mut, address = FORTIS_RECEIPT)]
    pub fortis_receipt: InterfaceAccount<'info, token_interface::Mint>,
    #[account(mut, associated_token::mint = fortis, associated_token::authority = user, associated_token::token_program = token_program)]
    pub user_forsit_token_account: InterfaceAccount<'info, token_interface::TokenAccount>,
    #[account(mut, associated_token::mint = fortis, associated_token::authority = plateform_owner, associated_token::token_program = token_program)]
    pub plateform_owner_forsit_token_account: InterfaceAccount<'info, token_interface::TokenAccount>,
    #[account(mut, associated_token::mint = fortis_receipt, associated_token::authority = user, associated_token::token_program = token_program)]
    pub user_forsit_receipt_token_account: InterfaceAccount<'info, token_interface::TokenAccount>,
    pub token_program: Program<'info, Token2022>,
    pub system_program: Program<'info, System>,
}