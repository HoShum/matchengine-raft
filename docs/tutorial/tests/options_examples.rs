//! 期权实验。只走公开命令和查询，不接交易网络。
//! 仓库根目录运行 node docs/tutorial/tests/rust-examples.mjs --options
use matchengine_options_ledger::OptionState;
use matchengine_options_ledger::types::*;
use matchengine_raft::match_result::EventId;
use matchengine_raft::order_book::{Fixed, Order, OrderSide as EngineSide};

fn u(v: i128) -> Fixed {
    Fixed::from_units(v)
}
const USD: AssetId = 9;
const Z: UnderlyingId = 8;

fn ticket() -> OptionContractSpec {
    OptionContractSpec {
        contract_id: 31,
        target: 701,
        symbol_id: 901,
        underlying_id: Z,
        contract_multiplier: u(100),
        quote_asset: USD,
        settlement_asset: USD,
        premium_asset: USD,
        last_trade_ts: 90000,
        expiry_ts: 100000,
        settlement_ts: 110000,
        strike: u(100),
        right: OptionRight::Call,
        exercise_style: ExerciseStyle::European,
        settlement_style: SettlementStyle::Cash,
        price_tick: u(1) / u(100),
        qty_step: u(1),
        min_order: u(1),
        max_order: u(100),
        max_position: u(100),
        max_exercise: u(100),
        status: ContractStatus::Trading,
        auto_exercise: true,
        price_band_bps: 500,
        max_leverage: 8,
        margin_tiers: vec![],
        maker_fee_rate: u(0),
        taker_fee_rate: u(0),
        exercise_fee_rate: u(0),
        settlement_fee_rate: u(0),
        insurance_pool: 1,
    }
}

fn accept(state: &mut OptionState, command: OptionCommand) -> OptionOutcome {
    let r = state.apply(&command);
    assert!(r.is_ok(), "{:?}", r.outcome);
    r.outcome
}
fn table(epoch: u64, price: Fixed, pressure: Fixed) -> OptionRiskCheckpoint {
    OptionRiskCheckpoint {
        underlying_id: Z,
        underlying_price: u(100),
        epoch,
        ts_ms: 1000,
        marks: vec![OptionMark {
            contract: 31,
            mark: price,
            iv: u(1) / u(5),
            stress_im_per_contract: pressure,
            stress_mm_per_contract: pressure,
        }],
    }
}
fn setup(cap: i128) -> OptionState {
    let mut s = OptionState::default();
    accept(&mut s, OptionCommand::ConfigureContract { spec: ticket() });
    let policy = OptionRiskPolicy {
        underlying_id: Z,
        max_open_interest_per_contract: u(cap),
        ..Default::default()
    };
    accept(&mut s, OptionCommand::SetRiskPolicy { policy });
    accept(
        &mut s,
        OptionCommand::SetRiskCheckpoint {
            checkpoint: table(40, u(4), u(3495) / u(2)),
        },
    );
    for user in [7, 8, 9] {
        accept(
            &mut s,
            OptionCommand::CreditCollateral {
                transfer_id: user.into(),
                user,
                asset: USD,
                amount: u(10000),
            },
        );
    }
    s
}
fn intent(id: u128, user: u64, side: OrderSide, price: i128, n: i128) -> OptionCommand {
    let direction = if side == OrderSide::Buy {
        EngineSide::Buy
    } else {
        EngineSide::Sell
    };
    let mut engine_order = Order::new(direction, u(price), u(n), 0);
    engine_order.symbol_id = 901;
    engine_order.owner_id = Some(user);
    OptionCommand::PlaceOptionIntent {
        order_id: id,
        client_key: id,
        user,
        contract: 31,
        side,
        price: u(price),
        volume: u(n),
        margin_mode: MarginMode::Standard,
        requested_leverage: 5,
        expected_risk_epoch: 40,
        max_initial_margin: u(0),
        reduce_only: false,
        hold_id: id,
        now_ms: 1000,
        engine_order,
    }
}
fn bind(s: &mut OptionState, id: u128, seq: u64) {
    accept(
        s,
        OptionCommand::BindOptionOrder {
            order_id: id,
            engine_id: 1,
            engine_sequence: seq,
        },
    );
}
fn fill(ordinal: u32, seq: u64, price: i128, n: i128) -> OptionEvent {
    OptionEvent {
        event_id: EventId {
            log_index: 80,
            ordinal,
        },
        kind: OptionEventKind::Fill,
        order_sequence: seq,
        counterparty_sequence: Some(19),
        previous_sequence: None,
        side: OrderSide::Buy,
        price: u(price),
        volume: u(n),
        notional: u(price * n),
        taker_fee: u(0),
        maker_fee: u(0),
    }
}
fn page(events: Vec<OptionEvent>) -> OptionCommand {
    OptionCommand::ApplyOptionEvents {
        target: 701,
        engine_id: 1,
        events: events.into(),
    }
}

