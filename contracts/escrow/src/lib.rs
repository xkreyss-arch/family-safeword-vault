#![no_std]

//! TitipTuntas — milestone escrow for Indonesian freelancers (Soroban v1).
//!
//! Implements the frozen interface in `INTERFACE.md` exactly:
//! create (link) -> freelancer accept (terms_hash bound) -> client fund ->
//! per-milestone submit / approve / timeout-claim / dispute / arbiter split /
//! 14-day 50-50 dispute fallback / expiry refund / two-path cancel.
//!
//! Security invariants (INTERFACE §5):
//! - No admin, no pause, no withdraw, no setters. The only deploy-time state
//!   is the immutable token allowlist set by the constructor.
//! - Every mutator `require_auth`s the named party AND checks it equals the
//!   stored party address. Only `claim_dispute_fallback` and
//!   `extend_escrow_ttl` are permissionless, and neither can redirect funds.
//! - Every milestone mutator requires the escrow to be `Funded` (C-1).
//! - Status + accounting are saved before any token transfer
//!   (checks-effects-interactions); terminal milestone states have no exits.
//! - TTL: every mutation extends instance + escrow + all milestone entries
//!   (threshold 518_400 ledgers, extend_to 1_036_800 ledgers).

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, BytesN, Env,
    Symbol, Vec,
};

/// TTL threshold in ledgers (~30 days at ~5s/ledger). INTERFACE §5.8.
pub const TTL_THRESHOLD: u32 = 518_400;
/// TTL extend-to in ledgers (~60 days at ~5s/ledger). INTERFACE §5.8.
pub const TTL_EXTEND_TO: u32 = 1_036_800;

