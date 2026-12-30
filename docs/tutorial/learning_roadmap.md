# 一笔买单，怎样变成余额或仓位？

小林想以每枚不超过 102 USDT 的价格买 3 枚 X。卖家甲愿意以 99 卖 2 枚，乙愿意以 102 卖 1 枚。带着这两张成交小票，走进撮合引擎、现货账本和永续账本。

## 先扮演撮合员

把愿意卖的价格从低到高排列。先在 99 取走 2 枚，再在 102 取走 1 枚。小林最多愿意花 306，实际成交金额为 **2 × 99 + 1 × 102 = 300 USDT**。均价是 300 ÷ 3 = 100。假如下一档卖家要 103，即使还有需求也得停下来。引擎回答的是「谁和谁，以什么价格，成交多少」。

<!-- lab sweep -->

**动手试一试**　先把数量从 3 改到 5。保持 102 的限价，观察还有几枚在等。再试试把同一笔订单改成必须立刻全部成交。

遇到生词，可以点右上角「目录」里的「查术语」，在原页看例子。也可打开[中英术语词典](glossary.md)，按主题浏览。

完成后打开[跨服务逐笔调试台](replay.md)。把一笔现货订单放慢到 11 步，再主动丢掉引擎回执，看看哪一步要等待，哪一步能重试。

## 再扮演两位会计

在两个独立市场重复这笔交易。假设从零仓位开始，账户资金充足，忽略手续费和资金费，永续采用线性逐仓模式。两边使用相同的示例报价，订单不会跨产品互相撮合。

| 你要解释的事 | 现货 | 永续 |
| --- | --- | --- |
| 下单前先留什么 | 按限价预留 306 USDT | 5 倍杠杆时按限价预留 61.2 USDT |
| 两笔成交后 | 交付 300，收到 3 X，释放 6 | 仓位 +3，均价 100，初始保证金共 60 |
| 参考价降到 90 | 仍持有 3 X，按此估值 270 | 浮亏 30，逐仓权益剩 30，还要核对维持要求 |
| 怎样确认结果 | 读订单、成交和资产明细 | 读订单、仓位、抵押与风险视图 |

## 最后扮演系统设计者

打开[服务关系图](architecture.md)试一次「先猜接收方」，再关掉图，在白纸上画出五个角色。下单服务接收票据，产品账本预留资金并登记待办，投递员把命令送进对应引擎，撮合引擎产生有序事件，消费程序把事件交回账本。再画第二条线，公共行情把盘口和成交送给围观者。两条线到达的时间可以不同。**能看到价格变化，并不能证明自己的订单已经入账。**

![下单入口交给产品账本，投递程序领取待办送入独立的撮合引擎。成交由消费程序带回账本。公共行情可以先到。](assets/order-flow.svg)

每个模块末尾都有[三道换题测验](review.md)。先凭自己的理解作答，核对后可以直接返回相应一课，再试一次。

学原理时可以把源码折起来。每课先预测下一步，按动画逐笔复核，用实验改变一个条件，再合上答案完成设计题。设计部分给出参考状态表、故障用例与验收标准。带着自己的规则到[方案验收台](design/acceptance.md)跑 30 个反例，找出最早出现的差异。最后集中读 Rust 源码，看一条真实分支怎样落实前面的承诺。

教学单位 X 是虚构资产，USDT 是示例计价单位。除特别说明外，例题忽略费用、采用独立初始快照。所有互动只在本地计算，不接真实账户或行情。涉及生产环境的权限、合规、托管与独立审计需另行设计。

<!-- course navigation -->

## 学习路线

共 200 课，按下列顺序从原理走到设计和源码。每课配有同名 HTML 交互版。

### 先学会读一笔订单

把价格、数量、风险和服务边界放进一张图。

**F1　一笔订单的旅程**　先分清下单、成交和入账，再看一张订单能交给谁。