#[test]
fn margin_and_client_retry() {
    let mut s = setup(0);
    let q = s
        .margin_quote(
            8,
            31,
            OrderSide::Sell,
            u(4),
            u(1),
            false,
            MarginMode::Standard,
            5,
            1000,
        )
        .unwrap();
    assert_eq!(
        (q.notional, q.initial_margin, q.maintenance_margin),
        (u(10000), u(2200), u(1398))
    );
    let a = intent(501, 8, OrderSide::Sell, 4, 1);
    accept(&mut s, a.clone());
    accept(&mut s, a);
    assert_eq!(s.held(8, USD), u(2200));
    assert!(!s.apply(&intent(501, 8, OrderSide::Sell, 5, 1)).is_ok());
    assert_eq!(s.available(8, USD), u(7800));
}

#[test]
fn gross_view_and_larger_side_cap() {
    let mut s = setup(4);
    accept(&mut s, intent(501, 7, OrderSide::Buy, 4, 3));
    accept(&mut s, intent(502, 8, OrderSide::Sell, 4, 3));
    bind(&mut s, 501, 17);
    bind(&mut s, 502, 19);
    accept(&mut s, page(vec![fill(0, 17, 4, 3)]));
    let risk = s.contract_risk(31).unwrap();
    assert_eq!((risk.open_interest, risk.positions), (u(6), 2));
    let sell = |n| {
        s.margin_quote(
            9,
            31,
            OrderSide::Sell,
            u(4),
            u(n),
            false,
            MarginMode::Standard,
            5,
            1000,
        )
    };
    assert!(sell(1).is_ok()); // 最大单边为 4，尽管上面看到的是 6。
    assert_eq!(sell(2).unwrap_err(), OptionErrorCode::PositionLimit);
}

#[test]
fn rejected_page_keeps_first_fill_then_replay_is_idempotent() {
    let mut s = setup(0);
    accept(&mut s, intent(501, 7, OrderSide::Buy, 4, 1));
    accept(&mut s, intent(502, 9, OrderSide::Buy, 6, 1));
    accept(&mut s, intent(503, 8, OrderSide::Sell, 4, 2));
    bind(&mut s, 501, 17);
    bind(&mut s, 503, 19);
    let both = page(vec![fill(0, 17, 4, 1), fill(1, 18, 6, 1)]);
    let result = s.apply(&both);
    assert!(matches!(
        result.outcome,
        OptionOutcome::Rejected {
            code: OptionErrorCode::UnknownSequence
        }
    ));
    assert_eq!(s.engine_cursor(701, 1), None);
    assert_eq!(s.available(8, USD), u(6000)); // 10000 − 4400 + 400
    assert_eq!(s.position(8, 31).unwrap().size, u(-1));
    bind(&mut s, 502, 18);
    let retry = accept(&mut s, both.clone());
    assert!(matches!(
        retry,
        OptionOutcome::Ingested {
            applied: 1,
            skipped: 1,
            ..
        }
    ));
    assert_eq!(
        s.engine_cursor(701, 1),
        Some(EventId {
            log_index: 80,
            ordinal: 1
        })
    );
    accept(&mut s, both);
    assert_eq!(s.available(8, USD), u(6600)); // 第一笔没有再付一次
    let short = s.position(8, 31).unwrap();
    assert_eq!(
        (short.size, short.entry_price, short.margin),
        (u(-2), u(5), u(4400))
    );
}

