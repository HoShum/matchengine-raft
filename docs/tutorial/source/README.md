# Rust 源码走读

[全课程路线](../learning_roadmap.md) · [交互首页](../index.html)

![从 order_system 进入，分别查看 ledger、perp_ledger 和 match_engine 中的受理、投递、撮合与消费。用状态机和故障测试核对最终余额与仓位。](../assets/rust-trail.svg)

完成原理和毕业设计后进入。本模块共 65 课。先读测试与状态变化，随后查看高亮 Rust。各服务的走读课与原理课放在同一个服务目录。

## 走读准备

只学习读懂本项目必要的 Rust 语法和验证方法。

- [R0.1　第一次读 Rust，先从哪一行认出手里的订单？](00_reading/01_map.md) · [交互版](00_reading/01_map.html)
- [R0.2　遇到 None、Err 和问号，怎样判断后面的代码还会不会执行？](00_reading/02_branches.md) · [交互版](00_reading/02_branches.html)
- [R0.3　怎样从一条测试反推出整段撮合逻辑？](00_reading/03_test.md) · [交互版](00_reading/03_test.html)

## 撮合引擎源码

从请求写入找到真实扫单循环，再追到复制事件和快照。

- [R1.1　沿 gRPC 写入口追到 Raft，错投的订单在哪一层结束？](../match_engine/90_source/01_edge.md) · [交互版](../match_engine/90_source/01_edge.html)
- [R1.2　1000 USDT 的限价单，在哪一行变成 10 枚？](../match_engine/90_source/02_units.md) · [交互版](../match_engine/90_source/02_units.html)
- [R1.3　扫单循环里没有排序，为什么第一张就是最好的？](../match_engine/90_source/03_loop.md) · [交互版](../match_engine/90_source/03_loop.html)
- [R1.4　追一笔溢出成交，从 Fixed 乘法到现货消费拒绝](../match_engine/90_source/04_precision.md) · [交互版](../match_engine/90_source/04_precision.html)
- [R1.5　自己的挂单挡路，全成预检和真实撮合会选同一条路吗？](../match_engine/90_source/05_stp.md) · [交互版](../match_engine/90_source/05_stp.html)
- [R1.6　一条改单为什么会同时出现两个“最新序号”？](../match_engine/90_source/06_amend.md) · [交互版](../match_engine/90_source/06_amend.html)
- [R1.7　冰山展示 4，吃掉 6 后为什么第一张还在队头？](../match_engine/90_source/07_iceberg.md) · [交互版](../match_engine/90_source/07_iceberg.html)
- [R1.8　两张止损同一刻越线，哪一张拿到更好的买价？](../match_engine/90_source/08_stops.md) · [交互版](../match_engine/90_source/08_stops.html)
- [R1.9　跟价委托的参考，为什么看普通最优价却要检查全部对手？](../match_engine/90_source/09_peg.md) · [交互版](../match_engine/90_source/09_peg.html)
- [R1.10　一条日志里先挂、再撤、再改，三个结果怎样排号？](../match_engine/90_source/10_batch.md) · [交互版](../match_engine/90_source/10_batch.html)
- [R1.11　实测六条事件只有五种地址，哪一行重复加了偏移？](../match_engine/90_source/11_ordinals.md) · [交互版](../match_engine/90_source/11_ordinals.html)
- [R1.12　引擎记得提交键，为什么还是给不出上次完整成交？](../match_engine/90_source/12_dedupe.md) · [交互版](../match_engine/90_source/12_dedupe.html)
- [R1.13　WAL 的写回调到了，能保证断电后找回这笔订单吗？](../match_engine/90_source/13_wal.md) · [交互版](../match_engine/90_source/13_wal.html)
- [R1.14　新快照只写了一半，重启为什么还能找到旧簿？](../match_engine/90_source/14_snapshot.md) · [交互版](../match_engine/90_source/14_snapshot.html)
- [R1.15　盘口推送跟不上，为什么不把这次撮合回滚掉？](../match_engine/90_source/15_market.md) · [交互版](../match_engine/90_source/15_market.html)
- [R1.16　重放一万次都一致，怎样发现每次都犯同一个错？](../match_engine/90_source/16_properties.md) · [交互版](../match_engine/90_source/16_properties.html)

