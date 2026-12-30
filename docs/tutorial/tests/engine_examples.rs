//! A paper execution and an observation test for the pinned source revision.
//! Run with the adjacent rust-examples.mjs inside a full repository checkout.
use matchengine_raft::match_result::{MatchEventKind, MemorySink};
use matchengine_raft::order_book::{
    Fixed, Order, OrderBook,
    OrderSide::{Buy, Sell},
    PegReference,
};
use matchengine_raft::store::MatchEngineRequest;
use matchengine_raft::{MatchEngineTypeConfig, StateMachineStore};
use openraft::alias::{CommittedLeaderIdOf, EntryOf};
use openraft::storage::RaftStateMachine;
use openraft::vote::RaftLeaderId;
use openraft::{Entry, EntryPayload, LogId};
use std::sync::Arc;

#[test]
fn f1_and_d1_price_priority_and_residual() {
    for (prices, limit, qty, expected, rest) in [
        ([99, 102, 103], 102, 3, 300, 0),
        ([48, 51, 52], 51, 4, 147, 1),
    ] {
        let mut book = OrderBook::new();
        let mut sellers = vec![];
        for (price, n) in prices.into_iter().zip([2, 1, 4]) {
            let mut order = Order::new(Sell, price, n, 0);
            book.execute_order(&mut order);
            sellers.push(order);
        }
        let mut buyer = Order::new(Buy, limit, qty, 0);
        let o = book.execute_order(&mut buyer);
        assert_eq!(o.fills.len(), 2);
        assert_eq!(o.fills[0].maker.sequence, sellers[0].sequence);
        assert_eq!(o.fills[1].maker.sequence, sellers[1].sequence);
        let money = o
            .fills
            .iter()
            .map(|fill| fill.exact_notional().unwrap())
            .fold(Fixed::ZERO, |a, b| a + b);
        assert_eq!(money, Fixed::from(expected));
        assert_eq!(o.resting, (rest > 0).then_some(Fixed::from(rest)));
        assert_eq!(book.resting_volume(&sellers[2]), Some(Fixed::from(4)));
        if rest > 0 {
            assert_eq!(
                book.cancel(&buyer).unwrap().open_volume(),
                Fixed::from(rest)
            );
        }
        assert!(book.bids.is_empty());
    }
}

#[tokio::test]
async fn r1_observe_peg_repricing_inside_a_batch() {
    let sink = Arc::new(MemorySink::new());
    let path =
        std::path::PathBuf::from(std::env::var_os("COURSE_TMPDIR").unwrap()).join("engine-peg");
    let mut store = StateMachineStore::open_with_sink(path, sink.clone()).unwrap();
    let mut peg = Order::new(Buy, 0, 2, 0);
    peg.peg = Some(PegReference::Primary);
    let requests = [
        Order::new(Buy, 100, 1, 0),
        Order::new(Sell, 102, 1, 0),
        peg,
        Order::new(Buy, 101, 1, 0),
        Order::new(Sell, 104, 1, 0),
    ]
    .into_iter()
    .enumerate()
    .map(|(i, o)| MatchEngineRequest::place_with_client_id(o, format!("course-{i}")))
    .collect();
    let entry: EntryOf<MatchEngineTypeConfig> = Entry {
        log_id: LogId::new(CommittedLeaderIdOf::<MatchEngineTypeConfig>::new(1, 1), 1),
        payload: EntryPayload::Normal(MatchEngineRequest::Batch { requests }),
    };
    store
        .apply(futures::stream::iter(vec![Ok((entry, None))]))
        .await
        .unwrap();
    let rows = sink.events();
    let ordinals: Vec<_> = rows.iter().map(|e| e.event_id.ordinal).collect();
    eprintln!("R1 · observed ordinals = {ordinals:?}");
    assert_eq!(rows.len(), 6);
    assert_eq!(rows[4].kind, MatchEventKind::Amended);
    assert_eq!(rows[5].kind, MatchEventKind::Rested);
    // Characterization only. A correct, strictly increasing stream should use [0,1,2,3,4,5].
    assert_eq!(
        ordinals,
        vec![0, 1, 2, 3, 5, 5],
        "behavior changed: revisit the pinned lesson"
    );
}