#[test]
fn per_share_price_and_per_contract_greeks_have_different_units() {
    use matchengine_options_ledger::{pricing, risk};
    let mut spec = ticket();
    let now = 1_000;
    spec.expiry_ts = now + pricing::YEAR_MS;
    spec.last_trade_ts = spec.expiry_ts;
    spec.settlement_ts = spec.expiry_ts;
    let input = pricing::PricingInput {
        spot: 100.0,
        strike: 100.0,
        rate: 0.05,
        dividend: 0.0,
        vol: 0.2,
        time_years: 1.0,
        right: pricing::OptionRight::Call,
    };
    let fair = input.price().unwrap();
    let quote = risk::OptionQuote {
        bid: Fixed::from(fair.price - 0.1),
        ask: Fixed::from(fair.price + 0.1),
        last: u(9),
        ts_ms: now,
        contract: 31,
        volume: u(1),
        open_interest: u(2),
    };
    let policy = risk::RiskParams {
        underlying_id: Z,
        rate: input.rate,
        ..Default::default()
    };
    let row = risk::evaluate_contract(
        &policy,
        risk::RiskContract::from_spec(&spec),
        quote,
        u(100),
        now,
    )
    .unwrap();
    let near = |x: Fixed, y: f64| assert!((x.to_f64() - y).abs() < 1e-5);
    near(row.iv, 0.2);
    near(row.mark, fair.price);
    near(row.greeks.delta, fair.greeks.delta * 100.0);
    near(row.greeks.gamma, fair.greeks.gamma * 100.0);
    near(row.greeks.vega, fair.greeks.vega);
    near(row.greeks.rho, fair.greeks.rho);
    near(row.greeks.theta, fair.greeks.theta * 100.0 / 365.0);
    let shocked = input.with_spot(120.0).with_vol(0.3).price().unwrap();
    near(
        row.stress_im_per_contract,
        (shocked.price - fair.price) * 100.0,
    );
    assert_eq!(row.stress_im_per_contract, row.stress_mm_per_contract);
    let cp = risk::checkpoint(&policy, 40, now, u(100), &[row]).unwrap();
    assert_eq!(cp.marks[0].mark, row.mark);
    assert_eq!(
        cp.marks[0].stress_im_per_contract,
        row.stress_im_per_contract
    );
}

#[test]
fn iv_endpoint_and_crossed_book_are_different_failures() {
    use matchengine_options_ledger::{pricing, risk};
    let input = pricing::PricingInput {
        spot: 100.0,
        strike: 100.0,
        rate: 0.05,
        dividend: 0.0,
        vol: 0.2,
        time_years: 1.0,
        right: pricing::OptionRight::Call,
    };
    assert!(pricing::implied_vol(3.0, &input, 1e-8).is_err());
    let edge = pricing::implied_vol(99.95, &input, 1e-8).unwrap();
    assert_eq!(edge, 5.0);
    assert!(input.with_vol(edge).price().unwrap().price < 99.0);
    let quote = risk::OptionQuote {
        bid: u(5),
        ask: u(3),
        last: u(4),
        ts_ms: 1000,
        contract: 31,
        volume: u(0),
        open_interest: u(0),
    };
    assert_eq!(quote.mid(), Some(u(4)));
    let params = risk::RiskParams {
        underlying_id: Z,
        ..Default::default()
    };
    let err = risk::evaluate_contract(
        &params,
        risk::RiskContract::from_spec(&ticket()),
        quote,
        u(100),
        1000,
    )
    .unwrap_err();
    assert_eq!(err, risk::RiskError::InvalidQuote);
}

