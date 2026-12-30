# 永续服务

[全课程路线](../learning_roadmap.md) · [交互首页](../index.html)

![以 5 倍开多 3 枚。先留 61.2，第一笔用 39.6，第二笔再用 20.4。最后退还 1.2，可用 440，抵押 60。](../assets/perp-wallet.svg)

## 永续合约与逐仓

先理解为什么没收到币，再学会计算名义价值和保证金。

- [P1.1　在永续市场买 3 枚，为什么没有 3 枚可以提走？](01_contract/01_exposure.md) · [交互版](01_contract/01_exposure.html)
- [P1.2　价格涨了 4，为什么多头赚 12，空头亏 12？](01_contract/02_pnl.md) · [交互版](01_contract/02_pnl.html)
- [P1.3　用 60 承担 300 的风险，5 倍杠杆究竟放大了什么？](01_contract/03_leverage.md) · [交互版](01_contract/03_leverage.html)
- [P1.4　账户冻结 60，仓位保证金也是 60，要把它们加起来吗？](01_contract/04_isolated.md) · [交互版](01_contract/04_isolated.html)
- [P1.5　从零定义一份 X 永续合约，要填哪些规则？](01_contract/05_spec.md) · [交互版](01_contract/05_spec.html)
- [P1.6　选择 10 倍却被要求交 60，风险档位怎样生效？](01_contract/06_tiers.md) · [交互版](01_contract/06_tiers.html)

## 抵押桥与订单准入

跟一笔 USDT 穿过两本账，再给风险敞口设上限。

- [P2.1　从现货划 200 到永续，钱为什么先到托管账户？](02_collateral/01_bridge_in.md) · [交互版](02_collateral/01_bridge_in.html)
- [P2.2　想划回 100，为什么永续钱包有 200 也会失败？](02_collateral/02_bridge_out.md) · [交互版](02_collateral/02_bridge_out.html)
- [P2.3　桥接扣款返回「重复」，能当作已经扣成功吗？](02_collateral/03_evidence.md) · [交互版](02_collateral/03_evidence.html)
- [P2.4　所有钱包自己都平，托管为什么还会差 30？](02_collateral/04_backing.md) · [交互版](02_collateral/04_backing.html)
- [P2.5　引擎支持冰山和跟踪单，永续入口为什么要拒绝？](02_collateral/05_ticket.md) · [交互版](02_collateral/05_ticket.html)
- [P2.6　按 5 倍买 3 枚，61.2 之外还要留多少钱？](02_collateral/06_reserve.md) · [交互版](02_collateral/06_reserve.html)
- [P2.7　永续订单里写着别人的用户号，投递员应该相信谁？](02_collateral/07_dispatch.md) · [交互版](02_collateral/07_dispatch.html)

## 仓位的完整生命周期

从第一笔开仓，走到加仓、减仓、全平、翻向与只减仓。

- [P3.1　同一笔卖出为什么既能平多，又能开空？](03_position/01_split.md) · [交互版](03_position/01_split.html)
- [P3.2　先买 2 枚 99，再买 1 枚 102，均价为什么不是 100.5？](03_position/02_entry.md) · [交互版](03_position/02_entry.html)
- [P3.3　平掉三分之一，可用多了 30，究竟赚了多少？](03_position/03_reduce.md) · [交互版](03_position/03_reduce.html)
- [P3.4　最后一份仓位平完了，为什么还会剩一分钱？](03_position/04_dust.md) · [交互版](03_position/04_dust.html)
- [P3.5　从多 3 翻成空 2，哪部分盈亏应该结清？](03_position/05_flip.md) · [交互版](03_position/05_flip.html)
- [P3.6　空头卖到了更高价格，为什么反而要补保证金？](03_position/06_better_sell.md) · [交互版](03_position/06_better_sell.html)
- [P3.7　仓位只有 3，为什么不能同时挂两张卖 2 的只减仓？](03_position/07_reduce_only.md) · [交互版](03_position/07_reduce_only.html)
- [P3.8　只剩 2 枚待成交，改单为什么不能照抄最初的 101？](03_position/08_resize.md) · [交互版](03_position/08_resize.html)
- [P3.9　已经显示已取消，还会补记更早的成交吗？](03_position/09_late_fill.md) · [交互版](03_position/09_late_fill.html)
- [P3.10　两笔成交分别都不超量，放进同一页为什么失败？](03_position/10_projection.md) · [交互版](03_position/10_projection.html)
- [P3.11　两个人各开 3 枚，这个项目的持仓统计为什么增加 6？](03_position/11_interest.md) · [交互版](03_position/11_interest.html)
- [P3.12　永续实训，七步把 500 变成一份可核验的流水](03_position/12_perp_desk.md) · [交互版](03_position/12_perp_desk.html)

