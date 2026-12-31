//! 交割实验。只使用合约数学、报价窗口和本地状态机。
//! 仓库根目录运行 node docs/tutorial/tests/rust-examples.mjs --delivery
use matchengine_delivery_ledger::{mark::SettlementWindow, math, types::*};
use matchengine_raft::order_book::Fixed;

fn f(s: &str) -> Fixed {
    s.parse().unwrap()
}

#[test]
fn price_difference_before_division_keeps_thirty_more_units() {
    let (n, m, e, p) = (f("1"), f("100"), f("30000"), f("30001"));
    let exact = math::unrealized_pnl(n, e, p, m).unwrap();
    assert_eq!(exact.raw(), 111_107_407_530);
    let twice = (n / e - n / p) * m;
    assert_eq!(exact.raw() - twice.raw(), 30);
    assert_eq!(Some(exact), math::realized_pnl(n, e, p, m));
}

#[test]
fn separate_rounding_and_nonpositive_fee() {
    let (n, m, p) = (f("1"), f("100"), f("60000"));
    let margin = math::initial_margin(n, m, p, 5, &[], 20).unwrap();
    let charge = math::fee_base(n, m, p, f("0.0001")).unwrap();
    assert_eq!(margin, f("0.00033334"));
    assert_eq!(charge, f("0.00000017"));
    let pooled = math::round_up_base(math::notional_base(n, m, p).unwrap() * f("0.2001"));
    assert_eq!(margin + charge - pooled, math::BASE_PRECISION);
    assert_eq!(math::fee_base(n, m, p, f("-0.0001")), Some(Fixed::ZERO));
}

#[test]
fn crossing_the_last_tier_changes_only_the_initial_leverage_cap() {
    let tiers =
        [("0.05", 20), ("0.10", 10), ("0.20", 5)].map(|(limit, leverage)| DeliveryMarginTier {
            max_notional_base: f(limit),
            max_leverage: leverage,
            maintenance_margin_rate: f("0.01"),
            maintenance_amount_base: Fixed::ZERO,
        });
    let (m, p) = (f("100"), f("10000"));
    for (n, im, mm) in [
        ("4", "0.008", "0.0004"),
        ("20", "0.04", "0.002"),
        ("21", "0.021", "0.0021"),
    ] {
        assert_eq!(math::tier_for_notional(f(n), m, p, &tiers), tiers.last());
        assert_eq!(
            math::initial_margin(f(n), m, p, 10, &tiers, 20),
            Some(f(im))
        );
        assert_eq!(math::maintenance_margin(f(n), m, p, &tiers), Some(f(mm)));
    }
    assert_eq!(math::initial_margin(f("20"), m, p, 21, &tiers, 20), None);
}

#[test]
fn window_discards_on_the_next_positive_sample_not_on_read() {
    let mut w = SettlementWindow::new(2_000, 3);
    for (t, p) in [(0, "19000"), (1000, "20000"), (2000, "24000")] {
        w.observe(t, f(p));
    }
    let full = w.view(1, 2_000, vec![]);
    assert!(full.qualifies(3, 2_000));
    assert_eq!(full.average, f("21000"));
    w.observe(3_000, Fixed::ZERO);
    let later = w.view(1, 65_000, vec![]);
    assert_eq!(later.sample_count, 3);
    assert!(later.healthy);
    assert!(!later.qualifies(3, 2_000));
    w.observe(65_000, f("22000"));
    let after = w.view(1, 65_000, vec![]);
    assert_eq!(after.sample_count, 1);
    assert!(!after.healthy);
}

use matchengine_delivery_ledger::{DeliveryState, liquidation};
use matchengine_raft::match_result::EventId;
use matchengine_raft::order_book::{Order, OrderSide as EngineSide};
use std::sync::Arc;