#[test]
fn an_empty_input_and_an_empty_after_filter_checkpoint_differ() {
    let mut s = setup(0);
    let mut data = table(41, u(4), u(1748));
    data.marks.clear();
    assert!(
        !s.apply(&OptionCommand::SetRiskCheckpoint { checkpoint: data })
            .is_ok()
    );
    assert_eq!(s.risk_checkpoint(Z).unwrap().epoch, 40);
    let mut data = table(41, u(4), u(1748));
    data.marks[0].contract = 99;
    let result = accept(
        &mut s,
        OptionCommand::SetRiskCheckpoint { checkpoint: data },
    );
    assert!(matches!(
        result,
        OptionOutcome::RiskCheckpoint {
            epoch: 41,
            contracts: 0,
            ..
        }
    ));
    let current = s.risk_checkpoint(Z).unwrap();
    assert!(current.marks.is_empty());
    assert!(current.mark(31).is_none());
    let q = s.margin_quote(
        8,
        31,
        OrderSide::Sell,
        u(4),
        u(1),
        false,
        MarginMode::Standard,
        5,
        1000,
    );
    assert!(q.is_err());
}

#[test]
fn a_fully_paid_purchase_at_a_better_price_returns_the_surplus() {
    let mut s = OptionState::default();
    let mut spec = ticket();
    spec.taker_fee_rate = u(1) / u(100);
    spec.maker_fee_rate = u(2) / u(1000);
    accept(&mut s, OptionCommand::ConfigureContract { spec });
    accept(
        &mut s,
        OptionCommand::SetRiskPolicy {
            policy: OptionRiskPolicy {
                underlying_id: Z,
                ..Default::default()
            },
        },
    );
    for (user, amount) in [(7, 800), (8, 5000)] {
        accept(
            &mut s,
            OptionCommand::CreditCollateral {
                transfer_id: user.into(),
                user,
                asset: USD,
                amount: u(amount),
            },
        );
    }
    let buy = intent(501, 7, OrderSide::Buy, 4, 1);
    assert!(matches!(
        s.apply(&buy).outcome,
        OptionOutcome::Rejected {
            code: OptionErrorCode::RiskCheckpointMissing
        }
    ));
    accept(
        &mut s,
        OptionCommand::SetRiskCheckpoint {
            checkpoint: table(40, u(4), u(1748)),
        },
    );
    accept(&mut s, buy);
    assert_eq!((s.available(7, USD), s.held(7, USD)), (u(396), u(404)));
    let mut ask = intent(502, 8, OrderSide::Sell, 4, 1);
    if let OptionCommand::PlaceOptionIntent {
        price,
        engine_order,
        ..
    } = &mut ask
    {
        *price = u(38) / u(10);
        engine_order.price = *price;
    }
    accept(&mut s, ask);
    bind(&mut s, 501, 17);
    bind(&mut s, 502, 19);
    let mut execution = fill(0, 17, 4, 1);
    execution.price = u(38) / u(10);
    execution.notional = execution.price;
    execution.taker_fee = execution.price / u(100);
    execution.maker_fee = execution.price * u(2) / u(1000);
    accept(&mut s, page(vec![execution]));
    assert_eq!(s.available(7, USD), u(4162) / u(10));
    assert_eq!(s.held(7, USD), Fixed::ZERO);
    assert_eq!(s.available(8, USD) + s.held(8, USD), u(537924) / u(100));
    s.validate().unwrap();
}