- [F1.1　出价 102 买 3 枚，为什么只花了 300？](00_foundations/01_ticket.md)
- [F1.2　买 3 枚和花 300，差在哪个单位？](00_foundations/02_units.md)
- [F1.3　两次点「买入」，为什么只有一次收到 X？](00_foundations/03_two_markets.md)
- [F1.4　页面显示「已受理」，钱和订单分别在哪里？](00_foundations/04_pipeline.md)
- [F1.5　一笔订单为什么要有这么多编号？](00_foundations/05_identity.md)
- [F1.6　怎么证明没有多出一枚币？](00_foundations/06_invariants.md)

### 撮合引擎

用纸笔排出先后顺序，写出能够重放的订单簿。

**E1　搭一张订单簿**　从两张报价单出发，手排买卖两侧，再找出下一位对手。

- [E1.1　买一是 98，卖一是 99，哪一个才是市场价？](match_engine/01_book/01_spread.md)
- [E1.2　早来的甲，为什么会排在丙后面？](match_engine/01_book/02_priority.md)
- [E1.3　能记两位小数，为什么 99.25 还会被拒？](match_engine/01_book/03_grid.md)
- [E1.4　同样填 150.005，为什么买和卖差一小手？](match_engine/01_book/04_quote_volume.md)
- [E1.5　把几个合法选项勾在一起，订单还合法吗？](match_engine/01_book/05_admission.md)

**E2　成交与余量**　逐笔消耗数量，比较限价、市价和不同的剩余处理。

- [E2.1　买方肯出 105，为什么第一笔按 99 成交？](match_engine/02_execution/01_sweep.md)
- [E2.2　市价买入，看到 99 就能全按 99 买到吗？](match_engine/02_execution/02_slippage.md)
- [E2.3　想买 5 枚却只有 3 枚可买，怎么办？](match_engine/02_execution/03_time_in_force.md)
- [E2.4　买单碰到自己的卖单，谁应该退出？](match_engine/02_execution/04_self_trade.md)
- [E2.5　手续费 0.1%，到底乘 2 还是乘 200？](match_engine/02_execution/05_fees.md)
- [E2.6　小票上金额为零，能当作免费成交吗？](match_engine/02_execution/06_exact_values.md)

**E3　排队资格与特殊单**　改变价格、时间和身份，看哪些单能继续留在簿上。

- [E3.1　按下撤单的那一刻，原单还可能成交吗？](match_engine/03_lifecycle/01_cancel.md)
- [E3.2　同价减量能保留位置，为什么加量要重排？](match_engine/03_lifecycle/02_amend.md)
- [E3.3　过期时刻到了，谁把挂单从簿上拿走？](match_engine/03_lifecycle/03_expiry.md)
- [E3.4　只能看到 3 枚，为什么一口能买到 7 枚？](match_engine/03_lifecycle/04_iceberg.md)
- [E3.5　止损触发在 95，为什么实际只卖到 93？](match_engine/03_lifecycle/05_stop.md)
- [E3.6　跟踪止损为什么只往一个方向移动？](match_engine/03_lifecycle/06_trailing.md)
- [E3.7　挂单自动跟价，为什么不能拿自己当基准？](match_engine/03_lifecycle/07_peg.md)
- [E3.8　市价扫完还有余量，能按最后那一口继续等吗？](match_engine/03_lifecycle/08_market_to_limit.md)

**E4　确定性与复制**　把一次内存交易变成可恢复、有顺序、可以安全重试的事实。

