# 撮合引擎

[全课程路线](../learning_roadmap.md) · [交互首页](../index.html)

![甲先卖 2，乙后卖 3，甲加到 4 后重新排队。丙买 4 先拿走乙的 3，再拿甲的 1。撤掉甲的剩余 3，丁的 IOC 买单没有对手。](../assets/queue-flow.svg)

## 搭一张订单簿

从两张报价单出发，手排买卖两侧，再找出下一位对手。

- [E1.1　买一是 98，卖一是 99，哪一个才是市场价？](01_book/01_spread.md) · [交互版](01_book/01_spread.html)
- [E1.2　早来的甲，为什么会排在丙后面？](01_book/02_priority.md) · [交互版](01_book/02_priority.html)
- [E1.3　能记两位小数，为什么 99.25 还会被拒？](01_book/03_grid.md) · [交互版](01_book/03_grid.html)
- [E1.4　同样填 150.005，为什么买和卖差一小手？](01_book/04_quote_volume.md) · [交互版](01_book/04_quote_volume.html)
- [E1.5　把几个合法选项勾在一起，订单还合法吗？](01_book/05_admission.md) · [交互版](01_book/05_admission.html)

## 成交与余量

逐笔消耗数量，比较限价、市价和不同的剩余处理。

- [E2.1　买方肯出 105，为什么第一笔按 99 成交？](02_execution/01_sweep.md) · [交互版](02_execution/01_sweep.html)
- [E2.2　市价买入，看到 99 就能全按 99 买到吗？](02_execution/02_slippage.md) · [交互版](02_execution/02_slippage.html)
- [E2.3　想买 5 枚却只有 3 枚可买，怎么办？](02_execution/03_time_in_force.md) · [交互版](02_execution/03_time_in_force.html)
- [E2.4　买单碰到自己的卖单，谁应该退出？](02_execution/04_self_trade.md) · [交互版](02_execution/04_self_trade.html)
- [E2.5　手续费 0.1%，到底乘 2 还是乘 200？](02_execution/05_fees.md) · [交互版](02_execution/05_fees.html)
- [E2.6　小票上金额为零，能当作免费成交吗？](02_execution/06_exact_values.md) · [交互版](02_execution/06_exact_values.html)

## 排队资格与特殊单

改变价格、时间和身份，看哪些单能继续留在簿上。

- [E3.1　按下撤单的那一刻，原单还可能成交吗？](03_lifecycle/01_cancel.md) · [交互版](03_lifecycle/01_cancel.html)
- [E3.2　同价减量能保留位置，为什么加量要重排？](03_lifecycle/02_amend.md) · [交互版](03_lifecycle/02_amend.html)
- [E3.3　过期时刻到了，谁把挂单从簿上拿走？](03_lifecycle/03_expiry.md) · [交互版](03_lifecycle/03_expiry.html)
- [E3.4　只能看到 3 枚，为什么一口能买到 7 枚？](03_lifecycle/04_iceberg.md) · [交互版](03_lifecycle/04_iceberg.html)
- [E3.5　止损触发在 95，为什么实际只卖到 93？](03_lifecycle/05_stop.md) · [交互版](03_lifecycle/05_stop.html)
- [E3.6　跟踪止损为什么只往一个方向移动？](03_lifecycle/06_trailing.md) · [交互版](03_lifecycle/06_trailing.html)
- [E3.7　挂单自动跟价，为什么不能拿自己当基准？](03_lifecycle/07_peg.md) · [交互版](03_lifecycle/07_peg.html)
- [E3.8　市价扫完还有余量，能按最后那一口继续等吗？](03_lifecycle/08_market_to_limit.md) · [交互版](03_lifecycle/08_market_to_limit.html)

## 确定性与复制

把一次内存交易变成可恢复、有顺序、可以安全重试的事实。

