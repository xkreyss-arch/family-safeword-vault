//! QC fase 2 adversarial probes (Lead QC, independen dari builder).
//! File terpisah: integration test, kontrak produksi TIDAK diubah.
//! Sebagian probe menegaskan perilaku aman; sebagian mendokumentasikan
//! temuan Low/Info (perilaku saat ini diterima apa adanya, diberi komentar
//! FINDING) agar PM/frontend sadar, bukan agar diam-diam dianggap fitur.

use soroban_sdk::testutils::{Address as _, Events as _, Ledger as _, MockAuth, MockAuthInvoke};
use soroban_sdk::{token, Address, BytesN, Env, IntoVal, Vec};
use titiptuntas_escrow::{
    Error, Escrow, EscrowStatus, Milestone, MilestoneInput, MilestoneStatus, TitipTuntas,
    TitipTuntasClient,
};

const NOW: u64 = 2_000_000;
const DAY: u64 = 86_400;

fn terms(env: &Env) -> BytesN<32> {
    BytesN::from_array(env, &[7u8; 32])
}
fn proof(env: &Env) -> BytesN<32> {
    BytesN::from_array(env, &[9u8; 32])
}

struct F {
    env: Env,
    client: TitipTuntasClient<'static>,
    contract_id: Address,
    xlm: Address,
    usdc: Address,
    payer: Address,
    freelancer: Address,
    arbiter: Address,
    stranger: Address,
}

