# 交割合约服务

[全课程路线](../learning_roadmap.md) · [交互首页](../index.html)

以币作抵押，从反向盈亏推到到期价格和最终结账。本服务共 98 课。先学 61 课原理，交付 5 份设计练习，最后用 32 课走读真实实现。

1. [从第一课开始](01_contract/01_receipt.md)。先读单位，播放每一帧，再改条件重算。
2. [独立设计一套服务](09_design/01_spec.md)。可以在课页填写、保存、导出，或在[纸笔设计手册](workbook.md)上作答。
3. [进入本服务的源码走读](90_source/01_listing.md)。如果没有读过 Rust，可以先看[走读准备](../source/README.md)。

**串起服务**　[交割开仓](../architecture.html#path-delivery) · [交割强平](../architecture.html#path-auction) · [交割锁价](../architecture.html#path-settle) · [过账越界](../architecture.html#path-posting)

[到期曲线对比](../expiry.html) · [两本账的故障演练](../recovery.html) · [模块测验](../review.html#check-C1)

![十张各一百美元，入场价两万时折成 0.05 BTC，交割价两万五时折成 0.04 BTC。多头毛利 0.01 BTC，空头对应减少。](../assets/delivery-inverse.svg)

## 交割合约与币本位

先分清交割日、报价方向、张数和抵押币，再从两份到期月份认出不同订单簿。

- [C1.1　买了十张比特币交割合约，到期会收到十枚币吗？](01_contract/01_receipt.md) · [交互版](01_contract/01_receipt.html)
- [C1.2　屏幕上同时写着 20000、100 和 10，哪个数能直接相乘？](01_contract/02_units.md) · [交互版](01_contract/02_units.html)
- [C1.3　钱包 0.05 枚，开完仓只剩 0.04 可用，少掉的币在哪里？](01_contract/03_margin.md) · [交互版](01_contract/03_margin.html)
- [C1.4　「当季」过三个月就变了，我的仓位会跟着改月份吗？](01_contract/04_month.md) · [交互版](01_contract/04_month.html)
- [C1.5　买家没有拿走十枚币，卖家交出了什么？](01_contract/05_pair.md) · [交互版](01_contract/05_pair.html)
- [C1.6　现货 20000，六月合约 20200，贵出的 200 是手续费吗？](01_contract/06_basis.md) · [交互版](01_contract/06_basis.html)
- [C1.7　同样点「买入」，现货、永续、期权和交割分别多出什么？](01_contract/07_compare.md) · [交互版](01_contract/07_compare.html)

## 倒数、均价与损益

用一把美元尺和一把币尺推导反向盈亏，独立算出加仓均价、平仓和翻向。

- [C2.1　为什么币价翻一倍，合约代表的币量就少一半？](02_inverse/01_inverse.md) · [交互版](02_inverse/01_inverse.html)
- [C2.2　把两个倒数相减，怎样得到多头和空头的盈亏？](02_inverse/02_pnl.md) · [交互版](02_inverse/02_pnl.html)
- [C2.3　同样涨跌 20%，多头赚的币为什么少于亏的币？](02_inverse/03_asymmetry.md) · [交互版](02_inverse/03_asymmetry.html)
- [C2.4　手里有 0.05 枚币，怎样用十张空仓理解套期保值？](02_inverse/04_hedge.md) · [交互版](02_inverse/04_hedge.html)
- [C2.5　同样十张，先在两万买，再在三万买，为什么均价是 24000？](02_inverse/05_harmonic.md) · [交互版](02_inverse/05_harmonic.html)
- [C2.6　十张多仓只平四张，钱包、余仓和累计收益怎样同时更新？](02_inverse/06_partial.md) · [交互版](02_inverse/06_partial.html)
- [C2.7　原来空四张，现在买十张，新的六张成本从哪里开始？](02_inverse/07_flip.md) · [交互版](02_inverse/07_flip.html)
- [C2.8　数学上相等的两个式子，为什么末尾差了 30 个最小单位？](02_inverse/08_precision.md) · [交互版](02_inverse/08_precision.html)

## 抵押与分档保证金

从现货托管走到逐仓抵押，逐项核对精度、费率、杠杆档位与可用余额。

- [C3.1　交割账户有 0.05 枚，为什么现货托管也会看到 0.05 枚？](03_margin/01_escrow.md) · [交互版](03_margin/01_escrow.html)
- [C3.2　为什么保证金只差一个聪，也必须向上补齐？](03_margin/02_satoshi.md) · [交互版](03_margin/02_satoshi.html)
- [C3.3　名义量只到第一档，为什么还会受到第三档的杠杆限制？](03_margin/03_tier.md) · [交互版](03_margin/03_tier.html)
- [C3.4　超过最后一档，计算出的初始保证金反而下降，是怎么回事？](03_margin/04_leverage.md) · [交互版](03_margin/04_leverage.html)
- [C3.5　维持保证金为什么还要减去一笔固定金额？](03_margin/05_maintenance.md) · [交互版](03_margin/05_maintenance.html)
- [C3.6　挂单费率写成负数，成交后会收到返佣吗？](03_margin/06_rates.md) · [交互版](03_margin/06_rates.html)
- [C3.7　申请冻结得比最低要求多，为什么有时反而下不了单？](03_margin/07_request.md) · [交互版](03_margin/07_request.html)
- [C3.8　买得更便宜，为什么还要补交 BTC？](03_margin/08_improvement.md) · [交互版](03_margin/08_improvement.html)

## 从下单到仓位

看一笔合约如何通过持久待办和撮合变成仓位，检验撤改、费用和只减仓。

- [C4.1　交易页面的买入按钮亮着，哪些情况仍会被挡住？](04_execution/01_guard.md) · [交互版](04_execution/01_guard.html)
- [C4.2　下单超时后再点一次，怎样避免冻结两份钱？](04_execution/02_intent.md) · [交互版](04_execution/02_intent.html)
- [C4.3　两台投递进程同时工作，谁负责把订单送进撮合？](04_execution/03_lease.md) · [交互版](04_execution/03_lease.html)
- [C4.4　六月和九月的撮合都返回七十七号，怎样找到正确的账本订单？](04_execution/04_binding.md) · [交互版](04_execution/04_binding.html)
- [C4.5　成交四张之后，双方账户各多了什么、少了什么？](04_execution/05_fill.md) · [交互版](04_execution/05_fill.html)
- [C4.6　手里有十张多单，为什么不能同时挂两张各卖七张的只减仓单？](04_execution/06_reduce.md) · [交互版](04_execution/06_reduce.html)
- [C4.7　十张已成交两张，改成五张后，订单总量应该显示多少？](04_execution/07_amend.md) · [交互版](04_execution/07_amend.html)
- [C4.8　撤单成功之后，为什么又补进了两张成交？](04_execution/08_cancel.md) · [交互版](04_execution/08_cancel.html)

## 标记、触发与结算采样

分离成交、指数、标记与交割均价，在缺价、跳价和采样中断时判断可信范围。

- [C5.1　最新价、指数价、标记价、交割价，各自在回答什么？](05_mark/01_prices.md) · [交互版](05_mark/01_prices.html)
- [C5.2　上游断流后，页面明明还有价格，为什么不能继续用？](05_mark/02_provenance.md) · [交互版](05_mark/02_provenance.html)
- [C5.3　同一个跳价，为什么入口接受了，账本却拒绝更新？](05_mark/03_clocks.md) · [交互版](05_mark/03_clocks.html)
- [C5.4　委托已经挂上去了，标记变化后谁来检查旧报价？](05_mark/04_sweep.md) · [交互版](05_mark/04_sweep.html)
- [C5.5　止损线到了，为什么还没有成交？](05_mark/05_trigger.md) · [交互版](05_mark/05_trigger.html)
- [C5.6　两秒钟的窗口怎么会装着三笔每秒一次的样本？](05_mark/06_window.md) · [交互版](05_mark/06_window.html)
- [C5.7　只持续一秒的跳价，为什么可能影响一半的均价？](05_mark/07_mean.md) · [交互版](05_mark/07_mean.html)
- [C5.8　断流一分钟后再读，为什么窗口还说自己健康？](05_mark/08_gap.md) · [交互版](05_mark/08_gap.html)

## 反向合约风险处置

推导多空触线与破产参考，追踪分段拍卖、真实成交、接管和保险。

- [C6.1　账户明明还有钱，为什么这个仓位已经危险了？](06_liquidation/01_health.md) · [交互版](06_liquidation/01_health.html)
- [C6.2　多头的强平参考价 16833.33 是怎样推出来的？](06_liquidation/02_long.md) · [交互版](06_liquidation/02_long.html)
- [C6.3　空头为什么向上触线，押得足够多时还可能没有有限破产价？](06_liquidation/03_short.md) · [交互版](06_liquidation/03_short.html)
- [C6.4　成千上万份仓位，怎样找到这一轮先检查的三个人？](06_liquidation/04_candidates.md) · [交互版](06_liquidation/04_candidates.html)
- [C6.5　健康度只有 0.8，要把十张全部平掉吗？](06_liquidation/05_partial.md) · [交互版](06_liquidation/05_partial.html)
- [C6.6　强平一定按破产价卖出吗？](06_liquidation/06_auction.md) · [交互版](06_liquidation/06_auction.html)
- [C6.7　市场里没人接单，盈利对手和保险池能分别做什么？](06_liquidation/07_counter.md) · [交互版](06_liquidation/07_counter.html)
- [C6.8　实际亏了 0.0125 BTC，用户这一侧只扣 0.01，剩下谁承担？](06_liquidation/08_difference.md) · [交互版](06_liquidation/08_difference.html)

## 交割日的最后一笔钱

走完截止、撤单、锁价、分页交割和摘牌，试着在每一步插入宕机。

- [C7.1　最后交易、合约到期和统一结算为什么分成三个时刻？](07_settlement/01_calendar.md) · [交互版](07_settlement/01_calendar.html)
- [C7.2　停盘之后，挂单和条件单里冻住的钱怎么取回来？](07_settlement/02_pending.md) · [交互版](07_settlement/02_pending.html)
- [C7.3　没有足够的指数样本时，交割价从哪里来？](07_settlement/03_evidence.md) · [交互版](07_settlement/03_evidence.html)
- [C7.4　两台结算进程同时报价，怎样避免一半人按 25000、另一半按 24900？](07_settlement/04_lock.md) · [交互版](07_settlement/04_lock.html)
- [C7.5　第一页处理完刚好断电，重启后会重复打款吗？](07_settlement/05_pages.md) · [交互版](07_settlement/05_pages.html)
- [C7.6　各存 0.05 BTC，为什么多头最后收到 0.059955？](07_settlement/06_statement.md) · [交互版](07_settlement/06_statement.html)
- [C7.7　到期亏损超过余额，收据上的欠缺数字是怎么来的？](07_settlement/07_shortfall.md) · [交互版](07_settlement/07_shortfall.html)
- [C7.8　已经结算和已经摘牌有什么区别，提前结束又怎么办？](07_settlement/08_delist.md) · [交互版](07_settlement/08_delist.html)

## 多单元与恢复

从一笔跨单元成交追到两边入账，验证查询、快照、限流和恢复的边界。

- [C8.1　一笔成交分给两套账，怎样知道两边都收到？](08_operations/01_cells.md) · [交互版](08_operations/01_cells.html)
- [C8.2　两个单元的进度都到 42，为什么仍可能少记两张？](08_operations/02_cursor.md) · [交互版](08_operations/02_cursor.html)
- [C8.3　一页成交无法入账，什么时候该重试，什么时候必须停下来？](08_operations/03_recovery.md) · [交互版](08_operations/03_recovery.html)
- [C8.4　刚刚划入的 BTC，为什么刷新账户又像消失了？](08_operations/04_barrier.md) · [交互版](08_operations/04_barrier.html)
- [C8.5　一次查一行和一次查四千行，能按相同成本限流吗？](08_operations/05_budget.md) · [交互版](08_operations/05_budget.html)
- [C8.6　停机后只恢复余额够不够，快照怎样接上后续日志？](08_operations/06_snapshot.md) · [交互版](08_operations/06_snapshot.html)

## 独立设计交割服务

换一套面值和行情，从产品规格推到验收表，交付可以独立复算的设计。

- [C9.1　如果每张只有五十美元，你能独立写一份交割合约规格吗？](09_design/01_spec.md) · [交互版](09_design/01_spec.html)
- [C9.2　让两条网络连接各断一次，谁能证明八张已经成交？](09_design/02_messages.md) · [交互版](09_design/02_messages.html)
- [C9.3　同一笔冻结，怎样从委托一路追到两张交割收据？](09_design/03_book.md) · [交互版](09_design/03_book.html)
- [C9.4　把标记断流、仓位越线与换机改价放进同一张验收表，怎样写？](09_design/04_fault.md) · [交互版](09_design/04_fault.html)
- [C9.5　换九月合约，第一次算错损益时你能自己找出原因吗？](09_design/05_defense.md) · [交互版](09_design/05_defense.html)

## 交割合约源码

从反向数学函数追到实际调用方，再检查标记、强平、跨单元过账和到期记录。

- [R5.1　当季合约改名时，怎样防止旧配置把停盘的合约重新开市？](90_source/01_listing.md) · [交互版](90_source/01_listing.html)
- [R5.2　一张六万美元的委托，哪两行让总冻结多了一聪？](90_source/02_precise.md) · [交互版](90_source/02_precise.html)
- [R5.3　倒数公式写进 Rust 后，为什么先做的是一次减法？](90_source/03_difference.md) · [交互版](90_source/03_difference.html)
- [R5.4　一笔成交既能平旧仓又能开新仓，均价函数怎样知道该不该运行？](90_source/04_harmonic.md) · [交互版](90_source/04_harmonic.html)
- [R5.5　同一份档位表，初始和维持为何挑出不同的回退值？](90_source/05_tiers.md) · [交互版](90_source/05_tiers.html)
- [R5.6　划入走到一半，哪份记录可以证明用户的钱真的到账了？](90_source/06_bridge.md) · [交互版](90_source/06_bridge.html)
- [R5.7　同样报 21001，为什么有时被价格步长拦住，有时能过价格带？](90_source/07_gateway.md) · [交互版](90_source/07_gateway.html)
- [R5.8　重试怎样穿过只减仓门槛，为什么仍然不能用同一个键改价？](90_source/08_intent.md) · [交互版](90_source/08_intent.html)
- [R5.9　批量下单第一项已经返回待提交，为什么之后根本找不到订单？](90_source/09_batch.md) · [交互版](90_source/09_batch.html)
- [R5.10　提交任务被领走却没回执，怎样核对下一次发送还是同一笔？](90_source/10_dispatch.md) · [交互版](90_source/10_dispatch.html)
- [R5.11　改单金额减少，为什么只记待退，确认送达后还要等一个事件？](90_source/11_amend.md) · [交互版](90_source/11_amend.html)
- [R5.12　账本还显示原价 100，为什么撤单发向了 101？](90_source/12_cancel.md) · [交互版](90_source/12_cancel.html)
- [R5.13　整页含两笔成交，如何证明第二笔出错时第一笔还没有落账？](90_source/13_projection.md) · [交互版](90_source/13_projection.html)
- [R5.14　从十张买入回执往下读，实际持仓押金少于目标时写进了哪个值？](90_source/14_holds.md) · [交互版](90_source/14_holds.html)
- [R5.15　一张卖出止损如何复用原冻结，又避免触发时把多仓卖反？](90_source/15_condition.md) · [交互版](90_source/15_condition.html)
- [R5.16　实盘取价失败后，谁把旧指数留在页面上，又是谁让它退出采样？](90_source/16_publish.md) · [交互版](90_source/16_publish.html)
- [R5.17　同一个视图，为什么 healthy 为真而 qualifies 为假？](90_source/17_window.md) · [交互版](90_source/17_window.html)
- [R5.18　为什么刚写入一个标记检查点，就多出一条撤单待办？](90_source/18_checkpoint.md) · [交互版](90_source/18_checkpoint.html)
- [R5.19　强平线、破产线和健康度，分别在哪一层算？](90_source/19_risk.md) · [交互版](90_source/19_risk.html)
- [R5.20　十张仓位算出要平四张，为什么真正提交的只剩两张？](90_source/20_size.md) · [交互版](90_source/20_size.html)
- [R5.21　破产价 16666.67、对手限价 16667、强平限价 15960，哪个进了撮合？](90_source/21_auction.md) · [交互版](90_source/21_auction.html)
- [R5.22　真实损失和被处置用户的扣款不一样，差的币由谁出？](90_source/22_delta.md) · [交互版](90_source/22_delta.html)
- [R5.23　停盘十五秒后机器重启，为什么又开始普通撤单？](90_source/23_halt.md) · [交互版](90_source/23_halt.html)
- [R5.24　第一份价格怎样成为所有结算进程都必须沿用的条款？](90_source/24_lock.md) · [交互版](90_source/24_lock.html)
- [R5.25　第一次收据已经出了，进程没收到回包，重试会拿到第几页？](90_source/25_pages.md) · [交互版](90_source/25_pages.html)
- [R5.26　怎样用三行断言证明收据里的 153125 聪？](90_source/26_receipt.md) · [交互版](90_source/26_receipt.html)
- [R5.27　正常结算和管理关闭，谁允许跳过摘牌等待？](90_source/27_close.md) · [交互版](90_source/27_close.html)
- [R5.28　同一笔买单最后都读到 42，为什么一次买了四张，一次只有两张？](90_source/28_boundary.md) · [交互版](90_source/28_boundary.html)
- [R5.29　读到一页无法入账的事件，哪几种失败还能等？](90_source/29_ingest.md) · [交互版](90_source/29_ingest.html)
- [R5.30　还有两个并发单位，为什么请求第六十五行就被拒绝？](90_source/30_cost.md) · [交互版](90_source/30_cost.html)
- [R5.31　为什么写入成功后还要带着一个数字去查余额？](90_source/31_read.md) · [交互版](90_source/31_read.html)
- [R5.32　如果第一批交割后停机，快照怎样让第二批接上去？](90_source/32_snapshot.md) · [交互版](90_source/32_snapshot.html)