#[test]
fn age_budget_and_quote_size_are_independent_of_the_epoch_gap() {
    let mut s = setup(0);
    let quote = |side, qty, now| {
        s.margin_quote(
            8,
            31,
            side,
            u(4),
            u(qty),
            false,
            MarginMode::Standard,
            5,
            now,
        )
    };
    let allowed = quote(OrderSide::Sell, 1, 6000).unwrap();
    assert_eq!(allowed.max_contracts, u(4));
    assert_eq!(allowed.required_hold, u(2200));
    assert_eq!(
        quote(OrderSide::Sell, 1, 6001).unwrap_err(),
        OptionErrorCode::StaleRisk
    );
    assert_eq!(
        quote(OrderSide::Buy, 1, 6001).unwrap().required_hold,
        u(400)
    );
    let mut sell = intent(510, 8, OrderSide::Sell, 4, 1);
    if let OptionCommand::PlaceOptionIntent {
        max_initial_margin, ..
    } = &mut sell
    {
        *max_initial_margin = u(2199);
    }
    assert!(matches!(
        s.apply(&sell).outcome,
        OptionOutcome::Rejected {
            code: OptionErrorCode::QuoteExceeded
        }
    ));
    assert_eq!(s.held(8, USD), Fixed::ZERO);
}

#[test]
fn affordable_quantity_is_not_a_promise_of_executable_size() {
    let mut s = setup(1);
    let quote = s
        .margin_quote(
            8,
            31,
            OrderSide::Sell,
            u(4),
            u(1),
            false,
            MarginMode::Standard,
            5,
            1000,
        )
        .unwrap();
    assert_eq!(quote.max_contracts, u(4));
    let response = s.apply(&intent(519, 8, OrderSide::Sell, 4, 4));
    assert!(matches!(
        response.outcome,
        OptionOutcome::Rejected {
            code: OptionErrorCode::PositionLimit
        }
    ));
    assert_eq!(s.held(8, USD), Fixed::ZERO);
}

fn pair_at_four(seller_wallet: i128) -> OptionState {
    let mut s = setup(0);
    accept(
        &mut s,
        OptionCommand::DebitCollateral {
            transfer_id: 808,
            user: 8,
            asset: USD,
            amount: u(10000 - seller_wallet),
        },
    );
    accept(&mut s, intent(501, 7, OrderSide::Buy, 4, 1));
    accept(&mut s, intent(502, 8, OrderSide::Sell, 4, 1));
    bind(&mut s, 501, 17);
    bind(&mut s, 502, 19);
    accept(&mut s, page(vec![fill(0, 17, 4, 1)]));
    s
}

#[test]
fn a_long_selling_three_closes_one_and_opens_two() {
    let mut s = pair_at_four(2300);
    accept(&mut s, intent(503, 9, OrderSide::Buy, 6, 3));
    accept(&mut s, intent(504, 7, OrderSide::Sell, 6, 3));
    bind(&mut s, 503, 20);
    bind(&mut s, 504, 21);
    let mut exec = fill(1, 20, 6, 3);
    exec.counterparty_sequence = Some(21);
    accept(&mut s, page(vec![exec]));
    let p = s.position(7, 31).unwrap();
    assert_eq!((p.size, p.entry_price, p.margin), (u(-2), u(6), u(4400)));
    assert_eq!(p.realized_pnl, u(200));
    assert_eq!(s.available(7, USD) + s.held(7, USD), u(11400));
    s.validate().unwrap();
}

#[test]
fn moving_cash_into_margin_does_not_create_equity() {
    let mut s = pair_at_four(2300);
    accept(
        &mut s,
        OptionCommand::SetRiskCheckpoint {
            checkpoint: table(41, u(8), u(3495) / u(2)),
        },
    );
    let before = s.account_risk(8, 31).unwrap();
    assert_eq!(
        (before.cash, before.margin_equity, before.free_margin),
        (u(500), u(2300), u(100))
    );
    let adjust = OptionCommand::AdjustOptionMargin {
        decision_id: 33,
        user: 8,
        contract: 31,
        position_seq: s.position(8, 31).unwrap().updated_seq,
        target_initial_margin: u(2500),
        risk_epoch: 41,
    };
    accept(&mut s, adjust.clone());
    accept(&mut s, adjust);
    let after = s.account_risk(8, 31).unwrap();
    assert_eq!(after.cash, u(200));
    assert_eq!(s.position(8, 31).unwrap().margin, u(2500));
    assert_eq!(after.margin_equity, before.margin_equity);
    assert_eq!(after.health, before.health);
    accept(
        &mut s,
        OptionCommand::SetRiskCheckpoint {
            checkpoint: table(42, u(12), u(2600)),
        },
    );
    let revalued = s.account_risk(8, 31).unwrap();
    assert_eq!(
        (
            revalued.initial_margin,
            revalued.maintenance_margin,
            revalued.margin_equity
        ),
        (u(2860), u(2080), u(1900))
    );
    assert!(revalued.close_only && revalued.health < u(1));
    s.validate().unwrap();
}