- [E4.1　同是 X/USDT，为什么要有两张订单簿？](match_engine/04_replication/01_partition.md)
- [E4.2　三台机器都能撮合，谁说哪张单先来？](match_engine/04_replication/02_raft.md)
- [E4.3　重放昨天的订单，怎样得到同一张簿？](match_engine/04_replication/03_apply.md)
- [E4.4　把三张单装进一次提交，失败也要一起退吗？](match_engine/04_replication/04_batch.md)
- [E4.5　引擎已经成交，回执丢了，重发会再买一次吗？](match_engine/04_replication/05_idempotency.md)
- [E4.6　说「写进日志」时，数据离断电安全还有多远？](match_engine/04_replication/06_wal.md)
- [E4.7　一张订单簿截图，能让引擎原样复活吗？](match_engine/04_replication/07_snapshot.md)
- [E4.8　刚刚撤单成功，换个节点为什么又看见原单？](match_engine/04_replication/08_reads.md)

**E5　从引擎读结果**　分开看记账事件、公共行情和一致性读，组装最小引擎。

- [E5.1　一张订单产生三条记录，翻页时怎样一条不漏？](match_engine/05_outputs/01_events.md)
- [E5.2　行情屏掉了一帧，要让撮合一起停下来吗？](match_engine/05_outputs/02_market_data.md)
- [E5.3　一个请求能装 128 张单，限流只数请求够吗？](match_engine/05_outputs/03_admission.md)
- [E5.4　从空白开始，能不能造一张可回放的订单簿？](match_engine/05_outputs/04_workbench.md)

### 现货服务

从冻结走到账务分录，再处理超时、重试和对账。

**S1　资产、账户与冻结**　从存入第一笔钱开始，按币种检查每次资金搬动。

- [S1.1　第一笔 500 USDT 存进来，谁的余额会是负数？](spot/01_assets/01_accounts.md)
- [S1.2　同一张存款凭证来了两遍，怎么只加一次钱？](spot/01_assets/02_external.md)
- [S1.3　钱包里有 500，为什么第二笔 200 的订单发不出去？](spot/01_assets/03_hold.md)
- [S1.4　钱对得上，怎么还会是一本坏账？](spot/01_assets/04_audit.md)

**S2　从票据到持久意图**　推算最坏占用，区分下单预览、受理凭据和执行结果。

- [S2.1　用户点买入之前，哪一层该先说「不行」？](spot/02_admission/01_preflight.md)
- [S2.2　限价买 3 枚，为什么有时要留 306.31？](spot/02_admission/02_freeze.md)
- [S2.3　市价单没填价格，系统凭什么先冻结 309.33？](spot/02_admission/03_protection.md)
- [S2.4　冻结、订单、发件箱，为什么必须一起写？](spot/02_admission/04_intent.md)
- [S2.5　返回 202 后，前端下一次应该查什么？](spot/02_admission/05_receipt.md)
- [S2.6　订单改过价之后，第一次请求的重试还算原单吗？](spot/02_admission/06_keys.md)

**S3　投递、绑定与竞争**　在两个独立提交点之间处理宕机、撤单和改单。

- [S3.1　两个投递员都看见同一条待办，谁去发？](spot/03_dispatch/01_lease.md)
- [S3.2　有了引擎序号，为什么还不能一律标记「已挂单」？](spot/03_dispatch/02_binding.md)
- [S3.3　三天前的提交查不到，重发一次安全吗？](spot/03_dispatch/03_quarantine.md)
- [S3.4　用户点了撤单，为什么一秒后仍然收到成交？](spot/03_dispatch/04_cancel.md)
- [S3.5　改单期间旧价成交了，新的冻结还够用吗？](spot/03_dispatch/05_amend.md)
- [S3.6　刚提交改价又反悔，应该撤哪一个序号？](spot/03_dispatch/06_crossed.md)

**S4　逐笔清算与入账**　把成交拆成买卖两边，算清手续费、尾差和价格改善。

