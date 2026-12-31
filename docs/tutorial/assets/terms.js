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
  "group": "期权、权利与现金流",
  "name": "期权",
  "alias": "Option contract · 选择权",
  "meaning": "买方付一笔权利金，取得按条款享有有利差额的权利。卖方收钱并承担对应义务。",
  "example": "今天花 400 买到看涨权，可能到期收 1000，也可能收零。Rust 的 Option 还可以表示可选值。",
  "lesson": "O1.1",
  "href": "options/01_rights/01_ticket.html",
  "title": "屏幕写着 4 美元，买一张却花掉 400？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "标的",
  "alias": "Underlying · 基础标的",
  "meaning": "一份合约约定参照的资产、指数或其他价格对象。",
  "example": "期权报价 4，基金 Z 报价 100。行权时要看的是 Z 在约定时刻的价格。",
  "lesson": "O1.1",
  "href": "options/01_rights/01_ticket.html",
  "title": "屏幕写着 4 美元，买一张却花掉 400？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "行权价",
  "alias": "Strike · Strike price · 执行价 · K",
  "meaning": "合约写定的比较基准。到期把标的结算价和它放在同一单位下比较。",
  "example": "行权价 100，结算价 110，看涨每份有 10 的正差额，不代表买方净赚 10。",
  "lesson": "O1.2",
  "href": "options/01_rights/02_call.html",
  "title": "看涨期权到期时，谁把 1,000 美元付给小林？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "合约乘数",
  "alias": "Contract multiplier · 每张份数",
  "meaning": "把按份计算的期权价格或行权差额换算成一张合约金额的系数。",
  "example": "每份 4，一张 100 份，买两张花 800，另计费用。",
  "lesson": "O1.1",
  "href": "options/01_rights/01_ticket.html",
  "title": "屏幕写着 4 美元，买一张却花掉 400？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "权利金",
  "alias": "Premium · 期权费",
  "meaning": "买方取得期权付的成交价款。卖方收下它后仍须为未来的赔付准备资金。",
  "example": "每份收入 4，后来买回付 6。卖方每份现金净流出 2，不能再从钱包扣一次这笔亏损。",
  "lesson": "O6.4",
  "href": "options/06_positions/04_reduce.html",
  "title": "空三张买回一张，为什么有 200 的利润却没再收到 200？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "看涨期权",
  "alias": "Call · 认购",
  "meaning": "到期标的高于行权价时，持有人享有超出部分。低于或等于时，差额为零。",
  "example": "到期 108，行权 100，乘数 10，买方收 80，尚未扣费用与开仓成本。",
  "lesson": "O1.2",
  "href": "options/01_rights/02_call.html",
  "title": "看涨期权到期时，谁把 1,000 美元付给小林？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "看跌期权",
  "alias": "Put · 认沽",
  "meaning": "到期标的低于行权价时，持有人享有不足部分。可用来抵消部分下跌风险。",
  "example": "行权 100，结算 85，乘数 10，买方收 150。卖出开仓的一侧承担这笔支付。",
  "lesson": "O1.3",
  "href": "options/01_rights/03_put.html",
  "title": "担心价格下跌，为什么下的也是买单？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "期权买方与卖方",
  "alias": "Holder · Writer · 权利方 · 义务方",
  "meaning": "从空仓开始，买入得到权利，卖出承担义务。卖出已有的多仓也可能只是平仓。",
  "example": "卖一张看跌开仓的人担心标的下跌。先读持仓方向，再读权利类型。",
  "lesson": "O1.4",
  "href": "options/01_rights/04_roles.html",
  "title": "卖出看跌就一定希望它跌吗？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "欧式行权",
  "alias": "European exercise",
  "meaning": "行权时点由到期条款限定。到期前若仍能交易，可以通过反向成交结束持仓。",
  "example": "昨天买入一张，今天卖出同一张合约并确认已平。到期就没有这张权利的应收款。",
  "lesson": "O1.8",
  "href": "options/01_rights/08_exit.html",
  "title": "欧式期权不能提前行权，那能不能明天就卖掉？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "现金结算",
  "alias": "Cash settlement · 差额结算",
  "meaning": "按条款把正差额换成结算资产记账，无需交接被参考的资产。",
  "example": "一张 100 份的看涨有每份 10 美元的有利差额，本课给买方记 1000 美元毛额。",
  "lesson": "O8.5",
  "href": "options/08_expiry/05_receipt.html",
  "title": "每份差额 10，买方到账 990，卖方却付了 1010？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "实值、平值与虚值",
  "alias": "Moneyness · ITM · ATM · OTM",
  "meaning": "在本课按标的与行权价的位置分类。有正差额叫实值，刚好相等叫平值，处在另一侧叫虚值。",
  "example": "标的 102，行权价 100，看涨实值、看跌虚值。把买价从 4 改成 1 不改变分类。",
  "lesson": "O1.5",
  "href": "options/01_rights/05_in_money.html",
  "title": "已经「实值」了，为什么我的钱包还在亏？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "内在价值",
  "alias": "Intrinsic value",
  "meaning": "立刻按当前标的价套用到期规则，每份可得到的非负差额。",
  "example": "标的 95 时，行权价 100 的看跌内在价值是 5。欧式期权今天未必能行权。",
  "lesson": "O1.5",
  "href": "options/01_rights/05_in_money.html",
  "title": "已经「实值」了，为什么我的钱包还在亏？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "到期保本点",
  "alias": "Break-even · 盈亏平衡点",
  "meaning": "让整笔到期收入刚好覆盖权利金和所计费用的标的价格。",
  "example": "行权 100，买入每份 4，无费。看涨要到 104，看跌要到 96。",
  "lesson": "O1.6",
  "href": "options/01_rights/06_break_even.html",
  "title": "104 这个保本点是怎么算出来的？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "期权链",
  "alias": "Option chain",
  "meaning": "按标的、到期、行权价、权利类型组织的一组独立期权，方便看报价和比较。",
  "example": "三月和四月的 100 看涨会占据不同位置。它们分属不同的撮合目标。",
  "lesson": "O1.7",
  "href": "options/01_rights/07_chain.html",
  "title": "同样写着 Z、100、4，为什么不能互相成交？"
 },
 {
  "group": "期权、权利与现金流",
  "name": "未平仓量口径",
  "alias": "Open interest · OI · 合约风险视图",
  "meaning": "读未平仓规模前要分清统计了哪一边、来自哪个接口，以及有没有算入本次申请。",
  "example": "多三、空三。期权风险汇总为六，限额分支加一张新卖单后的较大单边为四，外部行情又有独立字段。",
  "lesson": "R4.22",
  "href": "options/90_source/22_interest.html",
  "title": "同一份合约的未平仓量，为什么源码里真的能读到三个数字？"
 },
 {
  "group": "期权估值与风险",
  "name": "时间价值",
  "alias": "Time value · 外在价值",
  "meaning": "用期权价格减去当前内在价值得到的差额。还要考虑剩余时间、波动和利率。",
  "example": "零利率、平值时内在为零。若期权仍值 7.97，这 7.97 全部来自当前正差额以外的价值。",
  "lesson": "O2.1",
  "href": "options/02_value/01_time.html",
  "title": "今天行权差额是零，为什么有人肯付 7.97？"
 },
 {
  "group": "期权估值与风险",
  "name": "复制组合",
  "alias": "Replication · 对冲组合",
  "meaning": "选择标的和借贷的数量，使组合在假定的每个结局中都能付出期权所需现金。",
  "example": "只有涨到 120 或跌到 80 两种结局时，半份标的再减固定 40，结果分别为 20 和零。",
  "lesson": "O2.2",
  "href": "options/02_value/02_replication.html",
  "title": "只剩涨到 120 或跌到 80 两个结局，这张票今天值多少？"
 },
 {
  "group": "期权估值与风险",
  "name": "布莱克–斯科尔斯模型",
  "alias": "Black–Scholes · BS · BSM",
  "meaning": "把标的、行权价、期限、波动和利率等假设换成一份欧式期权的理论估值。",
  "example": "标的与行权价都为 100，一年期、无分红、年化波动 20%、利率 5%，看涨约 10.45。",
  "lesson": "O2.3",
  "href": "options/02_value/03_bs.html",
  "title": "布莱克–斯科尔斯公式里的 10.45 是怎样拼出来的？"
 },
 {
  "group": "期权估值与风险",
  "name": "折现",
  "alias": "Discounting · 现值",
  "meaning": "把未来才发生的一笔确定收付按利率和时间折回今天的可比金额。",
  "example": "按连续年利率 5% 计算，一年后的 100 今天约值 95.12。估值时各部分要放在相同时点。",
  "lesson": "O2.3",
  "href": "options/02_value/03_bs.html",
  "title": "布莱克–斯科尔斯公式里的 10.45 是怎样拼出来的？"
 },
 {
  "group": "期权估值与风险",
  "name": "年化波动率",
  "alias": "Volatility · σ · 标准差",
  "meaning": "描述模型中收益波动的幅度，按一年刻度表达。单靠它不能判断涨跌方向。",
  "example": "模型输入 0.20 表示年化 20%。在简单扩散假设下，四分之一年的对应波动尺度约为 10%。",
  "lesson": "O2.4",
  "href": "options/02_value/04_iv.html",
  "title": "市场只给一个报价，屏幕上的 20% 是怎么倒推的？"
 },
 {
  "group": "期权估值与风险",
  "name": "隐含波动率",
  "alias": "Implied volatility · IV",
  "meaning": "固定模型和其他输入，反过来找能让模型价接近观测权利金的波动率。",
  "example": "反推值停在 500% 时还要回代验算。算法可能已经走到可搜索区间的上端。",
  "lesson": "R4.5",
  "href": "options/90_source/05_iv.html",
  "title": "隐含波动率返回了 500%，为什么还要把价格重新算一遍？"
 },
 {
  "group": "期权估值与风险",
  "name": "二分查找",
  "alias": "Bisection · 反解",
  "meaning": "已知答案夹在两头，每次试中间值，再按结果缩小范围。",
  "example": "试 25% 算出的期权太贵，若这段里模型价随波动增加，就把搜索上界降到 25%。",
  "lesson": "O2.4",
  "href": "options/02_value/04_iv.html",
  "title": "市场只给一个报价，屏幕上的 20% 是怎么倒推的？"
 },
 {
  "group": "期权估值与风险",
  "name": "希腊字母",
  "alias": "Greeks · 敏感度",
  "meaning": "在其他输入暂时固定时，用一组数描述局部估值怎样随某个输入变化。",
  "example": "先问每份还是每张，再问时间、利率和波动变化的单位。大变动时要重算。",
  "lesson": "O2.5",
  "href": "options/02_value/05_delta.html",
  "title": "基金涨 1 美元，为什么这张期权只涨了约 65 美元？"
 },
 {
  "group": "期权估值与风险",
  "name": "德尔塔",
  "alias": "Delta · Δ · 价格敏感度",
  "meaning": "标的价格变动很小时，期权价格随之变化的局部斜率。",
  "example": "每份看涨的 Delta 为 0.6，标的小涨 0.1，估值约涨 0.06。卖方敞口符号相反。",
  "lesson": "O2.5",
  "href": "options/02_value/05_delta.html",
  "title": "基金涨 1 美元，为什么这张期权只涨了约 65 美元？"
 },
 {
  "group": "期权估值与风险",
  "name": "伽马",
  "alias": "Gamma · Γ · 曲率",
  "meaning": "标的每变化一个小单位，Delta 大致会改变多少。",
  "example": "若 Gamma 为 0.02，标的小涨 0.5，Delta 约增加 0.01。接近平值且接近到期时变化可能很快。",
  "lesson": "O2.6",
  "href": "options/02_value/06_gamma.html",
  "title": "平值附近，为什么快到期的一张票更容易突然变脸？"
 },
 {
  "group": "期权估值与风险",
  "name": "维加",
  "alias": "Vega · 波动率敏感度",
  "meaning": "波动率小幅提高时，期权价格的局部变化率。注意函数对一个完整单位还是一个百分点报价。",
  "example": "本课若每份 Vega 为 40，波动率从 20% 到 21%，每份估值一阶约增 0.4。",
  "lesson": "O2.7",
  "href": "options/02_value/07_vega.html",
  "title": "标的一分钱没动，为什么这张券贵了 37.57 美元？"
 },
 {
  "group": "期权估值与风险",
  "name": "西塔",
  "alias": "Theta · Θ · 时间敏感度",
  "meaning": "其他输入固定时，日历向前走会怎样改变估值。",
  "example": "若按年给出 −3.65，则一天的一阶时间项约为每份 −0.01。到期前最后一天宜直接重算。",
  "lesson": "O2.8",
  "href": "options/02_value/08_theta_rho.html",
  "title": "过一天和加一个百分点，为什么要用两种刻度？"
 },
 {
  "group": "期权估值与风险",
  "name": "利率敏感度",
  "alias": "Rho · ρ",
  "meaning": "其他输入固定时，估值随利率小幅移动的局部变化率。",
  "example": "利率从 5% 到 6% 是增加 0.01。按一个完整单位返回的 Rho 要乘 0.01。",
  "lesson": "O2.8",
  "href": "options/02_value/08_theta_rho.html",
  "title": "过一天和加一个百分点，为什么要用两种刻度？"
 },
 {
  "group": "期权估值与风险",
  "name": "波动率曲面",
  "alias": "Volatility surface · Smile · 微笑 · 期限结构",
  "meaning": "把各份合约的隐含波动率按行权价和到期时间摆成点阵。",
  "example": "同一到期的三个点 26%、20%、24% 呈两侧较高的形状。查看每个点时要能找到原始报价。",
  "lesson": "O3.5",
  "href": "options/03_pricer/05_surface.html",
  "title": "波动率微笑是一条线，还是一把分散的点？"
 },
 {
  "group": "期权估值与风险",
  "name": "报价有效路数",
  "alias": "Source quorum · 最低来源数",
  "meaning": "先按时间、价格和离群规则筛数据，再数还剩多少个可用来源。",
  "example": "收到了三家，不等于三家全能作证。剔除一条异常值后，最低要求三路的计算仍要停止。",
  "lesson": "O3.3",
  "href": "options/03_pricer/03_quorum.html",
  "title": "三家给出 100、101、160，标的到底取多少？"
 },
 {
  "group": "期权估值与风险",
  "name": "跳价确认",
  "alias": "Jump guard · 候选价",
  "meaning": "与上次接受价差太远时暂存新候选，等下一次足够接近的观察来确认。",
  "example": "从 100 突然到 120 被拦住。如果下一次是 120.6，允许偏离为 1%，就可能确认新水平。",
  "lesson": "O3.4",
  "href": "options/03_pricer/04_jump.html",
  "title": "真的涨了两成，为什么第一笔好行情会被拦住？"
 },
 {
  "group": "期权估值与风险",
  "name": "压力损失",
  "alias": "Stress loss · 情景重估",
  "meaning": "把同一仓位放进多组假设，计算卖方回购成本可能增加多少，再取其中最大的非负值。",
  "example": "从每份约 7.9656 变成 25.4406，乘数 100，额外负担约 1747.50。情景之外仍可能更坏。",
  "lesson": "O3.6",
  "href": "options/03_pricer/06_stress.html",
  "title": "卖方要准备多少钱，为什么先试二十种未来？"
 },
 {
  "group": "期权估值与风险",
  "name": "风险检查点",
  "alias": "Risk checkpoint · 风险版本 · epoch",
  "meaning": "把价格、风险参数和证据按版本写进账本，让复制节点使用同一份输入。",
  "example": "第八版已写入还要确认目标合约行存在且时间有效。版本号本身不能代替价格。",
  "lesson": "O3.7",
  "href": "options/03_pricer/07_checkpoint.html",
  "title": "怎样让三台账本在不同时间都读到同一份风险表？"
 },
 {
  "group": "期权估值与风险",
  "name": "买方全额支付",
  "alias": "Long premium reserve · 权利金预留",
  "meaning": "普通期权买入先准备最坏成交价款和所需费用，之后按真实执行结账。",
  "example": "每份限价 4，一张 100 份，费用 1%。预留 404，若按 3.8 成交并采用相同费率，则花 383.80。",
  "lesson": "O4.2",
  "href": "options/04_margin/02_buyer.html",
  "title": "买方已经全额支付，为什么下单时仍差 4 美元？"
 },
 {
  "group": "期权估值与风险",
  "name": "卖方保证金底线",
  "alias": "Short margin · 压力、比例与杠杆",
  "meaning": "比较多个候选下限后再按策略系数和金额精度计算卖方所需抵押。",
  "example": "每张压力 1747.5、比例项 1000、杠杆项 2000。初始按最大项乘 1.1，得到 2200。",
  "lesson": "O4.4",
  "href": "options/04_margin/04_floors.html",
  "title": "压力损失 1747.50，初始保证金怎么会是 2200？"
 },
 {
  "group": "期权估值与风险",
  "name": "自由保证金",
  "alias": "Free margin · 可用风险余量",
  "meaning": "在本课期权风险视图里，权益超过本轮初始保证金要求的部分。",
  "example": "可用 500、实押 2200、浮亏 400。权益 2300，若要求 2200，自由保证金为 100。",
  "lesson": "O7.1",
  "href": "options/07_risk/01_equity.html",
  "title": "卖方钱包里有 500，风控为什么说权益还有 2300？"
 },
 {
  "group": "期权估值与风险",
  "name": "健康度",
  "alias": "Health ratio · 保证金覆盖比",
  "meaning": "维持要求为正时，用纳入计算的权益除以维持要求。不同产品纳入的余额范围可能不同。",
  "example": "权益 1250、维持 1000，健康度 1.25。判断触线还要看具体阈值和等号归属。",
  "lesson": "O7.2",
  "href": "options/07_risk/02_thresholds.html",
  "title": "健康度从 1.26 降到 1.25，再到 1，系统会做什么？"
 },
 {
  "group": "期权估值与风险",
  "name": "强制回购",
  "alias": "Risk close · 卖方平仓",
  "meaning": "期权空仓风险过高时，按项目规则撤掉相关订单并复核，用处置价算结束义务的成本。",
  "example": "一张 100 份，处置价每份 10，回购需 1000。还须查手续费、罚金、保险和残余欠款。",
  "lesson": "O7.7",
  "href": "options/07_risk/07_execute.html",
  "title": "谁来决定强平买回价，为什么不能直接抄最后成交？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "交割合约",
  "alias": "Delivery futures · 到期合约",
  "meaning": "有指定期限的合约。到期还没平掉的仓位要按约定价格统一结算。",
  "example": "六月合约与九月合约有不同身份。本项目用币结算差额，不会把十张订单直接变成十枚币。",
  "lesson": "C1.1",
  "href": "delivery/01_contract/01_receipt.html",
  "title": "买了十张比特币交割合约，到期会收到十枚币吗？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "币本位",
  "alias": "Coin-margined · 基础币抵押",
  "meaning": "用基础币作保证金并记收付。要把美元报价和实际变化的币余额分栏写。",
  "example": "报价 20000 美元每枚，抵押 0.01 BTC。价格涨跌时，这笔抵押的美元价值也在变。",
  "lesson": "C1.3",
  "href": "delivery/01_contract/03_margin.html",
  "title": "钱包 0.05 枚，开完仓只剩 0.04 可用，少掉的币在哪里？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "反向合约",
  "alias": "Inverse · 反向期货",
  "meaning": "每张固定一笔计价货币面值，折成基础币的数量会随价格反向变化。",
  "example": "同一千美元，价格 20000 时值 0.05 BTC，涨到 25000 时只需 0.04 BTC。",
  "lesson": "C2.1",
  "href": "delivery/02_inverse/01_inverse.html",
  "title": "为什么币价翻一倍，合约代表的币量就少一半？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "每张面值",
  "alias": "Face value · Contract size · 合约面额",
  "meaning": "一张交割合约约定代表的美元金额。和用户下几张、市场报多少分开填写。",
  "example": "八张、每张 50 美元，总面值就是 400 美元。要除以每枚价格后才得到币名义量。",
  "lesson": "C1.2",
  "href": "delivery/01_contract/02_units.html",
  "title": "屏幕上同时写着 20000、100 和 10，哪个数能直接相乘？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "交割月份",
  "alias": "Maturity · 当季 · 次季 · 到期月",
  "meaning": "指定合约在哪一期结束。显示标签会滚动，已建仓合约的身份仍然固定。",
  "example": "当季切换到九月时，原六月仓位仍按原合约处理。移仓需要另做交易。",
  "lesson": "C1.4",
  "href": "delivery/01_contract/04_month.html",
  "title": "「当季」过三个月就变了，我的仓位会跟着改月份吗？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "升水与贴水",
  "alias": "Premium · Discount · 期货基差",
  "meaning": "按本课取合约价格减现货价格。大于零叫升水，小于零叫贴水。",
  "example": "六月合约 20200，现货 20000，升水 200。它与期权权利金同有英文 premium，业务含义不同。",
  "lesson": "C1.6",
  "href": "delivery/01_contract/06_basis.html",
  "title": "现货 20000，六月合约 20200，贵出的 200 是手续费吗？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "倒数报价",
  "alias": "Reciprocal · 1/P",
  "meaning": "把每一枚币值多少美元，倒过来读成每一美元能换多少枚币。",
  "example": "若 1 BTC 值 20000 美元，1 美元对应 0.00005 BTC。一千美元对应 0.05 BTC。",
  "lesson": "C2.1",
  "href": "delivery/02_inverse/01_inverse.html",
  "title": "为什么币价翻一倍，合约代表的币量就少一半？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "反向损益",
  "alias": "Inverse PnL · 币盈亏",
  "meaning": "多头按固定面值乘入场倒数减退出倒数后的差计算，空头取反。",
  "example": "一千美元面额，从 20000 到 25000，多头得到 0.05 − 0.04 = 0.01 BTC，未扣费。",
  "lesson": "C2.2",
  "href": "delivery/02_inverse/02_pnl.html",
  "title": "把两个倒数相减，怎样得到多头和空头的盈亏？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "套期保值",
  "alias": "Hedge · 对冲",
  "meaning": "在另一笔头寸上制造相反的风险，用来降低组合对特定变化的敏感程度。",
  "example": "现有 0.05 BTC，按 20000 做空一千美元面值。忽略费用、强平与基差时，可比较不同终价下的合计美元价值。",
  "lesson": "C2.4",
  "href": "delivery/02_inverse/04_hedge.html",
  "title": "手里有 0.05 枚币，怎样用十张空仓理解套期保值？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "调和均价",
  "alias": "Harmonic mean · 反向入场均价",
  "meaning": "同向加仓时，将各笔面值相加，再除以各笔入场币名义量之和。",
  "example": "各买十张，价格分别 20000 和 30000。按等面值合并的入场价为 24000。",
  "lesson": "C2.5",
  "href": "delivery/02_inverse/05_harmonic.html",
  "title": "同样十张，先在两万买，再在三万买，为什么均价是 24000？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "聪",
  "alias": "Satoshi · sat · sats",
  "meaning": "一亿分之一枚 BTC。交割实验中部分金额按整聪向上取整，损益计算还能有更小尾数。",
  "example": "0.000025 BTC 是 2500 聪。两项分别向上取整的结果可能大于先合并再取整。",
  "lesson": "C3.2",
  "href": "delivery/03_margin/02_satoshi.html",
  "title": "为什么保证金只差一个聪，也必须向上补齐？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "截断",
  "alias": "Truncation · 尾差",
  "meaning": "整数表示的小数做乘除时，超出可保留位数的部分会被丢下。截断发生在第几步会改变最终末位。",
  "example": "先算两个倒数再减，与先求差再除以价格乘积，实数结果相同，定点结果仍可能相差几个最小单位。",
  "lesson": "C2.8",
  "href": "delivery/02_inverse/08_precision.html",
  "title": "数学上相等的两个式子，为什么末尾差了 30 个最小单位？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "维持扣减额",
  "alias": "Maintenance deduction · 档位扣减",
  "meaning": "按选定档位从维持要求的比例部分扣去的固定币金额，会改变维持门槛。",
  "example": "0.05 BTC 按 2% 得 0.001，再扣 0.0005，要求为 0.0005。这个过程没有转钱。",
  "lesson": "C3.5",
  "href": "delivery/03_margin/05_maintenance.html",
  "title": "维持保证金为什么还要减去一笔固定金额？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "费用预留",
  "alias": "Fee reserve · 手续费缓冲",
  "meaning": "订单尚未成交时为可能发生的费用提前留出的金额。待真实角色和成交价明确后再核算。",
  "example": "交割挂单费为负一个基点、吃单费五个基点，本例先按五个准备。真正作为挂单方成交时费用为零。",
  "lesson": "C3.6",
  "href": "delivery/03_margin/06_rates.html",
  "title": "挂单费率写成负数，成交后会收到返佣吗？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "强平数量上限",
  "alias": "Liquidation cap · 部分强平",
  "meaning": "从恢复健康度的估算数量出发，再考虑单轮可处理量和其他订单已经占用的减仓容量。",
  "example": "估算要减四张，若十张中已有八张预订退出，本次最多只能占用两张。",
  "lesson": "R5.20",
  "href": "delivery/90_source/20_size.html",
  "title": "十张仓位算出要平四张，为什么真正提交的只剩两张？"
 },
 {
  "group": "币本位交割与反向盈亏",
  "name": "处置差额",
  "alias": "Liquidation delta · 实际与入账损益",
  "meaning": "真实平仓结果和用户处置结果之间需要由其他科目解释的差。核算时还要单列费用。",
  "example": "实际亏了 0.0125 BTC，用户这一侧仅承担 0.01。零额外费时需追踪剩余 0.0025 从哪里来。",
  "lesson": "C6.8",
  "href": "delivery/06_liquidation/08_difference.html",
  "title": "实际亏了 0.0125 BTC，用户这一侧只扣 0.01，剩下谁承担？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "最后交易时刻",
  "alias": "Last trade · 交易截止",
  "meaning": "合约允许交易的截止边界。进入只减仓、停止交易、合约到期和发钱可发生在不同时刻。",
  "example": "期权示例第 85 分钟只许减仓，第 90 分钟停盘，第 100 分钟到期，结算还需再等。",
  "lesson": "O8.1",
  "href": "options/08_expiry/01_window.html",
  "title": "说好第 90 分钟停止交易，为什么 85 分钟就不能新开仓？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "到期日",
  "alias": "Expiration · Expiry · 履约日",
  "meaning": "合约约定结束的日期或精确时刻。设计时要明确时区、单位以及谁来推进状态。",
  "example": "交割例中到期第 1000 秒，最后交易第 980 秒，统一结算从第 1005 秒尝试。",
  "lesson": "C7.1",
  "href": "delivery/07_settlement/01_calendar.html",
  "title": "最后交易、合约到期和统一结算为什么分成三个时刻？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "撤单宽限期",
  "alias": "Cancel grace period · 尾单",
  "meaning": "停盘后给普通撤单留出的等待时间，超时后可尝试用专门的到期路径处理剩余委托。",
  "example": "若已等十五秒却换了机器，新进程的本地计时可能从头开始。重启后仍要查真实残单。",
  "lesson": "R5.23",
  "href": "delivery/90_source/23_halt.html",
  "title": "停盘十五秒后机器重启，为什么又开始普通撤单？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "交割价",
  "alias": "Settlement price · 结算价格",
  "meaning": "用来给尚未平仓的双方算最后一次反向损益的统一价格。来源和时段要符合条款。",
  "example": "交割价为 25000 时，两端都按这个价算币量。自己的入场价仍取各自仓位的成本。",
  "lesson": "C7.3",
  "href": "delivery/07_settlement/03_evidence.html",
  "title": "没有足够的指数样本时，交割价从哪里来？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "采样窗口",
  "alias": "Settlement window · 滑动窗口",
  "meaning": "按时间界限保留一批行情样本，为交割提供价格和数量证据。",
  "example": "第 3 秒插入新点，宽度两秒，下界第 1 秒仍算在内。每秒一个点时可能看到三个样本。",
  "lesson": "C5.6",
  "href": "delivery/05_mark/06_window.html",
  "title": "两秒钟的窗口怎么会装着三笔每秒一次的样本？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "样本均价",
  "alias": "Arithmetic mean · 等权采样",
  "meaning": "每个合格样本占相同权重，先求和再除以有效个数。样本间隔不规则时，和按持续时间加权的结果会不同。",
  "example": "19000 持续九秒，23000 持续一秒。若各取一笔，样本均价 21000，按时长算则为 19400。",
  "lesson": "C5.7",
  "href": "delivery/05_mark/07_mean.html",
  "title": "只持续一秒的跳价，为什么可能影响一半的均价？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "静态备用价",
  "alias": "Fallback price · 备用来源",
  "meaning": "主取价路径不可用时，按预先配置和校验规则选用的备用价格。",
  "example": "交割还没有锁价且主窗口样本不足时，检查是否有合格的备用来源。合同已有统一价格时应先沿用。",
  "lesson": "C7.3",
  "href": "delivery/07_settlement/03_evidence.html",
  "title": "没有足够的指数样本时，交割价从哪里来？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "锁定结算条款",
  "alias": "Settlement terms · 锁价",
  "meaning": "首次确定一轮结算使用的有效价格与相关证据，后续批次沿用，不随行情再改。",
  "example": "第一页按 110 结清一人，第二页计算时标的已到 111，仍须使用原轮次的 110。",
  "lesson": "R4.29",
  "href": "options/90_source/29_cursor.html",
  "title": "期权第二页晚了一秒，为什么改时刻可以、改价格不行？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "分批结算",
  "alias": "Settlement page · 分页处理",
  "meaning": "把待结仓位按有界数量分成多次操作，每次检查已处理的记录和剩余责任。",
  "example": "一页最多两人，五人至少三次。第二次响应丢失后，要先查已出收据，不能据此推断没算过。",
  "lesson": "C7.5",
  "href": "delivery/07_settlement/05_pages.html",
  "title": "第一页处理完刚好断电，重启后会重复打款吗？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "结算收据",
  "alias": "Settlement receipt · 交割记录",
  "meaning": "某位用户在某份合约上的最终结账证明，用于核对数量、价格、损益、费用和未付部分。",
  "example": "期权买方应收 1000，扣费 10，净收 990。是否已赚到钱还要再核对入场权利金。",
  "lesson": "O8.5",
  "href": "options/08_expiry/05_receipt.html",
  "title": "每份差额 10，买方到账 990，卖方却付了 1010？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "结算缺口",
  "alias": "Shortfall · 未覆盖额",
  "meaning": "用户可动用的钱和允许使用的保险都不足时，仍未覆盖的价差、损失或费用。",
  "example": "期权差额 1000、卖方费 10。用户出 900，保险出 80，收据短缺 30，其中有 10 是未收费用。",
  "lesson": "O8.6",
  "href": "options/08_expiry/06_deficit.html",
  "title": "卖方只有 900，买方要等卖方补钱才收到差额吗？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "管理关闭",
  "alias": "Admin close · 提前关闭",
  "meaning": "按管理指令提前收尾合约的路径。仍要找到能被接受的价格，清理委托并结清责任。",
  "example": "期权已有结算记录 110，后来请求写 113，沿既有记录处理。更换入口不能覆盖原条款。",
  "lesson": "O8.7",
  "href": "options/08_expiry/07_admin.html",
  "title": "合约还没有到期，遇到必须提前关闭整条链的情况怎么办？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "摘牌",
  "alias": "Delist · 下架",
  "meaning": "确认合约收尾条件后停止其挂牌生命周期。还需要能查询过去的成交和结账证据。",
  "example": "有结算记录、无仓位、无活跃委托后，仍需检查当前阶段和自动摘牌延时。",
  "lesson": "O8.8",
  "href": "options/08_expiry/08_delist.html",
  "title": "仓位清空后，为什么还要留下一个「已结算」阶段？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "过账投影",
  "alias": "Projection · 试算",
  "meaning": "在正式修改前用临时结果模拟一批事件是否能连贯完成。是否采用这种做法要沿具体服务检查。",
  "example": "交割同页第二笔缺少绑定，第一笔虽在投影算过，真实仓位仍为零。期权相似故障要另看 R4.19。",
  "lesson": "R5.13",
  "href": "delivery/90_source/13_projection.html",
  "title": "整页含两笔成交，如何证明第二笔出错时第一笔还没有落账？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "本地过账边界",
  "alias": "Posting cursor · 恢复起点",
  "meaning": "这一账本单元有证据已处理到的位置，决定恢复时可以安全跳过哪些事件。",
  "example": "本地只完成到 40，直接用外部传入的 42 起步，可能遗漏 41 的两张成交。",
  "lesson": "C8.2",
  "href": "delivery/08_operations/02_cursor.html",
  "title": "两个单元的进度都到 42，为什么仍可能少记两张？"
 },
 {
  "group": "停盘、统一结算与恢复",
  "name": "读预算",
  "alias": "Read budget · 加权限流",
  "meaning": "用请求并发数、预估工作量和时间窗内消耗等条件限制查询压力。",
  "example": "风险列表从 64 行改为 65 行，按本课规则从两个成本单位增至三个。",
  "lesson": "C8.5",
  "href": "delivery/08_operations/05_budget.html",
  "title": "一次查一行和一次查四千行，能按相同成本限流吗？"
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