fn series() -> ContractSpec {
    ContractSpec {
        contract_id: 61,
        target: 61,
        symbol_id: 61,
        base_asset: 1,
        quote_asset: 2,
        contract_multiplier: f("100"),
        price_tick: f("1"),
        qty_step: f("1"),
        min_order: f("1"),
        max_order: f("100"),
        max_position: f("1000"),
        max_leverage: 20,
        margin_tiers: vec![DeliveryMarginTier {
            max_notional_base: f("100"),
            max_leverage: 20,
            maintenance_margin_rate: f("0.01"),
            maintenance_amount_base: Fixed::ZERO,
        }],
        maker_fee_rate: f("0.0005"),
        taker_fee_rate: f("0.0005"),
        settlement_fee_rate: f("0.0005"),
        liquidation_fee_rate: Fixed::ZERO,
        price_band_bps: 500,
        insurance_pool: 1,
        max_mark_age_ms: 5000,
        max_mark_deviation_bps: 500,
        expiry_ts: 1_000_000,
        last_trade_ts: 980_000,
        settlement_ts: 1_005_000,
        cutoff_before_expiry_ms: 60_000,
        settlement_window_ms: 30_000,
        min_settlement_samples: 3,
        settlement_sources: vec![],
        delist_after_ms: 10000,
        status: DeliveryContractStatus::Trading,
        contract_type: DeliveryContractType::CurrentQuarter,
        display_alias: "BTCUSD_JUN".into(),
    }
}
fn ok(s: &mut DeliveryState, cmd: DeliveryCommand) -> DeliveryOutcome {
    let r = s.apply(&cmd);
    assert!(r.is_ok(), "{:?}", r.outcome);
    r.outcome
}
fn paired(long_balance: &str) -> DeliveryState {
    let mut s = DeliveryState::default();
    ok(
        &mut s,
        DeliveryCommand::ConfigureContract { spec: series() },
    );
    for (user, order_id, seq, side, engine, amount) in [
        (7, 301, 77, OrderSide::Buy, EngineSide::Buy, long_balance),
        (8, 302, 78, OrderSide::Sell, EngineSide::Sell, "0.05"),
    ] {
        ok(
            &mut s,
            DeliveryCommand::CreditCollateral {
                transfer_id: user.into(),
                user,
                asset: 1,
                amount: f(amount),
            },
        );
        let price = f("20000");
        let volume = f("10");
        let mut engine_order = Order::new(engine, price, volume, 0);
        engine_order.symbol_id = 61;
        ok(
            &mut s,
            DeliveryCommand::PlaceDeliveryIntent {
                order_id,
                client_key: order_id,
                user,
                contract: 61,
                side,
                price,
                volume,
                leverage: 5,
                reduce_only: false,
                hold_id: order_id,
                hold_amount: f("0.010025"),
                engine_order,
            },
        );
        ok(
            &mut s,
            DeliveryCommand::BindDeliveryOrder {
                order_id,
                engine_id: 1,
                engine_sequence: seq,
                cell: 0,
            },
        );
    }
    s.validate().unwrap();
    s
}
fn fill(index: u64, maker: u64, quantity: &str, price: &str) -> DeliveryEvent {
    DeliveryEvent {
        event_id: EventId {
            log_index: index,
            ordinal: 0,
        },
        kind: DeliveryEventKind::Fill,
        order_sequence: 77,
        counterparty_sequence: Some(maker),
        previous_sequence: None,
        side: OrderSide::Buy,
        price: f(price),
        volume: f(quantity),
        notional: Fixed::ZERO,
        taker_fee: Fixed::ZERO,
        maker_fee: Fixed::ZERO,
    }
}
fn page(events: Vec<DeliveryEvent>) -> DeliveryCommand {
    DeliveryCommand::ApplyDeliveryEvents {
        target: 61,
        engine_id: 1,
        events: Arc::new(events),
    }
}
fn positions(balance: &str) -> DeliveryState {
    let mut s = paired(balance);
    ok(&mut s, page(vec![fill(1, 78, "10", "20000")]));
    s.validate().unwrap();
    s
}
fn lock(s: &mut DeliveryState) {
    ok(
        s,
        DeliveryCommand::SetContractStatus {
            contract: 61,
            status: DeliveryContractStatus::ExpiryHalt,
        },
    );
}
fn settle(price: &str, samples: u32) -> DeliveryCommand {
    DeliveryCommand::SettleDeliveryBatch {
        contract: 61,
        epoch: 1,
        settlement_price: f(price),
        settlement_ts: 1_005_000,
        window_start_ms: 975_000,
        window_end_ms: 1_005_000,
        sample_count: samples,
        evidence: "lesson".into(),
        max_positions: 1,
    }
}
#[test]
fn projected_page_rejects_unknown_counterparty_before_the_first_fill() {
    let mut s = paired("0.05");
    let bad = page(vec![fill(1, 78, "4", "20000"), fill(2, 79, "6", "20000")]);
    assert!(!s.apply(&bad).is_ok());
    assert_eq!(s.order(301).unwrap().filled_volume, Fixed::ZERO);
    assert_eq!(s.engine_cursor(61, 1), None);
    let good = page(vec![fill(1, 78, "4", "20000"), fill(2, 78, "6", "20000")]);
    ok(&mut s, good.clone());
    ok(&mut s, good);
    assert_eq!(s.order(301).unwrap().filled_volume, f("10"));
    assert_eq!(s.account_view(7, 1).held, f("0.01"));
    s.validate().unwrap();
}

