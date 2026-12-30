//! Course exercises linked against the repository's library by rust-examples.mjs.
//! No network, disk snapshot, wall clock, or production accounts.
use matchengine_perp_ledger::types::{FundingNotional, InstrumentSpec, MarginTier, PerpErrorCode};
use matchengine_perp_ledger::{PerpCommand, PerpOutcome, PerpState};
use matchengine_raft::order_book::Fixed;

fn units(n: i128) -> Fixed {
    Fixed::from_units(n)
}
fn lesson_spec() -> InstrumentSpec {
    InstrumentSpec {
        instrument_id: 1,
        target: 1,
        symbol_id: 1,
        base_asset: 1,
        quote_asset: 2,
        settlement_asset: 2,
        price_tick: units(1),
        qty_step: units(1),
        max_leverage: 20,
        margin_tiers: vec![MarginTier {
            max_notional: units(1_000_000),
            max_leverage: 20,
            maintenance_margin_rate: units(1) / units(100),
        }],
        funding_interval_ms: 8 * 60 * 60 * 1_000,
        funding_notional: FundingNotional::Mark,
        funding_rate_cap: units(1) / units(100),
        interest_rate: units(0),
        liquidation_fee_rate: units(0),
        maker_fee_rate: units(0),
        taker_fee_rate: units(0),
        max_position: units(1_000),
        max_order: units(1_000),
        price_band_bps: 500,
        insurance_pool: 1,
        max_mark_age_ms: 5_000,
        max_mark_deviation_bps: 500,
    }
}

#[test]
fn p1_multiple_covering_tiers() {
    let mut spec = lesson_spec();
    spec.margin_tiers = vec![
        MarginTier {
            max_notional: units(500),
            max_leverage: 10,
            maintenance_margin_rate: units(1) / units(100),
        },
        MarginTier {
            max_notional: units(2_000),
            max_leverage: 5,
            maintenance_margin_rate: units(2) / units(100),
        },
    ];
    for _ in 0..2 {
        assert_eq!(spec.initial_margin(units(300), 10), Some(units(60)));
        assert_eq!(
            spec.maintenance_margin_rate(units(500)),
            units(2) / units(100)
        );
        assert_eq!(spec.maintenance_margin_rate(units(2_001)), units(0));
        assert_eq!(
            spec.initial_margin(units(2_001), 10),
            Some(units(2_001) / units(10))
        );
        spec.margin_tiers.reverse();
    }
}

#[test]
fn p5_interrupted_epoch_must_resume_before_the_next_one() {
    let mut state = PerpState::default();
    assert!(
        state
            .apply(&PerpCommand::ConfigureInstrument {
                spec: lesson_spec()
            })
            .is_ok()
    );
    let begin = |n| PerpCommand::BeginFundingSweep {
        instrument: 1,
        funding_epoch: n,
        funding_index: units(n as i128),
        timestamp_ms: n,
    };
    assert!(state.apply(&begin(1)).is_ok());
    // Crash immediately after Begin, then restore the canonical state into a fresh machine.
    let mut restored = PerpState::from_canonical(state.canonical());
    let epoch = restored.funding_view(1).unwrap().epoch;
    assert_eq!(epoch, 1);
    let pending = restored.funding_sweep_view(1, epoch).unwrap();
    assert!(!pending.done);
    assert_eq!(pending.last_chunk, 0);
    assert!(restored.funding_sweep_view(1, epoch + 1).is_none());
    assert!(matches!(
        restored.apply(&begin(epoch + 1)).outcome,
        PerpOutcome::Rejected {
            code: PerpErrorCode::StaleFunding
        }
    ));
    // Supply the original epoch and its persisted index. There are zero live positions in this fixture.
    let next = PerpCommand::SettleFundingChunk {
        instrument: 1,
        funding_epoch: epoch,
        chunk_id: pending.last_chunk + 1,
        funding_index: pending.index,
        max_positions: 2,
    };
    assert!(restored.apply(&next).is_ok());
    assert!(restored.funding_sweep_view(1, epoch).unwrap().done);
    assert!(
        restored
            .apply(&PerpCommand::EndFundingSweep {
                instrument: 1,
                funding_epoch: epoch
            })
            .is_ok()
    );
    assert!(restored.apply(&begin(epoch + 1)).is_ok());
    restored.validate().unwrap();
}

