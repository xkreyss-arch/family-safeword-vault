#![no_std]

//! Minimal Soroban skeleton for Stellar Hacks: Full Orbit (testnet only).
//! Deliberately tiny and safe: no token custody, no admin, no external calls.
//! Serves as the deploy/verify smoke test for the toolchain; the real escrow
//! contract will be built on top of this once QC/QA sign off.

use soroban_sdk::{contract, contractimpl, symbol_short, Env, Symbol};

const COUNT: Symbol = symbol_short!("COUNT");

#[contract]
pub struct CounterSkeleton;

#[contractimpl]
impl CounterSkeleton {
    /// Liveness probe: returns the constant 42.
    pub fn hello(_env: Env) -> u32 {
        42
    }

    /// Increment the persistent counter and return the new value.
    pub fn increment(env: Env) -> u32 {
        let mut count: u32 = env.storage().instance().get(&COUNT).unwrap_or(0);
        count += 1;
        env.storage().instance().set(&COUNT, &count);
        env.storage().instance().extend_ttl(50, 100);
        count
    }

    /// Read the current counter value without mutating state.
    pub fn get_count(env: Env) -> u32 {
        env.storage().instance().get(&COUNT).unwrap_or(0)
    }
}
