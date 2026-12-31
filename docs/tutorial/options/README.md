# 期权服务

[全课程路线](../learning_roadmap.md) · [交互首页](../index.html)

从一份选择权学到期权链、卖方保证金和欧式到期现金结算。本服务共 102 课。先学 65 课原理，交付 5 份设计练习，最后用 32 课走读真实实现。

1. [从第一课开始](01_rights/01_ticket.md)。先读单位，播放每一帧，再改条件重算。
2. [独立设计一套服务](09_design/01_charter.md)。可以在课页填写、保存、导出，或在[纸笔设计手册](workbook.md)上作答。
3. [进入本服务的源码走读](90_source/01_contract.md)。如果没有读过 Rust，可以先看[走读准备](../source/README.md)。

**串起服务**　[期权估值](../architecture.html#path-price) · [期权成交](../architecture.html#path-premium) · [期权回购](../architecture.html#path-buyback) · [期权到期](../architecture.html#path-option-end)

[到期曲线对比](../expiry.html) · [两本账的故障演练](../recovery.html) · [模块测验](../review.html#check-O1)

![行权价 100 的看涨买方已花 400。到期标的 102 时收到 200，仍亏 200。到 104 才保本，到 110 净赚 600。](../assets/option-payoff.svg)

## 权利、义务与一张合约

先看一张到期现金小票，再学会从合约名称和每份报价还原整笔钱。

- [O1.1　屏幕写着 4 美元，买一张却花掉 400？](01_rights/01_ticket.md) · [交互版](01_rights/01_ticket.html)
- [O1.2　看涨期权到期时，谁把 1,000 美元付给小林？](01_rights/02_call.md) · [交互版](01_rights/02_call.html)
- [O1.3　担心价格下跌，为什么下的也是买单？](01_rights/03_put.md) · [交互版](01_rights/03_put.html)
- [O1.4　卖出看跌就一定希望它跌吗？](01_rights/04_roles.md) · [交互版](01_rights/04_roles.html)
- [O1.5　已经「实值」了，为什么我的钱包还在亏？](01_rights/05_in_money.md) · [交互版](01_rights/05_in_money.html)
- [O1.6　104 这个保本点是怎么算出来的？](01_rights/06_break_even.md) · [交互版](01_rights/06_break_even.html)
- [O1.7　同样写着 Z、100、4，为什么不能互相成交？](01_rights/07_chain.md) · [交互版](01_rights/07_chain.html)
- [O1.8　欧式期权不能提前行权，那能不能明天就卖掉？](01_rights/08_exit.md) · [交互版](01_rights/08_exit.html)

## 期限、波动与敏感度

从时间价值和两种未来出发，用数表和曲线理解定价、反推波动率与希腊字母。

- [O2.1　今天行权差额是零，为什么有人肯付 7.97？](02_value/01_time.md) · [交互版](02_value/01_time.html)
- [O2.2　只剩涨到 120 或跌到 80 两个结局，这张票今天值多少？](02_value/02_replication.md) · [交互版](02_value/02_replication.html)
- [O2.3　布莱克–斯科尔斯公式里的 10.45 是怎样拼出来的？](02_value/03_bs.md) · [交互版](02_value/03_bs.html)
- [O2.4　市场只给一个报价，屏幕上的 20% 是怎么倒推的？](02_value/04_iv.md) · [交互版](02_value/04_iv.html)
- [O2.5　基金涨 1 美元，为什么这张期权只涨了约 65 美元？](02_value/05_delta.md) · [交互版](02_value/05_delta.html)
- [O2.6　平值附近，为什么快到期的一张票更容易突然变脸？](02_value/06_gamma.md) · [交互版](02_value/06_gamma.html)
- [O2.7　标的一分钱没动，为什么这张券贵了 37.57 美元？](02_value/07_vega.md) · [交互版](02_value/07_vega.html)
- [O2.8　过一天和加一个百分点，为什么要用两种刻度？](02_value/08_theta_rho.md) · [交互版](02_value/08_theta_rho.html)

## 期权链与风险快照

把多路报价变成带时间和来源的价格、波动率曲面、压力表与可复核的检查点。

- [O3.1　一张期权链里，为什么翻页会重复一张合约？](03_pricer/01_page.md) · [交互版](03_pricer/01_page.html)
- [O3.2　买一 3.8，卖一 4.2，屏幕上的 4 从哪来？](03_pricer/02_quote.md) · [交互版](03_pricer/02_quote.html)
- [O3.3　三家给出 100、101、160，标的到底取多少？](03_pricer/03_quorum.md) · [交互版](03_pricer/03_quorum.html)
- [O3.4　真的涨了两成，为什么第一笔好行情会被拦住？](03_pricer/04_jump.md) · [交互版](03_pricer/04_jump.html)
- [O3.5　波动率微笑是一条线，还是一把分散的点？](03_pricer/05_surface.md) · [交互版](03_pricer/05_surface.html)
- [O3.6　卖方要准备多少钱，为什么先试二十种未来？](03_pricer/06_stress.md) · [交互版](03_pricer/06_stress.html)
- [O3.7　怎样让三台账本在不同时间都读到同一份风险表？](03_pricer/07_checkpoint.md) · [交互版](03_pricer/07_checkpoint.html)
- [O3.8　页面有数字、探针也绿，为什么仍然不能放心开仓？](03_pricer/08_degraded.md) · [交互版](03_pricer/08_degraded.html)

## 买方支出与卖方保证金

用同一张期权分别给买卖双方算预留，判断新风险能不能接进来。

- [O4.1　从现货划入 800，为什么不能把托管账户也算进身家？](04_margin/01_bridge.md) · [交互版](04_margin/01_bridge.html)
- [O4.2　买方已经全额支付，为什么下单时仍差 4 美元？](04_margin/02_buyer.md) · [交互版](04_margin/02_buyer.html)
- [O4.3　卖方预期收到 400，为什么风控却从一万开始算？](04_margin/03_notional.md) · [交互版](04_margin/03_notional.html)
- [O4.4　压力损失 1747.50，初始保证金怎么会是 2200？](04_margin/04_floors.md) · [交互版](04_margin/04_floors.html)
- [O4.5　申请八倍就能把保证金降到八分之一吗？](04_margin/05_modes.md) · [交互版](04_margin/05_modes.html)
- [O4.6　每笔都很小，怎样防止整条链挤满同一种风险？](04_margin/06_caps.md) · [交互版](04_margin/06_caps.html)
- [O4.7　报价时是第 40 版，点击卖出时已经第 45 版，还能下单吗？](04_margin/07_epoch.md) · [交互版](04_margin/07_epoch.html)
- [O4.8　有三张多头，为什么挂了两张卖单后只能再平一张？](04_margin/08_reduce.md) · [交互版](04_margin/08_reduce.html)
- [O4.9　报价说最多两张，为什么发两张仍会被拒绝？](04_margin/09_size.md) · [交互版](04_margin/09_size.html)

## 合约、委托与撮合

区分一条链与一张簿，跟踪委托投递、改单竞速和乱序回执。

- [O5.1　最后交易、合约到期、开始结算，为什么要记三个时刻？](05_orders/01_clocks.md) · [交互版](05_orders/01_clocks.html)
- [O5.2　把三月看涨发到四月的簿上，会发生什么？](05_orders/02_target.md) · [交互版](05_orders/02_target.html)
- [O5.3　点两次买入，怎样只冻一笔钱？](05_orders/03_intent.md) · [交互版](05_orders/03_intent.html)
- [O5.4　负责送单的进程刚领到任务就掉线，谁来接班？](05_orders/04_lease.md) · [交互版](05_orders/04_lease.html)
- [O5.5　两个引擎都回了序号 17，怎样找到正确的钱包？](05_orders/05_bind.md) · [交互版](05_orders/05_bind.html)
- [O5.6　改单已经回了成功，旧价格为什么还能成交一张？](05_orders/06_amend.md) · [交互版](05_orders/06_amend.html)
- [O5.7　先改单又按撤销，到底应该撤 17 还是 18？](05_orders/07_cancel.md) · [交互版](05_orders/07_cancel.html)
- [O5.8　三封都写着「拒绝」的回执，能用同一段退款逻辑吗？](05_orders/08_refusal.md) · [交互版](05_orders/08_refusal.html)

## 权利金、持仓与分录

在两人的账本上做开仓、减仓和反手，解释手续费、未平仓量与迟到成交。

- [O6.1　一张 400 的期权成交，买方少了 404，卖方为什么只多 399.2？](06_positions/01_cash.md) · [交互版](06_positions/01_cash.html)
- [O6.2　买两张只成交一张，为什么冻结还比一张的预算多？](06_positions/02_partial.md) · [交互版](06_positions/02_partial.html)
- [O6.3　先买一张 4，再买两张 7，持仓均价应该填多少？](06_positions/03_entry.md) · [交互版](06_positions/03_entry.html)
- [O6.4　空三张买回一张，为什么有 200 的利润却没再收到 200？](06_positions/04_reduce.md) · [交互版](06_positions/04_reduce.html)
- [O6.5　手上只有一张，普通卖单成交三张，仓位怎样穿过零？](06_positions/05_flip.md) · [交互版](06_positions/05_flip.html)
- [O6.6　多方三张，空方也三张，未平仓量显示 3 还是 6？](06_positions/06_interest.md) · [交互版](06_positions/06_interest.html)
- [O6.7　撤单已经退回冻结，怎么又多出一张空仓？](06_positions/07_late.md) · [交互版](06_positions/07_late.html)
- [O6.8　一页两笔成交，第二笔找不到订单，第一笔的钱会退回去吗？](06_positions/08_cursor.md) · [交互版](06_positions/08_cursor.html)

## 卖方风险与强制平仓

从卖方健康度找出危险仓位，逐项追踪回购成本、罚金、保险和未补缺口。

- [O7.1　卖方钱包里有 500，风控为什么说权益还有 2300？](07_risk/01_equity.md) · [交互版](07_risk/01_equity.html)
- [O7.2　健康度从 1.26 降到 1.25，再到 1，系统会做什么？](07_risk/02_thresholds.md) · [交互版](07_risk/02_thresholds.html)
- [O7.3　没有任何成交，健康度为什么突然跌破 1？](07_risk/03_remark.md) · [交互版](07_risk/03_remark.html)
- [O7.4　把可用的 300 转成保证金，健康度为什么原地不动？](07_risk/04_adjust.md) · [交互版](07_risk/04_adjust.html)
- [O7.5　同一秒有上百张合约需要检查，先照顾哪一张？](07_risk/05_budget.md) · [交互版](07_risk/05_budget.html)
- [O7.6　已经触线，为什么风控先替用户撤单？](07_risk/06_cancel.md) · [交互版](07_risk/06_cancel.html)
- [O7.7　谁来决定强平买回价，为什么不能直接抄最后成交？](07_risk/07_execute.md) · [交互版](07_risk/07_execute.html)
- [O7.8　只剩 900，回购要 1000，手续费和罚金谁承担？](07_risk/08_waterfall.md) · [交互版](07_risk/08_waterfall.html)

## 欧式到期与现金结算

把合约从只减仓推进到摘牌，处理尾单、价格取证、分批结算与中断恢复。

- [O8.1　说好第 90 分钟停止交易，为什么 85 分钟就不能新开仓？](08_expiry/01_window.md) · [交互版](08_expiry/01_window.html)
- [O8.2　到了结算时间，为什么三笔撤单还在挡着所有人？](08_expiry/02_drain.md) · [交互版](08_expiry/02_drain.html)
- [O8.3　最后一笔期权成交在 4，到期兑现为什么用 110？](08_expiry/03_evidence.md) · [交互版](08_expiry/03_evidence.html)
- [O8.4　一万人要领钱，处理到一半换了机器，会从第一个人再发吗？](08_expiry/04_pages.md) · [交互版](08_expiry/04_pages.html)
- [O8.5　每份差额 10，买方到账 990，卖方却付了 1010？](08_expiry/05_receipt.md) · [交互版](08_expiry/05_receipt.html)
- [O8.6　卖方只有 900，买方要等卖方补钱才收到差额吗？](08_expiry/06_deficit.md) · [交互版](08_expiry/06_deficit.html)
- [O8.7　合约还没有到期，遇到必须提前关闭整条链的情况怎么办？](08_expiry/07_admin.md) · [交互版](08_expiry/07_admin.html)
- [O8.8　仓位清空后，为什么还要留下一个「已结算」阶段？](08_expiry/08_delist.md) · [交互版](08_expiry/08_delist.html)

## 独立设计期权服务

用新的一条看跌期权链设计挂牌、报价、资金、风控和结算验收。

- [O9.1　设计一条只做看跌的期权链，第一张图上写什么？](09_design/01_charter.md) · [交互版](09_design/01_charter.html)
- [O9.2　把一张看跌卖单交给五个服务，每一跳要交什么凭据？](09_design/02_contracts.md) · [交互版](09_design/02_contracts.html)
- [O9.3　两人各准备两张却只成交一张，900 美元怎样分布？](09_design/03_desk.md) · [交互版](09_design/03_desk.html)
- [O9.4　结算一半后中断，拿哪五条证据准许重新启动？](09_design/04_recovery.md) · [交互版](09_design/04_recovery.html)
- [O9.5　换成九月 55 看跌，你能独立交付一份可复算的方案吗？](09_design/05_defense.md) · [交互版](09_design/05_defense.html)

## 期权源码

从合约与定价开始，逐站对照报价、撮合回流、健康度、强制处置与到期结算。

- [R4.1　把一张三月看涨写进系统，为什么要准备三个不同的编号？](90_source/01_contract.md) · [交互版](90_source/01_contract.html)
- [R4.2　期权链第一行不见了，应该查目录、报价还是分页？](90_source/02_chain.md) · [交互版](90_source/02_chain.html)
- [R4.3　估值函数算出 10.4506，怎样不用背公式也能逐行验算？](90_source/03_price.md) · [交互版](90_source/03_price.html)
- [R4.4　定价器和行情表的 Vega 都是 37.52，为什么仍然不能直接照抄？](90_source/04_greeks.md) · [交互版](90_source/04_greeks.html)
- [R4.5　隐含波动率返回了 500%，为什么还要把价格重新算一遍？](90_source/05_iv.md) · [交互版](90_source/05_iv.html)
- [R4.6　买一五元、卖一三元、上次成交四元，为什么独立取中点有值，完整估值却拒绝？](90_source/06_mid.md) · [交互版](90_source/06_mid.html)
- [R4.7　三家都报 120，为什么第一轮仍然沿用 100？](90_source/07_sources.md) · [交互版](90_source/07_sources.html)
- [R4.8　两层风险金额都写 1747.50，为什么要先运行二十次估值？](90_source/08_stress.md) · [交互版](90_source/08_stress.html)
- [R4.9　风险版本从七升到八，为什么合约 31 的标记反而没了？](90_source/09_checkpoint.md) · [交互版](90_source/09_checkpoint.html)
- [R4.10　现货扣了八百，期权还没到账，哪一条记录决定下一步？](90_source/10_bridge.md) · [交互版](90_source/10_bridge.html)
- [R4.11　报价要冻结 404，实际只花了 383.80，差价什么时候回来？](90_source/11_buyer.md) · [交互版](90_source/11_buyer.html)
- [R4.12　卖出一张收四百，为什么仓位却要求初始 2200、维持 1398？](90_source/12_writer.md) · [交互版](90_source/12_writer.html)
- [R4.13　按一张询价却看到最多四张，点四张下单为什么报持仓超限？](90_source/13_limits.md) · [交互版](90_source/13_limits.html)
- [R4.14　版本差五、时间差五秒、保证金多一元，哪一个会拦住卖单？](90_source/14_epoch.md) · [交互版](90_source/14_epoch.html)
- [R4.15　下单请求在路上丢了回包，重发为何没有第二笔冻结？](90_source/15_intent.md) · [交互版](90_source/15_intent.html)
- [R4.16　领走任务的进程消失了，第二台机器怎样把订单送到正确的簿？](90_source/16_dispatch.md) · [交互版](90_source/16_dispatch.html)
- [R4.17　改成五元再买三张，为什么订单总量变成四张？](90_source/17_amend.md) · [交互版](90_source/17_amend.html)
- [R4.18　改完立刻撤，投递进程如何知道该撤 17 还是 18？](90_source/18_cancel.md) · [交互版](90_source/18_cancel.html)
- [R4.19　一页回执被拒了，为什么卖方已经拿到第一笔四百？](90_source/19_page.md) · [交互版](90_source/19_page.html)
- [R4.20　一张多仓卖了三张，怎么查到已实现两百和新空仓四千四保证金？](90_source/20_flip.md) · [交互版](90_source/20_flip.html)
- [R4.21　撤单已经退钱，迟到成交又去哪找保证金？](90_source/21_cash.md) · [交互版](90_source/21_cash.html)
- [R4.22　同一份合约的未平仓量，为什么源码里真的能读到三个数字？](90_source/22_interest.md) · [交互版](90_source/22_interest.html)
- [R4.23　可用从五百变两百，健康度没变，为什么下一次报价却让它跌破一？](90_source/23_health.md) · [交互版](90_source/23_health.html)
- [R4.24　合约 31 总有人触线，32 和 33 怎样轮到检查？](90_source/24_scan.md) · [交互版](90_source/24_scan.html)
- [R4.25　期权空头已经越线，为什么第一轮只有撤单，第二轮可能连强平都没有？](90_source/25_close.md) · [交互版](90_source/25_close.html)
- [R4.26　回购一千、费用十、罚金二十，手上只有九百，最后缺多少？](90_source/26_deficit.md) · [交互版](90_source/26_deficit.html)
- [R4.27　已经过了期权到期时刻，为什么进程还在撤单？](90_source/27_halt.md) · [交互版](90_source/27_halt.html)
- [R4.28　证据写着三路，109.9、110.1 和 150 为什么最后锁成 110？](90_source/28_price.md) · [交互版](90_source/28_price.html)
- [R4.29　期权第二页晚了一秒，为什么改时刻可以、改价格不行？](90_source/29_cursor.md) · [交互版](90_source/29_cursor.html)
- [R4.30　买方到账 990，卖方只出了 900，怎样解释清算账户和三十元缺口？](90_source/30_receipts.md) · [交互版](90_source/30_receipts.html)
- [R4.31　期权链需要提前换期，管理关闭能不能改掉已经锁定的 110？](90_source/31_admin.md) · [交互版](90_source/31_admin.html)
- [R4.32　新节点第一次上线时旧日志已清，如何证明它接住了半条期权链？](90_source/32_restore.md) · [交互版](90_source/32_restore.html)