## 现货源码

追踪订单、冻结、投递和结算每一步写了什么。

- [R2.1　从 POST /api/v1/orders 跟到 202，谁接下来给引擎发单？](../spot/90_source/01_receipt.md) · [交互版](../spot/90_source/01_receipt.html)
- [R2.2　一张没填价格的市价单，谁替账本补了参考价？](../spot/90_source/02_freeze.md) · [交互版](../spot/90_source/02_freeze.html)
- [R2.3　冻结、订单和待办怎样一起落进账本？](../spot/90_source/03_intent.md) · [交互版](../spot/90_source/03_intent.html)
- [R2.4　两名投递员怎样分工，接手人能知道上次发过吗？](../spot/90_source/04_lease.md) · [交互版](../spot/90_source/04_lease.html)
- [R2.5　同一份回执带着成交和取消，该先退钱吗？](../spot/90_source/05_binding.md) · [交互版](../spot/90_source/05_binding.html)
- [R2.6　查不到那次提交，为什么冻结还在？](../spot/90_source/06_quarantine.md) · [交互版](../spot/90_source/06_quarantine.html)
- [R2.7　先改后撤，撤单到底瞄准哪一个序号？](../spot/90_source/07_cancel.md) · [交互版](../spot/90_source/07_cancel.html)
- [R2.8　改成再买十枚，为什么订单总量变成十四？](../spot/90_source/08_amend.md) · [交互版](../spot/90_source/08_amend.html)
- [R2.9　消费端追到成交，为什么先原地等一会儿？](../spot/90_source/09_ingest.md) · [交互版](../spot/90_source/09_ingest.html)
- [R2.10　收走的一元手续费，最后能从哪张表查到？](../spot/90_source/10_posting.md) · [交互版](../spot/90_source/10_posting.html)
- [R2.11　第二条成交找不到人，第一条要不要保留？](../spot/90_source/11_rollback.md) · [交互版](../spot/90_source/11_rollback.html)
- [R2.12　同一笔交易跨两本账，哪里可能只成功一边？](../spot/90_source/12_routing.md) · [交互版](../spot/90_source/12_routing.html)
- [R2.13　两边都显示四张单，为什么对账仍然失败？](../spot/90_source/13_audit.md) · [交互版](../spot/90_source/13_audit.html)
- [R2.14　实战断点，写进引擎却没绑定，重启后有几张单？](../spot/90_source/14_recovery.md) · [交互版](../spot/90_source/14_recovery.html)

## 永续源码

从准入和仓位更新追到链路外的价格生产与链路内的风控决策。