use matchengine_perp_ledger::types::{OrderSide, PerpEvent, PerpEventKind};
use matchengine_raft::match_result::EventId;
use matchengine_raft::order_book::{Order, OrderSide as BookSide};

fn accepted(state: &mut PerpState, command: PerpCommand) {
    let reply = state.apply(&command);
    assert!(reply.is_ok(), "{command:?} -> {reply:?}");
}
fn funded(spec: InstrumentSpec) -> PerpState {
    let mut state = PerpState::default();
    accepted(&mut state, PerpCommand::ConfigureInstrument { spec });
    for user in [7, 8, 9] {
        accepted(
            &mut state,
            PerpCommand::CreditCollateral {
                transfer_id: u128::from(user),
                user,
                asset: 2,
                amount: units(500),
            },
        );
    }
    state
}
// Tiny fixtures use one order per trader. The trader id also serves as the
// sequence only in this test; it has no such meaning on a real engine.
fn ticket(user: u64, price: i128, qty: i128, leverage: u32, hold_amount: Fixed) -> PerpCommand {
    let order_id = u128::from(user);
    let price = units(price);
    let volume = units(qty);
    let (side, book_side) = if user == 7 {
        (OrderSide::Buy, BookSide::Buy)
    } else {
        (OrderSide::Sell, BookSide::Sell)
    };
    let mut engine_order = Order::new(book_side, price, volume, 0);
    engine_order.symbol_id = 1;
    PerpCommand::PlacePerpIntent {
        order_id,
        client_key: order_id,
        user,
        instrument: 1,
        side,
        price,
        volume,
        leverage,
        reduce_only: false,
        hold_id: order_id + 100,
        hold_amount,
        engine_order,
    }
}
fn bind(state: &mut PerpState, user: u64) {
    accepted(
        state,
        PerpCommand::BindPerpOrder {
            order_id: u128::from(user),
            engine_id: 1,
            engine_sequence: user,
            cell: 0,
        },
    )
}
fn execution(index: u64, maker: u64, price: i128, volume: i128) -> PerpEvent {
    PerpEvent {
        event_id: EventId {
            log_index: index,
            ordinal: 0,
        },
        kind: PerpEventKind::Fill,
        order_sequence: 7,
        counterparty_sequence: Some(maker),
        previous_sequence: None,
        side: OrderSide::Buy,
        price: units(price),
        volume: units(volume),
        notional: units(price * volume),
        taker_fee: Fixed::ZERO,
        maker_fee: Fixed::ZERO,
    }
}
fn page(events: Vec<PerpEvent>) -> PerpCommand {
    PerpCommand::ApplyPerpEvents {
        target: 1,
        engine_id: 1,
        events: std::sync::Arc::new(events),
    }
}
#[test]
fn r3_margin_at_reservation_and_fill_observed_at_this_revision() {
    let mut spec = lesson_spec();
    spec.margin_tiers[0].max_leverage = 5;
    let required = spec.initial_margin(units(300), 10).unwrap();
    assert_eq!(required, units(60));
    let mut state = funded(spec);
    assert!(matches!(
        state.apply(&ticket(7, 100, 3, 10, units(30))).outcome,
        PerpOutcome::Rejected {
            code: PerpErrorCode::InsufficientCollateral
        }
    ));
    for user in [7, 8] {
        accepted(&mut state, ticket(user, 100, 3, 10, required));
        bind(&mut state, user);
        assert_eq!(state.held(user, 2), units(60));
    }
    accepted(&mut state, page(vec![execution(1, 8, 100, 3)]));
    // A characterization, not a recommended margin policy.
    for user in [7, 8] {
        let position = state.position_view(user, 1).unwrap().position;
        println!(
            "R3 user {user}: hold {required}, position margin {}",
            position.margin
        );
        assert_eq!(position.margin, units(30));
        assert_eq!(state.held(user, 2), units(30));
        assert_eq!(state.available(user, 2), units(470));
    }
    state.validate().unwrap();
}

