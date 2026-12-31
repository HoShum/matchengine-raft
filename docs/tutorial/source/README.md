# Rust 源码走读

[全课程路线](../learning_roadmap.md) · [交互首页](../index.html)

![从 order_system 追到各自产品的账本，再到 match_engine 看撮合与成交。到期期权查 options_ledger，交割合约查 delivery_ledger。用收据和测试核对每位用户。](../assets/rust-trail.svg)

完成原理和毕业设计后进入。本模块共 129 课。先读测试与状态变化，随后查看高亮 Rust。各服务的走读课与原理课放在同一个服务目录。

已经完成某门设计，可以直接进入 [R4 期权](../options/90_source/01_contract.md) 或 [R5 交割合约](../delivery/90_source/01_listing.md)。想比较回报失败后的处理，从[同一故障的两本账](../recovery.html#fault-unbound)出发，再回到两条写入路径。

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

## 期权源码

从合约与定价开始，逐站对照报价、撮合回流、健康度、强制处置与到期结算。

- [R4.1　把一张三月看涨写进系统，为什么要准备三个不同的编号？](../options/90_source/01_contract.md) · [交互版](../options/90_source/01_contract.html)
- [R4.2　期权链第一行不见了，应该查目录、报价还是分页？](../options/90_source/02_chain.md) · [交互版](../options/90_source/02_chain.html)
- [R4.3　估值函数算出 10.4506，怎样不用背公式也能逐行验算？](../options/90_source/03_price.md) · [交互版](../options/90_source/03_price.html)
- [R4.4　定价器和行情表的 Vega 都是 37.52，为什么仍然不能直接照抄？](../options/90_source/04_greeks.md) · [交互版](../options/90_source/04_greeks.html)
- [R4.5　隐含波动率返回了 500%，为什么还要把价格重新算一遍？](../options/90_source/05_iv.md) · [交互版](../options/90_source/05_iv.html)
- [R4.6　买一五元、卖一三元、上次成交四元，为什么独立取中点有值，完整估值却拒绝？](../options/90_source/06_mid.md) · [交互版](../options/90_source/06_mid.html)
- [R4.7　三家都报 120，为什么第一轮仍然沿用 100？](../options/90_source/07_sources.md) · [交互版](../options/90_source/07_sources.html)
- [R4.8　两层风险金额都写 1747.50，为什么要先运行二十次估值？](../options/90_source/08_stress.md) · [交互版](../options/90_source/08_stress.html)
- [R4.9　风险版本从七升到八，为什么合约 31 的标记反而没了？](../options/90_source/09_checkpoint.md) · [交互版](../options/90_source/09_checkpoint.html)
- [R4.10　现货扣了八百，期权还没到账，哪一条记录决定下一步？](../options/90_source/10_bridge.md) · [交互版](../options/90_source/10_bridge.html)
- [R4.11　报价要冻结 404，实际只花了 383.80，差价什么时候回来？](../options/90_source/11_buyer.md) · [交互版](../options/90_source/11_buyer.html)
- [R4.12　卖出一张收四百，为什么仓位却要求初始 2200、维持 1398？](../options/90_source/12_writer.md) · [交互版](../options/90_source/12_writer.html)
- [R4.13　按一张询价却看到最多四张，点四张下单为什么报持仓超限？](../options/90_source/13_limits.md) · [交互版](../options/90_source/13_limits.html)
- [R4.14　版本差五、时间差五秒、保证金多一元，哪一个会拦住卖单？](../options/90_source/14_epoch.md) · [交互版](../options/90_source/14_epoch.html)
- [R4.15　下单请求在路上丢了回包，重发为何没有第二笔冻结？](../options/90_source/15_intent.md) · [交互版](../options/90_source/15_intent.html)
- [R4.16　领走任务的进程消失了，第二台机器怎样把订单送到正确的簿？](../options/90_source/16_dispatch.md) · [交互版](../options/90_source/16_dispatch.html)
- [R4.17　改成五元再买三张，为什么订单总量变成四张？](../options/90_source/17_amend.md) · [交互版](../options/90_source/17_amend.html)
- [R4.18　改完立刻撤，投递进程如何知道该撤 17 还是 18？](../options/90_source/18_cancel.md) · [交互版](../options/90_source/18_cancel.html)
- [R4.19　一页回执被拒了，为什么卖方已经拿到第一笔四百？](../options/90_source/19_page.md) · [交互版](../options/90_source/19_page.html)
- [R4.20　一张多仓卖了三张，怎么查到已实现两百和新空仓四千四保证金？](../options/90_source/20_flip.md) · [交互版](../options/90_source/20_flip.html)
- [R4.21　撤单已经退钱，迟到成交又去哪找保证金？](../options/90_source/21_cash.md) · [交互版](../options/90_source/21_cash.html)
- [R4.22　同一份合约的未平仓量，为什么源码里真的能读到三个数字？](../options/90_source/22_interest.md) · [交互版](../options/90_source/22_interest.html)
- [R4.23　可用从五百变两百，健康度没变，为什么下一次报价却让它跌破一？](../options/90_source/23_health.md) · [交互版](../options/90_source/23_health.html)
- [R4.24　合约 31 总有人触线，32 和 33 怎样轮到检查？](../options/90_source/24_scan.md) · [交互版](../options/90_source/24_scan.html)
- [R4.25　期权空头已经越线，为什么第一轮只有撤单，第二轮可能连强平都没有？](../options/90_source/25_close.md) · [交互版](../options/90_source/25_close.html)
- [R4.26　回购一千、费用十、罚金二十，手上只有九百，最后缺多少？](../options/90_source/26_deficit.md) · [交互版](../options/90_source/26_deficit.html)
- [R4.27　已经过了期权到期时刻，为什么进程还在撤单？](../options/90_source/27_halt.md) · [交互版](../options/90_source/27_halt.html)
- [R4.28　证据写着三路，109.9、110.1 和 150 为什么最后锁成 110？](../options/90_source/28_price.md) · [交互版](../options/90_source/28_price.html)
- [R4.29　期权第二页晚了一秒，为什么改时刻可以、改价格不行？](../options/90_source/29_cursor.md) · [交互版](../options/90_source/29_cursor.html)
- [R4.30　买方到账 990，卖方只出了 900，怎样解释清算账户和三十元缺口？](../options/90_source/30_receipts.md) · [交互版](../options/90_source/30_receipts.html)
- [R4.31　期权链需要提前换期，管理关闭能不能改掉已经锁定的 110？](../options/90_source/31_admin.md) · [交互版](../options/90_source/31_admin.html)
- [R4.32　新节点第一次上线时旧日志已清，如何证明它接住了半条期权链？](../options/90_source/32_restore.md) · [交互版](../options/90_source/32_restore.html)

## 交割合约源码

从反向数学函数追到实际调用方，再检查标记、强平、跨单元过账和到期记录。

- [R5.1　当季合约改名时，怎样防止旧配置把停盘的合约重新开市？](../delivery/90_source/01_listing.md) · [交互版](../delivery/90_source/01_listing.html)
- [R5.2　一张六万美元的委托，哪两行让总冻结多了一聪？](../delivery/90_source/02_precise.md) · [交互版](../delivery/90_source/02_precise.html)
- [R5.3　倒数公式写进 Rust 后，为什么先做的是一次减法？](../delivery/90_source/03_difference.md) · [交互版](../delivery/90_source/03_difference.html)
- [R5.4　一笔成交既能平旧仓又能开新仓，均价函数怎样知道该不该运行？](../delivery/90_source/04_harmonic.md) · [交互版](../delivery/90_source/04_harmonic.html)
- [R5.5　同一份档位表，初始和维持为何挑出不同的回退值？](../delivery/90_source/05_tiers.md) · [交互版](../delivery/90_source/05_tiers.html)
- [R5.6　划入走到一半，哪份记录可以证明用户的钱真的到账了？](../delivery/90_source/06_bridge.md) · [交互版](../delivery/90_source/06_bridge.html)
- [R5.7　同样报 21001，为什么有时被价格步长拦住，有时能过价格带？](../delivery/90_source/07_gateway.md) · [交互版](../delivery/90_source/07_gateway.html)
- [R5.8　重试怎样穿过只减仓门槛，为什么仍然不能用同一个键改价？](../delivery/90_source/08_intent.md) · [交互版](../delivery/90_source/08_intent.html)
- [R5.9　批量下单第一项已经返回待提交，为什么之后根本找不到订单？](../delivery/90_source/09_batch.md) · [交互版](../delivery/90_source/09_batch.html)
- [R5.10　提交任务被领走却没回执，怎样核对下一次发送还是同一笔？](../delivery/90_source/10_dispatch.md) · [交互版](../delivery/90_source/10_dispatch.html)
- [R5.11　改单金额减少，为什么只记待退，确认送达后还要等一个事件？](../delivery/90_source/11_amend.md) · [交互版](../delivery/90_source/11_amend.html)
- [R5.12　账本还显示原价 100，为什么撤单发向了 101？](../delivery/90_source/12_cancel.md) · [交互版](../delivery/90_source/12_cancel.html)
- [R5.13　整页含两笔成交，如何证明第二笔出错时第一笔还没有落账？](../delivery/90_source/13_projection.md) · [交互版](../delivery/90_source/13_projection.html)
- [R5.14　从十张买入回执往下读，实际持仓押金少于目标时写进了哪个值？](../delivery/90_source/14_holds.md) · [交互版](../delivery/90_source/14_holds.html)
- [R5.15　一张卖出止损如何复用原冻结，又避免触发时把多仓卖反？](../delivery/90_source/15_condition.md) · [交互版](../delivery/90_source/15_condition.html)
- [R5.16　实盘取价失败后，谁把旧指数留在页面上，又是谁让它退出采样？](../delivery/90_source/16_publish.md) · [交互版](../delivery/90_source/16_publish.html)
- [R5.17　同一个视图，为什么 healthy 为真而 qualifies 为假？](../delivery/90_source/17_window.md) · [交互版](../delivery/90_source/17_window.html)
- [R5.18　为什么刚写入一个标记检查点，就多出一条撤单待办？](../delivery/90_source/18_checkpoint.md) · [交互版](../delivery/90_source/18_checkpoint.html)
- [R5.19　强平线、破产线和健康度，分别在哪一层算？](../delivery/90_source/19_risk.md) · [交互版](../delivery/90_source/19_risk.html)
- [R5.20　十张仓位算出要平四张，为什么真正提交的只剩两张？](../delivery/90_source/20_size.md) · [交互版](../delivery/90_source/20_size.html)
- [R5.21　破产价 16666.67、对手限价 16667、强平限价 15960，哪个进了撮合？](../delivery/90_source/21_auction.md) · [交互版](../delivery/90_source/21_auction.html)
- [R5.22　真实损失和被处置用户的扣款不一样，差的币由谁出？](../delivery/90_source/22_delta.md) · [交互版](../delivery/90_source/22_delta.html)
- [R5.23　停盘十五秒后机器重启，为什么又开始普通撤单？](../delivery/90_source/23_halt.md) · [交互版](../delivery/90_source/23_halt.html)
- [R5.24　第一份价格怎样成为所有结算进程都必须沿用的条款？](../delivery/90_source/24_lock.md) · [交互版](../delivery/90_source/24_lock.html)
- [R5.25　第一次收据已经出了，进程没收到回包，重试会拿到第几页？](../delivery/90_source/25_pages.md) · [交互版](../delivery/90_source/25_pages.html)
- [R5.26　怎样用三行断言证明收据里的 153125 聪？](../delivery/90_source/26_receipt.md) · [交互版](../delivery/90_source/26_receipt.html)
- [R5.27　正常结算和管理关闭，谁允许跳过摘牌等待？](../delivery/90_source/27_close.md) · [交互版](../delivery/90_source/27_close.html)
- [R5.28　同一笔买单最后都读到 42，为什么一次买了四张，一次只有两张？](../delivery/90_source/28_boundary.md) · [交互版](../delivery/90_source/28_boundary.html)
- [R5.29　读到一页无法入账的事件，哪几种失败还能等？](../delivery/90_source/29_ingest.md) · [交互版](../delivery/90_source/29_ingest.html)
- [R5.30　还有两个并发单位，为什么请求第六十五行就被拒绝？](../delivery/90_source/30_cost.md) · [交互版](../delivery/90_source/30_cost.html)
- [R5.31　为什么写入成功后还要带着一个数字去查余额？](../delivery/90_source/31_read.md) · [交互版](../delivery/90_source/31_read.html)
- [R5.32　如果第一批交割后停机，快照怎样让第二批接上去？](../delivery/90_source/32_snapshot.md) · [交互版](../delivery/90_source/32_snapshot.html)
