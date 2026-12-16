#![no_std]

//! Family SafeWord Vault — delayed 2-of-3 guardian emergency release
//! (Soroban v3, testnet). Hero use-case on the TitipTuntas machine; this is
//! a separate contract and does not touch the escrow contract or its state.
//! v2 closed QC findings C1–C8 (docs/family-qc.md) against the v1 contract
//! `CB4YFKQIW4LNKT6TBB2LSXQDNJWCZGTBAVGZR2G7OAPJ5DYAEPRZ7S4H`; v3 closes
//! QC finding M1 (docs/family-v2-qc-qa.md) against the v2 contract
//! `CAARZDP6Q5XUUM56ZU72LZTAGATW3B3TAWDA67DHWT63QLKJRYCJVDCH`. Both prior
//! deployments stay untouched as fallbacks.
//!
//! Threat model (honest): the primary defenses are the mandatory delay,
//! the guardian veto, and the 2-of-3 approval rule. The safeword is only an
//! additional shared-secret layer: anyone who learns it can pass that one
//! check, so it is NOT proof of identity and must never be sold as such.
//! HONEST LIMIT (C7): `request_release` takes the safeword as a plaintext
//! transaction argument, so the safeword becomes public on-chain forever
//! after the first request. Before that, only its salted hash
//! `sha256(salt || safeword)` is stored; the per-vault salt (public, stored
//! on-chain) defeats rainbow tables / cross-vault precomputation but does
//! NOT stop offline brute force of a weak safeword. Use a long family
//! phrase. After the first request the safeword layer must be assumed gone;
//! delay + veto + 2-of-3 + caps are what still stand.
//!
//! Defenses, by QC finding:
//! - C1 anti-salami: `emergency_cap` is also a rolling-24h cumulative cap.
//!   Executed releases inside the last `PERIOD_SECS` plus a new request may
//!   not exceed the cap (checked at request and again at execute).
//! - C2 rotation/recovery: the two guardians other than the one being
//!   replaced can rotate that guardian out (both must approve), effective
//!   only after the vault delay; the owner may cancel a pending rotation.
//!   One lost/griefing guardian is recoverable; two lost keys still lock
//!   the vault (no admin, by design). The owner cannot rotate or move
//!   funds alone — cancel is the owner's only rotation power.
//! - M1 rotation-griefing liveness (v3): a rotation proposal expires 7
//!   days after proposal. In v2 an expired (or never-approved) proposal
//!   still blocked `request_release` until the owner cancelled it, so one
//!   guardian — or a hostile owner spamming proposals — could hold
//!   emergency releases indefinitely. In v3 an expired proposal blocks
//!   nothing: `request_release` auto-clears it atomically in the same
//!   transaction that creates the request, and anyone may clear it with
//!   the permissionless `expire_rotation`. A still-live proposal (even
//!   with zero approvals) still blocks requests until it expires, is
//!   cancelled by the owner, or executes — that bound is 7 days, and a
//!   griefer would have to land a fresh proposal before a guardian's
//!   post-expiry request to extend it.
//! - C3 accept gate: every guardian must `accept_guardian` (proving key
//!   control) before the vault can be funded or a release requested. A
//!   rotated-in guardian must accept again before funding/requests resume.
//! - C4 delay floor: non-demo vaults require `delay_secs >= 3600` in the
//!   contract itself (direct callers cannot bypass it). Demo vaults are an
//!   explicit, stored, event-labelled `demo_mode` with delay exactly 60s;
//!   there is no other way to get a short delay, and demo mode cannot be
//!   switched after creation.
//! - C5 request discipline: at most one Pending request per vault, a
//!   per-guardian request cooldown (3600s, 60s in labelled demo mode), and
//!   requests expire 7 days after `execute_after` (approve/execute then
//!   fail; anyone may `expire_request`, and a fresh request auto-expires a
//!   stale one). Veto stays possible while Pending, even after expiry.
//! - C6 account addresses only: guardians, the rotated-in guardian, and
//!   the release recipient must be plain account addresses (`G...`).
//!   Contract (`C...`) and muxed (`M...`) addresses are rejected, so a
//!   release can never be trapped inside a contract with no withdraw.
//! - C7 salted safeword hash (above); all-zero salt is rejected.
//! - C8 TTL keeper: `extend_vault_ttl` extends instance + vault + the
//!   active request only (bounded cost, no iteration over history);
//!   `extend_request_ttl` extends one named request. Terminal request
//!   entries may archive if nobody keeps them; funds are unaffected.
//!
//! Security invariants:
//! - No admin, no pause, no withdraw, no setters. The only deploy-time state
//!   is the immutable token allowlist (XLM SAC + USDC SAC constructor args).
//! - Every mutator `require_auth`s the named party AND checks membership /
//!   role against stored state. Permissionless entrypoints (`execute`,
//!   `execute_rotation`, `expire_request`, `expire_rotation`, TTL keepers)
//!   cannot redirect funds: payouts and rotations are fixed by prior
//!   guardian approvals, and `expire_rotation` only clears a proposal that
//!   is already past its expiry (it can never cancel a live rotation).
//! - Status + accounting are saved before any token transfer
//!   (checks-effects-interactions); `Vetoed`, `Executed`, and `Expired`
//!   are terminal.
//! - Recorded vault balance is the accounting source of truth; `execute`
//!   re-checks balance and the rolling period cap before paying.
//! - Rotation and releases are mutually exclusive: no rotation proposal
//!   while a request is Pending, no new request while a rotation is
//!   pending and unexpired, so guardian sets never change mid-request.
//!   An expired proposal is dead state: it cannot be approved or executed
//!   and is auto-cleared by the next request (M1).

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, Bytes,
    BytesN, Env, Vec,
};