- [S4.1　一笔成交到底要改哪四个余额？](spot/04_settlement/01_two_legs.md)
- [S4.2　买到 2 枚为什么只收到 1.998？费用去了哪里？](spot/04_settlement/02_fee_account.md)
- [S4.3　第一笔便宜了 6，为什么可用余额还没涨？](spot/04_settlement/03_improvement.md)
- [S4.4　实际要付 315，只冻了 309.33，谁补这 5.67？](spot/04_settlement/04_shortfall.md)
- [S4.5　第二笔坏了，第一笔已经写过的钱怎样收回来？](spot/04_settlement/05_undo.md)
- [S4.6　现货实训，独立复原一张丢过两次回复的买单](spot/04_settlement/06_spot_desk.md)

**S5　消费、恢复与对账**　制造丢回复、乱序和超窗，看系统在什么证据下能继续。

- [S5.1　重启后从第几条继续？只记日志号会漏掉谁？](spot/05_recovery/01_cursor.md)
- [S5.2　成交比绑定先到，为什么先等几秒才限制新订单？](spot/05_recovery/02_grace.md)
- [S5.3　书签已经掉出保留窗口，能不能直接从最新一条继续？](spot/05_recovery/03_archive.md)
- [S5.4　两本清单各自都对，为什么放在一起会多出一张订单？](spot/05_recovery/04_reconcile.md)
- [S5.5　买家与卖家在两本账上，只成功一边怎么办？](spot/05_recovery/05_cells.md)
- [S5.6　余额从 194 跳回 500，是退款还是旧画面？](spot/05_recovery/06_read_view.md)

### 永续服务

从抵押与仓位算到标记价格、资金费和强平。

**P1　永续合约与逐仓**　先理解为什么没收到币，再学会计算名义价值和保证金。

- [P1.1　在永续市场买 3 枚，为什么没有 3 枚可以提走？](perp/01_contract/01_exposure.md)
- [P1.2　价格涨了 4，为什么多头赚 12，空头亏 12？](perp/01_contract/02_pnl.md)
- [P1.3　用 60 承担 300 的风险，5 倍杠杆究竟放大了什么？](perp/01_contract/03_leverage.md)
- [P1.4　账户冻结 60，仓位保证金也是 60，要把它们加起来吗？](perp/01_contract/04_isolated.md)
- [P1.5　从零定义一份 X 永续合约，要填哪些规则？](perp/01_contract/05_spec.md)
- [P1.6　选择 10 倍却被要求交 60，风险档位怎样生效？](perp/01_contract/06_tiers.md)

**P2　抵押桥与订单准入**　跟一笔 USDT 穿过两本账，再给风险敞口设上限。

- [P2.1　从现货划 200 到永续，钱为什么先到托管账户？](perp/02_collateral/01_bridge_in.md)
- [P2.2　想划回 100，为什么永续钱包有 200 也会失败？](perp/02_collateral/02_bridge_out.md)
- [P2.3　桥接扣款返回「重复」，能当作已经扣成功吗？](perp/02_collateral/03_evidence.md)
- [P2.4　所有钱包自己都平，托管为什么还会差 30？](perp/02_collateral/04_backing.md)
- [P2.5　引擎支持冰山和跟踪单，永续入口为什么要拒绝？](perp/02_collateral/05_ticket.md)
- [P2.6　按 5 倍买 3 枚，61.2 之外还要留多少钱？](perp/02_collateral/06_reserve.md)
- [P2.7　永续订单里写着别人的用户号，投递员应该相信谁？](perp/02_collateral/07_dispatch.md)

**P3　仓位的完整生命周期**　从第一笔开仓，走到加仓、减仓、全平、翻向与只减仓。