// 另一组合约把现价和行权价一起移到 20，保留每份 10 的差额。
// 初始压力 200，每张初始 440，卖方可用 500 足够通过正常下单检查。
fn distressed_short() -> OptionState {
    let mut spec = ticket();
    spec.strike = u(20);
    spec.taker_fee_rate = u(1) / u(100);
    spec.settlement_fee_rate = u(1) / u(100);
    let mut s = OptionState::default();
    accept(&mut s, OptionCommand::ConfigureContract { spec });
    let policy = OptionRiskPolicy {
        underlying_id: Z,
        liquidation_penalty: u(2) / u(100),
        ..Default::default()
    };
    accept(&mut s, OptionCommand::SetRiskPolicy { policy });
    let mut cp = table(40, u(4), u(200));
    cp.underlying_price = u(20);
    accept(&mut s, OptionCommand::SetRiskCheckpoint { checkpoint: cp });
    for (user, amount) in [(7, 800), (8, 500)] {
        accept(
            &mut s,
            OptionCommand::CreditCollateral {
                transfer_id: user.into(),
                user,
                asset: USD,
                amount: u(amount),
            },
        );
    }
    accept(
        &mut s,
        OptionCommand::FundInsurance {
            transfer_id: 909,
            pool: 1,
            asset: USD,
            amount: u(80),
        },
    );
    accept(&mut s, intent(501, 7, OrderSide::Buy, 4, 1));
    accept(&mut s, intent(502, 8, OrderSide::Sell, 4, 1));
    bind(&mut s, 501, 17);
    bind(&mut s, 502, 19);
    let mut event = fill(0, 17, 4, 1);
    event.taker_fee = u(4) / u(100);
    accept(&mut s, page(vec![event]));
    assert_eq!(s.available(8, USD) + s.held(8, USD), u(900));
    assert_eq!(s.available(7, USD), u(396));
    s
}

#[test]
fn forced_close_includes_unpaid_penalty_and_charges_once() {
    let mut s = distressed_short();
    let mut cp = table(41, u(10), u(1000));
    cp.underlying_price = u(30);
    accept(&mut s, OptionCommand::SetRiskCheckpoint { checkpoint: cp });
    let close = OptionCommand::LiquidateOptionPosition {
        decision_id: 75,
        user: 8,
        contract: 31,
        position_seq: s.position(8, 31).unwrap().updated_seq,
        mark_epoch: 41,
        execution_price: u(10),
        reason: "fixture".into(),
        evidence: "health".into(),
        now_ms: 1500,
    };
    accept(&mut s, close.clone());
    accept(&mut s, close);
    let r = s.liquidation(75).unwrap();
    assert_eq!((r.cost, r.fee, r.penalty), (u(1000), u(10), u(0)));
    assert_eq!((r.insurance_draw, r.shortfall), (u(80), u(50)));
    assert_eq!(s.available(8, USD), u(0));
    assert_eq!(
        s.contract_risk(31).unwrap().insurance.unwrap().balance,
        u(0)
    );
    assert!(s.position(8, 31).is_none());
    s.validate().unwrap();
}