#[test]
fn f1_and_d1_perp_margin_and_replay() {
    for (a, b, q, total) in [(99, 102, 3, 300), (48, 51, 4, 147)] {
        let mut state = funded(lesson_spec());
        for (u, p, v) in [(7, b, q), (8, a, 2), (9, b, 1)] {
            accepted(&mut state, ticket(u, p, v, 5, units(p * v) / units(5)));
            bind(&mut state, u);
        }
        let fills = vec![execution(1, 8, a, 2), execution(2, 9, b, 1)];
        accepted(&mut state, page(fills.clone()));
        let value = units(total) / units(5);
        let position = state.position_view(7, 1).unwrap().position;
        assert_eq!(position.size, units(3));
        assert_eq!(position.entry_price, units(total / 3));
        assert_eq!(position.margin, value);
        assert_eq!(state.instrument_risk(1).unwrap().open_interest, units(6));
        if q == 4 {
            assert_eq!(state.available(7, 2), units(500) - units(b * q) / units(5));
            accepted(&mut state, PerpCommand::CancelPerpOrder { order_id: 7 });
        }
        accepted(&mut state, page(fills));
        assert_eq!(state.available(7, 2), units(500) - value);
        assert_eq!(state.held(7, 2), value);
        assert_eq!(state.position_view(7, 1).unwrap().position.size, units(3));
        state.validate().unwrap();
    }
}

// Synthetic event with a fee supplied by the caller. Test the ordering of
// accounting operations, independently from the engine fee-rate policy.
#[test]
fn r3_fee_precedes_margin_when_the_seller_has_no_available_cash() {
    for fee in [0, 1] {
        let mut state = funded(lesson_spec());
        accepted(&mut state, ticket(7, 110, 50, 20, units(275)));
        accepted(&mut state, ticket(8, 100, 50, 10, units(500)));
        bind(&mut state, 7);
        bind(&mut state, 8);
        let mut event = execution(1, 8, 110, 50);
        event.side = OrderSide::Sell;
        event.order_sequence = 8;
        event.counterparty_sequence = Some(7);
        event.taker_fee = units(fee);
        accepted(&mut state, page(vec![event]));
        let sold = state.position_view(8, 1).unwrap().position;
        assert_eq!(sold.size, units(-50));
        assert_eq!(sold.entry_price, units(110));
        assert_eq!(sold.margin, units(500 - fee));
        assert_eq!(state.held(8, 2), sold.margin);
        assert_eq!(state.available(8, 2), units(0));
        state.validate().unwrap();
    }
}

#[cfg(course_worker)]
#[path = "worker_examples.rs"]
mod worker_examples;

