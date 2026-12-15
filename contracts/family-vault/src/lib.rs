#![no_std]

//! Family SafeWord Vault — delayed 2-of-3 guardian emergency release
//! (Soroban v1, testnet). Hero use-case on the TitipTuntas machine; this is
//! a separate contract and does not touch the escrow contract or its state.
//!
//! Threat model (honest): the primary defenses are the mandatory delay,
//! the guardian veto, and the 2-of-3 approval rule. The safeword is only an
//! additional shared-secret layer: anyone who learns it can pass that one
//! check, so it is NOT proof of identity and must never be sold as such.
//! A release needs a guardian to request it (safeword + emergency cap), a
//! second guardian to approve it, the full delay to elapse with no guardian
//! veto, and only then can anyone execute it to the recorded recipient.
//!
//! Security invariants:
//! - No admin, no pause, no withdraw, no setters. The only deploy-time state
//!   is the immutable token allowlist (same pattern as the escrow contract:
//!   XLM SAC + USDC SAC passed to the constructor, no way to change it).
//! - Every mutator `require_auth`s the named party AND checks membership /
//!   role against stored state. Only `execute` and `extend_vault_ttl` are
//!   permissionless, and neither can redirect funds: `execute` pays exactly
//!   the recipient and amount recorded at request time.
//! - Status + accounting are saved before any token transfer
//!   (checks-effects-interactions); `Vetoed` and `Executed` are terminal,
//!   so double-execute and execute-after-veto are impossible.
//! - Recorded vault balance is the accounting source of truth for caps:
//!   requests must fit cap and recorded balance, and `execute` re-checks
//!   the recorded balance (concurrent pending requests cannot overdraw).
//! - TTL: every mutation extends instance + vault (+ touched request)
//!   entries (threshold 518_400 ledgers, extend_to 1_036_800 ledgers, same
//!   values as the escrow contract). `extend_vault_ttl` is a permissionless
//!   keeper entrypoint covering the vault and all its requests.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, Bytes,
    BytesN, Env, Vec,
};

/// TTL threshold in ledgers (~30 days at ~5s/ledger). Same as escrow.
pub const TTL_THRESHOLD: u32 = 518_400;
/// TTL extend-to in ledgers (~60 days at ~5s/ledger). Same as escrow.
pub const TTL_EXTEND_TO: u32 = 1_036_800;