## 价格与条件单

分辨三种价格，再推导异常行情下的保护和触发决策。

- [P4.1　最新成交跌到 85，为什么仓位面板还用 99.9 估值？](04_mark/01_three_prices.md) · [交互版](04_mark/01_three_prices.html)
- [P4.2　五个来源里有一个停更、一个报了 150，还能信谁？](04_mark/02_sources.md) · [交互版](04_mark/02_sources.html)
- [P4.3　指数不动，合约突然贵了 10，标记要跟多少？](04_mark/03_ema.md) · [交互版](04_mark/03_ema.html)
- [P4.4　60,000、60,003、60,001，最终标记为什么取中间那个？](04_mark/04_median.md) · [交互版](04_mark/04_median.html)
- [P4.5　价格仍在跳动，为什么新增限价单突然被拒？](04_mark/05_gate.md) · [交互版](04_mark/05_gate.html)
- [P4.6　每秒更新许多次的标记价，要不要全部写进复制日志？](04_mark/06_checkpoint.md) · [交互版](04_mark/06_checkpoint.html)
- [P4.7　止盈挂在 110，止损放在 95，谁负责等价格到达？](04_mark/07_conditional.md) · [交互版](04_mark/07_conditional.html)
- [P4.8　止损触发的那一刻，用户刚好自己平仓了怎么办？](04_mark/08_decision.md) · [交互版](04_mark/08_decision.html)

## 资金费与分块结算

算一次多空转移，处理跨期变仓、断点和付款缺口。

- [P5.1　已经交了交易手续费，为什么持有不动还会收付资金费？](05_funding/01_funding.md) · [交互版](05_funding/01_funding.html)
- [P5.2　年化、八小时和一小时，0.1% 究竟乘几次？](05_funding/02_rate.md) · [交互版](05_funding/02_rate.html)
- [P5.3　资金费率是百分比，为什么账本还存一个会增减的价格数字？](05_funding/03_index.md) · [交互版](05_funding/03_index.html)
- [P5.4　结算任务还没轮到我，此刻平仓能避开本期资金费吗？](05_funding/04_resize.md) · [交互版](05_funding/04_resize.html)
- [P5.5　一百万个仓位到点一起结算，为什么要按用户分块？](05_funding/05_chunks.md) · [交互版](05_funding/05_chunks.html)
- [P5.6　把第一期结算停在中间，恢复时到底读第一期还是第二期？](05_funding/06_restart.md) · [交互版](05_funding/06_restart.html)
- [P5.7　多头该付 0.30，仓位只剩 0.12，空头能收到多少？](05_funding/07_deficit.md) · [交互版](05_funding/07_deficit.html)

## 维持保证金与强平

沿风险阈值、候选索引、拍卖、保险与分摊处理亏损。

![多头 10 枚，入场 100，逐仓抵押 40。先付资金费 20，以 89 全平。用户承担 20，保险池付 90，余额从 1000 到 910。](../assets/risk-split.svg)

