//! Unit tests for the frozen Family SafeWord Vault interface: happy paths
//! plus every required negative case (non-guardian, wrong safeword,
//! over-cap, execute before delay, execute with 1 approval, veto then
//! execute, double execute, duplicate guardians) and accounting checks.

extern crate std;

use super::*;
use soroban_sdk::testutils::{Address as _, Events as _, Ledger as _};
use soroban_sdk::{token, Bytes};

const NOW: u64 = 1_000_000;
const DELAY: u64 = 3_600;
const CAP: i128 = 200_000;
const SAFEWORD: &[u8] = b"keluarga-aman";

fn safeword(env: &Env) -> Bytes {
    Bytes::from_slice(env, SAFEWORD)
}
fn safeword_hash(env: &Env) -> BytesN<32> {
    env.crypto().sha256(&safeword(env)).to_bytes()
}

struct Fixture {
    env: Env,
    client: FamilyVaultClient<'static>,
    contract_id: Address,
    xlm: Address,
    usdc: Address,
    owner: Address,
    g1: Address,
    g2: Address,
    g3: Address,
    recipient: Address,
    stranger: Address,
}

impl Fixture {
    fn new() -> Self {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().with_mut(|li| li.timestamp = NOW);
        let admin = Address::generate(&env);
        let xlm = env
            .register_stellar_asset_contract_v2(admin.clone())
            .address();
        let usdc = env.register_stellar_asset_contract_v2(admin).address();
        let contract_id = env.register(FamilyVault, (xlm.clone(), usdc.clone()));
        let client = FamilyVaultClient::new(&env, &contract_id);
        let owner = Address::generate(&env);
        token::StellarAssetClient::new(&env, &xlm).mint(&owner, &10_000_000);
        Fixture {
            g1: Address::generate(&env),
            g2: Address::generate(&env),
            g3: Address::generate(&env),
            recipient: Address::generate(&env),
            stranger: Address::generate(&env),
            env,
            client,
            contract_id,
            xlm,
            usdc,
            owner,
        }
    }

    fn guardians(&self) -> Vec<Address> {
        let mut v = Vec::new(&self.env);
        v.push_back(self.g1.clone());
        v.push_back(self.g2.clone());
        v.push_back(self.g3.clone());
        v
    }
    fn balance(&self, who: &Address) -> i128 {
        token::Client::new(&self.env, &self.xlm).balance(who)
    }
    fn set_time(&self, t: u64) {
        self.env.ledger().with_mut(|li| li.timestamp = t);
    }
    fn create(&self) -> u64 {
        self.client.create_vault(
            &self.owner,
            &self.guardians(),
            &self.xlm,
            &safeword_hash(&self.env),
            &CAP,
            &DELAY,
        )
    }
    fn funded(&self, amount: i128) -> u64 {
        let id = self.create();
        self.client.fund(&id, &self.owner, &amount);
        id
    }
    fn request(&self, vault_id: u64, amount: i128) -> u64 {
        self.client.request_release(
            &vault_id,
            &self.g1,
            &self.recipient,
            &amount,
            &safeword(&self.env),
        )
    }
    /// Funded vault + pending request approved by g1 (requester) and g2.
    fn approved_request(&self, fund: i128, amount: i128) -> (u64, u64) {
        let vault_id = self.funded(fund);
        let request_id = self.request(vault_id, amount);
        self.client.approve(&vault_id, &request_id, &self.g2);
        (vault_id, request_id)
    }
}

fn assert_err<T, E>(
    result: Result<Result<T, E>, Result<Error, soroban_sdk::InvokeError>>,
    expected: Error,
) {
    match result {
        Err(Ok(actual)) => assert_eq!(actual, expected),
        Err(Err(e)) => panic!("expected contract error {expected:?}, got invoke error {e:?}"),
        Ok(_) => panic!("expected contract error {expected:?}, call succeeded"),
    }
}

