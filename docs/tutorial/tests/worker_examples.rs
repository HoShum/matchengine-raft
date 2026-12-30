//! Optional local process experiment. Run: node docs/tutorial/tests/rust-examples.mjs --worker
//! Only the mark quote is synthetic. No external networks or production configuration.
use super::*;
use matchengine_perp_ledger::{
    PerpLogStore, PerpStateMachine, api, client::PerpLedgerClient, mark::MarkView,
    network::NoopNetworkFactory,
};
use openraft::{BasicNode, async_runtime::WatchReceiver};
use std::{
    collections::BTreeMap,
    fs,
    net::SocketAddr,
    path::PathBuf,
    process::{Child, Command},
    sync::Arc,
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::TcpListener,
    time::sleep,
};

/// Ensure that a failed assertion cannot leave a daemon behind.
struct Worker(Child);
impl Drop for Worker {
    fn drop(&mut self) {
        let _ = self.0.kill();
        let _ = self.0.wait();
    }
}
fn dir() -> PathBuf {
    PathBuf::from(std::env::var_os("COURSE_TMPDIR").unwrap())
}

async fn observe(ledger: SocketAddr, mark: SocketAddr, expected: &str) {
    let path = dir().join("worker.log");
    let log = fs::File::create(&path).unwrap();
    let mut child = Worker(
        Command::new(std::env::var_os("COURSE_WORKER").unwrap())
            .args([
                "--ledger-addr",
                &ledger.to_string(),
                "--mark-addr",
                &mark.to_string(),
                "--settle-on-start",
                "--tick-ms",
                "50",
                "--chunk",
                "1",
                "--rate",
                "0.0001",
            ])
            .env("RUST_LOG", "info")
            .env("NO_COLOR", "1")
            .env("NO_PROXY", "127.0.0.1,localhost")
            .env("no_proxy", "127.0.0.1,localhost")
            .stdout(log.try_clone().unwrap())
            .stderr(log)
            .spawn()
            .unwrap(),
    );
    for _ in 0..200 {
        sleep(Duration::from_millis(50)).await;
        let logs = fs::read_to_string(&path).unwrap();
        if let Some(line) = logs.lines().find(|s| s.contains(expected)) {
            println!("R3 · {line}");
            return;
        }
        assert!(child.0.try_wait().unwrap().is_none(), "{logs}");
    }
    panic!(
        "expected {expected}, got {}",
        fs::read_to_string(path).unwrap()
    );
}

async fn quotes(listener: TcpListener) {
    loop {
        let (mut sock, _) = listener.accept().await.unwrap();
        let mut head = Vec::new();
        while !head.ends_with(b"\r\n\r\n") && head.len() < 8192 {
            let Ok(byte) = sock.read_u8().await else {
                break;
            };
            head.push(byte);
        }
        assert!(head.starts_with(b"GET /v1/mark/1 "));
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_millis() as u64;
        let sample = serde_json::to_string(&MarkView::from_mark(1, 1, units(100), now)).unwrap();
        let response = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
            sample.len(),
            sample
        );
        let _ = sock.write_all(response.as_bytes()).await;
    }
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn r3_started_epoch_when_the_funding_worker_restarts() {
    let storage =
        PerpLogStore::open_with_segment_size_and_sync(dir().join("worker-raft"), 1 << 20, true)
            .unwrap();
    let machine = PerpStateMachine::open(dir().join("worker-snapshot")).unwrap();
    let config = openraft::Config {
        cluster_name: "course-only".into(),
        election_timeout_min: 100,
        election_timeout_max: 200,
        heartbeat_interval: 50,
        ..Default::default()
    };
    let raft = openraft::Raft::new(
        1,
        Arc::new(config.validate().unwrap()),
        NoopNetworkFactory,
        storage,
        machine.clone(),
    )
    .await
    .unwrap();
    raft.initialize(BTreeMap::from([(1, BasicNode::new("course-1"))]))
        .await
        .unwrap();
    for _ in 0..200 {
        if raft.metrics().borrow_watched().current_leader == Some(1) {
            break;
        }
        sleep(Duration::from_millis(20)).await;
    }
    let api = api::spawn(raft.clone(), machine).await.unwrap();
    let ledger = PerpLedgerClient::connect_lazy_uri(&format!("http://{}", api.addr)).unwrap();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let marks = tokio::spawn(quotes(listener));
    assert!(
        ledger
            .submit(&PerpCommand::ConfigureInstrument {
                spec: lesson_spec()
            })
            .await
            .unwrap()
            .is_ok()
    );

    // The first of two opposite positions will be settled before the handoff.
    for user in [7u64, 8] {
        for command in [
            PerpCommand::CreditCollateral {
                transfer_id: u128::from(user),
                user,
                asset: 2,
                amount: units(500),
            },
            ticket(user, 100, 1, 10, units(10)),
            PerpCommand::BindPerpOrder {
                order_id: u128::from(user),
                engine_id: 1,
                engine_sequence: user,
                cell: 0,
            },
        ] {
            assert!(ledger.submit(&command).await.unwrap().is_ok())
        }
    }
    assert!(
        ledger
            .submit(&page(vec![execution(1, 8, 100, 1)]))
            .await
            .unwrap()
            .is_ok()
    );
    assert!(
        ledger
            .begin_funding_sweep(1, 1, units(2), 1)
            .await
            .unwrap()
            .is_ok()
    );
    assert!(
        ledger
            .settle_funding_chunk(1, 1, 1, units(2), 1)
            .await
            .unwrap()
            .is_ok()
    );
    observe(api.addr, addr, "stale_funding").await;
    let old = ledger.funding_sweep(1, 1).await.unwrap().unwrap();
    assert!(!old.done);
    assert_eq!(old.last_chunk, 1);
    assert_eq!(old.cursor, Some(7));
    assert_eq!(
        ledger
            .position(7, 1)
            .await
            .unwrap()
            .unwrap()
            .position
            .margin,
        units(8)
    );
    assert_eq!(
        ledger
            .position(8, 1)
            .await
            .unwrap()
            .unwrap()
            .position
            .margin,
        units(10)
    );
    assert_eq!(ledger.funding(1).await.unwrap().unwrap().epoch, 1);
    assert!(ledger.funding_sweep(1, 2).await.unwrap().is_none());

    // Control experiment. Finish the persisted epoch with its original index.
    assert!(
        ledger
            .settle_funding_chunk(1, 1, old.last_chunk + 1, old.index, 2)
            .await
            .unwrap()
            .is_ok()
    );
    assert!(ledger.funding_sweep(1, 1).await.unwrap().unwrap().done);
    assert!(ledger.end_funding_sweep(1, 1).await.unwrap().is_ok());
    assert_eq!(
        ledger
            .position(8, 1)
            .await
            .unwrap()
            .unwrap()
            .position
            .margin,
        units(12)
    );
    observe(api.addr, addr, "funding epoch settled").await;
    assert_eq!(ledger.funding(1).await.unwrap().unwrap().epoch, 2);
    assert!(ledger.funding_sweep(1, 2).await.unwrap().unwrap().done);
    let cent = units(1) / units(100);
    assert_eq!(
        ledger
            .position(7, 1)
            .await
            .unwrap()
            .unwrap()
            .position
            .margin,
        units(8) - cent
    );
    assert_eq!(
        ledger
            .position(8, 1)
            .await
            .unwrap()
            .unwrap()
            .position
            .margin,
        units(12) + cent
    );
    marks.abort();
    api.shutdown().await;
    raft.shutdown().await.unwrap();
}