- [P6.1　钱包还剩 440，为什么这一份仓位已经危险？](06_liquidation/01_equity.md) · [交互版](06_liquidation/01_equity.html)
- [P6.2　强平价 80.81 和破产价 80 是怎样推出来的？](06_liquidation/02_lines.md) · [交互版](06_liquidation/02_lines.html)
- [P6.3　价格跳了一下，怎样从百万仓位里找出需要检查的人？](06_liquidation/03_ladder.md) · [交互版](06_liquidation/03_ladder.html)
- [P6.4　一份 10 枚的仓位出险，怎样估算先平几枚？](06_liquidation/04_partial.md) · [交互版](06_liquidation/04_partial.html)
- [P6.5　同一秒有一千个危险仓位，为什么不能全部发出去？](06_liquidation/05_budget.md) · [交互版](06_liquidation/05_budget.html)
- [P6.6　风险进程说要强平 4 枚，账本为什么最后只允许 2 枚？](06_liquidation/06_permission.md) · [交互版](06_liquidation/06_permission.html)
- [P6.7　已经决定强平，能按任何价格卖出吗？](06_liquidation/07_ioc.md) · [交互版](06_liquidation/07_ioc.html)
- [P6.8　强平卖单到达前，为什么先为盈利空头准备买单？](06_liquidation/08_counterparty.md) · [交互版](06_liquidation/08_counterparty.html)
- [P6.9　没有足够的盈利对手，保险池有 40，最多接几枚？](06_liquidation/09_vault.md) · [交互版](06_liquidation/09_vault.html)
- [P6.10　实际亏了 110，强平结算为何只记给用户 20？](06_liquidation/10_settlement.md) · [交互版](06_liquidation/10_settlement.html)
- [P6.11　保险只剩 30，剩余的 70 由谁承担？](06_liquidation/11_waterfall.md) · [交互版](06_liquidation/11_waterfall.html)
- [P6.12　强平单没成交，为什么不能每次看到低价就再发一张？](06_liquidation/12_retry.md) · [交互版](06_liquidation/12_retry.html)
- [P6.13　实验 · 连续两次强平，能把每一笔钱对上吗？](06_liquidation/13_lab.md) · [交互版](06_liquidation/13_lab.html)

## 多账本与故障恢复

让成交双方分属不同单元，推演单边成功之后的修复。

- [P7.1　同一个合约只撮合一次，怎么知道找哪本账？](07_scale/01_binding.md) · [交互版](07_scale/01_binding.html)
- [P7.2　成交要拆成两份，手续费和方向各写给谁？](07_scale/02_split.md) · [交互版](07_scale/02_split.html)
- [P7.3　为什么页尾要再发一张空的入账指令？](07_scale/03_page.md) · [交互版](07_scale/03_page.html)
- [P7.4　一边成功一边断线，重启后从 100 还是 120 继续？](07_scale/04_resume.md) · [交互版](07_scale/04_resume.html)
- [P7.5　查一份 4,096 行的风险列表，为什么比查账户贵 65 倍？](07_scale/05_reads.md) · [交互版](07_scale/05_reads.html)
- [P7.6　刚写到 72，换了领导节点却只读到 70，页面该怎么办？](07_scale/06_fresh.md) · [交互版](07_scale/06_fresh.html)
- [P7.7　恢复了全部余额，为什么还可能多卖出两枚？](07_scale/07_snapshot.md) · [交互版](07_scale/07_snapshot.html)

## 永续源码

从准入和仓位更新追到链路外的价格生产与链路内的风控决策。

