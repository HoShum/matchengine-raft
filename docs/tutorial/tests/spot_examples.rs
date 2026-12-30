//! Feed the two paper cases through the actual book, event converter and spot state.
//! No network, private keys, live accounts or timing assumptions.
use matchengine_ledger::ingest::engine_event_from_match;
use matchengine_ledger::types::{EngineEventKind, LedgerOutcome, OrderSide, OrderState};
use matchengine_ledger::{LedgerCommand, LedgerState};
use matchengine_raft::match_result::MatchEvent;
use matchengine_raft::order_book::{Fixed, Order, OrderBook, OrderSide as BookSide, SymbolConfig};

fn units(value: i128) -> Fixed {
    Fixed::from_units(value)
}

fn post(s: &mut LedgerState, cmd: LedgerCommand) -> LedgerOutcome {
    let response = s.apply(&cmd);
    assert!(response.is_ok(), "{response:?}");
    s.validate().unwrap();
    response.outcome
}
fn consume(s: &mut LedgerState, events: &[MatchEvent]) -> LedgerOutcome {
    let events = events
        .iter()
        .map(|event| engine_event_from_match(event).unwrap())
        .collect();
    post(
        s,
        LedgerCommand::ApplyEngineEvents {
            target: 1,
            engine_id: 1,
            events,
        },
    )
}

fn lesson(bid: i128, qty: i128, ask: i128, spent: i128) {
    let mut book = OrderBook::new();
    let symbol = SymbolConfig::new(1, 2, 4).unwrap();
    let mut ledger = LedgerState::default();
    for (user, asset, balance) in [(7, 2, 500), (8, 1, 2), (9, 1, 1), (10, 1, 4)] {
        post(
            &mut ledger,
            LedgerCommand::Deposit {
                user,
                asset,
                amount: units(balance),
                external_ref: u128::from(user),
            },
        );
    }

    // Submit aggregating neither buyer nor sellers. Each trader owns one order.
    let mut stream = Vec::new();
    let mut submitted = Vec::new();
    for (index, (user, p, q)) in [(8u64, ask, 2), (9, bid, 1), (10, bid + 1, 4), (7, bid, qty)]
        .into_iter()
        .enumerate()
    {
        let buy = user == 7;
        let price = units(p);
        let volume = units(q);
        let order_id = 100 + u128::from(user);
        let side = if buy { OrderSide::Buy } else { OrderSide::Sell };
        let mut order = Order::new(
            if buy { BookSide::Buy } else { BookSide::Sell },
            price,
            volume,
            0,
        );
        order.symbol_id = 1;
        post(
            &mut ledger,
            LedgerCommand::PlaceIntent {
                order_id,
                client_key: order_id,
                user,
                target: 1,
                side,
                base_asset: 1,
                quote_asset: 2,
                price,
                volume,
                hold_id: order_id + 1000,
                hold_asset: if buy { 2 } else { 1 },
                hold_amount: if buy { units(p * q) } else { volume },
                engine_order: order,
            },
        );
        let outcome = book.execute_order_with_symbol(&mut order, &symbol);
        assert_eq!(outcome.rejected, None);
        post(
            &mut ledger,
            LedgerCommand::BindOrder {
                order_id,
                engine_id: 1,
                engine_sequence: order.sequence,
            },
        );
        stream.extend(MatchEvent::for_place(
            index as u64 + 1,
            &order,
            &outcome.fills,
            outcome.resting,
        ));
        submitted.push(order);
    }
    assert_eq!(ledger.held(7, 2), units(bid * qty));
    assert_eq!(ledger.available(7, 2), units(500 - bid * qty));
    assert_eq!(stream.len(), if qty == 3 { 5 } else { 6 });
    assert_eq!(
        engine_event_from_match(&stream[3]).unwrap().kind,
        EngineEventKind::Fill
    );
    // First three rests and the first fill. Price improvement remains in the hold.
    consume(&mut ledger, &stream[..4]);
    assert_eq!(ledger.held(7, 2), units(bid * qty - ask * 2));
    assert_eq!(ledger.available(7, 2), units(500 - bid * qty));
    assert_eq!(ledger.available(7, 1), units(2));
    assert_eq!(ledger.available(8, 2), units(ask * 2));

    // Restore before the second fill. Replaying the whole page must not double-pay the first.
    ledger = LedgerState::from_canonical(ledger.canonical());
    let partial = consume(&mut ledger, &stream);
    assert!(matches!(
        partial,
        LedgerOutcome::Ingested { skipped: 4, .. }
    ));
    if qty == 4 {
        assert_eq!(ledger.held(7, 2), units(57));
        assert_eq!(ledger.available(7, 2), units(296));
        post(&mut ledger, LedgerCommand::CancelIntent { order_id: 107 });
        assert_eq!(ledger.held(7, 2), units(57));
        let cancelled = book.cancel(&submitted[3]).unwrap();
        let event = MatchEvent::for_cancel(5, &cancelled);
        assert_eq!(event.volume, units(1));
        consume(&mut ledger, &[event]);
        stream.push(event);
        assert_eq!(ledger.order(107).unwrap().state, OrderState::Cancelled);
    } else {
        assert_eq!(ledger.order(107).unwrap().state, OrderState::Filled);
    }
    let duplicate = consume(&mut ledger, &stream);
    assert!(matches!(
        duplicate,
        LedgerOutcome::Ingested { applied: 0, .. }
    ));
    assert_eq!(ledger.available(7, 2), units(500 - spent));
    assert_eq!(ledger.available(7, 1), units(3));
    assert_eq!(ledger.held(7, 2), Fixed::ZERO);
    assert_eq!(
        ledger.available(8, 2) + ledger.available(9, 2),
        units(spent)
    );
    assert_eq!(ledger.held(10, 1), units(4));
    assert_eq!(book.resting_volume(&submitted[2]), Some(units(4)));
    assert_eq!(
        ledger.engine_cursor(1, 1),
        Some(stream.last().unwrap().event_id)
    );
    eprintln!(
        "spot {qty} @ {bid}: paid {spent}, remaining {}, 3 base units",
        500 - spent
    );
}

#[test]
fn f1_spot_price_improvement_survives_restore() {
    lesson(102, 3, 99, 300);
}
#[test]
fn d1_spot_cancel_after_rest_and_replay() {
    lesson(51, 4, 48, 147);
}