- [E4.1　同是 X/USDT，为什么要有两张订单簿？](04_replication/01_partition.md) · [交互版](04_replication/01_partition.html)
- [E4.2　三台机器都能撮合，谁说哪张单先来？](04_replication/02_raft.md) · [交互版](04_replication/02_raft.html)
- [E4.3　重放昨天的订单，怎样得到同一张簿？](04_replication/03_apply.md) · [交互版](04_replication/03_apply.html)
- [E4.4　把三张单装进一次提交，失败也要一起退吗？](04_replication/04_batch.md) · [交互版](04_replication/04_batch.html)
- [E4.5　引擎已经成交，回执丢了，重发会再买一次吗？](04_replication/05_idempotency.md) · [交互版](04_replication/05_idempotency.html)
- [E4.6　说「写进日志」时，数据离断电安全还有多远？](04_replication/06_wal.md) · [交互版](04_replication/06_wal.html)
- [E4.7　一张订单簿截图，能让引擎原样复活吗？](04_replication/07_snapshot.md) · [交互版](04_replication/07_snapshot.html)
- [E4.8　刚刚撤单成功，换个节点为什么又看见原单？](04_replication/08_reads.md) · [交互版](04_replication/08_reads.html)

## 从引擎读结果

分开看记账事件、公共行情和一致性读，组装最小引擎。

- [E5.1　一张订单产生三条记录，翻页时怎样一条不漏？](05_outputs/01_events.md) · [交互版](05_outputs/01_events.html)
- [E5.2　行情屏掉了一帧，要让撮合一起停下来吗？](05_outputs/02_market_data.md) · [交互版](05_outputs/02_market_data.html)
- [E5.3　一个请求能装 128 张单，限流只数请求够吗？](05_outputs/03_admission.md) · [交互版](05_outputs/03_admission.html)
- [E5.4　从空白开始，能不能造一张可回放的订单簿？](05_outputs/04_workbench.md) · [交互版](05_outputs/04_workbench.html)

## 撮合引擎源码

从请求写入找到真实扫单循环，再追到复制事件和快照。

- [R1.1　沿 gRPC 写入口追到 Raft，错投的订单在哪一层结束？](90_source/01_edge.md) · [交互版](90_source/01_edge.html)
- [R1.2　1000 USDT 的限价单，在哪一行变成 10 枚？](90_source/02_units.md) · [交互版](90_source/02_units.html)
- [R1.3　扫单循环里没有排序，为什么第一张就是最好的？](90_source/03_loop.md) · [交互版](90_source/03_loop.html)
- [R1.4　追一笔溢出成交，从 Fixed 乘法到现货消费拒绝](90_source/04_precision.md) · [交互版](90_source/04_precision.html)
- [R1.5　自己的挂单挡路，全成预检和真实撮合会选同一条路吗？](90_source/05_stp.md) · [交互版](90_source/05_stp.html)
- [R1.6　一条改单为什么会同时出现两个“最新序号”？](90_source/06_amend.md) · [交互版](90_source/06_amend.html)
- [R1.7　冰山展示 4，吃掉 6 后为什么第一张还在队头？](90_source/07_iceberg.md) · [交互版](90_source/07_iceberg.html)
- [R1.8　两张止损同一刻越线，哪一张拿到更好的买价？](90_source/08_stops.md) · [交互版](90_source/08_stops.html)
- [R1.9　跟价委托的参考，为什么看普通最优价却要检查全部对手？](90_source/09_peg.md) · [交互版](90_source/09_peg.html)
- [R1.10　一条日志里先挂、再撤、再改，三个结果怎样排号？](90_source/10_batch.md) · [交互版](90_source/10_batch.html)
- [R1.11　实测六条事件只有五种地址，哪一行重复加了偏移？](90_source/11_ordinals.md) · [交互版](90_source/11_ordinals.html)
- [R1.12　引擎记得提交键，为什么还是给不出上次完整成交？](90_source/12_dedupe.md) · [交互版](90_source/12_dedupe.html)
- [R1.13　WAL 的写回调到了，能保证断电后找回这笔订单吗？](90_source/13_wal.md) · [交互版](90_source/13_wal.html)
- [R1.14　新快照只写了一半，重启为什么还能找到旧簿？](90_source/14_snapshot.md) · [交互版](90_source/14_snapshot.html)
- [R1.15　盘口推送跟不上，为什么不把这次撮合回滚掉？](90_source/15_market.md) · [交互版](90_source/15_market.html)
- [R1.16　重放一万次都一致，怎样发现每次都犯同一个错？](90_source/16_properties.md) · [交互版](90_source/16_properties.html)