- [R3.1　从现货划入永续，哪一行允许你真的开始用钱？](90_source/01_deposit.md) · [交互版](90_source/01_deposit.html)
- [R3.2　永续已扣，现货没到，能不能再发起一笔？](90_source/02_withdraw.md) · [交互版](90_source/02_withdraw.html)
- [R3.3　托管少了一元，系统在哪里挡住新风险？](90_source/03_backing.md) · [交互版](90_source/03_backing.html)
- [R3.4　永续下单为何要检查两张不同的票？](90_source/04_ticket.md) · [交互版](90_source/04_ticket.html)
- [R3.5　界面算出 30，账本为什么要求至少 60？](90_source/05_reserve.md) · [交互版](90_source/05_reserve.html)
- [R3.6　小票上的用户是 8，为什么引擎收到的却是 7？](90_source/06_dispatch.md) · [交互版](90_source/06_dispatch.html)
- [R3.7　每笔单独都合法，为什么整页要拒绝？](90_source/07_projection.md) · [交互版](90_source/07_projection.html)
- [R3.8　预留了 60，为什么最终仓位只有 30？](90_source/08_tier.md) · [交互版](90_source/08_tier.html)
- [R3.9　两次开仓如何合成一个均价，钱包为何没被扣两次？](90_source/09_open.md) · [交互版](90_source/09_open.html)
- [R3.10　一笔卖两枚，为什么既实现盈利又产生新空仓？](90_source/10_flip.md) · [交互版](90_source/10_flip.html)
- [R3.11　卖得更贵，怎么反倒需要补保证金？](90_source/11_topup.md) · [交互版](90_source/11_topup.html)
- [R3.12　两张只减仓单加起来，能不能超过已有仓位？](90_source/12_reduce.md) · [交互版](90_source/12_reduce.html)
- [R3.13　只剩六枚的订单，改成八枚究竟该补多少？](90_source/13_amend.md) · [交互版](90_source/13_amend.html)
- [R3.14　状态已经取消，迟到的成交为什么还要认？](90_source/14_late.md) · [交互版](90_source/14_late.html)
- [R3.15　最新价一直是 60001，标记价格为何涨到 60002？](90_source/15_mark.md) · [交互版](90_source/15_mark.html)
- [R3.16　标记从 100 掉到 80，旧挂单是谁撤的？](90_source/16_checkpoint.md) · [交互版](90_source/16_checkpoint.html)
- [R3.17　止损价到了，谁把条件变成了真正的订单？](90_source/17_trigger.md) · [交互版](90_source/17_trigger.html)
- [R3.18　费率是负万分之一，为什么多头只收到一元？](90_source/18_funding.md) · [交互版](90_source/18_funding.html)
- [R3.19　进程在资金费第一块后退出，接手人实际做了什么？](90_source/19_sweep.md) · [交互版](90_source/19_sweep.html)
- [R3.20　未扣的资金费已经让仓位变危险，为什么图上的线还没动？](90_source/20_risk.md) · [交互版](90_source/20_risk.html)
- [R3.21　价格到 89，为什么先查用户 2，再查 5 和 1？](90_source/21_candidates.md) · [交互版](90_source/21_candidates.html)
- [R3.22　扫描出十名危险用户，为什么第一轮只发两份决定？](90_source/22_budget.md) · [交互版](90_source/22_budget.html)
- [R3.23　同一页更新两位用户，为什么第二个强平决定会冲突？](90_source/23_decision.md) · [交互版](90_source/23_decision.html)
- [R3.24　被强平的一方要卖，系统为什么还要创建一张买单？](90_source/24_auction.md) · [交互版](90_source/24_auction.html)
- [R3.25　保险池有 40，为什么只能接两枚，实际却只划了 9.9？](90_source/25_vault.md) · [交互版](90_source/25_vault.html)
- [R3.26　真实亏了 110，为什么用户记负 20，保险少 90？](90_source/26_delta.md) · [交互版](90_source/26_delta.html)
- [R3.27　缺口 100 走完三层，最后剩下的 20 在哪里？](90_source/27_waterfall.md) · [交互版](90_source/27_waterfall.html)
- [R3.28　同一笔成交拆到两个账本，为什么两条消息都写着买？](90_source/28_bindings.md) · [交互版](90_source/28_bindings.html)
- [R3.29　三个事件拆成四条命令，写早了会漏哪一笔？](90_source/29_page_boundary.md) · [交互版](90_source/29_page_boundary.html)
- [R3.30　刚看到仓位变化，为什么下一次查询宁可等待也不返回旧值？](90_source/30_consistent_read.md) · [交互版](90_source/30_consistent_read.html)
- [R3.31　永续快照能打开，为什么还得试下一张只减仓单？](90_source/31_restore.md) · [交互版](90_source/31_restore.html)
- [R3.32　结束走读前，亲手证明换主以后下一笔成交也能入账](90_source/32_leader_change.md) · [交互版](90_source/32_leader_change.html)