#[test]
fn long_short_equity_lines_and_partial_quantity() {
    let s = positions("0.05");
    let long = s.position_risk(7, 61, f("16800")).unwrap();
    let short = s.position_risk(8, 61, f("24750")).unwrap();
    assert_eq!(long.liquidation_price, f("16833.333333333333333333"));
    assert_eq!(short.liquidation_price, f("24750"));
    assert!(liquidation::should_liquidate(&long, long.mark));
    assert!(liquidation::should_liquidate(&short, short.mark));
    assert_eq!(
        liquidation::target_volume(&long, &series(), f("1.25"), f("1")),
        f("4")
    );
    assert_eq!(
        liquidation::target_volume(&long, &series(), f("1.25"), f("0.3")),
        f("3")
    );
}

#[test]
fn two_pages_keep_the_price_and_settle_each_user_once() {
    let mut s = positions("0.05");
    lock(&mut s);
    assert!(!s.apply(&settle("25000", 2)).is_ok());
    assert!(s.settlement_view(61).is_none());
    assert!(matches!(
        ok(&mut s, settle("25000", 3)),
        DeliveryOutcome::Settlement {
            remaining: 1,
            done: false,
            ..
        }
    ));
    assert_eq!(s.account_view(7, 1).available, f("0.059955"));
    assert_eq!(s.account_view(8, 1).held, f("0.01"));
    assert!(!s.apply(&settle("25500", 4)).is_ok());
    assert!(matches!(
        ok(&mut s, settle("25000", 4)),
        DeliveryOutcome::Settlement { done: true, .. }
    ));
    assert!(matches!(
        ok(&mut s, settle("25000", 3)),
        DeliveryOutcome::Settlement {
            done: true,
            settled: 0,
            ..
        }
    ));
    assert_eq!(s.settlement_view(61).unwrap().sample_count, 3);
    assert_eq!(s.account_view(8, 1).available, f("0.039955"));
    for id in [7, 8] {
        assert_eq!(s.account_view(id, 1).held, Fixed::ZERO);
    }
    assert_eq!(s.settlement_records_view(61, 10).len(), 2);
    s.validate().unwrap();
}

#[test]
fn delivery_loss_then_fee_then_insurance_and_unpaid_remainder() {
    let mut s = positions("0.010025");
    ok(
        &mut s,
        DeliveryCommand::FundInsurance {
            transfer_id: 900,
            pool: 1,
            asset: 1,
            amount: f("0.001"),
        },
    );
    lock(&mut s);
    ok(&mut s, settle("16000", 3));
    ok(&mut s, settle("16000", 3));
    let row = s
        .settlement_records_view(61, 10)
        .into_iter()
        .find(|r| r.long)
        .unwrap();
    assert_eq!(row.realized_pnl, f("-0.0125"));
    assert_eq!(row.settlement_fee, f("0.00003125"));
    assert_eq!(row.shortfall, f("0.00153125"));
    assert_eq!(s.account_view(7, 1).available, Fixed::ZERO);
    s.validate().unwrap();
}

fn local_posting(index: u64, boundary: u64) -> DeliveryCommand {
    DeliveryCommand::ApplyDeliveryPostings {
        target: 61,
        engine_id: 1,
        cursor: EventId {
            log_index: boundary,
            ordinal: 0,
        },
        postings: vec![DeliveryPosting {
            event_id: EventId {
                log_index: index,
                ordinal: 0,
            },
            kind: DeliveryEventKind::Fill,
            order_sequence: 77,
            counterparty_sequence: Some(78),
            previous_sequence: None,
            side: OrderSide::Buy,
            price: f("20000"),
            volume: f("2"),
            notional: Fixed::ZERO,
            fee: Fixed::ZERO,
            role: PostingRole::Taker,
        }],
    }
}