/// Exactly three guardians per vault; release needs 2 of 3 approvals.
const GUARDIAN_COUNT: u32 = 3;
const APPROVALS_REQUIRED: u32 = 2;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    VaultNotFound = 1,
    RequestNotFound = 2,
    /// Caller is not one of the vault's three guardians.
    Unauthorized = 3,
    /// Guardian list is not exactly 3 unique addresses.
    InvalidGuardians = 4,
    /// Amount / cap is zero or negative.
    InvalidAmount = 5,
    /// Requested amount exceeds the vault emergency cap.
    ExceedsCap = 6,
    /// Requested amount exceeds the recorded vault balance.
    InsufficientBalance = 7,
    /// sha256(safeword) does not match the stored safeword hash.
    InvalidSafeword = 8,
    /// Request is not Pending (already Vetoed or Executed).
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
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum RequestStatus {
    Pending,
    Vetoed,
    Executed,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Vault {
    pub owner: Address,
    pub guardians: Vec<Address>,
    pub token: Address,
    pub safeword_hash: BytesN<32>,
    pub emergency_cap: i128,
    pub delay_secs: u64,
    /// Recorded balance held for this vault (funded minus executed).
    pub balance: i128,
    pub request_count: u64,
    pub created_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ReleaseRequest {
    pub requester: Address,
    pub recipient: Address,
    pub amount: i128,
    pub execute_after: u64,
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

#[contract]
pub struct FamilyVault;

#[contractimpl]
impl FamilyVault {
    /// Deploy-time only: immutable token allowlist (XLM SAC, USDC SAC),
    /// same pattern and same testnet constants as the escrow contract.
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
            .set(&InstanceKey::NextVaultId, &0u64);
        env.storage()
            .instance()
            .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
    }

    /// Create a vault. Owner authorizes; guardians must be exactly 3 unique
    /// addresses; token must be on the allowlist; emergency_cap > 0.
    /// `delay_secs` is the mandatory waiting period before any release can
    /// execute (production families should use hours/days; a short value is
    /// only for demos). The safeword itself never touches the chain: only
    /// its sha256 hash is stored.
    pub fn create_vault(
        env: Env,
        owner: Address,
        guardians: Vec<Address>,
        token: Address,
        safeword_hash: BytesN<32>,
        emergency_cap: i128,
        delay_secs: u64,
    ) -> Result<u64, Error> {
        owner.require_auth();
        if guardians.len() != GUARDIAN_COUNT {
            return Err(Error::InvalidGuardians);
        }
        for i in 0..GUARDIAN_COUNT {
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
            emergency_cap,
            delay_secs,
            balance: 0,
            request_count: 0,
            created_at: env.ledger().timestamp(),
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
        }
        .publish(&env);
        Ok(vault_id)
    }

    /// Fund a vault. Anyone may fund (normally the owner); `from` authorizes
    /// the token transfer into this contract and the recorded balance grows.
    pub fn fund(env: Env, vault_id: u64, from: Address, amount: i128) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        from.require_auth();
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        vault.balance = vault.balance.checked_add(amount).ok_or(Error::Overflow)?;
        let balance = vault.balance;
        // Effects before interaction.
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

    /// A guardian requests an emergency release. Checks: guardian membership
    /// + auth, safeword hash, 0 < amount <= emergency_cap, amount <= recorded
    /// balance. The request starts Pending with the requester as the first
    /// of the 2 required approvals and cannot execute before
    /// `ledger timestamp + delay_secs`. Any guardian may veto meanwhile.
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
        if env.crypto().sha256(&safeword).to_bytes() != vault.safeword_hash {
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
        let now = env.ledger().timestamp();
        let execute_after = now.checked_add(vault.delay_secs).ok_or(Error::Overflow)?;

        let request_id = vault.request_count;
        vault.request_count = request_id.checked_add(1).ok_or(Error::Overflow)?;
        Self::save_vault(&env, vault_id, &vault);

        let mut approvals = Vec::new(&env);
        approvals.push_back(requester.clone());
        let request = ReleaseRequest {
            requester: requester.clone(),
            recipient: recipient.clone(),
            amount,
            execute_after,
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
        }
        .publish(&env);
        Ok(request_id)
    }

    /// A guardian adds their approval. Unique per guardian; Pending only.
    /// The requester already counts as the first approval, so re-approving
    /// as the requester returns AlreadyApproved.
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

    /// A guardian vetoes a Pending request. Veto is permanent: a Vetoed
    /// request can never be approved or executed, even after the delay.
    /// This is the family's kill switch during the delay window.
    pub fn veto(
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
        request.status = RequestStatus::Vetoed;
        request.vetoed_by = Some(guardian.clone());
        Self::save_request(&env, vault_id, request_id, &request);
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

    /// Execute a Pending request. Permissionless (anyone may call), but the
    /// payout is fixed at request time: requires the delay to have elapsed,
    /// at least 2 guardian approvals, no veto, and enough recorded balance.
    /// Marks Executed and debits the recorded balance before transferring,
    /// so a second execute always fails with InvalidStatus.
    pub fn execute(env: Env, vault_id: u64, request_id: u64) -> Result<(), Error> {
        let mut vault = Self::load_vault(&env, vault_id)?;
        let mut request = Self::load_request(&env, &vault, vault_id, request_id)?;
        if request.status != RequestStatus::Pending {
            return Err(Error::InvalidStatus);
        }
        if env.ledger().timestamp() < request.execute_after {
            return Err(Error::DelayNotElapsed);
        }
        if request.approvals.len() < APPROVALS_REQUIRED {
            return Err(Error::InsufficientApprovals);
        }
        if request.amount > vault.balance {
            return Err(Error::InsufficientBalance);
        }
        // Effects before interaction.
        request.status = RequestStatus::Executed;
        vault.balance -= request.amount;
        let balance = vault.balance;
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

    /// Permissionless TTL keeper: extends instance + vault + every request
    /// entry of this vault. Cannot move funds or change state.
    pub fn extend_vault_ttl(env: Env, vault_id: u64) -> Result<(), Error> {
        let vault = Self::load_vault(&env, vault_id)?;
        Self::extend_vault_ttl_entries(&env, vault_id);
        for request_id in 0..vault.request_count {
            Self::extend_request_ttl(&env, vault_id, request_id);
        }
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