- [P3.1　同一笔卖出为什么既能平多，又能开空？](perp/03_position/01_split.md)
- [P3.2　先买 2 枚 99，再买 1 枚 102，均价为什么不是 100.5？](perp/03_position/02_entry.md)
- [P3.3　平掉三分之一，可用多了 30，究竟赚了多少？](perp/03_position/03_reduce.md)
- [P3.4　最后一份仓位平完了，为什么还会剩一分钱？](perp/03_position/04_dust.md)
- [P3.5　从多 3 翻成空 2，哪部分盈亏应该结清？](perp/03_position/05_flip.md)
- [P3.6　空头卖到了更高价格，为什么反而要补保证金？](perp/03_position/06_better_sell.md)
- [P3.7　仓位只有 3，为什么不能同时挂两张卖 2 的只减仓？](perp/03_position/07_reduce_only.md)
- [P3.8　只剩 2 枚待成交，改单为什么不能照抄最初的 101？](perp/03_position/08_resize.md)
- [P3.9　已经显示已取消，还会补记更早的成交吗？](perp/03_position/09_late_fill.md)
- [P3.10　两笔成交分别都不超量，放进同一页为什么失败？](perp/03_position/10_projection.md)
- [P3.11　两个人各开 3 枚，这个项目的持仓统计为什么增加 6？](perp/03_position/11_interest.md)
- [P3.12　永续实训，七步把 500 变成一份可核验的流水](perp/03_position/12_perp_desk.md)

**P4　价格与条件单**　分辨三种价格，再推导异常行情下的保护和触发决策。

- [P4.1　最新成交跌到 85，为什么仓位面板还用 99.9 估值？](perp/04_mark/01_three_prices.md)
- [P4.2　五个来源里有一个停更、一个报了 150，还能信谁？](perp/04_mark/02_sources.md)
- [P4.3　指数不动，合约突然贵了 10，标记要跟多少？](perp/04_mark/03_ema.md)
- [P4.4　60,000、60,003、60,001，最终标记为什么取中间那个？](perp/04_mark/04_median.md)
- [P4.5　价格仍在跳动，为什么新增限价单突然被拒？](perp/04_mark/05_gate.md)
- [P4.6　每秒更新许多次的标记价，要不要全部写进复制日志？](perp/04_mark/06_checkpoint.md)
- [P4.7　止盈挂在 110，止损放在 95，谁负责等价格到达？](perp/04_mark/07_conditional.md)
- [P4.8　止损触发的那一刻，用户刚好自己平仓了怎么办？](perp/04_mark/08_decision.md)

**P5　资金费与分块结算**　算一次多空转移，处理跨期变仓、断点和付款缺口。

- [P5.1　已经交了交易手续费，为什么持有不动还会收付资金费？](perp/05_funding/01_funding.md)
- [P5.2　年化、八小时和一小时，0.1% 究竟乘几次？](perp/05_funding/02_rate.md)
- [P5.3　资金费率是百分比，为什么账本还存一个会增减的价格数字？](perp/05_funding/03_index.md)
- [P5.4　结算任务还没轮到我，此刻平仓能避开本期资金费吗？](perp/05_funding/04_resize.md)
- [P5.5　一百万个仓位到点一起结算，为什么要按用户分块？](perp/05_funding/05_chunks.md)
- [P5.6　把第一期结算停在中间，恢复时到底读第一期还是第二期？](perp/05_funding/06_restart.md)
- [P5.7　多头该付 0.30，仓位只剩 0.12，空头能收到多少？](perp/05_funding/07_deficit.md)

**P6　维持保证金与强平**　沿风险阈值、候选索引、拍卖、保险与分摊处理亏损。