#[test]
fn a_boundary_ahead_of_the_local_posting_skips_a_later_event() {
    let mut early = paired("0.05");
    ok(&mut early, local_posting(40, 42));
    assert_eq!(early.engine_cursor(61, 1).unwrap().log_index, 42);
    assert!(matches!(
        ok(&mut early, local_posting(41, 42)),
        DeliveryOutcome::PostingsIngested {
            applied: 0,
            skipped: 1,
            ..
        }
    ));
    assert!(!early.posting_applied(61, 41, 0));
    assert_eq!(early.order(301).unwrap().filled_volume, f("2"));
    let mut ordered = paired("0.05");
    ok(&mut ordered, local_posting(40, 40));
    ok(&mut ordered, local_posting(41, 41));
    ok(
        &mut ordered,
        DeliveryCommand::ApplyDeliveryPostings {
            target: 61,
            engine_id: 1,
            cursor: EventId {
                log_index: 42,
                ordinal: 0,
            },
            postings: vec![],
        },
    );
    assert!(ordered.posting_applied(61, 41, 0));
    assert_eq!(ordered.order(301).unwrap().filled_volume, f("4"));
    assert_eq!(ordered.engine_cursor(61, 1), early.engine_cursor(61, 1));
    ordered.validate().unwrap();
    early.validate().unwrap();
}

#[test]
fn bridge_conflict_and_backing_are_two_independent_checks() {
    let mut s = paired("0.05");
    assert!(s.bridge_backed(1));
    assert!(s.bridge_backing(1).is_none());
    assert_eq!(s.bridge_liability(1), f("0.1"));
    let begin = |amount| DeliveryCommand::BeginBridgeTransfer {
        transfer_id: 6101,
        user: 7,
        asset: 1,
        amount,
        direction: BridgeDirection::Deposit,
        now_ms: 1000,
    };
    ok(&mut s, begin(f("0.01")));
    ok(&mut s, begin(f("0.01")));
    assert!(!s.apply(&begin(f("0.02"))).is_ok());
    let advance = |to| DeliveryCommand::AdvanceBridgeTransfer {
        transfer_id: 6101,
        to,
        now_ms: 1001,
    };
    assert!(!s.apply(&advance(BridgeState::Complete)).is_ok());
    ok(&mut s, advance(BridgeState::SpotSourceApplied));
    ok(&mut s, advance(BridgeState::SpotSourceApplied));
    assert_eq!(s.bridge_liability(1), f("0.1"));
    let backing = |spot_escrow| DeliveryCommand::SetBridgeBacking {
        asset: 1,
        spot_escrow,
        liability: f("0.1"),
        reason: "fixture".to_owned(),
        now_ms: 1002,
    };
    ok(&mut s, backing(f("0.099")));
    assert!(!s.bridge_backed(1));
    ok(&mut s, backing(f("0.1")));
    assert!(s.bridge_backed(1));
    s.validate().unwrap();
}

#[test]
fn auction_checks_the_request_and_creates_an_ioc_before_any_fill() {
    let mut s = positions("0.05");
    let risk = s.position_risk(7, 61, f("16800")).unwrap();
    let decision = DeliveryCommand::StartLiquidationAuction {
        decision_id: 2101,
        user: 7,
        contract: 61,
        position_seq: s.order(301).unwrap().updated_seq,
        volume: f("4"),
        mark_epoch: 1,
        mark: risk.mark,
        reason: "health".into(),
        evidence: "fixture".into(),
    };
    let outcome = ok(&mut s, decision.clone());
    let DeliveryOutcome::Liquidation {
        order_id,
        volume,
        bankruptcy_price,
        ..
    } = outcome
    else {
        panic!()
    };
    assert_eq!(volume, f("4"));
    assert_eq!(bankruptcy_price, f("16666.666666666666666666"));
    let auction = s.order(order_id).unwrap();
    assert!(auction.reduce_only);
    assert_eq!(auction.price, f("15960"));
    assert_eq!(auction.side, OrderSide::Sell);
    assert_eq!(
        auction.engine_order.tif,
        matchengine_raft::order_book::TimeInForce::Ioc
    );
    assert!(
        matches!(ok(&mut s,decision),DeliveryOutcome::Liquidation{order_id:again,..} if again==order_id)
    );
    assert_eq!(s.position_risk(7, 61, risk.mark).unwrap().size, f("10"));
    s.validate().unwrap();
}

