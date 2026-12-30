// 课内词典，由 build.mjs 从 terms.mjs 生成。
window.courseTerms = [
 {
  "group": "读懂报价与回执",
  "name": "交易对",
  "alias": "Trading pair · Symbol",
  "meaning": "约定拿什么交易、用什么计价。还要明确是哪个市场。",
  "example": "X/USDT 中每枚 X 报多少 USDT。现货 X 和永续 X 各有自己的队列。",
  "lesson": "F1.2",
  "href": "00_foundations/02_units.html",
  "title": "买 3 枚和花 300，差在哪个单位？"
 },
 {
  "group": "读懂报价与回执",
  "name": "基础资产",
  "alias": "Base asset · 标的",
  "meaning": "数量那一栏在数的东西。",
  "example": "现货买 3 X，3 是枚数。线性永续也能按 X 标量，但持仓 3 不代表钱包多 3 X。",
  "lesson": "F1.3",
  "href": "00_foundations/03_two_markets.html",
  "title": "两次点「买入」，为什么只有一次收到 X？"
 },
 {
  "group": "读懂报价与回执",
  "name": "计价资产",
  "alias": "Quote asset · 计价币",
  "meaning": "给一枚标的标价所用的单位。",
  "example": "99 USDT/X × 2 X = 198 USDT。乘完后枚数单位被约掉。",
  "lesson": "F1.2",
  "href": "00_foundations/02_units.html",
  "title": "买 3 枚和花 300，差在哪个单位？"
 },
 {
  "group": "读懂报价与回执",
  "name": "订单",
  "alias": "Order · 委托",
  "meaning": "买家或卖家交给系统的一组交易条件。",
  "example": "「最多付 102，买 3」可能拆成两张成交小票。未成交的部分也得有去向。",
  "lesson": "F1.1",
  "href": "00_foundations/01_ticket.html",
  "title": "出价 102 买 3 枚，为什么只花了 300？"
 },
 {
  "group": "读懂报价与回执",
  "name": "成交",
  "alias": "Fill · Trade",
  "meaning": "两张相反方向的委托就一段数量达成一致。",
  "example": "买 3 被两名卖家分别满足 2 和 1。订单一张，成交两笔。",
  "lesson": "E2.1",
  "href": "match_engine/02_execution/01_sweep.html",
  "title": "买方肯出 105，为什么第一笔按 99 成交？"
 },
 {
  "group": "读懂报价与回执",
  "name": "受理",
  "alias": "Accepted · HTTP 202",
  "meaning": "入口已经把意图交给产品账本保存，接下来的工作可以异步完成。",
  "example": "拿到订单号后查该订单。仅凭 202 还无法判断挂单量和成交价。",
  "lesson": "S2.5",
  "href": "spot/02_admission/05_receipt.html",
  "title": "返回 202 后，前端下一次应该查什么？"
 },
 {
  "group": "读懂报价与回执",
  "name": "成交金额",
  "alias": "Quote amount · Turnover",
  "meaning": "逐笔用成交价乘实际成交量，再把金额相加。",
  "example": "2 × 99 + 1 × 102 = 300。306 是这张限价买单允许的最大买入金额。",
  "lesson": "F1.1",
  "href": "00_foundations/01_ticket.html",
  "title": "出价 102 买 3 枚，为什么只花了 300？"
 },
 {
  "group": "读懂报价与回执",
  "name": "成交均价",
  "alias": "VWAP · Volume weighted average price",
  "meaning": "每一枚获得同样的投票权，成交多的价格权重更大。",
  "example": "两枚 99 和一枚 102 的均价为 300 ÷ 3 = 100。把两个报价平分会得到错误的 100.5。",
  "lesson": "P3.2",
  "href": "perp/03_position/02_entry.html",
  "title": "先买 2 枚 99，再买 1 枚 102，均价为什么不是 100.5？"
 },
 {
  "group": "读懂报价与回执",
  "name": "买一与卖一",
  "alias": "Best bid / Best ask · BBO",
  "meaning": "当前愿意出最高价买的人和愿意以最低价卖的人。",
  "example": "买一 98、卖一 99。要立刻买入，先看卖一有多少量。",
  "lesson": "E1.1",
  "href": "match_engine/01_book/01_spread.html",
  "title": "买一是 98，卖一是 99，哪一个才是市场价？"
 },
 {
  "group": "读懂报价与回执",
  "name": "价差与中点",
  "alias": "Spread · Mid price",
  "meaning": "卖一减买一是价差，两者的平均值叫中点。",
  "example": "98 和 99 相差 1，中点 98.5。簿上未必存在一张 98.5 的订单。",
  "lesson": "E1.1",
  "href": "match_engine/01_book/01_spread.html",
  "title": "买一是 98，卖一是 99，哪一个才是市场价？"
 },
 {
  "group": "读懂报价与回执",
  "name": "挂单方",
  "alias": "Maker · 被动方",
  "meaning": "先在簿上等，后被别人取走数量的一方。",
  "example": "甲先挂 99 卖 2，小林后来用限价 102 买到它。甲是这笔成交的 maker。",
  "lesson": "E2.1",
  "href": "match_engine/02_execution/01_sweep.html",
  "title": "买方肯出 105，为什么第一笔按 99 成交？"
 },
 {
  "group": "读懂报价与回执",
  "name": "吃单方",
  "alias": "Taker · 主动方",
  "meaning": "新来的订单主动与等候者成交。",
  "example": "限价单也可吃单。部分成交后留下的余量又可能成为下一笔的挂单方。",
  "lesson": "E2.1",
  "href": "match_engine/02_execution/01_sweep.html",
  "title": "买方肯出 105，为什么第一笔按 99 成交？"
 },
 {
  "group": "读懂报价与回执",
  "name": "滑点",
  "alias": "Slippage",
  "meaning": "预期参考价与实际成交均价之间的差异，要说清比较的方向和基准。",
  "example": "以卖一 99 为基准，均价 100，多付约 1.01%。相对限价 102 却有价格改善。",
  "lesson": "E2.2",
  "href": "match_engine/02_execution/02_slippage.html",
  "title": "市价买入，看到 99 就能全按 99 买到吗？"
 },
 {
  "group": "读懂报价与回执",
  "name": "基点",
  "alias": "Basis point · bp · bps",
  "meaning": "一万分之一。用整数描述较小的费率。",
  "example": "10 个基点 = 0.1% = 0.001。若按金额收费，200 × 0.001 = 0.2。",
  "lesson": "E2.5",
  "href": "match_engine/02_execution/05_fees.html",
  "title": "手续费 0.1%，到底乘 2 还是乘 200？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "撮合引擎",
  "alias": "Matching engine",
  "meaning": "按统一顺序处理买卖委托，决定对手、数量、价格和余量。",
  "example": "同一套引擎代码能为两类市场服务。订单簿分开运行，余额由对应产品的账本维护。",
  "lesson": "E4.1",
  "href": "match_engine/04_replication/01_partition.html",
  "title": "同是 X/USDT，为什么要有两张订单簿？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "订单簿",
  "alias": "Order book · LOB",
  "meaning": "等待成交的买单和卖单，按价格、先后顺序排好。",
  "example": "看上去同价有 5 枚，内部可能是甲的 2 加乙的 3。先买一枚会减少甲的量。",
  "lesson": "E1.2",
  "href": "match_engine/01_book/02_priority.html",
  "title": "早来的甲，为什么会排在丙后面？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "深度",
  "alias": "Depth · Level",
  "meaning": "把同价位对外可见的数量合在一起，观察每个价位能看到多少供需。",
  "example": "卖一只有 2 枚，买 3 可能得再上一档。冰山的隐藏部分不能直接从可见深度读出。",
  "lesson": "E3.4",
  "href": "match_engine/03_lifecycle/04_iceberg.html",
  "title": "只能看到 3 枚，为什么一口能买到 7 枚？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "价格时间优先",
  "alias": "Price-time priority · FIFO",
  "meaning": "先看对主动方更有利的价格，再按同价队列顺序处理。",
  "example": "甲先报 101 卖，乙后来报 99 卖。买单先取乙。同价时才轮到先来的排在前面。",
  "lesson": "E1.2",
  "href": "match_engine/01_book/02_priority.html",
  "title": "早来的甲，为什么会排在丙后面？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "价格步长",
  "alias": "Tick size · 价位",
  "meaning": "相邻合法报价之间的间隔。",
  "example": "若每档 0.5，99.50 合法，99.25 即使能存下也不在格子上。",
  "lesson": "E1.3",
  "href": "match_engine/01_book/03_grid.html",
  "title": "能记两位小数，为什么 99.25 还会被拒？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "数量步长",
  "alias": "Lot size · Step size",
  "meaning": "下单数量允许变化的最小间隔。",
  "example": "步长 0.01 X，1.03 X 可用，1.035 X 需要按规则转换或被拒绝。",
  "lesson": "E1.3",
  "href": "match_engine/01_book/03_grid.html",
  "title": "能记两位小数，为什么 99.25 还会被拒？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "按金额下单",
  "alias": "Quote volume · Quote order qty",
  "meaning": "用计价币指定目标，按项目规则换成基础资产数量。",
  "example": "参考价 100、预算 150.005，按 0.01 的数量格向下取整是 1.50。卖方取整方向可能不同。",
  "lesson": "E1.4",
  "href": "match_engine/01_book/04_quote_volume.html",
  "title": "同样填 150.005，为什么买和卖差一小手？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "限价单",
  "alias": "Limit order",
  "meaning": "买方规定最高支付价，卖方规定最低接受价。",
  "example": "买限价 102 可以按 99 成交，不能跨到 103。余量是否排队另看有效方式。",
  "lesson": "E2.1",
  "href": "match_engine/02_execution/01_sweep.html",
  "title": "买方肯出 105，为什么第一笔按 99 成交？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "市价单",
  "alias": "Market order",
  "meaning": "立即按对手当下可成交的报价依次取量。",
  "example": "先买到 2 枚 99，下一枚可能要付 102。深度不足时可能只成交一部分。",
  "lesson": "E2.2",
  "href": "match_engine/02_execution/02_slippage.html",
  "title": "市价买入，看到 99 就能全按 99 买到吗？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "余量",
  "alias": "Remaining · Resting volume",
  "meaning": "要区分还没成交的量和此刻真正挂在簿上等待的量。",
  "example": "买 5 成交 3 后撤去 2，未成交过的有 2，在簿量是 0。",
  "lesson": "S3.2",
  "href": "spot/03_dispatch/02_binding.html",
  "title": "有了引擎序号，为什么还不能一律标记「已挂单」？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "有效方式",
  "alias": "Time in force · TIF",
  "meaning": "告诉引擎怎样处理时间和未满足的数量。",
  "example": "相同限价与数量改为 GTC、IOC、FOK，可能挂 2、撤 2 或整单一枚也不买。",
  "lesson": "E2.3",
  "href": "match_engine/02_execution/03_time_in_force.html",
  "title": "想买 5 枚却只有 3 枚可买，怎么办？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "持续有效",
  "alias": "GTC · Good till canceled",
  "meaning": "符合条件的限价余量可以继续在簿上排队。",
  "example": "买 5 只成交 3，剩余 2 继续等。成交、撤销或其他终止事件会结束等待。",
  "lesson": "E2.3",
  "href": "match_engine/02_execution/03_time_in_force.html",
  "title": "想买 5 枚却只有 3 枚可买，怎么办？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "立即成交剩余撤销",
  "alias": "IOC · Immediate or cancel",
  "meaning": "现在能成交多少就拿多少，未满足的部分退出。",
  "example": "买 5 遇到 3，成交 3，撤去 2。后续卖家来了也不会再碰到这张余单。",
  "lesson": "E2.3",
  "href": "match_engine/02_execution/03_time_in_force.html",
  "title": "想买 5 枚却只有 3 枚可买，怎么办？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "全部立即成交或取消",
  "alias": "FOK · Fill or kill",
  "meaning": "当前无法一次满足全部要求时，一笔也不取。",
  "example": "只允许买到 5 枚，按真实规则合计只有 3 可以成交。原来那 3 枚仍应留在簿上。",
  "lesson": "E2.3",
  "href": "match_engine/02_execution/03_time_in_force.html",
  "title": "想买 5 枚却只有 3 枚可买，怎么办？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "到时失效",
  "alias": "GTD · Good till date",
  "meaning": "委托带有截止时间。引擎依据记录的受理时间执行相应清理。",
  "example": "截止值 1000，处理时间等于 1000 就落在过期一侧。无新命令时还要考虑谁驱动清理。",
  "lesson": "E3.3",
  "href": "match_engine/03_lifecycle/03_expiry.html",
  "title": "过期时刻到了，谁把挂单从簿上拿走？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "只挂单",
  "alias": "Post only · Maker only",
  "meaning": "限定只能提供流动性，阻止一进簿就主动成交。",
  "example": "当前卖一 99，提交只挂买价 102，先判断会不会立即交叉。",
  "lesson": "E1.5",
  "href": "match_engine/01_book/05_admission.html",
  "title": "把几个合法选项勾在一起，订单还合法吗？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "自成交保护",
  "alias": "STP · Self-trade prevention",
  "meaning": "同一身份的买卖委托相遇时，按约定让一边或两边退出。",
  "example": "检查 FOK 能否全成时，不能把实际会被自成交规则跳过的量算进去。",
  "lesson": "E2.4",
  "href": "match_engine/02_execution/04_self_trade.html",
  "title": "买单碰到自己的卖单，谁应该退出？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "改单",
  "alias": "Amend · Replace",
  "meaning": "更改尚未完成的委托，可能同时改变队列位置和绑定。",
  "example": "同价减量可保位。同价增量或改价要按本项目规则重新取得顺序。",
  "lesson": "E3.2",
  "href": "match_engine/03_lifecycle/02_amend.html",
  "title": "同价减量能保留位置，为什么加量要重排？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "冰山单",
  "alias": "Iceberg · Display quantity",
  "meaning": "总量中只展示一小批，每批被吃完再露出下一批。",
  "example": "总量 10、展示 3、一次吃 7，剩 3。当前引擎原位补货，队列政策由实现决定。",
  "lesson": "E3.4",
  "href": "match_engine/03_lifecycle/04_iceberg.html",
  "title": "只能看到 3 枚，为什么一口能买到 7 枚？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "停止单",
  "alias": "Stop order · 止损单",
  "meaning": "先等触发信号，触发后才按指定的方式寻找成交。",
  "example": "触发价 95，触发后买一只剩 93，卖出成交可能是 93。",
  "lesson": "E3.5",
  "href": "match_engine/03_lifecycle/05_stop.html",
  "title": "止损触发在 95，为什么实际只卖到 93？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "跟踪止损",
  "alias": "Trailing stop",
  "meaning": "用有利方向上的极值移动触发线，价格回头时保留极值。",
  "example": "卖出保护距离 5，最高见 106 后触发线为 101。跌回 103 时触发线仍为 101。",
  "lesson": "E3.6",
  "href": "match_engine/03_lifecycle/06_trailing.html",
  "title": "跟踪止损为什么只往一个方向移动？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "跟价单",
  "alias": "Pegged order · Peg",
  "meaning": "挂单价随指定参考价格调整，要处理自我引用、越界和重新排队。",
  "example": "若把自己的报价不断当新基准再加一档，价格会无故漂移。",
  "lesson": "E3.7",
  "href": "match_engine/03_lifecycle/07_peg.html",
  "title": "挂单自动跟价，为什么不能拿自己当基准？"
 },
 {
  "group": "撮合规则与订单类型",
  "name": "市价转限价",
  "alias": "MTL · Market to limit",
  "meaning": "先按市价扫，符合条件的余量再按本次最后一笔成交价挂出。",
  "example": "最后成交在 102，就按 102 转挂。一次也没成交时没有这样的价格依据。",
  "lesson": "E3.8",
  "href": "match_engine/03_lifecycle/08_market_to_limit.html",
  "title": "市价扫完还有余量，能按最后那一口继续等吗？"
 },
 {
  "group": "现货、资产与清算",
  "name": "现货",
  "alias": "Spot",
  "meaning": "交易完成后交割两种实际资产，买家拿币，卖家拿钱。",
  "example": "忽略费用，小林用 300 USDT 买到 3 X。他的钱包增加 3 X，也减少 300 USDT。",
  "lesson": "F1.3",
  "href": "00_foundations/03_two_markets.html",
  "title": "两次点「买入」，为什么只有一次收到 X？"
 },
 {
  "group": "现货、资产与清算",
  "name": "账本",
  "alias": "Ledger",
  "meaning": "维护账户、订单、冻结、入账进度及其变化规则的服务。",
  "example": "引擎说「甲卖给乙 2 枚」，账本负责把两种资产分别从谁移给谁记清楚。",
  "lesson": "S1.1",
  "href": "spot/01_assets/01_accounts.html",
  "title": "第一笔 500 USDT 存进来，谁的余额会是负数？"
 },
 {
  "group": "现货、资产与清算",
  "name": "可用余额",
  "alias": "Available balance",
  "meaning": "按当前账本和产品规则仍能使用的余额。",
  "example": "有 500，先冻 306，可用 194。再买需要 200 的单子会被余额检查挡住。",
  "lesson": "S1.3",
  "href": "spot/01_assets/03_hold.html",
  "title": "钱包里有 500，为什么第二笔 200 的订单发不出去？"
 },
 {
  "group": "现货、资产与清算",
  "name": "冻结",
  "alias": "Hold · Reserved · Locked",
  "meaning": "把可用余额划入已有责任占用的部分，避免同一笔钱承诺给两张单。",
  "example": "现货以 102 买 3，零费先冻 306。还未成交时支付给卖家的金额为零。",
  "lesson": "S2.2",
  "href": "spot/02_admission/02_freeze.html",
  "title": "限价买 3 枚，为什么有时要留 306.31？"
 },
 {
  "group": "现货、资产与清算",
  "name": "价格改善",
  "alias": "Price improvement",
  "meaning": "成交价格比自己设定的限价更有利，产生一段未使用的预留。",
  "example": "按 102 预留，实际按 99 买 2，差额 6 可能仍在冻结中，何时返还要查释放规则。",
  "lesson": "S4.3",
  "href": "spot/04_settlement/03_improvement.html",
  "title": "第一笔便宜了 6，为什么可用余额还没涨？"
 },
 {
  "group": "现货、资产与清算",
  "name": "交易费与返佣",
  "alias": "Trading fee · Rebate",
  "meaning": "按角色、计费资产和费率计算，正费用支付给费用账户，负费用可能形成返还。",
  "example": "买 2 X，费率 0.1%，若从所得 X 扣，净收 1.998 X。另一边可能按 USDT 收。",
  "lesson": "S4.2",
  "href": "spot/04_settlement/02_fee_account.html",
  "title": "买到 2 枚为什么只收到 1.998？费用去了哪里？"
 },
 {
  "group": "现货、资产与清算",
  "name": "分录",
  "alias": "Journal entry · Posting",
  "meaning": "一次会计动作在各个账户、各币种上留下的增减记录。",
  "example": "A 转 2 X 给 B，若从中收 0.002 X，三条变化为 −2、+1.998、+0.002。",
  "lesson": "S4.1",
  "href": "spot/04_settlement/01_two_legs.html",
  "title": "一笔成交到底要改哪四个余额？"
 },
 {
  "group": "现货、资产与清算",
  "name": "逐币守恒",
  "alias": "Conservation · Double entry",
  "meaning": "把同一资产的所有相关账户放在一起，检查本次增减之和。",
  "example": "X 和 USDT 分开核对。还要检查每个用户的余额与占用，总数相抵也可能转错人。",
  "lesson": "S1.4",
  "href": "spot/01_assets/04_audit.html",
  "title": "钱对得上，怎么还会是一本坏账？"
 },
 {
  "group": "现货、资产与清算",
  "name": "下单意图",
  "alias": "Intent",
  "meaning": "产品账本认可并持久保存的业务要求，包含订单身份和执行条件。",
  "example": "意图已经写好但引擎尚未收到。重启后应能找到待办，用户的钱仍受保护。",
  "lesson": "S2.4",
  "href": "spot/02_admission/04_intent.html",
  "title": "冻结、订单、发件箱，为什么必须一起写？"
 },
 {
  "group": "现货、资产与清算",
  "name": "发件箱",
  "alias": "Outbox",
  "meaning": "把需要发给其他服务的工作与本地业务状态一起提交。",
  "example": "冻结成功后进程立刻退出，接手人还能从账本查到待发送的下单任务。",
  "lesson": "S2.4",
  "href": "spot/02_admission/04_intent.html",
  "title": "冻结、订单、发件箱，为什么必须一起写？"
 },
 {
  "group": "现货、资产与清算",
  "name": "投递员",
  "alias": "Dispatcher",
  "meaning": "领取待办，把委托、撤单或改单命令送往目标引擎并记录结果的进程。",
  "example": "发出去后没收到回执，要先判断上次是否已执行。投递员自己重启不会撤销那笔成交。",
  "lesson": "S3.1",
  "href": "spot/03_dispatch/01_lease.html",
  "title": "两个投递员都看见同一条待办，谁去发？"
 },
 {
  "group": "现货、资产与清算",
  "name": "租约",
  "alias": "Lease",
  "meaning": "有截止时间的一次处理资格，失效后可由其他执行者接手。",
  "example": "甲拿到租约后停顿，乙接手。甲可能已经发过请求，还需要稳定标识和结果核对。",
  "lesson": "S3.1",
  "href": "spot/03_dispatch/01_lease.html",
  "title": "两个投递员都看见同一条待办，谁去发？"
 },
 {
  "group": "现货、资产与清算",
  "name": "绑定",
  "alias": "Binding",
  "meaning": "把账本订单身份和引擎返回的目标、顺序号对应起来。",
  "example": "成交先到，绑定 17 还未保存，消费端需要暂时等待，不能猜测钱属于谁。",
  "lesson": "S3.2",
  "href": "spot/03_dispatch/02_binding.html",
  "title": "有了引擎序号，为什么还不能一律标记「已挂单」？"
 },
 {
  "group": "现货、资产与清算",
  "name": "消费与入账",
  "alias": "Ingestor · Settlement",
  "meaning": "读取可信的有序执行事件，把它们转换成余额、订单或仓位的变化并记住进度。",
  "example": "两笔成交可以在同一页到达。若第二笔不合法，应验证第一笔和游标是否一起回退。",
  "lesson": "S4.5",
  "href": "spot/04_settlement/05_undo.html",
  "title": "第二笔坏了，第一笔已经写过的钱怎样收回来？"
 },
 {
  "group": "现货、资产与清算",
  "name": "待撤",
  "alias": "Cancel pending",
  "meaning": "账本已收到撤单请求，引擎的实际取消结果仍需确认。",
  "example": "撤单前已成交 2 枚，取消只能处理余下 1 枚。不能按最初 3 枚解除冻结。",
  "lesson": "S3.4",
  "href": "spot/03_dispatch/04_cancel.html",
  "title": "用户点了撤单，为什么一秒后仍然收到成交？"
 },
 {
  "group": "现货、资产与清算",
  "name": "限制新增",
  "alias": "Close-only · 保护模式",
  "meaning": "目标遇到风险时收紧入口。能做的操作取决于具体产品。",
  "example": "普通现货消费器可请求限制新单和改单，保留撤单。旧成交仍要入账，恢复消费后还要确认是否开放。",
  "lesson": "S5.2",
  "href": "spot/05_recovery/02_grace.html",
  "title": "成交比绑定先到，为什么先等几秒才限制新订单？"
 },
 {
  "group": "现货、资产与清算",
  "name": "对账",
  "alias": "Reconciliation",
  "meaning": "取可比较的时点与身份，逐条核对各系统分别掌握的事实。",
  "example": "两边都写「4 张」，也可能少了甲又多了乙。比较目标、序号、在簿量和资金责任。",
  "lesson": "S5.4",
  "href": "spot/05_recovery/04_reconcile.html",
  "title": "两本清单各自都对，为什么放在一起会多出一张订单？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "接入层",
  "alias": "BFF · Backend for frontend · 订单服务",
  "meaning": "面向网页、客户端的入口，检查请求、转换单位、调用后端接口并返回凭据。",
  "example": "预估需要 306 到 306.31，最终够不够、能否冻结，由拿着真实余额的账本判断。",
  "lesson": "S2.1",
  "href": "spot/02_admission/01_preflight.html",
  "title": "用户点买入之前，哪一层该先说「不行」？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "远程调用",
  "alias": "RPC · gRPC",
  "meaning": "向另一个进程发送带有结构的请求，等待它的回答。",
  "example": "引擎已经执行而回程网络断开，调用者看到超时。不能把超时直接当作拒绝。",
  "lesson": "E4.5",
  "href": "match_engine/04_replication/05_idempotency.html",
  "title": "引擎已经成交，回执丢了，重发会再买一次吗？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "幂等",
  "alias": "Idempotency",
  "meaning": "在约定的身份、参数和记忆范围内重复一个请求，只产生一次业务效果。",
  "example": "同一张 500 存款凭证重放两次，仍只增加 500。换成 700 沿用旧编号要查冲突。",
  "lesson": "S1.2",
  "href": "spot/01_assets/02_external.html",
  "title": "同一张存款凭证来了两遍，怎么只加一次钱？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "提交键",
  "alias": "Submission key · Dedupe",
  "meaning": "在引擎一侧辨认同一次提交的稳定标识，作用范围和保留期限要写进协议。",
  "example": "换主后按原键查。如果旧记录已被淘汰，查不到不足以证明当初没有成交。",
  "lesson": "S3.3",
  "href": "spot/03_dispatch/03_quarantine.html",
  "title": "三天前的提交查不到，重发一次安全吗？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "顺序号",
  "alias": "Sequence · Seq",
  "meaning": "引擎用来辨识订单、保留队列优先权的内部编号。要带上所属引擎。",
  "example": "用户填写的 id 可以重复。改单后绑定可能换到新序号，撤单应使用当前有效身份。",
  "lesson": "F1.5",
  "href": "00_foundations/05_identity.html",
  "title": "一笔订单为什么要有这么多编号？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "复制日志",
  "alias": "Raft log · 共识",
  "meaning": "多个副本按协议确认一条共同的命令顺序，各自据此更新状态。",
  "example": "三台机器收到包的顺序可以不同，应用时必须按同一已提交顺序决定谁先买到。",
  "lesson": "E4.2",
  "href": "match_engine/04_replication/02_raft.html",
  "title": "三台机器都能撮合，谁说哪张单先来？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "领导者与多数派",
  "alias": "Leader · Quorum",
  "meaning": "领导者协调写入，稳定成员配置下多数副本参与确认。",
  "example": "教学例里 3 个投票成员的多数是 2。不能把这个数字直接代入所有部署或成员变更。",
  "lesson": "E4.2",
  "href": "match_engine/04_replication/02_raft.html",
  "title": "三台机器都能撮合，谁说哪张单先来？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "状态机",
  "alias": "State machine · Apply",
  "meaning": "给定旧状态和同一条命令，按照规则计算新状态和输出。",
  "example": "重放 GTD 委托时读命令里的时间。各副本都看本机当前时间会得出不同的过期结果。",
  "lesson": "E4.3",
  "href": "match_engine/04_replication/03_apply.html",
  "title": "重放昨天的订单，怎样得到同一张簿？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "批次",
  "alias": "Batch",
  "meaning": "把多项工作放进同一次提交或处理，减少重复开销。是否一起成功要单独定义。",
  "example": "引擎批次内一张被拒，后续仍可执行。账本同一入账页可以要求失败时整页回退。",
  "lesson": "E4.4",
  "href": "match_engine/04_replication/04_batch.html",
  "title": "把三张单装进一次提交，失败也要一起退吗？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "日志位置",
  "alias": "Log index",
  "meaning": "标出命令在某个复制组中的位置。",
  "example": "日志 80 可能含三次动作。现货账本和引擎各自的 80 不可用来比较谁先发生。",
  "lesson": "E5.1",
  "href": "match_engine/05_outputs/01_events.html",
  "title": "一张订单产生三条记录，翻页时怎样一条不漏？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "项内序号",
  "alias": "Ordinal",
  "meaning": "给同一日志项展开出的多条事件编号，消费端借此区分进度。",
  "example": "理想位置如 (80,0)、(80,1)。R1.11 展示跟价与批次组合时的重复编号反例。",
  "lesson": "R1.11",
  "href": "match_engine/90_source/11_ordinals.html",
  "title": "实测六条事件只有五种地址，哪一行重复加了偏移？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "游标",
  "alias": "Cursor · Offset",
  "meaning": "记录最后处理到哪里，恢复时用它找下一条待处理事件。",
  "example": "已处理 (80,0)，下一条可能是 (80,1)。直接跳到 81 会漏账。",
  "lesson": "S5.1",
  "href": "spot/05_recovery/01_cursor.html",
  "title": "重启后从第几条继续？只记日志号会漏掉谁？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "保留窗口",
  "alias": "Retention window",
  "meaning": "系统还能提供的那一段历史范围，超过它可能再也查不到原记录。",
  "example": "消费者停得太久，最早保留事件已经越过它的书签。先补证据和对账再决定起点。",
  "lesson": "S5.3",
  "href": "spot/05_recovery/03_archive.html",
  "title": "书签已经掉出保留窗口，能不能直接从最新一条继续？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "预写日志",
  "alias": "WAL · Write-ahead log",
  "meaning": "先记下需要恢复的命令。写到内存缓冲、交给操作系统与完成磁盘同步是不同阶段。",
  "example": "进程退出和整机断电的后果可能不同，必须检查实际同步方式。",
  "lesson": "E4.6",
  "href": "match_engine/04_replication/06_wal.html",
  "title": "说「写进日志」时，数据离断电安全还有多远？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "快照",
  "alias": "Snapshot",
  "meaning": "保存某个确定进度下的状态，用它加上后续日志缩短恢复时间。",
  "example": "一张盘口图没记录隐藏量、去重窗口和等待触发的单。快照恢复后还要试下一次操作。",
  "lesson": "E4.7",
  "href": "match_engine/04_replication/07_snapshot.html",
  "title": "一张订单簿截图，能让引擎原样复活吗？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "线性一致读",
  "alias": "Linearizable read",
  "meaning": "读必须反映开始读之前已经完成的相关写入，可能需要先确认领导权并等待应用进度。",
  "example": "撤单已被确认，读旧副本仍显示挂单。需要选能满足这次要求的读路径。",
  "lesson": "E4.8",
  "href": "match_engine/04_replication/08_reads.html",
  "title": "刚刚撤单成功，换个节点为什么又看见原单？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "行情缺口",
  "alias": "GAP · Market data",
  "meaning": "公共行情推送中间缺失了更新，继续在旧画面上叠加增量可能得到错误深度。",
  "example": "检测到缺口后重取可靠快照和连续增量。账本另走订单结果流。",
  "lesson": "E5.2",
  "href": "match_engine/05_outputs/02_market_data.html",
  "title": "行情屏掉了一帧，要让撮合一起停下来吗？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "背压",
  "alias": "Backpressure",
  "meaning": "下游跟不上时，把压力反馈给上游，限制继续涌入的工作。",
  "example": "公开行情支路可丢帧并提示缺口，涉及钱的消费支路要保留进度、控制新增并补齐历史。",
  "lesson": "D1.9",
  "href": "design/01_blueprint/09_capacity.html",
  "title": "毕业设计九 · 算一算，消费停 18 秒还能不能追上？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "账本单元",
  "alias": "Ledger cell · Shard · 分片",
  "meaning": "负责一部分账户和订单的独立账本，有自己的提交顺序和进度。",
  "example": "成交只有一笔，买方归 A、卖方归 B。A 已记账并不说明 B 已经追上。",
  "lesson": "P7.1",
  "href": "perp/07_scale/01_binding.html",
  "title": "同一个合约只撮合一次，怎么知道找哪本账？"
 },
 {
  "group": "复制、重试与恢复",
  "name": "进度屏障",
  "alias": "Barrier · Watermark",
  "meaning": "一页相关事件处理完后，明确告诉各单元可以把安全进度记到哪里。",
  "example": "B 这一页没有自己的成交，仍需要收到推进进度的命令，否则重启时难判断它是否追上。",
  "lesson": "P7.3",
  "href": "perp/07_scale/03_page.html",
  "title": "为什么页尾要再发一张空的入账指令？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "永续合约",
  "alias": "Perpetual swap · Perp",
  "meaning": "按协议持续持有价格涨跌风险，没有固定到期日。",
  "example": "开多 3 X 后得到一份数量为 +3 的仓位。盈亏、费用、抵押都要按合约约定计算。",
  "lesson": "P1.1",
  "href": "perp/01_contract/01_exposure.html",
  "title": "在永续市场买 3 枚，为什么没有 3 枚可以提走？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "线性合约",
  "alias": "Linear contract",
  "meaning": "固定数量下，价格每变动一元，盈亏变化量相同。",
  "example": "本课采用单位乘数。多 3 枚，价格从 100 到 104，浮盈 3 × 4 = 12 USDT。",
  "lesson": "P1.2",
  "href": "perp/01_contract/02_pnl.html",
  "title": "价格涨了 4，为什么多头赚 12，空头亏 12？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "方向与净仓",
  "alias": "Long / Short · Net position",
  "meaning": "用带正负号的数记同一用户在一个合约上的方向和数量，多头为正，空头为负。",
  "example": "多 3 后卖 5，先把多头 3 平掉，再建空头 2，最后为 −2。",
  "lesson": "P3.1",
  "href": "perp/03_position/01_split.html",
  "title": "同一笔卖出为什么既能平多，又能开空？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "名义价值",
  "alias": "Notional",
  "meaning": "用所选参考价衡量整份合约敞口有多大。",
  "example": "3 枚 × 100 = 300 USDT。按限价预估可能用 102 得到 306，风险估值又可用标记价。",
  "lesson": "P1.3",
  "href": "perp/01_contract/03_leverage.html",
  "title": "用 60 承担 300 的风险，5 倍杠杆究竟放大了什么？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "杠杆",
  "alias": "Leverage",
  "meaning": "用多少抵押承担多大名义价值。区分用户选择值、规则上限和实际比例。",
  "example": "名义 300、抵押 60，对应 5 倍。数量仍是 3，价格跌 10 仍亏 30。",
  "lesson": "P1.3",
  "href": "perp/01_contract/03_leverage.html",
  "title": "用 60 承担 300 的风险，5 倍杠杆究竟放大了什么？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "初始保证金",
  "alias": "Initial margin · IM",
  "meaning": "开仓时按名义、杠杆与风险档位准备的抵押。订单预留还可能包括手续费。",
  "example": "简化无费 5 倍场景，按上限 306 留 61.2，实际成交 300 对应 60。",
  "lesson": "P2.6",
  "href": "perp/02_collateral/06_reserve.html",
  "title": "按 5 倍买 3 枚，61.2 之外还要留多少钱？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "逐仓保证金",
  "alias": "Isolated margin",
  "meaning": "划给某份仓位的风险资金，是钱包已占用的一部分。",
  "example": "可用 440、已占用 60，仓位明细写 60。钱包合计 500，不能再加一遍仓位里的 60。",
  "lesson": "P1.4",
  "href": "perp/01_contract/04_isolated.html",
  "title": "账户冻结 60，仓位保证金也是 60，要把它们加起来吗？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "风险档位",
  "alias": "Risk tier · Position tier",
  "meaning": "按敞口规模选适用的杠杆上限、维持率等规则。",
  "example": "名义 300，选 10 倍但档位只准 5 倍，准入至少要 60。R3.8 继续追成交时使用的口径。",
  "lesson": "P1.6",
  "href": "perp/01_contract/06_tiers.html",
  "title": "选择 10 倍却被要求交 60，风险档位怎样生效？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "抵押桥",
  "alias": "Collateral bridge · Transfer",
  "meaning": "把跨产品划转拆成带业务编号、分别可确认和可恢复的几个步骤。",
  "example": "现货已经扣了 200 而永续还没到账，先按原划转号查证，避免重复扣款。",
  "lesson": "P2.1",
  "href": "perp/02_collateral/01_bridge_in.html",
  "title": "从现货划 200 到永续，钱为什么先到托管账户？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "托管与支撑",
  "alias": "Escrow · Backing",
  "meaning": "核对永续账本记给用户的抵押是否有相应的资金支持。",
  "example": "两本账各自都平，也可能有一笔先发放、未托管的 30。要把进行中的划转单列出来。",
  "lesson": "P2.4",
  "href": "perp/02_collateral/04_backing.html",
  "title": "所有钱包自己都平，托管为什么还会差 30？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "已实现盈亏",
  "alias": "Realized PnL",
  "meaning": "关闭一部分旧风险后，按实际成交价与旧成本计算出来的损益。",
  "example": "多头入场 100，按 110 平 1，赚 10。若还退 20 抵押，可用增加 30，其中利润只有 10。",
  "lesson": "P3.3",
  "href": "perp/03_position/03_reduce.html",
  "title": "平掉三分之一，可用多了 30，究竟赚了多少？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "未实现盈亏",
  "alias": "Unrealized PnL · 浮盈浮亏",
  "meaning": "用当前估值与入场成本之差，衡量未平部分的损益。",
  "example": "入场 100、标记 90、净仓 +3，未实现为 −30。尚未发生按 90 平仓的交易。",
  "lesson": "P1.2",
  "href": "perp/01_contract/02_pnl.html",
  "title": "价格涨了 4，为什么多头赚 12，空头亏 12？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "翻向",
  "alias": "Flip · Reverse",
  "meaning": "一笔反向成交的数量超过原仓位，导致方向变化。",
  "example": "多头 3 在 110 卖掉 5，旧仓按 3 结清，新空 2 的起点为 110。",
  "lesson": "P3.5",
  "href": "perp/03_position/05_flip.html",
  "title": "从多 3 翻成空 2，哪部分盈亏应该结清？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "只减仓",
  "alias": "Reduce-only",
  "meaning": "只允许减少已有反向敞口，还要考虑其他在途委托已预留的平仓量。",
  "example": "持有 +3，第一单已预留卖 2，下一张只减仓卖 2 会使合计 4 超过 3。",
  "lesson": "P3.7",
  "href": "perp/03_position/07_reduce_only.html",
  "title": "仓位只有 3，为什么不能同时挂两张卖 2 的只减仓？"
 },
 {
  "group": "永续、仓位与抵押",
  "name": "持仓量",
  "alias": "Open interest · OI",
  "meaning": "本项目永续账本在一个单元里累计各人仓位的绝对值。查看外部行情时另核口径。",
  "example": "+3 与 −3 的成交量为 3，净和为 0，该单元的绝对量合计为 6。",
  "lesson": "P3.11",
  "href": "perp/03_position/11_interest.html",
  "title": "两个人各开 3 枚，这个项目的持仓统计为什么增加 6？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "最新价",
  "alias": "Last price",
  "meaning": "最近一笔实际成交的价格，受这笔交易当时的市场深度影响。",
  "example": "一笔很小的单成交在 85，不能仅凭它断定所有仓位的风险参考都应立刻改到 85。",
  "lesson": "P4.1",
  "href": "perp/04_mark/01_three_prices.html",
  "title": "最新成交跌到 85，为什么仓位面板还用 99.9 估值？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "指数价",
  "alias": "Index price",
  "meaning": "从合格来源聚合出的外部价格参考，先处理陈旧、异常或不足的输入。",
  "example": "五个来源，一个过期、一个明显偏离。先判断哪些仍合格，再看能否达到最低数量。",
  "lesson": "P4.2",
  "href": "perp/04_mark/02_sources.html",
  "title": "五个来源里有一个停更、一个报了 150，还能信谁？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "标记价",
  "alias": "Mark price",
  "meaning": "估算风险的价格。项目由账本外进程生成，还要检查新鲜度与偏离。",
  "example": "三条候选是 60,000、60,003、60,001，取中间的 60,001。卖出时仍要看真实买单。",
  "lesson": "P4.4",
  "href": "perp/04_mark/04_median.html",
  "title": "60,000、60,003、60,001，最终标记为什么取中间那个？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "基差",
  "alias": "Basis",
  "meaning": "这条标记价格链上，合约买卖中点与指数之间的差。",
  "example": "中点 60,010、指数 60,000，基差为 +10。买一和卖一之间的距离另叫价差。",
  "lesson": "P4.3",
  "href": "perp/04_mark/03_ema.html",
  "title": "指数不动，合约突然贵了 10，标记要跟多少？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "指数移动平均",
  "alias": "EMA · Exponential moving average",
  "meaning": "保留一部分旧观察，让新样本逐步影响估值。",
  "example": "本项目平滑基差的权重为 0.2。旧值 0，连续两轮新值 10，结果先 2 后 3.6。",
  "lesson": "P4.3",
  "href": "perp/04_mark/03_ema.html",
  "title": "指数不动，合约突然贵了 10，标记要跟多少？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "止盈止损",
  "alias": "TP / SL · Take profit / Stop loss",
  "meaning": "满足价格条件后发出退出意图。触发、下单、成交和入账分别确认。",
  "example": "多仓已自行平掉时，迟到的止损要重新检查仓位，避免误开一份新空仓。",
  "lesson": "P4.8",
  "href": "perp/04_mark/08_decision.html",
  "title": "止损触发的那一刻，用户刚好自己平仓了怎么办？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "资金费",
  "alias": "Funding payment",
  "meaning": "永续用周期性收付影响持仓成本，推动合约价格接近参考市场。",
  "example": "本期有效变化每 X +0.1，持有 +3 应付 0.3，−3 应收 0.3。另算交易费。",
  "lesson": "P5.1",
  "href": "perp/05_funding/01_funding.html",
  "title": "已经交了交易手续费，为什么持有不动还会收付资金费？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "资金费率",
  "alias": "Funding rate",
  "meaning": "给定一个结算周期的比例。先对齐费率周期，再乘选定的计价参考。",
  "example": "每期 0.1% 乘 100 得每枚 0.1。若 0.1% 是年化数字，就不能每小时都收一遍。",
  "lesson": "P5.2",
  "href": "perp/05_funding/02_rate.html",
  "title": "年化、八小时和一小时，0.1% 究竟乘几次？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "资金费索引",
  "alias": "Funding index",
  "meaning": "累计每单位合约应计金额。用最新累计值减去个人上次基准，再乘带方向的持仓。",
  "example": "从 0.10 到 0.22，持有 +3 应付 0.36。项目把累计值的下界设为 0，会影响负向变化。",
  "lesson": "P5.3",
  "href": "perp/05_funding/03_index.html",
  "title": "资金费率是百分比，为什么账本还存一个会增减的价格数字？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "结算期与分块",
  "alias": "Epoch · Chunk",
  "meaning": "给一轮结算固定期号和累计值，分批处理许多用户。",
  "example": "第一期只完成第一块，恢复时先核对活动期、索引和进度。直接开始第二期可能被拒。",
  "lesson": "P5.6",
  "href": "perp/05_funding/06_restart.html",
  "title": "把第一期结算停在中间，恢复时到底读第一期还是第二期？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "维持保证金",
  "alias": "Maintenance margin · MM · MMR",
  "meaning": "维持仓位所需的最低风险缓冲。MMR 表示算这笔要求所用的维持率。",
  "example": "单档 1%，按标记 90 计价，持仓 3，要求 3 × 90 × 1% = 2.7。",
  "lesson": "P6.1",
  "href": "perp/06_liquidation/01_equity.html",
  "title": "钱包还剩 440，为什么这一份仓位已经危险？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "逐仓权益",
  "alias": "Equity",
  "meaning": "评估这份仓位还有多少缓冲，合并逐仓抵押、浮动盈亏和未结资金费影响。",
  "example": "抵押 60、浮亏 30、另有未结应付 1，权益为 29。已经扣过的费用别再减。",
  "lesson": "P6.1",
  "href": "perp/06_liquidation/01_equity.html",
  "title": "钱包还剩 440，为什么这一份仓位已经危险？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "强平参考价",
  "alias": "Liquidation price",
  "meaning": "让仓位权益碰到维持要求的理论价格，取决于风险档位和当下状态。",
  "example": "多 3、入场 100、抵押 60，单档 1% 无额外费用，解出约 80.81。实际下单和成交另有条件。",
  "lesson": "P6.2",
  "href": "perp/06_liquidation/02_lines.html",
  "title": "强平价 80.81 和破产价 80 是怎样推出来的？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "破产参考价",
  "alias": "Bankruptcy price",
  "meaning": "使当前仓位的风险资金刚好耗尽的价格。",
  "example": "同样的多仓，最多每枚亏 20，参考价为 80。它可能与开始强平的价格、实际成交价都不同。",
  "lesson": "P6.2",
  "href": "perp/06_liquidation/02_lines.html",
  "title": "强平价 80.81 和破产价 80 是怎样推出来的？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "强平决定",
  "alias": "Liquidation decision",
  "meaning": "风险进程提出强制减仓请求，由账本按当下仓位和已保留责任复核。",
  "example": "计划平 4，若此时只有 2 枚可减，不能照着旧计划卖 4。",
  "lesson": "P6.6",
  "href": "perp/06_liquidation/06_permission.html",
  "title": "风险进程说要强平 4 枚，账本为什么最后只允许 2 枚？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "保护限价",
  "alias": "Protection price · Slippage guard",
  "meaning": "给强平委托规定可接受的最差成交价。限制极端价格的同时也可能减少成交量。",
  "example": "强平卖单最低 37，买价 38 可以成交，买价 36 不能用。剩余风险仍要处理。",
  "lesson": "P6.7",
  "href": "perp/06_liquidation/07_ioc.html",
  "title": "已经决定强平，能按任何价格卖出吗？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "自动减仓",
  "alias": "ADL · Auto-deleveraging",
  "meaning": "在本项目的强平拍卖路径里选择合格的盈利反向仓位，形成可配对的强制减仓订单。",
  "example": "盈利空头可能按 99 买回，少于按 89 买回能得到的收益。和事后直接扣抵押要分开看。",
  "lesson": "P6.8",
  "href": "perp/06_liquidation/08_counterparty.html",
  "title": "强平卖单到达前，为什么先为盈利空头准备买单？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "保险池",
  "alias": "Insurance fund",
  "meaning": "用于特定风险接管、差额处理等用途的资金，受余额和资格约束。",
  "example": "真实平仓亏 110，用户可承担 20，忽略其他费用，差额 90 需要按规则处理。",
  "lesson": "P6.10",
  "href": "perp/06_liquidation/10_settlement.html",
  "title": "实际亏了 110，强平结算为何只记给用户 20？"
 },
 {
  "group": "标记、资金费与强平",
  "name": "亏损分摊",
  "alias": "Loss waterfall · Socialized loss",
  "meaning": "在资金出现缺口时，依次尝试保险、符合条件的盈利仓抵押和更广的分摊。",
  "example": "缺口 100，保险只够 30，要继续追踪 70。各层都有上限，处理完仍可能存在未覆盖额。",
  "lesson": "P6.11",
  "href": "perp/06_liquidation/11_waterfall.html",
  "title": "保险只剩 30，剩余的 70 由谁承担？"
 },
 {
  "group": "读 Rust 与检验设计",
  "name": "定点数",
  "alias": "Fixed · Fixed point",
  "meaning": "把小数按固定比例放大成整数运算，明确精度、舍入方向和可表示范围。",
  "example": "账本不应拿展示值替代真实金额。项目用 18 位尺度，算术仍可能超范围。",
  "lesson": "E2.6",
  "href": "match_engine/02_execution/06_exact_values.html",
  "title": "小票上金额为零，能当作免费成交吗？"
 },
 {
  "group": "读 Rust 与检验设计",
  "name": "可选值",
  "alias": "Option · Some · None",
  "meaning": "明确区分有值和没有值。例如查得到一张订单，或者查不到它。",
  "example": "查不到精确金额不等于本次金额为零。继续找是谁决定拒绝、跳过或回退。",
  "lesson": "R0.2",
  "href": "source/00_reading/02_branches.html",
  "title": "遇到 None、Err 和问号，怎样判断后面的代码还会不会执行？"
 },
 {
  "group": "读 Rust 与检验设计",
  "name": "成功与错误",
  "alias": "Result · Ok · Err · ?",
  "meaning": "Rust 用不同分支表示成功结果和错误。问号常把当前失败提前返回给调用者。",
  "example": "看见一个可能失败的计算，往上找接收者，判断先前修改是否已经生效。",
  "lesson": "R0.2",
  "href": "source/00_reading/02_branches.html",
  "title": "遇到 None、Err 和问号，怎样判断后面的代码还会不会执行？"
 },
 {
  "group": "读 Rust 与检验设计",
  "name": "不变量",
  "alias": "Invariant",
  "meaning": "无论正常运行、失败还是恢复后，都必须继续满足的条件。",
  "example": "某币种所有有效预留之和应能与相应占用对上。只对总余额求和还不够。",
  "lesson": "F1.6",
  "href": "00_foundations/06_invariants.html",
  "title": "怎么证明没有多出一枚币？"
 },
 {
  "group": "读 Rust 与检验设计",
  "name": "回归测试",
  "alias": "Regression test · cargo test",
  "meaning": "把已经知道的输入与预期固定下来，后续改动再用相同条件核对。",
  "example": "检查运行的目标和命中测试数量。显示「0 个通过」时，不能把它当作本例已验证。",
  "lesson": "R0.3",
  "href": "source/00_reading/03_test.html",
  "title": "怎样从一条测试反推出整段撮合逻辑？"
 }
]