#[test]
fn r3_two_users_updated_on_the_same_page_share_the_decision_inputs() {
    use matchengine_perp_ledger::liquidation::liquidation_decision_id;
    let mut state = funded(lesson_spec());
    for (u, q) in [(7, 2), (8, 1), (9, 1)] {
        accepted(&mut state, ticket(u, 100, q, 10, units(10 * q)));
        bind(&mut state, u);
    }
    // Both short positions are opened by the very same ledger command.
    accepted(
        &mut state,
        page(vec![execution(1, 8, 100, 1), execution(2, 9, 100, 1)]),
    );
    let a = state.position_view(8, 1).unwrap().position.updated_seq;
    let b = state.position_view(9, 1).unwrap().position.updated_seq;
    assert_eq!(a, b);
    let mark = units(111);
    assert_eq!(state.liquidation_candidates(1, mark, 10).len(), 2);
    let request = |user, position_seq, mark_epoch| PerpCommand::StartLiquidationAuction {
        decision_id: liquidation_decision_id(1, position_seq, mark_epoch),
        user,
        instrument: 1,
        position_seq,
        volume: units(1),
        mark_epoch,
        mark,
        reason: "course".into(),
        evidence: "same batch".into(),
    };
    accepted(&mut state, request(8, a, 1));
    accepted(&mut state, request(8, a, 1));
    assert!(matches!(
        state.apply(&request(9, b, 1)).outcome,
        PerpOutcome::Rejected {
            code: PerpErrorCode::DecisionConflict
        }
    ));
    // Another observation (same price, different epoch) is an independent decision.
    accepted(&mut state, request(9, b, 2));
    state.validate().unwrap();
}

// One order in each direction is already enough to expose double-counting of
// margin; we also assert the two different intermediate states from the replay.
#[test]
fn f1_and_d1_perp_first_fill_and_remaining_hold() {
    for (a, b, q, available_tenths, initial_tenths) in
        [(99, 102, 3, 4388, 612), (48, 51, 4, 4592, 408)]
    {
        let mut s = funded(lesson_spec());
        for (u, p, v) in [(7, b, q), (8, a, 2), (9, b, 1)] {
            accepted(&mut s, ticket(u, p, v, 5, units(p * v) / units(5)));
            bind(&mut s, u);
        }
        assert_eq!(s.available(7, 2), units(available_tenths) / units(10));
        assert_eq!(
            s.hold_remaining(107),
            Some(units(initial_tenths) / units(10))
        );
        accepted(&mut s, page(vec![execution(1, 8, a, 2)]));
        assert_eq!(s.hold_remaining(107), Some(units(216) / units(10)));
        assert_eq!(
            s.position_view(7, 1).unwrap().position.margin,
            units(a * 2) / units(5)
        );
        assert_eq!(s.available(7, 2), units(available_tenths) / units(10));
        s.validate().unwrap();
    }
}