#[test]
fn expiry_after_restore_keeps_first_terms_and_records_the_deficit() {
    let mut s = distressed_short();
    accept(
        &mut s,
        OptionCommand::SetContractStatus {
            contract: 31,
            status: ContractStatus::ExpiryHalt,
        },
    );
    let settle = |price, ts| OptionCommand::SettleExpiryBatch {
        contract: 31,
        epoch: 1,
        settlement_price: u(price),
        settlement_ts: ts,
        evidence: format!("page at {ts}"),
        max_positions: 1,
    };
    let first = accept(&mut s, settle(30, 110000));
    assert!(matches!(
        first,
        OptionOutcome::ExpirySettled {
            done: false,
            exercises: 1,
            ..
        }
    ));
    assert_eq!(s.available(7, USD), u(1386));
    assert!(s.settlement_record(31, 8).is_none());
    let mut s = OptionState::from_canonical(s.canonical());
    assert!(!s.apply(&settle(31, 111000)).is_ok());
    let last = accept(&mut s, settle(30, 111000));
    assert!(matches!(
        last,
        OptionOutcome::ExpirySettled {
            done: true,
            exercises: 1,
            ..
        }
    ));
    assert_eq!(s.settlement(31).unwrap().settlement_ts, 110000);
    assert_eq!(s.settlement(31).unwrap().evidence, "page at 110000");
    let short = s.settlement_record(31, 8).unwrap();
    assert_eq!(
        (short.value, short.fee, short.shortfall),
        (u(1000), u(10), u(30))
    );
    assert_eq!(s.available(8, USD), u(0));
    let replay = accept(&mut s, settle(30, 112000));
    assert!(matches!(
        replay,
        OptionOutcome::ExpirySettled {
            done: true,
            exercises: 0,
            ..
        }
    ));
    assert_eq!(s.available(7, USD), u(1386));
    s.validate().unwrap();
}