#[test]
fn happy_full_flow_delay_2of3_execute() {
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    assert_eq!(vault_id, 0);
    assert_eq!(f.client.vault_count(), 1);
    let vault = f.client.get_vault(&vault_id);
    assert_eq!(vault.balance, 500_000);
    assert_eq!(vault.emergency_cap, CAP);
    assert_eq!(vault.guardians.len(), 3);
    assert_eq!(f.balance(&f.contract_id), 500_000);

    let request_id = f.request(vault_id, 150_000);
    let req = f.client.get_request(&vault_id, &request_id);
    assert_eq!(req.status, RequestStatus::Pending);
    assert_eq!(req.execute_after, NOW + DELAY);
    assert_eq!(req.approvals.len(), 1);
    assert_eq!(req.approvals.get(0).unwrap(), f.g1);

    f.client.approve(&vault_id, &request_id, &f.g2);
    assert_eq!(
        f.client.get_request(&vault_id, &request_id).approvals.len(),
        2
    );

    f.set_time(NOW + DELAY);
    f.client.execute(&vault_id, &request_id);
    let req = f.client.get_request(&vault_id, &request_id);
    assert_eq!(req.status, RequestStatus::Executed);
    assert_eq!(f.balance(&f.recipient), 150_000);
    assert_eq!(f.balance(&f.contract_id), 350_000);
    assert_eq!(f.client.get_vault(&vault_id).balance, 350_000);
}

#[test]
fn veto_blocks_release_permanently() {
    let f = Fixture::new();
    let (vault_id, request_id) = f.approved_request(500_000, 100_000);
    f.client.veto(&vault_id, &request_id, &f.g3);
    let req = f.client.get_request(&vault_id, &request_id);
    assert_eq!(req.status, RequestStatus::Vetoed);
    assert_eq!(req.vetoed_by, Some(f.g3.clone()));
    f.set_time(NOW + DELAY + 1);
    assert_err(
        f.client.try_execute(&vault_id, &request_id),
        Error::InvalidStatus,
    );
    assert_eq!(f.balance(&f.recipient), 0);
    assert_eq!(f.client.get_vault(&vault_id).balance, 500_000);
}

#[test]
fn non_guardian_cannot_request_approve_or_veto() {
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    assert_err(
        f.client.try_request_release(
            &vault_id,
            &f.stranger,
            &f.recipient,
            &100_000,
            &safeword(&f.env),
        ),
        Error::Unauthorized,
    );
    // Owner is not automatically a guardian either.
    assert_err(
        f.client.try_request_release(
            &vault_id,
            &f.owner,
            &f.recipient,
            &100_000,
            &safeword(&f.env),
        ),
        Error::Unauthorized,
    );
    let request_id = f.request(vault_id, 100_000);
    assert_err(
        f.client.try_approve(&vault_id, &request_id, &f.stranger),
        Error::Unauthorized,
    );
    assert_err(
        f.client.try_veto(&vault_id, &request_id, &f.stranger),
        Error::Unauthorized,
    );
}

#[test]
fn wrong_safeword_rejected() {
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    let wrong = Bytes::from_slice(&f.env, b"bukan-safeword");
    assert_err(
        f.client
            .try_request_release(&vault_id, &f.g1, &f.recipient, &100_000, &wrong),
        Error::InvalidSafeword,
    );
    assert_eq!(f.client.get_vault(&vault_id).request_count, 0);
}

#[test]
fn over_cap_and_over_balance_and_zero_rejected() {
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    assert_err(
        f.client.try_request_release(
            &vault_id,
            &f.g1,
            &f.recipient,
            &(CAP + 1),
            &safeword(&f.env),
        ),
        Error::ExceedsCap,
    );
    assert_err(
        f.client
            .try_request_release(&vault_id, &f.g1, &f.recipient, &0, &safeword(&f.env)),
        Error::InvalidAmount,
    );
    // Under cap but above recorded balance.
    let small = f.funded(50_000);
    assert_err(
        f.client.try_request_release(
            &small,
            &f.g1,
            &f.recipient,
            &100_000,
            &safeword(&f.env),
        ),
        Error::InsufficientBalance,
    );
}