/// TTL threshold in ledgers (~30 days at ~5s/ledger). Same as escrow.
pub const TTL_THRESHOLD: u32 = 518_400;
/// TTL extend-to in ledgers (~60 days at ~5s/ledger). Same as escrow.
pub const TTL_EXTEND_TO: u32 = 1_036_800;
/// C4: minimum delay for a real (non-demo) vault, enforced on-chain.
pub const MIN_DELAY_SECS: u64 = 3_600;
/// C4: the only delay a labelled demo vault may use.
pub const DEMO_DELAY_SECS: u64 = 60;
/// C1: rolling cumulative-cap window.
pub const PERIOD_SECS: u64 = 86_400;
/// C5: per-guardian request cooldown (real vaults).
pub const REQUEST_COOLDOWN_SECS: u64 = 3_600;
/// C5: per-guardian request cooldown in labelled demo mode.
pub const DEMO_COOLDOWN_SECS: u64 = 60;
/// C5: a Pending request expires this long after `execute_after`.
pub const REQUEST_EXPIRY_SECS: u64 = 7 * 86_400;
/// C2: a rotation proposal expires this long after proposal.
pub const ROTATION_EXPIRY_SECS: u64 = 7 * 86_400;

/// Exactly three guardians per vault; release needs 2 of 3 approvals.
const GUARDIAN_COUNT: u32 = 3;
const APPROVALS_REQUIRED: u32 = 2;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    VaultNotFound = 1,
    RequestNotFound = 2,
    /// Caller is not one of the vault's three guardians (or, for rotation
    /// approval, is the guardian being replaced; for rotation cancel, is
    /// not the owner).
    Unauthorized = 3,
    /// Guardian list is not exactly 3 unique addresses, or a rotation
    /// target is already a guardian.
    InvalidGuardians = 4,
    /// Amount / cap is zero or negative.
    InvalidAmount = 5,
    /// Requested amount exceeds the vault emergency cap (per request).
    ExceedsCap = 6,
    /// Requested amount exceeds the recorded vault balance.
    InsufficientBalance = 7,
    /// sha256(salt || safeword) does not match the stored safeword hash.
    InvalidSafeword = 8,
    /// Request is not Pending (already Vetoed, Executed, or Expired).
    InvalidStatus = 9,
    /// execute called before execute_after.
    DelayNotElapsed = 10,
    /// execute called with fewer than 2 guardian approvals.
    InsufficientApprovals = 11,
    /// Guardian already approved this request (requester counts as first).
    AlreadyApproved = 12,
    /// Token is not on the immutable constructor allowlist.
    TokenNotAllowed = 13,
    Overflow = 14,
    /// C4: delay below the 3600s floor outside demo mode, or a demo vault
    /// whose delay is not exactly 60s.
    InvalidDelay = 15,
    /// C1: executed-in-last-24h + this amount would exceed the cap.
    ExceedsPeriodCap = 16,
    /// C3: not all three guardians have accepted their role yet.
    GuardiansNotAccepted = 17,
    /// C3: guardian already accepted.
    AlreadyAccepted = 18,
    /// C5: another request is still Pending (or a rotation was proposed
    /// while a request is Pending).
    ActiveRequestExists = 19,
    /// C5: this guardian requested too recently.
    RequestCooldown = 20,
    /// C5: request passed its expiry; approve/execute no longer allowed.
    RequestExpired = 21,
    /// C6: guardian / recipient / rotated-in guardian is not a plain
    /// account (`G...`) address.
    InvalidAddress = 22,
    /// C2: a rotation is already pending (or a release was requested
    /// while a rotation is pending).
    RotationPending = 23,
    /// C2: no rotation proposal exists.
    NoRotationPending = 24,
    /// C2: rotation delay not elapsed or fewer than 2 approvals.
    RotationNotReady = 25,
    /// C7: safeword salt is all zero bytes.
    InvalidSafewordSalt = 26,
    /// C2: rotation proposal passed its expiry.
    RotationExpired = 27,
    /// M1: `expire_rotation` called while the proposal is still live
    /// (now <= expires_at); a live rotation cannot be expired away.
    RotationNotExpired = 28,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum RequestStatus {
    Pending,
    Vetoed,
    Executed,
    Expired,
}

/// C1 bookkeeping: one executed release inside the rolling window.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ExecutedRelease {
    pub executed_at: u64,
    pub amount: i128,
}

/// C5 bookkeeping: last request time per guardian.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CooldownEntry {
    pub guardian: Address,
    pub last_request_at: u64,
}