const MAX_MILESTONES: u32 = 20;
const MAX_DEADLINE_HORIZON: u64 = 15_552_000; // 180 days
const MIN_REVIEW_WINDOW: u64 = 60; // demo minimum, one number everywhere
const MAX_REVIEW_WINDOW: u64 = 2_592_000; // 30 days
const DISPUTE_DECISION_WINDOW: u64 = 1_209_600; // 14 days
const FALLBACK_BPS: u32 = 5_000; // 50/50
const BPS_DENOMINATOR: i128 = 10_000;
const MAX_TOTAL: i128 = i128::MAX / 10_000;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    EscrowNotFound = 1,
    MilestoneNotFound = 2,
    Unauthorized = 3,
    InvalidStatus = 4,
    InvalidAmount = 5,
    InvalidDeadline = 6,
    InvalidParties = 7,
    TooManyMilestones = 8,
    ReviewWindowActive = 9,
    ReviewWindowExpired = 10,
    DeadlineNotReached = 11,
    DeadlinePassed = 12,
    InvalidBps = 13,
    AlreadyFunded = 14,
    NotFunded = 15,
    Overflow = 16,
    TokenNotAllowed = 17,
    NotAccepted = 18,
    TermsHashMismatch = 19,
    DisputeWindowActive = 20,
    DisputeWindowExpired = 21,
    InvalidReviewWindow = 22,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum EscrowStatus {
    Created,
    Accepted,
    Funded,
    Completed,
    Cancelled,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum MilestoneStatus {
    Pending,
    Submitted,
    Released,
    Disputed,
    Resolved,
    Refunded,
    Cancelled,
}

impl MilestoneStatus {
    fn is_terminal(&self) -> bool {
        matches!(
            self,
            MilestoneStatus::Released
                | MilestoneStatus::Resolved
                | MilestoneStatus::Refunded
                | MilestoneStatus::Cancelled
        )
    }
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Escrow {
    pub client: Address,
    pub freelancer: Address,
    pub arbiter: Address,
    pub token: Address,
    pub total: i128,
    pub status: EscrowStatus,
    pub milestone_count: u32,
    pub created_at: u64,
    pub accepted_at: u64,
    pub terms_hash: BytesN<32>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Milestone {
    pub amount: i128,
    pub deadline: u64,
    pub review_window: u64,
    pub status: MilestoneStatus,
    pub submitted_at: u64,
    pub disputed_at: u64,
    pub proof_hash: Option<BytesN<32>>,
    pub released_to_freelancer: i128,
    pub refunded_to_client: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MilestoneInput {
    pub amount: i128,
    pub deadline: u64,
    pub review_window: u64,
}

#[contracttype]
#[derive(Clone)]
enum InstanceKey {
    NextEscrowId,
    AllowlistXlm,
    AllowlistUsdc,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Escrow(u64),
    Milestone(u64, u32),
}


// Events (INTERFACE section 4): topics ("escrow", <name>, escrow_id[, milestone_idx]).
#[contractevent(topics = ["escrow", "EscrowCreated"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct EscrowCreated {
    #[topic]
    pub escrow_id: u64,
    pub client: Address,
    pub freelancer: Address,
    pub arbiter: Address,
    pub token: Address,
    pub total: i128,
    pub milestone_count: u32,
    pub terms_hash: BytesN<32>,
}
#[contractevent(topics = ["escrow", "EscrowAccepted"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct EscrowAccepted {
    #[topic]
    pub escrow_id: u64,
    pub freelancer: Address,
    pub terms_hash: BytesN<32>,
}
#[contractevent(topics = ["escrow", "EscrowFunded"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct EscrowFunded {
    #[topic]
    pub escrow_id: u64,
    pub client: Address,
    pub total: i128,
}
#[contractevent(topics = ["escrow", "MilestoneSubmitted"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MilestoneSubmitted {
    #[topic]
    pub escrow_id: u64,
    #[topic]
    pub milestone_idx: u32,
    pub freelancer: Address,
    pub proof_hash: BytesN<32>,
    pub submitted_at: u64,
}
#[contractevent(topics = ["escrow", "MilestoneReleased"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MilestoneReleased {
    #[topic]
    pub escrow_id: u64,
    #[topic]
    pub milestone_idx: u32,
    pub amount: i128,
    pub via: Symbol,
}
#[contractevent(topics = ["escrow", "MilestoneDisputed"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MilestoneDisputed {
    #[topic]
    pub escrow_id: u64,
    #[topic]
    pub milestone_idx: u32,
    pub client: Address,
    pub disputed_at: u64,
    pub dispute_deadline: u64,
}
#[contractevent(topics = ["escrow", "DisputeResolved"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DisputeResolved {
    #[topic]
    pub escrow_id: u64,
    #[topic]
    pub milestone_idx: u32,
    pub freelancer_bps: u32,
    pub to_freelancer: i128,
    pub to_client: i128,
    pub via: Symbol,
}
#[contractevent(topics = ["escrow", "MilestoneRefunded"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MilestoneRefunded {
    #[topic]
    pub escrow_id: u64,
    #[topic]
    pub milestone_idx: u32,
    pub amount: i128,
    pub via: Symbol,
}
#[contractevent(topics = ["escrow", "EscrowCancelled"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct EscrowCancelled {
    #[topic]
    pub escrow_id: u64,
    pub client: Address,
    pub refunded_total: i128,
}
#[contractevent(topics = ["escrow", "EscrowCompleted"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct EscrowCompleted {
    #[topic]
    pub escrow_id: u64,
    pub total: i128,
}

#[contract]
pub struct TitipTuntas;

#[contractimpl]
impl TitipTuntas {
    /// Deploy-time only: immutable token allowlist (XLM SAC, USDC SAC).
    /// No setter exists afterwards; there is no admin in v1.
    pub fn __constructor(env: Env, xlm_token: Address, usdc_token: Address) {
        env.storage()
            .instance()
            .set(&InstanceKey::AllowlistXlm, &xlm_token);
        env.storage()
            .instance()
            .set(&InstanceKey::AllowlistUsdc, &usdc_token);
        env.storage()
            .instance()
            .set(&InstanceKey::NextEscrowId, &0u64);
        env.storage()
            .instance()
            .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
    }