#[test]
fn execute_before_delay_rejected() {
    let f = Fixture::new();
    let (vault_id, request_id) = f.approved_request(500_000, 100_000);
    f.set_time(NOW + DELAY - 1);
    assert_err(
        f.client.try_execute(&vault_id, &request_id),
        Error::DelayNotElapsed,
    );
    assert_eq!(
        f.client.get_request(&vault_id, &request_id).status,
        RequestStatus::Pending
    );
    f.set_time(NOW + DELAY);
    f.client.execute(&vault_id, &request_id);
    assert_eq!(f.balance(&f.recipient), 100_000);
}

#[test]
fn execute_with_one_approval_rejected() {
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    let request_id = f.request(vault_id, 100_000);
    f.set_time(NOW + DELAY);
    assert_err(
        f.client.try_execute(&vault_id, &request_id),
        Error::InsufficientApprovals,
    );
    assert_eq!(f.balance(&f.recipient), 0);
}

#[test]
fn double_execute_rejected() {
    let f = Fixture::new();
    let (vault_id, request_id) = f.approved_request(500_000, 100_000);
    f.set_time(NOW + DELAY);
    f.client.execute(&vault_id, &request_id);
    assert_err(
        f.client.try_execute(&vault_id, &request_id),
        Error::InvalidStatus,
    );
    assert_eq!(f.balance(&f.recipient), 100_000);
    assert_eq!(f.client.get_vault(&vault_id).balance, 400_000);
}

#[test]
fn duplicate_or_wrong_count_guardians_rejected() {
    let f = Fixture::new();
    let mut dup = Vec::new(&f.env);
    dup.push_back(f.g1.clone());
    dup.push_back(f.g2.clone());
    dup.push_back(f.g1.clone());
    assert_err(
        f.client.try_create_vault(
            &f.owner,
            &dup,
            &f.xlm,
            &safeword_hash(&f.env),
            &CAP,
            &DELAY,
        ),
        Error::InvalidGuardians,
    );
    let mut two = Vec::new(&f.env);
    two.push_back(f.g1.clone());
    two.push_back(f.g2.clone());
    assert_err(
        f.client.try_create_vault(
            &f.owner,
            &two,
            &f.xlm,
            &safeword_hash(&f.env),
            &CAP,
            &DELAY,
        ),
        Error::InvalidGuardians,
    );
    let mut four = f.guardians();
    four.push_back(f.stranger.clone());
    assert_err(
        f.client.try_create_vault(
            &f.owner,
            &four,
            &f.xlm,
            &safeword_hash(&f.env),
            &CAP,
            &DELAY,
        ),
        Error::InvalidGuardians,
    );
    assert_eq!(f.client.vault_count(), 0);
}

#[test]
fn create_rejects_bad_token_and_bad_cap() {
    let f = Fixture::new();
    let fake = Address::generate(&f.env);
    assert_err(
        f.client.try_create_vault(
            &f.owner,
            &f.guardians(),
            &fake,
            &safeword_hash(&f.env),
            &CAP,
            &DELAY,
        ),
        Error::TokenNotAllowed,
    );
    assert_err(
        f.client.try_create_vault(
            &f.owner,
            &f.guardians(),
            &f.xlm,
            &safeword_hash(&f.env),
            &0,
            &DELAY,
        ),
        Error::InvalidAmount,
    );
    // USDC allowlist entry is accepted.
    let id = f.client.create_vault(
        &f.owner,
        &f.guardians(),
        &f.usdc,
        &safeword_hash(&f.env),
        &CAP,
        &DELAY,
    );
    assert_eq!(f.client.get_vault(&id).token, f.usdc);
    assert_eq!(f.client.get_token_allowlist(), (f.xlm.clone(), f.usdc.clone()));
}