// C9.3 / C9.5. 以两个月份的手算分录作为独立期望。
// 从公开账本命令开始，模拟引擎给出的部分成交和撤余事实。
fn inverse_design(september: bool) {
    use matchengine_delivery_ledger::state::AccountOwner;
    let (entry, wanted, filled, reserved, used, posted, expiration) = if september {
        ("12500", "15", "12", "0.01503", "0.012024", "0.012", "12000")
    } else {
        ("10000", "12", "8", "0.01503", "0.01002", "0.01", "12500")
    };
    let mut s = DeliveryState::default();
    let mut spec = series();
    spec.contract_multiplier = f("50");
    spec.max_leverage = 4;
    spec.margin_tiers[0].max_leverage = 4;
    if september {
        spec.contract_type = DeliveryContractType::NextQuarter;
        spec.display_alias = "BTCUSD_SEP".into();
    }
    ok(&mut s, DeliveryCommand::ConfigureContract { spec });
    for (user, order_id, seq, side, engine, qty, hold) in [
        (8, 302, 78, OrderSide::Sell, EngineSide::Sell, filled, used),
        (
            7,
            301,
            77,
            OrderSide::Buy,
            EngineSide::Buy,
            wanted,
            reserved,
        ),
    ] {
        ok(
            &mut s,
            DeliveryCommand::CreditCollateral {
                transfer_id: user.into(),
                user,
                asset: 1,
                amount: f("0.04"),
            },
        );
        let mut engine_order = Order::new(engine, f(entry), f(qty), 0);
        engine_order.symbol_id = 61;
        engine_order.owner_id = Some(user);
        ok(
            &mut s,
            DeliveryCommand::PlaceDeliveryIntent {
                order_id,
                client_key: order_id,
                user,
                contract: 61,
                side,
                price: f(entry),
                volume: f(qty),
                leverage: 4,
                reduce_only: false,
                hold_id: order_id,
                hold_amount: f(hold),
                engine_order,
            },
        );
        ok(
            &mut s,
            DeliveryCommand::BindDeliveryOrder {
                order_id,
                engine_id: 1,
                engine_sequence: seq,
                cell: 0,
            },
        );
    }
    assert_eq!(s.available(7, 1), f("0.02497"));
    let ledger = |s: &DeliveryState, owner| {
        s.accounts_page(32)
            .iter()
            .find(|r| r.owner == owner && r.asset == 1)
            .map(|r| r.available)
            .unwrap_or_default()
    };
    for _ in 0..2 {
        ok(&mut s, page(vec![fill(1, 78, filled, entry)]));
        let buyer = s.position_view(7, 61).unwrap().position;
        assert_eq!((buyer.size, buyer.margin), (f(filled), f(posted)));
        assert_eq!(s.position_view(8, 61).unwrap().position.size, -f(filled));
        assert_eq!(
            s.hold_remaining(301),
            Some(f(if september { "0.003006" } else { "0.00501" }))
        );
        assert_eq!(
            ledger(&s, AccountOwner::Fee),
            f(if september { "0.000048" } else { "0.00004" })
        );
        s.validate().unwrap();
    }
    // 停盘以后，普通委托还需引擎确认撤余。此时不准锁价。
    lock(&mut s);
    assert!(!s.apply(&settle(expiration, 3)).is_ok());
    assert!(s.settlement_view(61).is_none());
    let cancel = DeliveryEvent {
        kind: DeliveryEventKind::Cancelled,
        counterparty_sequence: None,
        volume: f(wanted) - f(filled),
        ..fill(2, 78, filled, entry)
    };
    ok(&mut s, page(vec![cancel]));
    for user in [7, 8] {
        assert_eq!(s.held(user, 1), f(posted));
        assert_eq!(
            s.available(user, 1),
            f(if september { "0.027976" } else { "0.02998" })
        );
    }
    let gross = f(if september { "-0.002" } else { "0.008" });
    let cost = f(if september { "0.000025" } else { "0.000016" });
    ok(&mut s, settle(expiration, 3));
    let records = s.settlement_records_view(61, 10);
    assert_eq!(records.len(), 1);
    assert!(records[0].long);
    assert_eq!(
        (records[0].realized_pnl, records[0].settlement_fee),
        (gross, cost)
    );
    assert_eq!(ledger(&s, AccountOwner::Clearing), -gross);
    let mut s = DeliveryState::from_canonical(s.canonical());
    assert!(
        !s.apply(&settle(if september { "12500" } else { "12000" }, 3))
            .is_ok()
    );
    for _ in 0..2 {
        ok(&mut s, settle(expiration, 3));
        assert_eq!(s.settlement_records_view(61, 10).len(), 2);
        let wallets = (s.available(7, 1), s.available(8, 1));
        let expected = if september {
            (f("0.037951"), f("0.041951"))
        } else {
            (f("0.047964"), f("0.031964"))
        };
        assert_eq!(wallets, expected);
        assert_eq!(ledger(&s, AccountOwner::Clearing), Fixed::ZERO);
        assert_eq!(
            wallets.0 + wallets.1 + ledger(&s, AccountOwner::Fee),
            f("0.08")
        );
        s.validate().unwrap();
    }
}
#[test]
fn june_inverse_design() {
    inverse_design(false)
}
#[test]
fn september_inverse_defense() {
    inverse_design(true)
}