/// C2: pending guardian rotation. Approvals may only come from the two
/// guardians other than `old_guardian`; both are required.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RotationProposal {
    pub old_guardian: Address,
    pub new_guardian: Address,
    pub approvals: Vec<Address>,
    pub created_at: u64,
    pub execute_after: u64,
    pub expires_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Vault {
    pub owner: Address,
    pub guardians: Vec<Address>,
    pub token: Address,
    /// sha256(safeword_salt || safeword). See module docs: the plaintext
    /// safeword itself becomes public in the first `request_release` tx.
    pub safeword_hash: BytesN<32>,
    /// C7: public per-vault salt; anti-rainbow-table, not a secret.
    pub safeword_salt: BytesN<16>,
    pub emergency_cap: i128,
    pub delay_secs: u64,
    /// C4: explicit labelled demo mode (delay exactly 60s). Immutable.
    pub demo_mode: bool,
    /// Recorded balance held for this vault (funded minus executed).
    pub balance: i128,
    pub request_count: u64,
    pub created_at: u64,
    /// C3: guardians who proved key control via `accept_guardian`.
    pub accepted_guardians: Vec<Address>,
    /// C5: the single Pending request, if any.
    pub active_request: Option<u64>,
    /// C1: executed releases still inside the rolling 24h window
    /// (pruned on every request/execute).
    pub executed_releases: Vec<ExecutedRelease>,
    /// C5: per-guardian last-request timestamps.
    pub cooldowns: Vec<CooldownEntry>,
    /// C2: pending rotation proposal as a 0-or-1 element vec
    /// (soroban contracttype has no Option<struct>).
    pub rotation: Vec<RotationProposal>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ReleaseRequest {
    pub requester: Address,
    pub recipient: Address,
    pub amount: i128,
    pub execute_after: u64,
    /// C5: approve/execute fail after this timestamp.
    pub expires_at: u64,
    pub status: RequestStatus,
    /// Guardians who approved; starts with the requester.
    pub approvals: Vec<Address>,
    pub created_at: u64,
    pub vetoed_by: Option<Address>,
}

#[contracttype]
#[derive(Clone)]
enum InstanceKey {
    NextVaultId,
    AllowlistXlm,
    AllowlistUsdc,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Vault(u64),
    Request(u64, u64),
}

// Events: topics ("vault", <name>, vault_id[, request_id]).
#[contractevent(topics = ["vault", "VaultCreated"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct VaultCreated {
    #[topic]
    pub vault_id: u64,
    pub owner: Address,
    pub guardians: Vec<Address>,
    pub token: Address,
    pub emergency_cap: i128,
    pub delay_secs: u64,
    pub demo_mode: bool,
}
#[contractevent(topics = ["vault", "GuardianAccepted"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GuardianAccepted {
    #[topic]
    pub vault_id: u64,
    pub guardian: Address,
    pub accepted: u32,
}
#[contractevent(topics = ["vault", "VaultFunded"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct VaultFunded {
    #[topic]
    pub vault_id: u64,
    pub from: Address,
    pub amount: i128,
    pub balance: i128,
}
#[contractevent(topics = ["vault", "ReleaseRequested"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ReleaseRequested {
    #[topic]
    pub vault_id: u64,
    #[topic]
    pub request_id: u64,
    pub requester: Address,
    pub recipient: Address,
    pub amount: i128,
    pub execute_after: u64,
    pub expires_at: u64,
}
#[contractevent(topics = ["vault", "ReleaseApproved"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ReleaseApproved {
    #[topic]
    pub vault_id: u64,
    #[topic]
    pub request_id: u64,
    pub guardian: Address,
    pub approvals: u32,
}
#[contractevent(topics = ["vault", "ReleaseVetoed"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ReleaseVetoed {
    #[topic]
    pub vault_id: u64,
    #[topic]
    pub request_id: u64,
    pub guardian: Address,
}
#[contractevent(topics = ["vault", "ReleaseExecuted"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ReleaseExecuted {
    #[topic]
    pub vault_id: u64,
    #[topic]
    pub request_id: u64,
    pub recipient: Address,
    pub amount: i128,
    pub balance: i128,
}
#[contractevent(topics = ["vault", "RequestExpired"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RequestExpiredEvent {
    #[topic]
    pub vault_id: u64,
    #[topic]
    pub request_id: u64,
}
#[contractevent(topics = ["vault", "RotationProposed"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RotationProposed {
    #[topic]
    pub vault_id: u64,
    pub old_guardian: Address,
    pub new_guardian: Address,
    pub execute_after: u64,
}
#[contractevent(topics = ["vault", "RotationApproved"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RotationApproved {
    #[topic]
    pub vault_id: u64,
    pub guardian: Address,
    pub approvals: u32,
}
#[contractevent(topics = ["vault", "RotationCancelled"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RotationCancelled {
    #[topic]
    pub vault_id: u64,
    pub old_guardian: Address,
    pub new_guardian: Address,
}
#[contractevent(topics = ["vault", "RotationExpired"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RotationExpiredEvent {
    #[topic]
    pub vault_id: u64,
    pub old_guardian: Address,
    pub new_guardian: Address,
}
#[contractevent(topics = ["vault", "GuardianRotated"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GuardianRotated {
    #[topic]
    pub vault_id: u64,
    pub old_guardian: Address,
    pub new_guardian: Address,
}

#[contract]
pub struct FamilyVault;

#[contractimpl]
impl FamilyVault {
    /// Deploy-time only: immutable token allowlist (XLM SAC, USDC SAC),
    /// same pattern and same testnet constants as v1. No setter, no admin.
    pub fn __constructor(env: Env, xlm_token: Address, usdc_token: Address) {
        env.storage()
            .instance()
            .set(&InstanceKey::AllowlistXlm, &xlm_token);
        env.storage()
            .instance()
            .set(&InstanceKey::AllowlistUsdc, &usdc_token);
        env.storage()
            .instance()
            .set(&InstanceKey::NextVaultId, &0u64);
        env.storage()
            .instance()
            .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
    }