    pub fn create_escrow(
        env: Env,
        client: Address,
        freelancer: Address,
        arbiter: Address,
        token: Address,
        terms_hash: BytesN<32>,
        milestones: Vec<MilestoneInput>,
    ) -> Result<u64, Error> {
        client.require_auth();
        if freelancer == client || arbiter == client || arbiter == freelancer {
            return Err(Error::InvalidParties);
        }
        let (xlm, usdc) = Self::allowlist(&env);
        if token != xlm && token != usdc {
            return Err(Error::TokenNotAllowed);
        }
        let count = milestones.len();
        if count == 0 {
            return Err(Error::InvalidAmount);
        }
        if count > MAX_MILESTONES {
            return Err(Error::TooManyMilestones);
        }
        let now = env.ledger().timestamp();
        let max_deadline = now
            .checked_add(MAX_DEADLINE_HORIZON)
            .ok_or(Error::Overflow)?;
        let mut total: i128 = 0;
        let mut prev_deadline: u64 = 0;
        for m in milestones.iter() {
            if m.amount <= 0 {
                return Err(Error::InvalidAmount);
            }
            if m.deadline <= now || m.deadline > max_deadline || m.deadline < prev_deadline {
                return Err(Error::InvalidDeadline);
            }
            if m.review_window < MIN_REVIEW_WINDOW || m.review_window > MAX_REVIEW_WINDOW {
                return Err(Error::InvalidReviewWindow);
            }
            prev_deadline = m.deadline;
            total = total.checked_add(m.amount).ok_or(Error::Overflow)?;
            if total > MAX_TOTAL {
                return Err(Error::Overflow);
            }
        }

        let escrow_id: u64 = env
            .storage()
            .instance()
            .get(&InstanceKey::NextEscrowId)
            .unwrap_or(0);
        let next = escrow_id.checked_add(1).ok_or(Error::Overflow)?;
        env.storage()
            .instance()
            .set(&InstanceKey::NextEscrowId, &next);

        let escrow = Escrow {
            client: client.clone(),
            freelancer: freelancer.clone(),
            arbiter: arbiter.clone(),
            token: token.clone(),
            total,
            status: EscrowStatus::Created,
            milestone_count: count,
            created_at: now,
            accepted_at: 0,
            terms_hash: terms_hash.clone(),
        };
        Self::save_escrow(&env, escrow_id, &escrow);
        for (i, m) in milestones.iter().enumerate() {
            let milestone = Milestone {
                amount: m.amount,
                deadline: m.deadline,
                review_window: m.review_window,
                status: MilestoneStatus::Pending,
                submitted_at: 0,
                disputed_at: 0,
                proof_hash: None,
                released_to_freelancer: 0,
                refunded_to_client: 0,
            };
            Self::save_milestone(&env, escrow_id, i as u32, &milestone);
        }
        Self::extend_all_ttl(&env, escrow_id, count);
        EscrowCreated {
            escrow_id,
            client,
            freelancer,
            arbiter,
            token,
            total,
            milestone_count: count,
            terms_hash,
        }
        .publish(&env);
        Ok(escrow_id)
    }

    pub fn accept_escrow(
        env: Env,
        escrow_id: u64,
        freelancer: Address,
        terms_hash: BytesN<32>,
    ) -> Result<(), Error> {
        let mut escrow = Self::load_escrow(&env, escrow_id)?;
        freelancer.require_auth();
        if freelancer != escrow.freelancer {
            return Err(Error::Unauthorized);
        }
        if escrow.status != EscrowStatus::Created {
            return Err(Error::InvalidStatus);
        }
        if terms_hash != escrow.terms_hash {
            return Err(Error::TermsHashMismatch);
        }
        let first = Self::load_milestone(&env, &escrow, escrow_id, 0)?;
        let now = env.ledger().timestamp();
        if now >= first.deadline {
            return Err(Error::InvalidDeadline);
        }
        escrow.status = EscrowStatus::Accepted;
        escrow.accepted_at = now;
        Self::save_escrow(&env, escrow_id, &escrow);
        Self::extend_all_ttl(&env, escrow_id, escrow.milestone_count);
        EscrowAccepted {
            escrow_id,
            freelancer,
            terms_hash,
        }
        .publish(&env);
        Ok(())
    }

    pub fn fund_escrow(env: Env, escrow_id: u64, client: Address) -> Result<(), Error> {
        let mut escrow = Self::load_escrow(&env, escrow_id)?;
        client.require_auth();
        if client != escrow.client {
            return Err(Error::Unauthorized);
        }
        match escrow.status {
            EscrowStatus::Created => return Err(Error::NotAccepted),
            EscrowStatus::Accepted => {}
            EscrowStatus::Funded => return Err(Error::AlreadyFunded),
            EscrowStatus::Completed | EscrowStatus::Cancelled => {
                return Err(Error::InvalidStatus)
            }
        }
        let first = Self::load_milestone(&env, &escrow, escrow_id, 0)?;
        if env.ledger().timestamp() >= first.deadline {
            return Err(Error::InvalidDeadline);
        }
        // Effects before interaction.
        escrow.status = EscrowStatus::Funded;
        Self::save_escrow(&env, escrow_id, &escrow);
        Self::extend_all_ttl(&env, escrow_id, escrow.milestone_count);
        token::Client::new(&env, &escrow.token).transfer(
            &client,
            &env.current_contract_address(),
            &escrow.total,
        );
        EscrowFunded {
            escrow_id,
            client,
            total: escrow.total,
        }
        .publish(&env);
        Ok(())
    }