#[test]
fn d1_funding_then_actual_ioc_at_38_and_insurance() {
    use matchengine_raft::match_result::MatchEvent;
    use matchengine_raft::order_book::{OrderBook, SymbolConfig, TimeInForce};
    let tenth = |n| units(n) / units(10);
    let mut s = funded(lesson_spec());
    accepted(
        &mut s,
        PerpCommand::FundInsurance {
            transfer_id: 100,
            pool: 1,
            asset: 2,
            amount: units(20),
        },
    );
    for (u, p, q) in [(7, 51, 4), (8, 48, 2), (9, 51, 1)] {
        accepted(&mut s, ticket(u, p, q, 5, units(p * q) / units(5)));
        bind(&mut s, u);
    }
    accepted(
        &mut s,
        page(vec![execution(1, 8, 48, 2), execution(2, 9, 51, 1)]),
    );
    assert_eq!(s.hold_remaining(107), Some(tenth(114)));
    accepted(&mut s, PerpCommand::CancelPerpOrder { order_id: 7 });
    assert_eq!(s.available(7, 2), tenth(4706));
    assert_eq!(s.held(7, 2), tenth(294));

    let index = tenth(1);
    accepted(
        &mut s,
        PerpCommand::BeginFundingSweep {
            instrument: 1,
            funding_epoch: 1,
            funding_index: index,
            timestamp_ms: 1,
        },
    );
    accepted(
        &mut s,
        PerpCommand::SettleFundingChunk {
            instrument: 1,
            funding_epoch: 1,
            funding_index: index,
            chunk_id: 1,
            max_positions: 12,
        },
    );
    accepted(
        &mut s,
        PerpCommand::EndFundingSweep {
            instrument: 1,
            funding_epoch: 1,
        },
    );
    assert_eq!(s.held(7, 2), tenth(291));
    assert_eq!(s.held(8, 2) + s.held(9, 2), tenth(297));
    for (mark, equity, maintenance) in [
        (40, tenth(21), tenth(12)),
        (39, tenth(-9), units(117) / units(100)),
    ] {
        let r = s.position_risk(7, 1, units(mark)).unwrap();
        assert_eq!(r.equity, equity);
        assert_eq!(r.maintenance_margin, maintenance);
        assert_eq!(
            s.liquidation_candidates(1, units(mark), 10).len(),
            usize::from(mark == 39)
        );
    }

    // An independent buyer posts a real bid at 38. No ADL auction in this fixture.
    accepted(
        &mut s,
        PerpCommand::CreditCollateral {
            transfer_id: 10,
            user: 10,
            asset: 2,
            amount: units(500),
        },
    );
    let mut bid = ticket(10, 38, 3, 5, tenth(228));
    if let PerpCommand::PlacePerpIntent {
        side, engine_order, ..
    } = &mut bid
    {
        *side = OrderSide::Buy;
        engine_order.side = BookSide::Buy;
    }
    accepted(&mut s, bid);
    let seq = s.position_view(7, 1).unwrap().position.updated_seq;
    let liquidation = s.apply(&PerpCommand::StartLiquidation {
        decision_id: 50,
        user: 7,
        instrument: 1,
        position_seq: seq,
        volume: units(3),
        mark_epoch: 2,
        mark: units(39),
        reason: "course".into(),
        evidence: "Y".into(),
    });
    let order_id = match liquidation.outcome {
        PerpOutcome::Liquidation {
            order_id,
            bankruptcy_price,
            ..
        } => {
            assert_eq!(bankruptcy_price, tenth(393));
            order_id
        }
        other => panic!("{other:?}"),
    };
    let mut ask = s.order(order_id).unwrap().engine_order;
    assert_eq!(ask.tif, TimeInForce::Ioc);
    assert_eq!(ask.price, units(37));

    let mut book = OrderBook::new();
    let symbol = SymbolConfig::new(1, 2, 4).unwrap();
    let mut buyer = s.order(10).unwrap().engine_order;
    assert_eq!(
        book.execute_order_with_symbol(&mut buyer, &symbol).resting,
        Some(units(3))
    );
    let fill = book.execute_order_with_symbol(&mut ask, &symbol);
    assert_eq!(fill.fills.len(), 1);
    let results = MatchEvent::for_place(3, &ask, &fill.fills, fill.resting);
    assert_eq!(results.len(), 1);
    let actual = &results[0];
    assert_eq!(actual.price, units(38));
    assert_eq!(actual.volume, units(3));
    for (id, sequence) in [(10, buyer.sequence), (order_id, ask.sequence)] {
        accepted(
            &mut s,
            PerpCommand::BindPerpOrder {
                order_id: id,
                engine_id: 1,
                engine_sequence: sequence,
                cell: 0,
            },
        );
    }
    let event = PerpEvent {
        event_id: actual.event_id,
        kind: PerpEventKind::Fill,
        side: OrderSide::Sell,
        order_sequence: actual.order_sequence,
        counterparty_sequence: actual.counterparty_sequence,
        previous_sequence: None,
        price: actual.price,
        volume: actual.volume,
        notional: actual.quote_volume,
        maker_fee: actual.maker_fee,
        taker_fee: actual.taker_fee,
    };
    accepted(&mut s, page(vec![event]));
    let after = s.position_view(7, 1).unwrap().position;
    assert_eq!(after.size, Fixed::ZERO);
    assert_eq!(after.realized_pnl, tenth(-291));
    assert_eq!(s.available(7, 2), tenth(4706));
    assert_eq!(s.held(7, 2), Fixed::ZERO);
    assert_eq!(s.insurance_view(1).unwrap().balance, tenth(161));
    assert_eq!(s.position_view(10, 1).unwrap().position.size, units(3));
    s.validate().unwrap();
}
