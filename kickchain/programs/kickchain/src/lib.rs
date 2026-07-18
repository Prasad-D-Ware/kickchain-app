use anchor_lang::prelude::*;

declare_id!("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");

// rarity band from odds (decimal x1000): 0 common, 1 rare, 2 epic, 3 legendary
fn rarity_from_odds(odds_x1000: u32) -> u8 {
    if odds_x1000 < 2000 {
        0
    } else if odds_x1000 < 3500 {
        1
    } else if odds_x1000 < 7000 {
        2
    } else {
        3
    }
}

#[program]
pub mod kickchain {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let config = &mut ctx.accounts.config;
        config.admin = ctx.accounts.admin.key();
        config.bump = ctx.bumps.config;
        Ok(())
    }

    pub fn init_market(
        ctx: Context<InitMarket>,
        fixture_id: u64,
        market_type: u8,
        subject_id: u64,
        line: u16,
        kickoff_ts: i64,
        odds: [u32; 3],
    ) -> Result<()> {
        let m = &mut ctx.accounts.market;
        m.fixture_id = fixture_id;
        m.market_type = market_type;
        m.subject_id = subject_id;
        m.line = line;
        m.kickoff_ts = kickoff_ts;
        m.status = 0;
        m.odds = odds;
        m.result = 255;
        m.mint_count = 0;
        m.bump = ctx.bumps.market;
        Ok(())
    }

    pub fn update_market_odds(
        ctx: Context<UpdateMarket>,
        _fixture_id: u64,
        _market_type: u8,
        _subject_id: u64,
        status: u8,
        odds: [u32; 3],
    ) -> Result<()> {
        let m = &mut ctx.accounts.market;
        m.status = status;
        m.odds = odds;
        Ok(())
    }

    pub fn submit_prediction(
        ctx: Context<SubmitPrediction>,
        _fixture_id: u64,
        _market_type: u8,
        _subject_id: u64,
        pick: u8,
    ) -> Result<()> {
        require!(pick < 3, KickchainError::InvalidPick);
        let m = &mut ctx.accounts.market;
        require!(m.status == 0, KickchainError::MarketNotOpen);
        let odds_at_pick = m.odds[pick as usize];
        require!(odds_at_pick > 0, KickchainError::InvalidPick);
        m.mint_count = m.mint_count.saturating_add(1);
        let p = &mut ctx.accounts.prediction;
        p.user = ctx.accounts.user.key();
        p.market = m.key();
        p.fixture_id = m.fixture_id;
        p.market_type = m.market_type;
        p.pick = pick;
        p.odds_at_pick = odds_at_pick;
        p.rarity = rarity_from_odds(odds_at_pick);
        p.edition = m.mint_count;
        p.settled = false;
        p.won = false;
        p.bump = ctx.bumps.prediction;
        Ok(())
    }

    pub fn settle_market(
        ctx: Context<SettleMarket>,
        _fixture_id: u64,
        _market_type: u8,
        _subject_id: u64,
        result_index: u8,
    ) -> Result<()> {
        require!(result_index < 3, KickchainError::InvalidResult);
        let m = &mut ctx.accounts.market;
        m.result = result_index;
        m.status = 2;
        Ok(())
    }

    pub fn settle_prediction(
        ctx: Context<SettlePrediction>,
        _fixture_id: u64,
        _market_type: u8,
        _subject_id: u64,
    ) -> Result<()> {
        let m = &ctx.accounts.market;
        let p = &mut ctx.accounts.prediction;
        require!(m.status == 2, KickchainError::MarketNotFinal);
        require!(!p.settled, KickchainError::AlreadySettled);
        require!(p.market == m.key(), KickchainError::MarketMismatch);
        p.settled = true;
        p.won = p.pick == m.result;
        Ok(())
    }
}

#[account]
#[derive(InitSpace)]
pub struct Config {
    pub admin: Pubkey,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Market {
    pub fixture_id: u64,
    pub market_type: u8,
    pub subject_id: u64,
    pub line: u16,
    pub kickoff_ts: i64,
    pub status: u8,
    pub odds: [u32; 3],
    pub result: u8,
    pub mint_count: u32,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Prediction {
    pub user: Pubkey,
    pub market: Pubkey,
    pub fixture_id: u64,
    pub market_type: u8,
    pub pick: u8,
    pub odds_at_pick: u32,
    pub rarity: u8,
    pub edition: u32,
    pub settled: bool,
    pub won: bool,
    pub bump: u8,
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(init, payer = admin, space = 8 + Config::INIT_SPACE, seeds = [b"config"], bump)]
    pub config: Account<'info, Config>,
    #[account(mut)]
    pub admin: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(fixture_id: u64, market_type: u8, subject_id: u64)]
pub struct InitMarket<'info> {
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(
        init,
        payer = admin,
        space = 8 + Market::INIT_SPACE,
        seeds = [b"market", fixture_id.to_le_bytes().as_ref(), &[market_type], subject_id.to_le_bytes().as_ref()],
        bump
    )]
    pub market: Account<'info, Market>,
    #[account(mut, address = config.admin @ KickchainError::Unauthorized)]
    pub admin: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(fixture_id: u64, market_type: u8, subject_id: u64)]
pub struct UpdateMarket<'info> {
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(
        mut,
        seeds = [b"market", fixture_id.to_le_bytes().as_ref(), &[market_type], subject_id.to_le_bytes().as_ref()],
        bump = market.bump
    )]
    pub market: Account<'info, Market>,
    #[account(address = config.admin @ KickchainError::Unauthorized)]
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(fixture_id: u64, market_type: u8, subject_id: u64)]
pub struct SubmitPrediction<'info> {
    #[account(
        mut,
        seeds = [b"market", fixture_id.to_le_bytes().as_ref(), &[market_type], subject_id.to_le_bytes().as_ref()],
        bump = market.bump
    )]
    pub market: Account<'info, Market>,
    #[account(
        init,
        payer = user,
        space = 8 + Prediction::INIT_SPACE,
        seeds = [b"prediction", user.key().as_ref(), market.key().as_ref()],
        bump
    )]
    pub prediction: Account<'info, Prediction>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(fixture_id: u64, market_type: u8, subject_id: u64)]
pub struct SettleMarket<'info> {
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(
        mut,
        seeds = [b"market", fixture_id.to_le_bytes().as_ref(), &[market_type], subject_id.to_le_bytes().as_ref()],
        bump = market.bump
    )]
    pub market: Account<'info, Market>,
    #[account(address = config.admin @ KickchainError::Unauthorized)]
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(fixture_id: u64, market_type: u8, subject_id: u64)]
pub struct SettlePrediction<'info> {
    #[account(
        seeds = [b"market", fixture_id.to_le_bytes().as_ref(), &[market_type], subject_id.to_le_bytes().as_ref()],
        bump = market.bump
    )]
    pub market: Account<'info, Market>,
    #[account(mut)]
    pub prediction: Account<'info, Prediction>,
    pub caller: Signer<'info>,
}

#[error_code]
pub enum KickchainError {
    #[msg("Signer is not the configured admin/crank authority")]
    Unauthorized,
    #[msg("Market is not open for predictions")]
    MarketNotOpen,
    #[msg("Pick must be a valid selection index (0-2) with non-zero odds")]
    InvalidPick,
    #[msg("Result index must be 0-2")]
    InvalidResult,
    #[msg("Market is not final yet")]
    MarketNotFinal,
    #[msg("Prediction already settled")]
    AlreadySettled,
    #[msg("Prediction does not belong to this market")]
    MarketMismatch,
}