    pub fn submit_milestone(
        env: Env,
        escrow_id: u64,
        milestone_idx: u32,
        freelancer: Address,
        proof_hash: BytesN<32>,
    ) -> Result<(), Error> {
        let escrow = Self::load_escrow(&env, escrow_id)?;
        freelancer.require_auth();
        if freelancer != escrow.freelancer {
            return Err(Error::Unauthorized);
        }
        Self::require_funded(&escrow)?;
        let mut milestone = Self::load_milestone(&env, &escrow, escrow_id, milestone_idx)?;
        if milestone.status != MilestoneStatus::Pending {
            return Err(Error::InvalidStatus);
        }
        let now = env.ledger().timestamp();
        if now > milestone.deadline {
            return Err(Error::DeadlinePassed);
        }
        milestone.status = MilestoneStatus::Submitted;
        milestone.submitted_at = now;
        milestone.proof_hash = Some(proof_hash.clone());
        Self::save_milestone(&env, escrow_id, milestone_idx, &milestone);
        Self::extend_all_ttl(&env, escrow_id, escrow.milestone_count);
        MilestoneSubmitted {
            escrow_id,
            milestone_idx,
            freelancer,
            proof_hash,
            submitted_at: now,
        }
        .publish(&env);
        Ok(())
    }

    pub fn approve_milestone(
        env: Env,
        escrow_id: u64,
        milestone_idx: u32,
        client: Address,
    ) -> Result<(), Error> {
        let escrow = Self::load_escrow(&env, escrow_id)?;
        client.require_auth();
        if client != escrow.client {
            return Err(Error::Unauthorized);
        }
        Self::require_funded(&escrow)?;
        let mut milestone = Self::load_milestone(&env, &escrow, escrow_id, milestone_idx)?;
        if milestone.status != MilestoneStatus::Submitted {
            return Err(Error::InvalidStatus);
        }
        Self::release_to_freelancer(&env, &escrow, escrow_id, milestone_idx, &mut milestone, "Approve")
    }

    pub fn claim_timeout(
        env: Env,
        escrow_id: u64,
        milestone_idx: u32,
        freelancer: Address,
    ) -> Result<(), Error> {
        let escrow = Self::load_escrow(&env, escrow_id)?;
        freelancer.require_auth();
        if freelancer != escrow.freelancer {
            return Err(Error::Unauthorized);
        }
        Self::require_funded(&escrow)?;
        let mut milestone = Self::load_milestone(&env, &escrow, escrow_id, milestone_idx)?;
        if milestone.status != MilestoneStatus::Submitted {
            return Err(Error::InvalidStatus);
        }
        let review_end = milestone
            .submitted_at
            .checked_add(milestone.review_window)
            .ok_or(Error::Overflow)?;
        if env.ledger().timestamp() <= review_end {
            return Err(Error::ReviewWindowActive);
        }
        Self::release_to_freelancer(&env, &escrow, escrow_id, milestone_idx, &mut milestone, "Timeout")
    }

    pub fn dispute_milestone(
        env: Env,
        escrow_id: u64,
        milestone_idx: u32,
        client: Address,
    ) -> Result<(), Error> {
        let escrow = Self::load_escrow(&env, escrow_id)?;
        client.require_auth();
        if client != escrow.client {
            return Err(Error::Unauthorized);
        }
        Self::require_funded(&escrow)?;
        let mut milestone = Self::load_milestone(&env, &escrow, escrow_id, milestone_idx)?;
        if milestone.status != MilestoneStatus::Submitted {
            return Err(Error::InvalidStatus);
        }
        let now = env.ledger().timestamp();
        let review_end = milestone
            .submitted_at
            .checked_add(milestone.review_window)
            .ok_or(Error::Overflow)?;
        if now > review_end {
            return Err(Error::ReviewWindowExpired);
        }
        let dispute_deadline = now
            .checked_add(DISPUTE_DECISION_WINDOW)
            .ok_or(Error::Overflow)?;
        milestone.status = MilestoneStatus::Disputed;
        milestone.disputed_at = now;
        Self::save_milestone(&env, escrow_id, milestone_idx, &milestone);
        Self::extend_all_ttl(&env, escrow_id, escrow.milestone_count);
        MilestoneDisputed {
            escrow_id,
            milestone_idx,
            client,
            disputed_at: now,
            dispute_deadline,
        }
        .publish(&env);
        Ok(())
    }

