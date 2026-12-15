#!/usr/bin/env bash
# TitipTuntas testnet smoke: 3 accounts (client/freelancer/arbiter).
#
# Prerequisites:
#   - stellar CLI + identities named client/freelancer/arbiter in
#     $STELLAR_CONFIG_DIR (default ~/.config/stellar-hacks), each funded
#     by Friendbot testnet. Secrets never leave that directory.
#   - CONTRACT_ID env var: deployed escrow contract (testnet).
#   - RPC: by default the public testnet RPC via --network testnet.
#     On machines whose egress proxy the CLI cannot use, run
#     scripts/rpc_fwd.py and set RPC_URL=http://127.0.0.1:18080
#     (then the testnet passphrase is passed explicitly).
#
# Flow: escrow 1 (2 milestones) create -> accept -> fund -> submit ->
# approve; milestone 2 submit -> wait 60s demo review window ->
# claim_timeout. Escrow 2: create -> accept -> fund -> submit ->
# dispute -> arbiter resolve 70/30. The 14-day dispute fallback cannot
# be smoked live; it is covered by unit tests (h1_dispute_fallback_*).
set -euo pipefail

: "${CONTRACT_ID:?set CONTRACT_ID to the deployed testnet escrow contract}"
CONFIG_DIR="${STELLAR_CONFIG_DIR:-$HOME/.config/stellar-hacks}"
XLM_SAC="CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"

if [ -n "${RPC_URL:-}" ]; then
  NET=(--rpc-url "$RPC_URL" --network-passphrase "Test SDF Network ; September 2015")
else
  NET=(--network testnet)
fi

addr() { stellar --config-dir "$CONFIG_DIR" keys address "$1"; }
CLIENT="$(addr client)"; FREELANCER="$(addr freelancer)"; ARBITER="$(addr arbiter)"
echo "client=$CLIENT freelancer=$FREELANCER arbiter=$ARBITER contract=$CONTRACT_ID"

invoke() { # invoke <source-identity> <fn> [args...]
  local source="$1"; shift
  stellar --config-dir "$CONFIG_DIR" contract invoke \
    --id "$CONTRACT_ID" --source "$source" "${NET[@]}" -- "$@"
}

NOW="$(date +%s)"
DEADLINE=$((NOW + 86400))
TERMS_HASH="$(printf 'TitipTuntas smoke terms v1' | sha256sum | cut -d' ' -f1)"
PROOF_HASH="$(printf 'TitipTuntas smoke proof v1' | sha256sum | cut -d' ' -f1)"

echo "== allowlist (must equal INTERFACE section 2 constants)"
invoke client get_token_allowlist

echo "== escrow 1: create (1 XLM approve path + 2 XLM timeout path)"
ESCROW1="$(invoke client create_escrow \
  --client "$CLIENT" --freelancer "$FREELANCER" --arbiter "$ARBITER" \
  --token "$XLM_SAC" --terms_hash "$TERMS_HASH" \
  --milestones "[{\"amount\":\"10000000\",\"deadline\":$DEADLINE,\"review_window\":3600},{\"amount\":\"20000000\",\"deadline\":$DEADLINE,\"review_window\":60}]")"
echo "escrow1=$ESCROW1"
invoke freelancer accept_escrow --escrow_id "$ESCROW1" --freelancer "$FREELANCER" --terms_hash "$TERMS_HASH"
invoke client fund_escrow --escrow_id "$ESCROW1" --client "$CLIENT"
invoke freelancer submit_milestone --escrow_id "$ESCROW1" --milestone_idx 0 --freelancer "$FREELANCER" --proof_hash "$PROOF_HASH"
invoke client approve_milestone --escrow_id "$ESCROW1" --milestone_idx 0 --client "$CLIENT"
invoke freelancer submit_milestone --escrow_id "$ESCROW1" --milestone_idx 1 --freelancer "$FREELANCER" --proof_hash "$PROOF_HASH"
echo "waiting 70s for the 60s demo review window..."
sleep 70
invoke freelancer claim_timeout --escrow_id "$ESCROW1" --milestone_idx 1 --freelancer "$FREELANCER"
invoke client get_escrow --escrow_id "$ESCROW1"

echo "== escrow 2: dispute -> arbiter resolve 70/30 (3 XLM)"
ESCROW2="$(invoke client create_escrow \
  --client "$CLIENT" --freelancer "$FREELANCER" --arbiter "$ARBITER" \
  --token "$XLM_SAC" --terms_hash "$TERMS_HASH" \
  --milestones "[{\"amount\":\"30000000\",\"deadline\":$DEADLINE,\"review_window\":3600}]")"
echo "escrow2=$ESCROW2"
invoke freelancer accept_escrow --escrow_id "$ESCROW2" --freelancer "$FREELANCER" --terms_hash "$TERMS_HASH"
invoke client fund_escrow --escrow_id "$ESCROW2" --client "$CLIENT"
invoke freelancer submit_milestone --escrow_id "$ESCROW2" --milestone_idx 0 --freelancer "$FREELANCER" --proof_hash "$PROOF_HASH"
invoke client dispute_milestone --escrow_id "$ESCROW2" --milestone_idx 0 --client "$CLIENT"
invoke arbiter resolve_dispute --escrow_id "$ESCROW2" --milestone_idx 0 --arbiter "$ARBITER" --freelancer_bps 7000
invoke client get_escrow --escrow_id "$ESCROW2"
invoke client get_milestone --escrow_id "$ESCROW2" --milestone_idx 0
invoke client escrow_count
echo "smoke done"