#[test]
fn approve_unique_and_terminal_states_closed() {
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    let request_id = f.request(vault_id, 100_000);
    // Requester already counts as first approval.
    assert_err(
        f.client.try_approve(&vault_id, &request_id, &f.g1),
        Error::AlreadyApproved,
    );
    f.client.approve(&vault_id, &request_id, &f.g2);
    assert_err(
        f.client.try_approve(&vault_id, &request_id, &f.g2),
        Error::AlreadyApproved,
    );
    f.client.approve(&vault_id, &request_id, &f.g3);
    assert_eq!(
        f.client.get_request(&vault_id, &request_id).approvals.len(),
        3
    );
    f.set_time(NOW + DELAY);
    f.client.execute(&vault_id, &request_id);
    assert_err(
        f.client.try_veto(&vault_id, &request_id, &f.g3),
        Error::InvalidStatus,
    );
    assert_err(
        f.client.try_approve(&vault_id, &request_id, &f.g3),
        Error::InvalidStatus,
    );
}

#[test]
fn concurrent_requests_cannot_overdraw() {
    let f = Fixture::new();
    let vault_id = f.funded(150_000);
    let r1 = f.request(vault_id, 150_000);
    let r2 = f.request(vault_id, 150_000);
    f.client.approve(&vault_id, &r1, &f.g2);
    f.client.approve(&vault_id, &r2, &f.g2);
    f.set_time(NOW + DELAY);
    f.client.execute(&vault_id, &r1);
    assert_err(
        f.client.try_execute(&vault_id, &r2),
        Error::InsufficientBalance,
    );
    assert_eq!(f.balance(&f.recipient), 150_000);
    assert_eq!(f.client.get_vault(&vault_id).balance, 0);
}

#[test]
fn fund_zero_and_unknown_ids_rejected() {
    let f = Fixture::new();
    let vault_id = f.create();
    assert_err(
        f.client.try_fund(&vault_id, &f.owner, &0),
        Error::InvalidAmount,
    );
    assert_err(f.client.try_get_vault(&99), Error::VaultNotFound);
    assert_err(
        f.client.try_get_request(&vault_id, &0),
        Error::RequestNotFound,
    );
    assert_err(
        f.client.try_fund(&99, &f.owner, &100),
        Error::VaultNotFound,
    );
    assert_err(f.client.try_execute(&vault_id, &0), Error::RequestNotFound);
}

#[test]
fn second_release_after_first_accounting() {
    let f = Fixture::new();
    let (vault_id, r1) = f.approved_request(500_000, CAP);
    f.set_time(NOW + DELAY);
    f.client.execute(&vault_id, &r1);
    assert_eq!(f.client.get_vault(&vault_id).balance, 300_000);
    // Top up, then a fresh request by another guardian also executes.
    f.client.fund(&vault_id, &f.owner, &100_000);
    let r2 = f.client.request_release(
        &vault_id,
        &f.g3,
        &f.recipient,
        &CAP,
        &safeword(&f.env),
    );
    assert_eq!(r2, 1);
    f.client.approve(&vault_id, &r2, &f.g1);
    f.set_time(NOW + 2 * DELAY);
    f.client.execute(&vault_id, &r2);
    assert_eq!(f.balance(&f.recipient), 2 * CAP);
    assert_eq!(f.client.get_vault(&vault_id).balance, 200_000);
    assert_eq!(f.balance(&f.contract_id), 200_000);
}

#[test]
fn extend_ttl_permissionless_and_events_emitted() {
    let f = Fixture::new();
    let (vault_id, request_id) = f.approved_request(500_000, 100_000);
    f.client.extend_vault_ttl(&vault_id);
    assert_err(f.client.try_extend_vault_ttl(&99), Error::VaultNotFound);
    f.set_time(NOW + DELAY);
    f.client.execute(&vault_id, &request_id);
    // Test env retains only the last invocation's events: execute emits one.
    let events = f.env.events().all().filter_by_contract(&f.contract_id);
    assert_eq!(events.events().len(), 1);
    assert!(std::format!("{:?}", events.events()).contains("ReleaseExecuted"));
}