    pub fn resolve_dispute(
        env: Env,
        escrow_id: u64,
        milestone_idx: u32,
        arbiter: Address,
        freelancer_bps: u32,
    ) -> Result<(), Error> {
        let escrow = Self::load_escrow(&env, escrow_id)?;
        arbiter.require_auth();
        if arbiter != escrow.arbiter {
            return Err(Error::Unauthorized);
        }
        Self::require_funded(&escrow)?;
        let mut milestone = Self::load_milestone(&env, &escrow, escrow_id, milestone_idx)?;
        if milestone.status != MilestoneStatus::Disputed {
            return Err(Error::InvalidStatus);
        }
        if freelancer_bps > 10_000 {
            return Err(Error::InvalidBps);
        }
        let decision_deadline = milestone
            .disputed_at
            .checked_add(DISPUTE_DECISION_WINDOW)
            .ok_or(Error::Overflow)?;
        if env.ledger().timestamp() > decision_deadline {
            return Err(Error::DisputeWindowExpired);
        }
        Self::settle_split(
            &env,
            &escrow,
            escrow_id,
            milestone_idx,
            &mut milestone,
            freelancer_bps,
            "Arbiter",
        )
    }

    /// Permissionless 50/50 fallback after the arbiter's 14-day deadline.
    /// Destinations are the stored parties; the caller cannot redirect funds.
    pub fn claim_dispute_fallback(
        env: Env,
        escrow_id: u64,
        milestone_idx: u32,
    ) -> Result<(), Error> {
        let escrow = Self::load_escrow(&env, escrow_id)?;
        Self::require_funded(&escrow)?;
        let mut milestone = Self::load_milestone(&env, &escrow, escrow_id, milestone_idx)?;
        if milestone.status != MilestoneStatus::Disputed {
            return Err(Error::InvalidStatus);
        }
        let decision_deadline = milestone
            .disputed_at
            .checked_add(DISPUTE_DECISION_WINDOW)
            .ok_or(Error::Overflow)?;
        if env.ledger().timestamp() <= decision_deadline {
            return Err(Error::DisputeWindowActive);
        }
        Self::settle_split(
            &env,
            &escrow,
            escrow_id,
            milestone_idx,
            &mut milestone,
            FALLBACK_BPS,
            "Fallback",
        )
    }

    pub fn refund_expired(
        env: Env,
        escrow_id: u64,
        milestone_idx: u32,
        client: Address,
    ) -> Result<(), Error> {
        let escrow = Self::load_escrow(&env, escrow_id)?;
        client.require_auth();
        if client != escrow.client {
            return Err(Error::Unauthorized);
        }
        Self::require_funded(&escrow)?;
        let mut milestone = Self::load_milestone(&env, &escrow, escrow_id, milestone_idx)?;
        if milestone.status != MilestoneStatus::Pending {
            return Err(Error::InvalidStatus);
        }
        if env.ledger().timestamp() <= milestone.deadline {
            return Err(Error::DeadlineNotReached);
        }
        milestone.status = MilestoneStatus::Refunded;
        milestone.released_to_freelancer = 0;
        milestone.refunded_to_client = milestone.amount;
        Self::save_milestone(&env, escrow_id, milestone_idx, &milestone);
        Self::extend_all_ttl(&env, escrow_id, escrow.milestone_count);
        token::Client::new(&env, &escrow.token).transfer(
            &env.current_contract_address(),
            &escrow.client,
            &milestone.amount,
        );
        MilestoneRefunded {
            escrow_id,
            milestone_idx,
            amount: milestone.amount,
            via: Symbol::new(&env, "Expired"),
        }
        .publish(&env);
        Self::maybe_complete(&env, escrow_id)
    }