- [P6.1　钱包还剩 440，为什么这一份仓位已经危险？](perp/06_liquidation/01_equity.md)
- [P6.2　强平价 80.81 和破产价 80 是怎样推出来的？](perp/06_liquidation/02_lines.md)
- [P6.3　价格跳了一下，怎样从百万仓位里找出需要检查的人？](perp/06_liquidation/03_ladder.md)
- [P6.4　一份 10 枚的仓位出险，怎样估算先平几枚？](perp/06_liquidation/04_partial.md)
- [P6.5　同一秒有一千个危险仓位，为什么不能全部发出去？](perp/06_liquidation/05_budget.md)
- [P6.6　风险进程说要强平 4 枚，账本为什么最后只允许 2 枚？](perp/06_liquidation/06_permission.md)
- [P6.7　已经决定强平，能按任何价格卖出吗？](perp/06_liquidation/07_ioc.md)
- [P6.8　强平卖单到达前，为什么先为盈利空头准备买单？](perp/06_liquidation/08_counterparty.md)
- [P6.9　没有足够的盈利对手，保险池有 40，最多接几枚？](perp/06_liquidation/09_vault.md)
- [P6.10　实际亏了 110，强平结算为何只记给用户 20？](perp/06_liquidation/10_settlement.md)
- [P6.11　保险只剩 30，剩余的 70 由谁承担？](perp/06_liquidation/11_waterfall.md)
- [P6.12　强平单没成交，为什么不能每次看到低价就再发一张？](perp/06_liquidation/12_retry.md)
- [P6.13　实验 · 连续两次强平，能把每一笔钱对上吗？](perp/06_liquidation/13_lab.md)

**P7　多账本与故障恢复**　让成交双方分属不同单元，推演单边成功之后的修复。

- [P7.1　同一个合约只撮合一次，怎么知道找哪本账？](perp/07_scale/01_binding.md)
- [P7.2　成交要拆成两份，手续费和方向各写给谁？](perp/07_scale/02_split.md)
- [P7.3　为什么页尾要再发一张空的入账指令？](perp/07_scale/03_page.md)
- [P7.4　一边成功一边断线，重启后从 100 还是 120 继续？](perp/07_scale/04_resume.md)
- [P7.5　查一份 4,096 行的风险列表，为什么比查账户贵 65 倍？](perp/07_scale/05_reads.md)
- [P7.6　刚写到 72，换了领导节点却只读到 70，页面该怎么办？](perp/07_scale/06_fresh.md)
- [P7.7　恢复了全部余额，为什么还可能多卖出两枚？](perp/07_scale/07_snapshot.md)

### 从白纸设计交易系统

用接口、状态表、账本和故障测试交付自己的方案。

**D1　毕业设计 · 从零交付**　先独立画图和对账，再对照设计稿、失败用例与评分标准。

- [D1.1　毕业设计一 · 给两个市场写下可以验收的规则](design/01_blueprint/01_charter.md)
- [D1.2　毕业设计二 · 一张图讲清谁拥有写入权](design/01_blueprint/02_boundaries.md)
- [D1.3　毕业设计三 · 写出别人能安全重试的下单接口](design/01_blueprint/03_contract.md)
- [D1.4　毕业设计四 · 交付一个不用钱包也能测试的撮合器](design/01_blueprint/04_engine.md)
- [D1.5　毕业设计五 · 从一张现货订单生成可审计的两币流水](design/01_blueprint/05_spot.md)
- [D1.6　毕业设计六 · 用相同成交交付永续的全套风险计算](design/01_blueprint/06_perp.md)
- [D1.7　毕业设计七 · 接手一笔用户说“没买到”的故障单](design/01_blueprint/07_incident.md)
- [D1.8　毕业设计八 · 两本账都平，为什么审计仍不通过？](design/01_blueprint/08_reconcile.md)
- [D1.9　毕业设计九 · 算一算，消费停 18 秒还能不能追上？](design/01_blueprint/09_capacity.md)
- [D1.10　毕业答辩 · 换掉盘口，还能从零设计一遍吗？](design/01_blueprint/10_defense.md)

### Rust 源码走读

沿实际调用链找证据，读一段实现，再用测试检验推断。

**R0　走读准备**　只学习读懂本项目必要的 Rust 语法和验证方法。

- [R0.1　第一次读 Rust，先从哪一行认出手里的订单？](source/00_reading/01_map.md)
- [R0.2　遇到 None、Err 和问号，怎样判断后面的代码还会不会执行？](source/00_reading/02_branches.md)
- [R0.3　怎样从一条测试反推出整段撮合逻辑？](source/00_reading/03_test.md)