    /// Create a vault. Owner authorizes; guardians must be exactly 3 unique
    /// plain account addresses (C6); token must be allowlisted; cap > 0;
    /// salt non-zero (C7). Delay floor (C4): `demo_mode=false` requires
    /// `delay_secs >= 3600`; `demo_mode=true` requires exactly 60 and is
    /// stored + emitted so every reader can label the vault DEMO.
    /// `safeword_hash` must be `sha256(safeword_salt || safeword)`; the
    /// plaintext safeword later appears in `request_release` transactions
    /// (see module docs — it is a trigger layer, never identity proof).
    /// The vault cannot be funded until all 3 guardians accept (C3).
    #[allow(clippy::too_many_arguments)]
    pub fn create_vault(
        env: Env,
        owner: Address,
        guardians: Vec<Address>,
        token: Address,
        safeword_hash: BytesN<32>,
        safeword_salt: BytesN<16>,
        emergency_cap: i128,
        delay_secs: u64,
        demo_mode: bool,
    ) -> Result<u64, Error> {
        owner.require_auth();
        if guardians.len() != GUARDIAN_COUNT {
            return Err(Error::InvalidGuardians);
        }
        for i in 0..GUARDIAN_COUNT {
            Self::require_account_address(&guardians.get(i).unwrap())?;
            for j in (i + 1)..GUARDIAN_COUNT {
                if guardians.get(i).unwrap() == guardians.get(j).unwrap() {
                    return Err(Error::InvalidGuardians);
                }
            }
        }
        let (xlm, usdc) = Self::allowlist(&env);
        if token != xlm && token != usdc {
            return Err(Error::TokenNotAllowed);
        }
        if emergency_cap <= 0 {
            return Err(Error::InvalidAmount);
        }
        if safeword_salt.to_array() == [0u8; 16] {
            return Err(Error::InvalidSafewordSalt);
        }
        if demo_mode {
            if delay_secs != DEMO_DELAY_SECS {
                return Err(Error::InvalidDelay);
            }
        } else if delay_secs < MIN_DELAY_SECS {
            return Err(Error::InvalidDelay);
        }

        let vault_id: u64 = env
            .storage()
            .instance()
            .get(&InstanceKey::NextVaultId)
            .unwrap_or(0);
        let next = vault_id.checked_add(1).ok_or(Error::Overflow)?;
        env.storage()
            .instance()
            .set(&InstanceKey::NextVaultId, &next);

        let vault = Vault {
            owner: owner.clone(),
            guardians: guardians.clone(),
            token: token.clone(),
            safeword_hash,
            safeword_salt,
            emergency_cap,
            delay_secs,
            demo_mode,
            balance: 0,
            request_count: 0,
            created_at: env.ledger().timestamp(),
            accepted_guardians: Vec::new(&env),
            active_request: None,
            executed_releases: Vec::new(&env),
            cooldowns: Vec::new(&env),
            rotation: Vec::new(&env),
        };
        Self::save_vault(&env, vault_id, &vault);
        Self::extend_vault_ttl_entries(&env, vault_id);
        VaultCreated {
            vault_id,
            owner,
            guardians,
            token,
            emergency_cap,
            delay_secs,
            demo_mode,
        }
        .publish(&env);
        Ok(vault_id)
    }