- [R3.1　从现货划入永续，哪一行允许你真的开始用钱？](../perp/90_source/01_deposit.md) · [交互版](../perp/90_source/01_deposit.html)
- [R3.2　永续已扣，现货没到，能不能再发起一笔？](../perp/90_source/02_withdraw.md) · [交互版](../perp/90_source/02_withdraw.html)
- [R3.3　托管少了一元，系统在哪里挡住新风险？](../perp/90_source/03_backing.md) · [交互版](../perp/90_source/03_backing.html)
- [R3.4　永续下单为何要检查两张不同的票？](../perp/90_source/04_ticket.md) · [交互版](../perp/90_source/04_ticket.html)
- [R3.5　界面算出 30，账本为什么要求至少 60？](../perp/90_source/05_reserve.md) · [交互版](../perp/90_source/05_reserve.html)
- [R3.6　小票上的用户是 8，为什么引擎收到的却是 7？](../perp/90_source/06_dispatch.md) · [交互版](../perp/90_source/06_dispatch.html)
- [R3.7　每笔单独都合法，为什么整页要拒绝？](../perp/90_source/07_projection.md) · [交互版](../perp/90_source/07_projection.html)
- [R3.8　预留了 60，为什么最终仓位只有 30？](../perp/90_source/08_tier.md) · [交互版](../perp/90_source/08_tier.html)
- [R3.9　两次开仓如何合成一个均价，钱包为何没被扣两次？](../perp/90_source/09_open.md) · [交互版](../perp/90_source/09_open.html)
- [R3.10　一笔卖两枚，为什么既实现盈利又产生新空仓？](../perp/90_source/10_flip.md) · [交互版](../perp/90_source/10_flip.html)
- [R3.11　卖得更贵，怎么反倒需要补保证金？](../perp/90_source/11_topup.md) · [交互版](../perp/90_source/11_topup.html)
- [R3.12　两张只减仓单加起来，能不能超过已有仓位？](../perp/90_source/12_reduce.md) · [交互版](../perp/90_source/12_reduce.html)
- [R3.13　只剩六枚的订单，改成八枚究竟该补多少？](../perp/90_source/13_amend.md) · [交互版](../perp/90_source/13_amend.html)
- [R3.14　状态已经取消，迟到的成交为什么还要认？](../perp/90_source/14_late.md) · [交互版](../perp/90_source/14_late.html)
- [R3.15　最新价一直是 60001，标记价格为何涨到 60002？](../perp/90_source/15_mark.md) · [交互版](../perp/90_source/15_mark.html)
- [R3.16　标记从 100 掉到 80，旧挂单是谁撤的？](../perp/90_source/16_checkpoint.md) · [交互版](../perp/90_source/16_checkpoint.html)
- [R3.17　止损价到了，谁把条件变成了真正的订单？](../perp/90_source/17_trigger.md) · [交互版](../perp/90_source/17_trigger.html)
- [R3.18　费率是负万分之一，为什么多头只收到一元？](../perp/90_source/18_funding.md) · [交互版](../perp/90_source/18_funding.html)
- [R3.19　进程在资金费第一块后退出，接手人实际做了什么？](../perp/90_source/19_sweep.md) · [交互版](../perp/90_source/19_sweep.html)
- [R3.20　未扣的资金费已经让仓位变危险，为什么图上的线还没动？](../perp/90_source/20_risk.md) · [交互版](../perp/90_source/20_risk.html)
- [R3.21　价格到 89，为什么先查用户 2，再查 5 和 1？](../perp/90_source/21_candidates.md) · [交互版](../perp/90_source/21_candidates.html)
- [R3.22　扫描出十名危险用户，为什么第一轮只发两份决定？](../perp/90_source/22_budget.md) · [交互版](../perp/90_source/22_budget.html)
- [R3.23　同一页更新两位用户，为什么第二个强平决定会冲突？](../perp/90_source/23_decision.md) · [交互版](../perp/90_source/23_decision.html)
- [R3.24　被强平的一方要卖，系统为什么还要创建一张买单？](../perp/90_source/24_auction.md) · [交互版](../perp/90_source/24_auction.html)
- [R3.25　保险池有 40，为什么只能接两枚，实际却只划了 9.9？](../perp/90_source/25_vault.md) · [交互版](../perp/90_source/25_vault.html)
- [R3.26　真实亏了 110，为什么用户记负 20，保险少 90？](../perp/90_source/26_delta.md) · [交互版](../perp/90_source/26_delta.html)
- [R3.27　缺口 100 走完三层，最后剩下的 20 在哪里？](../perp/90_source/27_waterfall.md) · [交互版](../perp/90_source/27_waterfall.html)
- [R3.28　同一笔成交拆到两个账本，为什么两条消息都写着买？](../perp/90_source/28_bindings.md) · [交互版](../perp/90_source/28_bindings.html)
- [R3.29　三个事件拆成四条命令，写早了会漏哪一笔？](../perp/90_source/29_page_boundary.md) · [交互版](../perp/90_source/29_page_boundary.html)
- [R3.30　刚看到仓位变化，为什么下一次查询宁可等待也不返回旧值？](../perp/90_source/30_consistent_read.md) · [交互版](../perp/90_source/30_consistent_read.html)
- [R3.31　永续快照能打开，为什么还得试下一张只减仓单？](../perp/90_source/31_restore.md) · [交互版](../perp/90_source/31_restore.html)
- [R3.32　结束走读前，亲手证明换主以后下一笔成交也能入账](../perp/90_source/32_leader_change.md) · [交互版](../perp/90_source/32_leader_change.html)