**R1　撮合引擎源码**　从请求写入找到真实扫单循环，再追到复制事件和快照。

- [R1.1　沿 gRPC 写入口追到 Raft，错投的订单在哪一层结束？](match_engine/90_source/01_edge.md)
- [R1.2　1000 USDT 的限价单，在哪一行变成 10 枚？](match_engine/90_source/02_units.md)
- [R1.3　扫单循环里没有排序，为什么第一张就是最好的？](match_engine/90_source/03_loop.md)
- [R1.4　追一笔溢出成交，从 Fixed 乘法到现货消费拒绝](match_engine/90_source/04_precision.md)
- [R1.5　自己的挂单挡路，全成预检和真实撮合会选同一条路吗？](match_engine/90_source/05_stp.md)
- [R1.6　一条改单为什么会同时出现两个“最新序号”？](match_engine/90_source/06_amend.md)
- [R1.7　冰山展示 4，吃掉 6 后为什么第一张还在队头？](match_engine/90_source/07_iceberg.md)
- [R1.8　两张止损同一刻越线，哪一张拿到更好的买价？](match_engine/90_source/08_stops.md)
- [R1.9　跟价委托的参考，为什么看普通最优价却要检查全部对手？](match_engine/90_source/09_peg.md)
- [R1.10　一条日志里先挂、再撤、再改，三个结果怎样排号？](match_engine/90_source/10_batch.md)
- [R1.11　实测六条事件只有五种地址，哪一行重复加了偏移？](match_engine/90_source/11_ordinals.md)
- [R1.12　引擎记得提交键，为什么还是给不出上次完整成交？](match_engine/90_source/12_dedupe.md)
- [R1.13　WAL 的写回调到了，能保证断电后找回这笔订单吗？](match_engine/90_source/13_wal.md)
- [R1.14　新快照只写了一半，重启为什么还能找到旧簿？](match_engine/90_source/14_snapshot.md)
- [R1.15　盘口推送跟不上，为什么不把这次撮合回滚掉？](match_engine/90_source/15_market.md)
- [R1.16　重放一万次都一致，怎样发现每次都犯同一个错？](match_engine/90_source/16_properties.md)

**R2　现货源码**　追踪订单、冻结、投递和结算每一步写了什么。

- [R2.1　从 POST /api/v1/orders 跟到 202，谁接下来给引擎发单？](spot/90_source/01_receipt.md)
- [R2.2　一张没填价格的市价单，谁替账本补了参考价？](spot/90_source/02_freeze.md)
- [R2.3　冻结、订单和待办怎样一起落进账本？](spot/90_source/03_intent.md)
- [R2.4　两名投递员怎样分工，接手人能知道上次发过吗？](spot/90_source/04_lease.md)
- [R2.5　同一份回执带着成交和取消，该先退钱吗？](spot/90_source/05_binding.md)
- [R2.6　查不到那次提交，为什么冻结还在？](spot/90_source/06_quarantine.md)
- [R2.7　先改后撤，撤单到底瞄准哪一个序号？](spot/90_source/07_cancel.md)
- [R2.8　改成再买十枚，为什么订单总量变成十四？](spot/90_source/08_amend.md)
- [R2.9　消费端追到成交，为什么先原地等一会儿？](spot/90_source/09_ingest.md)
- [R2.10　收走的一元手续费，最后能从哪张表查到？](spot/90_source/10_posting.md)
- [R2.11　第二条成交找不到人，第一条要不要保留？](spot/90_source/11_rollback.md)
- [R2.12　同一笔交易跨两本账，哪里可能只成功一边？](spot/90_source/12_routing.md)
- [R2.13　两边都显示四张单，为什么对账仍然失败？](spot/90_source/13_audit.md)
- [R2.14　实战断点，写进引擎却没绑定，重启后有几张单？](spot/90_source/14_recovery.md)