    /// C3: a guardian proves key control and accepts the role. Funding and
    /// release requests stay blocked until all three have accepted.
    pub fn accept_guardian(
        env: Env,
        vault_id: u64,
        guardian: Address,
    ) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        guardian.require_auth();
        Self::require_guardian(&vault, &guardian)?;
        if vault.accepted_guardians.contains(&guardian) {
            return Err(Error::AlreadyAccepted);
        }
        vault.accepted_guardians.push_back(guardian.clone());
        let accepted = vault.accepted_guardians.len();
        Self::save_vault(&env, vault_id, &vault);
        Self::extend_vault_ttl_entries(&env, vault_id);
        GuardianAccepted {
            vault_id,
            guardian,
            accepted,
        }
        .publish(&env);
        Ok(())
    }

    /// Fund a vault. Anyone may fund (normally the owner); `from` authorizes
    /// the transfer. Blocked until all guardians accepted (C3).
    pub fn fund(env: Env, vault_id: u64, from: Address, amount: i128) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        from.require_auth();
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        Self::require_all_accepted(&vault)?;
        vault.balance = vault.balance.checked_add(amount).ok_or(Error::Overflow)?;
        let balance = vault.balance;
        Self::save_vault(&env, vault_id, &vault);
        Self::extend_vault_ttl_entries(&env, vault_id);
        token::Client::new(&env, &vault.token).transfer(
            &from,
            &env.current_contract_address(),
            &amount,
        );
        VaultFunded {
            vault_id,
            from,
            amount,
            balance,
        }
        .publish(&env);
        Ok(())
    }

    /// A guardian requests an emergency release. Checks, in order: guardian
    /// membership + auth, all guardians accepted (C3), no live rotation
    /// pending (C2; an expired proposal is auto-cleared atomically with
    /// this request, M1), recipient is a plain account (C6), salted
    /// safeword hash (C7), amount in (0, cap], amount <= recorded balance,
    /// rolling-24h cumulative cap (C1), one Pending request at a time (C5;
    /// a stale expired one is auto-expired), per-guardian cooldown (C5).
    /// NOTE: `safeword` is plaintext in this transaction and becomes public
    /// forever — by design the defense then rests on 2-of-3 + delay + veto
    /// + caps, not on the safeword.
    pub fn request_release(
        env: Env,
        vault_id: u64,
        requester: Address,
        recipient: Address,
        amount: i128,
        safeword: Bytes,
    ) -> Result<u64, Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        requester.require_auth();
        Self::require_guardian(&vault, &requester)?;
        Self::require_all_accepted(&vault)?;
        let now = env.ledger().timestamp();
        // M1: only a live (unexpired) rotation blocks a release. An
        // expired proposal is dead — it can no longer be approved or
        // executed — so it is auto-cleared below, atomically with the
        // request this call creates. If any later check fails the whole
        // transaction rolls back and the proposal stays stored, where
        // anyone can clear it via `expire_rotation`.
        let mut expired_rotation: Option<RotationProposal> = None;
        if let Some(proposal) = vault.rotation.get(0) {
            if now <= proposal.expires_at {
                return Err(Error::RotationPending);
            }
            expired_rotation = Some(proposal);
        }
        Self::require_account_address(&recipient)?;
        if Self::salted_hash(&env, &vault.safeword_salt, &safeword) != vault.safeword_hash {
            return Err(Error::InvalidSafeword);
        }
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        if amount > vault.emergency_cap {
            return Err(Error::ExceedsCap);
        }
        if amount > vault.balance {
            return Err(Error::InsufficientBalance);
        }
        Self::prune_executed(&env, &mut vault, now);
        if Self::period_spent(&vault).checked_add(amount).ok_or(Error::Overflow)?
            > vault.emergency_cap
        {
            return Err(Error::ExceedsPeriodCap);
        }
        // C5: one Pending request; auto-expire a stale one.
        if let Some(active_id) = vault.active_request {
            let mut active = Self::load_request(&env, &vault, vault_id, active_id)?;
            if active.status == RequestStatus::Pending && now > active.expires_at {
                active.status = RequestStatus::Expired;
                Self::save_request(&env, vault_id, active_id, &active);
                vault.active_request = None;
                RequestExpiredEvent {
                    vault_id,
                    request_id: active_id,
                }
                .publish(&env);
            } else {
                return Err(Error::ActiveRequestExists);
            }
        }
        // C5: per-guardian cooldown.
        let cooldown = if vault.demo_mode {
            DEMO_COOLDOWN_SECS
        } else {
            REQUEST_COOLDOWN_SECS
        };
        for entry in vault.cooldowns.iter() {
            if entry.guardian == requester && now < entry.last_request_at + cooldown {
                return Err(Error::RequestCooldown);
            }
        }
        let execute_after = now.checked_add(vault.delay_secs).ok_or(Error::Overflow)?;
        let expires_at = execute_after
            .checked_add(REQUEST_EXPIRY_SECS)
            .ok_or(Error::Overflow)?;

        let request_id = vault.request_count;
        vault.request_count = request_id.checked_add(1).ok_or(Error::Overflow)?;
        vault.active_request = Some(request_id);
        Self::set_cooldown(&env, &mut vault, &requester, now);
        // M1: clear the expired rotation in the same save as the request.
        if expired_rotation.is_some() {
            vault.rotation = Vec::new(&env);
        }
        Self::save_vault(&env, vault_id, &vault);
        if let Some(proposal) = expired_rotation {
            RotationExpiredEvent {
                vault_id,
                old_guardian: proposal.old_guardian,
                new_guardian: proposal.new_guardian,
            }
            .publish(&env);
        }

        let mut approvals = Vec::new(&env);
        approvals.push_back(requester.clone());
        let request = ReleaseRequest {
            requester: requester.clone(),
            recipient: recipient.clone(),
            amount,
            execute_after,
            expires_at,
            status: RequestStatus::Pending,
            approvals,
            created_at: now,
            vetoed_by: None,
        };
        Self::save_request(&env, vault_id, request_id, &request);
        Self::extend_vault_ttl_entries(&env, vault_id);
        Self::extend_request_ttl(&env, vault_id, request_id);
        ReleaseRequested {
            vault_id,
            request_id,
            requester,
            recipient,
            amount,
            execute_after,
            expires_at,
        }
        .publish(&env);
        Ok(request_id)
    }

    /// A guardian adds their approval. Unique per guardian; Pending and
    /// unexpired only (C5). The requester already counts as first approval.
    pub fn approve(
        env: Env,
        vault_id: u64,
        request_id: u64,
        guardian: Address,
    ) -> Result<(), Error> {
        let vault = Self::load_vault(&env, vault_id)?;
        guardian.require_auth();
        Self::require_guardian(&vault, &guardian)?;
        let mut request = Self::load_request(&env, &vault, vault_id, request_id)?;
        if request.status != RequestStatus::Pending {
            return Err(Error::InvalidStatus);
        }
        if env.ledger().timestamp() > request.expires_at {
            return Err(Error::RequestExpired);
        }
        if request.approvals.contains(&guardian) {
            return Err(Error::AlreadyApproved);
        }
        request.approvals.push_back(guardian.clone());
        let approvals = request.approvals.len();
        Self::save_request(&env, vault_id, request_id, &request);
        Self::extend_vault_ttl_entries(&env, vault_id);
        Self::extend_request_ttl(&env, vault_id, request_id);
        ReleaseApproved {
            vault_id,
            request_id,
            guardian,
            approvals,
        }
        .publish(&env);
        Ok(())
    }

    /// A guardian vetoes a Pending request. Veto is permanent and stays
    /// available even after the request's expiry timestamp (kill switch);
    /// a Vetoed request can never be approved or executed.
    pub fn veto(
        env: Env,
        vault_id: u64,
        request_id: u64,
        guardian: Address,
    ) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        guardian.require_auth();
        Self::require_guardian(&vault, &guardian)?;
        let mut request = Self::load_request(&env, &vault, vault_id, request_id)?;
        if request.status != RequestStatus::Pending {
            return Err(Error::InvalidStatus);
        }
        request.status = RequestStatus::Vetoed;
        request.vetoed_by = Some(guardian.clone());
        if vault.active_request == Some(request_id) {
            vault.active_request = None;
        }
        Self::save_request(&env, vault_id, request_id, &request);
        Self::save_vault(&env, vault_id, &vault);
        Self::extend_vault_ttl_entries(&env, vault_id);
        Self::extend_request_ttl(&env, vault_id, request_id);
        ReleaseVetoed {
            vault_id,
            request_id,
            guardian,
        }
        .publish(&env);
        Ok(())
    }

    /// Execute a Pending request. Permissionless, payout fixed at request
    /// time: delay elapsed, not expired (C5), >= 2 approvals, recorded
    /// balance and rolling-24h cap re-checked (C1). Marks Executed, debits
    /// balance, records the release in the period window, then transfers.
    pub fn execute(env: Env, vault_id: u64, request_id: u64) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        let mut request = Self::load_request(&env, &vault, vault_id, request_id)?;
        if request.status != RequestStatus::Pending {
            return Err(Error::InvalidStatus);
        }
        let now = env.ledger().timestamp();
        if now > request.expires_at {
            return Err(Error::RequestExpired);
        }
        if now < request.execute_after {
            return Err(Error::DelayNotElapsed);
        }
        if request.approvals.len() < APPROVALS_REQUIRED {
            return Err(Error::InsufficientApprovals);
        }
        if request.amount > vault.balance {
            return Err(Error::InsufficientBalance);
        }
        Self::prune_executed(&env, &mut vault, now);
        if Self::period_spent(&vault)
            .checked_add(request.amount)
            .ok_or(Error::Overflow)?
            > vault.emergency_cap
        {
            return Err(Error::ExceedsPeriodCap);
        }
        request.status = RequestStatus::Executed;
        vault.balance -= request.amount;
        let balance = vault.balance;
        vault.executed_releases.push_back(ExecutedRelease {
            executed_at: now,
            amount: request.amount,
        });
        if vault.active_request == Some(request_id) {
            vault.active_request = None;
        }
        Self::save_request(&env, vault_id, request_id, &request);
        Self::save_vault(&env, vault_id, &vault);
        Self::extend_vault_ttl_entries(&env, vault_id);
        Self::extend_request_ttl(&env, vault_id, request_id);
        token::Client::new(&env, &vault.token).transfer(
            &env.current_contract_address(),
            &request.recipient,
            &request.amount,
        );
        ReleaseExecuted {
            vault_id,
            request_id,
            recipient: request.recipient,
            amount: request.amount,
            balance,
        }
        .publish(&env);
        Ok(())
    }

    /// C5: permissionless expiry of a stale Pending request, freeing the
    /// single-active slot. Fails while the request is still live.
    pub fn expire_request(env: Env, vault_id: u64, request_id: u64) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        let mut request = Self::load_request(&env, &vault, vault_id, request_id)?;
        if request.status != RequestStatus::Pending {
            return Err(Error::InvalidStatus);
        }
        if env.ledger().timestamp() <= request.expires_at {
            return Err(Error::InvalidStatus);
        }
        request.status = RequestStatus::Expired;
        if vault.active_request == Some(request_id) {
            vault.active_request = None;
        }
        Self::save_request(&env, vault_id, request_id, &request);
        Self::save_vault(&env, vault_id, &vault);
        Self::extend_vault_ttl_entries(&env, vault_id);
        Self::extend_request_ttl(&env, vault_id, request_id);
        RequestExpiredEvent {
            vault_id,
            request_id,
        }
        .publish(&env);
        Ok(())
    }

    /// C2: propose replacing `old_guardian` with `new_guardian`. Proposer
    /// must be the owner or a guardian; the new guardian must be a plain
    /// account (C6) and not already a guardian. Blocked while a request is
    /// Pending or another rotation is pending (an expired proposal is
    /// replaced). Takes effect only via `execute_rotation` after both
    /// other guardians approve and the vault delay elapses.
    pub fn propose_rotation(
        env: Env,
        vault_id: u64,
        proposer: Address,
        old_guardian: Address,
        new_guardian: Address,
    ) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        proposer.require_auth();
        if proposer != vault.owner && !vault.guardians.contains(&proposer) {
            return Err(Error::Unauthorized);
        }
        if !vault.guardians.contains(&old_guardian) {
            return Err(Error::Unauthorized);
        }
        Self::require_account_address(&new_guardian)?;
        if vault.guardians.contains(&new_guardian) {
            return Err(Error::InvalidGuardians);
        }
        let now = env.ledger().timestamp();
        if let Some(active_id) = vault.active_request {
            let active = Self::load_request(&env, &vault, vault_id, active_id)?;
            if active.status == RequestStatus::Pending && now <= active.expires_at {
                return Err(Error::ActiveRequestExists);
            }
        }
        let mut replaced_expired: Option<RotationProposal> = None;
        if let Some(existing) = vault.rotation.get(0) {
            if now <= existing.expires_at {
                return Err(Error::RotationPending);
            }
            replaced_expired = Some(existing);
        }
        let execute_after = now.checked_add(vault.delay_secs).ok_or(Error::Overflow)?;
        let expires_at = now
            .checked_add(ROTATION_EXPIRY_SECS)
            .ok_or(Error::Overflow)?;
        vault.rotation = Vec::new(&env);
        vault.rotation.push_back(RotationProposal {
            old_guardian: old_guardian.clone(),
            new_guardian: new_guardian.clone(),
            approvals: Vec::new(&env),
            created_at: now,
            execute_after,
            expires_at,
        });
        Self::save_vault(&env, vault_id, &vault);
        Self::extend_vault_ttl_entries(&env, vault_id);
        if let Some(old) = replaced_expired {
            RotationExpiredEvent {
                vault_id,
                old_guardian: old.old_guardian,
                new_guardian: old.new_guardian,
            }
            .publish(&env);
        }
        RotationProposed {
            vault_id,
            old_guardian,
            new_guardian,
            execute_after,
        }
        .publish(&env);
        Ok(())
    }

    /// C2: approve a pending rotation. Only the two guardians other than
    /// the one being replaced may approve; both are required. The replaced
    /// guardian cannot block their own removal (veto-griefing recovery);
    /// the owner's cancel is the counterweight to a colluding pair.
    pub fn approve_rotation(
        env: Env,
        vault_id: u64,
        guardian: Address,
    ) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        guardian.require_auth();
        Self::require_guardian(&vault, &guardian)?;
        let mut proposal = vault.rotation.get(0).ok_or(Error::NoRotationPending)?;
        if guardian == proposal.old_guardian {
            return Err(Error::Unauthorized);
        }
        if env.ledger().timestamp() > proposal.expires_at {
            return Err(Error::RotationExpired);
        }
        if proposal.approvals.contains(&guardian) {
            return Err(Error::AlreadyApproved);
        }
        proposal.approvals.push_back(guardian.clone());
        let approvals = proposal.approvals.len();
        vault.rotation = Vec::new(&env);
        vault.rotation.push_back(proposal);
        Self::save_vault(&env, vault_id, &vault);
        Self::extend_vault_ttl_entries(&env, vault_id);
        RotationApproved {
            vault_id,
            guardian,
            approvals,
        }
        .publish(&env);
        Ok(())
    }

    /// C2: owner cancels a pending rotation. This is the owner's only
    /// rotation power; the owner cannot rotate anyone alone.
    pub fn cancel_rotation(env: Env, vault_id: u64, caller: Address) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        caller.require_auth();
        if caller != vault.owner {
            return Err(Error::Unauthorized);
        }
        let proposal = vault.rotation.get(0).ok_or(Error::NoRotationPending)?;
        vault.rotation = Vec::new(&env);
        Self::save_vault(&env, vault_id, &vault);
        Self::extend_vault_ttl_entries(&env, vault_id);
        RotationCancelled {
            vault_id,
            old_guardian: proposal.old_guardian,
            new_guardian: proposal.new_guardian,
        }
        .publish(&env);
        Ok(())
    }

    /// M1: permissionless expiry of a stale rotation proposal, freeing
    /// the vault for release requests without needing the owner. Only
    /// clears a proposal already past `expires_at` — a live rotation
    /// (even with zero approvals) cannot be expired away, so this can
    /// never cancel a legitimate in-flight rotation; the owner's
    /// `cancel_rotation` remains the only way to stop a live one.
    pub fn expire_rotation(env: Env, vault_id: u64) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        let proposal = vault.rotation.get(0).ok_or(Error::NoRotationPending)?;
        if env.ledger().timestamp() <= proposal.expires_at {
            return Err(Error::RotationNotExpired);
        }
        vault.rotation = Vec::new(&env);
        Self::save_vault(&env, vault_id, &vault);
        Self::extend_vault_ttl_entries(&env, vault_id);
        RotationExpiredEvent {
            vault_id,
            old_guardian: proposal.old_guardian,
            new_guardian: proposal.new_guardian,
        }
        .publish(&env);
        Ok(())
    }

    /// C2: permissionless execution of an approved rotation after the
    /// vault delay. The new guardian replaces the old in place and must
    /// `accept_guardian` before funding/requests resume (C3). The old
    /// guardian's acceptance and cooldown entries are dropped.
    pub fn execute_rotation(env: Env, vault_id: u64) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        let proposal = vault.rotation.get(0).ok_or(Error::NoRotationPending)?;
        let now = env.ledger().timestamp();
        if now > proposal.expires_at {
            return Err(Error::RotationExpired);
        }
        if now < proposal.execute_after || proposal.approvals.len() < APPROVALS_REQUIRED {
            return Err(Error::RotationNotReady);
        }
        let mut guardians = Vec::new(&env);
        for g in vault.guardians.iter() {
            if g == proposal.old_guardian {
                guardians.push_back(proposal.new_guardian.clone());
            } else {
                guardians.push_back(g);
            }
        }
        vault.guardians = guardians;
        let mut accepted = Vec::new(&env);
        for g in vault.accepted_guardians.iter() {
            if g != proposal.old_guardian {
                accepted.push_back(g);
            }
        }
        vault.accepted_guardians = accepted;
        let mut cooldowns = Vec::new(&env);
        for entry in vault.cooldowns.iter() {
            if entry.guardian != proposal.old_guardian {
                cooldowns.push_back(entry);
            }
        }
        vault.cooldowns = cooldowns;
        vault.rotation = Vec::new(&env);
        Self::save_vault(&env, vault_id, &vault);
        Self::extend_vault_ttl_entries(&env, vault_id);
        GuardianRotated {
            vault_id,
            old_guardian: proposal.old_guardian,
            new_guardian: proposal.new_guardian,
        }
        .publish(&env);
        Ok(())
    }

    /// C8: permissionless TTL keeper with bounded cost: extends instance +
    /// vault + the active request (if any). History is not iterated;
    /// use `extend_request_ttl` for a specific terminal request.
    pub fn extend_vault_ttl(env: Env, vault_id: u64) -> Result<(), Error> {
        let vault = Self::load_vault(&env, vault_id)?;
        Self::extend_vault_ttl_entries(&env, vault_id);
        if let Some(active_id) = vault.active_request {
            Self::extend_request_ttl(&env, vault_id, active_id);
        }
        Ok(())
    }

    /// C8: permissionless TTL extension for one named request entry.
    pub fn extend_request_ttl_entry(
        env: Env,
        vault_id: u64,
        request_id: u64,
    ) -> Result<(), Error> {
        let vault = Self::load_vault(&env, vault_id)?;
        Self::load_request(&env, &vault, vault_id, request_id)?;
        Self::extend_vault_ttl_entries(&env, vault_id);
        Self::extend_request_ttl(&env, vault_id, request_id);
        Ok(())
    }

    pub fn get_vault(env: Env, vault_id: u64) -> Result<Vault, Error> {
        Self::load_vault(&env, vault_id)
    }

    pub fn get_request(
        env: Env,
        vault_id: u64,
        request_id: u64,
    ) -> Result<ReleaseRequest, Error> {
        let vault = Self::load_vault(&env, vault_id)?;
        Self::load_request(&env, &vault, vault_id, request_id)
    }

    pub fn vault_count(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&InstanceKey::NextVaultId)
            .unwrap_or(0)
    }

    pub fn get_token_allowlist(env: Env) -> (Address, Address) {
        Self::allowlist(&env)
    }
}