// O9.3 / O9.5. 单独跑六月和九月，每次只建本次用到的簿。
// 直接把手工排簿的成交和撤单交给账本，不启动外部定价与撮合进程。
fn put_design(september: bool) {
    use matchengine_options_ledger::state::AccountKey;
    let (strike, spot, stress, size, limit, im, mm, final_spot) = if september {
        (55, 50, 70, 3, 4, 121, 56, 46)
    } else {
        (50, 48, 65, 2, 3, 110, 52, 42)
    };
    let (ask, next_ask) = if september {
        (u(35) / u(10), u(45) / u(10))
    } else {
        (u(3), u(4))
    };
    let mut s = OptionState::default();
    let spec = OptionContractSpec {
        contract_multiplier: u(10),
        strike: u(strike),
        right: OptionRight::Put,
        ..ticket()
    };
    accept(&mut s, OptionCommand::ConfigureContract { spec });
    accept(
        &mut s,
        OptionCommand::SetRiskPolicy {
            policy: OptionRiskPolicy {
                underlying_id: Z,
                ..Default::default()
            },
        },
    );
    let mut checkpoint = table(40, ask, u(stress));
    checkpoint.underlying_price = u(spot);
    accept(&mut s, OptionCommand::SetRiskCheckpoint { checkpoint });
    for (user, amount) in [(7, 400), (8, 500)] {
        accept(
            &mut s,
            OptionCommand::CreditCollateral {
                transfer_id: user.into(),
                user,
                asset: USD,
                amount: u(amount),
            },
        );
    }
    let q = s
        .margin_quote(
            8,
            31,
            OrderSide::Sell,
            ask,
            u(1),
            false,
            MarginMode::Standard,
            5,
            1000,
        )
        .unwrap();
    assert_eq!(
        (q.notional, q.initial_margin, q.maintenance_margin),
        (u(strike * 10), u(im), u(mm))
    );

    // 卖方有两张独立委托。较贵的那张不参与这笔成交。
    for (id, seq, price, qty) in [(502, 19, ask, size - 1), (503, 20, next_ask, 1)] {
        let mut a = intent(id, 8, OrderSide::Sell, limit, qty);
        if let OptionCommand::PlaceOptionIntent {
            price: px,
            engine_order,
            ..
        } = &mut a
        {
            *px = price;
            engine_order.price = price;
        }
        accept(&mut s, a);
        bind(&mut s, id, seq);
    }
    accept(&mut s, intent(501, 7, OrderSide::Buy, limit, size));
    bind(&mut s, 501, 17);
    assert_eq!(
        (s.held(7, USD), s.held(8, USD)),
        if september {
            (u(120), u(363))
        } else {
            (u(60), u(220))
        }
    );
    let mut trade = fill(0, 17, limit, size - 1);
    trade.price = ask;
    trade.notional = ask * u(size - 1);
    for _ in 0..2 {
        accept(&mut s, page(vec![trade]));
        assert_eq!(s.position(7, 31).unwrap().size, u(size - 1));
        let seller = s.position(8, 31).unwrap();
        assert_eq!(
            (seller.size, seller.margin),
            (u(1 - size), u(im * (size - 1)))
        );
        assert_eq!(s.held(7, USD), u(if september { 50 } else { 30 }));
        assert_eq!(s.held(8, USD) - seller.margin, u(im));
        assert_eq!(s.available(8, USD), u(if september { 207 } else { 310 }));
    }
    // 撤掉剩余的一张买单和一张较贵卖单，先确认真正退回的钱。
    for (index, seq, side, price) in [
        (81, 17, OrderSide::Buy, u(limit)),
        (82, 20, OrderSide::Sell, next_ask),
    ] {
        let cancel = OptionEvent {
            event_id: EventId {
                log_index: index,
                ordinal: 0,
            },
            kind: OptionEventKind::Cancelled,
            order_sequence: seq,
            counterparty_sequence: None,
            side,
            price,
            volume: u(1),
            notional: Fixed::ZERO,
            ..trade
        };
        accept(&mut s, page(vec![cancel]));
    }
    assert_eq!(
        (s.available(7, USD), s.available(8, USD)),
        if september {
            (u(330), u(328))
        } else {
            (u(370), u(420))
        }
    );
    let risk = s.account_risk(8, 31).unwrap();
    assert_eq!(
        (risk.margin_equity, risk.maintenance_margin),
        (u(if september { 570 } else { 530 }), u(mm * (size - 1)))
    );
    s.validate().unwrap();

    accept(
        &mut s,
        OptionCommand::SetContractStatus {
            contract: 31,
            status: ContractStatus::ExpiryHalt,
        },
    );
    let batch = |price| OptionCommand::SettleExpiryBatch {
        contract: 31,
        epoch: 1,
        settlement_price: u(price),
        settlement_ts: 110000,
        evidence: "design".into(),
        max_positions: 1,
    };
    let clearing = |s: &OptionState| {
        s.accounts_page(32)
            .iter()
            .find(|r| r.account == AccountKey::clearing(USD))
            .map(|r| r.available)
            .unwrap_or_default()
    };
    let gross = u(if september { 180 } else { 80 });
    accept(&mut s, batch(final_spot));
    assert_eq!(s.settlement_record(31, 7).unwrap().value, gross);
    assert_eq!(clearing(&s), -gross);
    assert!(s.settlement_record(31, 8).is_none());
    let mut s = OptionState::from_canonical(s.canonical());
    assert!(!s.apply(&batch(40)).is_ok());
    for _ in 0..2 {
        accept(&mut s, batch(final_spot));
        assert_eq!(s.settlement_record(31, 8).unwrap().value, gross);
        assert_eq!(
            (s.available(7, USD), s.available(8, USD)),
            if september {
                (u(510), u(390))
            } else {
                (u(450), u(450))
            }
        );
        assert_eq!(
            (clearing(&s), s.held(7, USD), s.held(8, USD)),
            (u(0), u(0), u(0))
        );
        s.validate().unwrap();
    }
}
#[test]
fn june_put_design() {
    put_design(false)
}
#[test]
fn september_put_defense() {
    put_design(true)
}