**R3　永续源码**　从准入和仓位更新追到链路外的价格生产与链路内的风控决策。

- [R3.1　从现货划入永续，哪一行允许你真的开始用钱？](perp/90_source/01_deposit.md)
- [R3.2　永续已扣，现货没到，能不能再发起一笔？](perp/90_source/02_withdraw.md)
- [R3.3　托管少了一元，系统在哪里挡住新风险？](perp/90_source/03_backing.md)
- [R3.4　永续下单为何要检查两张不同的票？](perp/90_source/04_ticket.md)
- [R3.5　界面算出 30，账本为什么要求至少 60？](perp/90_source/05_reserve.md)
- [R3.6　小票上的用户是 8，为什么引擎收到的却是 7？](perp/90_source/06_dispatch.md)
- [R3.7　每笔单独都合法，为什么整页要拒绝？](perp/90_source/07_projection.md)
- [R3.8　预留了 60，为什么最终仓位只有 30？](perp/90_source/08_tier.md)
- [R3.9　两次开仓如何合成一个均价，钱包为何没被扣两次？](perp/90_source/09_open.md)
- [R3.10　一笔卖两枚，为什么既实现盈利又产生新空仓？](perp/90_source/10_flip.md)
- [R3.11　卖得更贵，怎么反倒需要补保证金？](perp/90_source/11_topup.md)
- [R3.12　两张只减仓单加起来，能不能超过已有仓位？](perp/90_source/12_reduce.md)
- [R3.13　只剩六枚的订单，改成八枚究竟该补多少？](perp/90_source/13_amend.md)
- [R3.14　状态已经取消，迟到的成交为什么还要认？](perp/90_source/14_late.md)
- [R3.15　最新价一直是 60001，标记价格为何涨到 60002？](perp/90_source/15_mark.md)
- [R3.16　标记从 100 掉到 80，旧挂单是谁撤的？](perp/90_source/16_checkpoint.md)
- [R3.17　止损价到了，谁把条件变成了真正的订单？](perp/90_source/17_trigger.md)
- [R3.18　费率是负万分之一，为什么多头只收到一元？](perp/90_source/18_funding.md)
- [R3.19　进程在资金费第一块后退出，接手人实际做了什么？](perp/90_source/19_sweep.md)
- [R3.20　未扣的资金费已经让仓位变危险，为什么图上的线还没动？](perp/90_source/20_risk.md)
- [R3.21　价格到 89，为什么先查用户 2，再查 5 和 1？](perp/90_source/21_candidates.md)
- [R3.22　扫描出十名危险用户，为什么第一轮只发两份决定？](perp/90_source/22_budget.md)
- [R3.23　同一页更新两位用户，为什么第二个强平决定会冲突？](perp/90_source/23_decision.md)
- [R3.24　被强平的一方要卖，系统为什么还要创建一张买单？](perp/90_source/24_auction.md)
- [R3.25　保险池有 40，为什么只能接两枚，实际却只划了 9.9？](perp/90_source/25_vault.md)
- [R3.26　真实亏了 110，为什么用户记负 20，保险少 90？](perp/90_source/26_delta.md)
- [R3.27　缺口 100 走完三层，最后剩下的 20 在哪里？](perp/90_source/27_waterfall.md)
- [R3.28　同一笔成交拆到两个账本，为什么两条消息都写着买？](perp/90_source/28_bindings.md)
- [R3.29　三个事件拆成四条命令，写早了会漏哪一笔？](perp/90_source/29_page_boundary.md)
- [R3.30　刚看到仓位变化，为什么下一次查询宁可等待也不返回旧值？](perp/90_source/30_consistent_read.md)
- [R3.31　永续快照能打开，为什么还得试下一张只减仓单？](perp/90_source/31_restore.md)
- [R3.32　结束走读前，亲手证明换主以后下一笔成交也能入账](perp/90_source/32_leader_change.md)