    pub fn cancel_escrow(env: Env, escrow_id: u64, client: Address) -> Result<(), Error> {
        let mut escrow = Self::load_escrow(&env, escrow_id)?;
        client.require_auth();
        if client != escrow.client {
            return Err(Error::Unauthorized);
        }
        let refunded_total: i128 = match escrow.status {
            EscrowStatus::Created | EscrowStatus::Accepted => {
                // Pre-funding path: no funds ever moved, accounting stays 0/0.
                for i in 0..escrow.milestone_count {
                    let mut m = Self::load_milestone(&env, &escrow, escrow_id, i)?;
                    m.status = MilestoneStatus::Cancelled;
                    m.released_to_freelancer = 0;
                    m.refunded_to_client = 0;
                    Self::save_milestone(&env, escrow_id, i, &m);
                }
                0
            }
            EscrowStatus::Funded => {
                // Funded path: forbidden once any work is Submitted/Disputed.
                let mut pending_total: i128 = 0;
                for i in 0..escrow.milestone_count {
                    let m = Self::load_milestone(&env, &escrow, escrow_id, i)?;
                    if matches!(m.status, MilestoneStatus::Submitted | MilestoneStatus::Disputed)
                    {
                        return Err(Error::InvalidStatus);
                    }
                    if m.status == MilestoneStatus::Pending {
                        pending_total = pending_total
                            .checked_add(m.amount)
                            .ok_or(Error::Overflow)?;
                    }
                }
                for i in 0..escrow.milestone_count {
                    let mut m = Self::load_milestone(&env, &escrow, escrow_id, i)?;
                    if m.status == MilestoneStatus::Pending {
                        m.status = MilestoneStatus::Refunded;
                        m.released_to_freelancer = 0;
                        m.refunded_to_client = m.amount;
                        Self::save_milestone(&env, escrow_id, i, &m);
                    }
                }
                pending_total
            }
            EscrowStatus::Completed | EscrowStatus::Cancelled => {
                return Err(Error::InvalidStatus)
            }
        };
        escrow.status = EscrowStatus::Cancelled;
        Self::save_escrow(&env, escrow_id, &escrow);
        Self::extend_all_ttl(&env, escrow_id, escrow.milestone_count);
        if refunded_total > 0 {
            token::Client::new(&env, &escrow.token).transfer(
                &env.current_contract_address(),
                &escrow.client,
                &refunded_total,
            );
        }
        EscrowCancelled {
            escrow_id,
            client,
            refunded_total,
        }
        .publish(&env);
        Ok(())
    }

    /// Permissionless TTL keeper: extends instance + escrow + all milestones.
    /// Changes no logical state, balance, or status; emits no event.
    pub fn extend_escrow_ttl(env: Env, escrow_id: u64) -> Result<(), Error> {
        let escrow = Self::load_escrow(&env, escrow_id)?;
        Self::extend_all_ttl(&env, escrow_id, escrow.milestone_count);
        Ok(())
    }

    pub fn get_escrow(env: Env, escrow_id: u64) -> Result<Escrow, Error> {
        Self::load_escrow(&env, escrow_id)
    }

    pub fn get_milestone(
        env: Env,
        escrow_id: u64,
        milestone_idx: u32,
    ) -> Result<Milestone, Error> {
        let escrow = Self::load_escrow(&env, escrow_id)?;
        Self::load_milestone(&env, &escrow, escrow_id, milestone_idx)
    }

    pub fn escrow_count(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&InstanceKey::NextEscrowId)
            .unwrap_or(0)
    }

    pub fn get_token_allowlist(env: Env) -> (Address, Address) {
        Self::allowlist(&env)
    }
}

// Internal helpers (not exported).
impl TitipTuntas {
    fn allowlist(env: &Env) -> (Address, Address) {
        let xlm: Address = env
            .storage()
            .instance()
            .get(&InstanceKey::AllowlistXlm)
            .expect("allowlist set by constructor");
        let usdc: Address = env
            .storage()
            .instance()
            .get(&InstanceKey::AllowlistUsdc)
            .expect("allowlist set by constructor");
        (xlm, usdc)
    }

    fn load_escrow(env: &Env, escrow_id: u64) -> Result<Escrow, Error> {
        env.storage()
            .persistent()
            .get(&DataKey::Escrow(escrow_id))
            .ok_or(Error::EscrowNotFound)
    }

    fn save_escrow(env: &Env, escrow_id: u64, escrow: &Escrow) {
        env.storage()
            .persistent()
            .set(&DataKey::Escrow(escrow_id), escrow);
    }

    fn load_milestone(
        env: &Env,
        escrow: &Escrow,
        escrow_id: u64,
        milestone_idx: u32,
    ) -> Result<Milestone, Error> {
        if milestone_idx >= escrow.milestone_count {
            return Err(Error::MilestoneNotFound);
        }
        env.storage()
            .persistent()
            .get(&DataKey::Milestone(escrow_id, milestone_idx))
            .ok_or(Error::MilestoneNotFound)
    }

