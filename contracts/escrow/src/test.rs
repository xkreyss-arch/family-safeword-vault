//! Unit tests for the frozen INTERFACE (section 7): happy paths, every
//! terminal path, and the QC negative cases C-1 / H-1..H-4 / M-1..M-3 / L-3.

use super::*;
use soroban_sdk::testutils::{Address as _, Events as _, Ledger as _, MockAuth, MockAuthInvoke};
use soroban_sdk::{token, IntoVal};

const NOW: u64 = 1_000_000;
const DAY: u64 = 86_400;

fn terms(env: &Env) -> BytesN<32> {
    BytesN::from_array(env, &[7u8; 32])
}
fn proof(env: &Env) -> BytesN<32> {
    BytesN::from_array(env, &[9u8; 32])
}

struct Fixture {
    env: Env,
    client: TitipTuntasClient<'static>,
    contract_id: Address,
    xlm: Address,
    usdc: Address,
    payer: Address,    // escrow client
    freelancer: Address,
    arbiter: Address,
    stranger: Address,
}

impl Fixture {
    fn new() -> Self {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().with_mut(|li| li.timestamp = NOW);
        let admin = Address::generate(&env);
        let xlm = env.register_stellar_asset_contract_v2(admin.clone()).address();
        let usdc = env.register_stellar_asset_contract_v2(admin).address();
        let contract_id = env.register(TitipTuntas, (xlm.clone(), usdc.clone()));
        let client = TitipTuntasClient::new(&env, &contract_id);
        let payer = Address::generate(&env);
        token::StellarAssetClient::new(&env, &xlm).mint(&payer, &1_000_000_000_000);
        token::StellarAssetClient::new(&env, &usdc).mint(&payer, &1_000_000_000);
        Fixture {
            freelancer: Address::generate(&env),
            arbiter: Address::generate(&env),
            stranger: Address::generate(&env),
            env,
            client,
            contract_id,
            xlm,
            usdc,
            payer,
        }
    }

    fn now(&self) -> u64 {
        self.env.ledger().timestamp()
    }
    fn set_time(&self, t: u64) {
        self.env.ledger().with_mut(|li| li.timestamp = t);
    }
    fn balance(&self, who: &Address) -> i128 {
        token::Client::new(&self.env, &self.xlm).balance(who)
    }
    fn contract_balance(&self) -> i128 {
        self.balance(&self.contract_id)
    }

    fn inputs(&self, specs: &[(i128, u64, u64)]) -> Vec<MilestoneInput> {
        let mut v = Vec::new(&self.env);
        for (amount, deadline, review_window) in specs {
            v.push_back(MilestoneInput {
                amount: *amount,
                deadline: *deadline,
                review_window: *review_window,
            });
        }
        v
    }