// Internal helpers (not exported).
impl FamilyVault {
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

    fn load_vault(env: &Env, vault_id: u64) -> Result<Vault, Error> {
        env.storage()
            .persistent()
            .get(&DataKey::Vault(vault_id))
            .ok_or(Error::VaultNotFound)
    }

    fn save_vault(env: &Env, vault_id: u64, vault: &Vault) {
        env.storage()
            .persistent()
            .set(&DataKey::Vault(vault_id), vault);
    }

    fn load_request(
        env: &Env,
        vault: &Vault,
        vault_id: u64,
        request_id: u64,
    ) -> Result<ReleaseRequest, Error> {
        if request_id >= vault.request_count {
            return Err(Error::RequestNotFound);
        }
        env.storage()
            .persistent()
            .get(&DataKey::Request(vault_id, request_id))
            .ok_or(Error::RequestNotFound)
    }

    fn save_request(env: &Env, vault_id: u64, request_id: u64, request: &ReleaseRequest) {
        env.storage()
            .persistent()
            .set(&DataKey::Request(vault_id, request_id), request);
    }

    fn require_guardian(vault: &Vault, who: &Address) -> Result<(), Error> {
        if vault.guardians.contains(who) {
            Ok(())
        } else {
            Err(Error::Unauthorized)
        }
    }