    fn save_milestone(env: &Env, escrow_id: u64, milestone_idx: u32, milestone: &Milestone) {
        env.storage()
            .persistent()
            .set(&DataKey::Milestone(escrow_id, milestone_idx), milestone);
    }

    fn require_funded(escrow: &Escrow) -> Result<(), Error> {
        match escrow.status {
            EscrowStatus::Funded => Ok(()),
            EscrowStatus::Created | EscrowStatus::Accepted => Err(Error::NotFunded),
            EscrowStatus::Completed | EscrowStatus::Cancelled => Err(Error::InvalidStatus),
        }
    }

    fn extend_all_ttl(env: &Env, escrow_id: u64, milestone_count: u32) {
        env.storage()
            .instance()
            .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
        env.storage().persistent().extend_ttl(
            &DataKey::Escrow(escrow_id),
            TTL_THRESHOLD,
            TTL_EXTEND_TO,
        );
        for i in 0..milestone_count {
            env.storage().persistent().extend_ttl(
                &DataKey::Milestone(escrow_id, i),
                TTL_THRESHOLD,
                TTL_EXTEND_TO,
            );
        }
    }

    fn release_to_freelancer(
        env: &Env,
        escrow: &Escrow,
        escrow_id: u64,
        milestone_idx: u32,
        milestone: &mut Milestone,
        via: &str,
    ) -> Result<(), Error> {
        milestone.status = MilestoneStatus::Released;
        milestone.released_to_freelancer = milestone.amount;
        milestone.refunded_to_client = 0;
        Self::save_milestone(env, escrow_id, milestone_idx, milestone);
        Self::extend_all_ttl(env, escrow_id, escrow.milestone_count);
        token::Client::new(env, &escrow.token).transfer(
            &env.current_contract_address(),
            &escrow.freelancer,
            &milestone.amount,
        );
        MilestoneReleased {
            escrow_id,
            milestone_idx,
            amount: milestone.amount,
            via: Symbol::new(env, via),
        }
        .publish(env);
        Self::maybe_complete(env, escrow_id)
    }

    fn settle_split(
        env: &Env,
        escrow: &Escrow,
        escrow_id: u64,
        milestone_idx: u32,
        milestone: &mut Milestone,
        freelancer_bps: u32,
        via: &str,
    ) -> Result<(), Error> {
        let to_freelancer = milestone
            .amount
            .checked_mul(freelancer_bps as i128)
            .ok_or(Error::Overflow)?
            / BPS_DENOMINATOR;
        let to_client = milestone.amount - to_freelancer;
        milestone.status = MilestoneStatus::Resolved;
        milestone.released_to_freelancer = to_freelancer;
        milestone.refunded_to_client = to_client;
        Self::save_milestone(env, escrow_id, milestone_idx, milestone);
        Self::extend_all_ttl(env, escrow_id, escrow.milestone_count);
        let token_client = token::Client::new(env, &escrow.token);
        if to_freelancer > 0 {
            token_client.transfer(
                &env.current_contract_address(),
                &escrow.freelancer,
                &to_freelancer,
            );
        }
        if to_client > 0 {
            token_client.transfer(&env.current_contract_address(), &escrow.client, &to_client);
        }
        DisputeResolved {
            escrow_id,
            milestone_idx,
            freelancer_bps,
            to_freelancer,
            to_client,
            via: Symbol::new(env, via),
        }
        .publish(env);
        Self::maybe_complete(env, escrow_id)
    }

    fn maybe_complete(env: &Env, escrow_id: u64) -> Result<(), Error> {
        let mut escrow = Self::load_escrow(env, escrow_id)?;
        if escrow.status != EscrowStatus::Funded {
            return Ok(());
        }
        for i in 0..escrow.milestone_count {
            let m = Self::load_milestone(env, &escrow, escrow_id, i)?;
            if !m.status.is_terminal() {
                return Ok(());
            }
        }
        escrow.status = EscrowStatus::Completed;
        Self::save_escrow(env, escrow_id, &escrow);
        Self::extend_all_ttl(env, escrow_id, escrow.milestone_count);
        EscrowCompleted {
            escrow_id,
            total: escrow.total,
        }
        .publish(env);
        Ok(())
    }
}

#[cfg(test)]
mod test;