impl F {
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
        F {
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
    fn bal(&self, tok: &Address, who: &Address) -> i128 {
        token::Client::new(&self.env, tok).balance(who)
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
    fn create_tok(&self, tok: &Address, specs: &[(i128, u64, u64)]) -> u64 {
        self.client.create_escrow(
            &self.payer,
            &self.freelancer,
            &self.arbiter,
            tok,
            &terms(&self.env),
            &self.inputs(specs),
        )
    }
    fn create(&self, amount: i128, review: u64) -> u64 {
        self.create_tok(&self.xlm.clone(), &[(amount, self.now() + 100_000, review)])
    }
    fn accept(&self, id: u64) {
        self.client.accept_escrow(&id, &self.freelancer, &terms(&self.env));
    }
    fn fund(&self, id: u64) {
        self.client.fund_escrow(&id, &self.payer);
    }
    fn funded(&self, amount: i128, review: u64) -> u64 {
        let id = self.create(amount, review);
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
    /// Event kontrak ini saja dari invocation terakhir (tanpa event SAC).
    fn own_events(&self) -> std::vec::Vec<String> {
        let ev = self.env.events().all().filter_by_contract(&self.contract_id);
        ev.events().iter().map(|e| format!("{e:?}")).collect()
    }
}

fn assert_err<T, E>(
    result: Result<Result<T, E>, Result<Error, soroban_sdk::InvokeError>>,
    expected: Error,
) {
    match result {
        Err(Ok(actual)) => assert_eq!(actual, expected),
        Err(Err(e)) => panic!("expected {expected:?}, got invoke error {e:?}"),
        Ok(_) => panic!("expected {expected:?}, call succeeded"),
    }
}

/// Drain lintas token: korban USDC terdanai, penyerang XLM tak-terdanai
/// (dan sebaliknya) tidak bisa refund/cancel-ambil saldo korban.
#[test]
fn probe_cross_token_drain_and_isolation() {
    let f = F::new();
    let victim = f.create_tok(&f.usdc.clone(), &[(400_000, NOW + 100_000, 60)]);
    f.accept(victim);
    f.fund(victim);
    let attacker = f.create_tok(&f.xlm.clone(), &[(400_000, NOW + 1_000, 60)]);
    f.accept(attacker); // Accepted, tidak pernah didanai
    f.set_time(NOW + 1_001);
    assert_err(f.client.try_refund_expired(&attacker, &0, &f.payer), Error::NotFunded);
    // Cancel penyerang (pra-dana) sah tapi refunded_total harus 0.
    let (xlm_b, usdc_b) = (f.bal(&f.xlm, &f.payer), f.bal(&f.usdc, &f.payer));
    f.client.cancel_escrow(&attacker, &f.payer);
    assert_eq!(f.bal(&f.xlm, &f.payer), xlm_b);
    assert_eq!(f.bal(&f.usdc, &f.payer), usdc_b);
    assert_eq!(f.bal(&f.usdc, &f.contract_id), 400_000);
    assert_eq!(f.escrow(victim).status, EscrowStatus::Funded);
    // Korban tetap bisa cair normal sesudahnya.
    f.submit(victim, 0);
    f.client.approve_milestone(&victim, &0, &f.payer);
    assert_eq!(f.bal(&f.usdc, &f.freelancer), 400_000);
    assert_eq!(f.bal(&f.usdc, &f.contract_id), 0);
}

/// Cancel terdanai yang terhalang milestone Submitted BELAKANGAN harus
/// atomik: tidak ada refund parsial / perubahan status milestone Pending
/// sebelumnya. Sesudah itu jalur parsial (refund expired + approve)
/// tetap menyelesaikan escrow persis total.
#[test]
fn probe_cancel_blocked_by_later_submitted_is_atomic() {
    let f = F::new();
    let id = f.create_tok(
        &f.xlm.clone(),
        &[(10_000, NOW + 1_000, 60), (20_000, NOW + 100_000, 60)],
    );
    f.accept(id);
    f.fund(id);
    f.submit(id, 1); // out-of-order submit milestone kedua
    let payer_b = f.bal(&f.xlm, &f.payer);
    assert_err(f.client.try_cancel_escrow(&id, &f.payer), Error::InvalidStatus);
    assert_eq!(f.bal(&f.xlm, &f.payer), payer_b);
    assert_eq!(f.milestone(id, 0).status, MilestoneStatus::Pending);
    assert_eq!(f.milestone(id, 0).refunded_to_client, 0);
    assert_eq!(f.escrow(id).status, EscrowStatus::Funded);
    // m0 kedaluwarsa -> refund parsial sah walau m1 Submitted.
    f.set_time(NOW + 1_001);
    f.client.refund_expired(&id, &0, &f.payer);
    assert_eq!(f.bal(&f.xlm, &f.payer), payer_b + 10_000);
    assert_err(f.client.try_cancel_escrow(&id, &f.payer), Error::InvalidStatus);
    f.client.approve_milestone(&id, &1, &f.payer);
    assert_eq!(f.escrow(id).status, EscrowStatus::Completed);
    assert_eq!(f.bal(&f.xlm, &f.contract_id), 0);
}

/// Urutan milestone tidak dipaksa: approve m1 dulu, lalu m0; approve
/// terlambat (jauh sesudah review window + deadline) tetap sah satu kali,
/// dispute/claim sesudahnya error (tidak ada double-release).
#[test]
fn probe_out_of_order_and_very_late_approve() {
    let f = F::new();
    let id = f.create_tok(
        &f.xlm.clone(),
        &[(10_000, NOW + 10_000, 60), (20_000, NOW + 10_000, 60)],
    );
    f.accept(id);
    f.fund(id);
    f.submit(id, 1);
    f.submit(id, 0);
    f.client.approve_milestone(&id, &1, &f.payer);
    assert_eq!(f.escrow(id).status, EscrowStatus::Funded);
    f.set_time(NOW + 10_000_000); // jauh lewat deadline & review window
    assert_err(f.client.try_dispute_milestone(&id, &0, &f.payer), Error::ReviewWindowExpired);
    assert_err(f.client.try_refund_expired(&id, &0, &f.payer), Error::InvalidStatus);
    assert_err(f.client.try_cancel_escrow(&id, &f.payer), Error::InvalidStatus);
    f.client.approve_milestone(&id, &0, &f.payer);
    assert_eq!(f.escrow(id).status, EscrowStatus::Completed);
    assert_eq!(f.bal(&f.xlm, &f.freelancer), 30_000);
    assert_err(f.client.try_claim_timeout(&id, &0, &f.freelancer), Error::InvalidStatus);
}

/// Batas accept/fund tepat di deadline milestone pertama: deadline-1 sah,
/// tepat deadline ditolak; escrow Accepted yang gagal fund tetap bisa
/// di-cancel klien tanpa transfer (jalan keluar, dana tidak terkunci).
#[test]
fn probe_accept_fund_deadline_exact_boundary() {
    let f = F::new();
    let id = f.create_tok(&f.xlm.clone(), &[(10_000, NOW + 500, 60)]);
    f.set_time(NOW + 499);
    f.accept(id);
    f.set_time(NOW + 500);
    assert_err(f.client.try_fund_escrow(&id, &f.payer), Error::InvalidDeadline);
    let payer_b = f.bal(&f.xlm, &f.payer);
    f.client.cancel_escrow(&id, &f.payer);
    assert_eq!(f.bal(&f.xlm, &f.payer), payer_b);
    assert_eq!(f.milestone(id, 0).status, MilestoneStatus::Cancelled);
}

/// Timeline maksimum gabungan: deadline 180 hari, submit tepat deadline,
/// dispute tepat +30 hari, resolve tepat +14 hari sesudah dispute.
#[test]
fn probe_max_timeline_boundaries() {
    let f = F::new();
    let deadline = NOW + 180 * DAY;
    let id = f.create_tok(&f.xlm.clone(), &[(10_000, deadline, 30 * DAY)]);
    f.accept(id);
    f.fund(id);
    f.set_time(deadline);
    f.submit(id, 0);
    f.set_time(deadline + 30 * DAY);
    assert_err(f.client.try_claim_timeout(&id, &0, &f.freelancer), Error::ReviewWindowActive);
    f.client.dispute_milestone(&id, &0, &f.payer);
    f.set_time(deadline + 30 * DAY + 14 * DAY);
    assert_err(f.client.try_claim_dispute_fallback(&id, &0), Error::DisputeWindowActive);
    f.client.resolve_dispute(&id, &0, &f.arbiter, &2_500);
    let m = f.milestone(id, 0);
    assert_eq!((m.released_to_freelancer, m.refunded_to_client), (2_500, 7_500));
    assert_eq!(f.escrow(id).status, EscrowStatus::Completed);
}

/// Nominal 1-3 stroop dan bps ekstrem: split selalu berjumlah persis
/// amount, sisi 0 tidak menghalangi penyelesaian, bps raksasa ditolak.
#[test]
fn probe_tiny_amounts_and_extreme_bps() {
    let f = F::new();
    for (amount, bps) in [(1i128, 5_000u32), (2, 3_333), (3, 9_999), (9_999, 1), (1, 10_000)] {
        let id = f.funded(amount, 60);
        f.submit(id, 0);
        f.client.dispute_milestone(&id, &0, &f.payer);
        f.client.resolve_dispute(&id, &0, &f.arbiter, &bps);
        let m = f.milestone(id, 0);
        assert_eq!(m.released_to_freelancer, amount * bps as i128 / 10_000);
        assert_eq!(m.released_to_freelancer + m.refunded_to_client, amount);
        assert_eq!(f.escrow(id).status, EscrowStatus::Completed);
    }
    // Fallback amount=1: freelancer 0, klien 1 (sisa pembulatan ke klien).
    let id = f.funded(1, 60);
    f.submit(id, 0);
    f.client.dispute_milestone(&id, &0, &f.payer);
    assert_err(
        f.client.try_resolve_dispute(&id, &0, &f.arbiter, &u32::MAX),
        Error::InvalidBps,
    );
    f.set_time(NOW + 14 * DAY + 1);
    f.client.claim_dispute_fallback(&id, &0);
    let m = f.milestone(id, 0);
    assert_eq!((m.released_to_freelancer, m.refunded_to_client), (0, 1));
    assert_eq!(f.bal(&f.xlm, &f.contract_id), 0);
}

/// Total tepat cap i128::MAX/10_000 sah dibuat; fund tanpa saldo cukup
/// gagal atomik (status tetap Accepted, saldo utuh) dan bisa diulang
/// sesudah saldo ditambah — analog trustline/saldo di jaringan nyata.
#[test]
fn probe_total_exactly_cap_and_insufficient_fund_atomic_retry() {
    let f = F::new();
    let cap = i128::MAX / 10_000;
    let big = f.create_tok(&f.xlm.clone(), &[(cap, NOW + 100_000, 60)]);
    assert_eq!(f.escrow(big).total, cap);
    // Cap terbagi 20 milestone juga sah; cap+1 terbagi ditolak.
    let mut specs: std::vec::Vec<(i128, u64, u64)> =
        (0..19).map(|_| (cap / 20, NOW + 100_000, 60)).collect();
    specs.push((cap - 19 * (cap / 20), NOW + 100_000, 60));
    assert!(f
        .client
        .try_create_escrow(&f.payer, &f.freelancer, &f.arbiter, &f.xlm, &terms(&f.env), &f.inputs(&specs))
        .is_ok());
    specs[19].0 += 1;
    assert_err(
        f.client.try_create_escrow(
            &f.payer, &f.freelancer, &f.arbiter, &f.xlm, &terms(&f.env), &f.inputs(&specs),
        ),
        Error::Overflow,
    );

    let id = f.create(2_000_000_000_000, 60); // > saldo payer 1e12
    f.accept(id);
    let payer_b = f.bal(&f.xlm, &f.payer);
    assert!(f.client.try_fund_escrow(&id, &f.payer).is_err());
    assert_eq!(f.escrow(id).status, EscrowStatus::Accepted);
    assert_eq!(f.bal(&f.xlm, &f.payer), payer_b);
    assert_eq!(f.bal(&f.xlm, &f.contract_id), 0);
    token::StellarAssetClient::new(&f.env, &f.xlm).mint(&f.payer, &2_000_000_000_000);
    f.fund(id);
    assert_eq!(f.escrow(id).status, EscrowStatus::Funded);
}

/// Tanpa auth apa pun (mock_auths kosong): fallback + extend_ttl jalan
/// (permissionless sungguhan), approve/claim/cancel gagal dan state utuh.
#[test]
fn probe_no_auth_permissionless_vs_guarded() {
    let f = F::new();
    let disputed = f.funded(10_000, 60);
    f.submit(disputed, 0);
    f.client.dispute_milestone(&disputed, &0, &f.payer);
    let submitted = f.funded(10_000, 60);
    f.submit(submitted, 0);
    f.set_time(NOW + 14 * DAY + 1);
    f.env.mock_auths(&[]); // cabut semua mock auth
    assert!(f.client.try_approve_milestone(&submitted, &0, &f.payer).is_err());
    assert!(f.client.try_claim_timeout(&submitted, &0, &f.freelancer).is_err());
    assert!(f.client.try_cancel_escrow(&submitted, &f.payer).is_err());
    assert_eq!(f.milestone(submitted, 0).status, MilestoneStatus::Submitted);
    assert_eq!(f.bal(&f.xlm, &f.contract_id), 20_000);
    f.client.extend_escrow_ttl(&disputed);
    f.client.claim_dispute_fallback(&disputed, &0);
    assert_eq!(f.escrow(disputed).status, EscrowStatus::Completed);
    assert_eq!(f.bal(&f.xlm, &f.freelancer), 5_000);
    assert_eq!(f.bal(&f.xlm, &f.stranger), 0);
}

/// Event per invocation: approve terakhir = MilestoneReleased +
/// EscrowCompleted (2), cancel terdanai = EscrowCancelled saja (1, tanpa
/// MilestoneRefunded/EscrowCompleted), extend_ttl = 0, fallback terakhir
/// = DisputeResolved + EscrowCompleted (2). Frontend tidak boleh
/// mengandalkan event yang tidak ada.
#[test]
fn probe_event_counts_per_invocation() {
    let f = F::new();
    let a = f.funded(10_000, 60);
    f.submit(a, 0);
    f.client.approve_milestone(&a, &0, &f.payer);
    let ev = f.own_events();
    assert_eq!(ev.len(), 2, "{ev:?}");
    assert!(ev[0].contains("MilestoneReleased"), "{}", ev[0]);
    assert!(ev[1].contains("EscrowCompleted"), "{}", ev[1]);

    let b = f.create_tok(&f.xlm.clone(), &[(10_000, NOW + 10_000, 60), (5_000, NOW + 20_000, 60)]);
    f.accept(b);
    f.fund(b);
    f.client.cancel_escrow(&b, &f.payer);
    let ev = f.own_events();
    assert_eq!(ev.len(), 1, "{ev:?}");
    assert!(ev[0].contains("EscrowCancelled"), "{}", ev[0]);

    f.client.extend_escrow_ttl(&b);
    assert_eq!(f.own_events().len(), 0);

    let c = f.funded(10_000, 60);
    f.submit(c, 0);
    f.client.dispute_milestone(&c, &0, &f.payer);
    f.set_time(NOW + 14 * DAY + 1);
    f.client.claim_dispute_fallback(&c, &0);
    let ev = f.own_events();
    assert_eq!(ev.len(), 2, "{ev:?}");
    assert!(ev[0].contains("DisputeResolved"), "{}", ev[0]);
    assert!(ev[1].contains("EscrowCompleted"), "{}", ev[1]);
}

/// ID/indeks tak-ada di semua mutator: error berkode, bukan panic,
/// dan tidak mengubah saldo/state escrow sah.
#[test]
fn probe_invalid_ids_all_mutators() {
    let f = F::new();
    let id = f.funded(10_000, 60);
    let bad = 999u64;
    assert_err(f.client.try_accept_escrow(&bad, &f.freelancer, &terms(&f.env)), Error::EscrowNotFound);
    assert_err(f.client.try_fund_escrow(&bad, &f.payer), Error::EscrowNotFound);
    assert_err(f.client.try_cancel_escrow(&bad, &f.payer), Error::EscrowNotFound);
    assert_err(f.client.try_extend_escrow_ttl(&bad), Error::EscrowNotFound);
    assert_err(
        f.client.try_submit_milestone(&bad, &0, &f.freelancer, &proof(&f.env)),
        Error::EscrowNotFound,
    );
    assert_err(f.client.try_claim_dispute_fallback(&bad, &0), Error::EscrowNotFound);
    // Indeks di luar jangkauan pada escrow Funded sah.
    assert_err(
        f.client.try_submit_milestone(&id, &1, &f.freelancer, &proof(&f.env)),
        Error::MilestoneNotFound,
    );
    assert_err(f.client.try_approve_milestone(&id, &u32::MAX, &f.payer), Error::MilestoneNotFound);
    assert_err(f.client.try_claim_dispute_fallback(&id, &7), Error::MilestoneNotFound);
    assert_eq!(f.bal(&f.xlm, &f.contract_id), 10_000);
    assert_eq!(f.milestone(id, 0).status, MilestoneStatus::Pending);
}

/// Sengketa satu milestone tidak mengunci milestone lain: refund expired
/// milestone Pending lain sah, cancel tetap terlarang, resolve menutup.
#[test]
fn probe_dispute_does_not_lock_other_milestones() {
    let f = F::new();
    let id = f.create_tok(
        &f.xlm.clone(),
        &[(10_000, NOW + 1_000, 60), (20_000, NOW + 2_000, 60)],
    );
    f.accept(id);
    f.fund(id);
    f.submit(id, 0);
    f.client.dispute_milestone(&id, &0, &f.payer);
    f.set_time(NOW + 2_001);
    f.client.refund_expired(&id, &1, &f.payer);
    assert_err(f.client.try_cancel_escrow(&id, &f.payer), Error::InvalidStatus);
    f.client.resolve_dispute(&id, &0, &f.arbiter, &10_000);
    assert_eq!(f.escrow(id).status, EscrowStatus::Completed);
    assert_eq!(f.bal(&f.xlm, &f.contract_id), 0);
    assert_eq!(f.bal(&f.xlm, &f.freelancer), 10_000);
}

/// Saldo penerima mendekati i128::MAX: transfer release gagal atomik,
/// milestone tetap Submitted dan dana utuh di kontrak (bukan hilang /
/// terhitung cair). Sesudah penerima mengosongkan saldo, approve ulang sah.
#[test]
fn probe_recipient_balance_overflow_atomic() {
    let f = F::new();
    let id = f.funded(10_000, 60);
    f.submit(id, 0);
    token::StellarAssetClient::new(&f.env, &f.xlm)
        .mint(&f.freelancer, &(i128::MAX - 5_000));
    assert!(f.client.try_approve_milestone(&id, &0, &f.payer).is_err());
    assert_eq!(f.milestone(id, 0).status, MilestoneStatus::Submitted);
    assert_eq!(f.milestone(id, 0).released_to_freelancer, 0);
    assert_eq!(f.bal(&f.xlm, &f.contract_id), 10_000);
    token::Client::new(&f.env, &f.xlm).transfer(&f.freelancer, &f.stranger, &(i128::MAX - 5_000));
    f.client.approve_milestone(&id, &0, &f.payer);
    assert_eq!(f.bal(&f.xlm, &f.freelancer), 10_000);
    assert_eq!(f.escrow(id).status, EscrowStatus::Completed);
}

/// FINDING Low/Info (perilaku saat ini, bukan drain): transfer token
/// langsung ke alamat kontrak di luar fund_escrow menjadi surplus yang
/// tidak bisa ditarik siapa pun (tidak ada withdraw/admin by design).
/// Escrow sah tetap menyelesaikan persis kewajibannya.
#[test]
fn probe_direct_donation_surplus_stuck() {
    let f = F::new();
    token::Client::new(&f.env, &f.xlm).transfer(&f.payer, &f.contract_id, &777);
    let id = f.funded(10_000, 60);
    f.submit(id, 0);
    f.client.approve_milestone(&id, &0, &f.payer);
    assert_eq!(f.escrow(id).status, EscrowStatus::Completed);
    assert_eq!(f.bal(&f.xlm, &f.contract_id), 777); // surplus terkunci selamanya
}

/// FINDING Low (validasi frontend): kontrak menerima terms_hash nol,
/// proof_hash nol, dan pihak = alamat kontrak/token itu sendiri saat
/// create. Di jaringan nyata accept/fund pihak-kontrak tidak bisa
/// di-auth eksternal sehingga dana tidak bergerak, tapi UI wajib
/// menolaknya agar link tidak menyesatkan. Arbiter = kontrak tertolong
/// fallback 50/50.
#[test]
fn probe_zero_hash_and_contract_party_accepted_at_create() {
    let f = F::new();
    let zero = BytesN::from_array(&f.env, &[0u8; 32]);
    let id = f.client.create_escrow(
        &f.payer,
        &f.freelancer,
        &f.arbiter,
        &f.xlm,
        &zero,
        &f.inputs(&[(1_000, NOW + 10_000, 60)]),
    );
    f.client.accept_escrow(&id, &f.freelancer, &zero);
    f.fund(id);
    f.client.submit_milestone(&id, &0, &f.freelancer, &zero);
    assert_eq!(f.milestone(id, 0).proof_hash, Some(zero));

    for (free, arb) in [
        (f.contract_id.clone(), f.arbiter.clone()),
        (f.freelancer.clone(), f.contract_id.clone()),
        (f.xlm.clone(), f.arbiter.clone()),
    ] {
        assert!(f
            .client
            .try_create_escrow(
                &f.payer, &free, &arb, &f.xlm, &terms(&f.env),
                &f.inputs(&[(1_000, NOW + 10_000, 60)]),
            )
            .is_ok());
    }
}

/// FINDING Info (deploy): constructor menerima alamat token yang sama
/// untuk kedua slot allowlist. Frontend yang membandingkan pasangan
/// persis konstanta INTERFACE §2 akan menolak deploy seperti ini.
#[test]
fn probe_constructor_duplicate_allowlist_slot() {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|li| li.timestamp = NOW);
    let admin = Address::generate(&env);
    let tok = env.register_stellar_asset_contract_v2(admin).address();
    let cid = env.register(TitipTuntas, (tok.clone(), tok.clone()));
    let client = TitipTuntasClient::new(&env, &cid);
    assert_eq!(client.get_token_allowlist(), (tok.clone(), tok));
}

/// extend_escrow_ttl atas escrow terminal (Completed/Cancelled) sah dan
/// tidak mengubah state/saldo — satu-satunya mutator pasca-terminal.
#[test]
fn probe_extend_ttl_terminal_escrows() {
    let f = F::new();
    let done = f.funded(10_000, 60);
    f.submit(done, 0);
    f.client.approve_milestone(&done, &0, &f.payer);
    let cancelled = f.create(5_000, 60);
    f.client.cancel_escrow(&cancelled, &f.payer);
    let (e1, e2, bal) = (f.escrow(done), f.escrow(cancelled), f.bal(&f.xlm, &f.contract_id));
    f.client.extend_escrow_ttl(&done);
    f.client.extend_escrow_ttl(&cancelled);
    assert_eq!(f.escrow(done), e1);
    assert_eq!(f.escrow(cancelled), e2);
    assert_eq!(f.bal(&f.xlm, &f.contract_id), bal);
    // Allowlist tidak berubah oleh operasi apa pun.
    assert_eq!(f.client.get_token_allowlist(), (f.xlm.clone(), f.usdc.clone()));
}

/// Split dua sisi atomik: transfer ke freelancer gagal (overflow saldo)
/// => klien TIDAK ikut terbayar, status tetap Disputed, akuntansi 0/0.
/// Analog trustline USDC salah satu pihak di jaringan nyata.
#[test]
fn probe_split_atomic_when_one_side_fails() {
    let f = F::new();
    let id = f.funded(10_000, 60);
    f.submit(id, 0);
    f.client.dispute_milestone(&id, &0, &f.payer);
    token::StellarAssetClient::new(&f.env, &f.xlm).mint(&f.freelancer, &(i128::MAX - 1_000));
    let payer_b = f.bal(&f.xlm, &f.payer);
    assert!(f.client.try_resolve_dispute(&id, &0, &f.arbiter, &5_000).is_err());
    assert_eq!(f.bal(&f.xlm, &f.payer), payer_b);
    assert_eq!(f.bal(&f.xlm, &f.contract_id), 10_000);
    let m = f.milestone(id, 0);
    assert_eq!(m.status, MilestoneStatus::Disputed);
    assert_eq!((m.released_to_freelancer, m.refunded_to_client), (0, 0));
}

/// Auth tree eksplisit (yang harus ditandatangani wallet frontend):
/// fund = auth klien atas fund_escrow + sub-invoke transfer SAC;
/// approve = auth klien saja (transfer keluar dari kontrak, tanpa auth
/// freelancer). Auth klien tanpa sub-invoke transfer harus gagal fund.
#[test]
fn probe_explicit_auth_fund_subinvoke_and_approve() {
    let f = F::new();
    let id = f.create(10_000, 60);
    f.accept(id);
    // Auth fund tanpa sub-invoke transfer: gagal, status tetap Accepted.
    f.env.mock_auths(&[MockAuth {
        address: &f.payer,
        invoke: &MockAuthInvoke {
            contract: &f.contract_id,
            fn_name: "fund_escrow",
            args: (id, f.payer.clone()).into_val(&f.env),
            sub_invokes: &[],
        },
    }]);
    assert!(f.client.try_fund_escrow(&id, &f.payer).is_err());
    assert_eq!(f.escrow(id).status, EscrowStatus::Accepted);
    // Auth lengkap dengan sub-invoke transfer: berhasil.
    f.env.mock_auths(&[MockAuth {
        address: &f.payer,
        invoke: &MockAuthInvoke {
            contract: &f.contract_id,
            fn_name: "fund_escrow",
            args: (id, f.payer.clone()).into_val(&f.env),
            sub_invokes: &[MockAuthInvoke {
                contract: &f.xlm,
                fn_name: "transfer",
                args: (f.payer.clone(), f.contract_id.clone(), 10_000i128).into_val(&f.env),
                sub_invokes: &[],
            }],
        },
    }]);
    f.fund(id);
    assert_eq!(f.escrow(id).status, EscrowStatus::Funded);
    // Submit dengan mock_all lagi, lalu approve hanya auth klien.
    f.env.mock_all_auths();
    f.submit(id, 0);
    f.env.mock_auths(&[MockAuth {
        address: &f.payer,
        invoke: &MockAuthInvoke {
            contract: &f.contract_id,
            fn_name: "approve_milestone",
            args: (id, 0u32, f.payer.clone()).into_val(&f.env),
            sub_invokes: &[],
        },
    }]);
    f.client.approve_milestone(&id, &0, &f.payer);
    assert_eq!(f.bal(&f.xlm, &f.freelancer), 10_000);
    assert_eq!(f.escrow(id).status, EscrowStatus::Completed);
}
