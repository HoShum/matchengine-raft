# 现货服务

[全课程路线](../learning_roadmap.md) · [交互首页](../index.html)

![以 99 成交 2 枚 X。198 USDT 从买方冻结转给卖方，2 X 从卖方冻结转给买方。买方还冻结 108 USDT。](../assets/spot-legs.svg)

## 资产、账户与冻结

从存入第一笔钱开始，按币种检查每次资金搬动。

- [S1.1　第一笔 500 USDT 存进来，谁的余额会是负数？](01_assets/01_accounts.md) · [交互版](01_assets/01_accounts.html)
- [S1.2　同一张存款凭证来了两遍，怎么只加一次钱？](01_assets/02_external.md) · [交互版](01_assets/02_external.html)
- [S1.3　钱包里有 500，为什么第二笔 200 的订单发不出去？](01_assets/03_hold.md) · [交互版](01_assets/03_hold.html)
- [S1.4　钱对得上，怎么还会是一本坏账？](01_assets/04_audit.md) · [交互版](01_assets/04_audit.html)

## 从票据到持久意图

推算最坏占用，区分下单预览、受理凭据和执行结果。

- [S2.1　用户点买入之前，哪一层该先说「不行」？](02_admission/01_preflight.md) · [交互版](02_admission/01_preflight.html)
- [S2.2　限价买 3 枚，为什么有时要留 306.31？](02_admission/02_freeze.md) · [交互版](02_admission/02_freeze.html)
- [S2.3　市价单没填价格，系统凭什么先冻结 309.33？](02_admission/03_protection.md) · [交互版](02_admission/03_protection.html)
- [S2.4　冻结、订单、发件箱，为什么必须一起写？](02_admission/04_intent.md) · [交互版](02_admission/04_intent.html)
- [S2.5　返回 202 后，前端下一次应该查什么？](02_admission/05_receipt.md) · [交互版](02_admission/05_receipt.html)
- [S2.6　订单改过价之后，第一次请求的重试还算原单吗？](02_admission/06_keys.md) · [交互版](02_admission/06_keys.html)

## 投递、绑定与竞争

在两个独立提交点之间处理宕机、撤单和改单。

- [S3.1　两个投递员都看见同一条待办，谁去发？](03_dispatch/01_lease.md) · [交互版](03_dispatch/01_lease.html)
- [S3.2　有了引擎序号，为什么还不能一律标记「已挂单」？](03_dispatch/02_binding.md) · [交互版](03_dispatch/02_binding.html)
- [S3.3　三天前的提交查不到，重发一次安全吗？](03_dispatch/03_quarantine.md) · [交互版](03_dispatch/03_quarantine.html)
- [S3.4　用户点了撤单，为什么一秒后仍然收到成交？](03_dispatch/04_cancel.md) · [交互版](03_dispatch/04_cancel.html)
- [S3.5　改单期间旧价成交了，新的冻结还够用吗？](03_dispatch/05_amend.md) · [交互版](03_dispatch/05_amend.html)
- [S3.6　刚提交改价又反悔，应该撤哪一个序号？](03_dispatch/06_crossed.md) · [交互版](03_dispatch/06_crossed.html)

## 逐笔清算与入账

把成交拆成买卖两边，算清手续费、尾差和价格改善。

- [S4.1　一笔成交到底要改哪四个余额？](04_settlement/01_two_legs.md) · [交互版](04_settlement/01_two_legs.html)
- [S4.2　买到 2 枚为什么只收到 1.998？费用去了哪里？](04_settlement/02_fee_account.md) · [交互版](04_settlement/02_fee_account.html)
- [S4.3　第一笔便宜了 6，为什么可用余额还没涨？](04_settlement/03_improvement.md) · [交互版](04_settlement/03_improvement.html)
- [S4.4　实际要付 315，只冻了 309.33，谁补这 5.67？](04_settlement/04_shortfall.md) · [交互版](04_settlement/04_shortfall.html)
- [S4.5　第二笔坏了，第一笔已经写过的钱怎样收回来？](04_settlement/05_undo.md) · [交互版](04_settlement/05_undo.html)
- [S4.6　现货实训，独立复原一张丢过两次回复的买单](04_settlement/06_spot_desk.md) · [交互版](04_settlement/06_spot_desk.html)

## 消费、恢复与对账

制造丢回复、乱序和超窗，看系统在什么证据下能继续。

- [S5.1　重启后从第几条继续？只记日志号会漏掉谁？](05_recovery/01_cursor.md) · [交互版](05_recovery/01_cursor.html)
- [S5.2　成交比绑定先到，为什么先等几秒才限制新订单？](05_recovery/02_grace.md) · [交互版](05_recovery/02_grace.html)
- [S5.3　书签已经掉出保留窗口，能不能直接从最新一条继续？](05_recovery/03_archive.md) · [交互版](05_recovery/03_archive.html)
- [S5.4　两本清单各自都对，为什么放在一起会多出一张订单？](05_recovery/04_reconcile.md) · [交互版](05_recovery/04_reconcile.html)
- [S5.5　买家与卖家在两本账上，只成功一边怎么办？](05_recovery/05_cells.md) · [交互版](05_recovery/05_cells.html)
- [S5.6　余额从 194 跳回 500，是退款还是旧画面？](05_recovery/06_read_view.md) · [交互版](05_recovery/06_read_view.html)

## 现货源码

追踪订单、冻结、投递和结算每一步写了什么。

- [R2.1　从 POST /api/v1/orders 跟到 202，谁接下来给引擎发单？](90_source/01_receipt.md) · [交互版](90_source/01_receipt.html)
- [R2.2　一张没填价格的市价单，谁替账本补了参考价？](90_source/02_freeze.md) · [交互版](90_source/02_freeze.html)
- [R2.3　冻结、订单和待办怎样一起落进账本？](90_source/03_intent.md) · [交互版](90_source/03_intent.html)
- [R2.4　两名投递员怎样分工，接手人能知道上次发过吗？](90_source/04_lease.md) · [交互版](90_source/04_lease.html)
- [R2.5　同一份回执带着成交和取消，该先退钱吗？](90_source/05_binding.md) · [交互版](90_source/05_binding.html)
- [R2.6　查不到那次提交，为什么冻结还在？](90_source/06_quarantine.md) · [交互版](90_source/06_quarantine.html)
- [R2.7　先改后撤，撤单到底瞄准哪一个序号？](90_source/07_cancel.md) · [交互版](90_source/07_cancel.html)
- [R2.8　改成再买十枚，为什么订单总量变成十四？](90_source/08_amend.md) · [交互版](90_source/08_amend.html)
- [R2.9　消费端追到成交，为什么先原地等一会儿？](90_source/09_ingest.md) · [交互版](90_source/09_ingest.html)
- [R2.10　收走的一元手续费，最后能从哪张表查到？](90_source/10_posting.md) · [交互版](90_source/10_posting.html)
- [R2.11　第二条成交找不到人，第一条要不要保留？](90_source/11_rollback.md) · [交互版](90_source/11_rollback.html)
- [R2.12　同一笔交易跨两本账，哪里可能只成功一边？](90_source/12_routing.md) · [交互版](90_source/12_routing.html)
- [R2.13　两边都显示四张单，为什么对账仍然失败？](90_source/13_audit.md) · [交互版](90_source/13_audit.html)
- [R2.14　实战断点，写进引擎却没绑定，重启后有几张单？](90_source/14_recovery.md) · [交互版](90_source/14_recovery.html)