    /// One milestone, deadline now+100_000, given review window.
    fn create(&self, amount: i128, review_window: u64) -> u64 {
        self.create_multi(&[(amount, self.now() + 100_000, review_window)])
    }
    fn create_multi(&self, specs: &[(i128, u64, u64)]) -> u64 {
        self.client.create_escrow(
            &self.payer,
            &self.freelancer,
            &self.arbiter,
            &self.xlm,
            &terms(&self.env),
            &self.inputs(specs),
        )
    }
    fn accept(&self, id: u64) {
        self.client
            .accept_escrow(&id, &self.freelancer, &terms(&self.env));
    }
    fn fund(&self, id: u64) {
        self.client.fund_escrow(&id, &self.payer);
    }
    fn funded(&self, amount: i128, review_window: u64) -> u64 {
        let id = self.create(amount, review_window);
        self.accept(id);
        self.fund(id);
        id
    }
    fn submit(&self, id: u64, idx: u32) {
        self.client
            .submit_milestone(&id, &idx, &self.freelancer, &proof(&self.env));
    }
    fn escrow(&self, id: u64) -> Escrow {
        self.client.get_escrow(&id)
    }
    fn milestone(&self, id: u64, idx: u32) -> Milestone {
        self.client.get_milestone(&id, &idx)
    }
    /// Conservation invariant (INTERFACE 5.5) for one escrow.
    fn assert_conservation(&self, id: u64) {
        let e = self.escrow(id);
        let mut accounted: i128 = 0;
        for i in 0..e.milestone_count {
            let m = self.milestone(id, i);
            assert!(m.released_to_freelancer + m.refunded_to_client <= m.amount);
            if matches!(
                m.status,
                MilestoneStatus::Released | MilestoneStatus::Resolved | MilestoneStatus::Refunded
            ) {
                assert_eq!(m.released_to_freelancer + m.refunded_to_client, m.amount);
            }
            if m.status == MilestoneStatus::Cancelled {
                assert_eq!((m.released_to_freelancer, m.refunded_to_client), (0, 0));
            }
            accounted += if m.status.is_terminal() && m.status != MilestoneStatus::Cancelled {
                m.released_to_freelancer + m.refunded_to_client
            } else if m.status == MilestoneStatus::Cancelled {
                0
            } else {
                m.amount
            };
        }
        if e.status != EscrowStatus::Created
            && e.status != EscrowStatus::Accepted
            && !(e.status == EscrowStatus::Cancelled && accounted == 0)
        {
            assert_eq!(accounted, e.total, "conservation for escrow {id}");
        }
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
fn happy_full_flow_approve_completed() {
    let f = Fixture::new();
    let payer_before = f.balance(&f.payer);
    let id = f.create(50_000, 3_600);
    assert_eq!(id, 0);
    assert_eq!(f.client.escrow_count(), 1);
    assert_eq!(f.escrow(id).status, EscrowStatus::Created);
    assert_eq!(f.escrow(id).accepted_at, 0);
    f.accept(id);
    assert_eq!(f.escrow(id).status, EscrowStatus::Accepted);
    assert_eq!(f.escrow(id).accepted_at, NOW);
    f.fund(id);
    assert_eq!(f.escrow(id).status, EscrowStatus::Funded);
    assert_eq!(f.contract_balance(), 50_000);
    assert_eq!(f.balance(&f.payer), payer_before - 50_000);
    f.submit(id, 0);
    let m = f.milestone(id, 0);
    assert_eq!(m.status, MilestoneStatus::Submitted);
    assert_eq!(m.submitted_at, NOW);
    assert_eq!(m.proof_hash, Some(proof(&f.env)));
    f.client.approve_milestone(&id, &0, &f.payer);
    // Events of the approve invocation (MilestoneReleased + EscrowCompleted).
    assert!(!f.env.events().all().events().is_empty());
    let m = f.milestone(id, 0);
    assert_eq!(m.status, MilestoneStatus::Released);
    assert_eq!((m.released_to_freelancer, m.refunded_to_client), (50_000, 0));
    assert_eq!(f.escrow(id).status, EscrowStatus::Completed);
    assert_eq!(f.balance(&f.freelancer), 50_000);
    assert_eq!(f.contract_balance(), 0);
    f.assert_conservation(id);
}

#[test]
fn timeout_boundary_symmetric_with_dispute() {
    let f = Fixture::new();
    let a = f.funded(10_000, 60);
    let b = f.funded(10_000, 60);
    let c = f.funded(10_000, 60);
    f.submit(a, 0);
    f.submit(b, 0);
    f.submit(c, 0);
    // Exactly at submitted_at + review_window: claim too early, dispute legal.
    f.set_time(NOW + 60);
    assert_err(
        f.client.try_claim_timeout(&a, &0, &f.freelancer),
        Error::ReviewWindowActive,
    );
    f.client.dispute_milestone(&b, &0, &f.payer);
    assert_eq!(f.milestone(b, 0).status, MilestoneStatus::Disputed);
    // One second later: claim legal, dispute too late.
    f.set_time(NOW + 61);
    assert_err(
        f.client.try_dispute_milestone(&c, &0, &f.payer),
        Error::ReviewWindowExpired,
    );
    f.client.claim_timeout(&a, &0, &f.freelancer);
    assert_eq!(f.milestone(a, 0).status, MilestoneStatus::Released);
    assert_eq!(f.escrow(a).status, EscrowStatus::Completed);
    assert_eq!(f.balance(&f.freelancer), 10_000);
    f.assert_conservation(a);
}

#[test]
fn dispute_resolve_splits_and_rounding() {
    let f = Fixture::new();
    // 70/30 on an odd amount: 1001*7000/10000 = 700, remainder 301 to client.
    let id = f.funded(1_001, 3_600);
    f.submit(id, 0);
    f.client.dispute_milestone(&id, &0, &f.payer);
    let payer_before = f.balance(&f.payer);
    f.client.resolve_dispute(&id, &0, &f.arbiter, &7_000);
    let m = f.milestone(id, 0);
    assert_eq!(m.status, MilestoneStatus::Resolved);
    assert_eq!((m.released_to_freelancer, m.refunded_to_client), (700, 301));
    assert_eq!(f.balance(&f.freelancer), 700);
    assert_eq!(f.balance(&f.payer), payer_before + 301);
    assert_eq!(f.escrow(id).status, EscrowStatus::Completed);
    // 0 bps and 10_000 bps edges (zero transfers skipped).
    for (bps, to_free, to_client) in [(0u32, 0i128, 5_000i128), (10_000, 5_000, 0)] {
        let e = f.funded(5_000, 3_600);
        f.submit(e, 0);
        f.client.dispute_milestone(&e, &0, &f.payer);
        f.client.resolve_dispute(&e, &0, &f.arbiter, &bps);
        let m = f.milestone(e, 0);
        assert_eq!((m.released_to_freelancer, m.refunded_to_client), (to_free, to_client));
        assert_eq!(f.escrow(e).status, EscrowStatus::Completed);
        f.assert_conservation(e);
    }
    // Invalid bps.
    let e = f.funded(5_000, 3_600);
    f.submit(e, 0);
    f.client.dispute_milestone(&e, &0, &f.payer);
    assert_err(
        f.client.try_resolve_dispute(&e, &0, &f.arbiter, &10_001),
        Error::InvalidBps,
    );
    f.assert_conservation(id);
}

#[test]
fn refund_expired_boundaries() {
    let f = Fixture::new();
    let deadline = NOW + 1_000;
    let id = f.create_multi(&[(8_000, deadline, 60)]);
    f.accept(id);
    f.fund(id);
    // At deadline: refund too early, submit still legal (separate escrow).
    let other = f.create_multi(&[(8_000, deadline, 60)]);
    f.accept(other);
    f.fund(other);
    f.set_time(deadline);
    assert_err(
        f.client.try_refund_expired(&id, &0, &f.payer),
        Error::DeadlineNotReached,
    );
    f.submit(other, 0);
    // Submitted milestone cannot be refunded even after deadline.
    f.set_time(deadline + 1);
    assert_err(
        f.client.try_refund_expired(&other, &0, &f.payer),
        Error::InvalidStatus,
    );
    // Late submit rejected; refund now legal and exact.
    assert_err(
        f.client
            .try_submit_milestone(&id, &0, &f.freelancer, &proof(&f.env)),
        Error::DeadlinePassed,
    );
    let payer_before = f.balance(&f.payer);
    f.client.refund_expired(&id, &0, &f.payer);
    let m = f.milestone(id, 0);
    assert_eq!(m.status, MilestoneStatus::Refunded);
    assert_eq!((m.released_to_freelancer, m.refunded_to_client), (0, 8_000));
    assert_eq!(f.balance(&f.payer), payer_before + 8_000);
    assert_eq!(f.escrow(id).status, EscrowStatus::Completed);
    f.assert_conservation(id);
}

#[test]
fn multi_milestone_partial_and_multi_escrow_isolation() {
    let f = Fixture::new();
    let a = f.create_multi(&[
        (10_000, NOW + 10_000, 60),
        (20_000, NOW + 20_000, 60),
        (30_000, NOW + 30_000, 60),
    ]);
    f.accept(a);
    f.fund(a);
    let b = f.funded(99_000, 60);
    f.submit(a, 0);
    f.client.approve_milestone(&a, &0, &f.payer);
    // Partial completion does not close the escrow; B's funds untouched.
    assert_eq!(f.escrow(a).status, EscrowStatus::Funded);
    assert_eq!(f.contract_balance(), 20_000 + 30_000 + 99_000);
    assert_eq!(f.balance(&f.freelancer), 10_000);
    f.assert_conservation(a);
    f.assert_conservation(b);
    // Finish A via mixed paths: timeout + refund.
    f.submit(a, 1);
    f.set_time(NOW + 61);
    f.client.claim_timeout(&a, &1, &f.freelancer);
    f.set_time(NOW + 30_001);
    f.client.refund_expired(&a, &2, &f.payer);
    assert_eq!(f.escrow(a).status, EscrowStatus::Completed);
    assert_eq!(f.contract_balance(), 99_000);
    f.assert_conservation(a);
}

#[test]
fn c1_unfunded_refund_drain_and_mutators_rejected() {
    let f = Fixture::new();
    // Victim escrow is funded; attacker escrow is not. Drain must fail.
    let victim = f.funded(500_000, 60);
    let attacker = f.create_multi(&[(500_000, NOW + 1_000, 60)]);
    let accepted_only = f.create_multi(&[(500_000, NOW + 1_000, 60)]);
    f.accept(accepted_only);
    f.set_time(NOW + 1_001); // attacker deadlines passed
    let (payer_b, free_b, contract_b) =
        (f.balance(&f.payer), f.balance(&f.freelancer), f.contract_balance());
    for id in [attacker, accepted_only] {
        assert_err(
            f.client.try_refund_expired(&id, &0, &f.payer),
            Error::NotFunded,
        );
        assert_err(
            f.client
                .try_submit_milestone(&id, &0, &f.freelancer, &proof(&f.env)),
            Error::NotFunded,
        );
        assert_err(f.client.try_approve_milestone(&id, &0, &f.payer), Error::NotFunded);
        assert_err(
            f.client.try_claim_timeout(&id, &0, &f.freelancer),
            Error::NotFunded,
        );
        assert_err(f.client.try_dispute_milestone(&id, &0, &f.payer), Error::NotFunded);
        assert_err(
            f.client.try_resolve_dispute(&id, &0, &f.arbiter, &5_000),
            Error::NotFunded,
        );
        assert_err(f.client.try_claim_dispute_fallback(&id, &0), Error::NotFunded);
    }
    assert_eq!(f.balance(&f.payer), payer_b);
    assert_eq!(f.balance(&f.freelancer), free_b);
    assert_eq!(f.contract_balance(), contract_b);
    assert_eq!(f.escrow(victim).status, EscrowStatus::Funded);
}

#[test]
fn c1_cancel_paths_no_double_refund() {
    let f = Fixture::new();
    // Funded -> cancel -> refund_expired on every milestone errors.
    let id = f.create_multi(&[(10_000, NOW + 10_000, 60), (20_000, NOW + 20_000, 60)]);
    f.accept(id);
    f.fund(id);
    let payer_before = f.balance(&f.payer);
    f.client.cancel_escrow(&id, &f.payer);
    assert_eq!(f.escrow(id).status, EscrowStatus::Cancelled);
    assert_eq!(f.balance(&f.payer), payer_before + 30_000);
    for i in 0..2 {
        let m = f.milestone(id, i);
        assert_eq!(m.status, MilestoneStatus::Refunded);
        assert_eq!(m.refunded_to_client, m.amount);
        assert_err(
            f.client.try_refund_expired(&id, &i, &f.payer),
            Error::InvalidStatus,
        );
    }
    assert_err(f.client.try_cancel_escrow(&id, &f.payer), Error::InvalidStatus);
    f.assert_conservation(id);

    // Partial refund, then cancel returns exactly the remaining Pending sum.
    let id2 = f.create_multi(&[
        (10_000, NOW + 1_000, 60),
        (20_000, NOW + 100_000, 60),
        (30_000, NOW + 100_000, 60),
    ]);
    f.accept(id2);
    f.fund(id2);
    f.set_time(NOW + 1_001);
    f.client.refund_expired(&id2, &0, &f.payer);
    let payer_before = f.balance(&f.payer);
    f.client.cancel_escrow(&id2, &f.payer);
    assert_eq!(f.balance(&f.payer), payer_before + 50_000);
    assert_eq!(f.milestone(id2, 0).refunded_to_client, 10_000); // untouched
    assert_err(
        f.client.try_refund_expired(&id2, &1, &f.payer),
        Error::InvalidStatus,
    );
    f.assert_conservation(id2);

    // Cancel after submit is forbidden (work in flight).
    let id3 = f.funded(10_000, 60);
    f.submit(id3, 0);
    assert_err(f.client.try_cancel_escrow(&id3, &f.payer), Error::InvalidStatus);
    // Cancel after dispute is forbidden too.
    f.client.dispute_milestone(&id3, &0, &f.payer);
    assert_err(f.client.try_cancel_escrow(&id3, &f.payer), Error::InvalidStatus);
}

#[test]
fn c1_double_release_all_paths_error() {
    let f = Fixture::new();
    let id = f.funded(10_000, 60);
    f.submit(id, 0);
    f.client.approve_milestone(&id, &0, &f.payer);
    // Escrow Completed: every milestone mutator errors, no second payout.
    let free_b = f.balance(&f.freelancer);
    assert_err(f.client.try_approve_milestone(&id, &0, &f.payer), Error::InvalidStatus);
    assert_err(f.client.try_claim_timeout(&id, &0, &f.freelancer), Error::InvalidStatus);
    assert_err(f.client.try_dispute_milestone(&id, &0, &f.payer), Error::InvalidStatus);
    assert_err(
        f.client.try_resolve_dispute(&id, &0, &f.arbiter, &5_000),
        Error::InvalidStatus,
    );
    assert_err(f.client.try_claim_dispute_fallback(&id, &0), Error::InvalidStatus);
    assert_err(f.client.try_refund_expired(&id, &0, &f.payer), Error::InvalidStatus);
    assert_eq!(f.balance(&f.freelancer), free_b);

    // Resolve twice errors.
    let id2 = f.funded(10_000, 60);
    f.submit(id2, 0);
    f.client.dispute_milestone(&id2, &0, &f.payer);
    f.client.resolve_dispute(&id2, &0, &f.arbiter, &5_000);
    assert_err(
        f.client.try_resolve_dispute(&id2, &0, &f.arbiter, &5_000),
        Error::InvalidStatus,
    );
    assert_err(f.client.try_claim_dispute_fallback(&id2, &0), Error::InvalidStatus);
}

#[test]
fn h1_dispute_fallback_after_14_days() {
    let f = Fixture::new();
    let resolvable = f.funded(10_000, 60);
    let stuck = f.funded(1_001, 60);
    f.submit(resolvable, 0);
    f.submit(stuck, 0);
    f.client.dispute_milestone(&resolvable, &0, &f.payer);
    f.client.dispute_milestone(&stuck, &0, &f.payer);
    let disputed_at = NOW;
    // At the decision deadline: fallback too early, resolve still legal.
    f.set_time(disputed_at + 14 * DAY);
    assert_err(
        f.client.try_claim_dispute_fallback(&stuck, &0),
        Error::DisputeWindowActive,
    );
    f.client.resolve_dispute(&resolvable, &0, &f.arbiter, &10_000);
    // One second past: arbiter loses the right, anyone triggers 50/50.
    f.set_time(disputed_at + 14 * DAY + 1);
    assert_err(
        f.client.try_resolve_dispute(&stuck, &0, &f.arbiter, &10_000),
        Error::DisputeWindowExpired,
    );
    let (payer_b, free_b) = (f.balance(&f.payer), f.balance(&f.freelancer));
    f.client.claim_dispute_fallback(&stuck, &0); // permissionless, no caller arg
    let m = f.milestone(stuck, 0);
    assert_eq!(m.status, MilestoneStatus::Resolved);
    // Odd amount: 1001*5000/10000 = 500 to freelancer, 501 (rounding) to client.
    assert_eq!((m.released_to_freelancer, m.refunded_to_client), (500, 501));
    assert_eq!(f.balance(&f.freelancer), free_b + 500);
    assert_eq!(f.balance(&f.payer), payer_b + 501);
    assert_eq!(f.escrow(stuck).status, EscrowStatus::Completed);
    assert_err(f.client.try_claim_dispute_fallback(&stuck, &0), Error::InvalidStatus);
    f.assert_conservation(stuck);
}

#[test]
fn h2_accept_gate_and_token_allowlist() {
    let f = Fixture::new();
    let id = f.create(10_000, 60);
    // Fund before accept.
    assert_err(f.client.try_fund_escrow(&id, &f.payer), Error::NotAccepted);
    // Accept by client / arbiter / stranger.
    for who in [&f.payer, &f.arbiter, &f.stranger] {
        assert_err(
            f.client.try_accept_escrow(&id, who, &terms(&f.env)),
            Error::Unauthorized,
        );
    }
    // Wrong terms hash.
    let wrong = BytesN::from_array(&f.env, &[1u8; 32]);
    assert_err(
        f.client.try_accept_escrow(&id, &f.freelancer, &wrong),
        Error::TermsHashMismatch,
    );
    f.accept(id);
    // Second accept errors.
    assert_err(
        f.client.try_accept_escrow(&id, &f.freelancer, &terms(&f.env)),
        Error::InvalidStatus,
    );
    f.fund(id);
    assert_err(f.client.try_fund_escrow(&id, &f.payer), Error::AlreadyFunded);
    // Accept after cancel errors.
    let id2 = f.create(10_000, 60);
    f.client.cancel_escrow(&id2, &f.payer);
    assert_err(
        f.client.try_accept_escrow(&id2, &f.freelancer, &terms(&f.env)),
        Error::InvalidStatus,
    );
    assert_err(f.client.try_fund_escrow(&id2, &f.payer), Error::InvalidStatus);
    // Token outside allowlist, including a third SAC mock.
    let admin = Address::generate(&f.env);
    let rogue = f.env.register_stellar_asset_contract_v2(admin).address();
    for bad_token in [&rogue, &f.stranger] {
        assert_err(
            f.client.try_create_escrow(
                &f.payer,
                &f.freelancer,
                &f.arbiter,
                bad_token,
                &terms(&f.env),
                &f.inputs(&[(1_000, NOW + 10_000, 60)]),
            ),
            Error::TokenNotAllowed,
        );
    }
    // Both allowlisted tokens create (and USDC funds end to end).
    for tok in [&f.xlm, &f.usdc] {
        let e = f.client.create_escrow(
            &f.payer,
            &f.freelancer,
            &f.arbiter,
            tok,
            &terms(&f.env),
            &f.inputs(&[(1_000, NOW + 10_000, 60)]),
        );
        f.accept(e);
        f.fund(e);
        assert_eq!(f.escrow(e).status, EscrowStatus::Funded);
    }
    // Party collisions.
    for (free, arb) in [(&f.payer, &f.arbiter), (&f.freelancer, &f.payer), (&f.freelancer, &f.freelancer)] {
        assert_err(
            f.client.try_create_escrow(
                &f.payer,
                free,
                arb,
                &f.xlm,
                &terms(&f.env),
                &f.inputs(&[(1_000, NOW + 10_000, 60)]),
            ),
            Error::InvalidParties,
        );
    }
    // Accept after first deadline passed.
    let late = f.create_multi(&[(1_000, NOW + 100, 60)]);
    f.set_time(NOW + 100);
    assert_err(
        f.client.try_accept_escrow(&late, &f.freelancer, &terms(&f.env)),
        Error::InvalidDeadline,
    );
}

#[test]
fn h3_wrong_actor_every_mutator() {
    let f = Fixture::new();
    let id = f.create(10_000, 60);
    let s = &f.stranger;
    assert_err(f.client.try_accept_escrow(&id, s, &terms(&f.env)), Error::Unauthorized);
    f.accept(id);
    assert_err(f.client.try_fund_escrow(&id, s), Error::Unauthorized);
    assert_err(f.client.try_cancel_escrow(&id, s), Error::Unauthorized);
    assert_err(f.client.try_cancel_escrow(&id, &f.freelancer), Error::Unauthorized);
    assert_err(f.client.try_cancel_escrow(&id, &f.arbiter), Error::Unauthorized);
    f.fund(id);
    assert_err(
        f.client.try_submit_milestone(&id, &0, s, &proof(&f.env)),
        Error::Unauthorized,
    );
    assert_err(
        f.client.try_submit_milestone(&id, &0, &f.payer, &proof(&f.env)),
        Error::Unauthorized,
    );
    f.submit(id, 0);
    assert_err(f.client.try_approve_milestone(&id, &0, s), Error::Unauthorized);
    assert_err(
        f.client.try_approve_milestone(&id, &0, &f.freelancer),
        Error::Unauthorized,
    );
    assert_err(f.client.try_claim_timeout(&id, &0, s), Error::Unauthorized);
    assert_err(f.client.try_claim_timeout(&id, &0, &f.payer), Error::Unauthorized);
    assert_err(f.client.try_dispute_milestone(&id, &0, s), Error::Unauthorized);
    assert_err(
        f.client.try_dispute_milestone(&id, &0, &f.freelancer),
        Error::Unauthorized,
    );
    assert_err(
        f.client.try_dispute_milestone(&id, &0, &f.arbiter),
        Error::Unauthorized,
    );
    f.client.dispute_milestone(&id, &0, &f.payer);
    assert_err(
        f.client.try_resolve_dispute(&id, &0, s, &5_000),
        Error::Unauthorized,
    );
    assert_err(
        f.client.try_resolve_dispute(&id, &0, &f.payer, &5_000),
        Error::Unauthorized,
    );
    // Refund by stranger on a pending expired milestone.
    let id2 = f.create_multi(&[(10_000, NOW + 100, 60)]);
    f.accept(id2);
    f.fund(id2);
    f.set_time(NOW + 101);
    assert_err(f.client.try_refund_expired(&id2, &0, s), Error::Unauthorized);
    assert_err(
        f.client.try_refund_expired(&id2, &0, &f.freelancer),
        Error::Unauthorized,
    );
    // State and balances unchanged by all the failed attempts above.
    assert_eq!(f.milestone(id, 0).status, MilestoneStatus::Disputed);
    assert_eq!(f.balance(&f.stranger), 0);
}

#[test]
fn h4_ttl_constants_and_permissionless_extend() {
    assert_eq!(TTL_THRESHOLD, 518_400);
    assert_eq!(TTL_EXTEND_TO, 1_036_800);
    let f = Fixture::new();
    let id = f.funded(10_000, 60);
    let (escrow_before, milestone_before, balance_before) =
        (f.escrow(id), f.milestone(id, 0), f.contract_balance());
    // No auth argument at all: a keeper/stranger can extend.
    f.client.extend_escrow_ttl(&id);
    assert_eq!(f.escrow(id), escrow_before);
    assert_eq!(f.milestone(id, 0), milestone_before);
    assert_eq!(f.contract_balance(), balance_before);
    assert_err(f.client.try_extend_escrow_ttl(&999), Error::EscrowNotFound);
}

#[test]
fn m1_completed_via_each_terminal_path() {
    let f = Fixture::new();
    // approve only
    let a = f.funded(1_000, 60);
    f.submit(a, 0);
    f.client.approve_milestone(&a, &0, &f.payer);
    // timeout only
    let b = f.funded(1_000, 60);
    f.submit(b, 0);
    f.set_time(NOW + 61);
    f.client.claim_timeout(&b, &0, &f.freelancer);
    // resolve only
    let c = f.funded(1_000, 60);
    f.submit(c, 0);
    f.client.dispute_milestone(&c, &0, &f.payer);
    f.client.resolve_dispute(&c, &0, &f.arbiter, &3_000);
    // fallback only
    let d = f.funded(1_000, 60);
    f.submit(d, 0);
    f.client.dispute_milestone(&d, &0, &f.payer);
    f.set_time(NOW + 61 + 14 * DAY + 1);
    f.client.claim_dispute_fallback(&d, &0);
    // refund only
    let e = f.create_multi(&[(1_000, f.now() + 100, 60)]);
    f.accept(e);
    f.fund(e);
    f.set_time(f.now() + 101);
    f.client.refund_expired(&e, &0, &f.payer);
    for id in [a, b, c, d, e] {
        assert_eq!(f.escrow(id).status, EscrowStatus::Completed, "escrow {id}");
        f.assert_conservation(id);
    }
    assert_eq!(f.contract_balance(), 0);
}

#[test]
fn m2_accounting_every_path_including_cancels() {
    let f = Fixture::new();
    // Pre-funding cancel: milestones Cancelled, 0/0, no transfer.
    let pre = f.create_multi(&[(10_000, NOW + 10_000, 60), (20_000, NOW + 20_000, 60)]);
    f.accept(pre);
    let payer_b = f.balance(&f.payer);
    f.client.cancel_escrow(&pre, &f.payer);
    assert_eq!(f.balance(&f.payer), payer_b);
    for i in 0..2 {
        let m = f.milestone(pre, i);
        assert_eq!(m.status, MilestoneStatus::Cancelled);
        assert_eq!((m.released_to_freelancer, m.refunded_to_client), (0, 0));
    }
    // Funded cancel after one release: terminal untouched, pending refunded.
    let id = f.create_multi(&[(10_000, NOW + 10_000, 60), (20_000, NOW + 20_000, 60)]);
    f.accept(id);
    f.fund(id);
    f.submit(id, 0);
    f.client.approve_milestone(&id, &0, &f.payer);
    let payer_b = f.balance(&f.payer);
    f.client.cancel_escrow(&id, &f.payer);
    assert_eq!(f.balance(&f.payer), payer_b + 20_000);
    let m0 = f.milestone(id, 0);
    assert_eq!((m0.status, m0.released_to_freelancer, m0.refunded_to_client),
               (MilestoneStatus::Released, 10_000, 0));
    let m1 = f.milestone(id, 1);
    assert_eq!((m1.status, m1.released_to_freelancer, m1.refunded_to_client),
               (MilestoneStatus::Refunded, 0, 20_000));
    f.assert_conservation(id);
}

#[test]
fn m3_bounds_and_exact_boundaries() {
    let f = Fixture::new();
    let try_create = |specs: &[(i128, u64, u64)]| {
        f.client.try_create_escrow(
            &f.payer,
            &f.freelancer,
            &f.arbiter,
            &f.xlm,
            &terms(&f.env),
            &f.inputs(specs),
        )
    };
    // Deadline in past / exactly now / beyond 180 days / decreasing.
    assert_err(try_create(&[(1_000, NOW - 1, 60)]), Error::InvalidDeadline);
    assert_err(try_create(&[(1_000, NOW, 60)]), Error::InvalidDeadline);
    assert_err(
        try_create(&[(1_000, NOW + 180 * DAY + 1, 60)]),
        Error::InvalidDeadline,
    );
    assert_err(
        try_create(&[(1_000, NOW + 20_000, 60), (1_000, NOW + 10_000, 60)]),
        Error::InvalidDeadline,
    );
    // Review window below 60 / above 30 days.
    assert_err(try_create(&[(1_000, NOW + 10_000, 59)]), Error::InvalidReviewWindow);
    assert_err(
        try_create(&[(1_000, NOW + 10_000, 30 * DAY + 1)]),
        Error::InvalidReviewWindow,
    );
    // Amount zero / negative, empty milestone list.
    assert_err(try_create(&[(0, NOW + 10_000, 60)]), Error::InvalidAmount);
    assert_err(try_create(&[(-5, NOW + 10_000, 60)]), Error::InvalidAmount);
    assert_err(try_create(&[]), Error::InvalidAmount);
    // 21 milestones.
    let many: [(i128, u64, u64); 21] = [(1, NOW + 10_000, 60); 21];
    assert_err(try_create(&many), Error::TooManyMilestones);
    // Total above cap i128::MAX/10_000, and checked-add overflow.
    assert_err(
        try_create(&[(i128::MAX / 10_000 + 1, NOW + 10_000, 60)]),
        Error::Overflow,
    );
    assert_err(
        try_create(&[(i128::MAX / 2, NOW + 10_000, 60), (i128::MAX / 2, NOW + 10_000, 60)]),
        Error::Overflow,
    );
    // Exact boundaries are legal: deadline now+180d, review 60 and 30d,
    // equal (non-decreasing) deadlines, 20 milestones.
    assert!(try_create(&[(1_000, NOW + 180 * DAY, 60)]).is_ok());
    assert!(try_create(&[(1_000, NOW + 10_000, 30 * DAY)]).is_ok());
    assert!(try_create(&[(1_000, NOW + 10_000, 60), (1_000, NOW + 10_000, 60)]).is_ok());
    let twenty: [(i128, u64, u64); 20] = [(1, NOW + 10_000, 60); 20];
    assert!(try_create(&twenty).is_ok());
}

#[test]
fn l3_reads_not_found_and_allowlist() {
    let f = Fixture::new();
    assert_eq!(f.client.escrow_count(), 0);
    assert_err(f.client.try_get_escrow(&0), Error::EscrowNotFound);
    assert_err(f.client.try_get_milestone(&0, &0), Error::EscrowNotFound);
    let id = f.create(1_000, 60);
    assert_err(f.client.try_get_milestone(&id, &1), Error::MilestoneNotFound);
    assert_err(f.client.try_get_milestone(&id, &u32::MAX), Error::MilestoneNotFound);
    let (xlm, usdc) = f.client.get_token_allowlist();
    assert_eq!(xlm, f.xlm);
    assert_eq!(usdc, f.usdc);
    assert_eq!(f.client.escrow_count(), 1);
}

#[test]
fn explicit_auth_tree_and_no_auth_failure() {
    // No mock auths: create must fail because client.require_auth is unmet.
    let env = Env::default();
    env.ledger().with_mut(|li| li.timestamp = NOW);
    let admin = Address::generate(&env);
    let xlm = env.register_stellar_asset_contract_v2(admin.clone()).address();
    let usdc = env.register_stellar_asset_contract_v2(admin).address();
    let contract_id = env.register(TitipTuntas, (xlm.clone(), usdc));
    let client = TitipTuntasClient::new(&env, &contract_id);
    let payer = Address::generate(&env);
    let freelancer = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let mut milestones = Vec::new(&env);
    milestones.push_back(MilestoneInput {
        amount: 1_000,
        deadline: NOW + 10_000,
        review_window: 60,
    });
    let args = (
        payer.clone(),
        freelancer.clone(),
        arbiter.clone(),
        xlm.clone(),
        terms(&env),
        milestones.clone(),
    );
    assert!(client
        .try_create_escrow(&payer, &freelancer, &arbiter, &xlm, &terms(&env), &milestones)
        .is_err());
    // Explicit mock auth for exactly the client + create_escrow succeeds.
    env.mock_auths(&[MockAuth {
        address: &payer,
        invoke: &MockAuthInvoke {
            contract: &contract_id,
            fn_name: "create_escrow",
            args: args.into_val(&env),
            sub_invokes: &[],
        },
    }]);
    let id = client.create_escrow(&payer, &freelancer, &arbiter, &xlm, &terms(&env), &milestones);
    assert_eq!(id, 0);
}
