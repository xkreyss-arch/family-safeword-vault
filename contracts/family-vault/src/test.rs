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
const SALT: [u8; 16] = [7u8; 16];

fn safeword(env: &Env) -> Bytes {
    Bytes::from_slice(env, SAFEWORD)
}
fn salt(env: &Env) -> BytesN<16> {
    BytesN::from_array(env, &SALT)
}
/// C7: stored hash is sha256(salt || safeword).
fn safeword_hash(env: &Env) -> BytesN<32> {
    let mut input = Bytes::from_slice(env, &SALT);
    input.append(&safeword(env));
    env.crypto().sha256(&input).to_bytes()
}

// C6: guardians/recipient must be plain G... accounts, but
// Address::generate in testutils yields C... contract addresses, so the
// fixture uses fixed public testnet account strkeys (no keys held here;
// stranger/new-guardian are synthetic checksum-valid test strkeys).
const OWNER_G: &str = "GAY7XDF66EBNJZRZ3QTGPMQ5NPJ6JN54NIF5S2L6Q75DNL6BBDYSFWVP";
const G1_G: &str = "GAPCI73NCI5Q5F5LSRJKB5LC3N74BF3ERADXQYZH5SPOUJM6K37E5VXT";
const G2_G: &str = "GAUV5XY4TBBYBP2OKM5MMWOMNIDA4HF7MNXEGWU5FKZXWIHYY46VIDQP";
const G3_G: &str = "GBTY6KH5QZR2QZ3K6ZYCLFBCTG3NCVF6HGZWJFVUEFISAC4PT3VF7R4B";
const RECIPIENT_G: &str = "GDFU2ZDB6J57SDRBEPGWUWMSLDTWN63TNLRW6DYGGCST7OGWAQMTR5NS";
const STRANGER_G: &str = "GAIRCEIRCEIRCEIRCEIRCEIRCEIRCEIRCEIRCEIRCEIRCEIRCEIRCF6M";
const NEW_GUARDIAN_G: &str = "GARCEIRCEIRCEIRCEIRCEIRCEIRCEIRCEIRCEIRCEIRCEIRCEIRCFRVX";
fn acct(env: &Env, strkey: &str) -> Address {
    Address::from_str(env, strkey)
}
/// Insert a bare account ledger entry so the test SAC can create a
/// trustline for this G address (mirrors the SDK's own test helper).
fn create_account_entry(env: &Env, address: &Address) {
    use soroban_sdk::xdr;
    let account_id = match xdr::ScAddress::from(address) {
        xdr::ScAddress::Account(id) => id,
        other => panic!("not an account address: {other:?}"),
    };
    let key = std::rc::Rc::new(xdr::LedgerKey::Account(xdr::LedgerKeyAccount {
        account_id: account_id.clone(),
    }));
    let entry = std::rc::Rc::new(xdr::LedgerEntry {
        data: xdr::LedgerEntryData::Account(xdr::AccountEntry {
            account_id,
            balance: 0,
            flags: 0,
            home_domain: Default::default(),
            inflation_dest: None,
            num_sub_entries: 0,
            seq_num: xdr::SequenceNumber(0),
            thresholds: xdr::Thresholds([1; 4]),
            signers: xdr::VecM::default(),
            ext: xdr::AccountEntryExt::V0,
        }),
        last_modified_ledger_seq: 0,
        ext: xdr::LedgerEntryExt::V0,
    });
    env.host().add_ledger_entry(&key, &entry, None).unwrap();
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
        let owner = acct(&env, OWNER_G);
        // Test SAC is an issued asset: G accounts need a trustline first
        // (native XLM SAC on testnet needs none).
        create_account_entry(&env, &owner);
        create_account_entry(&env, &acct(&env, RECIPIENT_G));
        let sac = token::StellarAssetClient::new(&env, &xlm);
        sac.trust(&owner);
        sac.trust(&acct(&env, RECIPIENT_G));
        sac.mint(&owner, &10_000_000);
        Fixture {
            g1: acct(&env, G1_G),
            g2: acct(&env, G2_G),
            g3: acct(&env, G3_G),
            recipient: acct(&env, RECIPIENT_G),
            stranger: acct(&env, STRANGER_G),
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
            &salt(&self.env),
            &CAP,
            &DELAY,
            &false,
        )
    }
    fn accept_all(&self, vault_id: u64) {
        self.client.accept_guardian(&vault_id, &self.g1);
        self.client.accept_guardian(&vault_id, &self.g2);
        self.client.accept_guardian(&vault_id, &self.g3);
    }
    fn funded(&self, amount: i128) -> u64 {
        let id = self.create();
        self.accept_all(id);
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
            &salt(&f.env),
            &CAP,
            &DELAY,
            &false,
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
            &salt(&f.env),
            &CAP,
            &DELAY,
            &false,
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
            &salt(&f.env),
            &CAP,
            &DELAY,
            &false,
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
            &salt(&f.env),
            &CAP,
            &DELAY,
            &false,
        ),
        Error::TokenNotAllowed,
    );
    assert_err(
        f.client.try_create_vault(
            &f.owner,
            &f.guardians(),
            &f.xlm,
            &safeword_hash(&f.env),
            &salt(&f.env),
            &0,
            &DELAY,
            &false,
        ),
        Error::InvalidAmount,
    );
    // USDC allowlist entry is accepted.
    let id = f.client.create_vault(
        &f.owner,
        &f.guardians(),
        &f.usdc,
        &safeword_hash(&f.env),
        &salt(&f.env),
        &CAP,
        &DELAY,
        &false,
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
fn second_pending_request_rejected_one_active() {
    // C5 supersedes v1 concurrent requests: one Pending at a time, so the
    // execute-time balance re-check is now defense-in-depth.
    let f = Fixture::new();
    let vault_id = f.funded(150_000);
    let r1 = f.request(vault_id, 150_000);
    assert_err(
        f.client.try_request_release(
            &vault_id,
            &f.g2,
            &f.recipient,
            &150_000,
            &safeword(&f.env),
        ),
        Error::ActiveRequestExists,
    );
    f.client.approve(&vault_id, &r1, &f.g2);
    f.set_time(NOW + DELAY);
    f.client.execute(&vault_id, &r1);
    assert_eq!(f.balance(&f.recipient), 150_000);
    assert_eq!(f.client.get_vault(&vault_id).balance, 0);
    assert_eq!(f.client.get_vault(&vault_id).active_request, None);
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
    // Top up; C1 rolling cap blocks another full-cap release inside 24h,
    // so advance past the window before the second request.
    f.client.fund(&vault_id, &f.owner, &100_000);
    f.set_time(NOW + DELAY + PERIOD_SECS);
    let r2 = f.client.request_release(
        &vault_id,
        &f.g3,
        &f.recipient,
        &CAP,
        &safeword(&f.env),
    );
    assert_eq!(r2, 1);
    f.client.approve(&vault_id, &r2, &f.g1);
    f.set_time(NOW + 2 * DELAY + PERIOD_SECS);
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

// ---- v2 (C1–C8) negative + boundary tests ----

#[test]
fn c4_delay_floor_and_demo_mode_explicit() {
    let f = Fixture::new();
    for bad in [0u64, 59, 60, 3_599] {
        assert_err(
            f.client.try_create_vault(
                &f.owner, &f.guardians(), &f.xlm, &safeword_hash(&f.env),
                &salt(&f.env), &CAP, &bad, &false,
            ),
            Error::InvalidDelay,
        );
    }
    // Demo mode accepts exactly 60, nothing else.
    for bad in [0u64, 59, 61, 3_600] {
        assert_err(
            f.client.try_create_vault(
                &f.owner, &f.guardians(), &f.xlm, &safeword_hash(&f.env),
                &salt(&f.env), &CAP, &bad, &true,
            ),
            Error::InvalidDelay,
        );
    }
    let demo = f.client.create_vault(
        &f.owner, &f.guardians(), &f.xlm, &safeword_hash(&f.env),
        &salt(&f.env), &CAP, &DEMO_DELAY_SECS, &true,
    );
    let vault = f.client.get_vault(&demo);
    assert!(vault.demo_mode);
    assert_eq!(vault.delay_secs, 60);
    // Demo vault full flow at 60s (labelled demo only).
    f.accept_all(demo);
    f.client.fund(&demo, &f.owner, &300_000);
    let rid = f.request(demo, 100_000);
    f.client.approve(&demo, &rid, &f.g2);
    f.set_time(NOW + 59);
    assert_err(f.client.try_execute(&demo, &rid), Error::DelayNotElapsed);
    f.set_time(NOW + 60);
    f.client.execute(&demo, &rid);
    assert_eq!(f.balance(&f.recipient), 100_000);
}

#[test]
fn c7_salt_required_and_salted_hash_enforced() {
    let f = Fixture::new();
    let zero_salt = BytesN::from_array(&f.env, &[0u8; 16]);
    assert_err(
        f.client.try_create_vault(
            &f.owner, &f.guardians(), &f.xlm, &safeword_hash(&f.env),
            &zero_salt, &CAP, &DELAY, &false,
        ),
        Error::InvalidSafewordSalt,
    );
    // Vault created with the UNSALTED hash: correct safeword still fails,
    // because the contract checks sha256(salt || safeword).
    let unsalted = f.env.crypto().sha256(&safeword(&f.env)).to_bytes();
    assert_ne!(unsalted, safeword_hash(&f.env));
    let id = f.client.create_vault(
        &f.owner, &f.guardians(), &f.xlm, &unsalted,
        &salt(&f.env), &CAP, &DELAY, &false,
    );
    f.accept_all(id);
    f.client.fund(&id, &f.owner, &300_000);
    assert_err(
        f.client.try_request_release(&id, &f.g1, &f.recipient, &100_000, &safeword(&f.env)),
        Error::InvalidSafeword,
    );
    // Same safeword, different salt => different stored hash.
    let other_salt = [9u8; 16];
    let mut input = Bytes::from_slice(&f.env, &other_salt);
    input.append(&safeword(&f.env));
    assert_ne!(f.env.crypto().sha256(&input).to_bytes(), safeword_hash(&f.env));
}

#[test]
fn c3_accept_gate_blocks_fund_until_all_three() {
    let f = Fixture::new();
    let id = f.create();
    assert_err(f.client.try_fund(&id, &f.owner, &100_000), Error::GuardiansNotAccepted);
    assert_err(
        f.client.try_accept_guardian(&id, &f.stranger),
        Error::Unauthorized,
    );
    f.client.accept_guardian(&id, &f.g1);
    assert_err(
        f.client.try_accept_guardian(&id, &f.g1),
        Error::AlreadyAccepted,
    );
    f.client.accept_guardian(&id, &f.g2);
    assert_err(f.client.try_fund(&id, &f.owner, &100_000), Error::GuardiansNotAccepted);
    f.client.accept_guardian(&id, &f.g3);
    f.client.fund(&id, &f.owner, &100_000);
    assert_eq!(f.client.get_vault(&id).accepted_guardians.len(), 3);
    assert_eq!(f.client.get_vault(&id).balance, 100_000);
}

#[test]
fn c6_contract_addresses_rejected_guardian_and_recipient() {
    let f = Fixture::new();
    let mut bad = Vec::new(&f.env);
    bad.push_back(f.g1.clone());
    bad.push_back(f.g2.clone());
    bad.push_back(f.contract_id.clone()); // C... address
    assert_err(
        f.client.try_create_vault(
            &f.owner, &bad, &f.xlm, &safeword_hash(&f.env),
            &salt(&f.env), &CAP, &DELAY, &false,
        ),
        Error::InvalidAddress,
    );
    let vault_id = f.funded(500_000);
    for bad_recipient in [&f.contract_id, &f.xlm, &f.usdc] {
        assert_err(
            f.client.try_request_release(
                &vault_id, &f.g1, bad_recipient, &100_000, &safeword(&f.env),
            ),
            Error::InvalidAddress,
        );
    }
    assert_eq!(f.client.get_vault(&vault_id).request_count, 0);
}

#[test]
fn c1_rolling_period_cap_blocks_salami() {
    let f = Fixture::new();
    let (vault_id, r1) = f.approved_request(500_000, 150_000);
    f.set_time(NOW + DELAY);
    f.client.execute(&vault_id, &r1); // 150k of 200k cap spent in window
    // Salami: 100k is under the per-request cap and balance, over period.
    assert_err(
        f.client.try_request_release(
            &vault_id, &f.g2, &f.recipient, &100_000, &safeword(&f.env),
        ),
        Error::ExceedsPeriodCap,
    );
    // Exactly the remaining 50k fits.
    let r2 = f.client.request_release(
        &vault_id, &f.g2, &f.recipient, &50_000, &safeword(&f.env),
    );
    f.client.approve(&vault_id, &r2, &f.g1);
    f.set_time(NOW + 2 * DELAY);
    f.client.execute(&vault_id, &r2);
    assert_eq!(f.balance(&f.recipient), 200_000);
    // Window is (now-24h, now]: at first-execute + 24h exactly it prunes.
    f.set_time(NOW + DELAY + PERIOD_SECS);
    assert_err(
        f.client.try_request_release(
            &vault_id, &f.g3, &f.recipient, &150_001, &safeword(&f.env),
        ),
        Error::ExceedsPeriodCap, // second 50k still inside window
    );
    let r3 = f.client.request_release(
        &vault_id, &f.g3, &f.recipient, &150_000, &safeword(&f.env),
    );
    f.client.approve(&vault_id, &r3, &f.g1);
    f.set_time(NOW + 2 * DELAY + PERIOD_SECS);
    f.client.execute(&vault_id, &r3);
    assert_eq!(f.balance(&f.recipient), 350_000);
}

#[test]
fn c5_cooldown_per_guardian_and_demo_cooldown() {
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    let r1 = f.request(vault_id, 100_000);
    f.client.veto(&vault_id, &r1, &f.g3);
    // Same guardian immediately: cooldown. Another guardian: fine.
    assert_err(
        f.client.try_request_release(
            &vault_id, &f.g1, &f.recipient, &100_000, &safeword(&f.env),
        ),
        Error::RequestCooldown,
    );
    let r2 = f.client.request_release(
        &vault_id, &f.g2, &f.recipient, &100_000, &safeword(&f.env),
    );
    f.client.veto(&vault_id, &r2, &f.g3);
    f.set_time(NOW + REQUEST_COOLDOWN_SECS);
    let _r3 = f.request(vault_id, 100_000); // g1 cooldown elapsed exactly
}

#[test]
fn c5_request_expiry_approve_execute_and_auto_expire() {
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    let r1 = f.request(vault_id, 100_000);
    let req = f.client.get_request(&vault_id, &r1);
    assert_eq!(req.expires_at, NOW + DELAY + REQUEST_EXPIRY_SECS);
    // expire_request too early fails.
    assert_err(f.client.try_expire_request(&vault_id, &r1), Error::InvalidStatus);
    f.set_time(req.expires_at + 1);
    assert_err(
        f.client.try_approve(&vault_id, &r1, &f.g2),
        Error::RequestExpired,
    );
    assert_err(f.client.try_execute(&vault_id, &r1), Error::RequestExpired);
    // Veto still works after expiry (kill switch), freeing the slot.
    f.client.veto(&vault_id, &r1, &f.g3);
    assert_eq!(f.client.get_vault(&vault_id).active_request, None);
    // Auto-expire: stale Pending is expired by the next request.
    let t2 = req.expires_at + 2;
    f.set_time(t2);
    let r2 = f.client.request_release(
        &vault_id, &f.g2, &f.recipient, &50_000, &safeword(&f.env),
    );
    f.set_time(t2 + DELAY + REQUEST_EXPIRY_SECS + 1);
    let r3 = f.client.request_release(
        &vault_id, &f.g1, &f.recipient, &50_000, &safeword(&f.env),
    );
    assert_eq!(
        f.client.get_request(&vault_id, &r2).status,
        RequestStatus::Expired
    );
    assert_eq!(f.client.get_vault(&vault_id).active_request, Some(r3));
    // expire_request on terminal request fails.
    assert_err(f.client.try_expire_request(&vault_id, &r2), Error::InvalidStatus);
}

#[test]
fn c2_rotation_happy_recovery_and_reaccept() {
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    let new_g = acct(&f.env, NEW_GUARDIAN_G);
    f.client.propose_rotation(&vault_id, &f.g1, &f.g3, &new_g);
    // Replaced guardian cannot approve/block; duplicate approval rejected.
    assert_err(f.client.try_approve_rotation(&vault_id, &f.g3), Error::Unauthorized);
    assert_err(
        f.client.try_approve_rotation(&vault_id, &f.stranger),
        Error::Unauthorized,
    );
    f.client.approve_rotation(&vault_id, &f.g1);
    assert_err(f.client.try_approve_rotation(&vault_id, &f.g1), Error::AlreadyApproved);
    // One approval + delay not elapsed: not ready. Two approvals, still delay.
    assert_err(f.client.try_execute_rotation(&vault_id), Error::RotationNotReady);
    f.client.approve_rotation(&vault_id, &f.g2);
    assert_err(f.client.try_execute_rotation(&vault_id), Error::RotationNotReady);
    // Requests blocked while rotation pending.
    assert_err(
        f.client.try_request_release(
            &vault_id, &f.g1, &f.recipient, &50_000, &safeword(&f.env),
        ),
        Error::RotationPending,
    );
    f.set_time(NOW + DELAY);
    f.client.execute_rotation(&vault_id);
    let vault = f.client.get_vault(&vault_id);
    assert!(vault.guardians.contains(&new_g));
    assert!(!vault.guardians.contains(&f.g3));
    assert_eq!(vault.accepted_guardians.len(), 2);
    assert!(vault.rotation.is_empty());
    // C3 again: fund + request blocked until new guardian accepts.
    assert_err(f.client.try_fund(&vault_id, &f.owner, &10_000), Error::GuardiansNotAccepted);
    assert_err(
        f.client.try_request_release(
            &vault_id, &new_g, &f.recipient, &50_000, &safeword(&f.env),
        ),
        Error::GuardiansNotAccepted,
    );
    // Old guardian is out.
    assert_err(
        f.client.try_accept_guardian(&vault_id, &f.g3),
        Error::Unauthorized,
    );
    f.client.accept_guardian(&vault_id, &new_g);
    let rid = f.client.request_release(
        &vault_id, &new_g, &f.recipient, &50_000, &safeword(&f.env),
    );
    f.client.approve(&vault_id, &rid, &f.g1);
    f.set_time(NOW + 2 * DELAY);
    f.client.execute(&vault_id, &rid);
    assert_eq!(f.balance(&f.recipient), 50_000);
}

#[test]
fn c2_rotation_negatives_cancel_and_expiry() {
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    let new_g = acct(&f.env, NEW_GUARDIAN_G);
    // Proposer must be owner/guardian; old must be a guardian.
    assert_err(
        f.client.try_propose_rotation(&vault_id, &f.stranger, &f.g3, &new_g),
        Error::Unauthorized,
    );
    assert_err(
        f.client.try_propose_rotation(&vault_id, &f.owner, &f.stranger, &new_g),
        Error::Unauthorized,
    );
    // New guardian: not existing, not a contract address (C6).
    assert_err(
        f.client.try_propose_rotation(&vault_id, &f.owner, &f.g3, &f.g2),
        Error::InvalidGuardians,
    );
    assert_err(
        f.client.try_propose_rotation(&vault_id, &f.owner, &f.g3, &f.contract_id),
        Error::InvalidAddress,
    );
    // No proposal yet.
    assert_err(f.client.try_approve_rotation(&vault_id, &f.g1), Error::NoRotationPending);
    assert_err(f.client.try_execute_rotation(&vault_id), Error::NoRotationPending);
    assert_err(f.client.try_cancel_rotation(&vault_id, &f.owner), Error::NoRotationPending);
    // Rotation blocked while a request is Pending.
    let rid = f.request(vault_id, 50_000);
    assert_err(
        f.client.try_propose_rotation(&vault_id, &f.owner, &f.g3, &new_g),
        Error::ActiveRequestExists,
    );
    f.client.veto(&vault_id, &rid, &f.g3);
    // Owner proposes; second proposal blocked; only owner cancels.
    f.client.propose_rotation(&vault_id, &f.owner, &f.g3, &new_g);
    assert_err(
        f.client.try_propose_rotation(&vault_id, &f.owner, &f.g2, &new_g),
        Error::RotationPending,
    );
    assert_err(f.client.try_cancel_rotation(&vault_id, &f.g1), Error::Unauthorized);
    assert_err(f.client.try_cancel_rotation(&vault_id, &f.g3), Error::Unauthorized);
    f.client.cancel_rotation(&vault_id, &f.owner);
    assert!(f.client.get_vault(&vault_id).rotation.is_empty());
    // Expiry: approve/execute after 7 days fail; fresh proposal replaces it.
    f.client.propose_rotation(&vault_id, &f.g1, &f.g3, &new_g);
    f.set_time(NOW + ROTATION_EXPIRY_SECS + 1);
    assert_err(f.client.try_approve_rotation(&vault_id, &f.g1), Error::RotationExpired);
    assert_err(f.client.try_execute_rotation(&vault_id), Error::RotationExpired);
    f.client.propose_rotation(&vault_id, &f.g1, &f.g2, &new_g);
    let proposal = f.client.get_vault(&vault_id).rotation.get(0).unwrap();
    assert_eq!(proposal.old_guardian, f.g2);
}

#[test]
fn c8_ttl_keeper_bounded_and_per_request() {
    let f = Fixture::new();
    let (vault_id, request_id) = f.approved_request(500_000, 100_000);
    f.client.extend_vault_ttl(&vault_id); // vault + active request only
    f.client.extend_request_ttl_entry(&vault_id, &request_id);
    assert_err(
        f.client.try_extend_request_ttl_entry(&vault_id, &99),
        Error::RequestNotFound,
    );
    assert_err(f.client.try_extend_vault_ttl(&99), Error::VaultNotFound);
    f.set_time(NOW + DELAY);
    f.client.execute(&vault_id, &request_id);
    // Terminal request entry can still be kept individually.
    f.client.extend_request_ttl_entry(&vault_id, &request_id);
    f.client.extend_vault_ttl(&vault_id);
}

#[test]
fn m1_expired_unapproved_rotation_auto_cleared_by_request_release() {
    // M1 regression: a hostile owner proposes a rotation nobody approves.
    // In v2 this blocked every release until the owner cancelled, even
    // after the proposal expired. In v3 the block ends at expiry.
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    let new_g = acct(&f.env, NEW_GUARDIAN_G);
    f.client.propose_rotation(&vault_id, &f.owner, &f.g3, &new_g);
    // Live proposal (zero approvals) still blocks requests.
    assert_err(
        f.client.try_request_release(
            &vault_id, &f.g1, &f.recipient, &50_000, &safeword(&f.env),
        ),
        Error::RotationPending,
    );
    // Boundary: at expires_at the proposal is still live and blocking.
    f.set_time(NOW + ROTATION_EXPIRY_SECS);
    assert_err(
        f.client.try_request_release(
            &vault_id, &f.g1, &f.recipient, &50_000, &safeword(&f.env),
        ),
        Error::RotationPending,
    );
    // One second past expiry a guardian request succeeds with no owner
    // cancel, and the dead proposal is cleared atomically with it.
    f.set_time(NOW + ROTATION_EXPIRY_SECS + 1);
    let rid = f.request(vault_id, 50_000);
    let vault = f.client.get_vault(&vault_id);
    assert!(vault.rotation.is_empty());
    assert_eq!(vault.active_request, Some(rid));
    assert!(vault.guardians.contains(&f.g3));
    // The release then proceeds normally (approve + delay + execute).
    f.client.approve(&vault_id, &rid, &f.g2);
    f.set_time(NOW + ROTATION_EXPIRY_SECS + 1 + DELAY);
    f.client.execute(&vault_id, &rid);
    assert_eq!(f.balance(&f.recipient), 50_000);
}

#[test]
fn m1_expire_rotation_permissionless() {
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    let new_g = acct(&f.env, NEW_GUARDIAN_G);
    // No proposal: nothing to expire.
    assert_err(f.client.try_expire_rotation(&vault_id), Error::NoRotationPending);
    assert_err(f.client.try_expire_rotation(&99), Error::VaultNotFound);
    // One guardian griefs with an unapproved proposal.
    f.client.propose_rotation(&vault_id, &f.g3, &f.g1, &new_g);
    // A live rotation cannot be expired away, including at the boundary.
    assert_err(f.client.try_expire_rotation(&vault_id), Error::RotationNotExpired);
    f.set_time(NOW + ROTATION_EXPIRY_SECS);
    assert_err(f.client.try_expire_rotation(&vault_id), Error::RotationNotExpired);
    // Past expiry anyone may clear it (no caller/auth argument at all),
    // without the owner and without a release request.
    f.set_time(NOW + ROTATION_EXPIRY_SECS + 1);
    f.client.expire_rotation(&vault_id);
    assert!(f.client.get_vault(&vault_id).rotation.is_empty());
    assert_err(f.client.try_expire_rotation(&vault_id), Error::NoRotationPending);
    // Releases work again immediately afterwards.
    let rid = f.request(vault_id, 50_000);
    assert_eq!(f.client.get_vault(&vault_id).active_request, Some(rid));
}

#[test]
fn m1_expired_approved_rotation_cannot_block_or_execute() {
    // Even a fully approved proposal is dead after expiry: it cannot
    // execute, and it must not keep blocking releases (v2 did both).
    let f = Fixture::new();
    let vault_id = f.funded(500_000);
    let new_g = acct(&f.env, NEW_GUARDIAN_G);
    f.client.propose_rotation(&vault_id, &f.g1, &f.g3, &new_g);
    f.client.approve_rotation(&vault_id, &f.g1);
    f.client.approve_rotation(&vault_id, &f.g2);
    f.set_time(NOW + ROTATION_EXPIRY_SECS + 1);
    assert_err(f.client.try_execute_rotation(&vault_id), Error::RotationExpired);
    let rid = f.request(vault_id, 50_000);
    let vault = f.client.get_vault(&vault_id);
    assert!(vault.rotation.is_empty());
    assert_eq!(vault.active_request, Some(rid));
    // Guardian set unchanged: the expired rotation never took effect.
    assert!(vault.guardians.contains(&f.g3));
    assert!(!vault.guardians.contains(&new_g));
    assert_eq!(vault.accepted_guardians.len(), 3);
}
