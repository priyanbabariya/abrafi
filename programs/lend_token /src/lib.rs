use anchor_lang::{prelude::*, solana_program::pubkey};
use anchor_spl::{associated_token::AssociatedToken, token_2022::Token2022, token_interface};
use pyth_sdk_solana::state::SolanaPriceAccount;

declare_id!("BX3HzgZREkmprhLYcVHqTgFhevXwQUHZ417Vvfdkxmv3");

const USDC_ADDRESS: Pubkey = pubkey!("ArPQMGVwpmW6ZrbhaCEcS7ViDWV28zGKwU3MA2YyxmZH");
const INTEREST_RATE: u8 = 15;
const CUT: u8 = 20;

#[program]
pub mod lend_token {

    use anchor_spl::{token_2022::{self, TransferChecked}};

    use super::*;
    pub fn borrow(_ctx: Context<Borrow>, amount: u64, loan_duration_year: u8, lone_count: u64) -> Result<()> {

        require!(loan_duration_year < 6 , ErrorCode::MaxLoneDuration);

        let mut price_feed =
            SolanaPriceAccount::account_info_to_feed(&_ctx.accounts.pyth_price_account);

        let mut price_data;
        let mut one_sol_price: u64 = 0;

        match price_feed {
            Ok(val) => {
                price_data = val.get_price_unchecked();
                one_sol_price = price_data.price as u64;
                if let Some(val) = one_sol_price.checked_div(100) {
                    one_sol_price = val;
                }
                msg!(
                    "SOL/USD Price: {} x 10^",
                    price_data.price
                );
                msg!("age = {}", price_data.publish_time);
            }
            Err(err) => msg!("{}", err),
        }

        let scale: u64 = 1_000_000_000;
        let precision: u64 = 1_000_000;

        let mut sol_in_lamport: u64 = 0;
        let mut amount_scaled: u64 = 0;

        if let Some(val) = amount.checked_mul(precision) {
            amount_scaled = val;
        }
        
        require!(one_sol_price > 0 , ErrorCode::ZeroValue);

            if let Some(val) = amount_scaled
                .checked_mul(scale)
                .and_then(|v| v.checked_div(one_sol_price))
            {
                if let Some(cut) = val.checked_mul(CUT as u64).and_then(|v| v.checked_div(100)) {
                    if let Some(totel) = val.checked_add(cut) {
                        sol_in_lamport = totel;
                        msg!("sol_in_lamport {}", sol_in_lamport);
                    }
                }
            }

        let ix = anchor_lang::solana_program::system_instruction::transfer(
            &_ctx.accounts.borrower.key(),
            &_ctx.accounts.plateform_owner.key(),
            sol_in_lamport,
        );

        anchor_lang::solana_program::program::invoke(
            &ix,
            &[
                _ctx.accounts.borrower.to_account_info(),
                _ctx.accounts.plateform_owner.to_account_info(),
                _ctx.accounts.system_program.to_account_info(),
            ],
        )?;

        token_2022::transfer_checked(
            CpiContext::new(
                _ctx.accounts.token_program.to_account_info(),
                TransferChecked {
                    from: _ctx
                        .accounts
                        .plateform_owner_usdc_token_account
                        .to_account_info(),
                    to: _ctx.accounts.borrower_usdc_token_account.to_account_info(),
                    mint: _ctx.accounts.usdc_account.to_account_info(),
                    authority: _ctx.accounts.plateform_owner.to_account_info(),
                },
            ),
            amount_scaled,
            0,
        )?;


        msg!("{} usdc token transfered to borrower", amount_scaled);

        // let time = Clock::get()?.unix_timestamp;
        // find_next_month_end(time as u64);

        let mut next_installment= 0;


        Ok(())
    }

   
}

fn find_next_month_end(currant_time: u64) -> u64 {
    let total_year_till_2025: u64 = 54;
    let total_leap_year_till_2025: u64 = 14;
    let total_non_leap_year_till_2025: u64 = 40;

    let mut total_leap_seconds = 0;

    if let Some(val) = total_leap_year_till_2025.checked_mul(366 as u64).and_then(|v| v.checked_mul(24)).and_then(|v| v.checked_mul(60 as u64)).and_then(|v| v.checked_mul(60)) {
        total_leap_seconds = val;
    }

    let mut total_non_leap_seconds = 0;

    if let Some(val) = total_non_leap_year_till_2025.checked_mul(365 as u64).and_then(|v| v.checked_mul(24)).and_then(|v| v.checked_mul(60 as u64)).and_then(|v| v.checked_mul(60)) {
        total_non_leap_seconds = val;
    }

    let mut total_seconds = 0;

    if let Some(val) = total_leap_seconds.checked_add(total_non_leap_seconds) {
        total_seconds = val;
    }

    if total_seconds == 0 {
        return 0;
    }

    let mut remaining_time = 0;

    if let Some(val) = currant_time.checked_sub(total_seconds) {
        remaining_time = val;
    }



    0
    

}

#[account]
#[derive(InitSpace)]
pub struct LoneData {
    pub amount: u64,
    pub staked_sol_amount: u64,
    pub lone_taken_date: u64,
    pub lone_end_date: u64,
    pub last_installment_payment_date: u64,
    pub penalty_amount: u64,
    pub next_installment_date: u64,
    pub total_delay_count: u8,
    pub remaining_lone_amount: u64,
}

#[derive(Accounts)]
#[instruction(lone_count: u64)]
pub struct Borrow<'info> {
    #[account(mut)]
    pub borrower: Signer<'info>,
    #[account(mut)]
    pub plateform_owner: Signer<'info>,
    #[account(address = USDC_ADDRESS)]
    pub usdc_account: InterfaceAccount<'info, token_interface::Mint>,
    #[account(init_if_needed, payer = borrower, seeds = [b"lone_data", borrower.key.as_ref(), lone_count.to_be_bytes().as_ref()], space = 8 + LoneData::INIT_SPACE, bump)]
    pub lone_account: Account<'info, LoneData>,
    #[account(init_if_needed, payer = borrower, associated_token::mint = usdc_account, associated_token::authority = borrower, associated_token::token_program = token_program)]
    pub borrower_usdc_token_account: InterfaceAccount<'info, token_interface::TokenAccount>,
    #[account(mut, associated_token::mint = usdc_account, associated_token::authority = plateform_owner, associated_token::token_program = token_program)]
    pub plateform_owner_usdc_token_account: InterfaceAccount<'info, token_interface::TokenAccount>,
    /// CHECK: This is the Pyth SOL/USD price feed account
    pub pyth_price_account: AccountInfo<'info>,
    pub token_program: Program<'info, Token2022>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[error_code]
pub enum ErrorCode {
    #[msg("No price data available")]
    NoPriceData,
    #[msg("lone duration can not be more then 5 years")]
    MaxLoneDuration,
    #[msg("value could not be zero")]
    ZeroValue,
}