    fn require_all_accepted(vault: &Vault) -> Result<(), Error> {
        if vault.accepted_guardians.len() == GUARDIAN_COUNT {
            Ok(())
        } else {
            Err(Error::GuardiansNotAccepted)
        }
    }

    /// C6: only plain account addresses (`G...`) may be guardians or
    /// recipients. Contract (`C...`) and muxed (`M...`) are rejected.
    fn require_account_address(addr: &Address) -> Result<(), Error> {
        if addr.to_string().to_bytes().get(0) == Some(b'G') {
            Ok(())
        } else {
            Err(Error::InvalidAddress)
        }
    }

    /// C7: sha256(salt || safeword).
    fn salted_hash(env: &Env, salt: &BytesN<16>, safeword: &Bytes) -> BytesN<32> {
        let mut input = Bytes::from_slice(env, &salt.to_array());
        input.append(safeword);
        env.crypto().sha256(&input).to_bytes()
    }

    /// C1: drop executed releases at or before `now - PERIOD_SECS`
    /// (window is `(now - PERIOD_SECS, now]`).
    fn prune_executed(env: &Env, vault: &mut Vault, now: u64) {
        let mut kept = Vec::new(env);
        for record in vault.executed_releases.iter() {
            if record.executed_at + PERIOD_SECS > now {
                kept.push_back(record);
            }
        }
        vault.executed_releases = kept;
    }

    fn period_spent(vault: &Vault) -> i128 {
        let mut total: i128 = 0;
        for record in vault.executed_releases.iter() {
            total += record.amount;
        }
        total
    }

    fn set_cooldown(env: &Env, vault: &mut Vault, guardian: &Address, now: u64) {
        let mut entries = Vec::new(env);
        for entry in vault.cooldowns.iter() {
            if entry.guardian != *guardian {
                entries.push_back(entry);
            }
        }
        entries.push_back(CooldownEntry {
            guardian: guardian.clone(),
            last_request_at: now,
        });
        vault.cooldowns = entries;
    }

    fn extend_vault_ttl_entries(env: &Env, vault_id: u64) {
        env.storage()
            .instance()
            .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
        env.storage().persistent().extend_ttl(
            &DataKey::Vault(vault_id),
            TTL_THRESHOLD,
            TTL_EXTEND_TO,
        );
    }

    fn extend_request_ttl(env: &Env, vault_id: u64, request_id: u64) {
        env.storage().persistent().extend_ttl(
            &DataKey::Request(vault_id, request_id),
            TTL_THRESHOLD,
            TTL_EXTEND_TO,
        );
    }
}

#[cfg(test)]
mod test;
