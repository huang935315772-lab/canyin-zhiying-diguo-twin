/* ================= 品牌出海（sandbox/overseas.js）v2.56 =================
 * 老板亲手一步步往海外走，从调研、筹备一直到首店真开业、真经营：
 *  1) 海外市场调研：新加坡 / 曼谷 / 吉隆坡 / 悉尼四个候选市场，
 *     调研一家真扣 ¥120,000、真等 30 天，到了日子才出报告。报告里
 *     的市场规模、租金、竞争、口味适配都是确定性估算（同一市场同一
 *     轮次算出来一样），界面明示「调研估算」，不冒充真实统计。
 *     报告出来后隔 90 天可以再调研一轮刷新估算，照样真扣费真等。
 *  2) 海外首店筹备：只能选已经调研完的市场。分四步走——选址谈判、
 *     证照办理、装修筹备、团队招募培训，每一步都由老板亲手点开，
 *     点开时真扣那一步的钱、真等那一步的天数；走着的一步可以暂停
 *     （剩下的天数留着，恢复后接着等，不再扣钱），整件事可以放弃
 *     （已经花掉的钱不退，界面明说）。四步全走完，状态停在
 *     「筹备完成，待择日开业」：不自动开业、不进国内门店名单、
 *     不产生任何海外营收，等老板亲手择日开业（见第 4 点）。
 *  3) 跨境供应链：给筹备中（或已筹备完成待开业）的海外首店搭一条
 *     线路，冷链海运 / 冷链空运两档，搭建费真扣公司现金；月维护费
 *     每 30 天从店里口袋付（见第 11 点），不再直接扣公司现金；
 *     可以停用，停用后不再扣维护费，恢复时先付一个月维护费
 *     再接着走（免得停停开开白占便宜）。开业前关税与运费只给估算
 *     并明示估算的算法（按每月约 ¥300,000 货值估），没有真货在走
 *     就不从账上扣；开业后按当日实际货值真算进每日账。这是往外
 *     送货的账，与进口原料那边的账分开记，不双计。
 *  4) 海外首店开业与经营（v2.55）：筹备完成后老板亲手择日开业，
 *     开业费真扣、现金不够整笔拒绝。开业后逐日真结算：外币营收
 *     按市场底数（租金、口味适配、竞争、市场规模）与确定性日波动
 *     演算，成本含租金、本地团队工资、食材货值，以及跨境线路的
 *     关税运费（没搭线路或线路停着时改本地采购，价高 25% 明示）；
 *     外币净额按当日汇率（确定性按日演算、界面明示）折人民币，
 *     真进/真出公司现金。亏损日真扣，现金不够的部分记欠账明示，
 *     往后盈利先还欠账。经营账逐日留痕（封顶 90 天），累计可查。
 *     可以暂停营业（暂停期间没营收、没工资食材，租金照付），也可
 *     关店（遣散与退租费用真扣，现金不够记欠账；关店后不再结算，
 *     记录留档，想再来得重新筹备）。
 *  5) 海外扩张二期（v2.56）：第一家开业满 60 天、累计净额为正、
 *     没欠账且正在营业，才可筹备第二家（同一市场或已调研的新市场
 *     都行，仍是四步亲手点开、逐步真扣）。各家逐日各自记账、各自
 *     暂停/关店，净额分别折人民币进出公司现金，不合并、不双计；
 *     同一市场的跨境线路各家共用一条，月维护费只扣一次，关税运费
 *     按各店自己的货量进各店的账。
 *  6) 海外区域办公室：未关的海外店满两家可设立，设立费真扣、现金
 *     不够整笔拒绝；月运营费每 30 天真扣，现金不够能付多少付多少、
 *     余下记欠账明示，欠账没还清前区域协同先停，老板亲手还账。
 *     协同省的是各店租金与工资的一小部分（4%），各家合计每天封顶
 *     ¥1,500、只算一次，逐日进各店账（三家时同样封顶、不双计）。
 *     可以撤销，撤销不退费，欠账仍留着要还。
 *  7) 本地化菜单与本地供应链：每家店可选原味/融合/本地化三档，
 *     档位越高越合当地客人口味（客流估算明示）、在当地买的食材
 *     占比越高；改档真扣调整费，14 天慢慢过渡到新档，过渡中不能
 *     再改。每家店可搭本地仓或签本地供应商，搭建与月维护真扣，
 *     当地买的那部分食材价钱不再高 25%（本地仓高 8%、本地供应商
 *     高 15%），跨境那部分才算关税运费，两边分开记、不双计；
 *     本地供应链月费从这家店口袋付（见第 11 点），恢复先付一个月。
 *  8) 海外第三家：门槛比第二家更严，先评估、达标才开放筹备——
 *     两家未关的店都在营业（没暂停）、较新一家开业满 90 天、两家
 *     各自累计净额为正且合计满 ¥500,000、两家都没欠账、区域办公
 *     室已经设立且运营费没欠账，五样全达标才可筹备第三家，界面逐
 *     项明示达标/还没达标、还差多少；筹备仍是四步亲手点开、逐步
 *     真扣，开业后第三家独立记账、独立暂停/关店，净额折人民币不
 *     双计。同时最多三家未关的海外店，第四家明确拦截并说明先把
 *     这三家安顿好。已有两家的旧档照常读、照常评估第三家。
 *  9) 集团账配合（v2.58）：每家店筹备四步花费、开业费、区域
 *     办公室设立费分摊、逐日净额累计与欠账都有只读出口
 *     （overseasStoreContribution），本月营收/成本/净额/现金变化
 *     另有单列出口（overseasStoreMonth），供集团合并账逐家对平；
 *     旧档缺哪笔记录哪笔标暂无，不拿估算顶替。母公司下拨补欠账、
 *     上划盈利待收的现金在集团账那边进出，这边只记店里的往来
 *     （overseasRecordTransfer），不重复动现金、不与逐日净额双计。
 * 10) 海外店周转金预拨（v2.59）：母公司亲手预拨一笔周转金到
 *     海外店，真扣公司现金、进店里自己的口袋，店账记一笔欠
 *     母公司的往来；每家店欠着的预拨最多是它三个月租金工资。
 *     抵扣顺序写死：店里亏损先花口袋里的周转金，不够再从公司
 *     现金付、还不够记欠账；店里盈利先还欠账，再自动归还预拨，
 *     余下才进公司现金。老板也可亲手收回口袋里还没花掉的
 *     周转金。关店时口袋先抵遣散退租，剩下的自动收回母公司。
 *     预拨与收回只是集团内部挪钱，不算营收利润，与逐日净额、
 *     母公司下拨上划都分开记，不双计；累计贡献对平里尚未结清
 *     = 盈利待收 − 欠账 + 店里口袋现金。
 * 11) 海外月费走店里口袋（v2.60）：本地供应链与跨境线路的
 *     月维护费（含恢复时先付的那一个月）改从海外店周转金
 *     口袋付，口袋不够的部分记这家店欠账明示，不再直接扣
 *     公司现金，也不再因为付不起就把供应链停下。跨境线路
 *     同市场几家共用时月费只收一次、按家数平摊到各店口袋/
 *     欠账（余数记第一家）；线路对应的店还没开业时月费先记
 *     在线路账上欠着，店开业时整笔转到这家店欠账。月费是
 *     这家店实实在在花掉的钱，逐店累计（monthlyFeesCny）
 *     并在累计贡献里扣掉：口袋付的那截预拨时已经出过公司
 *     现金、不再扣一遍，欠账那截往后盈利先还，预拨归还
 *     照旧，两边不双计，贡献对平仍成立。搭建费、区域办公
 *     室运营费照旧走公司现金，不在这条里。
 * 12) 海外欠账催收（v2.61）：欠账逐笔记下欠下的日子，账龄
 *     分 30 / 60 / 90 天三档在店卡上明示并自动提醒。老板可
 *     亲手母公司注资补欠（真扣公司现金、记母公司往来，欠账
 *     全清或先清一截，不与逐日净额双计），也可花谈判费跟
 *     本地供应商与房东谈展期（45 天内不添罚息、本地信誉
 *     慢慢缓回来，谈判费越谈越贵、展期中不能重复谈）；暂停
 *     营业止损照旧可用，欠账时联动提示租金与账龄照走。
 *     欠满 30 天的那截逐日添罚息（每日万分之五，只算欠满
 *     30 天的部分），本地信誉受损：来客按账龄档位变少
 *     （最多少 15%，单一出口 overseasDebtTrafficFactor
 *     封顶）、当地采购差价跟着抬高。
 *     现金不够整笔拒绝、零副作用；没欠账零变化。旧档欠账
 *     没记欠下日子的，从第一次读到这笔账那天起算账龄并
 *     明示，不回头编日子。
 * 13) 海外信誉恢复（v2.62）：欠账还清或谈妥展期后，本地
 *     信誉不马上全回来，按还清/谈妥那天的档位每 7 天缓
 *     一档，来客与当地采购差价同步慢慢回到平常，店卡上
 *     明示眼下信誉档位与还差多少天完全恢复；还没满 30 天
 *     就还清的，信誉本来没收紧，不用等。恢复这段日子里
 *     再欠上新账，旧的恢复就作罢，按新欠账的账龄重新
 *     收紧，不跟旧档叠着算。谈判费改按欠账多少分档算：
 *     低底数加分段比例，小额欠账谈判费明显降下来，大额
 *     相应抬高，封顶明示，谈得越多越贵照旧；店卡上明示
 *     本档谈判费与怎么算出来的。现金不够整笔拒绝、零
 *     副作用照旧；没欠账、没在恢复的店不落新键。
 * 14) 海外信誉加速恢复（v2.63）：欠账还清、信誉还在慢慢
 *     缓的店，老板可亲手做三类事把恢复往前赶——本地公益
 *     投入 ¥30,000 提前 7 天（同类隔 14 天再做）、品控
 *     投入 ¥20,000 提前 4 天（隔 7 天）、本地口碑活动
 *     ¥15,000 提前 3 天（隔 7 天）；不同类同一天可各做
 *     一回，提前的天数封顶不超过还差的天数，信誉最多回
 *     到平常、来客不多于平常。钱真扣公司现金，不动店里
 *     口袋、不记欠账，逐店累计并在贡献与本月账里扣，不
 *     双计。还欠着账时（谈妥展期也算）一律不能靠做活动
 *     把信誉提前缓回来，先还清再说；信誉回到平常后入口
 *     关闭并明示无需再做。现金不够、冷却没到整笔拒绝、
 *     零副作用；没做过活动的店不落新键。
 * 15) 海外信誉活动效果追踪（v2.64）：每回活动逐笔记下
 *     花了多少、实际提前多少天、动手时信誉在哪一档，并按
 *     每一轮恢复留一本小账；恢复走完后店卡上回头看这回
 *     一共花了多少、提前了多少天、恢复那段日子来客平均
 *     约少几成、要是不做活动按原日子慢慢缓又会少几成，
 *     只看不动钱，早先没记下当时档位的标暂无不编数。
 *     另给每家店记一个本地口碑长期分（中性 50 分）：做
 *     活动涨分，欠账拖久了还清或谈妥展期时按当时档位跌
 *     分，恢复期里再欠新账也跌分，久不维护慢慢回落到
 *     中性。长期分与恢复档位分开记：信誉还在收紧或慢慢
 *     缓时来客只按档位算、不叠加，回到平常后长期分才小
 *     幅影响来客（封顶约多/少 3%），合并出口
 *     overseasStoreGuestFactor 一处算清，逐日结算只乘这
 *     一个。没做过活动的店长期分恒为中性、来客零变化，
 *     不落新键；旧档早先的活动不回头补分。
 * 16) 海外口碑历轮复盘（v2.65）：店卡把每一轮赶信誉都
 *     列出来回头看——哪天开始、哪天走完（或预计哪天走
 *     完、哪天作罢）、花了多少、提前了多少天、恢复那段
 *     日子来客平均约少几成、不做活动按原日子慢慢缓又约
 *     少几成；最近一轮直接展开，往轮收起来点开看，免得
 *     店卡越拉越长。早先没记下当时档位的轮次（或更早只
 *     剩逐笔花费的）只报花费与提前天数，对照标暂无，不
 *     拿眼下的样子反推。本地口碑分另明示眼下离中性多远、
 *     近来几笔涨跌是打哪来的，并按活动涨分、欠账跌分、
 *     久不维护回落的先后列出分数走势，往前的收起来点开
 *     看。这一版只把已经记下的账读出来现算，不扣钱、不
 *     落新键；来客口径照旧：收紧或慢慢缓时只按档位、长
 *     期分不叠加（高分也洗不掉收紧），回到平常后长期分
 *     影响封顶约多/少 3%，不双计。没做过活动的店长期分
 *     恒中性、走势为空、零变化。
 * 17) 海外历轮扩容（v2.66）：每一轮恢复的小账每家店留
 *     最近 24 轮、本地口碑分涨跌来历留最近 60 笔，店卡
 *     往轮与走势照旧收起来点开看，不刷屏。更早被挤出去
 *     的轮次与来历不再只剩一个总数：折进累计归档里——
 *     归档了几轮、花了多少、提前了多少天、走完几轮作罢
 *     几轮，来历归档了几笔、净涨跌多少，都在店卡与只读
 *     出口明示，轮次编号接着往下数不重号。旧档早先已经
 *     挤掉的明细不回头反推，旧档记下的累计花费与回数照
 *     旧保留；没做过活动的店照旧不落键、恒中性。
 * 18) 海外归档明细（v2.67）：被挤进累计归档的轮次，来客
 *     对照也一并归档保留，不再只剩花费与提前天数。定案
 *     用归档汇总口径、不逐轮精简保留：逐轮留下去要么越
 *     留越长、存档无界，要么再设一个上限、超了照样丢，
 *     汇总只多记几个累计数、体积有界。汇总按天加权——
 *     记下有对照的几轮恢复一共多少天、来客一共少丢了
 *     多少天的平常来客，不做活动一共要等多少天、又会
 *     少丢多少，平均约少几成拿总少丢除以总天数算，长
 *     的那轮占的份量自然大些，不拿各轮的成数简单平均
 *     冒充；另记各轮约少几成的最低与最高，店卡归档折
 *     叠区一并明示。旧档早先已挤掉、当时没记下对照的
 *     标暂无，不反推不编数；没记下当时档位的轮次、作
 *     罢与没走完的轮次，对照照旧标暂无。没挤出过的店
 *     照旧不落归档键、零变化。
 * 19) 海外归档逐轮日子（v2.68）：被挤进累计归档的轮次
 *     起止日子也留下来，不再只剩开始的日子。最近归档的
 *     24 轮逐轮留紧凑起止（哪天开始、哪天走完/作罢；
 *     没走完的记原定哪天回到平常，结束日子标暂无），
 *     更早的折成一个总区间（几轮、最早哪天开始、最晚
 *     哪天结束），另记全部归档轮次最早开始与最晚结束，
 *     体积有界。店卡归档折叠区明示。旧档早先挤掉、当时
 *     没记下结束日子的标暂无，不拿开始日子往回推；接着
 *     折进新轮次时旧的那几轮仍标暂无。没挤出过的店照
 *     旧不落归档键、零变化。
 * 20) 海外归档扩容（v2.69）：归档里逐轮留起止日子的
 *     最近轮数由 24 轮扩到 48 轮，起止日子与走完/作罢/
 *     没走完的标注口径不变；超过 48 轮的更早轮次仍折
 *     成总区间，累计数口径不变，体积仍有界。店卡归档
 *     折叠区照实际记下的轮数列示最近逐轮起止、更早的
 *     明示总区间。旧档已有归档读档不丢、不重号：早先
 *     已折进总区间的轮次不展开反推，早先没记下日子的
 *     仍标暂无；接着折进新轮次时，逐轮日子先长到 48
 *     轮才再往总区间里折。没挤出过的店照旧不落归档
 *     键、零变化。
 * 21) 海外归档总区间明细（v2.70）：更早折进总区间的
 *     那一段不再只念轮数与合起来的起止日子——这一段一
 *     共花了多少、完全恢复一共提前了多少天、走完/作罢/
 *     没走完各几轮、来客对照汇总（几轮记下了、恢复与不
 *     做活动各合起来多少天、平均约少几成与各轮最低最
 *     高、少丢了多少天的平常来客）都在店卡归档折叠区
 *     明示。逐轮日子条目顺带记下这一轮的花费、提前与
 *     对照，折进总区间时累进 olderDetail，体积仍有界
 *     （逐轮至多 48 条、总区间只多一本小累计）。旧档早
 *     先已折进总区间、当时没记下这一段花费的标暂无，
 *     不拿收进累计的全部轮次总数往回推；那段话里另把
 *     全部归档轮次的总花费、总提前与来客对照汇总明示
 *     清楚，两笔数不混。没挤出过的店照旧不落归档键、
 *     零变化。
 * 22) 海外归档明细存成文件（v2.71）：每家海外店收进
 *     累计的赶信誉明细可以存成一份文件带走，表格与文
 *     字两种，文件名带上今天的日子；也可以先摆出来整
 *     段复制留底。逐轮起止日子、走完作罢没走完、花
 *     费、提前天数与来客对照，更早合起来的一段与全
 *     部轮次的总数都在里面，数与店卡归档那段话对平；
 *     旧档当时没记下的标暂无，不反推；还没收进累计
 *     的店存出来只有表头、明说空着。存文件不花钱、
 *     不改记录、不落新键，存不了明说、请整段复制。
 * 23) 海外归档明细几家合起来带走（v2.72，v2.73
 *     扩围）：现有几家店加正在筹备还没开业的那家，
 *     逐家分段抄成一份，带店名、市场与眼下怎么样，
 *     每家行与话走单店同一支逐行对平。v2.73 起早先
 *     关了、已经留档的那几家也算在里面（排在前面，
 *     已关店明示，关店日子记下的写明、没记下的标
 *     暂无不反推）；还没收进累计的、还没开业的占
 *     一行/一段明说空着，不跳过。只读不花钱、记录
 *     不动，存不了文件明说整段复制留底。
 * 24) 海外留档上限与历史店口碑自愈（v2.75）：早先关了
 *     整家留档的店只留最近 12 家整本账，更早的合起来
 *     留底——逐家一行留店名、市场、开业与关店日子和关
 *     键数（经营天数、营收、净额、欠账、赶信誉花了多
 *     少、收进累计几轮、记下的本地口碑分），这样的行
 *     留最近 48 家，再早的只剩合起来的关键数，界面与
 *     合并明细里都明说，不悄悄没掉；合并明细的轮数把
 *     合起来留底的那几家也算在里面，逐家对得上，单店
 *     按店号也能抄到合起来留底的那一行。店号接着往下
 *     数不重号。历史店本地口碑分记下的对不上时自愈：
 *     超出满分/低于最低分收回界内并标已修正，分数本身
 *     对不上标暂无、按中性收好，不编精确数；没记下分
 *     数的标暂无。没超上限、口碑没毛病的店照旧不落新
 *     键，开局零变化。
 * 25) 海外归档核对（v2.76）：收进累计的赶信誉明细多一
 *     处只读核对——逐轮留着的最近至多 48 轮、更早合起
 *     来的一段、早先没记下日子的几轮，三段的轮数、走
 *     完/作罢/没走完、花了多少、提前多少天、记下对照
 *     的轮数，与收进累计的全部轮次总数逐项对一遍，导
 *     出明细的行数也一并对平；店卡上点「核对归档明细」
 *     就摆出来。没记下的那截标暂无、对不全就明说对不
 *     全，不拿总数往回推；真对不上的标出来。核对不花
 *     钱、记录本身不动、不落新键；还没收进累计的明说
 *     空着，早先整家合起来留底的那家逐轮暂无、只核关
 *     键数与导出行数。没这家店明说拒绝、什么都不动。
 * 开业、调研、筹备、搭线路现金不够时整笔拒绝、什么都不改（连
 * 状态键都不落）；所有事都得老板亲手开启，默认开局零变化，没
 * 开业就零营收零结算。状态挂 GAME.state.overseas，第一次动手
 * 才落键；只读与渲染不落键、不动现金；旧档没有这个键照常读
 * （overseasRestore 自愈残缺字段，含 v2.55 新增的门店字段）。
 * 日界推进走 overseasV256Tick(day)，幂等；旧名 overseasV255Tick /
 * overseasV254Tick 是同一函数的兼容别名。没这个键时直接返回、零变化。
 * 界面文案只写游戏世界里的事（调研、筹备、线路、钱和日子），
 * 不写实现说法。加载位置建议：store.js 之后即可，其余全守卫。
 */

/* ---- 候选市场：报告估算的底数（调研估算，不是真实统计） ---- */
var OVERSEAS_RESEARCH_COST = 120000;  // 调研一家市场真扣这么多
var OVERSEAS_RESEARCH_DAYS = 30;      // 调研真等这么多天
var OVERSEAS_RESEARCH_COOLDOWN = 90;  // 报告出来后隔这么多天才能再调研刷新
/* rentMonth / laborMonth 是折成人民币的估算底数（laborMonth 为本地
 * 团队一个月工资一共多少）；开业时按 fxBase 折成当地币记账，
 * 每日再按当日汇率折回人民币进出公司现金。 */
var OVERSEAS_MARKETS = [
  { id: 'singapore', name: '新加坡', sizeYi: 420, rentMonth: 98000, competition: 78,
    competitionLabel: '很挤', tasteFit: 82, laborMonth: 26000, tariffRate: 0.02, freightFactor: 1,
    currency: 'SGD', currencyLabel: '新加坡元', fxBase: 5.35, teamSize: 12,
    note: '华人多、口味好接，铺面贵，旁边全是老牌子。' },
  { id: 'bangkok', name: '曼谷', sizeYi: 310, rentMonth: 46000, competition: 64,
    competitionLabel: '偏挤', tasteFit: 76, laborMonth: 11000, tariffRate: 0.08, freightFactor: 0.9,
    currency: 'THB', currencyLabel: '泰铢', fxBase: 0.21, teamSize: 14,
    note: '游客多、夜市旺，口味要往酸辣上靠一靠。' },
  { id: 'kualalumpur', name: '吉隆坡', sizeYi: 240, rentMonth: 42000, competition: 58,
    competitionLabel: '还算宽松', tasteFit: 84, laborMonth: 13000, tariffRate: 0.06, freightFactor: 0.95,
    currency: 'MYR', currencyLabel: '马来西亚林吉特', fxBase: 1.55, teamSize: 12,
    note: '华人多、口味最对路，铺面和人工都便宜些。' },
  { id: 'sydney', name: '悉尼', sizeYi: 380, rentMonth: 88000, competition: 70,
    competitionLabel: '偏挤', tasteFit: 68, laborMonth: 30000, tariffRate: 0.05, freightFactor: 1.6,
    currency: 'AUD', currencyLabel: '澳元', fxBase: 4.7, teamSize: 10,
    note: '路途最远、人工最贵，口味要慢慢养。' }
];
/* ---- 首店筹备四步：每步真扣费、真耗时，老板亲手点开 ---- */
var OVERSEAS_STAGES = [
  { id: 'site',    label: '选址谈判',     cost: 180000, days: 20,
    desc: '看铺面、谈租金和租期，把位置先定下来。' },
  { id: 'license', label: '证照办理',     cost: 90000,  days: 25,
    desc: '公司、餐饮许可、卫生这些手续一趟趟办齐。' },
  { id: 'fitout',  label: '装修筹备',     cost: 450000, days: 40,
    desc: '量房、出图、订设备，装修的料和工先备好。' },
  { id: 'team',    label: '团队招募培训', cost: 220000, days: 30,
    desc: '招店长和伙计，送到国内老店跟岗学手艺。' }
];
/* ---- 跨境供应链两档：搭建费 + 月维护费真扣，关税运费只估算 ---- */
var OVERSEAS_SUPPLY_MODES = [
  { id: 'sea', label: '冷链海运', buildCost: 260000, monthlyFee: 18000, transitDays: 18,
    freightBase: 28000, desc: '便宜，就是慢，货在海上要走小半个月。' },
  { id: 'air', label: '冷链空运', buildCost: 420000, monthlyFee: 32000, transitDays: 3,
    freightBase: 76000, desc: '快，鲜货损耗小，就是运费和维护都贵。' }
];
var OVERSEAS_SUPPLY_GOODS_MONTH = 300000; // 估算关税时假定的每月货值
var OVERSEAS_LOG_CAP = 60;
/* 早先关了整家留档的店（v2.75）：整本账只留最近这么多家，
 * 更早的合起来留底（逐家一行留店名/市场/关店日子/关键数，
 * 这样的行留最近 48 家，再早的只剩合起来的关键数），界面
 * 与合并明细明说，不悄悄没掉。 */
var OVERSEAS_STORE_HISTORY_CAP = 12;
var OVERSEAS_STORE_HISTORY_SUMMARY_ENTRY_CAP = 48;
/* ---- 首店开业与经营（v2.55） ---- */
var OVERSEAS_OPEN_COST = 150000;      // 择日开业真扣的开业费
var OVERSEAS_FOOD_RATE = 0.32;        // 食材货值约占当日营收的比例
var OVERSEAS_LOCAL_PREMIUM = 0.25;    // 没走跨境线路时本地采购价高这么多
var OVERSEAS_LEDGER_CAP = 90;         // 经营账逐日留痕封顶天数
var OVERSEAS_CLOSE_SEVERANCE_MONTHS = 2; // 关店遣散：两个月团队工资
var OVERSEAS_CLOSE_LEASE_MONTHS = 1;     // 关店退租：一个月租金
/* ---- 海外扩张二期（v2.56）与第三家 ---- */
var OVERSEAS_SECOND_STORE_MIN_DAYS = 60; // 第一家开业满这么多天才谈第二家
var OVERSEAS_THIRD_STORE_MIN_DAYS = 90;  // 较新一家开业满这么多天才谈第三家
var OVERSEAS_THIRD_STORE_MIN_NET_CNY = 500000; // 两家累计净额合计满这么多才谈第三家
var OVERSEAS_MAX_STORES = 3;             // 同时最多这么多家未关的海外店，第四家拦截
var OVERSEAS_REGION_SETUP_COST = 300000; // 海外区域办公室设立费
var OVERSEAS_REGION_MONTHLY_FEE = 45000; // 区域办公室每 30 天运营费
var OVERSEAS_REGION_SAVING_RATE = 0.04;  // 协同省各店租金工资的这个比例
var OVERSEAS_REGION_SAVING_CAP_DAY = 1500; // 各家合计每天最多省这么多，只算一次
/* 本地化三档：guestFactor 是客流估算（明示估算，不是真实统计），
 * localShare 是食材在当地买的占比；原味档与 v2.55 完全一样。 */
var OVERSEAS_LOCALIZATION_TIERS = [
  { id: 'original', label: '原味', guestFactor: 1, localShare: 0, adjustCost: 60000,
    desc: '照国内老店的菜单和口味，一点不改，食材全靠国内送。' },
  { id: 'fusion', label: '融合', guestFactor: 1.07, localShare: 0.4, adjustCost: 80000,
    desc: '招牌菜留着，配菜和辣度往当地口味靠，客人估算多约 7%，食材约四成在当地买。' },
  { id: 'local', label: '本地化', guestFactor: 1.12, localShare: 0.7, adjustCost: 150000,
    desc: '菜单大半按当地人的口味重做，客人估算多约 12%，食材约七成在当地买。' }
];
var OVERSEAS_LOCALIZATION_TRANSITION_DAYS = 14; // 改档后慢慢过渡这么多天
/* 本地供应链两档：当地买的那部分食材价钱高多少、至少在当地买多少。
 * 与跨境线路分开记：跨境那部分才算关税运费，不双计。 */
var OVERSEAS_LOCAL_SUPPLY_KINDS = [
  { id: 'warehouse', label: '本地仓', buildCost: 220000, monthlyFee: 16000,
    localShareFloor: 0.5, premiumRate: 0.08,
    desc: '在当地租仓囤货、自己分拣配送，当地买的食材只比国内送贵约 8%，至少一半食材在当地买。' },
  { id: 'supplier', label: '本地供应商', buildCost: 90000, monthlyFee: 9000,
    localShareFloor: 0.3, premiumRate: 0.15,
    desc: '签当地的供货商按周送货，当地买的食材比国内送贵约 15%，至少三成食材在当地买。' }
];
/* ---- 海外店周转金预拨（v2.59） ---- */
var OVERSEAS_WORKING_CAP_MONTHS = 3;   // 每家店欠着的预拨最多几个月租金工资
var OVERSEAS_WORKING_PRESET = 50000;   // 界面一键预拨/收回的金额
var OVERSEAS_WORKING_RECORD_CAP = 30;  // 每家店留多少笔预拨往来记录
/* ---- 海外欠账催收（v2.61）、信誉恢复（v2.62）与加速恢复
 * （v2.63，数值集中于此可调） ---- */
var OVERSEAS_DEBT_PARAMS = {
  bandDays: [30, 60, 90],              // 账龄三档门槛（天）
  trafficFactors: [1, 0.95, 0.90, 0.85], // 各档来客比例（未满30/30/60/90天），封顶少 15%
  penaltyDailyRate: 0.0005,            // 罚息：欠满 30 天的那截每日万分之五
  extensionDays: 45,                   // 谈妥展期后冻结罚息的日子
  recoveryDaysPerBand: 7,              // 还清/谈妥展期后，信誉每这么多天缓一档
  negotiateBaseFeeCny: 1000,           // 谈判费低底数（v2.62 起不再一刀切 ¥8,000）
  /* 谈判费分段比例：欠账从低到高逐段按比例算（像分段计价，
   * 跨档不跳价）；小额段比例虽高、金额小，谈判费明显降下来，
   * 大额段比例抬高，欠得越多谈判费越贵。upToCny 为该段上限。 */
  negotiateFeeBrackets: [
    { upToCny: 20000, rate: 0.05 },
    { upToCny: 50000, rate: 0.03 },
    { upToCny: 150000, rate: 0.02 },
    { upToCny: 500000, rate: 0.025 },
    { upToCny: null, rate: 0.035 }
  ],
  negotiateFeeCapCny: 75000,           // 谈判费总封顶
  negotiateEscalation: 1.5,            // 每多谈一次，谈判费乘这个倍数
  premiumUpliftShare: 0.5,             // 信誉受损时当地采购差价抬高：来客少几成、差价抬其一半
  recordCap: 30,                       // 每家店留多少笔催收记录
  /* 信誉加速恢复三类事（v2.63）：欠账还清、信誉还在缓时
   * 才能做；花公司现金（不动店里口袋、不记欠账），把
   * 完全恢复的日子往前赶 advanceDays 天，封顶不超过还
   * 差的天数；同类隔 cooldownDays 天才能再做，不同类
   * 同一天可各做一回。 */
  reputationBoosts: [
    { id: 'charity', label: '本地公益投入', costCny: 30000,
      advanceDays: 7, cooldownDays: 14,
      desc: '给店周边社区做公益、帮本地街坊，供应商和房东都看在眼里。' },
    { id: 'quality', label: '品控投入', costCny: 20000,
      advanceDays: 4, cooldownDays: 7,
      desc: '请本地质检上门、换一批更好的食材，把后厨的标准再抬一截。' },
    { id: 'community', label: '本地口碑活动', costCny: 15000,
      advanceDays: 3, cooldownDays: 7,
      desc: '请老客人试吃、给街坊发些小礼，慢慢把口碑捡回来。' }
  ],
  reputationBoostRecordCap: 30,        // 每家店留多少笔加速恢复记录
  reputationEpisodeCap: 24,            // 每家店留多少轮恢复的小账（复盘用，v2.66 由 12 扩到 24，更早的折进累计归档）
  reputationArchiveRangeCap: 48,       // 归档里逐轮留起止日子的最近轮数（v2.68 定 24 轮，v2.69 扩到 48 轮，更早的折成总区间，体积有界）
  /* 本地口碑长期分（v2.64）：中性 50 分，没做过活动的店
   * 恒中性、来客零变化。做活动涨分（公益涨得最多），欠账
   * 拖进档位后还清/谈妥展期时按档位跌分，恢复期再欠新账
   * 跌 relapseDrop 分；久不维护每 decayDaysPerPoint 天往
   * 中性回落 1 分。信誉回到平常后才影响来客：每高/低中性
   * 1 分来客约多/少 guestDeltaPerPoint，封顶 guestDeltaCap；
   * 还在收紧或慢慢缓时不叠加，来客只按档位算。 */
  standing: {
    neutralScore: 50, minScore: 0, maxScore: 100,
    gainByKind: { charity: 10, quality: 7, community: 5 },
    debtDropPerBand: 4, relapseDrop: 4,
    decayDaysPerPoint: 30,
    guestDeltaPerPoint: 0.001, guestDeltaCap: 0.03,
    historyCap: 60                     // 每家店留多少笔涨跌来历（v2.66 由 30 扩到 60，更早的折进累计归档）
  }
};

/* ---- 历轮与来历的累计归档（v2.66，v2.67 补来客对照，v2.68 补逐轮日子，v2.69 逐轮日子扩到 48 轮，v2.70 总区间明细） ----
 * 小账与来历都只留最近若干轮/笔，被挤出去的不再整段
 * 丢掉：折进归档累计里（几轮、总花费、总提前天数、
 * 走完/作罢各几轮；来历几笔、净涨跌、最高最低到过
 * 多少分），店卡与只读出口明示。归档只在真有轮次/来
 * 历被挤出去时才落键，没挤过的店不补键；旧档没有归
 * 档就是早先挤掉的没记下，不拿累计花费反推轮数。
 * 来客对照（v2.67）定案用汇总口径、不逐轮精简保留：
 * 逐轮留下去存档无界，再设上限超了照样丢；汇总只多
 * 九个累计数，体积有界。口径是按天加权：有对照的几
 * 轮记下恢复总天数与来客少丢的总天数（按百分之一天
 * 记整数，免得小数越加越飘、跟逐轮念的数对不平），
 * 不做活动那边记下原定总天数与会少丢的总天数，平均
 * 约少几成 = 少丢总天数 ÷ 总天数，长轮占的份量大些，
 * 不是各轮成数的简单平均；另记各轮成数的最低最高。
 * 旧档归档里没有这几项，就是当时没记下对照：有对照
 * 的轮数记零，走完却没对照的轮数拿走完轮数减它，
 * 明示暂无，不反推。
 * 逐轮日子（v2.68，v2.69 由 24 轮扩到 48 轮）：最近
 * 归档的 48 轮在 ranges 里逐轮留紧凑起止 [开始日,
 * 结束日, 状态码]（0 走完、1 作罢、2 没走完——没走
 * 完那格记的是原定回到平常的日子，不是结束日），超
 * 出的更早轮次折进总区间（olderRangeCount/
 * olderFirstStartDay/olderLastEndDay），lastEndDay
 * 记已记下日子的轮次里最晚的结束日（没走完的不算结
 * 束）。旧档归档没有 ranges 就是当时没记下结束日子：
 * 归档总轮数减去记下日子的轮数，差的那几轮标暂无，
 * 不反推；旧档早先已折进总区间的轮次也不展开，接着
 * 折新轮次时逐轮日子先长到 48 轮才再往总区间折。
 * 总区间明细（v2.70）：逐轮条目在起止后顺带记这一轮
 * 的花费、提前天数与来客对照（[开始, 结束, 状态码,
 * 花费, 提前, 对照恢复天数, 对照原定天数, 少丢百分之
 * 一天, 原定少丢百分之一天, 约少成数×10, 原定约少成
 * 数×10]，没对照时恢复天数记 -1），折进总区间时累进
 * olderDetail（这一段总花费、总提前、走完/作罢/没走
 * 完各几轮、对照汇总，口径同上按天加权）。旧条目只
 * 有起止三格、或旧档总区间里已有轮次却没有
 * olderDetail，就是当时没记下这一段的花费：known 记
 * 假、明细标暂无，不拿全部归档总数往回推；往后新折
 * 进来的轮次照常累加，但整段仍标暂无，免得拿半截数
 * 冒充整段。体积有界：逐轮至多 48 条、总区间一本小
 * 累计。 */
/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _ovDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ovEpisodeArchiveRangeCap() {
  var cap = OVERSEAS_DEBT_PARAMS.reputationArchiveRangeCap;
  return _ovNum(cap) != null && cap > 0 ? Math.floor(cap) : 48;
}
function _ovOlderDetailBlank(known) {
  return { known: !!known, totalCny: 0, advancedDays: 0,
    completedCount: 0, interruptedCount: 0, unfinishedCount: 0,
    comparisonCount: 0, comparisonActualDays: 0,
    comparisonCounterfactualDays: 0,
    comparisonActualGuestDaysLostX100: 0,
    comparisonCounterfactualGuestDaysLostX100: 0,
    comparisonActualShortfallPctMin: null,
    comparisonActualShortfallPctMax: null,
    comparisonCounterfactualShortfallPctMin: null,
    comparisonCounterfactualShortfallPctMax: null };
}
/* 逐轮起止超了上限，最旧的折进总区间：留几轮、最早哪
 * 天开始、最晚哪天结束，并把这一轮的花费、提前与对照
 * 累进总区间明细（v2.70）；旧条目没记下花费的，整段
 * 明细改记没记下，标暂无不反推。体积有界。 */
function _ovEpisodeArchiveRollRanges(out) {
  var cap = _ovEpisodeArchiveRangeCap();
  if (!out.olderDetail || typeof out.olderDetail !== 'object') {
    out.olderDetail = _ovOlderDetailBlank(out.olderRangeCount === 0);
  }
  var _rollN = Math.max(0, out.ranges.length - cap);
  for (var _rollI = 0; _rollI < _rollN; _rollI++) {
    var r = out.ranges[_rollI];
    out.olderRangeCount += 1;
    if (out.olderFirstStartDay == null || r[0] < out.olderFirstStartDay) {
      out.olderFirstStartDay = r[0];
    }
    if (r[2] !== 2 && (out.olderLastEndDay == null ||
        r[1] > out.olderLastEndDay)) {
      out.olderLastEndDay = r[1];
    }
    var d = out.olderDetail;
    if (r[2] === 1) d.interruptedCount += 1;
    else if (r[2] === 2) d.unfinishedCount += 1;
    else d.completedCount += 1;
    if (r.length >= 11) {
      d.totalCny += r[3];
      d.advancedDays += r[4];
      if (r[5] >= 0) {
        d.comparisonCount += 1;
        d.comparisonActualDays += r[5];
        d.comparisonCounterfactualDays += r[6];
        d.comparisonActualGuestDaysLostX100 += r[7];
        d.comparisonCounterfactualGuestDaysLostX100 += r[8];
        var aPct = r[9] / 10, cPct = r[10] / 10;
        if (d.comparisonActualShortfallPctMin == null ||
            aPct < d.comparisonActualShortfallPctMin) {
          d.comparisonActualShortfallPctMin = aPct;
        }
        if (d.comparisonActualShortfallPctMax == null ||
            aPct > d.comparisonActualShortfallPctMax) {
          d.comparisonActualShortfallPctMax = aPct;
        }
        if (d.comparisonCounterfactualShortfallPctMin == null ||
            cPct < d.comparisonCounterfactualShortfallPctMin) {
          d.comparisonCounterfactualShortfallPctMin = cPct;
        }
        if (d.comparisonCounterfactualShortfallPctMax == null ||
            cPct > d.comparisonCounterfactualShortfallPctMax) {
          d.comparisonCounterfactualShortfallPctMax = cPct;
        }
      }
    } else {
      d.known = false; /* 这一轮当时没记下花费，整段标暂无 */
    }
  }
  if (_rollN) out.ranges = out.ranges.slice(_rollN);
  return out;
}
function _ovArchiveNum(v) {
  return (_ovNum(v) == null || v < 0) ? 0 : Math.floor(v);
}
function _ovEpisodeArchiveNorm(raw) {
  var out = { count: 0, totalCny: 0, advancedDays: 0, boostCount: 0,
    completedCount: 0, interruptedCount: 0, unfinishedCount: 0,
    firstStartDay: null, lastStartDay: null, coveredBoosts: [],
    /* 逐轮日子（v2.68，v2.69 扩容）：最近归档至多 48 轮的紧凑起止、
     * 更早轮次的总区间、已记下日子的轮次最晚结束日。
     * 旧档没这几项就是当时没记下结束日子，留空标暂无。 */
    lastEndDay: null, ranges: [],
    olderRangeCount: 0, olderFirstStartDay: null,
    olderLastEndDay: null,
    /* 总区间明细（v2.70）：更早那一段的总花费、总提前、
     * 走完/作罢/没走完与对照汇总。旧档总区间里已有轮次
     * 却没这一项就是当时没记下，known 记假、标暂无。 */
    olderDetail: _ovOlderDetailBlank(true),
    /* 来客对照汇总（v2.67）：有对照几轮、恢复/原定各一共
     * 多少天、来客少丢多少（百分之一天）、各轮约少几成
     * 的最低最高。旧档没这几项就是当时没记下，留零/暂无。 */
    comparisonCount: 0, comparisonActualDays: 0,
    comparisonCounterfactualDays: 0,
    comparisonActualGuestDaysLostX100: 0,
    comparisonCounterfactualGuestDaysLostX100: 0,
    comparisonActualShortfallPctMin: null,
    comparisonActualShortfallPctMax: null,
    comparisonCounterfactualShortfallPctMin: null,
    comparisonCounterfactualShortfallPctMax: null };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  out.count = _ovArchiveNum(raw.count);
  out.totalCny = _ovArchiveNum(raw.totalCny);
  out.advancedDays = _ovArchiveNum(raw.advancedDays);
  out.boostCount = _ovArchiveNum(raw.boostCount);
  out.completedCount = _ovArchiveNum(raw.completedCount);
  out.interruptedCount = _ovArchiveNum(raw.interruptedCount);
  out.unfinishedCount = _ovArchiveNum(raw.unfinishedCount);
  out.comparisonCount = Math.min(out.count,
    _ovArchiveNum(raw.comparisonCount));
  out.comparisonActualDays = _ovArchiveNum(raw.comparisonActualDays);
  out.comparisonCounterfactualDays =
    _ovArchiveNum(raw.comparisonCounterfactualDays);
  /* 少丢的天数不会超过那段日子本身，残缺的数夹回界内。 */
  out.comparisonActualGuestDaysLostX100 = Math.min(
    out.comparisonActualDays * 100,
    _ovArchiveNum(raw.comparisonActualGuestDaysLostX100));
  out.comparisonCounterfactualGuestDaysLostX100 = Math.min(
    out.comparisonCounterfactualDays * 100,
    _ovArchiveNum(raw.comparisonCounterfactualGuestDaysLostX100));
  var _pctOrNull = function (v) {
    return (_ovNum(v) == null || v < 0 || v > 100) ? null
      : Math.round(v * 10) / 10;
  };
  out.comparisonActualShortfallPctMin =
    _pctOrNull(raw.comparisonActualShortfallPctMin);
  out.comparisonActualShortfallPctMax =
    _pctOrNull(raw.comparisonActualShortfallPctMax);
  out.comparisonCounterfactualShortfallPctMin =
    _pctOrNull(raw.comparisonCounterfactualShortfallPctMin);
  out.comparisonCounterfactualShortfallPctMax =
    _pctOrNull(raw.comparisonCounterfactualShortfallPctMax);
  if (!out.comparisonCount) {
    /* 没记下对照的归档不留半截汇总，免得念出编的数。 */
    out.comparisonActualDays = 0;
    out.comparisonCounterfactualDays = 0;
    out.comparisonActualGuestDaysLostX100 = 0;
    out.comparisonCounterfactualGuestDaysLostX100 = 0;
    out.comparisonActualShortfallPctMin = null;
    out.comparisonActualShortfallPctMax = null;
    out.comparisonCounterfactualShortfallPctMin = null;
    out.comparisonCounterfactualShortfallPctMax = null;
  } else {
    /* 最低最高只留成对的，单边残缺就整对标暂无。 */
    if (out.comparisonActualShortfallPctMin == null ||
        out.comparisonActualShortfallPctMax == null) {
      out.comparisonActualShortfallPctMin = null;
      out.comparisonActualShortfallPctMax = null;
    } else if (out.comparisonActualShortfallPctMin >
        out.comparisonActualShortfallPctMax) {
      var _swapA = out.comparisonActualShortfallPctMin;
      out.comparisonActualShortfallPctMin =
        out.comparisonActualShortfallPctMax;
      out.comparisonActualShortfallPctMax = _swapA;
    }
    if (out.comparisonCounterfactualShortfallPctMin == null ||
        out.comparisonCounterfactualShortfallPctMax == null) {
      out.comparisonCounterfactualShortfallPctMin = null;
      out.comparisonCounterfactualShortfallPctMax = null;
    } else if (out.comparisonCounterfactualShortfallPctMin >
        out.comparisonCounterfactualShortfallPctMax) {
      var _swapC = out.comparisonCounterfactualShortfallPctMin;
      out.comparisonCounterfactualShortfallPctMin =
        out.comparisonCounterfactualShortfallPctMax;
      out.comparisonCounterfactualShortfallPctMax = _swapC;
    }
  }
  out.firstStartDay = _ovNum(raw.firstStartDay) == null ? null
    : Math.floor(raw.firstStartDay);
  out.lastStartDay = _ovNum(raw.lastStartDay) == null ? null
    : Math.floor(raw.lastStartDay);
  out.olderRangeCount = _ovArchiveNum(raw.olderRangeCount);
  out.olderFirstStartDay = _ovNum(raw.olderFirstStartDay) == null ? null
    : Math.floor(raw.olderFirstStartDay);
  out.olderLastEndDay = _ovNum(raw.olderLastEndDay) == null ? null
    : Math.floor(raw.olderLastEndDay);
  if (!out.olderRangeCount) {
    out.olderFirstStartDay = null;
    out.olderLastEndDay = null;
  }
  /* 总区间明细自愈（v2.70）：总区间还没有轮次时明细是
   * 空的、记下为真，往后折进来照常累；已有轮次却没这
   * 一项（旧档）或数对不平，就是当时没记下这一段的花
   * 费，known 记假、标暂无，不拿全部总数往回推。 */
  var _rawOlder = (raw.olderDetail &&
    typeof raw.olderDetail === 'object' &&
    !Array.isArray(raw.olderDetail)) ? raw.olderDetail : null;
  if (!out.olderRangeCount) {
    out.olderDetail = _ovOlderDetailBlank(true);
  } else if (!_rawOlder) {
    out.olderDetail = _ovOlderDetailBlank(false);
  } else {
    var _od = _ovOlderDetailBlank(_rawOlder.known === true);
    _od.totalCny = _ovArchiveNum(_rawOlder.totalCny);
    _od.advancedDays = _ovArchiveNum(_rawOlder.advancedDays);
    _od.completedCount = _ovArchiveNum(_rawOlder.completedCount);
    _od.interruptedCount = _ovArchiveNum(_rawOlder.interruptedCount);
    _od.unfinishedCount = _ovArchiveNum(_rawOlder.unfinishedCount);
    _od.comparisonCount = Math.min(_od.completedCount,
      _ovArchiveNum(_rawOlder.comparisonCount));
    _od.comparisonActualDays =
      _ovArchiveNum(_rawOlder.comparisonActualDays);
    _od.comparisonCounterfactualDays =
      _ovArchiveNum(_rawOlder.comparisonCounterfactualDays);
    _od.comparisonActualGuestDaysLostX100 = Math.min(
      _od.comparisonActualDays * 100,
      _ovArchiveNum(_rawOlder.comparisonActualGuestDaysLostX100));
    _od.comparisonCounterfactualGuestDaysLostX100 = Math.min(
      _od.comparisonCounterfactualDays * 100,
      _ovArchiveNum(
        _rawOlder.comparisonCounterfactualGuestDaysLostX100));
    _od.comparisonActualShortfallPctMin =
      _pctOrNull(_rawOlder.comparisonActualShortfallPctMin);
    _od.comparisonActualShortfallPctMax =
      _pctOrNull(_rawOlder.comparisonActualShortfallPctMax);
    _od.comparisonCounterfactualShortfallPctMin =
      _pctOrNull(_rawOlder.comparisonCounterfactualShortfallPctMin);
    _od.comparisonCounterfactualShortfallPctMax =
      _pctOrNull(_rawOlder.comparisonCounterfactualShortfallPctMax);
    if (!_od.comparisonCount) {
      _od.comparisonActualDays = 0;
      _od.comparisonCounterfactualDays = 0;
      _od.comparisonActualGuestDaysLostX100 = 0;
      _od.comparisonCounterfactualGuestDaysLostX100 = 0;
      _od.comparisonActualShortfallPctMin = null;
      _od.comparisonActualShortfallPctMax = null;
      _od.comparisonCounterfactualShortfallPctMin = null;
      _od.comparisonCounterfactualShortfallPctMax = null;
    } else {
      if (_od.comparisonActualShortfallPctMin == null ||
          _od.comparisonActualShortfallPctMax == null) {
        _od.comparisonActualShortfallPctMin = null;
        _od.comparisonActualShortfallPctMax = null;
      } else if (_od.comparisonActualShortfallPctMin >
          _od.comparisonActualShortfallPctMax) {
        var _swapOA = _od.comparisonActualShortfallPctMin;
        _od.comparisonActualShortfallPctMin =
          _od.comparisonActualShortfallPctMax;
        _od.comparisonActualShortfallPctMax = _swapOA;
      }
      if (_od.comparisonCounterfactualShortfallPctMin == null ||
          _od.comparisonCounterfactualShortfallPctMax == null) {
        _od.comparisonCounterfactualShortfallPctMin = null;
        _od.comparisonCounterfactualShortfallPctMax = null;
      } else if (_od.comparisonCounterfactualShortfallPctMin >
          _od.comparisonCounterfactualShortfallPctMax) {
        var _swapOC = _od.comparisonCounterfactualShortfallPctMin;
        _od.comparisonCounterfactualShortfallPctMin =
          _od.comparisonCounterfactualShortfallPctMax;
        _od.comparisonCounterfactualShortfallPctMax = _swapOC;
      }
    }
    /* 走完/作罢/没走完合起来对不上总区间轮数，整段明细
     * 就对不平，改记没记下、标暂无。 */
    if (_od.completedCount + _od.interruptedCount +
        _od.unfinishedCount !== out.olderRangeCount) {
      _od.known = false;
    }
    out.olderDetail = _od;
  }
  out.ranges = (Array.isArray(raw.ranges) ? raw.ranges : [])
    .filter(function (r) {
      return Array.isArray(r) && _ovNum(r[0]) != null &&
        _ovNum(r[1]) != null && Math.floor(r[1]) >= Math.floor(r[0]) &&
        (r[2] == null || r[2] === 0 || r[2] === 1 || r[2] === 2);
    }).map(function (r) {
      var base = [Math.floor(r[0]), Math.floor(r[1]),
        r[2] == null ? 0 : r[2]];
      /* v2.70 逐轮条目顺带的花费/提前/对照：齐全且对得
       * 上才留，残缺的退回只有起止三格，折进总区间时整
       * 段明细标暂无，不编数。没对照时恢复天数记 -1。 */
      if (r.length >= 11 && _ovNum(r[3]) != null && r[3] >= 0 &&
          _ovNum(r[4]) != null && r[4] >= 0 &&
          _ovNum(r[5]) != null && Math.floor(r[5]) >= -1 &&
          _ovNum(r[6]) != null && r[6] >= 0 &&
          _ovNum(r[7]) != null && r[7] >= 0 &&
          _ovNum(r[8]) != null && r[8] >= 0 &&
          _ovNum(r[9]) != null && r[9] >= 0 && r[9] <= 1000 &&
          _ovNum(r[10]) != null && r[10] >= 0 && r[10] <= 1000 &&
          (Math.floor(r[5]) < 0 ||
            (r[7] <= Math.floor(r[5]) * 100 &&
             r[8] <= Math.floor(r[6]) * 100))) {
        return base.concat([Math.round(r[3]), Math.floor(r[4]),
          Math.floor(r[5]), Math.floor(r[6]),
          Math.floor(r[7]), Math.floor(r[8]),
          Math.round(r[9]), Math.round(r[10])]);
      }
      return base;
    });
  /* 记下日子的轮数不能超过归档总轮数；残缺的先舍更早
   * 总区间的轮数，再舍逐轮里最旧的，免得念出对不平的数。 */
  if (out.ranges.length + out.olderRangeCount > out.count) {
    out.olderRangeCount = Math.max(0, out.count - out.ranges.length);
    if (!out.olderRangeCount) {
      out.olderFirstStartDay = null;
      out.olderLastEndDay = null;
      out.olderDetail = _ovOlderDetailBlank(true);
    } else if (out.olderDetail.completedCount +
        out.olderDetail.interruptedCount +
        out.olderDetail.unfinishedCount !== out.olderRangeCount) {
      out.olderDetail.known = false; /* 舍掉轮次后明细对不平 */
    }
    if (out.ranges.length > out.count) {
      out.ranges = out.ranges.slice(out.ranges.length - out.count);
    }
  }
  _ovEpisodeArchiveRollRanges(out);
  /* 对账闭合（v2.77）：总区间起止倒置标暂无；总区间明细
   * 超过全部总数就整段标暂无，不念对不上的数；走完/作罢/
   * 没走完合起来超过总轮数时，按逐轮与总区间记下的样子
   * 收回，没记下的那截不编；逐轮实账超过总数时总数跟上
   * 逐轮，免得导出念出比逐轮还小的总数。 */
  if (out.olderFirstStartDay != null && out.olderLastEndDay != null &&
      out.olderLastEndDay < out.olderFirstStartDay) {
    out.olderFirstStartDay = null;
    out.olderLastEndDay = null;
  }
  var _rangeDetailCny = 0, _rangeDetailDays = 0, _rangeDetailCmp = 0;
  var _segStatus = { completed: 0, interrupted: 0, unfinished: 0 };
  out.ranges.forEach(function (r) {
    if (r[2] === 1) _segStatus.interrupted += 1;
    else if (r[2] === 2) _segStatus.unfinished += 1;
    else _segStatus.completed += 1;
    if (r.length >= 11) {
      _rangeDetailCny += r[3];
      _rangeDetailDays += r[4];
      if (r[5] >= 0) _rangeDetailCmp += 1;
    }
  });
  var _od2 = out.olderDetail;
  if (_od2 && _od2.known &&
      (_od2.totalCny > out.totalCny ||
       _od2.advancedDays > out.advancedDays ||
       _od2.comparisonCount > out.comparisonCount ||
       _rangeDetailCny + _od2.totalCny > out.totalCny ||
       _rangeDetailDays + _od2.advancedDays > out.advancedDays ||
       _rangeDetailCmp + _od2.comparisonCount > out.comparisonCount)) {
    _od2.known = false;
  }
  if (out.totalCny < _rangeDetailCny) out.totalCny = _rangeDetailCny;
  if (out.advancedDays < _rangeDetailDays) {
    out.advancedDays = _rangeDetailDays;
  }
  if (out.completedCount + out.interruptedCount +
      out.unfinishedCount > out.count) {
    if (_od2 && _od2.completedCount + _od2.interruptedCount +
        _od2.unfinishedCount === out.olderRangeCount) {
      _segStatus.completed += _od2.completedCount;
      _segStatus.interrupted += _od2.interruptedCount;
      _segStatus.unfinished += _od2.unfinishedCount;
    }
    out.completedCount = _segStatus.completed;
    out.interruptedCount = _segStatus.interrupted;
    out.unfinishedCount = _segStatus.unfinished;
    if (out.comparisonCount > out.completedCount) {
      out.comparisonCount = out.completedCount;
    }
  }
  /* 最早/最晚开始与最晚结束拿记下的日子对平：存着的数
   * 与逐轮、总区间取最外侧的；一轮日子都没记下时结束
   * 日留暂无，不拿开始日子往回推。 */
  var _knownRangeCount = out.ranges.length + out.olderRangeCount;
  var _dayMin = function (cur, v) {
    return v == null ? cur : (cur == null || v < cur ? v : cur);
  };
  var _dayMax = function (cur, v) {
    return v == null ? cur : (cur == null || v > cur ? v : cur);
  };
  out.firstStartDay = _dayMin(out.firstStartDay, out.olderFirstStartDay);
  out.ranges.forEach(function (r) {
    out.firstStartDay = _dayMin(out.firstStartDay, r[0]);
    out.lastStartDay = _dayMax(out.lastStartDay, r[0]);
  });
  out.lastEndDay = null;
  if (_knownRangeCount > 0) {
    out.lastEndDay = _dayMax(out.lastEndDay,
      _ovNum(raw.lastEndDay) == null ? null : Math.floor(raw.lastEndDay));
    out.lastEndDay = _dayMax(out.lastEndDay, out.olderLastEndDay);
    out.ranges.forEach(function (r) {
      if (r[2] !== 2) out.lastEndDay = _dayMax(out.lastEndDay, r[1]);
    });
  }
  /* 被归档轮次里做过的活动，逐笔记录里可能还留着；记下
   * 这几笔的对子，免得回头看时把它们当成没记进小账的
   * 早先活动重复算。只留还对得上逐笔记录的那几笔。 */
  out.coveredBoosts = (Array.isArray(raw.coveredBoosts)
    ? raw.coveredBoosts : []).filter(function (b) {
      return b && typeof b === 'object' &&
        _ovReputationBoostKind(b.kind) && _ovNum(b.day) != null &&
        _ovNum(b.amountCny) != null && b.amountCny > 0;
    }).map(function (b) {
      return { day: Math.floor(b.day), kind: b.kind,
        amountCny: Math.round(b.amountCny),
        advanceDays: Math.max(0, Math.floor(_ovNum(b.advanceDays) || 0)) };
    });
  /* 体积有界：对子只留最近 128 笔 */
  if (out.coveredBoosts.length > 128) {
    out.coveredBoosts = out.coveredBoosts.slice(-128);
  }
  return out;
}
function _ovEpisodeArchiveHas(archive) {
  return !!(archive && (archive.count > 0 || archive.totalCny > 0 ||
    archive.advancedDays > 0 || archive.boostCount > 0 ||
    archive.comparisonCount > 0));
}
/* 归档对子只留逐笔记录里还留着的，记录挤掉了对子跟着走。 */
function _ovEpisodeArchivePrune(archive, records) {
  if (!archive || !archive.coveredBoosts.length) return archive;
  var left = {};
  (records || []).forEach(function (r) {
    var k = r.day + '|' + r.kind + '|' + r.amountCny + '|' + r.advanceDays;
    left[k] = (left[k] || 0) + 1;
  });
  archive.coveredBoosts = archive.coveredBoosts.filter(function (b) {
    var k = b.day + '|' + b.kind + '|' + b.amountCny + '|' + b.advanceDays;
    if (left[k] > 0) { left[k] -= 1; return true; }
    return false;
  });
  return archive;
}
/* 把被挤出去的轮次折进归档。day/status 用来定这一轮算
 * 走完、作罢还是没走完；轮次本身的起止花费照记下的算。
 * 走完又记下当时样子的轮次，来客对照按逐轮复盘同一套
 * 算法现算后折进汇总（v2.67）：天数与少丢的天数累加、
 * 各轮成数更新最低最高。没记下当时样子的、作罢与没
 * 走完的轮次不进汇总，往后念的时候标暂无，不反推。
 * 逐轮起止一并记下（v2.68）：走完记走完那天、作罢记
 * 作罢那天、没走完记原定回到平常那天并标明没走完；
 * 起止对不上的轮次不记日子，往后标暂无。逐轮条目顺
 * 带记这一轮的花费、提前与对照（v2.70），折进总区
 * 间时累进总区间明细。 */
function _ovEpisodeArchiveFold(archive, folded, day, status) {
  var out = _ovEpisodeArchiveNorm(archive);
  (folded || []).forEach(function (ep) {
    out.count += 1;
    var epTotalCny = Math.max(0, Math.round(_ovNum(ep.totalCny) || 0));
    var epAdvancedDays =
      Math.max(0, Math.floor(_ovNum(ep.advancedDays) || 0));
    out.totalCny += epTotalCny;
    out.advancedDays += epAdvancedDays;
    out.boostCount += Math.max(0, Math.floor(_ovNum(ep.boostCount) || 0));
    var completedDay = null;
    var rangeStatus = 2;
    var rangeEndDay = _ovNum(ep.currentFullDay) == null ? null
      : Math.floor(ep.currentFullDay);
    if (ep.interruptedDay != null) {
      out.interruptedCount += 1;
      rangeStatus = 1;
      rangeEndDay = _ovNum(ep.interruptedDay) == null ? null
        : Math.floor(ep.interruptedDay);
    } else if (ep.completedDay != null ||
        (_ovNum(day) != null && _ovNum(ep.currentFullDay) != null &&
         day >= ep.currentFullDay)) {
      out.completedCount += 1;
      completedDay = ep.completedDay != null
        ? Math.floor(ep.completedDay) : Math.floor(ep.currentFullDay);
      rangeStatus = 0;
      rangeEndDay = completedDay;
    } else out.unfinishedCount += 1;
    var epComparison = null;
    if (completedDay != null && Array.isArray(ep.boosts)) {
      var cmp = _ovEpisodeComparison(ep, completedDay);
      if (cmp) {
        epComparison = cmp;
        out.comparisonCount += 1;
        out.comparisonActualDays += cmp.actualDays;
        out.comparisonCounterfactualDays += cmp.counterfactualDays;
        out.comparisonActualGuestDaysLostX100 +=
          Math.round(cmp.actualGuestDaysLost * 100);
        out.comparisonCounterfactualGuestDaysLostX100 +=
          Math.round(cmp.counterfactualGuestDaysLost * 100);
        if (out.comparisonActualShortfallPctMin == null ||
            cmp.actualShortfallPct <
              out.comparisonActualShortfallPctMin) {
          out.comparisonActualShortfallPctMin = cmp.actualShortfallPct;
        }
        if (out.comparisonActualShortfallPctMax == null ||
            cmp.actualShortfallPct >
              out.comparisonActualShortfallPctMax) {
          out.comparisonActualShortfallPctMax = cmp.actualShortfallPct;
        }
        if (out.comparisonCounterfactualShortfallPctMin == null ||
            cmp.counterfactualShortfallPct <
              out.comparisonCounterfactualShortfallPctMin) {
          out.comparisonCounterfactualShortfallPctMin =
            cmp.counterfactualShortfallPct;
        }
        if (out.comparisonCounterfactualShortfallPctMax == null ||
            cmp.counterfactualShortfallPct >
              out.comparisonCounterfactualShortfallPctMax) {
          out.comparisonCounterfactualShortfallPctMax =
            cmp.counterfactualShortfallPct;
        }
      }
    }
    if (_ovNum(ep.startDay) != null) {
      var sd = Math.floor(ep.startDay);
      if (out.firstStartDay == null || sd < out.firstStartDay) {
        out.firstStartDay = sd;
      }
      if (out.lastStartDay == null || sd > out.lastStartDay) {
        out.lastStartDay = sd;
      }
      if (rangeEndDay != null && rangeEndDay >= sd) {
        /* v2.70 条目顺带记花费/提前/对照，折进总区间时
         * 累进明细；没对照恢复天数记 -1。 */
        out.ranges.push(epComparison
          ? [sd, rangeEndDay, rangeStatus, epTotalCny,
            epAdvancedDays, epComparison.actualDays,
            epComparison.counterfactualDays,
            Math.round(epComparison.actualGuestDaysLost * 100),
            Math.round(
              epComparison.counterfactualGuestDaysLost * 100),
            Math.round(epComparison.actualShortfallPct * 10),
            Math.round(
              epComparison.counterfactualShortfallPct * 10)]
          : [sd, rangeEndDay, rangeStatus, epTotalCny,
            epAdvancedDays, -1, 0, 0, 0, 0, 0]);
        if (rangeStatus !== 2 && (out.lastEndDay == null ||
            rangeEndDay > out.lastEndDay)) {
          out.lastEndDay = rangeEndDay;
        }
      }
    }
    (Array.isArray(ep.boosts) ? ep.boosts : []).forEach(function (b) {
      out.coveredBoosts.push({ day: Math.floor(b.day), kind: b.kind,
        amountCny: Math.round(b.amountCny),
        advanceDays: Math.max(0, Math.floor(_ovNum(b.advanceDays) || 0)) });
    });
  });
  /* 逐轮起止只留最近归档的 48 轮（v2.69 扩容），更早的折成总区间。 */
  _ovEpisodeArchiveRollRanges(out);
  return out;
}
function _ovEpisodeArchiveView(archive) {
  if (!_ovEpisodeArchiveHas(archive)) return null;
  var a = archive;
  var text = a.count > 0
    ? '更早的 ' + a.count + ' 轮赶信誉已经收进累计里'
    : '更早赶信誉的账已经收进累计里';
  text += '：一共做了 ' + a.boostCount + ' 回、一共花了 ' +
    _ovMoney(a.totalCny) + '，完全恢复一共提前了 ' + a.advancedDays +
    ' 天';
  var parts = [];
  if (a.completedCount) parts.push(a.completedCount + ' 轮走完了');
  if (a.interruptedCount) parts.push(a.interruptedCount + ' 轮作罢');
  if (a.unfinishedCount) parts.push(a.unfinishedCount + ' 轮没走完');
  if (parts.length) text += '，其中' + parts.join('、');
  text += '。';
  /* 逐轮日子（v2.68，v2.69 扩容）：最早开始、最晚结束
   * 与最近归档至多 48 轮的逐轮起止明示（照实际记下
   * 的轮数念，旧档只记下 24 轮就念 24 轮），更早的只
   * 念总区间；旧档早先没记下日子的几轮标暂无，不反
   * 推。没走完的轮次结束
   * 日子暂无，只念原定回到平常那天。 */
  var ranges = Array.isArray(a.ranges) ? a.ranges : [];
  var olderRangeCount = a.olderRangeCount || 0;
  var knownRangeCount = ranges.length + olderRangeCount;
  var unknownRangeCount = Math.max(0, (a.count || 0) - knownRangeCount);
  var earliestStartDay = a.firstStartDay != null ? a.firstStartDay : null;
  var latestKnownEndDay = a.lastEndDay != null ? a.lastEndDay : null;
  var latestEndDay = unknownRangeCount ? null : latestKnownEndDay;
  var rangeViews = ranges.map(function (r) {
    var status = r[2] === 1 ? 'interrupted'
      : r[2] === 2 ? 'unfinished' : 'completed';
    return { startDay: r[0],
      endDay: status === 'unfinished' ? null : r[1],
      expectedEndDay: status === 'unfinished' ? r[1] : null,
      status: status,
      text: status === 'completed'
        ? _ovDateTxt(r[0]) + '开始、' + _ovDateTxt(r[1]) + '走完'
        : status === 'interrupted'
          ? _ovDateTxt(r[0]) + '开始、' + _ovDateTxt(r[1]) + '作罢'
          : _ovDateTxt(r[0]) + '开始、没走完（原定' + _ovDateTxt(r[1]) + '回到平常，结束日子暂无）' };
  });
  /* 总区间明细（v2.70）：更早那一段的轮数、起止、总
   * 花费、总提前与来客对照汇总一并明示。明细记下了才
   * 念这一段的数；旧档当时没记下的标暂无，不拿全部归
   * 档总数往回推，那段话里另把全部归档轮次的总花费、
   * 总提前与对照汇总（读现有累计字段）明示清楚。 */
  var _weightedPct = function (lostX100, days) {
    return days > 0 ? Math.round(lostX100 / days * 10) / 10 : 0;
  };
  var _pctRangeText = function (count, min, max) {
    if (count <= 1 || min == null || max == null) return '';
    return min === max ? '，每一轮都是约少 ' + min + '%'
      : '，各轮约少 ' + min + '% 到 ' + max + '%';
  };
  var olderDetailRaw = (a.olderDetail &&
    typeof a.olderDetail === 'object' &&
    !Array.isArray(a.olderDetail)) ? a.olderDetail : null;
  var olderDetailKnown = !!(olderRangeCount && olderDetailRaw &&
    olderDetailRaw.known === true &&
    (olderDetailRaw.completedCount || 0) +
      (olderDetailRaw.interruptedCount || 0) +
      (olderDetailRaw.unfinishedCount || 0) === olderRangeCount);
  var olderCmpCount = olderDetailKnown
    ? (olderDetailRaw.comparisonCount || 0) : null;
  var olderCmpActualPct = olderCmpCount ? _weightedPct(
    olderDetailRaw.comparisonActualGuestDaysLostX100 || 0,
    olderDetailRaw.comparisonActualDays || 0) : null;
  var olderCmpCounterPct = olderCmpCount ? _weightedPct(
    olderDetailRaw.comparisonCounterfactualGuestDaysLostX100 || 0,
    olderDetailRaw.comparisonCounterfactualDays || 0) : null;
  var olderCmpSavedDays = olderCmpCount
    ? ((olderDetailRaw.comparisonCounterfactualGuestDaysLostX100 || 0) -
       (olderDetailRaw.comparisonActualGuestDaysLostX100 || 0)) / 100
    : null;
  var olderComparison = olderCmpCount ? {
    count: olderCmpCount,
    unknownCompletedCount: Math.max(0,
      (olderDetailRaw.completedCount || 0) - olderCmpCount),
    actualDays: olderDetailRaw.comparisonActualDays || 0,
    counterfactualDays:
      olderDetailRaw.comparisonCounterfactualDays || 0,
    actualGuestDaysLost:
      (olderDetailRaw.comparisonActualGuestDaysLostX100 || 0) / 100,
    counterfactualGuestDaysLost:
      (olderDetailRaw.comparisonCounterfactualGuestDaysLostX100 || 0) /
        100,
    savedGuestDays: olderCmpSavedDays,
    actualShortfallPct: olderCmpActualPct,
    counterfactualShortfallPct: olderCmpCounterPct,
    actualShortfallPctMin:
      olderDetailRaw.comparisonActualShortfallPctMin,
    actualShortfallPctMax:
      olderDetailRaw.comparisonActualShortfallPctMax,
    counterfactualShortfallPctMin:
      olderDetailRaw.comparisonCounterfactualShortfallPctMin,
    counterfactualShortfallPctMax:
      olderDetailRaw.comparisonCounterfactualShortfallPctMax } : null;
  var olderText = '';
  if (olderRangeCount) {
    olderText = '更早的 ' + olderRangeCount +
      ' 轮只留合起来的日子' +
      (a.olderFirstStartDay != null
        ? '：从' + _ovDateTxt(a.olderFirstStartDay) + '开始'
        : '：开始日子暂无') +
      (a.olderLastEndDay != null
        ? '、到' + _ovDateTxt(a.olderLastEndDay) + '结束'
        : '、结束日子暂无') + '，不再逐轮列。';
    if (olderDetailKnown) {
      var olderParts = [];
      if (olderDetailRaw.completedCount) {
        olderParts.push(olderDetailRaw.completedCount + ' 轮走完了');
      }
      if (olderDetailRaw.interruptedCount) {
        olderParts.push(olderDetailRaw.interruptedCount + ' 轮作罢');
      }
      if (olderDetailRaw.unfinishedCount) {
        olderParts.push(olderDetailRaw.unfinishedCount + ' 轮没走完');
      }
      olderText += '这更早的 ' + olderRangeCount + ' 轮一共花了 ' +
        _ovMoney(olderDetailRaw.totalCny || 0) +
        '，完全恢复一共提前了 ' +
        (olderDetailRaw.advancedDays || 0) + ' 天' +
        (olderParts.length ? '，其中' + olderParts.join('、') : '') +
        '。';
      if (olderCmpCount) {
        olderText += '这更早的 ' + olderRangeCount + ' 轮里，有 ' +
          olderCmpCount + ' 轮记下了来客对照：这 ' + olderCmpCount +
          ' 轮恢复的日子合起来一共 ' +
          (olderDetailRaw.comparisonActualDays || 0) +
          ' 天，那段日子来客平均约少 ' + olderCmpActualPct + '%' +
          _pctRangeText(olderCmpCount,
            olderDetailRaw.comparisonActualShortfallPctMin,
            olderDetailRaw.comparisonActualShortfallPctMax) +
          '；要是不做活动、按原日子慢慢缓，合起来一共要等 ' +
          (olderDetailRaw.comparisonCounterfactualDays || 0) +
          ' 天，平均约少 ' + olderCmpCounterPct + '%' +
          _pctRangeText(olderCmpCount,
            olderDetailRaw.comparisonCounterfactualShortfallPctMin,
            olderDetailRaw.comparisonCounterfactualShortfallPctMax) +
          (olderCmpSavedDays > 0
            ? '，相当于一共少丢了约 ' + olderCmpSavedDays +
              ' 天的平常来客。'
            : olderCmpSavedDays < 0
              ? '，相当于一共多丢了约 ' + (-olderCmpSavedDays) +
                ' 天的平常来客。'
              : '，相当于少丢的天数正好抵平。');
      }
      var olderUnknownCompleted = Math.max(0,
        (olderDetailRaw.completedCount || 0) - (olderCmpCount || 0));
      if (olderUnknownCompleted) {
        olderText += olderCmpCount
          ? '这更早一段另有 ' + olderUnknownCompleted +
            ' 轮走完了，可当时没记下开始时的样子，来客对照暂无。'
          : '这更早一段走完的 ' + olderUnknownCompleted +
            ' 轮当时没记下开始时的样子，来客对照暂无。';
      }
      var olderNoCmpParts = [];
      if (olderDetailRaw.interruptedCount) {
        olderNoCmpParts.push(
          '作罢的 ' + olderDetailRaw.interruptedCount + ' 轮');
      }
      if (olderDetailRaw.unfinishedCount) {
        olderNoCmpParts.push(
          '没走完的 ' + olderDetailRaw.unfinishedCount + ' 轮');
      }
      if (olderNoCmpParts.length) {
        olderText += '这更早一段' + olderNoCmpParts.join('和') +
          '来客对照暂无。';
      }
      if (!olderCmpCount && !olderUnknownCompleted &&
          !olderNoCmpParts.length) {
        olderText += '这更早的 ' + olderRangeCount +
          ' 轮来客对照暂无。';
      }
    } else {
      olderText += '这更早的 ' + olderRangeCount +
        ' 轮一共花了多少、提前了多少天、来客对照怎么样，' +
        '当时没记下，暂无，不拿收进累计的全部轮次往回推。';
      var allCmpCount = a.comparisonCount || 0;
      olderText += '收进累计的全部 ' + (a.count || olderRangeCount) +
        ' 轮一共花了 ' + _ovMoney(a.totalCny || 0) +
        '，完全恢复一共提前了 ' + (a.advancedDays || 0) + ' 天' +
        (allCmpCount
          ? '；其中 ' + allCmpCount +
            ' 轮记下了来客对照，恢复的日子合起来一共 ' +
            (a.comparisonActualDays || 0) + ' 天、来客平均约少 ' +
            _weightedPct(a.comparisonActualGuestDaysLostX100 || 0,
              a.comparisonActualDays || 0) +
            '%，要是不做活动合起来一共要等 ' +
            (a.comparisonCounterfactualDays || 0) +
            ' 天、平均约少 ' +
            _weightedPct(
              a.comparisonCounterfactualGuestDaysLostX100 || 0,
              a.comparisonCounterfactualDays || 0) + '%'
          : '；这全部轮次的来客对照暂无') + '。';
    }
  }
  var daysText;
  if (knownRangeCount > 0) {
    var dayParts = [earliestStartDay != null
      ? '最早' + _ovDateTxt(earliestStartDay) + '开始'
      : '最早开始的日子暂无'];
    dayParts.push(latestEndDay != null
      ? '最晚' + _ovDateTxt(latestEndDay) + '结束'
      : latestKnownEndDay != null
        ? '记下日子的几轮最晚' + _ovDateTxt(latestKnownEndDay) + '结束'
        : '结束日子暂无');
    daysText = '这几轮的日子：' + dayParts.join('、') + '。';
    if (rangeViews.length) {
      daysText += (olderRangeCount || unknownRangeCount
        ? '记下日子的最近 ' + rangeViews.length + ' 轮逐轮起止是'
        : '逐轮起止是') +
        rangeViews.map(function (r) { return r.text; }).join('、') + '。';
    }
    if (olderRangeCount) daysText += olderText;
    if (unknownRangeCount) {
      daysText += '另有 ' + unknownRangeCount +
        ' 轮是早先收进来的，当时没记下起止日子，暂无，' +
        '不拿现在的样子往回推。';
    }
  } else if (a.count > 0) {
    daysText = (a.firstStartDay != null && a.lastStartDay != null)
      ? '这几轮只记下是' + _ovDateTxt(a.firstStartDay) + '到' + _ovDateTxt(a.lastStartDay) + '开始的那几轮，结束日子当时没记下，' +
        '暂无，不拿开始的日子往回推。'
      : '这几轮的起止日子当时没记下，暂无，不拿现在的样子往回推。';
  } else {
    daysText = '更早那几轮的起止日子暂无。';
  }
  text += daysText;
  /* 来客对照汇总（v2.67）：平均约少几成按天加权，拿少丢
   * 的总天数除以那段日子的总天数，文案把总天数摆出来，
   * 口径一眼看得清；各轮最低最高一并明示。走完却没记
   * 下当时样子的（旧档早先挤掉的也算）标暂无，不编数。 */
  var cmpCount = a.comparisonCount || 0;
  var unknownCompletedCount = Math.max(0,
    (a.completedCount || 0) - cmpCount);
  var cmpActualDays = a.comparisonActualDays || 0;
  var cmpCounterDays = a.comparisonCounterfactualDays || 0;
  var cmpActualLostX100 = a.comparisonActualGuestDaysLostX100 || 0;
  var cmpCounterLostX100 =
    a.comparisonCounterfactualGuestDaysLostX100 || 0;
  var weightedPct = function (lostX100, days) {
    return days > 0 ? Math.round(lostX100 / days * 10) / 10 : 0;
  };
  var cmpActualPct = cmpCount
    ? weightedPct(cmpActualLostX100, cmpActualDays) : null;
  var cmpCounterPct = cmpCount
    ? weightedPct(cmpCounterLostX100, cmpCounterDays) : null;
  var cmpSavedDays = cmpCount
    ? (cmpCounterLostX100 - cmpActualLostX100) / 100 : null;
  var rangeText = function (min, max) {
    if (cmpCount <= 1 || min == null || max == null) return '';
    return min === max ? '，每一轮都是约少 ' + min + '%'
      : '，各轮约少 ' + min + '% 到 ' + max + '%';
  };
  if (cmpCount) {
    text += '走完的这几轮里，有 ' + cmpCount +
      ' 轮记下了来客对照：这 ' + cmpCount +
      ' 轮恢复的日子合起来一共 ' + cmpActualDays +
      ' 天，那段日子来客平均约少 ' + cmpActualPct + '%' +
      rangeText(a.comparisonActualShortfallPctMin,
        a.comparisonActualShortfallPctMax) +
      '；要是不做活动、按原日子慢慢缓，合起来一共要等 ' +
      cmpCounterDays + ' 天，平均约少 ' + cmpCounterPct + '%' +
      rangeText(a.comparisonCounterfactualShortfallPctMin,
        a.comparisonCounterfactualShortfallPctMax) +
      (cmpSavedDays > 0
        ? '，相当于一共少丢了约 ' + cmpSavedDays + ' 天的平常来客。'
        : cmpSavedDays < 0
          ? '，相当于一共多丢了约 ' + (-cmpSavedDays) +
            ' 天的平常来客。'
          : '，相当于少丢的天数正好抵平。');
  }
  if (unknownCompletedCount) {
    text += cmpCount
      ? '另有 ' + unknownCompletedCount +
        ' 轮走完了，可当时没记下开始时的样子，来客对照暂无。'
      : '走完的 ' + unknownCompletedCount +
        ' 轮当时没记下开始时的样子，来客对照暂无。';
  }
  var noCmpParts = [];
  if (a.interruptedCount) {
    noCmpParts.push('作罢的 ' + a.interruptedCount + ' 轮');
  }
  if (a.unfinishedCount) {
    noCmpParts.push('没走完的 ' + a.unfinishedCount + ' 轮');
  }
  if (noCmpParts.length) {
    text += noCmpParts.join('和') + '来客对照暂无。';
  }
  if (!cmpCount && !unknownCompletedCount && !noCmpParts.length) {
    text += '这几轮的来客对照暂无。';
  }
  text += '累计数留在这里。';
  var comparison = cmpCount ? {
    count: cmpCount, unknownCompletedCount: unknownCompletedCount,
    actualDays: cmpActualDays, counterfactualDays: cmpCounterDays,
    actualGuestDaysLost: cmpActualLostX100 / 100,
    counterfactualGuestDaysLost: cmpCounterLostX100 / 100,
    savedGuestDays: cmpSavedDays,
    actualShortfallPct: cmpActualPct,
    counterfactualShortfallPct: cmpCounterPct,
    actualShortfallPctMin: a.comparisonActualShortfallPctMin,
    actualShortfallPctMax: a.comparisonActualShortfallPctMax,
    counterfactualShortfallPctMin:
      a.comparisonCounterfactualShortfallPctMin,
    counterfactualShortfallPctMax:
      a.comparisonCounterfactualShortfallPctMax } : null;
  return { count: a.count, totalCny: a.totalCny,
    advancedDays: a.advancedDays, boostCount: a.boostCount,
    completedCount: a.completedCount,
    interruptedCount: a.interruptedCount,
    unfinishedCount: a.unfinishedCount,
    firstStartDay: a.firstStartDay, lastStartDay: a.lastStartDay,
    lastEndDay: latestKnownEndDay,
    earliestStartDay: earliestStartDay, latestEndDay: latestEndDay,
    latestKnownEndDay: latestKnownEndDay,
    ranges: rangeViews, rangeCount: rangeViews.length,
    knownRangeCount: knownRangeCount,
    unknownRangeCount: unknownRangeCount,
    daysKnown: unknownRangeCount === 0 && a.count > 0,
    olderRangeCount: olderRangeCount,
    /* 总区间明细（v2.70）：这一段的总花费/总提前/对照
     * 汇总，记下了才有数、没记下为 null 并标暂无；全部
     * 归档轮次的总数另列 archive*，两笔数不混。 */
    olderRange: olderRangeCount ? { count: olderRangeCount,
      earliestStartDay: a.olderFirstStartDay,
      latestEndDay: a.olderLastEndDay,
      detailKnown: olderDetailKnown,
      totalCny: olderDetailKnown ? (olderDetailRaw.totalCny || 0) : null,
      advancedDays: olderDetailKnown
        ? (olderDetailRaw.advancedDays || 0) : null,
      completedCount: olderDetailKnown
        ? (olderDetailRaw.completedCount || 0) : null,
      interruptedCount: olderDetailKnown
        ? (olderDetailRaw.interruptedCount || 0) : null,
      unfinishedCount: olderDetailKnown
        ? (olderDetailRaw.unfinishedCount || 0) : null,
      comparisonCount: olderCmpCount,
      comparisonKnown: !!olderComparison,
      comparison: olderComparison,
      archiveCount: a.count || olderRangeCount,
      archiveTotalCny: a.totalCny || 0,
      archiveAdvancedDays: a.advancedDays || 0,
      archiveComparisonCount: cmpCount,
      archiveComparison: comparison,
      text: olderText } : null,
    olderRangeText: olderRangeCount ? olderText : null,
    daysText: daysText,
    comparisonCount: cmpCount,
    comparisonUnknownCompletedCount: unknownCompletedCount,
    comparisonKnown: !!comparison, comparison: comparison,
    comparisonActualDays: cmpCount ? cmpActualDays : null,
    comparisonCounterfactualDays: cmpCount ? cmpCounterDays : null,
    comparisonActualGuestDaysLost: cmpCount
      ? cmpActualLostX100 / 100 : null,
    comparisonCounterfactualGuestDaysLost: cmpCount
      ? cmpCounterLostX100 / 100 : null,
    comparisonSavedGuestDays: cmpSavedDays,
    comparisonActualShortfallPct: cmpActualPct,
    comparisonCounterfactualShortfallPct: cmpCounterPct,
    text: text, summaryText: text };
}
function _ovStandingArchiveNorm(raw) {
  var p = OVERSEAS_DEBT_PARAMS.standing;
  var out = { count: 0, netDelta: 0, gainPoints: 0, dropPoints: 0,
    firstDay: null, lastDay: null, lastScoreAfter: null,
    peakScore: null, troughScore: null };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  out.count = _ovArchiveNum(raw.count);
  out.netDelta = _ovNum(raw.netDelta) == null ? 0 : Math.round(raw.netDelta);
  out.gainPoints = _ovArchiveNum(raw.gainPoints);
  out.dropPoints = _ovArchiveNum(raw.dropPoints);
  out.firstDay = _ovNum(raw.firstDay) == null ? null
    : Math.floor(raw.firstDay);
  out.lastDay = _ovNum(raw.lastDay) == null ? null : Math.floor(raw.lastDay);
  var scoreOrNull = function (v) {
    return _ovNum(v) == null ? null
      : Math.max(p.minScore, Math.min(p.maxScore, Math.round(v)));
  };
  out.lastScoreAfter = scoreOrNull(raw.lastScoreAfter);
  out.peakScore = scoreOrNull(raw.peakScore);
  out.troughScore = scoreOrNull(raw.troughScore);
  return out;
}
function _ovStandingArchiveHas(archive) {
  return !!(archive && (archive.count > 0 || archive.netDelta !== 0 ||
    archive.gainPoints > 0 || archive.dropPoints > 0));
}
function _ovStandingArchiveFold(archive, folded) {
  var out = _ovStandingArchiveNorm(archive);
  (folded || []).forEach(function (e) {
    var delta = Math.round(_ovNum(e.delta) || 0);
    out.count += 1;
    out.netDelta += delta;
    if (delta > 0) out.gainPoints += delta;
    else if (delta < 0) out.dropPoints += -delta;
    if (_ovNum(e.day) != null) {
      var d = Math.floor(e.day);
      if (out.firstDay == null || d < out.firstDay) out.firstDay = d;
      if (out.lastDay == null || d >= out.lastDay) {
        out.lastDay = d;
        if (_ovNum(e.scoreAfter) != null) {
          out.lastScoreAfter = Math.round(e.scoreAfter);
        }
      }
    }
    if (_ovNum(e.scoreAfter) != null) {
      var s = Math.round(e.scoreAfter);
      if (out.peakScore == null || s > out.peakScore) out.peakScore = s;
      if (out.troughScore == null || s < out.troughScore) {
        out.troughScore = s;
      }
    }
  });
  return out;
}
function _ovStandingArchiveView(archive) {
  if (!_ovStandingArchiveHas(archive)) return null;
  var a = archive;
  var text = a.count > 0
    ? '更早的 ' + a.count + ' 笔涨跌已经收进累计里'
    : '更早涨跌的账已经收进累计里';
  if (a.firstDay != null && a.lastDay != null) {
    text += '（' + _ovDateTxt(a.firstDay) + '到' + _ovDateTxt(a.lastDay) + '）';
  }
  text += '：一共涨过 ' + a.gainPoints + ' 分、跌过 ' + a.dropPoints +
    ' 分，净' + (a.netDelta > 0 ? '涨 ' + a.netDelta
      : a.netDelta < 0 ? '跌 ' + (-a.netDelta) : '没涨没跌') + ' 分';
  if (a.peakScore != null && a.troughScore != null) {
    text += '，那段日子最高到过 ' + a.peakScore + ' 分、最低到过 ' +
      a.troughScore + ' 分';
  }
  text += '。这几笔不再逐条列，累计数留在这里。';
  return { count: a.count, netDelta: a.netDelta,
    gainPoints: a.gainPoints, dropPoints: a.dropPoints,
    firstDay: a.firstDay, lastDay: a.lastDay,
    lastScoreAfter: a.lastScoreAfter,
    peakScore: a.peakScore, troughScore: a.troughScore,
    text: text, summaryText: text };
}

/* ---- 早先关了的店合起来留底 + 历史店口碑自愈（v2.75） ----
 * 整家留档的店整本账只留最近 12 家（每家店历轮小账本
 * 来就有上限，整家账再加界，免得关一家留一家越攒越
 * 长）。超了的把最早留档的那几家合起来留底：一家一
 * 行，店名、市场、开业与关店日子、关键数（经营多少
 * 天、营收、净额、还欠多少、赶信誉一共花了多少、收
 * 进累计几轮、记下的本地口碑分）都留着，这样的行留
 * 最近 48 家；再早的逐家店名没再留，只剩合起来的关
 * 键数。界面与合并明细里明说哪几家合起来留底了，不
 * 悄悄没掉；店号把合起来留底的家数也算在里面接着往
 * 下数，不重号。没超上限时不落这个键，开局零变化。
 * 历史店本地口碑分（localStanding）记下的对不上时自
 * 愈：超出满分/低于最低分收回界内、记分日子或涨跌来
 * 历对不上的收好，都标已修正；分数本身对不上（不是
 * 数、缺了）标暂无、按中性收好，不编精确数；压根没
 * 记下分数的标暂无、不补键。判定只读现算，读档自愈
 * 时才把收好的样子写回去，合并明细与归档列表照判定
 * 标注，不崩。 */
function _ovStoreHistoryCap() {
  var cap = OVERSEAS_STORE_HISTORY_CAP;
  return _ovNum(cap) != null && cap > 0 ? Math.floor(cap) : 12;
}
function _ovStoreHistorySummaryEntryCap() {
  var cap = OVERSEAS_STORE_HISTORY_SUMMARY_ENTRY_CAP;
  return _ovNum(cap) != null && cap > 0 ? Math.floor(cap) : 48;
}
function _ovDayOrNull(v) {
  return _ovNum(v) == null ? null : Math.floor(v);
}
function _ovNonNegInt(v) {
  return _ovNum(v) == null || v < 0 ? 0 : Math.floor(v);
}
function _ovMoneyOrNull(v) {
  return _ovNum(v) == null ? null : Math.round(v);
}
/* 历史店记下的本地口碑分眼下算哪一种（只读判定，不改
 * 记录）：none 没记下、unknown 记下的分数对不上标暂无、
 * corrected 能收好标已修正、known 照记下的。score 是
 * 收好后的分数，暂无时为 null，不拿中性冒充真分数。 */
function _ovHistoryStandingView(store) {
  var p = OVERSEAS_DEBT_PARAMS.standing;
  var raw = store ? store.localStanding : null;
  if (raw == null) {
    return { status: 'none', score: null,
      neutralScore: p.neutralScore,
      text: '本地口碑分暂无：这家店早先没记下本地口碑分。' };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) ||
      _ovNum(raw.score) == null || raw.healed === 'unknown') {
    return { status: 'unknown', score: null,
      neutralScore: p.neutralScore,
      text: '本地口碑分暂无：早先记下的分数对不上，已经按中性' +
        '收好，不拿编的分数顶替。' };
  }
  var score = Math.max(p.minScore,
    Math.min(p.maxScore, Math.round(raw.score)));
  var reasons = [];
  if (raw.score > p.maxScore) reasons.push('超出满分');
  else if (raw.score < p.minScore) reasons.push('低于最低分');
  else if (raw.score !== score) reasons.push('不是整数分');
  if (_ovNum(raw.updatedDay) == null || raw.updatedDay < 0) {
    reasons.push('记分的日子对不上');
  }
  if (raw.historyArchive != null &&
      (typeof raw.historyArchive !== 'object' ||
       Array.isArray(raw.historyArchive))) {
    reasons.push('更早的涨跌来历对不上');
  }
  if (raw.history != null && !Array.isArray(raw.history)) {
    reasons.push('涨跌来历对不上');
  } else if (Array.isArray(raw.history)) {
    var knownKind = { debt: true, relapse: true };
    OVERSEAS_DEBT_PARAMS.reputationBoosts.forEach(function (b) {
      knownKind[b.id] = true;
    });
    var badHistory = raw.history.some(function (e) {
      return !e || typeof e !== 'object' || Array.isArray(e) ||
        !knownKind[e.kind] ||
        _ovNum(e.day) == null || _ovNum(e.delta) == null ||
        _ovNum(e.scoreAfter) == null ||
        e.scoreAfter < p.minScore || e.scoreAfter > p.maxScore ||
        Math.round(e.scoreAfter) !== e.scoreAfter;
    });
    if (badHistory) reasons.push('涨跌来历里有对不上的');
  }
  if (reasons.length || raw.healed === 'corrected') {
    return { status: 'corrected', score: score,
      neutralScore: p.neutralScore,
      text: '本地口碑分已修正为 ' + score + ' 分' +
        (reasons.length
          ? '：早先记下的' + reasons.join('、') + '，已经收好。'
          : '：早先记下的对不上，已经收好。') };
  }
  return { status: 'known', score: score,
    neutralScore: p.neutralScore,
    text: '记下的本地口碑分 ' + score + ' 分。' };
}
function _ovStandingStatusText(status, score) {
  if (status === 'known' && score != null) {
    return '记下的本地口碑分 ' + score + ' 分。';
  }
  if (status === 'corrected' && score != null) {
    return '本地口碑分已修正为 ' + score +
      ' 分：早先记下的对不上，已经收好。';
  }
  if (status === 'unknown') {
    return '本地口碑分暂无：早先记下的分数对不上，已经按中性' +
      '收好，不拿编的分数顶替。';
  }
  return '本地口碑分暂无：这家店早先没记下本地口碑分。';
}
/* 把历史店对不上的本地口碑分收好写回去（读档自愈时
 * 调）：暂无的按中性收、留个记号免得往后把中性当真分
 * 数；已修正的收回界内、来历逐笔收好，留记号接着标
 * 已修正。没记下分数的不补键。 */
function _ovHealHistoryStanding(hs) {
  if (!hs || hs.localStanding == null) return;
  var p = OVERSEAS_DEBT_PARAMS.standing;
  var view = _ovHistoryStandingView(hs);
  var fallbackDay = _ovDayOrNull(hs.closedDay);
  if (fallbackDay == null) fallbackDay = _ovDayOrNull(hs.openedDay);
  if (fallbackDay == null) fallbackDay = _ovDay();
  if (view.status === 'unknown') {
    hs.localStanding = { score: p.neutralScore,
      updatedDay: fallbackDay, history: [], healed: 'unknown' };
    return;
  }
  var raw = hs.localStanding;
  var knownKind = { debt: true, relapse: true };
  OVERSEAS_DEBT_PARAMS.reputationBoosts.forEach(function (b) {
    knownKind[b.id] = true;
  });
  var history = (Array.isArray(raw.history) ? raw.history : [])
    .filter(function (e) {
      return e && typeof e === 'object' && !Array.isArray(e) &&
        knownKind[e.kind] && _ovNum(e.day) != null &&
        _ovNum(e.delta) != null && _ovNum(e.scoreAfter) != null;
    }).map(function (e) {
      return { day: Math.floor(e.day), kind: e.kind,
        label: typeof e.label === 'string' ? e.label : '',
        delta: Math.round(e.delta),
        scoreAfter: Math.max(p.minScore,
          Math.min(p.maxScore, Math.round(e.scoreAfter))) };
    });
  var archive = _ovStandingArchiveNorm(raw.historyArchive);
  if (history.length > p.historyCap) {
    archive = _ovStandingArchiveFold(archive,
      history.slice(0, history.length - p.historyCap));
    history = history.slice(history.length - p.historyCap);
  }
  hs.localStanding = { score: view.score,
    updatedDay: _ovNum(raw.updatedDay) == null ||
        raw.updatedDay < 0
      ? fallbackDay : Math.floor(raw.updatedDay),
    history: history };
  if (_ovStandingArchiveHas(archive)) {
    hs.localStanding.historyArchive = archive;
  }
  if (view.status === 'corrected') {
    hs.localStanding.healed = 'corrected';
  }
}

/* 一家店合起来留底的那一行：只留店名、市场、日子与关
 * 键数，逐日账与逐轮日子没再逐家留。关键数记不下的标
 * 暂无（null），不拿估算顶替。 */
function _ovStoreHistorySummaryEntry(store) {
  var market = _ovMarket(store.marketId);
  var boosts = _ovReputationBoostState(store);
  var archive = boosts.episodeArchive;
  var standing = _ovHistoryStandingView(store);
  var totals = null;
  if (store.totals && typeof store.totals === 'object' &&
      !Array.isArray(store.totals) &&
      _ovNum(store.totals.days) != null) {
    totals = { days: _ovNonNegInt(store.totals.days),
      revenueCny: _ovMoneyOrNull(store.totals.revenueCny),
      costCny: _ovMoneyOrNull(store.totals.costCny),
      netCny: _ovMoneyOrNull(store.totals.netCny),
      cashDeltaCny: _ovMoneyOrNull(store.totals.cashDeltaCny) };
  } else if (Array.isArray(store.ledger) && store.ledger.length) {
    var acc = { days: 0, revenueCny: 0, netCny: 0, cashDeltaCny: 0 };
    store.ledger.forEach(function (e) {
      if (!e || typeof e !== 'object' || _ovNum(e.netCny) == null) {
        return;
      }
      acc.days += 1;
      acc.revenueCny += Math.round(_ovNum(e.revenueCny) || 0);
      acc.netCny += Math.round(e.netCny);
      acc.cashDeltaCny += Math.round(_ovNum(e.cashDeltaCny) || 0);
    });
    if (acc.days) {
      totals = { days: acc.days, revenueCny: acc.revenueCny,
        costCny: acc.revenueCny - acc.netCny, netCny: acc.netCny,
        cashDeltaCny: acc.cashDeltaCny };
    }
  }
  if (!totals) {
    totals = { days: null, revenueCny: null, costCny: null,
      netCny: null, cashDeltaCny: null };
  }
  return {
    id: typeof store.id === 'string' && store.id ? store.id : null,
    storeNo: _ovNum(store.storeNo) != null && store.storeNo >= 1
      ? Math.floor(store.storeNo) : null,
    label: _ovStoreLabel(store),
    marketId: store.marketId,
    marketName: market ? market.name : null,
    status: typeof store.status === 'string' ? store.status : null,
    openedDay: _ovDayOrNull(store.openedDay),
    closedDay: _ovDayOrNull(store.closedDay),
    totals: totals,
    debtCny: _ovMoneyOrNull(store.debtCny),
    receivableCny: _ovMoneyOrNull(store.receivableCny),
    boostTotalCny: boosts.totalCny, boostCount: boosts.count,
    episodeCount: archive.count + boosts.episodes.length,
    archiveCount: archive.count,
    archiveTotalCny: archive.totalCny,
    archiveAdvancedDays: archive.advancedDays,
    archiveBoostCount: archive.boostCount,
    standingScore: standing.score,
    standingStatus: standing.status
  };
}
function _ovStoreHistorySummaryEntryNorm(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) ||
      !_ovMarket(raw.marketId)) return null;
  var market = _ovMarket(raw.marketId);
  var t = raw.totals && typeof raw.totals === 'object' &&
      !Array.isArray(raw.totals) ? raw.totals : {};
  var status = ['known', 'corrected', 'unknown', 'none']
      .indexOf(raw.standingStatus) >= 0 ? raw.standingStatus : 'none';
  var p = OVERSEAS_DEBT_PARAMS.standing;
  var score = (status === 'known' || status === 'corrected') &&
      _ovNum(raw.standingScore) != null
    ? Math.max(p.minScore,
        Math.min(p.maxScore, Math.round(raw.standingScore)))
    : null;
  if ((status === 'known' || status === 'corrected') &&
      score == null) status = 'unknown';
  var storeNo = _ovNum(raw.storeNo) != null && raw.storeNo >= 1
    ? Math.floor(raw.storeNo) : null;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : null,
    storeNo: storeNo,
    label: typeof raw.label === 'string' && raw.label
      ? raw.label.slice(0, 64) /* v2.81 汇总 label 限长，防超长进导出/文件名 */
      : market.name + (storeNo === 1 || storeNo == null
          ? '首店' : '第' + storeNo + '家店'),
    marketId: raw.marketId, marketName: market.name,
    status: typeof raw.status === 'string' ? raw.status : null,
    openedDay: _ovDayOrNull(raw.openedDay),
    closedDay: _ovDayOrNull(raw.closedDay),
    totals: { days: _ovNum(t.days) == null ? null
        : _ovNonNegInt(t.days),
      revenueCny: _ovMoneyOrNull(t.revenueCny),
      costCny: _ovMoneyOrNull(t.costCny),
      netCny: _ovMoneyOrNull(t.netCny),
      cashDeltaCny: _ovMoneyOrNull(t.cashDeltaCny) },
    debtCny: _ovMoneyOrNull(raw.debtCny),
    receivableCny: _ovMoneyOrNull(raw.receivableCny),
    boostTotalCny: _ovNonNegInt(raw.boostTotalCny),
    boostCount: _ovNonNegInt(raw.boostCount),
    episodeCount: _ovNonNegInt(raw.episodeCount),
    archiveCount: Math.min(_ovNonNegInt(raw.episodeCount),
      _ovNonNegInt(raw.archiveCount)),
    archiveTotalCny: _ovNonNegInt(raw.archiveTotalCny),
    archiveAdvancedDays: _ovNonNegInt(raw.archiveAdvancedDays),
    archiveBoostCount: Math.min(_ovNonNegInt(raw.boostCount),
      _ovNonNegInt(raw.archiveBoostCount)),
    standingScore: score, standingStatus: status
  };
}
/* 再早那一段只剩合起来的关键数：一共几家、经营与赶信
 * 誉合起来多少、最早哪天开业、最晚哪天关店。 */
function _ovStoreHistorySummaryOlderBlank() {
  return { count: 0,
    totals: { days: 0, revenueCny: 0, costCny: 0, netCny: 0,
      cashDeltaCny: 0 },
    totalsUnknownCount: 0, debtCny: 0, receivableCny: 0,
    boostTotalCny: 0, boostCount: 0, episodeCount: 0,
    archiveCount: 0, archiveTotalCny: 0, archiveAdvancedDays: 0,
    archiveBoostCount: 0,
    earliestOpenedDay: null, latestClosedDay: null,
    unknownClosedDayCount: 0,
    standingUnknownCount: 0, standingCorrectedCount: 0,
    standingNoneCount: 0 };
}
function _ovStoreHistorySummaryOlderNorm(raw) {
  var out = _ovStoreHistorySummaryOlderBlank();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return out;
  }
  out.count = _ovNonNegInt(raw.count);
  var t = raw.totals && typeof raw.totals === 'object' &&
      !Array.isArray(raw.totals) ? raw.totals : {};
  out.totals = { days: _ovNonNegInt(t.days),
    revenueCny: Math.round(_ovNum(t.revenueCny) || 0),
    costCny: Math.round(_ovNum(t.costCny) || 0),
    netCny: Math.round(_ovNum(t.netCny) || 0),
    cashDeltaCny: Math.round(_ovNum(t.cashDeltaCny) || 0) };
  ['totalsUnknownCount', 'debtCny', 'receivableCny',
   'boostTotalCny', 'boostCount', 'episodeCount', 'archiveCount',
   'archiveTotalCny', 'archiveAdvancedDays', 'archiveBoostCount',
   'unknownClosedDayCount', 'standingUnknownCount',
   'standingCorrectedCount', 'standingNoneCount'].forEach(
    function (k) { out[k] = _ovNonNegInt(raw[k]); });
  out.earliestOpenedDay = _ovDayOrNull(raw.earliestOpenedDay);
  out.latestClosedDay = _ovDayOrNull(raw.latestClosedDay);
  if (!out.count) return _ovStoreHistorySummaryOlderBlank();
  /* 计数不超家数（v2.77）：暂无/口碑各样合起来至多 count 家，
   * 收进累计的轮次不超全部轮次。 */
  out.totalsUnknownCount = Math.min(out.count, out.totalsUnknownCount);
  out.unknownClosedDayCount = Math.min(out.count, out.unknownClosedDayCount);
  var _standingOver = out.standingUnknownCount +
    out.standingCorrectedCount + out.standingNoneCount - out.count;
  if (_standingOver > 0) {
    var _cutNone = Math.min(out.standingNoneCount, _standingOver);
    out.standingNoneCount -= _cutNone; _standingOver -= _cutNone;
    var _cutCorr = Math.min(out.standingCorrectedCount, _standingOver);
    out.standingCorrectedCount -= _cutCorr; _standingOver -= _cutCorr;
    out.standingUnknownCount = Math.max(0,
      out.standingUnknownCount - _standingOver);
  }
  out.archiveCount = Math.min(out.episodeCount, out.archiveCount);
  out.archiveBoostCount = Math.min(out.boostCount, out.archiveBoostCount);
  if (out.earliestOpenedDay != null && out.latestClosedDay != null &&
      out.latestClosedDay < out.earliestOpenedDay) {
    out.latestClosedDay = null;
  }
  return out;
}
function _ovStoreHistorySummaryOlderAdd(older, entry) {
  var out = _ovStoreHistorySummaryOlderNorm(older);
  out.count += 1;
  var t = entry.totals || {};
  var unknown = false;
  ['days', 'revenueCny', 'costCny', 'netCny', 'cashDeltaCny']
    .forEach(function (k) {
      if (_ovNum(t[k]) == null) unknown = true;
      else out.totals[k] += Math.round(t[k]);
    });
  if (unknown) out.totalsUnknownCount += 1;
  out.debtCny += Math.max(0, _ovNum(entry.debtCny) || 0);
  out.receivableCny += Math.max(0, _ovNum(entry.receivableCny) || 0);
  out.boostTotalCny += entry.boostTotalCny || 0;
  out.boostCount += entry.boostCount || 0;
  out.episodeCount += entry.episodeCount || 0;
  out.archiveCount += entry.archiveCount || 0;
  out.archiveTotalCny += entry.archiveTotalCny || 0;
  out.archiveAdvancedDays += entry.archiveAdvancedDays || 0;
  out.archiveBoostCount += entry.archiveBoostCount || 0;
  if (entry.openedDay != null &&
      (out.earliestOpenedDay == null ||
       entry.openedDay < out.earliestOpenedDay)) {
    out.earliestOpenedDay = entry.openedDay;
  }
  if (entry.closedDay != null) {
    if (out.latestClosedDay == null ||
        entry.closedDay > out.latestClosedDay) {
      out.latestClosedDay = entry.closedDay;
    }
  } else out.unknownClosedDayCount += 1;
  if (entry.standingStatus === 'unknown') {
    out.standingUnknownCount += 1;
  } else if (entry.standingStatus === 'corrected') {
    out.standingCorrectedCount += 1;
  } else if (entry.standingStatus === 'none') {
    out.standingNoneCount += 1;
  }
  return out;
}
/* 合起来留底那一本收好：逐家一行至多 48 家，超了的先
 * 折进再早那一段；一本空的返回 null，不落键。 */
function _ovStoreHistorySummaryNorm(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  var entries = (Array.isArray(raw.entries) ? raw.entries : [])
    .map(_ovStoreHistorySummaryEntryNorm)
    .filter(function (e) { return !!e; });
  var older = _ovStoreHistorySummaryOlderNorm(raw.older);
  var cap = _ovStoreHistorySummaryEntryCap();
  if (entries.length > cap) {
    var _foldN = entries.length - cap;
    for (var _foldI = 0; _foldI < _foldN; _foldI++) {
      older = _ovStoreHistorySummaryOlderAdd(older, entries[_foldI]);
    }
    entries = entries.slice(_foldN);
  }
  if (!entries.length && !older.count) return null;
  return { entries: entries, older: older };
}
function _ovStoreHistorySummaryEntryText(entry) {
  var t = entry.totals || {};
  var parts = [];
  parts.push(entry.label + '（' +
    (entry.marketName || '市场暂无') +
    (entry.openedDay != null
      ? '，' + _ovDateTxt(entry.openedDay) + '开业' : '，开业日子暂无') +
    (entry.closedDay != null
      ? '，' + _ovDateTxt(entry.closedDay) + '关店' : '，关店日子暂无') +
    '）');
  parts.push(t.days != null
    ? '经营 ' + t.days + ' 天，营收 ' + _ovMoney(t.revenueCny) +
      '，净额 ' + _ovMoney(t.netCny)
    : '经营天数与营收净额暂无');
  if (entry.debtCny != null && entry.debtCny > 0) {
    parts.push('还欠 ' + _ovMoney(entry.debtCny));
  }
  if (entry.receivableCny != null && entry.receivableCny > 0) {
    parts.push('还有 ' + _ovMoney(entry.receivableCny) +
      ' 盈利没进到公司现金');
  }
  parts.push(entry.boostCount
    ? '赶信誉一共做过 ' + entry.boostCount + ' 回、花了 ' +
      _ovMoney(entry.boostTotalCny) + '，其中收进累计 ' +
      entry.archiveCount + ' 轮'
    : '没做过赶信誉的活动');
  return parts.join('；') + '。' +
    _ovStandingStatusText(entry.standingStatus,
      entry.standingScore) +
    '整家账没再逐家留着，只剩这一行关键数。';
}
function _ovStoreHistorySummaryOlderText(older) {
  return '更早关了的 ' + older.count + ' 家店' +
    (older.earliestOpenedDay != null
      ? '，最早' + _ovDateTxt(older.earliestOpenedDay) + '开业'
      : '，开业日子暂无') +
    (older.latestClosedDay != null
      ? '，最晚' + _ovDateTxt(older.latestClosedDay) + '关店'
      : '，关店日子暂无') +
    (older.unknownClosedDayCount
      ? '（其中 ' + older.unknownClosedDayCount +
        ' 家关店日子暂无）' : '') +
    '：合起来经营 ' + older.totals.days + ' 天，营收 ' +
    _ovMoney(older.totals.revenueCny) + '，净额 ' +
    _ovMoney(older.totals.netCny) +
    (older.totalsUnknownCount
      ? '（其中 ' + older.totalsUnknownCount +
        ' 家经营关键数暂无，没算进合起来的数）' : '') +
    (older.debtCny > 0
      ? '，还欠 ' + _ovMoney(older.debtCny) : '') +
    '；赶信誉一共做过 ' + older.boostCount + ' 回、花了 ' +
    _ovMoney(older.boostTotalCny) + '，其中收进累计 ' +
    older.archiveCount + ' 轮。逐家店名没再留，只剩合起来的' +
    '关键数。';
}
/* 合起来留底那一本眼下什么样（只读现算）：一共几家、
 * 逐家一行还留着几家、再早只剩合计数几家，关键数合
 * 起来多少，口碑暂无/已修正各几家。没有返回 null。 */
function _ovStoreHistorySummaryView(raw) {
  var s = _ovStoreHistorySummaryNorm(raw);
  if (!s) return null;
  var older = s.older;
  var totals = { days: older.totals.days,
    revenueCny: older.totals.revenueCny,
    costCny: older.totals.costCny, netCny: older.totals.netCny,
    cashDeltaCny: older.totals.cashDeltaCny };
  var agg = { totalsUnknownCount: older.totalsUnknownCount,
    debtCny: older.debtCny, receivableCny: older.receivableCny,
    boostTotalCny: older.boostTotalCny,
    boostCount: older.boostCount,
    episodeCount: older.episodeCount,
    archiveCount: older.archiveCount,
    archiveTotalCny: older.archiveTotalCny,
    archiveAdvancedDays: older.archiveAdvancedDays,
    archiveBoostCount: older.archiveBoostCount,
    earliestOpenedDay: older.earliestOpenedDay,
    latestClosedDay: older.latestClosedDay,
    unknownClosedDayCount: older.unknownClosedDayCount,
    standingUnknownCount: older.standingUnknownCount,
    standingCorrectedCount: older.standingCorrectedCount,
    standingNoneCount: older.standingNoneCount };
  var entries = s.entries.map(function (entry) {
    var t = entry.totals || {};
    var unknown = false;
    ['days', 'revenueCny', 'costCny', 'netCny', 'cashDeltaCny']
      .forEach(function (k) {
        if (_ovNum(t[k]) == null) unknown = true;
        else totals[k] += Math.round(t[k]);
      });
    if (unknown) agg.totalsUnknownCount += 1;
    agg.debtCny += Math.max(0, _ovNum(entry.debtCny) || 0);
    agg.receivableCny +=
      Math.max(0, _ovNum(entry.receivableCny) || 0);
    agg.boostTotalCny += entry.boostTotalCny || 0;
    agg.boostCount += entry.boostCount || 0;
    agg.episodeCount += entry.episodeCount || 0;
    agg.archiveCount += entry.archiveCount || 0;
    agg.archiveTotalCny += entry.archiveTotalCny || 0;
    agg.archiveAdvancedDays += entry.archiveAdvancedDays || 0;
    agg.archiveBoostCount += entry.archiveBoostCount || 0;
    if (entry.openedDay != null &&
        (agg.earliestOpenedDay == null ||
         entry.openedDay < agg.earliestOpenedDay)) {
      agg.earliestOpenedDay = entry.openedDay;
    }
    if (entry.closedDay != null) {
      if (agg.latestClosedDay == null ||
          entry.closedDay > agg.latestClosedDay) {
        agg.latestClosedDay = entry.closedDay;
      }
    } else agg.unknownClosedDayCount += 1;
    if (entry.standingStatus === 'unknown') {
      agg.standingUnknownCount += 1;
    } else if (entry.standingStatus === 'corrected') {
      agg.standingCorrectedCount += 1;
    } else if (entry.standingStatus === 'none') {
      agg.standingNoneCount += 1;
    }
    var copy = {};
    Object.keys(entry).forEach(function (k) { copy[k] = entry[k]; });
    copy.standingText = _ovStandingStatusText(
      entry.standingStatus, entry.standingScore);
    copy.text = _ovStoreHistorySummaryEntryText(entry);
    return copy;
  });
  var count = older.count + entries.length;
  var view = { count: count, entryCount: entries.length,
    olderCount: older.count, entries: entries, older: older,
    totals: totals,
    text: '更早关了的 ' + count + ' 家店，整家账没再逐家留着，' +
      '已经合起来留底' +
      (entries.length
        ? '：最近的 ' + entries.length +
          ' 家逐家留了店名、市场、关店日子和关键数'
        : '') +
      (older.count
        ? (entries.length ? '；' : '：') + '再早的 ' +
          older.count + ' 家逐家店名没再留，只剩合起来的关键数'
        : '') + '。' };
  Object.keys(agg).forEach(function (k) { view[k] = agg[k]; });
  return view;
}
/* 整家留档超了上限，把最早留档的合起来留底（读档自愈
 * 与重新筹备时调）；没超上限只把留底那一本收好，空的
 * 不落键。返回留底那一本的样子，没有返回 null。 */
function _ovFoldStoreHistory(o) {
  if (!o || !Array.isArray(o.storeHistory)) return null;
  var summary = _ovStoreHistorySummaryNorm(o.storeHistorySummary);
  var cap = _ovStoreHistoryCap();
  if (o.storeHistory.length <= cap) {
    if (summary) o.storeHistorySummary = summary;
    else delete o.storeHistorySummary;
    return summary
      ? _ovStoreHistorySummaryView(summary) : null;
  }
  if (!summary) {
    summary = { entries: [],
      older: _ovStoreHistorySummaryOlderBlank() };
  }
  var entryCap = _ovStoreHistorySummaryEntryCap();
  while (o.storeHistory.length > cap) {
    var hs = o.storeHistory.shift();
    _ovHealHistoryStanding(hs);
    summary.entries.push(_ovStoreHistorySummaryEntry(hs));
    while (summary.entries.length > entryCap) {
      summary.older = _ovStoreHistorySummaryOlderAdd(
        summary.older, summary.entries.shift());
    }
  }
  o.storeHistorySummary = summary;
  return _ovStoreHistorySummaryView(summary);
}
/* 早先关了的一共几家：整家留档的加上合起来留底的，店
 * 号接着这个数往下数，不重号。 */
function _ovStoreHistoryTotalCount(o) {
  var summary = o
    ? _ovStoreHistorySummaryNorm(o.storeHistorySummary) : null;
  return (o && Array.isArray(o.storeHistory)
      ? o.storeHistory.length : 0) +
    (summary ? summary.entries.length + summary.older.count : 0);
}

/* ---- 海外归档明细存成一份文件带走（v2.71，v2.72、v2.73 扩围） ----
 * 按店抄：店卡本来就是一家店一张卡、归档也是一家店
 * 一本账，抄哪家就只抄哪家；v2.72 另可把现有几家店
 * 合起来抄一份，v2.73 起早先关了留档的那几家也合
 * 进来，逐家分段、带店名与市场，数走单店同一支对
 * 平，空店与还没开业的也逐家列明，不混账。单店抄
 * 按店号也能抄到早先留档的那家，只读不改记录。
 * 抄的内容只读归档里已经记下的数，与店卡归档那段
 * 话同一口径对平：记下日子的最近几轮逐轮列（起止
 * 日子、走完/作罢/没走完、花费、提前天数、来客对
 * 照），更早合起来的一段与早先没记下日子的几轮各
 * 列一行，末尾再列收进累计的全部轮次总数。旧档当
 * 时没记下的（旧条目只有起止三格、总区间没记下花
 * 费、走完没记下开始时的样子）标暂无，不拿总数往
 * 回推。还没收进累计的店抄出来只有表头、明说空着。
 * 表格的逗号/引号/换行都包好，存成文件时打头带个
 * 记号，表格软件打开时中文不乱；文件名带上今天的
 * 日子。抄与存都不花钱、不改记录、不落新键；存不
 * 了文件明说，请整段复制留底。纯的那几支只算内容
 * 与文件名，谁都能测；真存的那支才碰存文件的本事。 */
function _ovCsvCell(text) {
  var s = String(text == null ? '' : text);
  /* 文字格以 = + - @ | % 打头时加个记号，表格软件打开只当
   * 文字看、不当公式算；前导空白/全角空格/BOM 后跟公式符
   * 同样防（表格软件会先剥空白再认公式）；数字本身照旧。
   * v3.41 B 组补：零宽/控制字符打头、全角公式符（＝＋－＠）
   * 打头同样加记号，剥掉不可见字符后认公式的软件也挡住。 */
  if (typeof text === 'string' &&
      /^[\s\u3000\ufeff\u200b-\u200d\u2060\u0000-\u001f\u007f]*[=+\-@|%＝＋－＠]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
/* v2.81 导出文件名里的店名清洗：路径分隔符与非法字符换成 -、
 * 去掉打头点号、截到 48 字，超长/带 ../ 的 label 不进文件名。 */
function _ovSafeFileLabel(label) {
  var s = String(label == null ? '' : label)
    .replace(/[\/\\:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/^\.+/, '').trim();
  return s.length > 48 ? s.slice(0, 48) : s;
}
function _ovArchiveStatusText(completed, interrupted, unfinished) {
  var parts = [];
  if (completed) parts.push('走完 ' + completed + ' 轮');
  if (interrupted) parts.push('作罢 ' + interrupted + ' 轮');
  if (unfinished) parts.push('没走完 ' + unfinished + ' 轮');
  return parts.length ? parts.join('、') : '暂无';
}
/* 来客对照六格：恢复多少天、平均约少几成、少丢多少
 * 天的平常来客，不做活动那边同样三格。没记下对照
 * 的整排标暂无。 */
function _ovArchiveComparisonCells(cmp) {
  if (!cmp) return ['暂无', '暂无', '暂无', '暂无', '暂无', '暂无'];
  return [cmp.actualDays, cmp.actualShortfallPct,
    cmp.actualGuestDaysLost, cmp.counterfactualDays,
    cmp.counterfactualShortfallPct,
    cmp.counterfactualGuestDaysLost];
}
/* 对照的说明：几轮记下了、各轮约少几成的最低最高、
 * 少丢了多少天的平常来客，没记下的几轮标暂无。 */
function _ovArchiveComparisonNote(cmp, unknownCompleted,
    interrupted, unfinished) {
  var text = '';
  if (cmp) {
    var rangeText = function (min, max, lead) {
      if (cmp.count <= 1 || min == null || max == null) return '';
      return lead + (min === max ? '每一轮都是约少 ' + min + '%'
        : '各轮约少 ' + min + '% 到 ' + max + '%');
    };
    text += '有 ' + cmp.count + ' 轮记下了来客对照' +
      rangeText(cmp.actualShortfallPctMin,
        cmp.actualShortfallPctMax, '，') +
      rangeText(cmp.counterfactualShortfallPctMin,
        cmp.counterfactualShortfallPctMax,
        '；要是不做活动，') +
      (cmp.savedGuestDays > 0
        ? '，相当于一共少丢了约 ' + cmp.savedGuestDays +
          ' 天的平常来客。'
        : cmp.savedGuestDays < 0
          ? '，相当于一共多丢了约 ' + (-cmp.savedGuestDays) +
            ' 天的平常来客。'
          : '，相当于少丢的天数正好抵平。');
  }
  if (unknownCompleted) {
    text += (cmp ? '另有 ' : '走完的 ') + unknownCompleted +
      ' 轮当时没记下开始时的样子，来客对照暂无。';
  }
  var noCmpParts = [];
  if (interrupted) noCmpParts.push('作罢的 ' + interrupted + ' 轮');
  if (unfinished) noCmpParts.push('没走完的 ' + unfinished + ' 轮');
  if (noCmpParts.length) {
    text += noCmpParts.join('和') + '来客对照暂无。';
  }
  if (!text) text = '来客对照暂无。';
  return text;
}
function _ovStoreArchiveExportData(store) {
  var label = store ? _ovStoreLabel(store) : null;
  var archive = store
    ? _ovReputationBoostState(store).episodeArchive
    : _ovEpisodeArchiveNorm(null);
  var view = _ovEpisodeArchiveView(archive);
  var header = ['店', '段', '第几轮', '开始日子', '结束日子',
    '原定回到平常日子', '这一轮怎么样', '花费（元）', '提前天数',
    '恢复一共多少天', '来客平均约少（%）',
    '少丢了多少天的平常来客', '要是不做活动一共要等多少天',
    '要是不做活动来客平均约少（%）',
    '要是不做活动会少丢多少天的平常来客', '说明'];
  var data = { label: label, count: archive.count, view: view,
    header: header, rows: [], textLines: [] };
  if (!view) return data;
  var ranges = Array.isArray(archive.ranges) ? archive.ranges : [];
  ranges.forEach(function (r, i) {
    var status = r[2] === 1 ? '作罢' : r[2] === 2 ? '没走完' : '走完';
    /* 逐轮留下的都是最近归档的那几轮，轮次接着全部
     * 归档轮数往回数，与店卡往轮编号同一口径。 */
    var roundNo = archive.count - ranges.length + i + 1;
    var known = r.length >= 11;
    var cmp = (known && r[5] >= 0) ? {
      count: 1, actualDays: r[5], counterfactualDays: r[6],
      actualGuestDaysLost: r[7] / 100,
      counterfactualGuestDaysLost: r[8] / 100,
      savedGuestDays: (r[8] - r[7]) / 100,
      actualShortfallPct: r[9] / 10,
      counterfactualShortfallPct: r[10] / 10,
      actualShortfallPctMin: null, actualShortfallPctMax: null,
      counterfactualShortfallPctMin: null,
      counterfactualShortfallPctMax: null } : null;
    var note = !known
      ? '这一轮当时只记下起止日子，花费、提前天数与来客对照暂无。'
      : cmp ? ''
      : status === '走完'
        ? '这一轮走完了，可当时没记下开始时的样子，来客对照暂无。'
        : status + '的这一轮来客对照暂无。';
    data.rows.push([label, '逐轮', roundNo, _ovDateTxt(r[0]),
      status === '没走完' ? '暂无' : _ovDateTxt(r[1]),
      status === '没走完' ? _ovDateTxt(r[1]) : '',
      status, known ? r[3] : '暂无', known ? r[4] : '暂无']
      .concat(_ovArchiveComparisonCells(cmp), [note]));
    data.textLines.push('第 ' + roundNo + ' 轮：' + _ovDateTxt(r[0]) + '开始，' + (status === '走完'
        ? _ovDateTxt(r[1]) + '走完'
        : status === '作罢' ? _ovDateTxt(r[1]) + '作罢'
        : '没走完（原定' + _ovDateTxt(r[1]) + '回到平常，结束日子暂无）') +
      (known ? '，花了 ' + _ovMoney(r[3]) + '，完全恢复提前了 ' +
          r[4] + ' 天'
        : '，花费与提前天数暂无') +
      (cmp ? '；恢复一共 ' + cmp.actualDays +
          ' 天，来客平均约少 ' + cmp.actualShortfallPct +
          '%，少丢了约 ' + cmp.actualGuestDaysLost +
          ' 天的平常来客；要是不做活动一共要等 ' +
          cmp.counterfactualDays + ' 天，来客平均约少 ' +
          cmp.counterfactualShortfallPct + '%，会少丢约 ' +
          cmp.counterfactualGuestDaysLost + ' 天的平常来客。'
        : '；来客对照暂无。'));
  });
  if (view.olderRange) {
    var or = view.olderRange;
    var orNote = or.detailKnown
      ? _ovArchiveComparisonNote(or.comparison,
          or.comparison ? or.comparison.unknownCompletedCount
            : (or.completedCount || 0),
          or.interruptedCount || 0, or.unfinishedCount || 0)
      : '这一段一共花了多少、提前了多少天、来客对照怎么样，' +
        '当时没记下，暂无，不拿收进累计的全部轮次往回推。';
    data.rows.push([label, '更早合起来的一段',
      '共 ' + or.count + ' 轮',
      or.earliestStartDay != null
        ? _ovDateTxt(or.earliestStartDay) : '暂无',
      or.latestEndDay != null
        ? _ovDateTxt(or.latestEndDay) : '暂无', '',
      or.detailKnown ? _ovArchiveStatusText(or.completedCount,
        or.interruptedCount, or.unfinishedCount) : '暂无',
      or.detailKnown ? or.totalCny : '暂无',
      or.detailKnown ? or.advancedDays : '暂无']
      .concat(_ovArchiveComparisonCells(
        or.detailKnown ? or.comparison : null), [orNote]));
    data.textLines.push(or.text);
  }
  if (view.unknownRangeCount) {
    data.rows.push([label, '早先没记下日子的',
      '共 ' + view.unknownRangeCount + ' 轮', '暂无', '暂无', '',
      '暂无', '暂无', '暂无']
      .concat(_ovArchiveComparisonCells(null),
        ['当时没记下起止日子，暂无，不拿现在的样子往回推。']));
    data.textLines.push('另有 ' + view.unknownRangeCount +
      ' 轮是早先收进来的，当时没记下起止日子，暂无，' +
      '不拿现在的样子往回推。');
  }
  var totalNote = '一共做了 ' + view.boostCount + ' 回。' +
    (view.unknownRangeCount && view.latestKnownEndDay != null
      ? '记下日子的几轮最晚' + _ovDateTxt(view.latestKnownEndDay) + '结束，全部轮次最晚哪天结束暂无。' : '') +
    _ovArchiveComparisonNote(view.comparison,
      view.comparisonUnknownCompletedCount,
      view.interruptedCount, view.unfinishedCount);
  data.rows.push([label, '收进累计的全部轮次',
    view.count ? '共 ' + view.count + ' 轮' : '暂无',
    view.earliestStartDay != null
      ? _ovDateTxt(view.earliestStartDay) : '暂无',
    view.latestEndDay != null
      ? _ovDateTxt(view.latestEndDay) : '暂无', '',
    _ovArchiveStatusText(view.completedCount,
      view.interruptedCount, view.unfinishedCount),
    view.totalCny, view.advancedDays]
    .concat(_ovArchiveComparisonCells(view.comparison),
      [totalNote]));
  data.textLines.push('全部合起来：' +
    (view.count ? '共 ' + view.count + ' 轮，' : '') +
    '一共做了 ' + view.boostCount + ' 回、一共花了 ' +
    _ovMoney(view.totalCny) + '，完全恢复一共提前了 ' +
    view.advancedDays + ' 天' +
    (view.completedCount || view.interruptedCount ||
        view.unfinishedCount
      ? '，其中' + _ovArchiveStatusText(view.completedCount,
          view.interruptedCount, view.unfinishedCount) : '') +
    '。' + _ovArchiveComparisonNote(view.comparison,
      view.comparisonUnknownCompletedCount,
      view.interruptedCount, view.unfinishedCount));
  return data;
}
/* 合起来留底的那一家抄成一行（v2.75）：收进累计几轮、
 * 花了多少、提前多少天照留底的关键数列，逐轮起止日
 * 子没再逐家留、标暂无，说明里把店名、市场、关店日
 * 子与关键数念清。单店与合并走同一支，逐行对平。 */
function _ovSummaryEntryExportData(entry) {
  var header = _ovStoreArchiveExportData(null).header;
  var note = _ovStoreHistorySummaryEntryText(entry);
  return { label: entry.label, count: entry.archiveCount,
    view: { summary: true }, header: header, summary: true,
    standingStatus: entry.standingStatus,
    standingScore: entry.standingScore,
    standingText: _ovStandingStatusText(entry.standingStatus,
      entry.standingScore),
    rows: [[entry.label, '更早合起来留底',
      entry.archiveCount ? '共 ' + entry.archiveCount + ' 轮'
        : '暂无',
      '暂无', '暂无', '', '已经关店', entry.archiveTotalCny,
      entry.archiveAdvancedDays]
      .concat(_ovArchiveComparisonCells(null), [note])],
    textLines: [note] };
}
function _ovSummaryOlderExportData(older) {
  var header = _ovStoreArchiveExportData(null).header;
  var label = '更早关了的 ' + older.count + ' 家店';
  var note = _ovStoreHistorySummaryOlderText(older);
  return { label: label, count: older.archiveCount,
    view: { summary: true }, header: header, summary: true,
    standingStatus: older.standingUnknownCount ? 'unknown'
      : older.standingCorrectedCount ? 'corrected' : 'none',
    standingScore: null,
    standingText: (older.standingUnknownCount ||
        older.standingCorrectedCount)
      ? '这几家里本地口碑分暂无的 ' +
        older.standingUnknownCount + ' 家、已修正的 ' +
        older.standingCorrectedCount + ' 家。' : '',
    rows: [[label, '更早合起来留底',
      older.archiveCount ? '共 ' + older.archiveCount + ' 轮'
        : '暂无',
      '暂无', '暂无', '', '已经关店', older.archiveTotalCny,
      older.archiveAdvancedDays]
      .concat(_ovArchiveComparisonCells(null), [note])],
    textLines: [note] };
}
/* 把这家店收进累计的明细抄成一份可以整段复制的内
 * 容：表格的逐行列清，文字的逐句念清。还没收进累
 * 计时表格只有表头、文字明说空着。只读，不落键。 */
function overseasStoreArchiveExport(storeId, format) {
  var fmt = format == null ? 'csv' : String(format);
  if (fmt !== 'csv' && fmt !== 'text') {
    return { ok: false,
      reason: '导出要说清抄成表格还是文字，眼下这两种都能抄，记录本身不动。' };
  }
  var o = _ovPeek();
  var store = null;
  var historyStore = false;
  var summaryEntry = null;
  if (storeId) {
    store = o ? _ovFindStore(o, storeId) : null;
    if (!store && o && Array.isArray(o.storeHistory)) {
      /* 早先关了留档的那家也照单店口径抄（v2.73）：
       * 只在抄归档明细时认它，关店、暂停那些事仍只认
       * 现有几家店，不拿留档的店再动。 */
      for (var hi = 0; hi < o.storeHistory.length; hi++) {
        var hs = o.storeHistory[hi];
        if (hs && typeof hs === 'object' && !Array.isArray(hs) &&
            hs.id === storeId) {
          store = hs; historyStore = true; break;
        }
      }
    }
    if (!store && o) {
      /* 整家账已经合起来留底的那家（v2.75）：按店号抄
       * 到留底的那一行，关键数都在，逐轮日子明说没再
       * 逐家留。 */
      var summaryView = _ovStoreHistorySummaryView(
        o.storeHistorySummary);
      if (summaryView) {
        for (var si = 0; si < summaryView.entries.length; si++) {
          if (summaryView.entries[si].id === storeId) {
            summaryEntry = summaryView.entries[si]; break;
          }
        }
      }
    }
    if (!store && !summaryEntry) {
      return { ok: false,
        reason: '没找到这家海外店，这份归档明细先不抄，记录本身不动。' };
    }
  } else {
    store = o ? _ovFindStore(o, null) : null;
  }
  var data = summaryEntry
    ? _ovSummaryEntryExportData(summaryEntry)
    : _ovStoreArchiveExportData(store);
  /* 历史店本地口碑分对不上的，抄的时候一并标注暂无/
   * 已修正（v2.75），不崩、不编精确数。 */
  var standing = summaryEntry
    ? { status: data.standingStatus, score: data.standingScore,
        text: data.standingText }
    : historyStore ? _ovHistoryStandingView(store) : null;
  var standingIssue = !!(standing &&
    (standing.status === 'unknown' ||
     standing.status === 'corrected'));
  var content;
  if (fmt === 'csv') {
    var lines = [data.header.map(_ovCsvCell).join(',')];
    data.rows.forEach(function (row) {
      lines.push(row.map(_ovCsvCell).join(','));
    });
    content = lines.join('\n');
  } else {
    var rows = [(data.label ? data.label : '海外店') +
      '赶信誉收进累计的明细' +
      (data.view
        ? (data.count ? '（共 ' + data.count + ' 轮）'
          : '（更早的账已经收进累计里）')
        : '')];
    if (!data.view) {
      rows.push(store
        ? '这家店还没有收进累计的赶信誉轮次，这份是空的。'
        : '眼下还没有海外店，这份是空的。');
    }
    content = rows.concat(data.textLines,
      standingIssue && !summaryEntry ? [standing.text] : [])
      .join('\n');
  }
  return {
    ok: true, format: fmt,
    storeId: summaryEntry ? summaryEntry.id
      : store ? store.id : null,
    storeLabel: data.label,
    count: data.count, rowCount: data.rows.length,
    summary: !!summaryEntry, history: historyStore,
    standingStatus: standing ? standing.status : null,
    standingScore: standing ? standing.score : null,
    standingText: standing ? standing.text : '',
    content: content,
    filename: (_ovSafeFileLabel(data.label) ? _ovSafeFileLabel(data.label) + '-' : '') +
      '赶信誉归档明细' + (fmt === 'csv' ? '.csv' : '.txt'),
    note: (summaryEntry
      ? '抄好了：' + data.label + '整家账已经合起来留底，' +
        '这一行关键数都在里面' +
        (data.count
          ? '，收进累计的 ' + data.count + ' 轮也算在里面'
          : '') +
        '，逐轮日子没再逐家留。整段复制就能留底。' +
        '抄这份不花钱，记录本身不动。'
      : data.view
      ? '抄好了：' + data.label + '收进累计的' +
        (data.count ? ' ' + data.count + ' 轮' : '账') +
        '都在里面，整段复制就能留底。抄这份不花钱，记录本身不动。'
      : (store
          ? '这家店还没有收进累计的赶信誉轮次，这份' +
            (fmt === 'csv' ? '只有表头' : '是空的') + '。'
          : '眼下还没有海外店，这份' +
            (fmt === 'csv' ? '只有表头' : '是空的') + '。') +
        '抄这份不花钱，记录本身不动。') +
      (standingIssue && !summaryEntry ? standing.text : ''),
  };
}
/* 店卡上眼下摆不摆抄好的那一份、摆哪家哪一种：只换
 * 这一页的看法，不进存档、不动账。 */
var _ovArchiveExportShown = null;
function overseasShowStoreArchiveExport(storeId, format) {
  if (format == null || format === '' || format === 'hide') {
    _ovArchiveExportShown = null;
    return { ok: true, format: null,
      note: '抄好的那一份收起来了，记录照旧留着。' };
  }
  var exp = overseasStoreArchiveExport(storeId, format);
  if (!exp.ok) return exp;
  _ovArchiveExportShown = { storeId: exp.storeId, format: exp.format };
  _ovStoresArchiveExportShown = null;
  _ovArchiveCheckShown = null;
  return exp;
}
/* 归档核对（v2.76）：逐轮留着的最近至多 48 轮、更早合
 * 起来的一段、早先没记下日子的几轮，三段与收进累计的
 * 全部轮次总数逐项对一遍，导出明细的行数一并对平。只
 * 读已经记下的数现算，不花钱、记录本身不动、不落新键；
 * 没记下的那截标暂无、对不全明说对不全，不拿总数往回
 * 推；真对不上的标出来。找店口径与单店导出一致：现有
 * 几家、早先关了留档的、整家合起来留底的都认。 */
function _ovArchiveCheckLookup(storeId) {
  var o = _ovPeek();
  var store = null, historyStore = false, summaryEntry = null;
  if (storeId) {
    store = o ? _ovFindStore(o, storeId) : null;
    if (!store && o && Array.isArray(o.storeHistory)) {
      for (var hi = 0; hi < o.storeHistory.length; hi++) {
        var hs = o.storeHistory[hi];
        if (hs && typeof hs === 'object' && !Array.isArray(hs) &&
            hs.id === storeId) {
          store = hs; historyStore = true; break;
        }
      }
    }
    if (!store && o) {
      var summaryView = _ovStoreHistorySummaryView(
        o.storeHistorySummary);
      if (summaryView) {
        for (var si = 0; si < summaryView.entries.length; si++) {
          if (summaryView.entries[si].id === storeId) {
            summaryEntry = summaryView.entries[si]; break;
          }
        }
      }
    }
  } else {
    store = o ? _ovFindStore(o, null) : null;
  }
  return { store: store, historyStore: historyStore,
    summaryEntry: summaryEntry };
}
function overseasStoreArchiveCheck(storeId) {
  var found = _ovArchiveCheckLookup(storeId);
  if (storeId && !found.store && !found.summaryEntry) {
    return { ok: false,
      reason: '没找到这家海外店，这份归档先不核对，记录本身不动。' };
  }
  var exp = overseasStoreArchiveExport(storeId, 'csv');
  var exportRowCount = exp && exp.ok ? exp.rowCount : null;
  var rows = [];
  var pushRow = function (key, label, status, text) {
    rows.push({ key: key, label: label, status: status, text: text });
  };
  var finish = function (label, count, rangeCount, olderCount,
      unknownCount) {
    var mismatchCount = rows.filter(function (r) {
      return r.status === 'mismatch'; }).length;
    var unknownCheckCount = rows.filter(function (r) {
      return r.status === 'unknown'; }).length;
    var balanced = mismatchCount === 0;
    var complete = balanced && unknownCheckCount === 0;
    var conclusion = !balanced
      ? '有对不上的地方，上面标出来了；核对只看不动，记录本身没改。'
      : complete
        ? '全对平了。核对不花钱，记录本身不动。'
        : '能核对的都对平了，没记下的几处暂无，不拿总数往回推。' +
          '核对不花钱，记录本身不动。';
    return { ok: true,
      storeId: found.summaryEntry ? found.summaryEntry.id
        : found.store ? found.store.id : null,
      storeLabel: label, count: count, rangeCount: rangeCount,
      olderRangeCount: olderCount, unknownRangeCount: unknownCount,
      summary: !!found.summaryEntry, history: found.historyStore,
      balanced: balanced, complete: complete,
      mismatchCount: mismatchCount,
      unknownCheckCount: unknownCheckCount,
      exportRowCount: exportRowCount, rows: rows,
      text: (label ? label : '海外店') + '归档核对：' +
        rows.map(function (r) { return r.text; }).join('') +
        conclusion,
      note: conclusion };
  };
  if (found.summaryEntry) {
    var entry = found.summaryEntry;
    pushRow('segments', '逐轮与更早一段', 'unknown',
      '这家店整家账已经合起来留底，逐轮日子没再逐家留，暂无；' +
      '留底的关键数是收进累计 ' + entry.archiveCount + ' 轮、一共花了 ' +
      _ovMoney(entry.archiveTotalCny) + '、完全恢复一共提前了 ' +
      entry.archiveAdvancedDays + ' 天，这几项没法再逐轮对。');
    pushRow('exportRows', '导出明细行数',
      exportRowCount === 1 ? 'balanced' : 'mismatch',
      '导出明细就是留底的这一行，共 ' + exportRowCount + ' 行，' +
      (exportRowCount === 1 ? '对平了。' : '与应有的 1 行对不上。'));
    return finish(entry.label, entry.archiveCount, 0, 0, 0);
  }
  var store = found.store;
  var label = store ? _ovStoreLabel(store) : null;
  var archive = store
    ? _ovReputationBoostState(store).episodeArchive
    : _ovEpisodeArchiveNorm(null);
  var view = _ovEpisodeArchiveView(archive);
  if (!view) {
    pushRow('count', '轮数', 'balanced', store
      ? '这家店还没有收进累计的赶信誉轮次，合起来 0 轮，对平了。'
      : '眼下还没有海外店，收进累计 0 轮，对平了。');
    pushRow('exportRows', '导出明细行数',
      exportRowCount === 0 ? 'balanced' : 'mismatch',
      '导出明细只有表头、共 ' + exportRowCount + ' 行，' +
      (exportRowCount === 0 ? '对平了。' : '与应有的 0 行对不上。'));
    return finish(label, 0, 0, 0, 0);
  }
  var ranges = Array.isArray(archive.ranges) ? archive.ranges : [];
  var olderCount = view.olderRangeCount || 0;
  var unknownCount = view.unknownRangeCount || 0;
  var olderKnown = !!(view.olderRange &&
    view.olderRange.detailKnown);
  var rangeKnownDetail = 0, rangeTotalCny = 0,
    rangeAdvancedDays = 0, rangeComparisonCount = 0;
  var rangeStatus = { completed: 0, interrupted: 0, unfinished: 0 };
  ranges.forEach(function (r) {
    if (r[2] === 1) rangeStatus.interrupted += 1;
    else if (r[2] === 2) rangeStatus.unfinished += 1;
    else rangeStatus.completed += 1;
    if (r.length >= 11) {
      rangeKnownDetail += 1;
      rangeTotalCny += r[3];
      rangeAdvancedDays += r[4];
      if (r[5] >= 0) rangeComparisonCount += 1;
    }
  });
  var detailComplete = unknownCount === 0 &&
    rangeKnownDetail === ranges.length &&
    (!olderCount || olderKnown);
  var olderDetail = olderKnown ? archive.olderDetail : null;
  /* 轮数：三段合起来对全部轮次，逐轮至多留 48 轮 */
  var segmentCount = ranges.length + olderCount + unknownCount;
  var countParts = ['逐轮留着最近 ' + ranges.length + ' 轮'];
  if (olderCount) {
    countParts.push('更早合起来 ' + olderCount + ' 轮');
  }
  if (unknownCount) {
    countParts.push('早先没记下日子的 ' + unknownCount + ' 轮');
  }
  pushRow('count', '轮数',
    segmentCount === archive.count ? 'balanced' : 'mismatch',
    '轮数：' + countParts.join('、') + '，合起来 ' + segmentCount +
    ' 轮，收进累计一共 ' + archive.count + ' 轮，' +
    (segmentCount === archive.count ? '对平了。' : '对不上。'));
  /* 走完/作罢/没走完：明细记全了才逐项对，没记下暂无 */
  if (detailComplete) {
    var segCompleted = rangeStatus.completed +
      (olderDetail ? olderDetail.completedCount : 0);
    var segInterrupted = rangeStatus.interrupted +
      (olderDetail ? olderDetail.interruptedCount : 0);
    var segUnfinished = rangeStatus.unfinished +
      (olderDetail ? olderDetail.unfinishedCount : 0);
    var statusOk = segCompleted === archive.completedCount &&
      segInterrupted === archive.interruptedCount &&
      segUnfinished === archive.unfinishedCount;
    pushRow('statusCounts', '走完作罢没走完',
      statusOk ? 'balanced' : 'mismatch',
      '走完/作罢/没走完：几段合起来' +
      _ovArchiveStatusText(segCompleted, segInterrupted,
        segUnfinished) + '，收进累计一共' +
      _ovArchiveStatusText(archive.completedCount,
        archive.interruptedCount, archive.unfinishedCount) + '，' +
      (statusOk ? '对平了。' : '对不上。'));
  } else {
    pushRow('statusCounts', '走完作罢没走完', 'unknown',
      '走完/作罢/没走完：没记下明细的那截暂无，这一项对不全，' +
      '不拿总数往回推。');
  }
  /* 花费与提前天数：同上，记全了才对，没记下暂无 */
  var knownTotalCny = rangeTotalCny +
    (olderDetail ? olderDetail.totalCny : 0);
  var knownAdvancedDays = rangeAdvancedDays +
    (olderDetail ? olderDetail.advancedDays : 0);
  if (detailComplete) {
    pushRow('totalCny', '花费',
      knownTotalCny === archive.totalCny ? 'balanced' : 'mismatch',
      '花费：几段合起来 ' + _ovMoney(knownTotalCny) +
      '，收进累计一共 ' + _ovMoney(archive.totalCny) + '，' +
      (knownTotalCny === archive.totalCny ? '对平了。' : '对不上。'));
    pushRow('advancedDays', '提前天数',
      knownAdvancedDays === archive.advancedDays
        ? 'balanced' : 'mismatch',
      '提前天数：几段合起来 ' + knownAdvancedDays +
      ' 天，收进累计一共 ' + archive.advancedDays + ' 天，' +
      (knownAdvancedDays === archive.advancedDays
        ? '对平了。' : '对不上。'));
  } else {
    pushRow('totalCny', '花费', 'unknown',
      '花费：记下明细的几段合起来 ' + _ovMoney(knownTotalCny) +
      '，收进累计一共 ' + _ovMoney(archive.totalCny) +
      '，中间没记下的那截暂无，不拿总数往回推，这一项对不全。');
    pushRow('advancedDays', '提前天数', 'unknown',
      '提前天数：记下明细的几段合起来 ' + knownAdvancedDays +
      ' 天，收进累计一共 ' + archive.advancedDays +
      ' 天，中间没记下的那截暂无，不拿总数往回推，这一项对不全。');
  }
  /* 记下来客对照的轮数 */
  var knownComparisonCount = rangeComparisonCount +
    (olderDetail ? olderDetail.comparisonCount : 0);
  if (detailComplete) {
    pushRow('comparisonCount', '来客对照轮数',
      knownComparisonCount === archive.comparisonCount
        ? 'balanced' : 'mismatch',
      '来客对照：几段合起来有 ' + knownComparisonCount +
      ' 轮记下了，收进累计一共 ' + archive.comparisonCount +
      ' 轮记下了，' +
      (knownComparisonCount === archive.comparisonCount
        ? '对平了。' : '对不上。'));
  } else {
    pushRow('comparisonCount', '来客对照轮数', 'unknown',
      '来客对照：没记下明细的那截暂无，这一项对不全，' +
      '不拿总数往回推。');
  }
  /* 导出明细行数：逐轮逐行、更早一段一行、没记下日子
   * 的一行、全部轮次总数一行，与抄出来的行数对平 */
  var expectedRows = ranges.length + (olderCount ? 1 : 0) +
    (unknownCount ? 1 : 0) + 1;
  pushRow('exportRows', '导出明细行数',
    exportRowCount === expectedRows ? 'balanced' : 'mismatch',
    '导出明细行数：逐轮 ' + ranges.length + ' 行' +
    (olderCount ? '、更早合起来的一段 1 行' : '') +
    (unknownCount ? '、早先没记下日子的 1 行' : '') +
    '、全部轮次总数 1 行，应有 ' + expectedRows + ' 行，' +
    '抄出来共 ' + exportRowCount + ' 行，' +
    (exportRowCount === expectedRows ? '对平了。' : '对不上。'));
  return finish(label, archive.count, ranges.length, olderCount,
    unknownCount);
}
/* 店卡上眼下摆不摆核对结果、摆哪家：只换这一页的看法，
 * 不进存档、不动账。 */
var _ovArchiveCheckShown = null;
function overseasShowStoreArchiveCheck(storeId, action) {
  if (action == null || action === '' || action === 'hide') {
    _ovArchiveCheckShown = null;
    return { ok: true, format: null,
      note: '核对结果收起来了，记录照旧留着。' };
  }
  var check = overseasStoreArchiveCheck(storeId);
  if (!check.ok) return check;
  _ovArchiveCheckShown = { storeId: check.storeId };
  _ovArchiveExportShown = null;
  _ovStoresArchiveExportShown = null;
  return check;
}
function _ovArchiveFileDate(dateStr) {
  if (typeof dateStr === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  try {
    if (typeof gameDate === 'function') {
      var dt = gameDate(_ovDay());
      if (dt && typeof dt.getFullYear === 'function') {
        var mm = String(dt.getMonth() + 1);
        var dd = String(dt.getDate());
        return dt.getFullYear() + '-' +
          (mm.length < 2 ? '0' + mm : mm) + '-' +
          (dd.length < 2 ? '0' + dd : dd);
      }
    }
  } catch (e) {}
  var now = new Date();
  var m2 = String(now.getMonth() + 1);
  var d2 = String(now.getDate());
  return now.getFullYear() + '-' +
    (m2.length < 2 ? '0' + m2 : m2) + '-' +
    (d2.length < 2 ? '0' + d2 : d2);
}
/* 存成一份文件的样子：抄内容走上面同一支导出，这里
 * 只管起名与防乱码的记号。 */
function overseasStoreArchiveDownloadFile(storeId, format, dateStr) {
  var exp = overseasStoreArchiveExport(storeId, format);
  if (!exp.ok) return exp;
  var isCsv = exp.format === 'csv';
  return {
    ok: true, format: exp.format,
    storeId: exp.storeId, storeLabel: exp.storeLabel,
    count: exp.count, rowCount: exp.rowCount,
    summary: !!exp.summary, history: !!exp.history,
    standingStatus: exp.standingStatus || null,
    standingScore: exp.standingScore != null
      ? exp.standingScore : null,
    standingText: exp.standingText || '',
    filename: (_ovSafeFileLabel(exp.storeLabel) ? _ovSafeFileLabel(exp.storeLabel) + '-' : '') +
      '赶信誉归档明细-' + _ovArchiveFileDate(dateStr) +
      (isCsv ? '.csv' : '.txt'),
    /* 表格文件打头带个记号，表格软件打开时中文不乱 */
    content: isCsv ? '\ufeff' + exp.content : exp.content,
    mimeType: isCsv ? 'text/csv;charset=utf-8'
      : 'text/plain;charset=utf-8',
    note: (exp.summary
      ? exp.storeLabel + '整家账已经合起来留底，' +
        '这一行关键数存成一份文件带走，逐轮日子没再逐家留；' +
        '存文件不花钱，记录本身不动。'
      : exp.rowCount
      ? exp.storeLabel + '收进累计的' +
        (exp.count ? ' ' + exp.count + ' 轮' : '账') +
        '存成一份文件带走；存文件不花钱，记录本身不动。'
      : (exp.storeId
          ? '这家店还没有收进累计的赶信誉轮次，这份文件'
          : '眼下还没有海外店，这份文件') +
        (isCsv ? '只有表头' : '是空的') +
        '；存文件不花钱，记录本身不动。') +
      ((exp.standingStatus === 'unknown' ||
        exp.standingStatus === 'corrected') && !exp.summary
        ? exp.standingText : ''),
  };
}
function _ovDownloadPick(opts, name) {
  if (opts && Object.prototype.hasOwnProperty.call(opts, name)) {
    return opts[name];
  }
  try {
    if (name === 'document' &&
        typeof document !== 'undefined') return document;
    if (name === 'Blob' && typeof Blob !== 'undefined') return Blob;
    if (name === 'URL' && typeof URL !== 'undefined') return URL;
    if (typeof window !== 'undefined' && window) return window[name];
  } catch (e) {}
  return null;
}
/* 真存成一份文件带走：单店与几家合起来共用这一支，
 * 存不了返回 false，由上头明说、请整段复制留底，
 * 不崩，记录本身不动。 */
function _ovTryDownloadFile(file, opts) {
  var url = null;
  var link = null;
  try {
    var doc = _ovDownloadPick(opts, 'document');
    var BlobCtor = _ovDownloadPick(opts, 'Blob');
    var urlApi = _ovDownloadPick(opts, 'URL');
    if (!doc || typeof doc.createElement !== 'function' ||
        typeof BlobCtor !== 'function' || !urlApi ||
        typeof urlApi.createObjectURL !== 'function') {
      return false;
    }
    url = urlApi.createObjectURL(
      new BlobCtor([file.content], { type: file.mimeType }));
    link = doc.createElement('a');
    link.href = url;
    link.download = file.filename;
    if (link.style) link.style.display = 'none';
    if (doc.body && typeof doc.body.appendChild === 'function') {
      doc.body.appendChild(link);
    }
    link.click();
    if (link.parentNode &&
        typeof link.parentNode.removeChild === 'function') {
      link.parentNode.removeChild(link);
    } else if (typeof link.remove === 'function') {
      link.remove();
    }
    link = null;
    if (typeof urlApi.revokeObjectURL === 'function') {
      var revoke = function () {
        try { urlApi.revokeObjectURL(url); } catch (e) {}
      };
      if (typeof setTimeout === 'function') setTimeout(revoke, 1000);
      else revoke();
    }
    return true;
  } catch (e) {
    try {
      if (link && link.parentNode &&
          typeof link.parentNode.removeChild === 'function') {
        link.parentNode.removeChild(link);
      }
    } catch (e2) {}
    return false;
  }
}
function overseasDownloadStoreArchive(storeId, format, opts) {
  var file = overseasStoreArchiveDownloadFile(storeId, format,
    opts && opts.date);
  if (!file.ok) return file;
  var out = {
    format: file.format,
    storeId: file.storeId, storeLabel: file.storeLabel,
    count: file.count, rowCount: file.rowCount,
    summary: !!file.summary, history: !!file.history,
    standingStatus: file.standingStatus || null,
    standingScore: file.standingScore != null
      ? file.standingScore : null,
    standingText: file.standingText || '',
    filename: file.filename, content: file.content,
  };
  if (!_ovTryDownloadFile(file, opts)) {
    out.ok = false;
    out.reason = '眼下这台机器存不了文件，先把这份归档明细' +
      '整段复制留底，记录本身不动。' +
      (file.summary
        ? '这家店整家账已经合起来留底，这一行关键数都在里面。'
        : '');
    return out;
  }
  out.ok = true;
  out.note = (file.summary
    ? '存好了：' + file.storeLabel +
      '整家账已经合起来留底，这一行关键数已经存成「' +
      file.filename + '」带走，逐轮日子没再逐家留。' +
      '存文件不花钱，记录本身不动。'
    : file.rowCount
    ? '存好了：' + file.storeLabel + '收进累计的' +
      (file.count ? ' ' + file.count + ' 轮' : '账') +
      '已经存成「' + file.filename +
      '」带走。存文件不花钱，记录本身不动。'
    : '存好了：' + (file.storeId
        ? '这家店还没有收进累计的赶信誉轮次，'
        : '眼下还没有海外店，') +
      '「' + file.filename + '」' +
      (file.format === 'csv' ? '只有表头' : '是空的') +
      '。存文件不花钱，记录本身不动。') +
    ((file.standingStatus === 'unknown' ||
      file.standingStatus === 'corrected') && !file.summary
      ? file.standingText : '');
  return out;
}

/* ---- 几家海外店归档明细合起来带走（v2.72，v2.73 扩围） ----
 * 早先关了、已经留档的那几家（排在前面），加上现有
 * 海外店（至多三家在开着，关了留档的也在里面）与正
 * 在筹备、还没开业的那一家，逐家分段抄成一份：每家
 * 的行与话都走单店同一支，数与逐家下载的那份逐行对
 * 平，只在表格里多一列市场、文字里每段抬头带店名、
 * 市场与眼下怎么样。早先留档的那几家是整家店留档，
 * 收进累计的明细还在账里，照单店口径抄；已关店明
 * 示，关店日子记下的写明、没记下的标暂无，不往回
 * 推。还没收进累计的店与还没开业的那家不跳过，表格
 * 里占一行、文字里占一段明说空着；旧档当时没记下的
 * 照单店口径标暂无。一家都没有时表格只有表头、文字
 * 明说是空的。只读：不花钱、不改记录、不落新键；存
 * 不了文件明说，请整段复制留底。 */
function _ovStoresArchiveSegments(o) {
  var segments = [];
  /* 店号记账用没底子的对象：旧档店号写成 constructor 这类
   * 字样时，也不当成已经抄过、不漏店。 */
  var seenIds = Object.create(null);
  var pushStore = function (store, history) {
    if (!store || typeof store !== 'object' ||
        Array.isArray(store)) return;
    /* 同一家店只抄一遍：留档里与现有几家重了号的，
     * 以现有那家为准，不双计。 */
    if (store.id) {
      if (seenIds[store.id]) return;
      seenIds[store.id] = true;
    }
    var market = _ovMarket(store.marketId);
    var data = _ovStoreArchiveExportData(store);
    var closedDay = _ovNum(store.closedDay) != null
      ? Math.floor(store.closedDay) : null;
    var statusText;
    if (history && store.status === 'closed') {
      statusText = '已经关店，账留档' +
        (closedDay != null
          ? '，' + _ovDateTxt(closedDay) + '关店'
          : '，关店日子暂无');
    } else if (history) {
      statusText = '早先留档' +
        (store.status === 'open' ? '，留档时正在营业'
          : store.status === 'paused' ? '，留档时暂停营业'
          : '，眼下怎么样暂无');
    } else {
      statusText = store.status === 'open' ? '正在营业'
        : store.status === 'paused' ? '暂停营业'
        : store.status === 'closed' ? '已经关店，账留档'
        : '眼下怎么样暂无';
    }
    var standing = history
      ? _ovHistoryStandingView(store) : null;
    segments.push({
      storeId: store.id || null, label: data.label,
      marketName: market ? market.name : null,
      status: store.status || null, statusText: statusText,
      history: !!history, closedDay: closedDay,
      summary: false, summaryStoreCount: 0,
      standingStatus: standing ? standing.status : null,
      standingScore: standing ? standing.score : null,
      standingText: standing ? standing.text : '',
      standingIssueCount: standing &&
        (standing.status === 'unknown' ||
         standing.status === 'corrected') ? 1 : 0,
      unopened: false, empty: !data.view, data: data });
  };
  /* 合起来留底的最早、整家留档的接着、现有几家再接
   * 着，筹备中的最后。同店号重了的以现有、整家留档
   * 的为准，合起来留底的那行不双计。 */
  var historyStores = (o && Array.isArray(o.storeHistory))
    ? o.storeHistory : [];
  var currentStores = _ovStores(o);
  var currentIds = Object.create(null);
  currentStores.forEach(function (store) {
    if (store && store.id) currentIds[store.id] = true;
  });
  var historyIds = Object.create(null);
  historyStores.forEach(function (store) {
    if (store && store.id) historyIds[store.id] = true;
  });
  var summaryView = o
    ? _ovStoreHistorySummaryView(o.storeHistorySummary) : null;
  if (summaryView && summaryView.olderCount) {
    var olderData = _ovSummaryOlderExportData(summaryView.older);
    segments.push({
      storeId: null, label: olderData.label,
      marketName: '几处市场', status: 'closed',
      statusText: '已经关店，更早合起来留底，逐家店名没再留',
      history: true, closedDay: summaryView.older.latestClosedDay,
      summary: true, summaryStoreCount: summaryView.olderCount,
      standingStatus: olderData.standingStatus,
      standingScore: null,
      standingText: olderData.standingText,
      standingIssueCount: summaryView.older.standingUnknownCount +
        summaryView.older.standingCorrectedCount,
      unopened: false, empty: false, data: olderData });
  }
  if (summaryView) {
    summaryView.entries.forEach(function (entry) {
      if (entry.id && (currentIds[entry.id] ||
          historyIds[entry.id] || seenIds[entry.id])) return;
      if (entry.id) seenIds[entry.id] = true;
      var entryData = _ovSummaryEntryExportData(entry);
      segments.push({
        storeId: entry.id, label: entry.label,
        marketName: entry.marketName,
        status: entry.status,
        statusText: (entry.status === 'closed'
            ? '已经关店，更早合起来留底'
            : '早先留档，更早合起来留底') +
          (entry.closedDay != null
            ? '，' + _ovDateTxt(entry.closedDay) + '关店'
            : '，关店日子暂无'),
        history: true, closedDay: entry.closedDay,
        summary: true, summaryStoreCount: 1,
        standingStatus: entry.standingStatus,
        standingScore: entry.standingScore,
        standingText: entryData.standingText,
        standingIssueCount: entry.standingStatus === 'unknown' ||
          entry.standingStatus === 'corrected' ? 1 : 0,
        unopened: false, empty: false, data: entryData });
    });
  }
  historyStores.forEach(function (store) {
    if (store && store.id && currentIds[store.id]) return;
    pushStore(store, true);
  });
  currentStores.forEach(function (store) {
    pushStore(store, false);
  });
  if (o && o.prep && typeof o.prep === 'object' &&
      _ovPrepActive(o)) {
    var prep = o.prep;
    var pm = _ovMarket(prep.marketId);
    segments.push({
      storeId: null, label: _ovPrepLabel(prep),
      marketName: pm ? pm.name : null,
      status: prep.status || null,
      statusText: prep.status === 'ready'
        ? '筹备完成，待择日开业'
        : prep.status === 'paused' ? '筹备暂停着，还没开业'
        : '正在筹备，还没开业',
      history: false, closedDay: null,
      summary: false, summaryStoreCount: 0,
      standingStatus: null, standingScore: null, standingText: '',
      standingIssueCount: 0,
      unopened: true, empty: true,
      data: _ovStoreArchiveExportData(null) });
  }
  return segments;
}
function _ovStoresArchiveEmptyNote(seg) {
  if (seg.unopened) {
    return seg.statusText + '，没有赶信誉的轮次，这一段是空的。';
  }
  if (seg.history && seg.status === 'closed') {
    return '这家店早先已经关了，账留档' +
      (seg.closedDay != null
        ? '，' + _ovDateTxt(seg.closedDay) + '关店'
        : '，关店日子暂无') +
      '，还没有收进累计的赶信誉轮次，这一段是空的。';
  }
  return (seg.status === 'closed' ? '这家店已经关了，' : '这家店') +
    '还没有收进累计的赶信誉轮次，这一段是空的。';
}
/* 把几家店收进累计的明细合起来抄成一份可以整段复
 * 制的内容：表格逐家逐行列清（多一列市场），文字
 * 逐家分段念清。只读，不落键。 */
function overseasStoresArchiveExport(format) {
  var fmt = format == null ? 'csv' : String(format);
  if (fmt !== 'csv' && fmt !== 'text') {
    return { ok: false,
      reason: '导出要说清抄成表格还是文字，眼下这两种都能抄，记录本身不动。' };
  }
  var segments = _ovStoresArchiveSegments(_ovPeek());
  var baseHeader = segments.length
    ? segments[0].data.header
    : _ovStoreArchiveExportData(null).header;
  var header = ['店', '市场'].concat(baseHeader.slice(1));
  var rows = [];
  var count = 0, archiveRowCount = 0;
  var emptyCount = 0, unopenedCount = 0, storeCount = 0;
  var historyCount = 0, summaryCount = 0;
  var standingIssueCount = 0;
  segments.forEach(function (seg) {
    count += seg.data.count;
    archiveRowCount += seg.data.rows.length;
    if (seg.empty) emptyCount += 1;
    if (seg.history) {
      historyCount += seg.summary
        ? seg.summaryStoreCount : 1;
    }
    if (seg.summary) summaryCount += seg.summaryStoreCount;
    standingIssueCount += seg.standingIssueCount || 0;
    if (seg.unopened) unopenedCount += 1;
    else storeCount += seg.summary
      ? seg.summaryStoreCount : 1;
    if (seg.data.rows.length) {
      seg.data.rows.forEach(function (row) {
        rows.push([row[0], seg.marketName || '暂无']
          .concat(row.slice(1)));
      });
    } else {
      rows.push([seg.label, seg.marketName || '暂无',
        seg.unopened ? '还没开业' : '还没有收进累计',
        '暂无', '暂无', '暂无', '', '暂无', '暂无', '暂无']
        .concat(_ovArchiveComparisonCells(null),
          [_ovStoresArchiveEmptyNote(seg) +
            (seg.standingIssueCount && seg.standingText
              ? seg.standingText : '')]));
    }
  });
  var content;
  if (fmt === 'csv') {
    var lines = [header.map(_ovCsvCell).join(',')];
    if (segments.length) {
      rows.forEach(function (row) {
        lines.push(row.map(_ovCsvCell).join(','));
      });
    }
    content = lines.join('\n');
  } else {
    var textLines = ['海外店赶信誉收进累计的明细（共 ' +
      (storeCount + unopenedCount) + ' 家' +
      (count ? '、合起来 ' + count + ' 轮' : '') + '）'];
    if (!segments.length) {
      textLines.push('眼下还没有海外店，也没有正在筹备的' +
        '海外店，早先也没有关了留档的海外店，这份是空的。');
    }
    segments.forEach(function (seg) {
      textLines.push('');
      textLines.push(seg.label + '（' +
        (seg.marketName || '市场暂无') + '，' + seg.statusText +
        '）赶信誉收进累计的明细' +
        (seg.data.view
          ? (seg.data.count ? '（共 ' + seg.data.count + ' 轮）'
            : '（更早的账已经收进累计里）')
          : ''));
      if (seg.empty) {
        textLines.push(_ovStoresArchiveEmptyNote(seg));
      } else {
        textLines = textLines.concat(seg.data.textLines);
      }
      if (seg.standingIssueCount && !seg.summary &&
          seg.standingText) {
        textLines.push(seg.standingText);
      }
    });
    content = textLines.join('\n');
  }
  var segWord = _ovCountWord(storeCount + unopenedCount) + '家店';
  var summaryNote = summaryCount
    ? '更早关了的 ' + summaryCount +
      ' 家整家账没再逐家留着，已经合起来留底，' +
      '逐家关键数都在里面。' : '';
  var standingNote = standingIssueCount
    ? '有 ' + standingIssueCount +
      ' 家早先留档的店本地口碑分对不上，能修正的已经修正、' +
      '实在对不上的标暂无。' : '';
  return {
    ok: true, format: fmt,
    storeCount: storeCount, segmentCount: segments.length,
    unopenedCount: unopenedCount, emptyCount: emptyCount,
    historyCount: historyCount, summaryCount: summaryCount,
    standingIssueCount: standingIssueCount,
    count: count,
    rowCount: segments.length ? rows.length : 0,
    archiveRowCount: archiveRowCount,
    content: content,
    filename: '海外店-赶信誉归档明细' +
      (fmt === 'csv' ? '.csv' : '.txt'),
    stores: segments.map(function (seg) {
      return { storeId: seg.storeId, storeLabel: seg.label,
        marketName: seg.marketName, status: seg.status,
        statusText: seg.statusText, history: seg.history,
        closedDay: seg.closedDay, unopened: seg.unopened,
        empty: seg.empty, count: seg.data.count,
        summary: !!seg.summary,
        summaryStoreCount: seg.summaryStoreCount || 0,
        standingStatus: seg.standingStatus || null,
        standingScore: seg.standingScore != null
          ? seg.standingScore : null,
        standingText: seg.standingText || '',
        archiveRowCount: seg.data.rows.length };
    }),
    note: (!segments.length
      ? '眼下还没有海外店，也没有正在筹备的海外店，早先' +
        '也没有关了留档的海外店，这份' +
        (fmt === 'csv' ? '只有表头' : '是空的') +
        '。抄这份不花钱，记录本身不动。'
      : !archiveRowCount
        ? '抄好了：这' + segWord +
          '还没有收进累计的赶信誉轮次，逐家列明了哪家还空着' +
          (unopenedCount ? '、哪家还没开业' : '') +
          (historyCount
            ? '，早先关了留档的 ' + historyCount + ' 家也算在里面'
            : '') +
          '，整段复制就能留底。抄这份不花钱，记录本身不动。'
        : '抄好了：这' + segWord + '收进累计的' +
          (count ? '共 ' + count + ' 轮' : '账') +
          '都在里面，逐家分开列' +
          (historyCount
            ? '，早先关了留档的 ' + historyCount + ' 家也算在里面'
            : '') +
          (emptyCount
            ? '，其中 ' + emptyCount +
              ' 家还没有收进累计或还没开业，也逐家列明了'
            : '') +
          '，整段复制就能留底。抄这份不花钱，记录本身不动。') +
      summaryNote + standingNote,
  };
}
/* 合起来抄好的那一份眼下摆不摆：只换这一页的看
 * 法，不进存档、不动账；与单店那一份只摆一份。 */
var _ovStoresArchiveExportShown = null;
function overseasShowStoresArchiveExport(format) {
  if (format == null || format === '' || format === 'hide') {
    _ovStoresArchiveExportShown = null;
    return { ok: true, format: null,
      note: '合起来抄好的那一份收起来了，记录照旧留着。' };
  }
  var exp = overseasStoresArchiveExport(format);
  if (!exp.ok) return exp;
  _ovStoresArchiveExportShown = { format: exp.format };
  _ovArchiveExportShown = null;
  return exp;
}
/* 合起来存成一份文件的样子：抄内容走上面同一支导
 * 出，这里只管起名（带上今天的日子）与防乱码记号。 */
function overseasStoresArchiveDownloadFile(format, dateStr) {
  var exp = overseasStoresArchiveExport(format);
  if (!exp.ok) return exp;
  var isCsv = exp.format === 'csv';
  return {
    ok: true, format: exp.format,
    storeCount: exp.storeCount, segmentCount: exp.segmentCount,
    unopenedCount: exp.unopenedCount, emptyCount: exp.emptyCount,
    historyCount: exp.historyCount,
    summaryCount: exp.summaryCount || 0,
    standingIssueCount: exp.standingIssueCount || 0,
    count: exp.count, rowCount: exp.rowCount,
    archiveRowCount: exp.archiveRowCount,
    filename: '海外店-赶信誉归档明细-' +
      _ovArchiveFileDate(dateStr) + (isCsv ? '.csv' : '.txt'),
    /* 表格文件打头带个记号，表格软件打开时中文不乱 */
    content: isCsv ? '\ufeff' + exp.content : exp.content,
    mimeType: isCsv ? 'text/csv;charset=utf-8'
      : 'text/plain;charset=utf-8',
    stores: exp.stores,
    note: (exp.segmentCount
      ? '这' + _ovCountWord(exp.storeCount + exp.unopenedCount) +
        '家店收进累计的' +
        (exp.count ? '共 ' + exp.count + ' 轮' : '明细') +
        '合起来存成一份文件带走，逐家分开列' +
        (exp.historyCount
          ? '，早先关了留档的 ' + exp.historyCount + ' 家也算在里面'
          : '') +
        (exp.emptyCount
          ? '，还没有收进累计的、还没开业的也逐家列明'
          : '') +
        '；存文件不花钱，记录本身不动。'
      : '眼下还没有海外店，也没有正在筹备的海外店，早先' +
        '也没有关了留档的海外店，这份文件' +
        (isCsv ? '只有表头' : '是空的') +
        '；存文件不花钱，记录本身不动。') +
      (exp.summaryCount
        ? '更早关了的 ' + exp.summaryCount +
          ' 家整家账没再逐家留着，已经合起来留底，' +
          '逐家关键数都在里面。' : '') +
      (exp.standingIssueCount
        ? '有 ' + exp.standingIssueCount +
          ' 家早先留档的店本地口碑分对不上，能修正的已经修正、' +
          '实在对不上的标暂无。' : ''),
  };
}
/* 几家合起来真存成一份文件带走：存不了就明说、请
 * 整段复制留底，不崩，记录本身不动。 */
function overseasDownloadStoresArchive(format, opts) {
  var file = overseasStoresArchiveDownloadFile(format,
    opts && opts.date);
  if (!file.ok) return file;
  var out = {
    format: file.format,
    storeCount: file.storeCount, segmentCount: file.segmentCount,
    unopenedCount: file.unopenedCount, emptyCount: file.emptyCount,
    historyCount: file.historyCount,
    summaryCount: file.summaryCount || 0,
    standingIssueCount: file.standingIssueCount || 0,
    count: file.count, rowCount: file.rowCount,
    archiveRowCount: file.archiveRowCount,
    filename: file.filename, content: file.content,
    stores: file.stores,
  };
  if (!_ovTryDownloadFile(file, opts)) {
    out.ok = false;
    out.reason = '眼下这台机器存不了文件，先把这份几家店' +
      '合起来的归档明细整段复制留底，记录本身不动。' +
      (file.summaryCount
        ? '更早关了的 ' + file.summaryCount +
          ' 家已经合起来留底，逐家关键数都在里面。' : '');
    return out;
  }
  out.ok = true;
  out.note = (file.segmentCount
    ? '存好了：这' +
      _ovCountWord(file.storeCount + file.unopenedCount) +
      '家店收进累计的' +
      (file.count ? '共 ' + file.count + ' 轮' : '明细') +
      '已经合起来存成「' + file.filename +
      '」带走，逐家分开列' +
      (file.historyCount
        ? '，早先关了留档的 ' + file.historyCount + ' 家也算在里面'
        : '') +
      '。存文件不花钱，记录本身不动。'
    : '存好了：眼下还没有海外店，也没有正在筹备的海外店，' +
      '早先也没有关了留档的海外店，' +
      '「' + file.filename + '」' +
      (file.format === 'csv' ? '只有表头' : '是空的') +
      '。存文件不花钱，记录本身不动。') +
    (file.summaryCount
      ? '更早关了的 ' + file.summaryCount +
        ' 家整家账没再逐家留着，已经合起来留底，' +
        '逐家关键数都在里面。' : '') +
    (file.standingIssueCount
      ? '有 ' + file.standingIssueCount +
        ' 家早先留档的店本地口碑分对不上，能修正的已经修正、' +
        '实在对不上的标暂无。' : '');
  return out;
}

function _ovState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _ovDay() { var st = _ovState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _ovNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _ovMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _ovEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _ovMarket(id) {
  for (var i = 0; i < OVERSEAS_MARKETS.length; i++) if (OVERSEAS_MARKETS[i].id === id) return OVERSEAS_MARKETS[i];
  return null;
}
function _ovStage(id) {
  for (var i = 0; i < OVERSEAS_STAGES.length; i++) if (OVERSEAS_STAGES[i].id === id) return OVERSEAS_STAGES[i];
  return null;
}
function _ovMode(id) {
  for (var i = 0; i < OVERSEAS_SUPPLY_MODES.length; i++) if (OVERSEAS_SUPPLY_MODES[i].id === id) return OVERSEAS_SUPPLY_MODES[i];
  return null;
}
function _ovTier(id) {
  for (var i = 0; i < OVERSEAS_LOCALIZATION_TIERS.length; i++) if (OVERSEAS_LOCALIZATION_TIERS[i].id === id) return OVERSEAS_LOCALIZATION_TIERS[i];
  return null;
}
function _ovLocalKind(id) {
  for (var i = 0; i < OVERSEAS_LOCAL_SUPPLY_KINDS.length; i++) if (OVERSEAS_LOCAL_SUPPLY_KINDS[i].id === id) return OVERSEAS_LOCAL_SUPPLY_KINDS[i];
  return null;
}
/* 多店（v2.56）：stores 是全部海外店（关了的留档也在里面），
 * store 仍指向第一家，旧界面与旧存档照常读。 */
function _ovStores(o) { return (o && Array.isArray(o.stores)) ? o.stores : []; }
function _ovLiveStores(o) {
  return _ovStores(o).filter(function (s) { return s.status === 'open' || s.status === 'paused'; });
}
function _ovFindStore(o, storeId) {
  var list = _ovStores(o);
  if (storeId) {
    for (var i = 0; i < list.length; i++) if (list[i].id === storeId) return list[i];
    return null;
  }
  var live = _ovLiveStores(o);
  return live.length ? live[0] : (list.length ? list[0] : null);
}
/* 这家店开业前那份筹备记录：先认开业时记下的店号对上号的，
 * 旧档没记店号的，只认同序号、同市场、筹备完成在开业之前的。 */
function _ovPrepRecordFor(o, store) {
  if (!o || !store) return null;
  var list = [];
  if (o.prep && typeof o.prep === 'object') list.push(o.prep);
  if (Array.isArray(o.prepHistory)) list = list.concat(o.prepHistory);
  var i, p;
  for (i = 0; i < list.length; i++) {
    p = list[i];
    if (p && store.id && p.openedStoreId === store.id) return p;
  }
  for (i = 0; i < list.length; i++) {
    p = list[i];
    if (p && !p.openedStoreId && p.status === 'ready' &&
        p.marketId === store.marketId &&
        (_ovNum(p.ordinal) || 1) === (_ovNum(store.storeNo) || 1) &&
        (_ovNum(p.readyDay) == null || _ovNum(store.openedDay) == null ||
         p.readyDay <= store.openedDay)) return p;
  }
  return null;
}
/* 家数说法：两家/三家照中文习惯，其余用数字。 */
function _ovCountWord(n) { return n === 2 ? '两' : n === 3 ? '三' : String(n); }
function _ovStoreLabel(store) {
  var m = _ovMarket(store.marketId);
  var name = m ? m.name : '';
  return name + ((store.storeNo || 1) === 1 ? '首店' : '第' + store.storeNo + '家店');
}
/* 跨境线路按市场一条：supplies 是全部线路，supply 仍指向第一条。 */
function _ovSupplies(o) { return (o && Array.isArray(o.supplies)) ? o.supplies : []; }
function _ovSupplyFor(o, marketId) {
  var list = _ovSupplies(o);
  for (var i = 0; i < list.length; i++) if (list[i].marketId === marketId) return list[i];
  return null;
}
function _ovActiveSupplyFor(o, marketId) {
  var s = _ovSupplyFor(o, marketId);
  return (s && s.status === 'active') ? s : null;
}
/* 确定性种子哈希：同一市场同一天算出来永远一样，不掷骰子。 */
function _ovHash01(seed) {
  var h = 2166136261;
  var s = String(seed);
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}
/* 当日汇率：1 单位当地币折多少人民币。围绕开业底数按日小幅涨落
 * （±3% 内），同一市场同一天永远一个数，界面明示这个数。 */
function overseasFxRate(marketId, day) {
  var m = _ovMarket(marketId);
  if (!m) return null;
  var d = _ovNum(day) != null ? Math.floor(day) : _ovDay();
  var drift = (_ovHash01(m.id + '|fx|' + d) - 0.5) * 0.06;
  return Math.round(m.fxBase * (1 + drift) * 10000) / 10000;
}
function _ovFxText(market, amountFx) {
  if (amountFx == null) return '暂无';
  var n = Math.round(amountFx * 100) / 100;
  return (n < 0 ? '-' : '') + market.currency + ' ' +
    Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _ovRateText(market, rate) {
  return '1 ' + market.currency + '（' + market.currencyLabel + '）折 ¥' +
    (rate == null ? '暂无' : rate.toFixed(4));
}
function _ovCash() { var st = _ovState(); return st && st.money ? _ovNum(st.money.cash) : null; }
/* 真扣：走公司总账，办不动返回 false、什么都不改。 */
function _ovSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'overseas' }, memo: why });
    }
  } catch (e) {}
  return false;
}
/* 真进账：走公司总账的 earn 入口（store.js），办不动返回 false。 */
function _ovEarn(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'overseas' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _ovBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
/* 付钱前的整笔检查：现金读不到或不够就拒绝，调用方还没落键、没改状态。 */
function _ovCanPay(amount) {
  var cash = _ovCash();
  return cash != null && cash >= amount;
}
function _ovNoCash(amount, what) {
  return { ok: false, reason: '账上现金不够付' + what + '（要 ' + _ovMoney(amount) +
    '，眼下 ' + _ovMoney(_ovCash()) + '），这笔先不办，什么都没动。' };
}

/* 只读现有状态（不落键）；动手时才 _ovEnsure 落键。 */
function _ovPeek() {
  var st = _ovState();
  return (st && st.overseas && typeof st.overseas === 'object' && !Array.isArray(st.overseas)) ? st.overseas : null;
}
function _ovEnsure() {
  var st = _ovState();
  if (!st) return null;
  if (!st.overseas || typeof st.overseas !== 'object' || Array.isArray(st.overseas)) {
    st.overseas = { research: {}, prep: null, prepHistory: [], supply: null, supplies: [],
      supplyHistory: [], store: null, stores: [], storeHistory: [],
      regionOffice: null, regionHistory: [],
      log: [], lastTickDay: _ovDay(), seq: 0 };
  }
  _ovHeal(st.overseas);
  return st.overseas;
}
/* 调研报告的确定性估算：同一市场、同一轮次，算出来永远一样。
 * 刷新轮次只带一点涨落，让新报告和旧报告有个交代。 */
function _ovReport(market, cycle, doneDay) {
  var factors = [1, 1.03, 0.98, 1.05];
  var f = factors[((cycle % 4) + 4) % 4];
  var taste = Math.max(0, Math.min(100, market.tasteFit + (((cycle % 3) + 3) % 3) - (cycle > 0 ? 1 : 0)));
  return {
    marketId: market.id, cycle: cycle, doneDay: doneDay,
    sizeYi: Math.round(market.sizeYi * f),
    rentMonth: Math.round(market.rentMonth * f / 1000) * 1000,
    competition: market.competition, competitionLabel: market.competitionLabel,
    tasteFit: taste, laborMonth: market.laborMonth,
    note: market.note
  };
}
/* 关税与运费估算：按每月货值和线路远近估，只给老板心里有数，
 * 眼下没有真货在走，不从账上扣。 */
function _ovSupplyEstimate(market, mode) {
  return {
    goodsMonth: OVERSEAS_SUPPLY_GOODS_MONTH,
    tariffRate: market.tariffRate,
    tariffMonth: Math.round(OVERSEAS_SUPPLY_GOODS_MONTH * market.tariffRate),
    freightMonth: Math.round(mode.freightBase * market.freightFactor / 1000) * 1000,
    transitDays: mode.transitDays
  };
}
/* 自愈残缺字段（原地修，不新建键）。 */
function _ovHeal(o) {
  if (!o.research || typeof o.research !== 'object' || Array.isArray(o.research)) o.research = {};
  Object.keys(o.research).forEach(function (id) {
    var m = _ovMarket(id), r = o.research[id];
    if (!m || !r || typeof r !== 'object' || Array.isArray(r)) { delete o.research[id]; return; }
    if (r.status !== 'doing' && r.status !== 'done') r.status = r.report ? 'done' : 'doing';
    if (_ovNum(r.startedDay) == null) r.startedDay = _ovDay();
    if (_ovNum(r.doneDay) == null) r.doneDay = r.startedDay + OVERSEAS_RESEARCH_DAYS;
    if (_ovNum(r.cycle) == null || r.cycle < 0) r.cycle = 0;
    r.cycle = Math.floor(r.cycle);
    if (r.status === 'done') {
      if (_ovNum(r.lastDoneDay) == null) r.lastDoneDay = r.doneDay;
      if (!r.report || typeof r.report !== 'object') r.report = _ovReport(m, r.cycle, r.lastDoneDay);
    } else {
      if (_ovNum(r.lastDoneDay) == null) r.lastDoneDay = null;
      if (!r.report || typeof r.report !== 'object') r.report = null;
    }
  });
  if (o.prep != null) {
    var p = o.prep;
    if (!p || typeof p !== 'object' || Array.isArray(p) || !_ovMarket(p.marketId)) {
      o.prep = null;
    } else {
      if (['doing', 'between', 'paused', 'ready', 'abandoned'].indexOf(p.status) < 0) p.status = 'between';
      if (_ovNum(p.stageIndex) == null) p.stageIndex = 0;
      p.stageIndex = Math.max(0, Math.min(OVERSEAS_STAGES.length, Math.floor(p.stageIndex)));
      if (p.status === 'ready') p.stageIndex = OVERSEAS_STAGES.length;
      if (_ovNum(p.startedDay) == null) p.startedDay = _ovDay();
      if (_ovNum(p.spent) == null || p.spent < 0) p.spent = 0;
      if (_ovNum(p.stageStartedDay) == null) p.stageStartedDay = null;
      if (_ovNum(p.stageDoneDay) == null) p.stageDoneDay = null;
      if (_ovNum(p.remainingDays) == null) p.remainingDays = null;
      if (_ovNum(p.readyDay) == null) p.readyDay = null;
      if (!Array.isArray(p.history)) p.history = [];
      p.history = p.history.filter(function (e) {
        return e && typeof e === 'object' && _ovStage(e.stageId);
      });
      if (_ovNum(p.ordinal) == null || p.ordinal < 1) p.ordinal = 1;
      p.ordinal = Math.floor(p.ordinal);
      if (typeof p.openedStoreId !== 'string' || !p.openedStoreId) p.openedStoreId = null;
    }
  }
  if (!Array.isArray(o.prepHistory)) o.prepHistory = [];
  o.prepHistory = o.prepHistory.filter(function (e) {
    return e && typeof e === 'object' && _ovMarket(e.marketId);
  });
  /* 跨境线路自愈（v2.56 按市场一条）：旧档只有 supply 一条，
   * 补进 supplies 数组，supply 仍指向第一条。 */
  if (!Array.isArray(o.supplies)) o.supplies = o.supply ? [o.supply] : [];
  else if (o.supply && !o.supplies.length) o.supplies = [o.supply];
  else if (o.supply && o.supplies.indexOf(o.supply) < 0) {
    /* 存档读回时 supply 与 supplies[0] 是两份拷贝，以数组为准重新对齐；
     * supply 被换成坏数据时，第一条线路跟着清掉。 */
    if (!o.supply || typeof o.supply !== 'object' || !_ovMarket(o.supply.marketId) ||
        !_ovMode(o.supply.mode)) o.supplies = o.supplies.slice(1);
    else if (o.supplies[0].marketId !== o.supply.marketId) o.supplies[0] = o.supply;
  }
  var _seenSupplyMarket = {};
  o.supplies = o.supplies.filter(function (s) {
    if (!s || typeof s !== 'object' || Array.isArray(s) || !_ovMarket(s.marketId) ||
        !_ovMode(s.mode) || _seenSupplyMarket[s.marketId]) return false;
    _seenSupplyMarket[s.marketId] = true;
    return true;
  });
  o.supplies.forEach(function (s) {
    if (['active', 'stopped', 'suspended'].indexOf(s.status) < 0) s.status = 'stopped';
    var mode = _ovMode(s.mode);
    if (_ovNum(s.builtDay) == null) s.builtDay = _ovDay();
    if (_ovNum(s.buildCost) == null) s.buildCost = mode.buildCost;
    if (_ovNum(s.monthlyFee) == null) s.monthlyFee = mode.monthlyFee;
    if (_ovNum(s.nextChargeDay) == null) s.nextChargeDay = s.builtDay + 30;
    if (_ovNum(s.totalPaid) == null || s.totalPaid < 0) s.totalPaid = s.buildCost;
    /* 线路月费欠账（v2.60）：店还没开业时月费先记在线路账上；
     * 旧档没有这笔是真没有，补零。 */
    if (_ovNum(s.feeDebtCny) == null || s.feeDebtCny < 0) s.feeDebtCny = 0;
    s.feeDebtCny = Math.round(s.feeDebtCny);
    if (typeof s.stoppedReason !== 'string') s.stoppedReason = '';
    if (_ovNum(s.stoppedDay) == null) s.stoppedDay = null;
  });
  o.supply = o.supplies.length ? o.supplies[0] : null;
  if (!Array.isArray(o.supplyHistory)) o.supplyHistory = [];
  o.supplyHistory = o.supplyHistory.filter(function (e) {
    return e && typeof e === 'object' && _ovMarket(e.marketId) && _ovMode(e.mode);
  });
  /* 门店自愈（v2.56 多店）：旧档只有 store 一家，补进 stores 数组，
   * store 仍指向第一家；残缺的门店按市场底数补齐，累计缺失时由
   * 逐日账重算。本地化与本地供应链缺失时补原味/未搭建，不编状态。 */
  if (!Array.isArray(o.stores)) o.stores = o.store ? [o.store] : [];
  else if (o.store && !o.stores.length) o.stores = [o.store];
  else if (o.store && o.stores.indexOf(o.store) < 0) {
    /* 存档读回时 store 与 stores[0] 是两份拷贝，以数组为准重新对齐；
     * store 被换成坏数据时，第一家跟着清掉。 */
    if (typeof o.store !== 'object' || Array.isArray(o.store) || !_ovMarket(o.store.marketId)) {
      o.stores = o.stores.slice(1);
    } else if (!(o.store.id && o.stores[0].id === o.store.id) &&
               !(!o.store.id && o.stores[0].marketId === o.store.marketId)) {
      o.stores[0] = o.store;
    }
  }
  o.stores = o.stores.filter(function (st2) {
    return st2 && typeof st2 === 'object' && !Array.isArray(st2) && _ovMarket(st2.marketId);
  });
  o.stores.forEach(function (st2, idx) {
    var sm2 = _ovMarket(st2.marketId);
    if (_ovNum(st2.storeNo) == null || st2.storeNo < 1) st2.storeNo = idx + 1;
    st2.storeNo = Math.floor(st2.storeNo);
    if (typeof st2.id !== 'string' || !st2.id) st2.id = 'ov-store-' + st2.storeNo;
    if (['open', 'paused', 'closed'].indexOf(st2.status) < 0) st2.status = 'closed';
    if (_ovNum(st2.openedDay) == null) st2.openedDay = _ovDay();
    st2.currency = sm2.currency;
    st2.currencyLabel = sm2.currencyLabel;
    if (_ovNum(st2.fxBase) == null || st2.fxBase <= 0) st2.fxBase = sm2.fxBase;
    if (_ovNum(st2.rentMonth) == null || st2.rentMonth < 0) st2.rentMonth = sm2.rentMonth;
    if (_ovNum(st2.laborMonth) == null || st2.laborMonth < 0) st2.laborMonth = sm2.laborMonth;
    if (_ovNum(st2.tasteFit) == null) st2.tasteFit = sm2.tasteFit;
    if (_ovNum(st2.competition) == null) st2.competition = sm2.competition;
    if (_ovNum(st2.sizeYi) == null) st2.sizeYi = sm2.sizeYi;
    if (_ovNum(st2.teamSize) == null || st2.teamSize < 1) st2.teamSize = sm2.teamSize;
    st2.teamSize = Math.floor(st2.teamSize);
    if (_ovNum(st2.wageMonth) == null || st2.wageMonth < 0) {
      st2.wageMonth = Math.round(st2.laborMonth / st2.teamSize);
    }
    if (_ovNum(st2.openCost) == null || st2.openCost < 0) st2.openCost = OVERSEAS_OPEN_COST;
    if (_ovNum(st2.debtCny) == null || st2.debtCny < 0) st2.debtCny = 0;
    if (_ovNum(st2.receivableCny) == null || st2.receivableCny < 0) st2.receivableCny = 0;
    if (_ovNum(st2.lastSettledDay) == null) {
      /* 缺结算水位时不回头补算旧日子，从眼下接着记。 */
      st2.lastSettledDay = Math.max(st2.openedDay, _ovNum(o.lastTickDay) || _ovDay());
    }
    if (_ovNum(st2.pausedDay) == null) st2.pausedDay = null;
    if (_ovNum(st2.closedDay) == null) st2.closedDay = null;
    if (_ovNum(st2.closeCost) == null || st2.closeCost < 0) st2.closeCost = 0;
    if (!Array.isArray(st2.ledger)) st2.ledger = [];
    st2.ledger = st2.ledger.filter(function (e) {
      return e && typeof e === 'object' && _ovNum(e.day) != null && _ovNum(e.netCny) != null;
    });
    if (st2.ledger.length > OVERSEAS_LEDGER_CAP) {
      st2.ledger = st2.ledger.slice(st2.ledger.length - OVERSEAS_LEDGER_CAP);
    }
    if (!st2.totals || typeof st2.totals !== 'object' || Array.isArray(st2.totals) ||
        _ovNum(st2.totals.days) == null) {
      st2.totals = { days: 0, revenueCny: 0, costCny: 0, netCny: 0, cashDeltaCny: 0,
        revenueFx: 0, costFx: 0, netFx: 0 };
      var _fxKnown = true;
      st2.ledger.forEach(function (e) {
        st2.totals.days += 1;
        st2.totals.revenueCny += Math.round(+e.revenueCny || 0);
        st2.totals.netCny += Math.round(+e.netCny || 0);
        st2.totals.cashDeltaCny += Math.round(+e.cashDeltaCny || 0);
        if (_ovNum(e.revenueFx) == null || _ovNum(e.totalCostFx) == null ||
            _ovNum(e.netFx) == null) _fxKnown = false;
        else {
          st2.totals.revenueFx += e.revenueFx;
          st2.totals.costFx += e.totalCostFx;
          st2.totals.netFx += e.netFx;
        }
      });
      st2.totals.costCny = st2.totals.revenueCny - st2.totals.netCny;
      /* 外币累计只在逐日账一笔不缺时才算得出，缺了标暂无不编数。 */
      if (!_fxKnown) {
        st2.totals.revenueFx = null; st2.totals.costFx = null; st2.totals.netFx = null;
      } else {
        ['revenueFx', 'costFx', 'netFx'].forEach(function (k) {
          st2.totals[k] = Math.round(st2.totals[k] * 100) / 100;
        });
      }
    } else {
      ['revenueCny', 'costCny', 'netCny', 'cashDeltaCny'].forEach(function (k) {
        if (_ovNum(st2.totals[k]) == null) st2.totals[k] = 0;
      });
      /* 旧档没记外币累计：标暂无（null），往后结算也不拿半截数冒充累计。 */
      ['revenueFx', 'costFx', 'netFx'].forEach(function (k) {
        if (_ovNum(st2.totals[k]) == null) st2.totals[k] = null;
      });
    }
    /* 筹备花费留档（v2.58）：开业时已抄进店账的照旧；旧档从筹备
     * 记录里对上号补抄，对不上就留暂无，不按现价估算顶替。 */
    if (_ovNum(st2.prepSpentCny) == null) {
      var _prepRec = _ovPrepRecordFor(o, st2);
      if (_prepRec) {
        st2.prepSpentCny = _ovNum(_prepRec.spent) != null ? Math.round(_prepRec.spent)
          : _prepRec.history.reduce(function (a, e) { return a + (Math.round(+e.cost) || 0); }, 0);
        st2.prepStages = _prepRec.history.map(function (e) {
          return { stageId: e.stageId, label: e.label || (_ovStage(e.stageId) || {}).label || '',
            cost: Math.round(+e.cost) || 0,
            startedDay: _ovNum(e.startedDay), doneDay: _ovNum(e.doneDay) };
        });
        if (_ovNum(st2.prepStartedDay) == null) st2.prepStartedDay = _ovNum(_prepRec.startedDay);
        if (_ovNum(st2.prepReadyDay) == null) st2.prepReadyDay = _ovNum(_prepRec.readyDay);
      } else {
        st2.prepSpentCny = null;
        if (!Array.isArray(st2.prepStages)) st2.prepStages = null;
      }
    } else if (!Array.isArray(st2.prepStages)) {
      st2.prepStages = null;
    }
    if (_ovNum(st2.regionSetupAllocCny) == null) st2.regionSetupAllocCny = null;
    /* 母公司往来（v2.58）：旧档没有这本账是真没有发生过，累计为零；
     * 有逐笔记录没累计的，按逐笔加出来。 */
    if (!Array.isArray(st2.transfers)) st2.transfers = [];
    st2.transfers = st2.transfers.filter(function (e) {
      return e && typeof e === 'object' && (e.direction === 'in' || e.direction === 'out') &&
        _ovNum(e.amountCny) != null && e.amountCny > 0;
    });
    if (_ovNum(st2.transferInCny) == null || st2.transferInCny < 0) {
      st2.transferInCny = st2.transfers.reduce(function (a, e) {
        return a + (e.direction === 'in' ? Math.round(e.amountCny) : 0);
      }, 0);
    }
    if (_ovNum(st2.transferOutCny) == null || st2.transferOutCny < 0) {
      st2.transferOutCny = st2.transfers.reduce(function (a, e) {
        return a + (e.direction === 'out' ? Math.round(e.amountCny) : 0);
      }, 0);
    }
    /* 周转金预拨（v2.59）：旧档没有这本账是真没有预拨过，补零；
     * 口袋现金、欠母公司的预拨、累计预拨/亲手收回/盈利自动归还
     * 各记各的，往来记录只留预拨与收回（自动归还逐日在经营账）。 */
    /* 供应链月费累计（v2.60）：旧档月费走的是公司现金、没记
     * 在店账上，补零不回头改旧账；往后从口袋/欠账付的逐笔添。 */
    if (_ovNum(st2.monthlyFeesCny) == null || st2.monthlyFeesCny < 0) {
      st2.monthlyFeesCny = 0;
    }
    st2.monthlyFeesCny = Math.round(st2.monthlyFeesCny);
    /* 欠账催收（v2.61）：欠账逐笔留日子（debtTranches），还账
     * 先还最久的那笔；罚息与谈判费累计各记一笔，贡献里扣。
     * 旧档欠账没记日子：整笔按眼下这天起算账龄并标 legacy，
     * 界面明示，不回头编欠下的日子。逐笔合计与欠账对不上时
     * 照欠账总数对齐（多出的先抵最久的，少了的补一笔旧账）。 */
    st2.debtCny = Math.round(st2.debtCny);
    ['debtPenaltyCny', 'debtNegotiationFeesCny'].forEach(function (k) {
      if (_ovNum(st2[k]) == null || st2[k] < 0) st2[k] = 0;
      st2[k] = Math.round(st2[k]);
    });
    if (_ovNum(st2.debtNegotiationCount) == null || st2.debtNegotiationCount < 0) {
      st2.debtNegotiationCount = 0;
    }
    st2.debtNegotiationCount = Math.floor(st2.debtNegotiationCount);
    if (_ovNum(st2.debtExtensionUntilDay) == null) st2.debtExtensionUntilDay = null;
    if (_ovNum(st2.debtRemindedBand) == null || st2.debtRemindedBand < 0) {
      st2.debtRemindedBand = 0;
    }
    st2.debtRemindedBand = Math.min(3, Math.floor(st2.debtRemindedBand));
    if (!Array.isArray(st2.debtTranches)) st2.debtTranches = [];
    st2.debtTranches = st2.debtTranches.filter(function (e) {
      return e && typeof e === 'object' && _ovNum(e.day) != null &&
        _ovNum(e.amountCny) != null && e.amountCny > 0;
    }).map(function (e) {
      return { day: Math.floor(e.day), amountCny: Math.round(e.amountCny),
        kind: typeof e.kind === 'string' ? e.kind : 'debt',
        legacy: !!e.legacy };
    }).sort(function (a, b) { return a.day - b.day; });
    var _trancheSum = st2.debtTranches.reduce(function (a, e) {
      return a + e.amountCny;
    }, 0);
    if (_trancheSum > st2.debtCny) {
      var _excess = _trancheSum - st2.debtCny;
      while (_excess > 0 && st2.debtTranches.length) {
        var _take = Math.min(_excess, st2.debtTranches[0].amountCny);
        st2.debtTranches[0].amountCny -= _take;
        _excess -= _take;
        if (st2.debtTranches[0].amountCny <= 0) st2.debtTranches.shift();
      }
    } else if (_trancheSum < st2.debtCny) {
      st2.debtTranches.push({ day: _ovDay(),
        amountCny: st2.debtCny - _trancheSum, kind: 'debt', legacy: true });
    }
    if (st2.debtCny <= 0) {
      st2.debtTranches = [];
      st2.debtExtensionUntilDay = null;
      st2.debtRemindedBand = 0;
    }
    st2.debtSinceDay = st2.debtTranches.length ? st2.debtTranches[0].day : null;
    if (!Array.isArray(st2.debtRecords)) st2.debtRecords = [];
    st2.debtRecords = st2.debtRecords.filter(function (e) {
      return e && typeof e === 'object' &&
        ['injection', 'extension'].indexOf(e.kind) >= 0 &&
        _ovNum(e.amountCny) != null && e.amountCny >= 0;
    }).slice(-OVERSEAS_DEBT_PARAMS.recordCap);
    /* 信誉恢复（v2.62）：只在还清/谈妥展期且信誉真收紧过时
     * 才落这个键，没欠账、没在恢复的店不补键、不编恢复；
     * 旧档没有这个键就是没在恢复。残缺的整笔丢掉，不拿
     * 猜的档位顶替；已经缓完的由日界/动手时顺手清掉，
     * 这里不按眼下日子删，免得补算前几天的账时把那几天
     * 还在恢复的样子抹掉。 */
    if (st2.debtReputationRecovery != null) {
      var _rec = st2.debtReputationRecovery;
      if (!_rec || typeof _rec !== 'object' || Array.isArray(_rec) ||
          _ovNum(_rec.startDay) == null ||
          _ovNum(_rec.fromBand) == null || _rec.fromBand < 1) {
        delete st2.debtReputationRecovery;
      } else {
        st2.debtReputationRecovery = {
          startDay: Math.floor(_rec.startDay),
          fromBand: Math.min(3, Math.floor(_rec.fromBand)),
          reason: _rec.reason === 'extension' ? 'extension' : 'cleared'
        };
      }
    }
    /* 信誉加速恢复（v2.63）：只在真做过活动时才落这个键
     * （debtReputationBoosts：累计花费、回数、各类的上回
     * 日子与逐笔记录），没做过的店不补键；旧档没有这个
     * 键就是没做过。残缺字段按记录对齐，认不出的活动
     * 种类丢掉，不编花费。冷却与累计随档保存，恢复缓完、
     * 再欠新账都不清掉，免得换一轮恢复绕开冷却。 */
    if (st2.debtReputationBoosts != null) {
      var _bst = st2.debtReputationBoosts;
      if (!_bst || typeof _bst !== 'object' || Array.isArray(_bst)) {
        delete st2.debtReputationBoosts;
      } else {
        var _knownBoost = {};
        OVERSEAS_DEBT_PARAMS.reputationBoosts.forEach(function (b) {
          _knownBoost[b.id] = true;
        });
        var _bRecords = (Array.isArray(_bst.records) ? _bst.records : [])
          .filter(function (e) {
            return e && typeof e === 'object' && _knownBoost[e.kind] &&
              _ovNum(e.day) != null && _ovNum(e.amountCny) != null &&
              e.amountCny > 0;
          }).map(function (e) {
            /* v2.64 起逐笔多记动手时档位与恢复日子，复盘照着
             * 算；旧记录没记的留 null，界面标暂无不编数。 */
            var _band = function (v) {
              return _ovNum(v) == null ? null
                : Math.max(0, Math.min(3, Math.floor(v)));
            };
            var _dayOrNull = function (v) {
              return _ovNum(v) == null ? null : Math.floor(v);
            };
            return { day: Math.floor(e.day), kind: e.kind,
              amountCny: Math.round(e.amountCny),
              advanceDays: Math.max(0, Math.floor(_ovNum(e.advanceDays) || 0)),
              bandBefore: _band(e.bandBefore), bandAfter: _band(e.bandAfter),
              recoveryDaysRemainingBefore:
                _dayOrNull(e.recoveryDaysRemainingBefore),
              recoveryFullDayBefore: _dayOrNull(e.recoveryFullDayBefore),
              recoveryFullDayAfter: _dayOrNull(e.recoveryFullDayAfter),
              standingScoreAfter: _ovNum(e.standingScoreAfter) == null ? null
                : Math.max(0, Math.min(100, Math.round(e.standingScoreAfter))) };
          }).slice(-OVERSEAS_DEBT_PARAMS.reputationBoostRecordCap);
        /* 每一轮恢复的小账（v2.64 复盘）：旧档没有就是没记过，
         * 不拿逐笔记录反推一轮的起止；残缺的整轮丢掉。 */
        var _bEpisodes = (Array.isArray(_bst.episodes) ? _bst.episodes : [])
          .filter(function (e) {
            return e && typeof e === 'object' && !Array.isArray(e) &&
              _ovNum(e.startDay) != null && _ovNum(e.fromBand) != null &&
              e.fromBand >= 1 && _ovNum(e.currentFullDay) != null;
          }).map(function (e) {
            var _eBoosts = (Array.isArray(e.boosts) ? e.boosts : [])
              .filter(function (b) {
                return b && typeof b === 'object' && _knownBoost[b.kind] &&
                  _ovNum(b.day) != null && _ovNum(b.amountCny) != null &&
                  b.amountCny > 0;
              }).map(function (b) {
                return { day: Math.floor(b.day), kind: b.kind,
                  amountCny: Math.round(b.amountCny),
                  advanceDays: Math.max(0,
                    Math.floor(_ovNum(b.advanceDays) || 0)),
                  bandBefore: _ovNum(b.bandBefore) == null ? null
                    : Math.max(0, Math.min(3, Math.floor(b.bandBefore))),
                  bandAfter: _ovNum(b.bandAfter) == null ? null
                    : Math.max(0, Math.min(3, Math.floor(b.bandAfter))) };
              });
            return { id: typeof e.id === 'string' && e.id ? e.id
                : 'ep-' + Math.floor(e.startDay) + '-' +
                  Math.min(3, Math.floor(e.fromBand)),
              startDay: Math.floor(e.startDay),
              fromBand: Math.min(3, Math.floor(e.fromBand)),
              reason: e.reason === 'extension' ? 'extension' : 'cleared',
              snapshotKnown: !!e.snapshotKnown &&
                _ovNum(e.originalFullDay) != null,
              originalFullDay: _ovNum(e.originalFullDay) == null ? null
                : Math.floor(e.originalFullDay),
              currentFullDay: Math.floor(e.currentFullDay),
              totalCny: _ovNum(e.totalCny) == null || e.totalCny < 0
                ? _eBoosts.reduce(function (a, b) {
                    return a + b.amountCny; }, 0)
                : Math.round(e.totalCny),
              advancedDays: _ovNum(e.advancedDays) == null ||
                  e.advancedDays < 0
                ? _eBoosts.reduce(function (a, b) {
                    return a + b.advanceDays; }, 0)
                : Math.floor(e.advancedDays),
              boostCount: _ovNum(e.boostCount) == null || e.boostCount < 0
                ? _eBoosts.length : Math.floor(e.boostCount),
              completedDay: _ovNum(e.completedDay) == null ? null
                : Math.floor(e.completedDay),
              interruptedDay: _ovNum(e.interruptedDay) == null ? null
                : Math.floor(e.interruptedDay),
              boosts: _eBoosts };
          });
        /* 历轮扩容（v2.66）：留最近 24 轮，更早的折进累计
         * 归档不丢数，来客对照一并折进汇总（v2.67），逐轮
         * 起止日子一并留（v2.68，v2.69 归档逐轮日子扩到
         * 最近 48 轮）；旧档
         * 已有归档照旧保留接着折，没有归档的不拿累计花费
         * 反推早先挤掉的轮数，旧归档没记下的对照标暂无。 */
        var _bArchive = _ovEpisodeArchiveNorm(_bst.episodeArchive);
        if (_bEpisodes.length >
            OVERSEAS_DEBT_PARAMS.reputationEpisodeCap) {
          var _foldedEps = _bEpisodes.slice(0, _bEpisodes.length -
            OVERSEAS_DEBT_PARAMS.reputationEpisodeCap);
          _bArchive = _ovEpisodeArchiveFold(_bArchive, _foldedEps,
            _ovDay(), st2.status);
          _bEpisodes = _bEpisodes.slice(_foldedEps.length);
        }
        _bArchive = _ovEpisodeArchivePrune(_bArchive, _bRecords);
        var _bLast = {};
        if (_bst.lastDayByKind && typeof _bst.lastDayByKind === 'object' &&
            !Array.isArray(_bst.lastDayByKind)) {
          Object.keys(_bst.lastDayByKind).forEach(function (k) {
            if (_knownBoost[k] && _ovNum(_bst.lastDayByKind[k]) != null) {
              _bLast[k] = Math.floor(_bst.lastDayByKind[k]);
            }
          });
        }
        _bRecords.forEach(function (e) {
          if (_bLast[e.kind] == null || e.day > _bLast[e.kind]) {
            _bLast[e.kind] = e.day;
          }
        });
        var _bTotal = _ovNum(_bst.totalCny);
        if (_bTotal == null || _bTotal < 0) {
          _bTotal = _bRecords.reduce(function (a, e) {
            return a + e.amountCny;
          }, 0);
        }
        var _bCount = _ovNum(_bst.count);
        if (_bCount == null || _bCount < 0) _bCount = _bRecords.length;
        st2.debtReputationBoosts = {
          totalCny: Math.round(_bTotal),
          count: Math.floor(_bCount),
          lastDayByKind: _bLast,
          records: _bRecords,
          episodes: _bEpisodes
        };
        /* 没归档过的不补键，免得没挤过的店平白多一本账。 */
        if (_ovEpisodeArchiveHas(_bArchive)) {
          st2.debtReputationBoosts.episodeArchive = _bArchive;
        }
      }
    }
    /* 本地口碑长期分（v2.64）：只在真做过活动后才落这个键
     * （localStanding：眼下分数、记分的日子与涨跌来历），
     * 没做过的店不补键、恒中性；旧档早先的活动不回头补分。
     * 残缺的整笔丢掉回到中性，不猜分数。久不维护的回落
     * 只读现算，这里不按眼下日子改分，免得补算旧账串档。 */
    if (st2.localStanding != null) {
      var _ls = st2.localStanding;
      var _sp = OVERSEAS_DEBT_PARAMS.standing;
      if (!_ls || typeof _ls !== 'object' || Array.isArray(_ls) ||
          _ovNum(_ls.score) == null || _ovNum(_ls.updatedDay) == null) {
        delete st2.localStanding;
      } else {
        var _knownStandingKind = { debt: true, relapse: true };
        OVERSEAS_DEBT_PARAMS.reputationBoosts.forEach(function (b) {
          _knownStandingKind[b.id] = true;
        });
        var _lsHistory = (Array.isArray(_ls.history) ? _ls.history : [])
          .filter(function (e) {
            return e && typeof e === 'object' &&
              _knownStandingKind[e.kind] && _ovNum(e.day) != null &&
              _ovNum(e.delta) != null && _ovNum(e.scoreAfter) != null;
          }).map(function (e) {
            return { day: Math.floor(e.day), kind: e.kind,
              label: typeof e.label === 'string' ? e.label : '',
              delta: Math.round(e.delta),
              scoreAfter: Math.max(_sp.minScore,
                Math.min(_sp.maxScore, Math.round(e.scoreAfter))) };
          });
        /* 来历扩容（v2.66）：留最近 60 笔，更早的折进累计
         * 归档；旧档已有归档保留接着折，没有的不反推。 */
        var _lsArchive = _ovStandingArchiveNorm(_ls.historyArchive);
        if (_lsHistory.length > _sp.historyCap) {
          _lsArchive = _ovStandingArchiveFold(_lsArchive,
            _lsHistory.slice(0, _lsHistory.length - _sp.historyCap));
          _lsHistory = _lsHistory.slice(
            _lsHistory.length - _sp.historyCap);
        }
        st2.localStanding = {
          score: Math.max(_sp.minScore,
            Math.min(_sp.maxScore, Math.round(_ls.score))),
          updatedDay: Math.floor(_ls.updatedDay),
          history: _lsHistory
        };
        if (_ovStandingArchiveHas(_lsArchive)) {
          st2.localStanding.historyArchive = _lsArchive;
        }
      }
    }
    ['workingCashCny', 'advanceOutstandingCny', 'advanceGivenCny',
     'advanceRecalledCny', 'advanceAutoRepaidCny'].forEach(function (k) {
      if (_ovNum(st2[k]) == null || st2[k] < 0) st2[k] = 0;
      st2[k] = Math.round(st2[k]);
    });
    if (!Array.isArray(st2.advanceRecords)) st2.advanceRecords = [];
    st2.advanceRecords = st2.advanceRecords.filter(function (e) {
      return e && typeof e === 'object' &&
        ['advance', 'recall', 'close-return'].indexOf(e.kind) >= 0 &&
        _ovNum(e.amountCny) != null && e.amountCny > 0;
    }).slice(-OVERSEAS_WORKING_RECORD_CAP);
    var loc = st2.localization;
    if (!loc || typeof loc !== 'object' || Array.isArray(loc)) {
      st2.localization = { tier: 'original', pendingTier: null, fromTier: null,
        transitionStartDay: null, effectiveDay: null, lastAdjustCost: 0 };
    } else {
      if (!_ovTier(loc.tier)) loc.tier = 'original';
      if (!_ovTier(loc.pendingTier) || loc.pendingTier === loc.tier) loc.pendingTier = null;
      if (!_ovTier(loc.fromTier)) loc.fromTier = loc.pendingTier ? loc.tier : null;
      if (_ovNum(loc.transitionStartDay) == null) loc.transitionStartDay = null;
      if (_ovNum(loc.effectiveDay) == null) loc.effectiveDay = null;
      if (loc.pendingTier && loc.effectiveDay == null) {
        loc.pendingTier = null; loc.fromTier = null; loc.transitionStartDay = null;
      }
      if (_ovNum(loc.lastAdjustCost) == null || loc.lastAdjustCost < 0) loc.lastAdjustCost = 0;
    }
    if (st2.localSupply != null) {
      var ls = st2.localSupply, lk = (ls && typeof ls === 'object' && !Array.isArray(ls))
        ? _ovLocalKind(ls.kind) : null;
      if (!lk) {
        st2.localSupply = null;
      } else {
        if (['active', 'stopped', 'suspended'].indexOf(ls.status) < 0) ls.status = 'stopped';
        if (_ovNum(ls.builtDay) == null) ls.builtDay = _ovDay();
        if (_ovNum(ls.buildCost) == null) ls.buildCost = lk.buildCost;
        if (_ovNum(ls.monthlyFee) == null) ls.monthlyFee = lk.monthlyFee;
        if (_ovNum(ls.nextChargeDay) == null) ls.nextChargeDay = ls.builtDay + 30;
        if (_ovNum(ls.totalPaid) == null || ls.totalPaid < 0) ls.totalPaid = ls.buildCost;
        if (typeof ls.stoppedReason !== 'string') ls.stoppedReason = '';
        if (_ovNum(ls.stoppedDay) == null) ls.stoppedDay = null;
      }
    } else {
      st2.localSupply = null;
    }
  });
  o.store = o.stores.length ? o.stores[0] : null;
  /* 筹备与门店对上号：旧档筹备完成且首店已开业的，补记是哪一家；
   * 第二家筹备完成未开业时，第一家开业日在筹备完成之前，不会误记。 */
  if (o.prep && o.prep.status === 'ready' && !o.prep.openedStoreId) {
    for (var _pi = 0; _pi < o.stores.length; _pi++) {
      var _cand = o.stores[_pi];
      if (_cand.marketId === o.prep.marketId &&
          (o.prep.readyDay == null || _cand.openedDay >= o.prep.readyDay)) {
        o.prep.openedStoreId = _cand.id;
        break;
      }
    }
  }
  /* 海外区域办公室自愈：旧档没有这个键，补 null 不编设立。 */
  if (o.regionOffice != null) {
    var ro = o.regionOffice;
    if (!ro || typeof ro !== 'object' || Array.isArray(ro)) {
      o.regionOffice = null;
    } else {
      if (['active', 'closed'].indexOf(ro.status) < 0) ro.status = 'closed';
      if (_ovNum(ro.openedDay) == null) ro.openedDay = _ovDay();
      if (_ovNum(ro.setupCost) == null || ro.setupCost < 0) ro.setupCost = OVERSEAS_REGION_SETUP_COST;
      if (_ovNum(ro.monthlyFee) == null || ro.monthlyFee < 0) ro.monthlyFee = OVERSEAS_REGION_MONTHLY_FEE;
      if (_ovNum(ro.nextChargeDay) == null) ro.nextChargeDay = ro.openedDay + 30;
      if (_ovNum(ro.totalPaid) == null || ro.totalPaid < 0) ro.totalPaid = ro.setupCost;
      if (_ovNum(ro.debtCny) == null || ro.debtCny < 0) ro.debtCny = 0;
      if (_ovNum(ro.closedDay) == null) ro.closedDay = null;
      /* 设立费分摊（v2.58）：设立时记下分给哪几家各多少；
       * 旧办公室没这笔记录就留暂无，不事后平摊编数。 */
      if (!Array.isArray(ro.allocations)) ro.allocations = null;
      else ro.allocations = ro.allocations.filter(function (a) {
        return a && typeof a === 'object' && typeof a.storeId === 'string' &&
          _ovNum(a.amountCny) != null && a.amountCny >= 0;
      });
    }
  } else {
    o.regionOffice = null;
  }
  if (!Array.isArray(o.regionHistory)) o.regionHistory = [];
  o.regionHistory = o.regionHistory.filter(function (e) {
    return e && typeof e === 'object' && !Array.isArray(e);
  });
  o.regionHistory.forEach(function (ro2) {
    if (!Array.isArray(ro2.allocations)) ro2.allocations = null;
    else ro2.allocations = ro2.allocations.filter(function (a) {
      return a && typeof a === 'object' && typeof a.storeId === 'string' &&
        _ovNum(a.amountCny) != null && a.amountCny >= 0;
    });
  });
  /* 店账上没记分摊、但历次办公室都留了分摊记录的，照记录加出来；
   * 有一次没留记录就仍是暂无。 */
  var _offices = (o.regionOffice ? [o.regionOffice] : []).concat(o.regionHistory);
  if (_offices.length && _offices.every(function (ro3) { return Array.isArray(ro3.allocations); })) {
    o.stores.forEach(function (st4) {
      if (_ovNum(st4.regionSetupAllocCny) == null) {
        st4.regionSetupAllocCny = _offices.reduce(function (a, ro3) {
          return a + ro3.allocations.reduce(function (x, al) {
            return x + (al.storeId === st4.id ? Math.round(al.amountCny) : 0);
          }, 0);
        }, 0);
      }
    });
  }
  if (!Array.isArray(o.storeHistory)) o.storeHistory = [];
  o.storeHistory = o.storeHistory.filter(function (e) {
    return e && typeof e === 'object' && !Array.isArray(e) &&
      _ovMarket(e.marketId);
  });
  /* 早先留档的那几家（v2.73）：整家店留档，赶信誉小账
   * 还在账里；旧档里小账轮次超了留存上限、还没折进累
   * 计的，照现有几家店同一口径折进去，免得合并抄归档
   * 明细时把这几轮漏掉。只折这一项，它别的账不动；没
   * 超上限、没做过活动的不补键。本地口碑分记下的对不
   * 上的照 v2.75 收好标注暂无/已修正；整家留档超了
   * 12 家的，最早的合起来留底，不悄悄没掉。 */
  o.storeHistory.forEach(function (hs) {
    _ovHealHistoryStanding(hs);
    var _hb = hs.debtReputationBoosts;
    if (!_hb || typeof _hb !== 'object' || Array.isArray(_hb)) return;
    var _hState = _ovReputationBoostState(hs);
    var _hCap = OVERSEAS_DEBT_PARAMS.reputationEpisodeCap;
    if (_hState.episodes.length <= _hCap) return;
    var _hFolded = _hState.episodes.slice(
      0, _hState.episodes.length - _hCap);
    var _hArchive = _ovEpisodeArchiveFold(
      _hState.episodeArchive, _hFolded, _ovDay(), hs.status);
    _hArchive = _ovEpisodeArchivePrune(_hArchive, _hState.records);
    _hb.episodes = _hState.episodes.slice(_hFolded.length);
    if (_ovEpisodeArchiveHas(_hArchive)) {
      _hb.episodeArchive = _hArchive;
    }
  });
  _ovFoldStoreHistory(o);
  if (!Array.isArray(o.log)) o.log = [];
  o.log = o.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  if (o.log.length > OVERSEAS_LOG_CAP) o.log = o.log.slice(o.log.length - OVERSEAS_LOG_CAP);
  if (_ovNum(o.lastTickDay) == null) o.lastTickDay = _ovDay();
  if (_ovNum(o.seq) == null) o.seq = 0;
  return o;
}
function overseasRestore() {
  var o = _ovPeek();
  if (!o) return false; /* 没这个键就不落键，开局样子照旧 */
  _ovHeal(o);
  return true;
}
function _ovLog(o, day, text, cost) {
  o.seq += 1;
  o.log.push({ id: 'ov' + o.seq, day: day, text: text, cost: Math.round(+cost || 0) });
  if (o.log.length > OVERSEAS_LOG_CAP) o.log.splice(0, o.log.length - OVERSEAS_LOG_CAP);
}

/* ================= 市场调研 ================= */
function overseasStartResearch(marketId) {
  var m = _ovMarket(marketId);
  if (!m) return { ok: false, reason: '没有这个候选市场。' };
  var day = _ovDay();
  var o = _ovPeek();
  var r = o && o.research ? o.research[marketId] : null;
  if (r && r.status === 'doing') {
    return { ok: false, already: true,
      reason: m.name + '正在调研，' + _ovDateTxt(r.doneDay) + '出报告，不用重复花钱。' };
  }
  if (r && r.status === 'done' && r.lastDoneDay != null &&
      day < r.lastDoneDay + OVERSEAS_RESEARCH_COOLDOWN) {
    return { ok: false, cooldown: true,
      reason: m.name + '的报告刚出来不久，' + _ovDateTxt((r.lastDoneDay + OVERSEAS_RESEARCH_COOLDOWN)) + '之后再调研刷新，眼下先照这份报告看。' };
  }
  if (!_ovCanPay(OVERSEAS_RESEARCH_COST)) return _ovNoCash(OVERSEAS_RESEARCH_COST, m.name + '的市场调研');
  if (!_ovSpend(OVERSEAS_RESEARCH_COST, '海外市场调研：' + m.name)) {
    return { ok: false, reason: '调研费没扣成，这回先不调研，什么都没动。' };
  }
  o = _ovEnsure();
  if (!o) return { ok: false, reason: '眼下还开不了调研。' };
  var cycle = r ? (r.cycle || 0) + 1 : 0;
  o.research[marketId] = { status: 'doing', startedDay: day,
    doneDay: day + OVERSEAS_RESEARCH_DAYS, cycle: cycle,
    lastDoneDay: r ? r.lastDoneDay : null, report: r ? r.report : null };
  _ovLog(o, day, '派人去' + m.name + '做市场调研，花了 ' + _ovMoney(OVERSEAS_RESEARCH_COST) +
    '，' + _ovDateTxt((day + OVERSEAS_RESEARCH_DAYS)) + '出报告。', OVERSEAS_RESEARCH_COST);
  _ovBump();
  return { ok: true, marketId: marketId, cost: OVERSEAS_RESEARCH_COST,
    doneDay: day + OVERSEAS_RESEARCH_DAYS,
    text: m.name + '的调研开始了，花了 ' + _ovMoney(OVERSEAS_RESEARCH_COST) +
      '，' + _ovDateTxt((day + OVERSEAS_RESEARCH_DAYS)) + '出报告。' };
}

/* ================= 门店筹备（首店、第二家、第三家同一套四步） ================= */
function _ovPrepActive(o) {
  return !!(o && o.prep && o.prep.status !== 'abandoned' && !o.prep.openedStoreId);
}
function _ovPrepLabel(prep) {
  var m = _ovMarket(prep.marketId);
  return (m ? m.name : '') + ((prep.ordinal || 1) === 1 ? '首店' : '第' + prep.ordinal + '家店');
}
/* 下一家筹备的门槛评估（只看不改）：
 * 第二家：眼下正好一家未关的海外店，且它开业满 60 天、正在营业、
 * 累计净额为正、没欠账。
 * 第三家（更严）：两家都在营业、较新一家开业满 90 天、两家各自
 * 累计净额为正且合计满 ¥500,000、两家都没欠账、区域办公室已经
 * 设立且运营费没欠账。五样逐项列出达标/还没达标与还差多少，
 * 全达标才放行筹备；三家满了，第四家直接拦截并说明。 */
function _ovNextStoreGate(o, day) {
  var live = _ovLiveStores(o);
  if (live.length >= OVERSEAS_MAX_STORES) {
    return { eligible: false, liveCount: live.length, targetOrdinal: live.length + 1,
      checks: [{ id: 'cap', label: '海外同时最多开三家店', ok: false,
        detail: '海外已经有三家店在开着（' +
          live.map(function (s) { return _ovStoreLabel(s); }).join('、') +
          '），先把这三家安顿好，眼下不再筹备第四家；真想再开，得先关掉一家。' }],
      reason: '海外已经有三家店在开着，先把这三家安顿好，眼下不再筹备第四家；' +
        '真想再开，得先关掉一家。' };
  }
  if (!live.length) {
    return { eligible: true, liveCount: 0, targetOrdinal: 1, checks: [], reason: '' };
  }
  if (live.length === 1) {
    var base = live[0];
    var ageDays = day - base.openedDay;
    var netCny = (base.totals && base.totals.netCny) || 0;
    var gate = { eligible: false, liveCount: 1, targetOrdinal: 2,
      baseStoreId: base.id, baseLabel: _ovStoreLabel(base), ageDays: ageDays,
      needDays: OVERSEAS_SECOND_STORE_MIN_DAYS,
      earliestDay: base.openedDay + OVERSEAS_SECOND_STORE_MIN_DAYS,
      settledDays: (base.totals && base.totals.days) || 0,
      netCny: netCny, debtCny: base.debtCny || 0, reason: '' };
    gate.checks = [
      { id: 'open', label: _ovStoreLabel(base) + '正在营业',
        ok: base.status === 'open',
        detail: base.status === 'open' ? '正在营业。'
          : '眼下暂停营业，先恢复营业、把生意做稳。' },
      { id: 'age', label: '开业满 ' + OVERSEAS_SECOND_STORE_MIN_DAYS + ' 天',
        ok: ageDays >= OVERSEAS_SECOND_STORE_MIN_DAYS,
        detail: ageDays >= OVERSEAS_SECOND_STORE_MIN_DAYS
          ? _ovDateTxt(base.openedDay) + '开业，已经开了 ' + ageDays + ' 天。'
          : _ovDateTxt(base.openedDay) + '开业，眼下开了 ' + ageDays + ' 天，还差 ' +
            (OVERSEAS_SECOND_STORE_MIN_DAYS - ageDays) + ' 天（' + _ovDateTxt(gate.earliestDay) + '满）。' },
      { id: 'net', label: '累计净额为正', ok: netCny > 0,
        detail: netCny > 0
          ? '开业以来累计净额 ' + _ovMoney(netCny) + '，赚到钱了。'
          : '开业以来累计净额还是 ' + _ovMoney(netCny) + '，没赚到钱，先把这一家做盈利。' },
      { id: 'debt', label: '没有欠账', ok: !(base.debtCny > 0),
        detail: base.debtCny > 0
          ? '还欠着 ' + _ovMoney(base.debtCny) + '，先把欠账还清。'
          : '没有欠账。' }
    ];
    gate.eligible = gate.checks.every(function (c) { return c.ok; });
    if (!gate.eligible) {
      if (base.status !== 'open') {
        gate.reason = _ovStoreLabel(base) + '眼下暂停营业，先恢复营业、把生意做稳，再谈第二家。';
      } else if (ageDays < OVERSEAS_SECOND_STORE_MIN_DAYS) {
        gate.reason = _ovStoreLabel(base) + _ovDateTxt(base.openedDay) + '开业，开业满 ' +
          OVERSEAS_SECOND_STORE_MIN_DAYS + ' 天（' + _ovDateTxt(gate.earliestDay) + '）且经营达标后，才能筹备第二家；眼下开了 ' + ageDays + ' 天，还差 ' +
          (OVERSEAS_SECOND_STORE_MIN_DAYS - ageDays) + ' 天。';
      } else if (gate.debtCny > 0) {
        gate.reason = _ovStoreLabel(base) + '还欠着 ' + _ovMoney(gate.debtCny) +
          '，先把欠账还清，再谈第二家。';
      } else {
        gate.reason = _ovStoreLabel(base) + '开业以来累计净额还是 ' + _ovMoney(netCny) +
          '，没赚到钱，先把这一家做盈利，再谈第二家。';
      }
    }
    return gate;
  }
  /* 两家未关：评估第三家，五样逐项看。 */
  var newer = live[0].openedDay >= live[1].openedDay ? live[0] : live[1];
  var newerAge = day - newer.openedDay;
  var combinedNet = live.reduce(function (a, s) {
    return a + ((s.totals && s.totals.netCny) || 0);
  }, 0);
  var eachNetOk = live.every(function (s) {
    return ((s.totals && s.totals.netCny) || 0) > 0;
  });
  var totalDebt = live.reduce(function (a, s) { return a + (s.debtCny || 0); }, 0);
  var ro = o && o.regionOffice && typeof o.regionOffice === 'object' ? o.regionOffice : null;
  var regionOk = !!(ro && ro.status === 'active' && !(ro.debtCny > 0));
  var pausedLabels = live.filter(function (s) { return s.status !== 'open'; })
    .map(function (s) { return _ovStoreLabel(s); });
  var checks = [
    { id: 'bothOpen', label: '两家店都在营业', ok: !pausedLabels.length,
      detail: !pausedLabels.length
        ? live.map(function (s) { return _ovStoreLabel(s); }).join('、') + '都在营业。'
        : pausedLabels.join('、') + '眼下暂停营业，先恢复营业、把生意做稳。' },
    { id: 'age', label: '较新一家开业满 ' + OVERSEAS_THIRD_STORE_MIN_DAYS + ' 天',
      ok: newerAge >= OVERSEAS_THIRD_STORE_MIN_DAYS,
      detail: newerAge >= OVERSEAS_THIRD_STORE_MIN_DAYS
        ? _ovStoreLabel(newer) + _ovDateTxt(newer.openedDay) + '开业，已经开了 ' +
          newerAge + ' 天。'
        : _ovStoreLabel(newer) + _ovDateTxt(newer.openedDay) + '开业，眼下开了 ' +
          newerAge + ' 天，还差 ' + (OVERSEAS_THIRD_STORE_MIN_DAYS - newerAge) +
          ' 天（' + _ovDateTxt((newer.openedDay + OVERSEAS_THIRD_STORE_MIN_DAYS)) + '满）。' },
    { id: 'net', label: '两家各自累计净额为正、合计满 ' +
        _ovMoney(OVERSEAS_THIRD_STORE_MIN_NET_CNY),
      ok: eachNetOk && combinedNet >= OVERSEAS_THIRD_STORE_MIN_NET_CNY,
      detail: live.map(function (s) {
          return _ovStoreLabel(s) + '累计净额 ' +
            _ovMoney((s.totals && s.totals.netCny) || 0);
        }).join('，') + '，两家合计 ' + _ovMoney(combinedNet) +
        (eachNetOk && combinedNet >= OVERSEAS_THIRD_STORE_MIN_NET_CNY
          ? '，够了。'
          : !eachNetOk
            ? '；有一家还没赚到钱，先把那一家做盈利。'
            : '，还差 ' + _ovMoney(OVERSEAS_THIRD_STORE_MIN_NET_CNY - combinedNet) + '。') },
    { id: 'debt', label: '两家店都没有欠账', ok: !(totalDebt > 0),
      detail: totalDebt > 0
        ? live.filter(function (s) { return s.debtCny > 0; }).map(function (s) {
            return _ovStoreLabel(s) + '还欠着 ' + _ovMoney(s.debtCny);
          }).join('，') + '，先把欠账还清。'
        : '两家都没有欠账。' },
    { id: 'regionOffice', label: '区域办公室已经设立、运营费没有欠账', ok: regionOk,
      detail: regionOk
        ? '区域办公室' + _ovDateTxt(ro.openedDay) + '设立，运营费没有欠账。'
        : !ro || ro.status !== 'active'
          ? '区域办公室还没设立，先设立起来统筹两家店，再谈第三家。'
          : '区域办公室还欠着运营费 ' + _ovMoney(ro.debtCny) + '，先还清再谈第三家。' }
  ];
  var unmet = checks.filter(function (c) { return !c.ok; });
  return { eligible: !unmet.length, liveCount: 2, targetOrdinal: 3,
    checks: checks,
    newerStoreId: newer.id, newerLabel: _ovStoreLabel(newer),
    ageDays: newerAge, needDays: OVERSEAS_THIRD_STORE_MIN_DAYS,
    earliestDay: newer.openedDay + OVERSEAS_THIRD_STORE_MIN_DAYS,
    combinedNetCny: combinedNet, needCombinedNetCny: OVERSEAS_THIRD_STORE_MIN_NET_CNY,
    debtCny: totalDebt,
    regionOfficeActive: !!(ro && ro.status === 'active'),
    regionDebtCny: ro ? (ro.debtCny || 0) : 0,
    reason: unmet.length
      ? '筹备第三家还差：' + unmet.map(function (c) {
          return c.label + '（' + c.detail + '）';
        }).join('；')
      : '' };
}
/* 点开筹备的下一步（含第一步）：先验钱、真扣，再记状态。 */
function _ovBeginStage(o, day) {
  var p = o.prep;
  var stage = OVERSEAS_STAGES[p.stageIndex];
  var label = _ovPrepLabel(p);
  if (!_ovCanPay(stage.cost)) return _ovNoCash(stage.cost, label + '的「' + stage.label + '」');
  if (!_ovSpend(stage.cost, '海外门店筹备：' + label + ' · ' + stage.label)) {
    return { ok: false, reason: '「' + stage.label + '」的钱没扣成，这一步先不开，什么都没动。' };
  }
  p.status = 'doing';
  p.stageStartedDay = day;
  p.stageDoneDay = day + stage.days;
  p.remainingDays = null;
  p.spent += stage.cost;
  p.history.push({ stageId: stage.id, label: stage.label, cost: stage.cost,
    startedDay: day, doneDay: null });
  _ovLog(o, day, label + '开始「' + stage.label + '」，花了 ' + _ovMoney(stage.cost) +
    '，' + _ovDateTxt(p.stageDoneDay) + '办完这一步。', stage.cost);
  _ovBump();
  return { ok: true, marketId: p.marketId, ordinal: p.ordinal, stageId: stage.id,
    cost: stage.cost, doneDay: p.stageDoneDay,
    text: label + '「' + stage.label + '」开始了，花了 ' + _ovMoney(stage.cost) +
      '，' + _ovDateTxt(p.stageDoneDay) + '办完这一步。' };
}
function overseasStartPrep(marketId) {
  var m = _ovMarket(marketId);
  if (!m) return { ok: false, reason: '没有这个候选市场。' };
  var o = _ovPeek();
  if (o) _ovHeal(o);
  var r = o && o.research ? o.research[marketId] : null;
  if (!r || r.status !== 'done' || !r.report) {
    return { ok: false, reason: m.name + '还没调研完，先把市场摸清楚再谈筹备开店。' };
  }
  var day = _ovDay();
  if (_ovPrepActive(o)) {
    return { ok: false, already: true,
      reason: o.prep.status === 'ready'
        ? _ovPrepLabel(o.prep) + '已经筹备完成、待择日开业，先把这一家安顿好再说下一家。'
        : _ovPrepLabel(o.prep) + '正在筹备，一次只筹备一家，先把这一家走完。' };
  }
  var gate = _ovNextStoreGate(o, day);
  if (!gate.eligible) return { ok: false, reason: gate.reason, gate: gate };
  var ordinal = _ovStores(o).length + _ovStoreHistoryTotalCount(o) + 1;
  var label = m.name + (ordinal === 1 ? '首店' : '第' + ordinal + '家店');
  /* 第一步的钱先验好再落任何状态：现金不够整笔拒绝、零副作用。 */
  var first = OVERSEAS_STAGES[0];
  if (!_ovCanPay(first.cost)) return _ovNoCash(first.cost, label + '的「' + first.label + '」');
  o = _ovEnsure();
  if (!o) return { ok: false, reason: '眼下还开不了筹备。' };
  var live = _ovLiveStores(o);
  if (!live.length && _ovStores(o).length) {
    /* 海外店全关了：旧店连同旧筹备一起留档，重新筹备一家新的；
     * 给旧店送货的线路跟着停，往后不再扣维护费。 */
    if (o.prep) { o.prepHistory.push(o.prep); o.prep = null; }
    _ovStores(o).forEach(function (st) { o.storeHistory.push(st); });
    _ovFoldStoreHistory(o);
    o.stores = [];
    o.store = null;
    _ovSupplies(o).forEach(function (s) {
      if (s.status !== 'stopped') {
        s.status = 'stopped';
        s.stoppedReason = '海外店已经关了，线路跟着停了';
        s.stoppedDay = day;
      }
    });
    ordinal = _ovStoreHistoryTotalCount(o) + 1;
  } else if (o.prep) {
    /* 上一家的筹备（已开业或已放弃）留档，腾地方给这一家。 */
    o.prepHistory.push(o.prep);
    o.prep = null;
  }
  o.prep = { marketId: marketId, ordinal: ordinal, status: 'between', stageIndex: 0,
    startedDay: day, spent: 0, stageStartedDay: null, stageDoneDay: null,
    remainingDays: null, readyDay: null, openedStoreId: null, history: [] };
  var res = _ovBeginStage(o, day);
  if (!res.ok) { o.prep = null; return res; } /* 扣费失败不留半截筹备 */
  return res;
}
/* 第二家入口：与 startPrep 同一套四步，只是先把门槛说清。 */
function overseasStartSecondPrep(marketId) {
  var o = _ovPeek();
  if (o) _ovHeal(o);
  var live = _ovLiveStores(o);
  if (live.length !== 1) {
    return { ok: false, reason: live.length >= OVERSEAS_MAX_STORES
      ? '海外已经有三家店在开着，先把这三家安顿好，眼下不再筹备第四家；真想再开，得先关掉一家。'
      : live.length === 2
        ? '海外已经有两家店在开着，下一家是第三家，门槛更严，先看评估够不够再筹备。'
        : '海外还没有开业的店，先把首店开起来、做满 ' + OVERSEAS_SECOND_STORE_MIN_DAYS +
          ' 天且经营达标，再谈第二家。' };
  }
  return overseasStartPrep(marketId);
}
/* 第三家入口：先评估五样门槛，全达标才进同一套四步筹备；
 * 没达标把还差哪样逐项说清，什么都不动。 */
function overseasStartThirdPrep(marketId) {
  var o = _ovPeek();
  if (o) _ovHeal(o);
  var live = _ovLiveStores(o);
  if (live.length !== 2) {
    return { ok: false, reason: live.length >= OVERSEAS_MAX_STORES
      ? '海外已经有三家店在开着，先把这三家安顿好，眼下不再筹备第四家；真想再开，得先关掉一家。'
      : live.length === 1
        ? '海外眼下只有一家店，先把第二家开起来、做稳，再谈第三家。'
        : '海外还没有开业的店，先把首店开起来，再一步步往后走。' };
  }
  return overseasStartPrep(marketId);
}
function overseasStartNextStage() {
  var o = _ovPeek();
  if (!o || !_ovPrepActive(o)) return { ok: false, reason: '眼下没有在筹备的海外门店。' };
  _ovHeal(o);
  var p = o.prep, label = _ovPrepLabel(p);
  if (p.status === 'ready') return { ok: false, already: true, reason: label + '已经筹备完成，待择日开业，没有下一步了。' };
  if (p.status === 'doing') {
    var stage = OVERSEAS_STAGES[p.stageIndex];
    return { ok: false, already: true, reason: '「' + stage.label + '」正在办，' + _ovDateTxt(p.stageDoneDay) + '办完，办完再开下一步。' };
  }
  if (p.status === 'paused') return { ok: false, reason: '筹备正暂停着，先恢复再往下走。' };
  return _ovBeginStage(o, _ovDay());
}
function overseasPausePrep() {
  var o = _ovPeek();
  if (!o || !_ovPrepActive(o)) return { ok: false, reason: '眼下没有在筹备的海外门店。' };
  _ovHeal(o);
  var p = o.prep, label = _ovPrepLabel(p);
  if (p.status !== 'doing') {
    return { ok: false, reason: p.status === 'paused' ? '筹备已经暂停着了。'
      : '眼下没有正在办的一步，不用暂停——下一步开不开由你说了算。' };
  }
  var day = _ovDay();
  p.remainingDays = Math.max(0, (p.stageDoneDay || day) - day);
  p.status = 'paused';
  var stage = OVERSEAS_STAGES[p.stageIndex];
  _ovLog(o, day, label + '的「' + stage.label + '」先暂停，还剩 ' + p.remainingDays +
    ' 天的活，恢复后接着办，不再另外花钱。', 0);
  _ovBump();
  return { ok: true, remainingDays: p.remainingDays,
    text: '「' + stage.label + '」暂停了，还剩 ' + p.remainingDays + ' 天，恢复后接着办。' };
}
function overseasResumePrep() {
  var o = _ovPeek();
  if (!o || !_ovPrepActive(o)) return { ok: false, reason: '眼下没有在筹备的海外门店。' };
  _ovHeal(o);
  var p = o.prep, label = _ovPrepLabel(p);
  if (p.status !== 'paused') return { ok: false, reason: '筹备眼下没暂停，不用恢复。' };
  var day = _ovDay();
  var stage = OVERSEAS_STAGES[p.stageIndex];
  p.status = 'doing';
  p.stageDoneDay = day + Math.max(0, p.remainingDays || 0);
  p.remainingDays = null;
  _ovLog(o, day, label + '的「' + stage.label + '」恢复了，' + _ovDateTxt(p.stageDoneDay) + '办完这一步。', 0);
  _ovBump();
  return { ok: true, doneDay: p.stageDoneDay,
    text: '「' + stage.label + '」接着办，' + _ovDateTxt(p.stageDoneDay) + '办完。' };
}
function overseasAbandonPrep() {
  var o = _ovPeek();
  if (!o || !o.prep) return { ok: false, reason: '眼下没有在筹备的海外门店。' };
  _ovHeal(o);
  var p = o.prep, label = _ovPrepLabel(p);
  if (p.status === 'abandoned') return { ok: false, already: true, reason: label + '的筹备已经放弃过了。' };
  if (p.openedStoreId) {
    return { ok: false, reason: label + '已经开业营业了，不在这里放弃；真要收摊，走关店。' };
  }
  if (p.status === 'ready') {
    return { ok: false, reason: label + '已经筹备完成、待择日开业，就差临门一脚，不在这里放弃。' };
  }
  var day = _ovDay();
  p.status = 'abandoned';
  p.abandonedDay = day;
  p.remainingDays = null;
  var supplyNote = '';
  var s = _ovSupplyFor(o, p.marketId);
  var stillUsed = _ovLiveStores(o).some(function (st) { return st.marketId === p.marketId; });
  if (s && s.status !== 'stopped' && !stillUsed) {
    s.status = 'stopped';
    s.stoppedReason = '筹备放弃，线路跟着停了';
    s.stoppedDay = day;
    supplyNote = '给这家店搭的供应链线路也跟着停了，往后不再扣维护费。' +
      (s.feeDebtCny > 0
        ? '线路账上还欠着月费 ' + _ovMoney(s.feeDebtCny) + '，记在账上不藏。' : '');
  }
  _ovLog(o, day, label + '的筹备放弃了，已经花掉的 ' + _ovMoney(p.spent) +
    ' 不退。' + supplyNote, 0);
  _ovBump();
  return { ok: true, spent: p.spent,
    text: label + '的筹备放弃了，已经花掉的 ' + _ovMoney(p.spent) + ' 不退。' + supplyNote };
}

/* ================= 跨境供应链（按市场一条，同市场各家共用） ================= */
function overseasBuildSupply(modeId, marketId) {
  var mode = _ovMode(modeId);
  if (!mode) return { ok: false, reason: '没有这一档线路。' };
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '先把海外门店的筹备开起来，再给它搭供应链线路。' };
  _ovHeal(o);
  var targetId = marketId || null;
  if (!targetId) {
    if (_ovPrepActive(o)) targetId = o.prep.marketId;
    else {
      var live = _ovLiveStores(o);
      if (live.length) targetId = live[0].marketId;
    }
  }
  var m = targetId ? _ovMarket(targetId) : null;
  if (!m) return { ok: false, reason: '先把海外门店的筹备开起来，再给它搭供应链线路。' };
  var prepForMarket = _ovPrepActive(o) && o.prep.marketId === m.id;
  var liveForMarket = _ovLiveStores(o).some(function (st) { return st.marketId === m.id; });
  if (!prepForMarket && !liveForMarket) {
    return { ok: false, reason: _ovStores(o).length
      ? m.name + '眼下没有在筹备或营业的店，不用给它搭线路；筹备新店后再搭。'
      : '先把海外门店的筹备开起来，再给它搭供应链线路。' };
  }
  var existing = _ovSupplyFor(o, m.id);
  if (existing && existing.status !== 'stopped') {
    var curMode = _ovMode(existing.mode);
    return { ok: false, already: true,
      reason: m.name + '已经有一条' + curMode.label + '线路了，先停用它再换。' };
  }
  if (!_ovCanPay(mode.buildCost)) return _ovNoCash(mode.buildCost, m.name + '的' + mode.label + '线路搭建');
  if (!_ovSpend(mode.buildCost, '跨境供应链搭建：' + m.name + ' · ' + mode.label)) {
    return { ok: false, reason: '搭建费没扣成，线路先不搭，什么都没动。' };
  }
  var day = _ovDay();
  if (existing) {
    o.supplyHistory.push(existing);
    o.supplies = o.supplies.filter(function (x) { return x !== existing; });
  }
  /* 换线路时旧线路上欠着的月费带到新线路账上，账不因为换线路就没了。 */
  var carriedFeeDebt = existing
    ? Math.max(0, Math.round(_ovNum(existing.feeDebtCny) || 0)) : 0;
  var line = { marketId: m.id, mode: mode.id, status: 'active', builtDay: day,
    buildCost: mode.buildCost, monthlyFee: mode.monthlyFee,
    nextChargeDay: day + 30, totalPaid: mode.buildCost, feeDebtCny: carriedFeeDebt,
    stoppedReason: '', stoppedDay: null };
  o.supplies.push(line);
  o.supply = o.supplies[0];
  var est = _ovSupplyEstimate(m, mode);
  var sharedCount = _ovLiveStores(o).filter(function (st) { return st.marketId === m.id; }).length;
  _ovLog(o, day, '给' + m.name + '搭好了' + mode.label + '线路，搭建花了 ' +
    _ovMoney(mode.buildCost) + '，往后每 30 天维护费 ' + _ovMoney(mode.monthlyFee) +
    '，从店里口袋付、口袋不够记欠账，不直接扣公司现金，下回' + _ovDateTxt((day + 30)) + '扣。' +
    (carriedFeeDebt > 0
      ? '旧线路上欠着的月费 ' + _ovMoney(carriedFeeDebt) + ' 带到这条线路账上，店开业时转到店里欠账。' : '') +
    (sharedCount > 1 ? '这条线路' + _ovCountWord(sharedCount) +
      '家店共用，维护费只扣一次，关税运费按各店自己的货量进各店的账。' : ''),
    mode.buildCost);
  _ovBump();
  return { ok: true, marketId: m.id, mode: mode.id, buildCost: mode.buildCost,
    monthlyFee: mode.monthlyFee, nextChargeDay: day + 30, estimate: est,
    feeDebtCny: carriedFeeDebt,
    text: m.name + '的' + mode.label + '线路搭好了，搭建 ' + _ovMoney(mode.buildCost) +
      ' 已付，维护费每 30 天 ' + _ovMoney(mode.monthlyFee) +
      '，从店里口袋付、口袋不够记欠账。' };
}
function _ovFindSupply(o, marketId) {
  if (marketId) return _ovSupplyFor(o, marketId);
  var list = _ovSupplies(o);
  for (var i = 0; i < list.length; i++) if (list[i].status !== 'stopped') return list[i];
  return list.length ? list[0] : null;
}
function overseasStopSupply(marketId) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有搭好的供应链线路。' };
  _ovHeal(o);
  var s = _ovFindSupply(o, marketId);
  if (!s) return { ok: false, reason: '眼下没有搭好的供应链线路。' };
  if (s.status === 'stopped') return { ok: false, already: true, reason: '这条线路已经停用了。' };
  var day = _ovDay();
  var m = _ovMarket(s.marketId), mode = _ovMode(s.mode);
  s.status = 'stopped';
  s.stoppedReason = '老板亲手停的';
  s.stoppedDay = day;
  _ovLog(o, day, m.name + '的' + mode.label + '线路停用了，往后不再扣维护费，搭建花掉的 ' +
    _ovMoney(s.buildCost) + ' 不退。', 0);
  _ovBump();
  return { ok: true, marketId: s.marketId, text: '线路停用了，往后不再扣维护费。' };
}
function overseasResumeSupply(marketId) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有搭好的供应链线路。' };
  _ovHeal(o);
  var s = _ovFindSupply(o, marketId);
  if (!s) return { ok: false, reason: '眼下没有搭好的供应链线路。' };
  if (s.status === 'active') return { ok: false, already: true, reason: '这条线路正在走着，不用恢复。' };
  var prepForMarket = _ovPrepActive(o) && o.prep.marketId === s.marketId;
  var liveForMarket = _ovLiveStores(o).some(function (st) { return st.marketId === s.marketId; });
  if (!prepForMarket && !liveForMarket) {
    return { ok: false, reason: '这条线路对应的店已经不在了，恢复不了；重新筹备后再搭新线路。' };
  }
  var m = _ovMarket(s.marketId), mode = _ovMode(s.mode);
  /* 恢复先付的一个月维护费同样从店里口袋付、口袋不够记欠账，
   * 不再直接扣公司现金，也不用等现金宽裕才恢复得了。 */
  var day = _ovDay();
  var feePay = _ovChargeSupplyMonthlyFee(o, s, day);
  s.status = 'active';
  s.stoppedReason = '';
  s.stoppedDay = null;
  s.totalPaid += s.monthlyFee;
  s.nextChargeDay = day + 30;
  _ovLog(o, day, m.name + '的' + mode.label + '线路恢复了，先付了一个月维护费 ' +
    _ovMoney(s.monthlyFee) + '：' + feePay.text +
    '下回' + _ovDateTxt(s.nextChargeDay) + '扣。', 0);
  _ovBump();
  return { ok: true, marketId: s.marketId, monthlyFee: s.monthlyFee, nextChargeDay: s.nextChargeDay,
    pocketUsed: feePay.pocketUsed, debtAdded: feePay.debtAdded,
    feeDebtCny: feePay.feeDebtCny, shares: feePay.shares,
    text: '线路恢复了，一个月维护费 ' + _ovMoney(s.monthlyFee) + '：' + feePay.text };
}

/* ============ 海外欠账催收（v2.61）、信誉恢复（v2.62）
 * 与信誉加速恢复（v2.63） ============
 * 欠账逐笔记日子、还账先还最久的；账龄 30 / 60 / 90 天三档。
 * 欠满 30 天的那截逐日添罚息，本地信誉受损走单一出口
 * overseasDebtTrafficFactor（来客比例封顶少 15%，当地采购
 * 差价按同一出口抬高）。还清或谈妥展期后信誉不马上全回来：
 * 按那天的档位每 7 天缓一档（debtReputationRecovery 记开始
 * 日子与起始档，只在真收紧过时落键）；恢复中再欠新账，旧
 * 恢复作罢、按新账龄重新收紧不叠加。谈判费按欠账分档算
 * （低底数加分段比例、封顶、越谈越贵），依据明示。注资补
 * 欠记母公司往来（与集团账下拨同一本账，不双计）；谈判费
 * 与罚息累计记在店账上，累计贡献里扣，贡献对平不破。欠账
 * 还清、信誉还在缓时，可做本地公益 / 品控投入 / 本地口碑
 * 活动花公司现金把恢复往前赶（不动口袋、封顶到平常、还
 * 欠着账时拦截），花费累计同样进贡献与本月账。 */
function _ovDebtBand(ageDays) {
  if (ageDays == null || ageDays < OVERSEAS_DEBT_PARAMS.bandDays[0]) return 0;
  if (ageDays < OVERSEAS_DEBT_PARAMS.bandDays[1]) return 1;
  if (ageDays < OVERSEAS_DEBT_PARAMS.bandDays[2]) return 2;
  return 3;
}
function _ovDebtTranchesView(store, day) {
  var debt = Math.max(0, Math.round(_ovNum(store && store.debtCny) || 0));
  if (!debt) return [];
  var list = (store && Array.isArray(store.debtTranches) ? store.debtTranches : [])
    .filter(function (e) {
      return e && typeof e === 'object' && _ovNum(e.day) != null &&
        _ovNum(e.amountCny) != null && e.amountCny > 0;
    }).map(function (e) {
      return { day: Math.floor(e.day), amountCny: Math.round(e.amountCny),
        kind: typeof e.kind === 'string' ? e.kind : 'debt', legacy: !!e.legacy };
    }).sort(function (a, b) { return a.day - b.day; });
  var sum = list.reduce(function (a, e) { return a + e.amountCny; }, 0);
  if (sum > debt) {
    var excess = sum - debt;
    while (excess > 0 && list.length) {
      var take = Math.min(excess, list[0].amountCny);
      list[0].amountCny -= take;
      excess -= take;
      if (list[0].amountCny <= 0) list.shift();
    }
  } else if (sum < debt) {
    list.push({ day: day, amountCny: debt - sum, kind: 'debt', legacy: true });
  }
  return list;
}
/* 谈判费分档（v2.62）：低底数 + 欠账逐段按比例，封顶；
 * 谈过几回再乘倍数。返回本档、逐段明细与一句人话依据，
 * 界面照着明示，老板看得清这笔钱怎么算出来的。 */
function _ovDebtNegotiationFeeInfo(store) {
  var debt = Math.max(0, Math.round(_ovNum(store && store.debtCny) || 0));
  var p = OVERSEAS_DEBT_PARAMS;
  var count = Math.max(0, Math.floor(_ovNum(store && store.debtNegotiationCount) || 0));
  if (!debt) {
    return { feeCny: 0, debtCny: 0, tierLabel: null, baseFeeCny: 0,
      proportionalFeeCny: 0, subtotalCny: 0, brackets: [],
      negotiationCount: count, escalationMultiplier: 1,
      capCny: p.negotiateFeeCapCny, capped: false, basisText: '' };
  }
  var brackets = [], proportional = 0, prevUpTo = 0, tierLabel = null;
  p.negotiateFeeBrackets.forEach(function (b, idx) {
    var upTo = b.upToCny == null ? null : b.upToCny;
    if (tierLabel == null && (upTo == null || debt <= upTo)) {
      tierLabel = prevUpTo > 0
        ? '欠账超过 ' + _ovMoney(prevUpTo) +
          (upTo == null ? ' 这一档' : '、不超过 ' + _ovMoney(upTo) + ' 这一档')
        : '欠账不超过 ' + _ovMoney(upTo) + ' 这一档';
    }
    var segTop = upTo == null ? debt : Math.min(debt, upTo);
    var segAmount = Math.max(0, segTop - prevUpTo);
    if (segAmount > 0) {
      var segFee = Math.round(segAmount * b.rate);
      proportional += segFee;
      brackets.push({ fromCny: prevUpTo, toCny: upTo, amountCny: segAmount,
        rate: b.rate, feeCny: segFee,
        partLabel: idx === 0 ? '头' : (segTop === debt ? '余下' : '接着') });
    }
    if (upTo != null) prevUpTo = upTo;
  });
  if (brackets.length === 1) brackets[0].partLabel = '这笔';
  var subtotal = p.negotiateBaseFeeCny + proportional;
  var multiplier = Math.pow(p.negotiateEscalation, count);
  var uncapped = Math.round(subtotal * multiplier);
  var fee = Math.min(p.negotiateFeeCapCny, uncapped);
  var basis = '欠账 ' + _ovMoney(debt) + '，落在' + tierLabel +
    '：底数 ' + _ovMoney(p.negotiateBaseFeeCny) + '，' +
    brackets.map(function (s) {
      return s.partLabel + ' ' + _ovMoney(s.amountCny) + ' 按 ' +
        Math.round(s.rate * 1000) / 10 + '% 算 ' + _ovMoney(s.feeCny);
    }).join('，') + '，一共 ' + _ovMoney(subtotal);
  if (count > 0) {
    basis += '；前面已经谈过 ' + count + ' 回，本地人开价更硬，' +
      '这回按约 ' + (Math.round(multiplier * 100) / 100) + ' 倍算，' +
      '是 ' + _ovMoney(uncapped);
  }
  if (uncapped > p.negotiateFeeCapCny) {
    basis += '；超过 ' + _ovMoney(p.negotiateFeeCapCny) +
      ' 的部分不收，封顶按 ' + _ovMoney(p.negotiateFeeCapCny) + ' 收';
  }
  basis += '。';
  return { feeCny: fee, debtCny: debt, tierLabel: tierLabel,
    baseFeeCny: p.negotiateBaseFeeCny, proportionalFeeCny: proportional,
    subtotalCny: subtotal, brackets: brackets,
    negotiationCount: count,
    escalationMultiplier: Math.round(multiplier * 10000) / 10000,
    capCny: p.negotiateFeeCapCny, capped: uncapped > p.negotiateFeeCapCny,
    basisText: basis };
}
function _ovDebtNegotiationFee(store) {
  return _ovDebtNegotiationFeeInfo(store).feeCny;
}
/* 本地信誉档位的人话（界面明示用，只写店里眼下的样子）。 */
function _ovReputationLabel(band) {
  return ['本地信誉回到平常', '本地信誉有点紧', '本地信誉收得紧',
    '本地信誉收得很紧'][Math.max(0, Math.min(3, band || 0))];
}
/* 信誉恢复眼下走到哪一档：还清/谈妥那天起，每 7 天缓一档。
 * 只在欠账已清、或谈妥的展期还走着时才算数；还欠着账又没
 * 展期的（恢复中又欠了新账、或展期到期还没还清），按眼下
 * 欠账的账龄收紧，旧恢复不叠加。只读现算，不落键。 */
function _ovDebtRecoveryView(store, day, debt, extensionActive) {
  var rec = store && store.debtReputationRecovery;
  if (!rec || typeof rec !== 'object' || Array.isArray(rec) ||
      _ovNum(rec.startDay) == null || _ovNum(rec.fromBand) == null ||
      rec.fromBand < 1) return null;
  var per = OVERSEAS_DEBT_PARAMS.recoveryDaysPerBand;
  var startDay = Math.floor(rec.startDay);
  var fromBand = Math.min(3, Math.floor(rec.fromBand));
  var reason = rec.reason === 'extension' ? 'extension' : 'cleared';
  var elapsed = Math.max(0, day - startDay);
  var currentBand = Math.max(0, fromBand - Math.floor(elapsed / per));
  var fullRecoveryDay = startDay + fromBand * per;
  var applicable = debt <= 0 || (extensionActive && reason === 'extension');
  return { startDay: startDay, fromBand: fromBand, reason: reason,
    currentBand: currentBand, daysPerBand: per,
    fullRecoveryDay: fullRecoveryDay,
    daysRemaining: Math.max(0, fullRecoveryDay - day),
    applicable: applicable,
    active: applicable && currentBand > 0 };
}
/* 缓完的恢复顺手清掉（日界与动手时调用，只读不删）。 */
function _ovClearExpiredDebtRecovery(store, day) {
  var rec = store && store.debtReputationRecovery;
  if (!rec || _ovNum(rec.startDay) == null || _ovNum(rec.fromBand) == null) return;
  var fullDay = Math.floor(rec.startDay) +
    Math.min(3, Math.max(0, Math.floor(rec.fromBand))) *
    OVERSEAS_DEBT_PARAMS.recoveryDaysPerBand;
  if (day >= fullDay) delete store.debtReputationRecovery;
}
/* ---- 信誉加速恢复（v2.63） ----
 * 三类事的花费、提前天数、冷却都在 OVERSEAS_DEBT_PARAMS
 * .reputationBoosts。动手时把恢复的起始日子往前挪实际
 * 提前的天数（封顶不超过还差的天数），档位、来客与采
 * 购差价照旧走同一套恢复进度，来客最多回到平常。只读
 * 预览不落键、不动现金。 */
function _ovReputationBoostKind(kind) {
  var list = OVERSEAS_DEBT_PARAMS.reputationBoosts;
  for (var i = 0; i < list.length; i++) if (list[i].id === kind) return list[i];
  return null;
}
/* 这家店做过多少加速恢复：没做过（没落键）就是零，只读现算。 */
function _ovReputationBoostState(store) {
  var b = store && store.debtReputationBoosts;
  if (!b || typeof b !== 'object' || Array.isArray(b)) {
    return { totalCny: 0, count: 0, lastDayByKind: {}, records: [],
      episodes: [], episodeArchive: _ovEpisodeArchiveNorm(null) };
  }
  var last = {};
  if (b.lastDayByKind && typeof b.lastDayByKind === 'object' &&
      !Array.isArray(b.lastDayByKind)) {
    OVERSEAS_DEBT_PARAMS.reputationBoosts.forEach(function (k) {
      if (_ovNum(b.lastDayByKind[k.id]) != null) {
        last[k.id] = Math.floor(b.lastDayByKind[k.id]);
      }
    });
  }
  var records = (Array.isArray(b.records) ? b.records : [])
    .filter(function (e) {
      return e && typeof e === 'object' && _ovReputationBoostKind(e.kind) &&
        _ovNum(e.day) != null && _ovNum(e.amountCny) != null && e.amountCny > 0;
    }).map(function (e) {
      var band = function (v) {
        return _ovNum(v) == null ? null
          : Math.max(0, Math.min(3, Math.floor(v)));
      };
      var dayOrNull = function (v) {
        return _ovNum(v) == null ? null : Math.floor(v);
      };
      return { day: Math.floor(e.day), kind: e.kind,
        amountCny: Math.round(e.amountCny),
        advanceDays: Math.max(0, Math.floor(_ovNum(e.advanceDays) || 0)),
        bandBefore: band(e.bandBefore), bandAfter: band(e.bandAfter),
        recoveryDaysRemainingBefore: dayOrNull(e.recoveryDaysRemainingBefore),
        recoveryFullDayBefore: dayOrNull(e.recoveryFullDayBefore),
        recoveryFullDayAfter: dayOrNull(e.recoveryFullDayAfter),
        standingScoreAfter: _ovNum(e.standingScoreAfter) == null ? null
          : Math.max(0, Math.min(100, Math.round(e.standingScoreAfter))) };
    });
  var episodes = (Array.isArray(b.episodes) ? b.episodes : [])
    .filter(function (e) {
      return e && typeof e === 'object' && !Array.isArray(e) &&
        _ovNum(e.startDay) != null && _ovNum(e.fromBand) != null &&
        e.fromBand >= 1 && _ovNum(e.currentFullDay) != null;
    }).map(function (e) {
      var boosts = (Array.isArray(e.boosts) ? e.boosts : [])
        .filter(function (x) {
          return x && typeof x === 'object' &&
            _ovReputationBoostKind(x.kind) && _ovNum(x.day) != null &&
            _ovNum(x.amountCny) != null && x.amountCny > 0;
        }).map(function (x) {
          return { day: Math.floor(x.day), kind: x.kind,
            amountCny: Math.round(x.amountCny),
            advanceDays: Math.max(0, Math.floor(_ovNum(x.advanceDays) || 0)),
            bandBefore: _ovNum(x.bandBefore) == null ? null
              : Math.max(0, Math.min(3, Math.floor(x.bandBefore))),
            bandAfter: _ovNum(x.bandAfter) == null ? null
              : Math.max(0, Math.min(3, Math.floor(x.bandAfter))) };
        });
      return { id: typeof e.id === 'string' && e.id ? e.id
          : 'ep-' + Math.floor(e.startDay) + '-' +
            Math.min(3, Math.floor(e.fromBand)),
        startDay: Math.floor(e.startDay),
        fromBand: Math.min(3, Math.floor(e.fromBand)),
        reason: e.reason === 'extension' ? 'extension' : 'cleared',
        snapshotKnown: !!e.snapshotKnown &&
          _ovNum(e.originalFullDay) != null,
        originalFullDay: _ovNum(e.originalFullDay) == null ? null
          : Math.floor(e.originalFullDay),
        currentFullDay: Math.floor(e.currentFullDay),
        totalCny: _ovNum(e.totalCny) == null || e.totalCny < 0
          ? boosts.reduce(function (a, x) { return a + x.amountCny; }, 0)
          : Math.round(e.totalCny),
        advancedDays: _ovNum(e.advancedDays) == null || e.advancedDays < 0
          ? boosts.reduce(function (a, x) { return a + x.advanceDays; }, 0)
          : Math.floor(e.advancedDays),
        boostCount: _ovNum(e.boostCount) == null || e.boostCount < 0
          ? boosts.length : Math.floor(e.boostCount),
        completedDay: _ovNum(e.completedDay) == null ? null
          : Math.floor(e.completedDay),
        interruptedDay: _ovNum(e.interruptedDay) == null ? null
          : Math.floor(e.interruptedDay),
        boosts: boosts };
    });
  records.forEach(function (e) {
    if (last[e.kind] == null || e.day > last[e.kind]) last[e.kind] = e.day;
  });
  var total = _ovNum(b.totalCny);
  if (total == null || total < 0) {
    total = records.reduce(function (a, e) { return a + e.amountCny; }, 0);
  }
  var count = _ovNum(b.count);
  if (count == null || count < 0) count = records.length;
  return { totalCny: Math.round(total), count: Math.floor(count),
    lastDayByKind: last, records: records, episodes: episodes,
    episodeArchive: _ovEpisodeArchivePrune(
      _ovEpisodeArchiveNorm(b.episodeArchive), records) };
}
/* ---- 本地口碑长期分（v2.64） ----
 * 与恢复档位分开记：档位管欠账后这段日子收紧多少，长期分
 * 管这家店在本地街坊供应商心里攒下的底子。没做过活动的
 * 店不落键、恒中性 50 分、来客零变化；旧档早先做过的活动
 * 不回头补分，从下回活动起记。久不维护慢慢回落到中性，
 * 只读现算、不改存档里的分数与日子。 */
function _ovStandingRaw(store) {
  var s = store && store.localStanding;
  if (!s || typeof s !== 'object' || Array.isArray(s) ||
      _ovNum(s.score) == null || _ovNum(s.updatedDay) == null) return null;
  return s;
}
function _ovStandingScoreAt(store, day) {
  var p = OVERSEAS_DEBT_PARAMS.standing;
  var s = _ovStandingRaw(store);
  if (!s) return p.neutralScore;
  var score = Math.max(p.minScore, Math.min(p.maxScore, Math.round(s.score)));
  var idleDays = Math.max(0, Math.floor(day) - Math.floor(s.updatedDay));
  var drift = Math.floor(idleDays / p.decayDaysPerPoint);
  if (score > p.neutralScore) score = Math.max(p.neutralScore, score - drift);
  else if (score < p.neutralScore) {
    score = Math.min(p.neutralScore, score + drift);
  }
  return score;
}
function _ovStandingGuestDelta(score) {
  var p = OVERSEAS_DEBT_PARAMS.standing;
  var delta = (score - p.neutralScore) * p.guestDeltaPerPoint;
  delta = Math.max(-p.guestDeltaCap, Math.min(p.guestDeltaCap, delta));
  return Math.round(delta * 10000) / 10000;
}
/* 长期分走势（v2.65，只读现算）：按记下的涨跌来历逐点
 * 列——做活动涨了多少、欠账跌了多少，中间久不维护往中
 * 性回落了多少（拿上一笔落点与这一笔动手前的分数对，
 * 对不上回落样子的不编），最后接到眼下分数（含上回记
 * 分之后久不维护的回落）。没记过分的店走势为空、恒中
 * 性；只记了分却没留下涨跌来历的，只报眼下分数与回落，
 * 不反推来历。 */
function _ovStandingTrend(raw, history, score, at, archiveRaw) {
  var p = OVERSEAS_DEBT_PARAMS.standing;
  var distance = score - p.neutralScore;
  var distanceText = distance > 0
    ? '高出中性 ' + distance + ' 分'
    : distance < 0 ? '低于中性 ' + (-distance) + ' 分' : '正好中性';
  /* 更早来历的累计归档（v2.66）：逐笔只列留下的，归档
   * 的笔数与净涨跌明示，最高最低接着归档算。 */
  var archive = _ovStandingArchiveNorm(
    archiveRaw != null ? archiveRaw
      : (raw ? raw.historyArchive : null));
  var archiveView = _ovStandingArchiveView(archive);
  if (!raw) {
    return { tracked: false, score: p.neutralScore,
      neutralScore: p.neutralScore, distanceFromNeutral: 0,
      distanceText: distanceText, direction: 'neutral',
      points: [], recentEvents: [], recentNetDelta: 0, recentText: '',
      decaySinceLastEvent: null, peakScore: null, troughScore: null,
      historyArchive: null, archivedHistoryCount: 0,
      retainedHistoryCount: 0,
      text: '本地口碑分 ' + p.neutralScore + ' 分（中性）：' +
        '还没做过本地公益、品控投入或本地口碑活动，分数没动过。' };
  }
  var events = history.filter(function (e) { return e.day <= at; });
  var points = [];
  /* 归档最后一笔落在哪分，留下的第一笔之前回落多少照
   * 着对，免得扩容后走势在归档处断一截。 */
  var prevAfter = archiveView && archive.lastScoreAfter != null
    ? archive.lastScoreAfter : null;
  events.forEach(function (e) {
    var scoreBefore = Math.max(p.minScore,
      Math.min(p.maxScore, e.scoreAfter - e.delta));
    var decayBefore = null;
    if (prevAfter != null && scoreBefore !== prevAfter &&
        ((prevAfter > p.neutralScore && scoreBefore < prevAfter &&
          scoreBefore >= p.neutralScore) ||
         (prevAfter < p.neutralScore && scoreBefore > prevAfter &&
          scoreBefore <= p.neutralScore))) {
      decayBefore = scoreBefore - prevAfter;
      points.push({ day: e.day, kind: 'decay',
        label: '久不维护，慢慢回到中性', delta: decayBefore,
        scoreBefore: prevAfter, scoreAfter: scoreBefore,
        text: '到' + _ovDateTxt(e.day) + '之前久不维护，本地口碑分' +
          (decayBefore > 0 ? '回升 ' + decayBefore
            : '回落 ' + (-decayBefore)) + ' 分，到 ' + scoreBefore + ' 分。' });
    }
    points.push({ day: e.day, kind: e.kind, label: e.label,
      delta: e.delta, scoreBefore: scoreBefore,
      scoreAfter: e.scoreAfter, decayBefore: decayBefore,
      text: _ovDateTxt(e.day) + (e.label || '本地口碑分动了一笔') +
        '，' + (e.delta > 0 ? '涨了 ' + e.delta
          : e.delta < 0 ? '跌了 ' + (-e.delta) : '没涨没跌') +
        ' 分，到 ' + e.scoreAfter + ' 分。' });
    prevAfter = e.scoreAfter;
  });
  /* 上回记分之后久不维护的回落：存档里的分数与眼下现算
   * 分数之差，就是这段日子回落（或回升）的分。 */
  var rawScore = Math.max(p.minScore,
    Math.min(p.maxScore, Math.round(raw.score)));
  var updatedDay = Math.floor(raw.updatedDay);
  var decaySince = null;
  if (at >= updatedDay && score !== rawScore) {
    decaySince = { fromDay: updatedDay, toDay: at,
      days: at - updatedDay, delta: score - rawScore,
      scoreBefore: rawScore, scoreAfter: score,
      text: _ovDateTxt(updatedDay) + '之后久不维护，本地口碑分' +
        (score > rawScore ? '回升 ' + (score - rawScore)
          : '回落 ' + (rawScore - score)) + ' 分，到眼下 ' +
        score + ' 分。' };
    points.push({ day: at, kind: 'decay',
      label: '久不维护，慢慢回到中性', delta: decaySince.delta,
      scoreBefore: rawScore, scoreAfter: score,
      text: decaySince.text });
  }
  var recent = events.slice(-3);
  var recentNet = recent.reduce(function (a, e) {
    return a + e.delta; }, 0);
  var scores = points.map(function (x) { return x.scoreAfter; });
  scores.push(score);
  if (archiveView && archive.peakScore != null) {
    scores.push(archive.peakScore);
  }
  if (archiveView && archive.troughScore != null) {
    scores.push(archive.troughScore);
  }
  var recentText = recent.length
    ? '近来' + recent.map(function (e) {
        return _ovDateTxt(e.day) + (e.label || '本地口碑分动了一笔') +
          (e.delta > 0 ? '涨 ' + e.delta
            : e.delta < 0 ? '跌 ' + (-e.delta) : '没涨没跌') +
          ' 分（到 ' + e.scoreAfter + ' 分）';
      }).join('；') + '。'
    : archiveView
      ? '留下的逐笔来历都看完了，更早的收在累计里。'
      : '早先涨跌的来历没记下，只看得到眼下分数。';
  return { tracked: true, score: score, neutralScore: p.neutralScore,
    distanceFromNeutral: distance, distanceText: distanceText,
    direction: distance > 0 ? 'above' : distance < 0 ? 'below' : 'neutral',
    points: points,
    recentEvents: recent.map(function (e) {
      return { day: e.day, kind: e.kind, label: e.label,
        delta: e.delta, scoreAfter: e.scoreAfter };
    }),
    recentNetDelta: recentNet, recentText: recentText,
    decaySinceLastEvent: decaySince,
    peakScore: Math.max.apply(null, scores),
    troughScore: Math.min.apply(null, scores),
    historyArchive: archiveView,
    archivedHistoryCount: archiveView ? archive.count : 0,
    retainedHistoryCount: events.length,
    text: '本地口碑分眼下 ' + score + ' 分，' + distanceText +
      '（中性 ' + p.neutralScore + ' 分）。' + recentText +
      (decaySince ? decaySince.text : '') +
      (archiveView ? archiveView.text : '') };
}
/* 长期分眼下什么样、来历是什么。reputationBand 为眼下信誉
 * 档位：还在收紧/慢慢缓时长期分先不叠加（免得同一回欠账
 * 罚两遍、活动好处算两遍），回到平常后才小幅影响来客。 */
function _ovStandingView(store, day, reputationBand) {
  var p = OVERSEAS_DEBT_PARAMS.standing;
  var at = _ovNum(day) != null ? Math.floor(day) : _ovDay();
  var raw = _ovStandingRaw(store);
  var score = _ovStandingScoreAt(store, at);
  var history = raw && Array.isArray(raw.history) ? raw.history
    .filter(function (e) {
      return e && typeof e === 'object' && _ovNum(e.day) != null &&
        _ovNum(e.delta) != null && _ovNum(e.scoreAfter) != null;
    }).map(function (e) {
      return { day: Math.floor(e.day), kind: e.kind || '',
        label: typeof e.label === 'string' ? e.label : '',
        delta: Math.round(e.delta),
        scoreAfter: Math.max(p.minScore,
          Math.min(p.maxScore, Math.round(e.scoreAfter))) };
    }) : [];
  var last = history.length ? history[history.length - 1] : null;
  var deltaRaw = _ovStandingGuestDelta(score);
  var band = Math.max(0, Math.min(3, Math.floor(reputationBand || 0)));
  var applied = band > 0 ? 0 : deltaRaw;
  var pct = Math.round(Math.abs(deltaRaw) * 1000) / 10;
  /* 记下的分数对不上的照 v2.75 标注：暂无的按中性收好
   * 不编精确数，已修正的明说修正过。 */
  var recorded = _ovHistoryStandingView(store);
  var text;
  if (recorded.status === 'unknown') {
    text = recorded.text + '来客不受影响。';
  } else if (!raw) {
    text = '本地口碑分 ' + p.neutralScore + ' 分（中性）：还没做过' +
      '本地公益、品控投入或本地口碑活动，来客不受影响。';
  } else {
    text = '本地口碑分 ' + score + ' 分（中性 ' + p.neutralScore + ' 分）' +
      (last ? '，上回是' + _ovDateTxt(last.day) + last.label +
        (last.delta >= 0 ? '涨了 ' + last.delta : '跌了 ' + (-last.delta)) +
        ' 分' : '') + '。' +
      (band > 0
        ? '眼下信誉还在收紧或慢慢缓，来客先按眼下档位算，长期分不叠加；' +
          '回到平常后' + (deltaRaw > 0 ? '来客约多 ' + pct + '%'
            : deltaRaw < 0 ? '来客约少 ' + pct + '%' : '来客不受影响') + '。'
        : deltaRaw > 0 ? '街坊认这家店，来客约多 ' + pct + '%。'
        : deltaRaw < 0 ? '本地人心里还有些疙瘩，来客约少 ' + pct + '%。'
        : '眼下回到中性，来客不受影响。') +
      '久不维护会慢慢回到中性。' +
      (recorded.status === 'corrected' ? recorded.text : '');
  }
  var trend = _ovStandingTrend(raw, history, score, at);
  return { tracked: !!raw || recorded.status === 'unknown' ||
      recorded.status === 'corrected',
    standingStatus: recorded.status,
    recordedScore: recorded.score,
    score: score, neutralScore: p.neutralScore,
    updatedDay: raw ? Math.floor(raw.updatedDay) : null,
    guestDelta: applied, guestDeltaRaw: deltaRaw,
    guestDeltaCap: p.guestDeltaCap,
    distanceFromNeutral: trend.distanceFromNeutral,
    distanceText: trend.distanceText,
    trend: trend,
    historyArchive: trend.historyArchive,
    archivedHistoryCount: trend.archivedHistoryCount,
    retainedHistoryCount: trend.retainedHistoryCount,
    history: history, lastEvent: last, text: text };
}
/* 涨跌一笔分（动手时才调用）：先按久不维护回落到这天，
 * 再加减，封顶封底，来历逐笔记下。create 为真时没记过分
 * 的店从中性起记（做活动时）；跌分只罚已经记了分的店，
 * 没做过活动的店恒中性，不因欠账落键。 */
function _ovStandingApply(store, day, delta, kind, label, create) {
  var p = OVERSEAS_DEBT_PARAMS.standing;
  var raw = _ovStandingRaw(store);
  if (!raw && !create) return null;
  var before = _ovStandingScoreAt(store, day);
  var after = Math.max(p.minScore, Math.min(p.maxScore, before + delta));
  var history = raw && Array.isArray(raw.history) ? raw.history.slice() : [];
  history.push({ day: Math.floor(day), kind: kind, label: label,
    delta: after - before, scoreAfter: after });
  /* 留最近 60 笔，更早的折进累计归档（v2.66），旧归档
   * 接着折不丢；没挤过的店不落归档键。 */
  var archive = _ovStandingArchiveNorm(raw ? raw.historyArchive : null);
  if (history.length > p.historyCap) {
    archive = _ovStandingArchiveFold(archive,
      history.slice(0, history.length - p.historyCap));
    history = history.slice(history.length - p.historyCap);
  }
  store.localStanding = { score: after, updatedDay: Math.floor(day),
    history: history };
  if (_ovStandingArchiveHas(archive)) {
    store.localStanding.historyArchive = archive;
  }
  return { scoreBefore: before, scoreAfter: after, delta: after - before };
}
/* 欠账拖进档位后还清/谈妥展期：按当时档位跌一笔分，一轮
 * 欠账只跌这一回（展期里还清不再跌，见 _ovRepayDebt）。 */
function _ovStandingDebtDrop(store, day, band) {
  if (!_ovStandingRaw(store) || !(band > 0)) return null;
  var p = OVERSEAS_DEBT_PARAMS.standing;
  return _ovStandingApply(store, day, -p.debtDropPerBand * band, 'debt',
    '欠账拖久了，本地人心里记了一笔', false);
}
/* ---- 活动投入回报复盘（v2.64，只读不动钱） ----
 * 按每一轮恢复的小账回头看：花了多少、提前了多少天；恢复
 * 走完后，再对照要是不做活动按原日子慢慢缓，来客平均约
 * 少几成、多等多少天。对照按记下的起始档位与逐回提前的
 * 日子现算，不拿估算顶替；早先没记下当时档位的活动只报
 * 花费与提前天数，对照标暂无。 */
function _ovEpisodeStatus(ep, store, day) {
  if (ep.interruptedDay != null) return 'interrupted';
  if (ep.completedDay != null) return 'completed';
  if (day >= ep.currentFullDay) return 'completed';
  if (store && store.status === 'closed') return 'closed';
  return 'recovering';
}
function _ovEpisodeComparison(ep, completedDay) {
  if (!ep.snapshotKnown || ep.originalFullDay == null ||
      completedDay == null) return null;
  var per = OVERSEAS_DEBT_PARAMS.recoveryDaysPerBand;
  var factors = OVERSEAS_DEBT_PARAMS.trafficFactors;
  var bandAt = function (d, startDay) {
    return Math.max(0, ep.fromBand -
      Math.floor(Math.max(0, d - startDay) / per));
  };
  var counterDays = Math.max(0, ep.originalFullDay - ep.startDay);
  var actualDays = Math.max(0, completedDay - ep.startDay);
  var counterShort = 0, actualShort = 0, d, advanced;
  for (d = ep.startDay; d < ep.originalFullDay; d++) {
    counterShort += 1 - factors[bandAt(d, ep.startDay)];
  }
  for (d = ep.startDay; d < completedDay; d++) {
    advanced = 0;
    ep.boosts.forEach(function (b) {
      if (b.day <= d) advanced += b.advanceDays;
    });
    actualShort += 1 - factors[bandAt(d, ep.startDay - advanced)];
  }
  var pct = function (short, days) {
    return days > 0 ? Math.round(short / days * 1000) / 10 : 0;
  };
  return { actualDays: actualDays, counterfactualDays: counterDays,
    actualShortfallPct: pct(actualShort, actualDays),
    counterfactualShortfallPct: pct(counterShort, counterDays),
    actualGuestDaysLost: Math.round(actualShort * 100) / 100,
    counterfactualGuestDaysLost: Math.round(counterShort * 100) / 100,
    savedGuestDays: Math.round((counterShort - actualShort) * 100) / 100 };
}
function _ovReputationReview(store, day) {
  var at = _ovNum(day) != null ? Math.floor(day) : _ovDay();
  var state = _ovReputationBoostState(store);
  /* 更早轮次的累计归档（v2.66）：轮次编号接着归档往下
   * 数，归档的轮数与提前天数进总数，不重号不丢数。 */
  var archive = state.episodeArchive;
  var archiveView = _ovEpisodeArchiveView(archive);
  var archivedCount = archiveView ? archive.count : 0;
  var episodes = state.episodes.map(function (ep, epIdx) {
    var status = _ovEpisodeStatus(ep, store, at);
    var completedDay = status === 'completed'
      ? (ep.completedDay != null ? ep.completedDay : ep.currentFullDay)
      : null;
    var comparison = status === 'completed'
      ? _ovEpisodeComparison(ep, completedDay) : null;
    /* 历轮列示（v2.65）：起止日子与对照直接摆出来，店卡
     * 最近一轮展开、往轮收起来照这个念。没记下当时档位
     * 的、还没走完的，对照一律暂无，不反推。 */
    var endDay = status === 'completed' ? completedDay
      : status === 'interrupted' ? ep.interruptedDay
      : ep.currentFullDay;
    var summaryText = '第 ' + (archivedCount + epIdx + 1) +
      ' 轮：' + _ovDateTxt(ep.startDay) + '信誉开始慢慢缓（当时' + _ovReputationLabel(ep.fromBand) + '），' +
      (status === 'completed'
        ? _ovDateTxt(completedDay) + '完全回到平常'
        : status === 'interrupted'
          ? _ovDateTxt(ep.interruptedDay) + '又欠上新账，这一轮作罢'
          : status === 'closed'
            ? '这家店已经关了，这一轮没走完'
            : '眼下还没走完，预计' + _ovDateTxt(ep.currentFullDay) + '完全回到平常') +
      '；这轮做了 ' + ep.boostCount + ' 回、一共花了 ' +
      _ovMoney(ep.totalCny) + '，完全恢复一共提前了 ' +
      ep.advancedDays + ' 天' +
      (comparison
        ? '；恢复那段日子来客平均约少 ' +
          comparison.actualShortfallPct + '%，要是不做活动、' +
          '按原日子慢慢缓约少 ' +
          comparison.counterfactualShortfallPct + '%。'
        : status === 'completed'
          ? '；当时没记下这一轮开始时的样子，来客对照暂无。'
          : '；这一轮还没走完，来客对照暂无。');
    var text = _ovDateTxt(ep.startDay) + '信誉开始慢慢缓（当时' +
      _ovReputationLabel(ep.fromBand) + '），这轮赶信誉做了 ' +
      ep.boostCount + ' 回、一共花了 ' + _ovMoney(ep.totalCny) +
      '，完全恢复一共提前了 ' + ep.advancedDays + ' 天';
    if (status === 'completed') {
      text += '，' + _ovDateTxt(completedDay) + '已经完全回到平常。';
      text += comparison
        ? '恢复那段日子来客平均约少 ' + comparison.actualShortfallPct +
          '%；要是不做活动、按原日子慢慢缓，要到' + _ovDateTxt(ep.originalFullDay) + '才回到平常，来客平均约少 ' +
          comparison.counterfactualShortfallPct + '%，相当于少丢了约 ' +
          comparison.savedGuestDays + ' 天的平常来客。'
        : '早先的记录没记下这一轮开始时的样子，来客对照暂无。';
    } else if (status === 'interrupted') {
      text += '；' + _ovDateTxt(ep.interruptedDay) + '又欠上新账，这一轮恢复作罢，来客对照暂无。';
    } else if (status === 'closed') {
      text += '；这家店已经关了，这一轮没走完，来客对照暂无。';
    } else {
      text += '，眼下还没完全恢复，到' + _ovDateTxt(ep.currentFullDay) + '回到平常后，再回头看这笔钱花得值不值。';
    }
    return { id: ep.id, roundNo: archivedCount + epIdx + 1,
      isLatest: epIdx === state.episodes.length - 1,
      startDay: ep.startDay, endDay: endDay,
      fromBand: ep.fromBand,
      fromLabel: _ovReputationLabel(ep.fromBand), reason: ep.reason,
      snapshotKnown: ep.snapshotKnown,
      originalFullDay: ep.originalFullDay,
      currentFullDay: ep.currentFullDay,
      totalCny: ep.totalCny, advancedDays: ep.advancedDays,
      boostCount: ep.boostCount, boosts: ep.boosts,
      status: status, completedDay: completedDay,
      interruptedDay: ep.interruptedDay,
      comparison: comparison,
      comparisonKnown: !!comparison,
      actualShortfallPct: comparison
        ? comparison.actualShortfallPct : null,
      counterfactualShortfallPct: comparison
        ? comparison.counterfactualShortfallPct : null,
      summaryText: summaryText, text: text };
  });
  /* 没记进任何一轮小账的活动（早先的记录）：只报花费与
   * 提前天数，当时档位与来客对照暂无，不反推。 */
  var covered = {};
  state.episodes.forEach(function (ep) {
    ep.boosts.forEach(function (b) {
      var k = b.day + '|' + b.kind + '|' + b.amountCny + '|' + b.advanceDays;
      covered[k] = (covered[k] || 0) + 1;
    });
  });
  /* 归档轮次做过的活动也算记进过小账，逐笔记录里还留
   * 着的那几笔不再当早先活动重复算（v2.66）。 */
  (archive.coveredBoosts || []).forEach(function (b) {
    var k = b.day + '|' + b.kind + '|' + b.amountCny + '|' + b.advanceDays;
    covered[k] = (covered[k] || 0) + 1;
  });
  var legacyRecords = state.records.filter(function (r) {
    var k = r.day + '|' + r.kind + '|' + r.amountCny + '|' + r.advanceDays;
    if (covered[k] > 0) { covered[k] -= 1; return false; }
    return true;
  });
  var legacy = legacyRecords.length ? {
    count: legacyRecords.length,
    startDay: Math.min.apply(null, legacyRecords.map(function (r) {
      return r.day; })),
    endDay: Math.max.apply(null, legacyRecords.map(function (r) {
      return r.day; })),
    totalCny: legacyRecords.reduce(function (a, r) {
      return a + r.amountCny; }, 0),
    advancedDays: legacyRecords.reduce(function (a, r) {
      return a + r.advanceDays; }, 0),
    records: legacyRecords, comparison: null, comparisonKnown: false,
    actualShortfallPct: null, counterfactualShortfallPct: null,
    text: '早先赶信誉做过 ' + legacyRecords.length + ' 回、一共花了 ' +
      _ovMoney(legacyRecords.reduce(function (a, r) {
        return a + r.amountCny; }, 0)) + '，一共提前了 ' +
      legacyRecords.reduce(function (a, r) {
        return a + r.advanceDays; }, 0) +
      ' 天；当时没记下信誉在哪一档，来客对照暂无。'
  } : null;
  if (legacy) legacy.summaryText = legacy.text;
  var countBy = function (status) {
    return episodes.filter(function (e) {
      return e.status === status; }).length;
  };
  return { episodes: episodes,
    /* 历轮列示：rounds 最近一轮排最前，earlier 是往轮
     * （最近的往轮排最前），店卡照着展开/收起。 */
    rounds: episodes.slice().reverse(),
    earlier: episodes.slice(0, -1).reverse(),
    episodeCount: archivedCount + episodes.length,
    retainedEpisodeCount: episodes.length,
    archivedEpisodeCount: archivedCount,
    episodeArchive: archiveView,
    completedCount: countBy('completed') +
      (archiveView ? archive.completedCount : 0),
    interruptedCount: countBy('interrupted') +
      (archiveView ? archive.interruptedCount : 0),
    recoveringCount: countBy('recovering'),
    totalAdvancedDays: (archiveView ? archive.advancedDays : 0) +
      episodes.reduce(function (a, e) {
        return a + e.advancedDays; }, 0) +
      (legacy ? legacy.advancedDays : 0),
    legacy: legacy,
    totalCny: state.totalCny, count: state.count,
    latest: episodes.length ? episodes[episodes.length - 1] : null };
}
/* 三类事眼下能不能做、做了预计变成什么样。recovery 为
 * _ovDebtRecoveryView 的结果；只有欠账还清且信誉还在缓
 * 时才算能做，还欠着账（含展期）一律不能靠活动提前。 */
function _ovReputationBoostOptions(store, day, debt, recovery) {
  var state = _ovReputationBoostState(store);
  var recovering = !!(recovery && recovery.active);
  var eligible = recovering && !(debt > 0) &&
    !!store && store.status !== 'closed';
  var options = OVERSEAS_DEBT_PARAMS.reputationBoosts.map(function (k) {
    var lastDay = state.lastDayByKind[k.id];
    var nextAvailableDay = lastDay == null ? null : lastDay + k.cooldownDays;
    var cooling = nextAvailableDay != null && day < nextAvailableDay;
    var effective = recovering
      ? Math.min(k.advanceDays, recovery.daysRemaining) : 0;
    var bandAfter = recovering
      ? Math.max(0, recovery.fromBand - Math.floor(
          (Math.max(0, day - recovery.startDay) + effective) /
          recovery.daysPerBand))
      : 0;
    var remainingAfter = recovering
      ? Math.max(0, recovery.daysRemaining - effective) : 0;
    var standingGain = OVERSEAS_DEBT_PARAMS.standing.gainByKind[k.id] || 0;
    var standingAfter = Math.max(
      OVERSEAS_DEBT_PARAMS.standing.minScore,
      Math.min(OVERSEAS_DEBT_PARAMS.standing.maxScore,
        _ovStandingScoreAt(store, day) + standingGain));
    return { id: k.id, label: k.label, desc: k.desc,
      costCny: k.costCny, advanceDays: k.advanceDays,
      cooldownDays: k.cooldownDays,
      standingGain: standingGain, standingScoreAfter: standingAfter,
      guestFactorAfter: bandAfter > 0
        ? OVERSEAS_DEBT_PARAMS.trafficFactors[bandAfter]
        : Math.round((1 + _ovStandingGuestDelta(standingAfter)) * 10000) /
          10000,
      lastDay: lastDay == null ? null : lastDay,
      nextAvailableDay: cooling ? nextAvailableDay : null,
      coolingDown: cooling,
      canDo: eligible && !cooling,
      effectiveAdvanceDays: effective,
      reputationBandAfter: bandAfter,
      reputationLabelAfter: _ovReputationLabel(bandAfter),
      trafficFactorAfter: OVERSEAS_DEBT_PARAMS.trafficFactors[bandAfter],
      recoveryDaysRemainingAfter: remainingAfter,
      recoveryFullDayAfter: recovering
        ? recovery.fullRecoveryDay - effective : null,
      completesRecovery: recovering && remainingAfter <= 0 };
  });
  return { eligible: eligible, recovering: recovering,
    totalCny: state.totalCny, count: state.count,
    records: state.records, options: options };
}
function _ovDebtInfo(store, day) {
  var at = _ovNum(day) != null ? Math.floor(day) : _ovDay();
  var debt = Math.max(0, Math.round(_ovNum(store && store.debtCny) || 0));
  var tranches = _ovDebtTranchesView(store, at);
  var buckets = { under30Cny: 0, d30Cny: 0, d60Cny: 0, d90Cny: 0 };
  var agedCny = 0, legacyCny = 0;
  tranches.forEach(function (e) {
    var age = Math.max(0, at - e.day);
    if (e.legacy) legacyCny += e.amountCny;
    if (age >= OVERSEAS_DEBT_PARAMS.bandDays[0]) agedCny += e.amountCny;
    if (age >= OVERSEAS_DEBT_PARAMS.bandDays[2]) buckets.d90Cny += e.amountCny;
    else if (age >= OVERSEAS_DEBT_PARAMS.bandDays[1]) buckets.d60Cny += e.amountCny;
    else if (age >= OVERSEAS_DEBT_PARAMS.bandDays[0]) buckets.d30Cny += e.amountCny;
    else buckets.under30Cny += e.amountCny;
  });
  var sinceDay = tranches.length ? tranches[0].day : null;
  var ageDays = sinceDay == null ? null : Math.max(0, at - sinceDay);
  var band = debt > 0 ? _ovDebtBand(ageDays) : 0;
  var extensionUntilDay = store && _ovNum(store.debtExtensionUntilDay) != null
    ? Math.floor(store.debtExtensionUntilDay) : null;
  var extensionActive = debt > 0 && extensionUntilDay != null && at <= extensionUntilDay;
  /* 信誉眼下收紧到哪一档：还欠着账又没展期，按账龄档；
   * 还清了或展期走着，按恢复进度慢慢缓；其余回到平常。 */
  var recovery = _ovDebtRecoveryView(store, at, debt, extensionActive);
  var reputationBand = (debt > 0 && !extensionActive) ? band
    : (recovery && recovery.active ? recovery.currentBand : 0);
  var trafficFactor = OVERSEAS_DEBT_PARAMS.trafficFactors[reputationBand];
  var recoveryText = '';
  if (recovery && recovery.active) {
    recoveryText = '眼下' + _ovReputationLabel(recovery.currentBand) +
      '，来客约少 ' + Math.round((1 - trafficFactor) * 100) +
      '%，当地采购差价还高着；每 ' + recovery.daysPerBand +
      ' 天缓一档，还差 ' + recovery.daysRemaining + ' 天，到' + _ovDateTxt(recovery.fullRecoveryDay) + '完全回到平常。';
  }
  var penaltyPerDayCny = (debt > 0 && !extensionActive && agedCny > 0)
    ? Math.round(agedCny * OVERSEAS_DEBT_PARAMS.penaltyDailyRate) : 0;
  var bandLabels = ['还没满 30 天', '欠满 30 天', '欠满 60 天', '欠满 90 天'];
  var reminder = '';
  if (debt > 0) {
    if (extensionActive) {
      reminder = '已经跟本地供应商和房东谈妥展期，到' + _ovDateTxt(extensionUntilDay) + '为止这段日子不添罚息，本地人先不催。' +
        (recovery && recovery.active
          ? '信誉还没全缓过来：' + recoveryText
          : '本地信誉已经回到平常，来客与采购差价不受影响。') +
        '展期一过还没还清，罚息照旧接着添，本地人又会催紧、' +
        '信誉按账龄重新收紧。';
    } else if (band === 0) {
      reminder = '最久一笔欠了 ' + ageDays + ' 天，还没满 30 天；' +
        '拖满 30 天起，欠满的那截逐日添罚息，本地信誉受损、来客也会变少，' +
        '趁早注资补上或谈个展期。';
    } else {
      reminder = '最久一笔已经欠了 ' + ageDays + ' 天（' + bandLabels[band] +
        '档），本地供应商和房东催得紧：来客约少 ' +
        Math.round((1 - trafficFactor) * 100) +
        '%，当地采购差价跟着抬高，欠满 30 天的那截 ' + _ovMoney(agedCny) +
        ' 逐日添罚息（眼下约每天 ' + _ovMoney(penaltyPerDayCny) +
        '）。注资还清后信誉也不会马上全回来，要每 ' +
        OVERSEAS_DEBT_PARAMS.recoveryDaysPerBand +
        ' 天缓一档慢慢恢复；谈妥展期能先停罚息，信誉同样慢慢缓。';
    }
    if (legacyCny > 0) {
      reminder += '其中 ' + _ovMoney(legacyCny) +
        ' 是旧账，没记下欠下的日子，账龄从记上这笔账那天起算。';
    }
    reminder += '还欠着账时，做本地公益、品控投入或本地口碑活动' +
      '也不能把信誉提前缓回来，先把欠账还清，恢复期里再做才管用。';
  } else if (recovery && recovery.active) {
    reminder = '欠账已经还清了，但本地供应商和房东还盯着这家店，' +
      '信誉要慢慢缓回来。' + recoveryText +
      '想赶一赶，可以做本地公益、品控投入或本地口碑活动，' +
      '花公司现金把完全恢复的日子往前赶。' +
      '这段日子再欠上新账，就按新欠账的账龄重新收紧，不跟这回叠着算。';
  }
  var pauseHint = '';
  if (debt > 0 && store && store.status === 'open') {
    pauseHint = '眼下亏损止不住的话，可以暂停营业止损：暂停后没有营收、' +
      '工资食材不花，但铺面租金照付，欠账的账龄也照样往前走。';
  } else if (debt > 0 && store && store.status === 'paused') {
    pauseHint = '这家店已经暂停营业止损：工资食材不花了，但铺面租金照付，' +
      '欠账的账龄也照样往前走，拖久了罚息与信誉收紧照旧。';
  }
  var feeInfo = _ovDebtNegotiationFeeInfo(store);
  var boosts = _ovReputationBoostOptions(store, at, debt, recovery);
  /* 本地口碑长期分与合并来客（v2.64）：档位与长期分开记，
   * 还在收紧/慢慢缓时来客只按档位（trafficFactor），长期分
   * 不叠加；回到平常后长期分小幅影响来客。guestFactor 是
   * 合并后的单一出口，逐日结算只乘它，别处再乘会双计。 */
  var standing = _ovStandingView(store, at, reputationBand);
  var guestFactor = Math.round((trafficFactor + standing.guestDelta) *
    10000) / 10000;
  var review = _ovReputationReview(store, at);
  return { debtCny: debt, sinceDay: sinceDay, ageDays: ageDays,
    band: band, bandLabel: debt > 0 ? bandLabels[band] : '没有欠账',
    buckets: buckets, agedCny: agedCny, legacyCny: legacyCny,
    tranches: tranches,
    reputationBand: reputationBand,
    reputationLabel: _ovReputationLabel(reputationBand),
    recoveryActive: !!(recovery && recovery.active),
    recoveryFromBand: recovery ? recovery.fromBand : null,
    recoveryBand: recovery && recovery.active ? recovery.currentBand : 0,
    recoveryStartDay: recovery ? recovery.startDay : null,
    recoveryReason: recovery ? recovery.reason : null,
    recoveryDaysPerBand: OVERSEAS_DEBT_PARAMS.recoveryDaysPerBand,
    recoveryFullDay: recovery ? recovery.fullRecoveryDay : null,
    recoveryDaysRemaining: recovery && recovery.active
      ? recovery.daysRemaining : 0,
    recoveryText: recoveryText,
    trafficFactor: trafficFactor,
    premiumUpliftRate: Math.round((1 - trafficFactor) *
      OVERSEAS_DEBT_PARAMS.premiumUpliftShare * 10000) / 10000,
    penaltyDailyRate: OVERSEAS_DEBT_PARAMS.penaltyDailyRate,
    penaltyPerDayCny: penaltyPerDayCny,
    penaltyTotalCny: Math.max(0, Math.round(_ovNum(store && store.debtPenaltyCny) || 0)),
    negotiationFeesTotalCny: Math.max(0,
      Math.round(_ovNum(store && store.debtNegotiationFeesCny) || 0)),
    negotiationCount: Math.max(0,
      Math.floor(_ovNum(store && store.debtNegotiationCount) || 0)),
    negotiationFeeCny: feeInfo.feeCny,
    negotiationFeeTierLabel: feeInfo.tierLabel,
    negotiationFeeBasis: feeInfo.basisText,
    negotiationFeeBreakdown: feeInfo,
    extensionDays: OVERSEAS_DEBT_PARAMS.extensionDays,
    extensionUntilDay: extensionUntilDay, extensionActive: extensionActive,
    reputationBoostEligible: boosts.eligible,
    reputationBoostTotalCny: boosts.totalCny,
    reputationBoostCount: boosts.count,
    reputationBoostOptions: boosts.options,
    reputationBoostRecords: boosts.records,
    standingTracked: standing.tracked,
    standingStatus: standing.standingStatus,
    standingRecordedScore: standing.recordedScore,
    standingScore: standing.score,
    standingNeutralScore: standing.neutralScore,
    standingGuestDelta: standing.guestDelta,
    standingGuestDeltaRaw: standing.guestDeltaRaw,
    standingHistory: standing.history,
    standingLastEvent: standing.lastEvent,
    standingDistanceFromNeutral: standing.distanceFromNeutral,
    standingDistanceText: standing.distanceText,
    standingTrend: standing.trend,
    standingHistoryArchive: standing.historyArchive,
    standingArchivedHistoryCount: standing.archivedHistoryCount,
    standingRetainedHistoryCount: standing.retainedHistoryCount,
    standingText: standing.text,
    guestFactor: guestFactor,
    reputationReview: review,
    reminder: reminder, pauseHint: pauseHint,
    records: store && Array.isArray(store.debtRecords) ? store.debtRecords.slice() : [] };
}
/* 单一出口：本地信誉收紧时来客还剩几成。欠账拖满 30 天起
 * 按账龄档收紧；还清/谈妥展期后每 7 天缓一档，缓完才回到
 * 1；没欠账也没在恢复、查无此店，恒为 1；最多少 15%。
 * 只读不落键。storeId 不填默认第一家未关的店。 */
function overseasDebtTrafficFactor(storeId, day) {
  var o = _ovPeek();
  if (!o) return 1;
  var store = _ovFindAnyStore(o, storeId);
  if (!store) return 1;
  return _ovDebtInfo(store, day).trafficFactor;
}
/* 查无此店时历轮复盘的空样子（v2.65 字段齐全，不编记录）。 */
function _ovEmptyReputationReview() {
  return { episodes: [], rounds: [], earlier: [], episodeCount: 0,
    retainedEpisodeCount: 0, archivedEpisodeCount: 0,
    episodeArchive: null,
    completedCount: 0, interruptedCount: 0, recoveringCount: 0,
    totalAdvancedDays: 0, legacy: null, totalCny: 0, count: 0,
    latest: null };
}
function overseasStoreDebt(storeId, day) {
  var o = _ovPeek();
  var store = o ? _ovFindAnyStore(o, storeId) : null;
  if (!store) {
    return { available: false, storeId: storeId || null, label: null,
      debtCny: null, ageDays: null, band: null, trafficFactor: 1,
      reputationBand: 0, reputationLabel: _ovReputationLabel(0),
      recoveryActive: false, recoveryDaysRemaining: 0,
      reputationBoostEligible: false, reputationBoostTotalCny: 0,
      reputationBoostCount: 0, reputationBoostOptions: [],
      standingTracked: false, standingStatus: 'none',
      standingRecordedScore: null,
      standingScore: OVERSEAS_DEBT_PARAMS.standing.neutralScore,
      standingNeutralScore: OVERSEAS_DEBT_PARAMS.standing.neutralScore,
      standingGuestDelta: 0, standingGuestDeltaRaw: 0,
      standingHistory: [], standingLastEvent: null,
      standingDistanceFromNeutral: 0, standingDistanceText: '正好中性',
      standingTrend: _ovStandingTrend(null, [],
        OVERSEAS_DEBT_PARAMS.standing.neutralScore, 0),
      standingHistoryArchive: null, standingArchivedHistoryCount: 0,
      standingRetainedHistoryCount: 0,
      standingText: '',
      guestFactor: 1,
      reputationReview: _ovEmptyReputationReview(),
      reminder: '', notes: ['这家海外店的欠账暂无。'] };
  }
  var info = _ovDebtInfo(store, day);
  info.available = true;
  info.storeId = store.id || null;
  info.label = _ovStoreLabel(store);
  info.status = store.status || null;
  return info;
}
/* 只读出口（v2.62）：这家店眼下本地信誉收紧到哪一档、恢复
 * 还差多少天。不落键、不动现金；查无此店标暂无。 */
function overseasStoreReputation(storeId, day) {
  var info = overseasStoreDebt(storeId, day);
  if (!info.available) {
    return { available: false, storeId: storeId || null, label: null,
      reputationBand: 0, reputationLabel: _ovReputationLabel(0),
      trafficFactor: 1, premiumUpliftRate: 0, recoveryActive: false,
      recoveryDaysRemaining: 0, recoveryFullDay: null,
      reputationBoostEligible: false, reputationBoostTotalCny: 0,
      reputationBoostCount: 0, reputationBoostOptions: [],
      standingTracked: false, standingStatus: 'none',
      standingRecordedScore: null,
      standingScore: OVERSEAS_DEBT_PARAMS.standing.neutralScore,
      standingNeutralScore: OVERSEAS_DEBT_PARAMS.standing.neutralScore,
      standingGuestDelta: 0, standingGuestDeltaRaw: 0,
      standingHistory: [], standingLastEvent: null,
      standingDistanceFromNeutral: 0, standingDistanceText: '正好中性',
      standingTrend: _ovStandingTrend(null, [],
        OVERSEAS_DEBT_PARAMS.standing.neutralScore, 0),
      standingHistoryArchive: null, standingArchivedHistoryCount: 0,
      standingRetainedHistoryCount: 0,
      standingText: '', guestFactor: 1,
      reputationReview: _ovEmptyReputationReview(),
      text: '', notes: ['这家海外店的本地信誉暂无。'] };
  }
  return { available: true, storeId: info.storeId, label: info.label,
    status: info.status, debtCny: info.debtCny,
    reputationBand: info.reputationBand,
    reputationLabel: info.reputationLabel,
    trafficFactor: info.trafficFactor,
    premiumUpliftRate: info.premiumUpliftRate,
    recoveryActive: info.recoveryActive,
    recoveryFromBand: info.recoveryFromBand,
    recoveryBand: info.recoveryBand,
    recoveryStartDay: info.recoveryStartDay,
    recoveryReason: info.recoveryReason,
    recoveryDaysPerBand: info.recoveryDaysPerBand,
    recoveryFullDay: info.recoveryFullDay,
    recoveryDaysRemaining: info.recoveryDaysRemaining,
    extensionActive: info.extensionActive,
    reputationBoostEligible: info.reputationBoostEligible,
    reputationBoostTotalCny: info.reputationBoostTotalCny,
    reputationBoostCount: info.reputationBoostCount,
    reputationBoostOptions: info.reputationBoostOptions,
    standingTracked: info.standingTracked,
    standingStatus: info.standingStatus,
    standingRecordedScore: info.standingRecordedScore,
    standingScore: info.standingScore,
    standingNeutralScore: info.standingNeutralScore,
    standingGuestDelta: info.standingGuestDelta,
    standingGuestDeltaRaw: info.standingGuestDeltaRaw,
    standingHistory: info.standingHistory,
    standingLastEvent: info.standingLastEvent,
    standingDistanceFromNeutral: info.standingDistanceFromNeutral,
    standingDistanceText: info.standingDistanceText,
    standingTrend: info.standingTrend,
    standingHistoryArchive: info.standingHistoryArchive,
    standingArchivedHistoryCount: info.standingArchivedHistoryCount,
    standingRetainedHistoryCount: info.standingRetainedHistoryCount,
    standingText: info.standingText,
    guestFactor: info.guestFactor,
    reputationReview: info.reputationReview,
    text: info.recoveryActive ? info.recoveryText
      : (info.reputationBand > 0 ? info.reminder
        : '本地信誉回到平常，来客与当地采购差价不受影响。') };
}
/* 只读出口（v2.64）：这家店本地口碑长期分眼下多少分、来历
 * 是什么、合并后来客还剩几成。不落键、不动现金；没做过
 * 活动的店恒中性，查无此店标暂无。 */
function overseasStoreStanding(storeId, day) {
  var info = overseasStoreDebt(storeId, day);
  if (!info.available && storeId) {
    /* 整家账已经合起来留底的那家（v2.75）：记下的本地
     * 口碑分照留底那一行念，暂无/已修正明说，不编数。 */
    var o = _ovPeek();
    var summaryView = o
      ? _ovStoreHistorySummaryView(o.storeHistorySummary) : null;
    var entry = summaryView ? summaryView.entries.filter(
      function (e) { return e.id === storeId; })[0] : null;
    if (entry) {
      var neutral = OVERSEAS_DEBT_PARAMS.standing.neutralScore;
      return { available: true, storeId: entry.id,
        label: entry.label, status: entry.status,
        tracked: entry.standingStatus !== 'none',
        standingStatus: entry.standingStatus,
        recordedScore: entry.standingScore,
        score: entry.standingScore != null
          ? entry.standingScore : neutral,
        neutralScore: neutral, summary: true,
        reputationBand: 0, trafficFactor: 1,
        guestDelta: 0, guestDeltaRaw: 0, guestFactor: 1,
        distanceFromNeutral: entry.standingScore != null
          ? entry.standingScore - neutral : 0,
        distanceText: entry.standingScore == null ? '暂无'
          : entry.standingScore > neutral
            ? '高出中性 ' + (entry.standingScore - neutral) + ' 分'
            : entry.standingScore < neutral
              ? '低于中性 ' + (neutral - entry.standingScore) + ' 分'
              : '正好中性',
        trend: _ovStandingTrend(null, [], neutral, 0),
        historyArchive: null, archivedHistoryCount: 0,
        retainedHistoryCount: 0, history: [], lastEvent: null,
        text: entry.standingText +
          '这家店整家账已经合起来留底，只剩关键数。' };
    }
  }
  if (!info.available) {
    return { available: false, storeId: storeId || null, label: null,
      tracked: false, standingStatus: 'none', recordedScore: null,
      score: OVERSEAS_DEBT_PARAMS.standing.neutralScore,
      neutralScore: OVERSEAS_DEBT_PARAMS.standing.neutralScore,
      guestDelta: 0, guestDeltaRaw: 0, guestFactor: 1,
      distanceFromNeutral: 0, distanceText: '正好中性',
      trend: _ovStandingTrend(null, [],
        OVERSEAS_DEBT_PARAMS.standing.neutralScore, 0),
      historyArchive: null, archivedHistoryCount: 0,
      retainedHistoryCount: 0,
      history: [], lastEvent: null,
      text: '', notes: ['这家海外店的本地口碑分暂无。'] };
  }
  return { available: true, storeId: info.storeId, label: info.label,
    status: info.status, tracked: info.standingTracked,
    standingStatus: info.standingStatus,
    recordedScore: info.standingRecordedScore,
    score: info.standingScore, neutralScore: info.standingNeutralScore,
    reputationBand: info.reputationBand,
    trafficFactor: info.trafficFactor,
    guestDelta: info.standingGuestDelta,
    guestDeltaRaw: info.standingGuestDeltaRaw,
    guestFactor: info.guestFactor,
    distanceFromNeutral: info.standingDistanceFromNeutral,
    distanceText: info.standingDistanceText,
    trend: info.standingTrend,
    historyArchive: info.standingHistoryArchive,
    archivedHistoryCount: info.standingArchivedHistoryCount,
    retainedHistoryCount: info.standingRetainedHistoryCount,
    history: info.standingHistory, lastEvent: info.standingLastEvent,
    text: info.standingText };
}
/* 合并来客单一出口（v2.64）：信誉档位与本地口碑长期分合
 * 并后这家店来客还剩几成。还在收紧/慢慢缓时只按档位、
 * 长期分不叠加，回到平常后长期分小幅增减（封顶约 3%）；
 * 没做过活动恒为档位本身，平常时恒为 1。逐日结算只乘这
 * 个出口，别处再乘 trafficFactor 会双计。只读不落键。 */
function overseasStoreGuestFactor(storeId, day) {
  var o = _ovPeek();
  if (!o) return 1;
  var store = _ovFindAnyStore(o, storeId);
  if (!store) return 1;
  return _ovDebtInfo(store, day).guestFactor;
}
/* 只读出口（v2.64，v2.65 历轮列示）：赶信誉的活动一共
 * 花了多少、提前了多少天，每一轮恢复的起止日子都列出
 * 来（rounds 最近一轮排最前、earlier 是往轮），走完的
 * 那几轮再对照不做活动会少几成来客，没记下当时档位的
 * 对照暂无。只看不动钱、不落键；查无此店标暂无。 */
function overseasStoreReputationReview(storeId, day) {
  var info = overseasStoreDebt(storeId, day);
  if (!info.available) {
    var empty = _ovEmptyReputationReview();
    empty.available = false;
    empty.storeId = storeId || null;
    empty.label = null;
    empty.notes = ['这家海外店赶信誉的记录暂无。'];
    return empty;
  }
  var review = info.reputationReview;
  return { available: true, storeId: info.storeId, label: info.label,
    status: info.status, episodes: review.episodes,
    rounds: review.rounds, earlier: review.earlier,
    episodeCount: review.episodeCount,
    retainedEpisodeCount: review.retainedEpisodeCount,
    archivedEpisodeCount: review.archivedEpisodeCount,
    episodeArchive: review.episodeArchive,
    completedCount: review.completedCount,
    interruptedCount: review.interruptedCount,
    recoveringCount: review.recoveringCount,
    totalAdvancedDays: review.totalAdvancedDays,
    legacy: review.legacy, totalCny: review.totalCny,
    count: review.count, latest: review.latest };
}
function _ovAddDebt(store, amount, day, kind) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return 0;
  var at = _ovNum(day) != null ? Math.floor(day) : _ovDay();
  /* 恢复中又欠上新账：旧恢复作罢，往后按新欠账的账龄重新
   * 收紧，不跟旧档叠着算（罚息添在已有欠账上不算新欠）。
   * 还没缓完就再欠的，本地口碑长期分跌一笔、这一轮恢复
   * 的小账记作罢（v2.64）；已经缓完的日子再欠不算这一轮。 */
  if (!(Math.max(0, Math.round(_ovNum(store.debtCny) || 0)) > 0)) {
    var _rec = store.debtReputationRecovery;
    if (_rec && _ovNum(_rec.startDay) != null &&
        _ovNum(_rec.fromBand) != null) {
      var _fullDay = Math.floor(_rec.startDay) +
        Math.min(3, Math.max(0, Math.floor(_rec.fromBand))) *
        OVERSEAS_DEBT_PARAMS.recoveryDaysPerBand;
      if (at < _fullDay) {
        var _bst = store.debtReputationBoosts;
        if (_bst && Array.isArray(_bst.episodes)) {
          for (var _ei = _bst.episodes.length - 1; _ei >= 0; _ei--) {
            var _ep = _bst.episodes[_ei];
            if (_ep && _ep.completedDay == null &&
                _ep.interruptedDay == null &&
                _ep.currentFullDay === _fullDay &&
                Math.floor(_ep.startDay) -
                  Math.floor(_ovNum(_ep.advancedDays) || 0) ===
                  Math.floor(_rec.startDay)) {
              _ep.interruptedDay = at;
              break;
            }
          }
        }
        if (_ovStandingRaw(store)) {
          _ovStandingApply(store, at,
            -OVERSEAS_DEBT_PARAMS.standing.relapseDrop, 'relapse',
            '信誉还没缓完又欠上新账', false);
        }
      }
    }
    delete store.debtReputationRecovery;
  }
  if (!Array.isArray(store.debtTranches)) store.debtTranches = [];
  var last = store.debtTranches[store.debtTranches.length - 1];
  if (last && last.day === at && (last.kind || 'debt') === (kind || 'debt') && !last.legacy) {
    last.amountCny = Math.round(last.amountCny) + amount;
  } else {
    store.debtTranches.push({ day: at, amountCny: amount,
      kind: kind || 'debt', legacy: false });
  }
  store.debtCny = Math.max(0, Math.round(_ovNum(store.debtCny) || 0)) + amount;
  store.debtSinceDay = store.debtTranches[0].day;
  return amount;
}
/* 还账先还最久的那笔；还清后账龄与展期一并清掉，信誉按
 * 还清那天的档位每 7 天缓一档（展期里已经在缓的照原日子
 * 接着缓，不重新计时；还没满 30 天就还清的不用等）。 */
function _ovRepayDebt(store, amount, day) {
  var debt = Math.max(0, Math.round(_ovNum(store.debtCny) || 0));
  var paid = Math.max(0, Math.min(debt, Math.round(+amount || 0)));
  if (paid <= 0) return 0;
  var at = _ovNum(day) != null ? Math.floor(day) : _ovDay();
  var infoBefore = _ovDebtInfo(store, at);
  if (!Array.isArray(store.debtTranches) ||
      store.debtTranches.reduce(function (a, e) {
        return a + (Math.round(+e.amountCny) || 0);
      }, 0) !== debt) {
    store.debtTranches = _ovDebtTranchesView(store, _ovDay());
  }
  var left = paid;
  while (left > 0 && store.debtTranches.length) {
    var take = Math.min(left, store.debtTranches[0].amountCny);
    store.debtTranches[0].amountCny -= take;
    left -= take;
    if (store.debtTranches[0].amountCny <= 0) store.debtTranches.shift();
  }
  store.debtCny = debt - paid;
  if (store.debtCny <= 0) {
    store.debtCny = 0;
    store.debtTranches = [];
    store.debtExtensionUntilDay = null;
    store.debtRemindedBand = 0;
    if (infoBefore.extensionActive) {
      /* 展期走着时还清：信誉自谈妥那天起已经在慢慢缓（或
       * 已经缓完、或谈妥时本就没收紧），照原日子接着缓，
       * 只把缘由记成已经还清，免得展期没了恢复跟着断掉，
       * 也免得缓完了又按账龄重新计时。 */
      if (infoBefore.recoveryActive && store.debtReputationRecovery) {
        store.debtReputationRecovery.reason = 'cleared';
      } else {
        delete store.debtReputationRecovery;
      }
    } else if (infoBefore.band > 0) {
      store.debtReputationRecovery = { startDay: at,
        fromBand: infoBefore.band, reason: 'cleared' };
      /* 欠账拖进档位才还清：本地口碑长期分按档位跌一笔
       * （只罚记了分的店，没做过活动的恒中性）。 */
      _ovStandingDebtDrop(store, at, infoBefore.band);
    } else {
      delete store.debtReputationRecovery;
    }
  }
  store.debtSinceDay = store.debtTranches.length ? store.debtTranches[0].day : null;
  return paid;
}
/* 逐日罚息与账龄提醒（日界里调用）：只对欠满 30 天的那截
 * 添罚息，展期中冻结；跨进新一档时在出海记录里提醒一次。 */
function _ovAccrueDebtPenalty(o, store, day) {
  var info = _ovDebtInfo(store, day);
  if (!info.debtCny) return 0;
  var label = _ovStoreLabel(store);
  if (info.extensionUntilDay != null && day === info.extensionUntilDay + 1) {
    _ovLog(o, day, label + '跟本地供应商和房东谈的展期到期了，还欠着 ' +
      _ovMoney(info.debtCny) + ' 没还清：从今天起罚息接着添，' +
      '本地信誉也接着收紧，趁早注资补上或再谈一轮。', 0);
  }
  var reminded = Math.max(0, Math.floor(_ovNum(store.debtRemindedBand) || 0));
  if (info.band > reminded && !info.extensionActive) {
    _ovLog(o, day, label + '的欠账拖进新一档：最久一笔欠了 ' + info.ageDays +
      ' 天，一共欠 ' + _ovMoney(info.debtCny) + '。' + info.reminder, 0);
    store.debtRemindedBand = info.band;
  } else if (info.band < reminded) {
    store.debtRemindedBand = info.band;
  }
  if (info.extensionActive || info.agedCny <= 0) return 0;
  var penalty = Math.round(info.agedCny * OVERSEAS_DEBT_PARAMS.penaltyDailyRate);
  if (penalty <= 0) return 0;
  _ovAddDebt(store, penalty, day, 'penalty');
  store.debtPenaltyCny =
    Math.max(0, Math.round(_ovNum(store.debtPenaltyCny) || 0)) + penalty;
  return penalty;
}
/* 母公司注资补欠：真扣公司现金补这家店的欠账（不填金额全清，
 * 填了先清一截），记母公司往来，与集团账下拨同一本账、不与
 * 逐日净额双计。现金不够整笔拒绝、什么都不动；没欠账零变化。 */
function overseasInjectDebtCapital(storeId, amount) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有海外门店，没有欠账可补。' };
  var store = _ovFindAnyStore(o, storeId);
  if (!store) {
    return { ok: false, reason: storeId ? '没有这家海外店。' : '眼下没有海外门店。' };
  }
  var label = _ovStoreLabel(store);
  var debt = Math.max(0, Math.round(_ovNum(store.debtCny) || 0));
  if (!debt) {
    return { ok: false, already: true,
      reason: label + '眼下没有欠账，不用注资补。' };
  }
  var amt = _ovAdvanceAmountArg(amount, debt);
  if (amt == null) return { ok: false, reason: '注资金额要填一个正数，这回什么都没动。' };
  if (amt > debt) {
    return { ok: false, reason: label + '眼下欠账只有 ' + _ovMoney(debt) +
      '，注资 ' + _ovMoney(amt) + ' 超过了欠账，整笔先不注，什么都没动。' };
  }
  if (!_ovCanPay(amt)) return _ovNoCash(amt, '注资补' + label + '欠账的钱');
  if (!_ovSpend(amt, '母公司注资补海外欠账：' + label)) {
    return { ok: false, reason: '注资没扣成，钱没动，欠账照旧。' };
  }
  _ovHeal(o);
  var day = _ovDay();
  var infoBefore = _ovDebtInfo(store, day);
  _ovRepayDebt(store, amt, day);
  store.transferInCny = Math.max(0, Math.round(_ovNum(store.transferInCny) || 0)) + amt;
  if (!Array.isArray(store.transfers)) store.transfers = [];
  store.transfers.push({ id: 'ov-debt-inject-' + day + '-' + store.transfers.length,
    day: day, direction: 'in', amountCny: amt, source: 'debt-injection',
    debtAfterCny: store.debtCny,
    receivableAfterCny: Math.max(0, Math.round(_ovNum(store.receivableCny) || 0)),
    note: '母公司注资补欠账' });
  if (!Array.isArray(store.debtRecords)) store.debtRecords = [];
  store.debtRecords.push({ day: day, kind: 'injection', amountCny: amt,
    debtAfterCny: store.debtCny });
  if (store.debtRecords.length > OVERSEAS_DEBT_PARAMS.recordCap) {
    store.debtRecords.splice(0, store.debtRecords.length - OVERSEAS_DEBT_PARAMS.recordCap);
  }
  var cleared = store.debtCny <= 0;
  var infoAfter = _ovDebtInfo(store, day);
  _ovLog(o, day, '母公司注资 ' + _ovMoney(amt) + ' 补' + label + '的欠账，' +
    '现金真从公司账上扣了，记母公司往来，不算这家店的营收。' +
    (cleared
      ? (infoAfter.recoveryActive
        ? '欠账全清了，但本地供应商和房东还盯着，信誉不会马上全回来：' +
          infoAfter.recoveryText
        : '欠账全清了，本地信誉回到平常，来客与采购差价不受影响。')
      : '还欠 ' + _ovMoney(store.debtCny) + '，最久一笔欠了 ' +
        infoAfter.ageDays + ' 天，账龄照旧往前走。'), amt);
  _ovBump();
  return { ok: true, storeId: store.id, label: label, amountCny: amt,
    debtBeforeCny: debt, debtCny: store.debtCny, cleared: cleared,
    ageDaysBefore: infoBefore.ageDays,
    trafficFactor: infoAfter.trafficFactor,
    reputationBand: infoAfter.reputationBand,
    reputationLabel: infoAfter.reputationLabel,
    recoveryActive: infoAfter.recoveryActive,
    recoveryDaysRemaining: infoAfter.recoveryDaysRemaining,
    recoveryFullDay: infoAfter.recoveryFullDay,
    text: '已注资 ' + _ovMoney(amt) + ' 补' + label + '的欠账，' +
      (cleared
        ? (infoAfter.recoveryActive
          ? '欠账全清了，本地信誉每 ' + infoAfter.recoveryDaysPerBand +
            ' 天缓一档，还差 ' + infoAfter.recoveryDaysRemaining +
            ' 天完全回到平常。'
          : '欠账全清了，本地信誉回到平常。')
        : '还欠 ' + _ovMoney(store.debtCny) + '。') };
}
/* 跟本地供应商与房东谈判展期：真扣谈判费（按欠账分档算，
 * 依据明示），往后 45 天不添罚息，本地信誉从谈妥那天的
 * 档位每 7 天缓一档；欠账本身一分不少，展期中不能重复
 * 谈，谈得越多谈判费越贵。现金不够整笔拒绝、零副作用。 */
function overseasNegotiateDebtExtension(storeId) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有海外门店，没有欠账可谈。' };
  var store = _ovFindAnyStore(o, storeId);
  if (!store) {
    return { ok: false, reason: storeId ? '没有这家海外店。' : '眼下没有海外门店。' };
  }
  var label = _ovStoreLabel(store);
  var day = _ovDay();
  var info = _ovDebtInfo(store, day);
  if (!info.debtCny) {
    return { ok: false, already: true,
      reason: label + '眼下没有欠账，不用跟本地人谈展期。' };
  }
  if (info.extensionActive) {
    return { ok: false, already: true,
      reason: label + '已经谈妥展期到' + _ovDateTxt(info.extensionUntilDay) + '，这段日子不添罚息、本地人先不催，不用重复花谈判费。' };
  }
  var fee = info.negotiationFeeCny;
  if (!_ovCanPay(fee)) return _ovNoCash(fee, '跟本地供应商和房东谈展期的谈判费');
  if (!_ovSpend(fee, '海外欠账谈判展期：' + label)) {
    return { ok: false, reason: '谈判费没扣成，展期先不谈，什么都没动。' };
  }
  _ovHeal(o);
  var untilDay = day + OVERSEAS_DEBT_PARAMS.extensionDays;
  store.debtExtensionUntilDay = untilDay;
  /* 谈妥那天信誉收紧到哪一档，就从哪一档开始每 7 天缓一档；
   * 还没满 30 天就谈妥的信誉本来没收紧，不落恢复键。 */
  if (info.band > 0) {
    store.debtReputationRecovery = { startDay: day,
      fromBand: info.band, reason: 'extension' };
    /* 谈妥展期时按当时档位跌一笔长期分；展期里还清不再
     * 跌第二回，一轮欠账只跌这一回。 */
    _ovStandingDebtDrop(store, day, info.band);
  } else {
    delete store.debtReputationRecovery;
  }
  store.debtNegotiationCount =
    Math.max(0, Math.floor(_ovNum(store.debtNegotiationCount) || 0)) + 1;
  store.debtNegotiationFeesCny =
    Math.max(0, Math.round(_ovNum(store.debtNegotiationFeesCny) || 0)) + fee;
  if (!Array.isArray(store.debtRecords)) store.debtRecords = [];
  store.debtRecords.push({ day: day, kind: 'extension', amountCny: fee,
    debtAfterCny: store.debtCny, extensionUntilDay: untilDay });
  if (store.debtRecords.length > OVERSEAS_DEBT_PARAMS.recordCap) {
    store.debtRecords.splice(0, store.debtRecords.length - OVERSEAS_DEBT_PARAMS.recordCap);
  }
  var infoAfter = _ovDebtInfo(store, day);
  _ovLog(o, day, '跟' + label + '的本地供应商和房东谈妥了展期，谈判费 ' +
    _ovMoney(fee) + ' 已付（' + info.negotiationFeeBasis + '）欠账 ' +
    _ovMoney(store.debtCny) +
    ' 一分不少，但到' + _ovDateTxt(untilDay) + '为止这 ' +
    OVERSEAS_DEBT_PARAMS.extensionDays +
    ' 天不添罚息，本地人先不催。' +
    (infoAfter.recoveryActive
      ? '信誉不会马上全回来：' + infoAfter.recoveryText
      : '本地信誉回到平常，来客与采购差价不受影响。') +
    '展期里把欠账还上最好，拖过展期还没还清，罚息照旧接着添、' +
    '信誉按账龄重新收紧，再谈一轮谈判费更贵。', fee);
  _ovBump();
  return { ok: true, storeId: store.id, label: label, feeCny: fee,
    feeBasis: info.negotiationFeeBasis,
    feeTierLabel: info.negotiationFeeTierLabel,
    debtCny: store.debtCny, extensionUntilDay: untilDay,
    extensionDays: OVERSEAS_DEBT_PARAMS.extensionDays,
    negotiationCount: store.debtNegotiationCount,
    nextNegotiationFeeCny: _ovDebtNegotiationFee(store),
    trafficFactor: infoAfter.trafficFactor,
    reputationBand: infoAfter.reputationBand,
    reputationLabel: infoAfter.reputationLabel,
    recoveryActive: infoAfter.recoveryActive,
    recoveryDaysRemaining: infoAfter.recoveryDaysRemaining,
    recoveryFullDay: infoAfter.recoveryFullDay,
    text: '已跟本地供应商和房东谈妥展期到' + _ovDateTxt(untilDay) + '，谈判费 ' +
      _ovMoney(fee) + ' 已付，这段日子不添罚息、本地人先不催' +
      (infoAfter.recoveryActive
        ? '，本地信誉每 ' + infoAfter.recoveryDaysPerBand +
          ' 天缓一档，还差 ' + infoAfter.recoveryDaysRemaining +
          ' 天完全回到平常。'
        : '。') };
}

/* 本地公益 / 品控投入 / 本地口碑活动（v2.63）：欠账还清、
 * 信誉还在慢慢缓的店，老板亲手花公司现金把完全恢复的
 * 日子往前赶。钱真扣公司现金，不动店里口袋、不记欠账，
 * 逐店累计（debtReputationBoosts.totalCny）在累计贡献与
 * 本月账里扣，与逐日净额、周转金预拨分开记、不双计。
 * 还欠着账时（谈妥展期也算）一律拦截，不能靠做活动把
 * 信誉提前缓回来；信誉回到平常后无需再做；同类冷却没
 * 到、现金不够，整笔拒绝、什么都不动（连新键都不落）。
 * 提前的天数封顶不超过还差的天数，信誉最多回到平常。 */
function overseasBoostReputation(storeId, kind) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有海外门店，没有信誉要赶。' };
  var store = _ovFindAnyStore(o, storeId);
  if (!store) {
    return { ok: false, reason: storeId ? '没有这家海外店。' : '眼下没有海外门店。' };
  }
  var def = _ovReputationBoostKind(kind);
  if (!def) {
    return { ok: false, reason: '想做哪一类先说清：' +
      OVERSEAS_DEBT_PARAMS.reputationBoosts.map(function (b) {
        return '「' + b.label + '」';
      }).join('、') + '，这回什么都没动。' };
  }
  var label = _ovStoreLabel(store);
  var day = _ovDay();
  var info = _ovDebtInfo(store, day);
  if (store.status === 'closed') {
    return { ok: false, reason: label + '已经关店了，不用再做' +
      def.label + '赶信誉，什么都没动。' };
  }
  if (info.debtCny > 0) {
    return { ok: false, reason: label + '还欠着 ' + _ovMoney(info.debtCny) +
      (info.extensionActive
        ? '（已经谈妥展期到' + _ovDateTxt(info.extensionUntilDay) + '）'
        : '') +
      '，还欠着账时做' + def.label +
      '也不能把信誉提前缓回来。先把欠账还清，信誉恢复期里再做才管用，' +
      '这回什么都没动。' };
  }
  if (!info.recoveryActive) {
    return { ok: false, already: true,
      reason: label + '的本地信誉已经回到平常，来客与采购差价不受影响，' +
        '眼下无需再做' + def.label + '，什么都没动。' };
  }
  var opt = null;
  info.reputationBoostOptions.forEach(function (x) {
    if (x.id === kind) opt = x;
  });
  if (opt && opt.coolingDown) {
    return { ok: false, cooldown: true,
      reason: label + '的' + def.label + _ovDateTxt(opt.lastDay) + '刚做过，同类要隔 ' + def.cooldownDays + ' 天，' + _ovDateTxt(opt.nextAvailableDay) + '之后再做；眼下可以换一类，' +
        '这回什么都没动。' };
  }
  if (!_ovCanPay(def.costCny)) {
    return _ovNoCash(def.costCny, '给' + label + '做' + def.label + '的钱');
  }
  if (!_ovSpend(def.costCny, '海外信誉加速恢复·' + def.label + '：' + label)) {
    return { ok: false, reason: def.label + '的钱没扣成，这回先不做，什么都没动。' };
  }
  _ovHeal(o);
  /* 把恢复的起始日子往前挪实际提前的天数，档位与完全恢
   * 复的日子照旧按每 7 天缓一档算；提前封顶不超过还差
   * 的天数，缓完就把恢复记录清掉、入口关闭。 */
  var effective = Math.min(def.advanceDays, info.recoveryDaysRemaining);
  var rec = store.debtReputationRecovery;
  if (rec && _ovNum(rec.startDay) != null) {
    rec.startDay = Math.floor(rec.startDay) - effective;
  }
  var state = _ovReputationBoostState(store);
  /* 本地口碑长期分涨一笔（v2.64）：没记过分的店从中性起
   * 记；还在恢复时长期分先不影响来客，回到平常后才算。 */
  var standingGain = OVERSEAS_DEBT_PARAMS.standing.gainByKind[kind] || 0;
  var standingChange = _ovStandingApply(store, day, standingGain, kind,
    '做了' + def.label, true);
  var bandAfter = opt ? opt.reputationBandAfter : info.reputationBand;
  var fullDayAfter = info.recoveryFullDay - effective;
  state.totalCny += def.costCny;
  state.count += 1;
  state.lastDayByKind[kind] = day;
  state.records.push({ day: day, kind: kind, amountCny: def.costCny,
    advanceDays: effective,
    bandBefore: info.reputationBand, bandAfter: bandAfter,
    recoveryDaysRemainingBefore: info.recoveryDaysRemaining,
    recoveryFullDayBefore: info.recoveryFullDay,
    recoveryFullDayAfter: fullDayAfter,
    standingScoreAfter: standingChange ? standingChange.scoreAfter : null });
  if (state.records.length > OVERSEAS_DEBT_PARAMS.reputationBoostRecordCap) {
    state.records = state.records.slice(
      state.records.length - OVERSEAS_DEBT_PARAMS.reputationBoostRecordCap);
  }
  /* 这一轮恢复的小账（v2.64 复盘）：对得上眼下这轮恢复的
   * 就接着记，对不上就新开一轮。恢复的起始日子会被活动
   * 往前挪，所以拿「小账起始日子减已提前天数」对眼下
   * 恢复的起始日子。早先已经在这一轮做过活动、却没留
   * 小账的（旧档），这一轮开始时的样子记不全，对照标
   * 暂无，不反推。 */
  var episode = null;
  for (var _ei2 = state.episodes.length - 1; _ei2 >= 0; _ei2--) {
    var _cand = state.episodes[_ei2];
    if (_cand.completedDay == null && _cand.interruptedDay == null &&
        _cand.fromBand === info.recoveryFromBand &&
        _cand.currentFullDay === info.recoveryFullDay &&
        _cand.startDay - _cand.advancedDays === info.recoveryStartDay) {
      episode = _cand;
      break;
    }
  }
  if (!episode) {
    var _priorThisRound = state.records.slice(0, -1).some(function (r) {
      return r.day >= info.recoveryStartDay;
    });
    episode = { id: 'ep-' + info.recoveryStartDay + '-' +
        info.recoveryFromBand + '-' +
        ((state.episodeArchive ? state.episodeArchive.count : 0) +
          state.episodes.length + 1),
      startDay: info.recoveryStartDay, fromBand: info.recoveryFromBand,
      reason: info.recoveryReason || 'cleared',
      snapshotKnown: !_priorThisRound,
      originalFullDay: _priorThisRound ? null : info.recoveryFullDay,
      currentFullDay: info.recoveryFullDay,
      totalCny: 0, advancedDays: 0, boostCount: 0,
      completedDay: null, interruptedDay: null, boosts: [] };
    state.episodes.push(episode);
    /* 留最近 24 轮，更早的折进累计归档（v2.66），来客
     * 对照一并折进汇总（v2.67），逐轮起止日子一并留
     * （v2.68，v2.69 归档逐轮日子扩到最近 48 轮）。 */
    if (state.episodes.length >
        OVERSEAS_DEBT_PARAMS.reputationEpisodeCap) {
      var _foldedNow = state.episodes.slice(0,
        state.episodes.length -
        OVERSEAS_DEBT_PARAMS.reputationEpisodeCap);
      state.episodeArchive = _ovEpisodeArchiveFold(
        state.episodeArchive, _foldedNow, day, store.status);
      state.episodes = state.episodes.slice(_foldedNow.length);
    }
  }
  episode.totalCny += def.costCny;
  episode.advancedDays += effective;
  episode.boostCount += 1;
  episode.currentFullDay = fullDayAfter;
  episode.boosts.push({ day: day, kind: kind, amountCny: def.costCny,
    advanceDays: effective, bandBefore: info.reputationBand,
    bandAfter: bandAfter });
  /* 归档对子只留逐笔记录里还留着的；没归档过的不落键。 */
  state.episodeArchive = _ovEpisodeArchivePrune(
    state.episodeArchive, state.records);
  if (!_ovEpisodeArchiveHas(state.episodeArchive)) {
    delete state.episodeArchive;
  }
  store.debtReputationBoosts = state;
  var infoAfter = _ovDebtInfo(store, day);
  var completed = !infoAfter.recoveryActive &&
    infoAfter.reputationBand <= 0;
  if (completed) {
    delete store.debtReputationRecovery;
    episode.completedDay = day;
  }
  infoAfter = _ovDebtInfo(store, day);
  _ovLog(o, day, '给' + label + '做了' + def.label + '，花了 ' +
    _ovMoney(def.costCny) + '，钱真从公司账上扣了，不动店里口袋、' +
    '不算这家店的营收。' + def.desc +
    '本地信誉完全恢复的日子提前了 ' + effective + ' 天' +
    (effective < def.advanceDays
      ? '（本来能提前 ' + def.advanceDays + ' 天，眼下只差 ' +
        info.recoveryDaysRemaining + ' 天，提前到平常为止）' : '') +
    (completed
      ? '，本地信誉已经回到平常，眼下无需再做。'
      : '：眼下' + infoAfter.reputationLabel + '，来客约少 ' +
        Math.round((1 - infoAfter.trafficFactor) * 100) +
        '%，还差 ' + infoAfter.recoveryDaysRemaining + ' 天，到' + _ovDateTxt(infoAfter.recoveryFullDay) + '完全回到平常。') +
    (standingChange
      ? '本地口碑分涨到 ' + standingChange.scoreAfter + ' 分（中性 ' +
        OVERSEAS_DEBT_PARAMS.standing.neutralScore + ' 分）' +
        (completed ? '，街坊认这家店，来客会多一点。'
          : '，信誉回到平常后街坊认这家店，来客会多一点。')
      : '') +
    '同类' + def.label + '要隔 ' + def.cooldownDays + ' 天，' + _ovDateTxt((day + def.cooldownDays)) + '之后才能再做。', def.costCny);
  _ovBump();
  return { ok: true, storeId: store.id, label: label,
    kind: kind, kindLabel: def.label, costCny: def.costCny,
    advanceDays: def.advanceDays, effectiveAdvanceDays: effective,
    cooldownDays: def.cooldownDays,
    nextAvailableDay: day + def.cooldownDays,
    trafficFactorBefore: info.trafficFactor,
    trafficFactor: infoAfter.trafficFactor,
    reputationBandBefore: info.reputationBand,
    reputationBand: infoAfter.reputationBand,
    reputationLabel: infoAfter.reputationLabel,
    recoveryActive: infoAfter.recoveryActive,
    recoveryDaysRemainingBefore: info.recoveryDaysRemaining,
    recoveryDaysRemaining: infoAfter.recoveryDaysRemaining,
    recoveryFullDay: completed ? day : infoAfter.recoveryFullDay,
    recoveryComplete: completed,
    reputationBoostTotalCny: state.totalCny,
    reputationBoostCount: state.count,
    standingScoreBefore: standingChange ? standingChange.scoreBefore : null,
    standingScore: infoAfter.standingScore,
    standingGain: standingChange ? standingChange.delta : 0,
    guestFactorBefore: info.guestFactor,
    guestFactor: infoAfter.guestFactor,
    reputationEpisodeId: episode.id,
    text: '已给' + label + '做' + def.label + '，花了 ' +
      _ovMoney(def.costCny) + '（公司现金），本地信誉完全恢复提前了 ' +
      effective + ' 天' +
      (completed
        ? '，已经回到平常，眼下无需再做。'
        : '，还差 ' + infoAfter.recoveryDaysRemaining + ' 天，到' + _ovDateTxt(infoAfter.recoveryFullDay) + '完全回到平常。') };
}

/* ================= 首店开业与经营（v2.55） ================= */
/* 关店要花的钱：遣散两个月团队工资 + 退租一个月租金，开店时定下的
 * 租金与工资底数算，界面提前明示。 */
function _ovCloseCost(store) {
  var severance = Math.round((_ovNum(store.laborMonth) || 0) * OVERSEAS_CLOSE_SEVERANCE_MONTHS);
  var leaseExit = Math.round((_ovNum(store.rentMonth) || 0) * OVERSEAS_CLOSE_LEASE_MONTHS);
  return { severance: severance, leaseExit: leaseExit, total: severance + leaseExit };
}
/* 该付的钱真付，顺序写死：先花店里口袋的周转金（预拨时已经
 * 从公司现金出去过，这会儿不再扣一遍），不够再从公司现金付，
 * 还不够记欠账明示，不藏账。返回 { pocketUsed, paid, debtAdded }，
 * 三者相加 = amount；paid 只是公司现金真付的那截。 */
function _ovPayOrDebt(store, amount, why, day) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return { pocketUsed: 0, paid: 0, debtAdded: 0 };
  var pocket = Math.max(0, Math.round(_ovNum(store.workingCashCny) || 0));
  var pocketUsed = Math.min(pocket, amount);
  var rest = amount - pocketUsed;
  var cash = _ovCash();
  var paid = Math.max(0, Math.min(cash == null ? 0 : cash, rest));
  if (paid > 0 && !_ovSpend(paid, why)) paid = 0;
  var debtAdded = rest - paid;
  if (pocketUsed > 0) store.workingCashCny = pocket - pocketUsed;
  if (debtAdded > 0) _ovAddDebt(store, debtAdded, day, 'debt');
  return { pocketUsed: pocketUsed, paid: paid, debtAdded: debtAdded };
}
/* 供应链月费从店里口袋付（v2.60）：先花口袋里的周转金
 * （预拨时已经从公司现金出去过，这会儿不再扣一遍），口袋
 * 不够的部分记这家店欠账明示，往后盈利先还；不再直接扣
 * 公司现金。月费逐店累计进 monthlyFeesCny，累计贡献里扣
 * 掉这一截，与预拨/归还对平、不双计。返回
 * { pocketUsed, debtAdded }，两者相加 = amount。 */
function _ovPayMonthlyFeeFromPocket(store, amount, day) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return { pocketUsed: 0, debtAdded: 0 };
  var pocket = Math.max(0, Math.round(_ovNum(store.workingCashCny) || 0));
  var pocketUsed = Math.min(pocket, amount);
  var debtAdded = amount - pocketUsed;
  if (pocketUsed > 0) store.workingCashCny = pocket - pocketUsed;
  if (debtAdded > 0) _ovAddDebt(store, debtAdded, day, 'monthly-fee');
  store.monthlyFeesCny =
    Math.max(0, Math.round(_ovNum(store.monthlyFeesCny) || 0)) + amount;
  return { pocketUsed: pocketUsed, debtAdded: debtAdded };
}
function _ovMonthlyFeePayText(label, amount, r, store) {
  var parts = [];
  if (r.pocketUsed > 0) {
    parts.push(label + '口袋里付了 ' + _ovMoney(r.pocketUsed) +
      '（口袋还剩 ' + _ovMoney(store.workingCashCny) + '）');
  }
  if (r.debtAdded > 0) {
    parts.push((r.pocketUsed > 0 ? '口袋不够，余下 ' : label + '口袋里没钱，') +
      _ovMoney(r.debtAdded) + ' 记成这家店的欠账（一共欠 ' +
      _ovMoney(store.debtCny) + '，往后盈利先还）');
  }
  return parts.join('，');
}
/* 跨境线路月费：同市场几家店共用只收一次，按家数平摊到各店
 * 口袋/欠账（余数记第一家）；对应的店还没开业时先记在线路
 * 账上欠着，店开业时整笔转到店里欠账。没扣公司现金。 */
function _ovChargeSupplyMonthlyFee(o, supply, day) {
  var fee = Math.round(+supply.monthlyFee || 0);
  var stores = _ovLiveStores(o).filter(function (st) {
    return st.marketId === supply.marketId;
  });
  if (!stores.length) {
    supply.feeDebtCny =
      Math.max(0, Math.round(_ovNum(supply.feeDebtCny) || 0)) + fee;
    return { pocketUsed: 0, debtAdded: fee, lineDebt: true, shares: [],
      feeDebtCny: supply.feeDebtCny,
      text: '这条线路对应的店还没开业，店里口袋无从付，这 ' + _ovMoney(fee) +
        ' 先记在线路账上欠着（一共欠 ' + _ovMoney(supply.feeDebtCny) +
        '），店开业时转到店里欠账；没扣公司现金。' };
  }
  var share = Math.floor(fee / stores.length);
  var remainder = fee - share * stores.length;
  var pocketUsed = 0, debtAdded = 0, shares = [], texts = [];
  stores.forEach(function (st, idx) {
    var amt = share + (idx === 0 ? remainder : 0);
    var r = _ovPayMonthlyFeeFromPocket(st, amt, day);
    pocketUsed += r.pocketUsed; debtAdded += r.debtAdded;
    shares.push({ storeId: st.id, label: _ovStoreLabel(st), amount: amt,
      pocketUsed: r.pocketUsed, debtAdded: r.debtAdded, debtCny: st.debtCny });
    texts.push((stores.length > 1
      ? _ovStoreLabel(st) + '摊 ' + _ovMoney(amt) + '，' : '') +
      _ovMonthlyFeePayText(_ovStoreLabel(st), amt, r, st));
  });
  return { pocketUsed: pocketUsed, debtAdded: debtAdded, lineDebt: false,
    shares: shares, feeDebtCny: Math.max(0, Math.round(_ovNum(supply.feeDebtCny) || 0)),
    text: texts.join('；') + '。没扣公司现金。' };
}
/* 当日净额（人民币）真进/真出现金，抵扣顺序写死不双计：
 * 盈利先还欠账，再自动归还欠母公司的周转金预拨，余下才进公司
 * 现金；亏损先花店里口袋的周转金，不够再从公司现金付、还不够
 * 记欠账。对平关系：netCny = cashDeltaCny + debtRepaidCny
 * - debtAddedCny - pocketUsedCny + receivableAddedCny
 * （自动归还的那截已经含在 cashDeltaCny 里，不另加一遍）。 */
function _ovApplyNetCny(store, netCny, why, day) {
  var out = { cashDeltaCny: 0, debtAddedCny: 0, debtRepaidCny: 0,
    receivableAddedCny: 0, pocketUsedCny: 0, advanceRepaidCny: 0 };
  netCny = Math.round(+netCny || 0);
  if (netCny > 0) {
    out.debtRepaidCny = _ovRepayDebt(store, Math.min(store.debtCny, netCny), day);
    var rest = netCny - out.debtRepaidCny;
    if (rest > 0) {
      var advancePart = Math.min(
        Math.max(0, Math.round(_ovNum(store.advanceOutstandingCny) || 0)), rest);
      if (_ovEarn(rest, why)) {
        out.cashDeltaCny = rest;
        if (advancePart > 0) {
          store.advanceOutstandingCny -= advancePart;
          store.advanceAutoRepaidCny =
            Math.max(0, Math.round(_ovNum(store.advanceAutoRepaidCny) || 0)) + advancePart;
          out.advanceRepaidCny = advancePart;
        }
      } else {
        /* 钱没能进公司现金：整截记盈利待收，预拨先不算归还，
         * 往后盈利或亲手收回时再结，不重复算这笔盈利。 */
        store.receivableCny += rest;
        out.receivableAddedCny = rest;
      }
    }
  } else if (netCny < 0) {
    var r = _ovPayOrDebt(store, -netCny, why, day);
    out.cashDeltaCny = -r.paid;
    out.debtAddedCny = r.debtAdded;
    out.pocketUsedCny = r.pocketUsed;
  }
  return out;
}
/* 筹备完成、待择日开业时老板亲手开业：开业费真扣，现金不够整笔
 * 拒绝、什么都不改。租金/工资/口味/竞争按最新调研报告定下来，
 * 本地团队人数与月薪一并定下，往后逐日结算照这个底数走。
 * 第二家、第三家同样走这里，开出来是独立一家店、独立一本账。 */
function overseasOpenStore() {
  var o = _ovPeek();
  if (!o || !o.prep) return { ok: false, reason: '眼下没有筹备好的海外门店，先把筹备走完再谈开业。' };
  _ovHeal(o);
  var p = o.prep, m = _ovMarket(p.marketId), label = _ovPrepLabel(p);
  if (p.openedStoreId) {
    return { ok: false, already: true, reason: label + '已经开业了，不用重复开。' };
  }
  if (p.status !== 'ready') {
    return { ok: false, reason: label + '还没筹备完（四步走完才行），眼下开不了业。' };
  }
  if (_ovLiveStores(o).length >= OVERSEAS_MAX_STORES) {
    return { ok: false, reason: '海外已经有三家店在开着，先把这三家安顿好，' +
      '眼下不再开第四家；真想再开，得先关掉一家。' };
  }
  if (!_ovCanPay(OVERSEAS_OPEN_COST)) return _ovNoCash(OVERSEAS_OPEN_COST, label + '的开业费');
  if (!_ovSpend(OVERSEAS_OPEN_COST, '海外门店开业：' + label)) {
    return { ok: false, reason: '开业费没扣成，这回先不开业，什么都没动。' };
  }
  var day = _ovDay();
  var report = (o.research && o.research[m.id] && o.research[m.id].report) || null;
  var rentMonth = report && _ovNum(report.rentMonth) != null ? report.rentMonth : m.rentMonth;
  var laborMonth = report && _ovNum(report.laborMonth) != null ? report.laborMonth : m.laborMonth;
  var store = {
    id: 'ov-store-' + p.ordinal, storeNo: p.ordinal,
    marketId: m.id, status: 'open', openedDay: day,
    currency: m.currency, currencyLabel: m.currencyLabel, fxBase: m.fxBase,
    rentMonth: rentMonth, laborMonth: laborMonth,
    tasteFit: report && _ovNum(report.tasteFit) != null ? report.tasteFit : m.tasteFit,
    competition: report && _ovNum(report.competition) != null ? report.competition : m.competition,
    sizeYi: report && _ovNum(report.sizeYi) != null ? report.sizeYi : m.sizeYi,
    teamSize: m.teamSize, wageMonth: Math.round(laborMonth / m.teamSize),
    openCost: OVERSEAS_OPEN_COST, debtCny: 0, receivableCny: 0,
    /* 筹备四步花费开业时抄进店账，往后筹备记录留档腾挪也不丢；
     * 区域办公室设立费还没分到这家，先记零，设立时再添。 */
    prepSpentCny: Math.round(p.spent || 0),
    prepStages: (Array.isArray(p.history) ? p.history : []).map(function (e) {
      return { stageId: e.stageId, label: e.label, cost: Math.round(+e.cost) || 0,
        startedDay: _ovNum(e.startedDay), doneDay: _ovNum(e.doneDay) };
    }),
    prepStartedDay: _ovNum(p.startedDay), prepReadyDay: _ovNum(p.readyDay),
    regionSetupAllocCny: 0,
    transfers: [], transferInCny: 0, transferOutCny: 0,
    workingCashCny: 0, advanceOutstandingCny: 0, advanceGivenCny: 0,
    monthlyFeesCny: 0,
    debtTranches: [], debtSinceDay: null, debtPenaltyCny: 0,
    debtNegotiationFeesCny: 0, debtNegotiationCount: 0,
    debtExtensionUntilDay: null, debtRemindedBand: 0, debtRecords: [],
    advanceRecalledCny: 0, advanceAutoRepaidCny: 0, advanceRecords: [],
    lastSettledDay: day, pausedDay: null, closedDay: null, closeCost: 0,
    localization: { tier: 'original', pendingTier: null, fromTier: null,
      transitionStartDay: null, effectiveDay: null, lastAdjustCost: 0 },
    localSupply: null,
    ledger: [], totals: { days: 0, revenueCny: 0, costCny: 0, netCny: 0, cashDeltaCny: 0,
      revenueFx: 0, costFx: 0, netFx: 0 }
  };
  /* 线路账上欠着的月费（店没开业时记下的）整笔转到这家店
   * 欠账，月费累计一并记上，贡献对平不缺这一截。 */
  var lineForStore = _ovSupplyFor(o, m.id);
  var transferredFeeDebt = lineForStore
    ? Math.max(0, Math.round(_ovNum(lineForStore.feeDebtCny) || 0)) : 0;
  if (transferredFeeDebt > 0) {
    _ovAddDebt(store, transferredFeeDebt, day, 'monthly-fee');
    store.monthlyFeesCny += transferredFeeDebt;
    lineForStore.feeDebtCny = 0;
  }
  o.stores.push(store);
  o.store = o.stores[0];
  p.openedStoreId = store.id;
  var rate = overseasFxRate(m.id, day);
  var supplyLive = !!_ovActiveSupplyFor(o, m.id);
  _ovLog(o, day, label + '开业了，开业费 ' + _ovMoney(OVERSEAS_OPEN_COST) +
    ' 已付。本地团队 ' + m.teamSize + ' 人，月工资一共约 ' + _ovMoney(laborMonth) +
    '；店里收 ' + m.currencyLabel + '（' + m.currency + '），今日汇率 ' +
    _ovRateText(m, rate) + '。' + (supplyLive
      ? '国内的料走跨境线路送，关税运费按实际货量进每日账。'
      : '眼下没有走着的跨境线路，食材先在当地采购，价钱比国内送过去高 ' +
        Math.round(OVERSEAS_LOCAL_PREMIUM * 100) + '%，这笔差价进每日账。') +
    (transferredFeeDebt > 0
      ? '开业前线路账上欠着的月费 ' + _ovMoney(transferredFeeDebt) +
        ' 转到这家店欠账，往后盈利先还。' : '') +
    '明日起逐日结算进账，这家店的账单独记。', OVERSEAS_OPEN_COST);
  _ovBump();
  return { ok: true, storeId: store.id, storeNo: store.storeNo, label: label,
    marketId: m.id, openedDay: day, cost: OVERSEAS_OPEN_COST,
    currency: m.currency, currencyLabel: m.currencyLabel, rate: rate,
    teamSize: m.teamSize, wageMonth: store.wageMonth, laborMonth: laborMonth,
    rentMonth: rentMonth, transferredFeeDebtCny: transferredFeeDebt,
    debtCny: store.debtCny,
    text: label + '开业了，开业费 ' + _ovMoney(OVERSEAS_OPEN_COST) +
      ' 已付，明日起逐日结算。' };
}
function overseasPauseStore(storeId) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有开业的海外门店。' };
  _ovHeal(o);
  var s = _ovFindStore(o, storeId);
  if (!s) return { ok: false, reason: storeId ? '没有这家海外店。' : '眼下没有开业的海外门店。' };
  var label = _ovStoreLabel(s);
  if (s.status === 'paused') return { ok: false, already: true, reason: label + '已经暂停营业了。' };
  if (s.status === 'closed') return { ok: false, reason: label + '已经关了。' };
  var day = _ovDay();
  var debtInfo = _ovDebtInfo(s, day);
  s.status = 'paused';
  s.pausedDay = day;
  _ovLog(o, day, label + '暂停营业。暂停期间没有营收，团队工资和食材也不花，' +
    '但铺面租金照付（每月 ' + _ovMoney(s.rentMonth) + '，逐日扣），恢复营业随时可以。' +
    '其他海外店照常营业，不受影响。' +
    (debtInfo.debtCny > 0
      ? '这家店还欠着 ' + _ovMoney(debtInfo.debtCny) +
        '，暂停营业止得住亏损，欠账的账龄照样往前走（最久一笔欠了 ' +
        debtInfo.ageDays + ' 天），拖满 30 天罚息与本地信誉收紧照旧，' +
        '注资补欠或谈展期在店卡上办。' : ''), 0);
  _ovBump();
  return { ok: true, storeId: s.id, debtCny: debtInfo.debtCny,
    text: label + '暂停营业，租金照付，恢复随时可以。' +
      (debtInfo.debtCny > 0
        ? '还欠着 ' + _ovMoney(debtInfo.debtCny) +
          '，欠账账龄照样往前走，记得注资补上或谈展期。' : '') };
}
function overseasResumeStore(storeId) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有开业的海外门店。' };
  _ovHeal(o);
  var s = _ovFindStore(o, storeId);
  if (!s) return { ok: false, reason: storeId ? '没有这家海外店。' : '眼下没有开业的海外门店。' };
  var label = _ovStoreLabel(s);
  if (s.status === 'open') return { ok: false, already: true, reason: label + '正在营业，不用恢复。' };
  if (s.status === 'closed') return { ok: false, reason: label + '已经关了，恢复不了；想再来得重新筹备。' };
  var day = _ovDay();
  s.status = 'open';
  s.pausedDay = null;
  _ovLog(o, day, label + '恢复营业，明日起照常逐日结算。', 0);
  _ovBump();
  return { ok: true, storeId: s.id, text: label + '恢复营业了。' };
}
/* 关店（逐店独立）：遣散与退租先花店里口袋的周转金，再从公司
 * 现金付，现金不够的部分记欠账明示（收摊不被现金卡住，但账
 * 不藏）；口袋里剩下的周转金自动收回母公司，还欠着的预拨
 * 留在账上明示。本地供应链跟着停，跨境线路没别的店在用才停，
 * 往后不再结算，记录留档。 */
function overseasCloseStore(storeId) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有开业的海外门店。' };
  _ovHeal(o);
  var s = _ovFindStore(o, storeId);
  if (!s) return { ok: false, reason: storeId ? '没有这家海外店。' : '眼下没有开业的海外门店。' };
  var m = _ovMarket(s.marketId), label = _ovStoreLabel(s);
  if (s.status === 'closed') return { ok: false, already: true, reason: label + '已经关了。' };
  var day = _ovDay();
  var cc = _ovCloseCost(s);
  var r = _ovPayOrDebt(s, cc.total, '海外门店关店：' + label + '（遣散与退租）', day);
  s.status = 'closed';
  s.closedDay = day;
  s.pausedDay = null;
  s.closeCost = cc.total;
  s.closeSeveranceCny = cc.severance;
  s.closeLeaseExitCny = cc.leaseExit;
  s.closePaidCny = r.paid;
  s.closeDebtCny = r.debtAdded;
  s.closePocketPaidCny = r.pocketUsed;
  /* 口袋里剩下的周转金自动收回母公司；钱没能进公司现金时记
   * 盈利待收等着收，预拨欠账相应结掉，不重复算。 */
  var pocketLeft = Math.max(0, Math.round(_ovNum(s.workingCashCny) || 0));
  var pocketReturned = 0, pocketReceivable = 0;
  if (pocketLeft > 0) {
    if (_ovEarn(pocketLeft, '海外门店关店收回周转金：' + label)) {
      pocketReturned = pocketLeft;
      s.advanceRecalledCny += pocketLeft;
    } else {
      pocketReceivable = pocketLeft;
      s.receivableCny += pocketLeft;
    }
    s.workingCashCny = 0;
    s.advanceOutstandingCny = Math.max(0, s.advanceOutstandingCny - pocketLeft);
    s.advanceRecords.push({ id: 'ov-advance-' + day + '-close-' + s.advanceRecords.length,
      day: day, kind: 'close-return', amountCny: pocketLeft,
      cashMoved: pocketReturned > 0,
      workingCashAfterCny: 0, outstandingAfterCny: s.advanceOutstandingCny });
    if (s.advanceRecords.length > OVERSEAS_WORKING_RECORD_CAP) {
      s.advanceRecords.splice(0, s.advanceRecords.length - OVERSEAS_WORKING_RECORD_CAP);
    }
  }
  var notes = '';
  if (s.localSupply && s.localSupply.status !== 'stopped') {
    s.localSupply.status = 'stopped';
    s.localSupply.stoppedReason = '店关了，本地供应链跟着停了';
    s.localSupply.stoppedDay = day;
    notes += '这家店的本地供应链也停了，往后不再扣维护费。';
  }
  var line = _ovSupplyFor(o, s.marketId);
  var lineStillUsed = _ovLiveStores(o).some(function (st) { return st.marketId === s.marketId; }) ||
    (_ovPrepActive(o) && o.prep.marketId === s.marketId);
  if (line && line.status !== 'stopped' && !lineStillUsed) {
    line.status = 'stopped';
    line.stoppedReason = '店关了，线路跟着停了';
    line.stoppedDay = day;
    notes += '给这家店送货的线路也停了，往后不再扣维护费。';
  } else if (line && line.status !== 'stopped') {
    notes += m.name + '的送货线路还有别的店在用，照常走着。';
  }
  if (o.regionOffice && o.regionOffice.status === 'active' &&
      _ovLiveStores(o).length < 2) {
    notes += '海外只剩一家店，区域办公室的协同先停了，月运营费照扣；' +
      '不想留着可以撤销。';
  }
  _ovLog(o, day, label + '关了。遣散本地团队 ' + s.teamSize + ' 人花 ' +
    _ovMoney(cc.severance) + '，退租花 ' + _ovMoney(cc.leaseExit) + '，一共 ' +
    _ovMoney(cc.total) + '：' +
    (r.pocketUsed > 0 ? '店里周转金先抵了 ' + _ovMoney(r.pocketUsed) + '，' : '') +
    '现金付了 ' + _ovMoney(r.paid) +
    (r.debtAdded > 0 ? '，还欠 ' + _ovMoney(r.debtAdded) + ' 记在账上，往后有钱先还这笔。' : '，全付清了。') +
    (pocketReturned > 0 ? '口袋里剩下的周转金 ' + _ovMoney(pocketReturned) + ' 已收回母公司。' : '') +
    (pocketReceivable > 0 ? '口袋里剩下的周转金 ' + _ovMoney(pocketReceivable) +
      ' 没能进到公司现金，记在账上等着收。' : '') +
    (s.advanceOutstandingCny > 0 ? '这家店还欠母公司预拨的周转金 ' +
      _ovMoney(s.advanceOutstandingCny) + '，记在账上。' : '') +
    notes + '这家店的账留档，不再结算。', r.paid);
  _ovBump();
  return { ok: true, storeId: s.id, label: label, marketId: m.id, closedDay: day,
    closeCost: cc.total, severance: cc.severance, leaseExit: cc.leaseExit,
    paid: r.paid, pocketUsed: r.pocketUsed, debtAdded: r.debtAdded, debtCny: s.debtCny,
    workingCashReturnedCny: pocketReturned, workingCashReceivableCny: pocketReceivable,
    advanceOutstandingCny: s.advanceOutstandingCny,
    text: label + '关了，遣散与退租一共 ' + _ovMoney(cc.total) +
      (r.pocketUsed > 0 ? '，店里周转金先抵了 ' + _ovMoney(r.pocketUsed) : '') +
      '，现金付了 ' + _ovMoney(r.paid) +
      (r.debtAdded > 0 ? '，还欠 ' + _ovMoney(r.debtAdded) + ' 记在账上。' : '，全付清了。') +
      (pocketReturned > 0 ? '剩下的周转金 ' + _ovMoney(pocketReturned) + ' 已收回母公司。' : '') };
}

/* ================= 海外区域办公室 ================= */
function overseasSetupRegionOffice() {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '海外还没有店，先把店开起来再说区域办公室。' };
  _ovHeal(o);
  var live = _ovLiveStores(o);
  if (live.length < 2) {
    return { ok: false, reason: '海外未关的店满两家才能设立区域办公室，眼下只有 ' +
      live.length + ' 家。' };
  }
  if (o.regionOffice && o.regionOffice.status === 'active') {
    return { ok: false, already: true, reason: '海外区域办公室已经设立了，不用重复花钱。' };
  }
  if (!_ovCanPay(OVERSEAS_REGION_SETUP_COST)) {
    return _ovNoCash(OVERSEAS_REGION_SETUP_COST, '海外区域办公室的设立费');
  }
  if (!_ovSpend(OVERSEAS_REGION_SETUP_COST, '海外区域办公室设立')) {
    return { ok: false, reason: '设立费没扣成，区域办公室先不设立，什么都没动。' };
  }
  var day = _ovDay();
  var carriedDebt = 0;
  if (o.regionOffice) {
    /* 撤销时没还清的运营费欠账带到新办公室，账不因为重设就没了。 */
    carriedDebt = o.regionOffice.debtCny || 0;
    o.regionHistory.push(o.regionOffice);
    o.regionOffice = null;
  }
  /* 设立费按眼下未关的店平摊记账（零头分给排前面的店，一分不差
   * 对回设立费），各店账上同步添一笔，集团账逐家对平用。 */
  var allocBase = Math.floor(OVERSEAS_REGION_SETUP_COST / live.length);
  var allocRest = OVERSEAS_REGION_SETUP_COST - allocBase * live.length;
  var allocations = live.map(function (st5, idx) {
    return { storeId: st5.id, label: _ovStoreLabel(st5),
      amountCny: allocBase + (idx < allocRest ? 1 : 0), day: day };
  });
  allocations.forEach(function (al) {
    var st6 = _ovFindStore(o, al.storeId);
    if (st6 && _ovNum(st6.regionSetupAllocCny) != null) {
      st6.regionSetupAllocCny += al.amountCny;
    }
    /* 旧店账上分摊是暂无的仍留暂无：这次分了多少在办公室记录里，
     * 但早先那次没记录，累计仍算不全，不拿这次的数冒充累计。 */
  });
  o.regionOffice = { status: 'active', openedDay: day,
    setupCost: OVERSEAS_REGION_SETUP_COST, monthlyFee: OVERSEAS_REGION_MONTHLY_FEE,
    nextChargeDay: day + 30, totalPaid: OVERSEAS_REGION_SETUP_COST,
    debtCny: carriedDebt, closedDay: null, allocations: allocations };
  _ovLog(o, day, '海外区域办公室设立了，设立费 ' + _ovMoney(OVERSEAS_REGION_SETUP_COST) +
    ' 已付，往后每 30 天运营费 ' + _ovMoney(OVERSEAS_REGION_MONTHLY_FEE) +
    '，下回' + _ovDateTxt((day + 30)) + '扣。' + _ovCountWord(live.length) +
    '家店的采买、排班和账目由区域办公室统筹，每天省下' + _ovCountWord(live.length) +
    '家租金工资的约 ' + Math.round(OVERSEAS_REGION_SAVING_RATE * 100) +
    '%，' + _ovCountWord(live.length) + '家合计封顶 ' +
    _ovMoney(OVERSEAS_REGION_SAVING_CAP_DAY) +
    '，逐日进各店的账。' + (carriedDebt > 0
      ? '上回撤销时还欠着运营费 ' + _ovMoney(carriedDebt) +
        '，这笔账带过来了，还清前协同先停着。' : ''), OVERSEAS_REGION_SETUP_COST);
  _ovBump();
  return { ok: true, openedDay: day, setupCost: OVERSEAS_REGION_SETUP_COST,
    monthlyFee: OVERSEAS_REGION_MONTHLY_FEE, nextChargeDay: day + 30,
    debtCny: carriedDebt, allocations: allocations,
    text: '海外区域办公室设立了，设立费 ' + _ovMoney(OVERSEAS_REGION_SETUP_COST) + ' 已付。' };
}
function overseasCloseRegionOffice() {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有海外区域办公室。' };
  _ovHeal(o);
  var ro = o.regionOffice;
  if (!ro || ro.status !== 'active') return { ok: false, reason: '眼下没有设立着的海外区域办公室。' };
  var day = _ovDay();
  ro.status = 'closed';
  ro.closedDay = day;
  _ovLog(o, day, '海外区域办公室撤销了，设立费和已经付过的运营费不退，往后不再扣运营费，' +
    '各家店的协同节省也停了。' +
    (ro.debtCny > 0 ? '还欠着运营费 ' + _ovMoney(ro.debtCny) + '，记在账上，撤销了也得还。' : ''),
    0);
  _ovBump();
  return { ok: true, closedDay: day, debtCny: ro.debtCny,
    text: '海外区域办公室撤销了，往后不再扣运营费。' +
      (ro.debtCny > 0 ? '还欠 ' + _ovMoney(ro.debtCny) + ' 记在账上。' : '') };
}
function overseasRepayRegionDebt(amount) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有海外区域办公室。' };
  _ovHeal(o);
  var ro = o.regionOffice;
  if (!ro || !(ro.debtCny > 0)) return { ok: false, reason: '区域办公室眼下没欠账，不用还。' };
  var cash = _ovCash();
  var want = _ovNum(amount) != null && amount > 0 ? Math.round(amount) : ro.debtCny;
  var paid = Math.max(0, Math.min(cash == null ? 0 : cash, ro.debtCny, want));
  if (paid <= 0) {
    return { ok: false, reason: '账上现金不够还区域办公室的欠账（欠 ' +
      _ovMoney(ro.debtCny) + '，眼下 ' + _ovMoney(cash) + '），这笔先不还，什么都没动。' };
  }
  if (!_ovSpend(paid, '海外区域办公室欠账偿还')) {
    return { ok: false, reason: '欠账没还成，什么都没动。' };
  }
  ro.debtCny -= paid;
  ro.totalPaid += paid;
  _ovLog(o, _ovDay(), '还了区域办公室欠账 ' + _ovMoney(paid) +
    (ro.debtCny > 0 ? '，还欠 ' + _ovMoney(ro.debtCny) + '，欠账没还清前协同先停着。'
      : '，欠账还清了，协同照常。'), paid);
  _ovBump();
  return { ok: true, paid: paid, debtCny: ro.debtCny,
    text: '还了 ' + _ovMoney(paid) + (ro.debtCny > 0
      ? '，还欠 ' + _ovMoney(ro.debtCny) + '。' : '，欠账还清了。') };
}
/* 区域协同当天各店省多少（人民币）：租金工资的 4%，各家合计
 * 封顶 ¥1,500、只算一次（三家时同样封顶），超了按各店原数比例摊。
 * 办公室没设立、
 * 已撤销、欠着运营费、或未关的店不到两家时，一分不省。 */
function _ovRegionSavingCnyByStore(o, day) {
  var out = {};
  var ro = o && o.regionOffice;
  if (!ro || ro.status !== 'active' || ro.debtCny > 0) return out;
  var live = _ovLiveStores(o).filter(function (s) {
    return day > s.openedDay && day > s.lastSettledDay;
  });
  if (_ovLiveStores(o).length < 2 || !live.length) return out;
  var raw = {}, total = 0;
  live.forEach(function (s) {
    var base = (s.rentMonth + (s.status === 'paused' ? 0 : s.laborMonth)) / 30;
    raw[s.id] = base * OVERSEAS_REGION_SAVING_RATE;
    total += raw[s.id];
  });
  var scale = total > OVERSEAS_REGION_SAVING_CAP_DAY
    ? OVERSEAS_REGION_SAVING_CAP_DAY / total : 1;
  live.forEach(function (s) { out[s.id] = raw[s.id] * scale; });
  return out;
}

/* ================= 本地化菜单 ================= */
/* 某天这家店实际用的档位：过渡期里客流与当地采购占比从旧档
 * 一天天挪到新档，到了生效日就是新档。只算不改状态。 */
function _ovLocalizationAt(store, day) {
  var loc = store.localization || { tier: 'original' };
  var cur = _ovTier(loc.tier) || OVERSEAS_LOCALIZATION_TIERS[0];
  if (loc.pendingTier && loc.effectiveDay != null && day < loc.effectiveDay) {
    var to = _ovTier(loc.pendingTier);
    var from = _ovTier(loc.fromTier) || cur;
    var span = Math.max(1, loc.effectiveDay - (loc.transitionStartDay || day));
    var progress = Math.max(0, Math.min(1, (day - (loc.transitionStartDay || day)) / span));
    return { tier: cur.id, tierLabel: cur.label, pendingTier: to.id,
      pendingLabel: to.label, transitioning: true, effectiveDay: loc.effectiveDay,
      progress: progress,
      guestFactor: from.guestFactor + (to.guestFactor - from.guestFactor) * progress,
      localShare: from.localShare + (to.localShare - from.localShare) * progress };
  }
  var eff = (loc.pendingTier && loc.effectiveDay != null && day >= loc.effectiveDay)
    ? (_ovTier(loc.pendingTier) || cur) : cur;
  return { tier: eff.id, tierLabel: eff.label, pendingTier: null, pendingLabel: null,
    transitioning: false, effectiveDay: null, progress: 1,
    guestFactor: eff.guestFactor, localShare: eff.localShare };
}
function overseasSetLocalization(tierId, storeId) {
  var tier = _ovTier(tierId);
  if (!tier) return { ok: false, reason: '没有这一档菜单。' };
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有开业的海外门店。' };
  _ovHeal(o);
  var s = _ovFindStore(o, storeId);
  if (!s) return { ok: false, reason: storeId ? '没有这家海外店。' : '眼下没有开业的海外门店。' };
  var label = _ovStoreLabel(s);
  if (s.status === 'closed') return { ok: false, reason: label + '已经关了，菜单不用再调。' };
  var day = _ovDay();
  var at = _ovLocalizationAt(s, day);
  if (at.transitioning) {
    return { ok: false, already: true,
      reason: label + '的菜单正从「' + at.tierLabel + '」往「' + at.pendingLabel +
        '」过渡，' + _ovDateTxt(at.effectiveDay) + '过渡完，过渡中先不再改。' };
  }
  if (at.tier === tier.id) {
    return { ok: false, already: true, reason: label + '眼下就是「' + tier.label + '」档，不用重复花钱。' };
  }
  if (!_ovCanPay(tier.adjustCost)) return _ovNoCash(tier.adjustCost, label + '菜单改成「' + tier.label + '」的调整费');
  if (!_ovSpend(tier.adjustCost, '海外门店菜单调整：' + label + ' · ' + tier.label)) {
    return { ok: false, reason: '调整费没扣成，菜单先不改，什么都没动。' };
  }
  /* 过渡期已满但还没结算落档的，先把旧档落定再记新过渡。 */
  s.localization.tier = at.tier;
  s.localization.fromTier = at.tier;
  s.localization.pendingTier = tier.id;
  s.localization.transitionStartDay = day;
  s.localization.effectiveDay = day + OVERSEAS_LOCALIZATION_TRANSITION_DAYS;
  s.localization.lastAdjustCost = tier.adjustCost;
  _ovLog(o, day, label + '的菜单从「' + at.tierLabel + '」改成「' + tier.label +
    '」，调整费 ' + _ovMoney(tier.adjustCost) + ' 已付（试菜、换菜单、培训伙计）。' +
    '新菜单用 ' + OVERSEAS_LOCALIZATION_TRANSITION_DAYS + ' 天慢慢过渡，' + _ovDateTxt(s.localization.effectiveDay) + '完全按新档走：客人估算' +
    (tier.guestFactor > 1 ? '多约 ' + Math.round((tier.guestFactor - 1) * 100) + '%'
      : '照原样') + '，食材约 ' + Math.round(tier.localShare * 100) + '% 在当地买。',
    tier.adjustCost);
  _ovBump();
  return { ok: true, storeId: s.id, label: label, tier: tier.id, tierLabel: tier.label,
    cost: tier.adjustCost, effectiveDay: s.localization.effectiveDay,
    text: label + '菜单改成「' + tier.label + '」了，调整费 ' + _ovMoney(tier.adjustCost) +
      ' 已付，' + _ovDateTxt(s.localization.effectiveDay) + '完全按新档走。' };
}

/* ================= 本地供应链（本地仓 / 本地供应商） ================= */
function overseasBuildLocalSupply(kindId, storeId) {
  var kind = _ovLocalKind(kindId);
  if (!kind) return { ok: false, reason: '没有这一档本地供应链。' };
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有开业的海外门店。' };
  _ovHeal(o);
  var s = _ovFindStore(o, storeId);
  if (!s) return { ok: false, reason: storeId ? '没有这家海外店。' : '眼下没有开业的海外门店。' };
  var label = _ovStoreLabel(s);
  if (s.status === 'closed') return { ok: false, reason: label + '已经关了，不用再搭本地供应链。' };
  if (s.localSupply && s.localSupply.status !== 'stopped') {
    var cur = _ovLocalKind(s.localSupply.kind);
    return { ok: false, already: true,
      reason: label + '已经有' + cur.label + '了，先停用它再换。' };
  }
  if (!_ovCanPay(kind.buildCost)) return _ovNoCash(kind.buildCost, label + '的' + kind.label + '搭建费');
  if (!_ovSpend(kind.buildCost, '海外门店本地供应链搭建：' + label + ' · ' + kind.label)) {
    return { ok: false, reason: '搭建费没扣成，本地供应链先不搭，什么都没动。' };
  }
  var day = _ovDay();
  s.localSupply = { kind: kind.id, status: 'active', builtDay: day,
    buildCost: kind.buildCost, monthlyFee: kind.monthlyFee,
    nextChargeDay: day + 30, totalPaid: kind.buildCost, stoppedReason: '', stoppedDay: null };
  _ovLog(o, day, '给' + label + '搭好了' + kind.label + '，搭建花了 ' +
    _ovMoney(kind.buildCost) + '，往后每 30 天维护费 ' + _ovMoney(kind.monthlyFee) +
    '，从这家店口袋付、口袋不够记欠账，不直接扣公司现金，下回' + _ovDateTxt((day + 30)) + '扣。往后至少 ' +
    Math.round(kind.localShareFloor * 100) + '% 的食材在当地买，当地买的那部分价钱只比' +
    '国内送贵约 ' + Math.round(kind.premiumRate * 100) + '%（没搭时贵 ' +
    Math.round(OVERSEAS_LOCAL_PREMIUM * 100) + '%）；跨境送的那部分才算关税运费，' +
    '两边分开记。', kind.buildCost);
  _ovBump();
  return { ok: true, storeId: s.id, label: label, kind: kind.id, kindLabel: kind.label,
    buildCost: kind.buildCost, monthlyFee: kind.monthlyFee, nextChargeDay: day + 30,
    text: label + '的' + kind.label + '搭好了，搭建 ' + _ovMoney(kind.buildCost) +
      ' 已付，维护费每 30 天 ' + _ovMoney(kind.monthlyFee) +
      '，从这家店口袋付、口袋不够记欠账。' };
}
function overseasStopLocalSupply(storeId) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有开业的海外门店。' };
  _ovHeal(o);
  var s = _ovFindStore(o, storeId);
  if (!s || !s.localSupply) return { ok: false, reason: '这家店眼下没有搭好的本地供应链。' };
  var label = _ovStoreLabel(s), kind = _ovLocalKind(s.localSupply.kind);
  if (s.localSupply.status === 'stopped') {
    return { ok: false, already: true, reason: label + '的' + kind.label + '已经停用了。' };
  }
  var day = _ovDay();
  s.localSupply.status = 'stopped';
  s.localSupply.stoppedReason = '老板亲手停的';
  s.localSupply.stoppedDay = day;
  _ovLog(o, day, label + '的' + kind.label + '停用了，往后不再扣维护费，搭建花掉的 ' +
    _ovMoney(s.localSupply.buildCost) + ' 不退；当地买的食材价钱回到贵 ' +
    Math.round(OVERSEAS_LOCAL_PREMIUM * 100) + '%。', 0);
  _ovBump();
  return { ok: true, storeId: s.id, text: label + '的' + kind.label + '停用了，往后不再扣维护费。' };
}
function overseasResumeLocalSupply(storeId) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有开业的海外门店。' };
  _ovHeal(o);
  var s = _ovFindStore(o, storeId);
  if (!s || !s.localSupply) return { ok: false, reason: '这家店眼下没有搭好的本地供应链。' };
  var label = _ovStoreLabel(s), kind = _ovLocalKind(s.localSupply.kind);
  if (s.status === 'closed') return { ok: false, reason: label + '已经关了，本地供应链恢复不了。' };
  if (s.localSupply.status === 'active') {
    return { ok: false, already: true, reason: label + '的' + kind.label + '正在走着，不用恢复。' };
  }
  /* 恢复先付的一个月维护费从这家店口袋付、口袋不够记欠账，
   * 不再直接扣公司现金。 */
  var day = _ovDay();
  var feePay = _ovPayMonthlyFeeFromPocket(s, s.localSupply.monthlyFee, day);
  var feeText = _ovMonthlyFeePayText(label, s.localSupply.monthlyFee, feePay, s);
  s.localSupply.status = 'active';
  s.localSupply.stoppedReason = '';
  s.localSupply.stoppedDay = null;
  s.localSupply.totalPaid += s.localSupply.monthlyFee;
  s.localSupply.nextChargeDay = day + 30;
  _ovLog(o, day, label + '的' + kind.label + '恢复了，先付了一个月维护费 ' +
    _ovMoney(s.localSupply.monthlyFee) + '：' + feeText +
    '。没扣公司现金。下回' + _ovDateTxt(s.localSupply.nextChargeDay) + '扣。', 0);
  _ovBump();
  return { ok: true, storeId: s.id, monthlyFee: s.localSupply.monthlyFee,
    nextChargeDay: s.localSupply.nextChargeDay,
    pocketUsed: feePay.pocketUsed, debtAdded: feePay.debtAdded, debtCny: s.debtCny,
    text: label + '的' + kind.label + '恢复了，一个月维护费 ' +
      _ovMoney(s.localSupply.monthlyFee) + '：' + feeText + '。没扣公司现金。' };
}

/* 逐日结算一家店一天（营业或暂停）：外币营收与成本按底数和确定性
 * 日波动演算，净额按当日汇率折人民币真进/真出现金，逐日账留痕。
 * 营业日营收底数：铺面月租折日租的三倍打底，口味越对路、竞争越
 * 松、市场越大营收越高，本地化档位再带客流估算；新店头一个月
 * 慢慢养客（七成半起、三十天养满）；当日再带 ±15% 的确定性日
 * 波动。食材货值约占营收三成二，分两边记：当地买的那部分付
 * 本地采购差价（没搭本地供应链高 25%，本地仓高 8%、本地供应商
 * 高 15%），跨境送的那部分才算关税与运费（关税按货值乘当地
 * 税率、运费按实际货量摊），不双计。没走跨境线路时食材全在
 * 当地买。区域协同节省从成本里减，封顶在日界处算好传进来。
 * 暂停日只有租金（协同照样省租金的一小部分）。欠账拖满
 * 30 天起先添当日罚息，本地信誉受损再压来客、抬当地采购
 * 差价（单一出口封顶，见欠账催收段）；还清/谈妥展期后
 * 信誉每 7 天缓一档，来客与差价同步慢慢回到平常；没欠账
 * 也没在恢复时一分不变。 */
function _ovSettleStoreDay(o, day, s, regionSavingCny) {
  if (!s || (s.status !== 'open' && s.status !== 'paused')) return null;
  if (day <= s.openedDay || day <= s.lastSettledDay) return null;
  var m = _ovMarket(s.marketId), label = _ovStoreLabel(s);
  var rate = overseasFxRate(s.marketId, day);
  var paused = s.status === 'paused';
  /* 本地化过渡到期落档（只在结算时改状态，只读总览不改）。 */
  var loc = s.localization;
  if (loc && loc.pendingTier && loc.effectiveDay != null && day >= loc.effectiveDay) {
    loc.tier = loc.pendingTier;
    loc.pendingTier = null;
    loc.fromTier = null;
    loc.transitionStartDay = null;
    loc.effectiveDay = null;
    var tierNow = _ovTier(loc.tier);
    _ovLog(o, day, label + '的菜单完全按「' + (tierNow ? tierNow.label : '') +
      '」档走了，过渡期结束。', 0);
  }
  var at = _ovLocalizationAt(s, day);
  var revenueFx = 0, rentFx = s.rentMonth / s.fxBase / 30, laborFx = 0;
  var foodFx = 0, localPremiumFx = 0, tariffFx = 0, freightFx = 0;
  var supplyMode = 'local', localShare = 0, crossShare = 0;
  var localKind = (s.localSupply && s.localSupply.status === 'active')
    ? _ovLocalKind(s.localSupply.kind) : null;
  var premiumRate = localKind ? localKind.premiumRate : OVERSEAS_LOCAL_PREMIUM;
  /* 欠账催收：先按眼下账龄添当日罚息，再算信誉收紧。 */
  var debtPenaltyCny = _ovAccrueDebtPenalty(o, s, day);
  var debtInfo = _ovDebtInfo(s, day);
  premiumRate = Math.round((premiumRate + debtInfo.premiumUpliftRate) * 10000) / 10000;
  if (!paused) {
    var age = day - s.openedDay;
    var ramp = Math.min(1, 0.75 + 0.25 * age / 30);
    var waveSeed = (s.storeNo || 1) === 1
      ? s.marketId + '|trade|' + day
      : s.marketId + '|trade|' + s.storeNo + '|' + day;
    var wave = 0.85 + 0.3 * _ovHash01(waveSeed);
    var revenueCnyBase = (s.rentMonth / 30) * 3 *
      (s.tasteFit / 80) * (1 - (s.competition - 60) / 200) *
      (0.9 + s.sizeYi / 4200) * ramp * wave * at.guestFactor *
      debtInfo.guestFactor;
    revenueFx = revenueCnyBase / s.fxBase;
    laborFx = s.laborMonth / s.fxBase / 30;
    foodFx = revenueFx * OVERSEAS_FOOD_RATE;
    var supply = _ovActiveSupplyFor(o, s.marketId);
    if (supply) {
      var mode = _ovMode(supply.mode);
      supplyMode = supply.mode;
      localShare = Math.max(at.localShare, localKind ? localKind.localShareFloor : 0);
      crossShare = 1 - localShare;
      localPremiumFx = foodFx * localShare * premiumRate;
      tariffFx = foodFx * crossShare * m.tariffRate;
      var goodsMonthCny = foodFx * s.fxBase * 30 * crossShare;
      freightFx = (mode.freightBase * m.freightFactor / 30) *
        (goodsMonthCny / OVERSEAS_SUPPLY_GOODS_MONTH) / s.fxBase;
    } else {
      localShare = 1;
      crossShare = 0;
      localPremiumFx = foodFx * premiumRate;
    }
  }
  /* 按当日汇率折成外币，折回人民币正好是封顶内分到的那笔。 */
  var regionSavingFx = Math.max(0, +regionSavingCny || 0) / rate;
  var foodCostFx = foodFx + localPremiumFx;
  var totalCostFx = rentFx + laborFx + foodCostFx + tariffFx + freightFx - regionSavingFx;
  var netFx = revenueFx - totalCostFx;
  var netCny = Math.round(netFx * rate);
  var revenueCny = Math.round(revenueFx * rate);
  var applied = _ovApplyNetCny(s, netCny,
    '海外门店当日结算：' + label + '（' + _ovDateTxt(day) + '）', day);
  var r2 = function (v) { return Math.round(v * 100) / 100; };
  var r4 = function (v) { return Math.round(v * 10000) / 10000; };
  var entry = {
    day: day, storeId: s.id, kind: paused ? 'paused' : 'open',
    currency: s.currency, rate: rate,
    revenueFx: r2(revenueFx), rentFx: r2(rentFx), laborFx: r2(laborFx),
    foodFx: r2(foodFx), localPremiumFx: r2(localPremiumFx),
    tariffFx: r2(tariffFx), freightFx: r2(freightFx),
    supplyMode: paused ? 'paused' : supplyMode,
    localizationTier: at.tier, pendingTier: at.pendingTier,
    guestFactor: r4(at.guestFactor),
    localShare: r4(localShare), crossBorderShare: r4(crossShare),
    localPremiumRate: premiumRate,
    localSupplyKind: localKind ? localKind.id : null,
    regionSavingFx: r2(regionSavingFx),
    regionSavingCny: Math.round(regionSavingFx * rate),
    totalCostFx: r2(totalCostFx), netFx: r2(netFx),
    revenueCny: revenueCny, costCny: revenueCny - netCny, netCny: netCny,
    cashDeltaCny: applied.cashDeltaCny, debtAddedCny: applied.debtAddedCny,
    debtRepaidCny: applied.debtRepaidCny, receivableAddedCny: applied.receivableAddedCny,
    pocketUsedCny: applied.pocketUsedCny, advanceRepaidCny: applied.advanceRepaidCny,
    debtAgeDays: debtInfo.ageDays, debtBand: debtInfo.band,
    debtReputationBand: debtInfo.reputationBand,
    debtRecoveryDaysRemaining: debtInfo.recoveryDaysRemaining,
    debtTrafficFactor: debtInfo.trafficFactor, debtPenaltyCny: debtPenaltyCny,
    reputationGuestFactor: debtInfo.guestFactor,
    standingScore: debtInfo.standingScore,
    workingCashCny: Math.max(0, Math.round(_ovNum(s.workingCashCny) || 0)),
    advanceOutstandingCny: Math.max(0, Math.round(_ovNum(s.advanceOutstandingCny) || 0)),
    debtCny: s.debtCny
  };
  s.ledger.push(entry);
  if (s.ledger.length > OVERSEAS_LEDGER_CAP) {
    s.ledger.splice(0, s.ledger.length - OVERSEAS_LEDGER_CAP);
  }
  s.totals.days += 1;
  s.totals.revenueCny += revenueCny;
  s.totals.costCny += entry.costCny;
  s.totals.netCny += netCny;
  s.totals.cashDeltaCny += applied.cashDeltaCny;
  /* 外币累计：旧档没记全的留暂无，不从半截日子接着冒充累计。 */
  if (_ovNum(s.totals.revenueFx) != null) {
    s.totals.revenueFx = Math.round((s.totals.revenueFx + entry.revenueFx) * 100) / 100;
    s.totals.costFx = Math.round((s.totals.costFx + entry.totalCostFx) * 100) / 100;
    s.totals.netFx = Math.round((s.totals.netFx + entry.netFx) * 100) / 100;
  }
  s.lastSettledDay = day;
  if (applied.debtAddedCny > 0) {
    _ovLog(o, day, label + '这天亏了 ' + _ovMoney(-netCny) +
      '（折人民币），账上现金只够付 ' + _ovMoney(-applied.cashDeltaCny) +
      '，还欠 ' + _ovMoney(applied.debtAddedCny) + ' 记在账上，一共欠 ' +
      _ovMoney(s.debtCny) + '，往后盈利先还这笔。', -applied.cashDeltaCny);
  }
  if (applied.debtRepaidCny > 0 && !(s.debtCny > 0)) {
    var afterClear = _ovDebtInfo(s, day);
    if (afterClear.recoveryActive) {
      _ovLog(o, day, label + '这天盈利先把欠账还清了，本地信誉不会马上' +
        '全回来：' + afterClear.recoveryText, 0);
    }
  }
  return entry;
}

/* ================= 日界推进（幂等） ================= */
function overseasV256Tick(day) {
  var o = _ovPeek();
  if (!o) return { ok: true, changed: false }; /* 没动过就零变化 */
  _ovHeal(o);
  var target = _ovNum(day) != null ? Math.floor(day) : _ovDay();
  if (target > 36500) target = 36500; /* v3.29 B 组：与存档天数同界 */
  if (target <= o.lastTickDay) {
    return { ok: true, changed: false, charged: 0, settledDays: 0, netCny: 0,
      cashDeltaCny: 0, monthlyFeePocketUsed: 0, monthlyFeeDebtAdded: 0,
      debtPenaltyCny: 0 };
  }
  /* charged 只记真从公司现金扣的（眼下只有区域办公室运营费）；
   * 供应链月费走店里口袋/欠账，另记 pocket/debt 两笔。 */
  var changed = false, charged = 0, settledDays = 0, netCnySum = 0, cashDeltaSum = 0;
  var regionDebtAdded = 0;
  var monthlyFeePocketUsed = 0, monthlyFeeDebtAdded = 0;
  var debtPenaltyCny = 0;
  /* v3.29 B 组：逐日结算补跑窗封顶 370 天（与资本域同口径），
   * 毒档 lastTickDay 一万天前不再逐日磨一万天。 */
  var fromDay = Math.max(o.lastTickDay, target - 370);

  /* 调研到期出报告 */
  Object.keys(o.research).forEach(function (id) {
    var r = o.research[id], m = _ovMarket(id);
    if (r.status === 'doing' && r.doneDay <= target) {
      r.status = 'done';
      r.lastDoneDay = r.doneDay;
      r.report = _ovReport(m, r.cycle, r.doneDay);
      _ovLog(o, r.doneDay, m.name + '的市场调研报告出来了（调研估算）：当地餐饮一年约 ' +
        r.report.sizeYi + ' 亿元，铺面月租约 ' + _ovMoney(r.report.rentMonth) +
        '，竞争' + r.report.competitionLabel + '，口味适配 ' + r.report.tasteFit + ' 分。', 0);
      changed = true;
    }
  });

  /* 筹备当前步到期：办完这一步就停下等老板开下一步；
   * 最后一步办完停在「筹备完成，待择日开业」，不自动开业。 */
  var p = o.prep;
  if (p && p.status === 'doing' && p.stageDoneDay != null && p.stageDoneDay <= target) {
    var stage = OVERSEAS_STAGES[p.stageIndex];
    var doneDay = p.stageDoneDay;
    for (var i = p.history.length - 1; i >= 0; i--) {
      if (p.history[i].stageId === stage.id && p.history[i].doneDay == null) {
        p.history[i].doneDay = doneDay;
        break;
      }
    }
    p.stageIndex += 1;
    p.stageStartedDay = null;
    p.stageDoneDay = null;
    if (p.stageIndex >= OVERSEAS_STAGES.length) {
      p.status = 'ready';
      p.readyDay = doneDay;
      _ovLog(o, doneDay, _ovPrepLabel(p) + '四步筹备全走完了，筹备完成，待择日开业。' +
        '眼下还没开门，不在门店名单里，也没有这家店的进账，等老板定开业的日子。', 0);
    } else {
      p.status = 'between';
      var next = OVERSEAS_STAGES[p.stageIndex];
      _ovLog(o, doneDay, _ovPrepLabel(p) + '「' + stage.label + '」办完了。下一步「' +
        next.label + '」要花 ' + _ovMoney(next.cost) + '、约 ' + next.days +
        ' 天，开不开、什么时候开，老板说了算。', 0);
    }
    changed = true;
  }

  /* 逐日往前走，按日子先后：跨境线路月维护费与各店本地供应链
   * 月维护费（都从店里口袋付、口袋不够记欠账明示，不直接扣
   * 公司现金，也不再因付不起停下；跨境同市场共用只收一次
   * 平摊各店，店还没开业先记线路账）、区域办公室月运营费
   * （照旧走公司现金，现金不够能付多少付多少、余下记欠账
   * 明示，欠账没还清前协同先停），然后各家海外店逐日各自
   * 结算。跨多少天补多少天。 */
  for (var d = fromDay + 1; d <= target; d++) {
    _ovSupplies(o).forEach(function (s) {
      if (s.status !== 'active') return;
      var m3 = _ovMarket(s.marketId), mode = _ovMode(s.mode);
      while (s.status === 'active' && s.nextChargeDay <= d) {
        var chargeDay = s.nextChargeDay;
        var feePay = _ovChargeSupplyMonthlyFee(o, s, chargeDay);
        monthlyFeePocketUsed += feePay.pocketUsed;
        monthlyFeeDebtAdded += feePay.debtAdded;
        s.totalPaid += s.monthlyFee;
        s.nextChargeDay = chargeDay + 30;
        _ovLog(o, chargeDay, m3.name + '的' + mode.label + '线路维护费 ' +
          _ovMoney(s.monthlyFee) + ' 到了日子：' + feePay.text +
          '下回' + _ovDateTxt(s.nextChargeDay) + '扣。', 0);
        changed = true;
      }
    });
    _ovLiveStores(o).forEach(function (st) {
      var ls = st.localSupply;
      if (!ls || ls.status !== 'active') return;
      var kind = _ovLocalKind(ls.kind), label = _ovStoreLabel(st);
      while (ls.status === 'active' && ls.nextChargeDay <= d) {
        var chargeDay = ls.nextChargeDay;
        var feePay = _ovPayMonthlyFeeFromPocket(st, ls.monthlyFee, chargeDay);
        monthlyFeePocketUsed += feePay.pocketUsed;
        monthlyFeeDebtAdded += feePay.debtAdded;
        ls.totalPaid += ls.monthlyFee;
        ls.nextChargeDay = chargeDay + 30;
        _ovLog(o, chargeDay, label + kind.label + '维护费 ' + _ovMoney(ls.monthlyFee) +
          ' 到了日子：' + _ovMonthlyFeePayText(label, ls.monthlyFee, feePay, st) +
          '。没扣公司现金。下回' + _ovDateTxt(ls.nextChargeDay) + '扣。', 0);
        changed = true;
      }
    });
    var ro = o.regionOffice;
    if (ro && ro.status === 'active') {
      while (ro.nextChargeDay <= d) {
        var rDay = ro.nextChargeDay;
        var cash = _ovCash();
        var paid = Math.max(0, Math.min(cash == null ? 0 : cash, ro.monthlyFee));
        if (paid > 0 && !_ovSpend(paid, '海外区域办公室运营费')) paid = 0;
        var owed = ro.monthlyFee - paid;
        charged += paid;
        ro.totalPaid += paid;
        ro.nextChargeDay = rDay + 30;
        if (owed > 0) {
          ro.debtCny += owed;
          regionDebtAdded += owed;
          _ovLog(o, rDay, '海外区域办公室运营费到了日子（每 30 天 ' +
            _ovMoney(ro.monthlyFee) + '），账上现金只够付 ' + _ovMoney(paid) +
            '，还欠 ' + _ovMoney(owed) + ' 记在账上，一共欠 ' + _ovMoney(ro.debtCny) +
            '；欠账没还清前，各家店的协同节省先停了，老板有钱了亲手还账。', paid);
        } else {
          _ovLog(o, rDay, '海外区域办公室运营费 ' + _ovMoney(ro.monthlyFee) +
            ' 已付，下回' + _ovDateTxt(ro.nextChargeDay) + '扣。', ro.monthlyFee);
        }
        changed = true;
      }
    }
    var savingByStore = _ovRegionSavingCnyByStore(o, d);
    _ovLiveStores(o).forEach(function (st) {
      var entry = _ovSettleStoreDay(o, d, st, savingByStore[st.id] || 0);
      if (entry) {
        settledDays += 1;
        netCnySum += entry.netCny;
        cashDeltaSum += entry.cashDeltaCny;
        debtPenaltyCny += entry.debtPenaltyCny || 0;
        changed = true;
      }
    });
    /* 关了的店欠账照样催：账龄往前走，欠满 30 天照样添罚息。 */
    _ovStores(o).forEach(function (st) {
      if (st.status !== 'closed' || !(st.debtCny > 0)) return;
      if (st.closedDay != null && d <= st.closedDay) return;
      var pen = _ovAccrueDebtPenalty(o, st, d);
      if (pen > 0) { debtPenaltyCny += pen; changed = true; }
    });
    /* 信誉已经缓完的店，把恢复记录清掉，不留旧键。 */
    _ovStores(o).forEach(function (st) {
      if (st.debtReputationRecovery) {
        _ovClearExpiredDebtRecovery(st, d);
        if (!st.debtReputationRecovery) changed = true;
      }
    });
  }

  o.lastTickDay = target;
  if (changed) _ovBump();
  return { ok: true, changed: changed, charged: charged,
    settledDays: settledDays, netCny: netCnySum, cashDeltaCny: cashDeltaSum,
    regionDebtAdded: regionDebtAdded,
    monthlyFeePocketUsed: monthlyFeePocketUsed,
    monthlyFeeDebtAdded: monthlyFeeDebtAdded,
    debtPenaltyCny: debtPenaltyCny };
}
/* 旧名兼容：与 overseasV256Tick 同一个函数，协调员日界挂哪个都行；
 * 两个都挂也幂等，第二回零变化。 */
var overseasV255Tick = overseasV256Tick;
var overseasV254Tick = overseasV256Tick;
var overseasV259Tick = overseasV256Tick; /* 周转金抵扣在逐日结算里，同一推进 */

/* ================= 集团账配合：累计贡献 / 本月单列 / 往来记账（v2.58） =================
 * 只读出口不落键、不动现金、不改店账；哪笔旧记录缺了哪笔标暂无
 * （null），不拿现价或平摊估算顶替。累计贡献一笔对平：
 *   贡献 = 经营净额累计 − 筹备花费 − 开业费 − 区域办公室设立费
 *          分摊 − 关店花费（没关店为零）− 供应链月费累计
 *          （v2.60 起从店里口袋/欠账付的那截，逐店记）
 *   已进出现金 = 净额里已进出公司现金的那截 − 筹备 − 开业费
 *          − 设立费分摊 − 关店已付 − 母公司下拨 + 上划盈利待收
 *          − 周转金预拨 + 亲手/关店收回（盈利自动归还已含在
 *          逐日现金变化里，不另加）
 *   尚未结清 = 贡献 − 已进出现金（应等于盈利待收 − 欠账
 *          + 店里口袋的周转金）
 * 区域办公室月运营费与供应链搭建费不在这家店的贡献里扣
 * （那些钱另有账），设立费只扣分到这家的那份；供应链月费
 * 从这家店口袋/欠账付的在贡献里扣，口袋那截预拨时已出过
 * 公司现金、欠账那截盈利先还，与预拨/归还不双计。 */
function _ovAllStores(o) {
  var out = [], seen = {};
  _ovStores(o).concat(o && Array.isArray(o.storeHistory) ? o.storeHistory : [])
    .forEach(function (s) {
      if (!s || typeof s !== 'object' || !_ovMarket(s.marketId)) return;
      var key = s.id || ('no-' + (s.storeNo || '') + '-' + s.marketId);
      if (seen[key]) return;
      seen[key] = true;
      out.push(s);
    });
  return out;
}
function _ovFindAnyStore(o, storeId) {
  var list = _ovAllStores(o);
  if (storeId) {
    for (var i = 0; i < list.length; i++) if (list[i].id === storeId) return list[i];
    return null;
  }
  var live = list.filter(function (s) { return s.status === 'open' || s.status === 'paused'; });
  return live.length ? live[0] : (list.length ? list[0] : null);
}
/* 游戏日历换年月：先借现成的换算，缺了按锚点（第 1 天 =
 * 2026-05-04）现算，与店里逐日账的日子对得上。 */
function _ovYmOfDay(day) {
  if (_ovNum(day) == null) return null;
  try {
    if (typeof finYmOfDay === 'function') {
      var ym = finYmOfDay(Math.floor(day));
      if (typeof ym === 'string' && /^\d{4}-\d{2}$/.test(ym)) return ym;
    }
  } catch (e) {}
  var dt = new Date(Date.UTC(2026, 4, 4) + (Math.floor(day) - 1) * 864e5);
  return dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0');
}
function _ovYmRange(ym) {
  if (typeof ym !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) return null;
  var y = +ym.slice(0, 4), m = +ym.slice(5, 7);
  var anchor = Date.UTC(2026, 4, 4);
  return { ym: ym,
    startDay: Math.round((Date.UTC(y, m - 1, 1) - anchor) / 864e5) + 1,
    endDay: Math.round((Date.UTC(y, m, 1) - anchor) / 864e5) };
}
function _ovPrepFor(o, store) {
  var stages = Array.isArray(store.prepStages) ? store.prepStages : null;
  var spent = _ovNum(store.prepSpentCny);
  var startedDay = _ovNum(store.prepStartedDay), readyDay = _ovNum(store.prepReadyDay);
  if (spent == null || !stages) {
    var rec = _ovPrepRecordFor(o, store);
    if (rec) {
      if (!stages && Array.isArray(rec.history)) {
        stages = rec.history.map(function (e) {
          return { stageId: e.stageId,
            label: e.label || (_ovStage(e.stageId) || {}).label || '',
            cost: _ovNum(e.cost) == null ? null : Math.round(e.cost),
            startedDay: _ovNum(e.startedDay), doneDay: _ovNum(e.doneDay) };
        });
      }
      if (spent == null && _ovNum(rec.spent) != null) spent = Math.round(rec.spent);
      if (startedDay == null) startedDay = _ovNum(rec.startedDay);
      if (readyDay == null) readyDay = _ovNum(rec.readyDay);
    }
  }
  if (spent == null && stages && stages.length &&
      stages.every(function (e) { return _ovNum(e.cost) != null; })) {
    spent = stages.reduce(function (a, e) { return a + Math.round(e.cost); }, 0);
  }
  return { available: spent != null, spentCny: spent == null ? null : Math.round(spent),
    stages: stages, startedDay: startedDay, readyDay: readyDay,
    note: spent == null ? '开业前筹备花了多少，旧记录暂无，眼下算不出，不拿估算顶替。' : '' };
}
function _ovRegionAllocFor(o, store) {
  var offices = ((o && o.regionOffice && typeof o.regionOffice === 'object')
    ? [o.regionOffice] : [])
    .concat(o && Array.isArray(o.regionHistory) ? o.regionHistory : [])
    .filter(function (ro) { return ro && typeof ro === 'object'; });
  var relevant = offices.filter(function (ro) {
    if (_ovNum(ro.openedDay) == null || _ovNum(store.openedDay) == null) return true;
    if (ro.openedDay < store.openedDay) return false; /* 设立时这家还没开业 */
    if (_ovNum(store.closedDay) != null && ro.openedDay > store.closedDay) return false;
    return true;
  });
  var entries = [];
  relevant.forEach(function (ro) {
    if (Array.isArray(ro.allocations)) {
      ro.allocations.forEach(function (al) {
        if (al && al.storeId === store.id && _ovNum(al.amountCny) != null) {
          entries.push({ day: _ovNum(al.day) == null ? _ovNum(ro.openedDay) : al.day,
            amountCny: Math.round(al.amountCny),
            officeOpenedDay: _ovNum(ro.openedDay),
            officeSetupCostCny: _ovNum(ro.setupCost) == null ? null : Math.round(ro.setupCost) });
        }
      });
    }
  });
  var alloc = _ovNum(store.regionSetupAllocCny);
  if (alloc == null) {
    if (!relevant.length) alloc = 0;
    else if (relevant.every(function (ro) { return Array.isArray(ro.allocations); })) {
      alloc = entries.reduce(function (a, e) { return a + e.amountCny; }, 0);
    }
  }
  return { available: alloc != null, allocCny: alloc == null ? null : Math.round(alloc),
    allocations: entries,
    officeCount: relevant.length,
    note: alloc == null
      ? '区域办公室设立费分到这家多少，旧记录暂无，眼下算不出，不事后平摊编数。' : '' };
}
function _ovTransfersFor(store) {
  var records = Array.isArray(store.transfers) ? store.transfers.filter(function (e) {
    return e && (e.direction === 'in' || e.direction === 'out') &&
      _ovNum(e.amountCny) != null && e.amountCny > 0;
  }).map(function (e) {
    return { id: e.id || null, day: _ovNum(e.day), direction: e.direction,
      amountCny: Math.round(e.amountCny),
      debtAfterCny: _ovNum(e.debtAfterCny), receivableAfterCny: _ovNum(e.receivableAfterCny),
      note: typeof e.note === 'string' ? e.note : '' };
  }) : [];
  var inCny = _ovNum(store.transferInCny), outCny = _ovNum(store.transferOutCny);
  if (inCny == null) inCny = records.reduce(function (a, e) {
    return a + (e.direction === 'in' ? e.amountCny : 0);
  }, 0);
  if (outCny == null) outCny = records.reduce(function (a, e) {
    return a + (e.direction === 'out' ? e.amountCny : 0);
  }, 0);
  /* 旧档没有往来账是真没有发生过（这本账 v2.58 才有），累计为零。 */
  return { inCny: Math.round(inCny), outCny: Math.round(outCny),
    count: records.length, records: records };
}
function _ovContribution(o, store) {
  var label = _ovStoreLabel(store);
  var prep = _ovPrepFor(o, store);
  var region = _ovRegionAllocFor(o, store);
  var openCost = _ovNum(store.openCost);
  var t = (store.totals && typeof store.totals === 'object' && !Array.isArray(store.totals))
    ? store.totals : null;
  var num = function (v) { return _ovNum(v) == null ? null : Math.round(v); };
  var fx = function (v) { return _ovNum(v) == null ? null : Math.round(v * 100) / 100; };
  var operating = {
    days: t ? num(t.days) : null,
    revenueCny: t ? num(t.revenueCny) : null,
    costCny: t ? num(t.costCny) : null,
    netCny: t ? num(t.netCny) : null,
    cashDeltaCny: t ? num(t.cashDeltaCny) : null,
    revenueFx: t ? fx(t.revenueFx) : null,
    costFx: t ? fx(t.costFx) : null,
    netFx: t ? fx(t.netFx) : null
  };
  var debt = num(store.debtCny), receivable = num(store.receivableCny);
  var transfers = _ovTransfersFor(store);
  /* 周转金预拨（v2.59）：旧档没有这本账就是真没有预拨过，按零算。 */
  var working = {
    cashCny: Math.max(0, Math.round(_ovNum(store.workingCashCny) || 0)),
    outstandingCny: Math.max(0, Math.round(_ovNum(store.advanceOutstandingCny) || 0)),
    givenCny: Math.max(0, Math.round(_ovNum(store.advanceGivenCny) || 0)),
    recalledCny: Math.max(0, Math.round(_ovNum(store.advanceRecalledCny) || 0)),
    autoRepaidCny: Math.max(0, Math.round(_ovNum(store.advanceAutoRepaidCny) || 0)),
    capCny: _ovAdvanceCapCny(store),
    records: Array.isArray(store.advanceRecords) ? store.advanceRecords.slice() : []
  };
  working.headroomCny = Math.max(0, working.capCny - working.outstandingCny);
  var closed = store.status === 'closed';
  var closeCost = closed ? num(store.closeCost) : 0;
  var closePaid = closed ? num(store.closePaidCny) : 0;
  var invested = (prep.spentCny != null && openCost != null && region.allocCny != null)
    ? prep.spentCny + Math.round(openCost) + region.allocCny : null;
  var monthlyFees = Math.max(0, Math.round(_ovNum(store.monthlyFeesCny) || 0));
  /* 欠账罚息与谈判费（v2.61）是这家店实实在在花掉的钱，
   * 在贡献里扣：罚息添进欠账（尚未结清跟着少），谈判费真出
   * 公司现金（已进出现金跟着少），两边对平不破。 */
  var debtPenalty = Math.max(0, Math.round(_ovNum(store.debtPenaltyCny) || 0));
  var debtNegotiationFees =
    Math.max(0, Math.round(_ovNum(store.debtNegotiationFeesCny) || 0));
  /* 信誉加速恢复花费（v2.63）同理：真出公司现金、不动店
   * 里口袋，贡献与已进出现金两边都扣，对平不破、不双计。 */
  var reputationBoosts = _ovReputationBoostState(store);
  var contribution = (operating.netCny != null && invested != null && closeCost != null)
    ? operating.netCny - invested - closeCost - monthlyFees
      - debtPenalty - debtNegotiationFees - reputationBoosts.totalCny : null;
  /* 已进出现金再算周转金：预拨出去的还没回来（given − 亲手/关店
   * 收回）先扣掉；盈利自动归还的那截已经含在逐日现金变化里，
   * 不再加一遍。尚未结清应等于盈利待收 − 欠账 + 店里口袋现金。 */
  var settled = (operating.cashDeltaCny != null && invested != null && closePaid != null)
    ? operating.cashDeltaCny - invested - closePaid - transfers.inCny + transfers.outCny
      - working.givenCny + working.recalledCny - debtNegotiationFees
      - reputationBoosts.totalCny
    : null;
  var unsettled = (contribution != null && settled != null) ? contribution - settled : null;
  var unsettledCheck = (receivable != null && debt != null)
    ? receivable - debt + working.cashCny : null;
  var notes = [];
  if (prep.note) notes.push(prep.note);
  if (openCost == null) notes.push('开业费花了多少，旧记录暂无。');
  if (region.note) notes.push(region.note);
  if (!t || operating.netCny == null || operating.cashDeltaCny == null) {
    notes.push('这家店经营累计的账不全，暂无。');
  }
  if (operating.revenueFx == null && operating.days > 0) {
    notes.push('外币营收累计旧记录暂无，人民币累计照常可查。');
  }
  if (debt == null) notes.push('这家店欠账多少，旧记录暂无。');
  if (receivable == null) notes.push('这家店盈利待收多少，旧记录暂无。');
  if (closed && (closeCost == null || closePaid == null)) {
    notes.push('关店花费旧记录暂无。');
  }
  return {
    available: true, complete: contribution != null && settled != null,
    storeId: store.id || null, label: label, marketId: store.marketId,
    status: store.status || null, openedDay: _ovNum(store.openedDay),
    closedDay: _ovNum(store.closedDay),
    lastSettledDay: _ovNum(store.lastSettledDay),
    currency: store.currency || (_ovMarket(store.marketId) || {}).currency || null,
    currencyLabel: store.currencyLabel ||
      (_ovMarket(store.marketId) || {}).currencyLabel || null,
    prep: prep,
    openCostCny: openCost == null ? null : Math.round(openCost),
    regionSetup: region,
    investedCny: invested,
    monthlyFeesCny: monthlyFees,
    debtPenaltyCny: debtPenalty,
    debtNegotiationFeesCny: debtNegotiationFees,
    reputationBoostTotalCny: reputationBoosts.totalCny,
    reputationBoostCount: reputationBoosts.count,
    debt: _ovDebtInfo(store, _ovDay()),
    operating: operating,
    debtCny: debt, receivableCny: receivable,
    workingCapital: working,
    workingCashCny: working.cashCny,
    advanceOutstandingCny: working.outstandingCny,
    advanceGivenCny: working.givenCny,
    advanceRecalledCny: working.recalledCny,
    advanceAutoRepaidCny: working.autoRepaidCny,
    close: { closed: closed, closeCostCny: closeCost, closePaidCny: closePaid,
      closeDebtCny: closed ? num(store.closeDebtCny) : 0,
      closePocketPaidCny: closed ? Math.max(0, Math.round(_ovNum(store.closePocketPaidCny) || 0)) : 0 },
    transfers: transfers,
    contributionCny: contribution,
    settledCashCny: settled,
    unsettledCny: unsettled,
    unsettledCheckCny: unsettledCheck,
    balanced: (unsettled != null && unsettledCheck != null)
      ? unsettled === unsettledCheck : null,
    notes: notes
  };
}
function overseasStoreContribution(storeId) {
  var o = _ovPeek();
  var store = o ? _ovFindAnyStore(o, storeId) : null;
  if (!store) {
    return { available: false, complete: false, storeId: storeId || null,
      label: null, investedCny: null, contributionCny: null,
      settledCashCny: null, unsettledCny: null, balanced: null,
      notes: ['这家海外店的账暂无。'] };
  }
  return _ovContribution(o, store);
}
function overseasStoresContribution() {
  var o = _ovPeek();
  if (!o) return [];
  return _ovAllStores(o).map(function (s) { return _ovContribution(o, s); });
}
/* 本月单列：只算这个月已经逐日结算过的日子（营收外币与折人民币、
 * 花费、净额、现金进出），筹备/开业/设立费与母公司往来另列，
 * 不混进经营数。逐日账缺天或缺数时整月标暂无，不拿半截月顶替。 */
function _ovMonth(o, store, ym) {
  var label = _ovStoreLabel(store);
  var range = _ovYmRange(ym);
  var base = { available: false, complete: false, storeId: store.id || null,
    label: label, marketId: store.marketId, status: store.status || null,
    currency: store.currency || (_ovMarket(store.marketId) || {}).currency || null,
    currencyLabel: store.currencyLabel ||
      (_ovMarket(store.marketId) || {}).currencyLabel || null,
    ym: range ? range.ym : (ym || null), days: null, foundDays: 0,
    lastSettledDay: _ovNum(store.lastSettledDay),
    revenueFx: null, revenueCny: null, costFx: null, costCny: null,
    netFx: null, netCny: null, cashDeltaCny: null,
    debtAddedCny: null, debtRepaidCny: null, receivableAddedCny: null,
    transferInCny: null, transferOutCny: null,
    advanceGivenCny: null, advanceRecalledCny: null, advanceAutoRepaidCny: null,
    pocketUsedCny: null, debtPenaltyCny: null, debtNegotiationFeesCny: null,
    reputationBoostCny: null,
    cashChangeWithTransfersCny: null, setupPaidCny: null, notes: [] };
  if (!range) { base.notes.push('这个月的账暂无。'); return base; }
  if (range.ym > _ovYmOfDay(_ovDay())) {
    base.notes.push('这个月还没到，账暂无。');
    return base;
  }
  var openedDay = _ovNum(store.openedDay), lastSettled = _ovNum(store.lastSettledDay);
  if (openedDay == null || lastSettled == null) {
    base.notes.push('这家店本月的逐日账暂无。');
    return base;
  }
  var ledger = Array.isArray(store.ledger) ? store.ledger : [];
  var entries = ledger.filter(function (e) {
    return e && _ovNum(e.day) != null && e.day >= range.startDay && e.day <= range.endDay;
  });
  base.foundDays = entries.length;
  var firstDay = Math.max(range.startDay, openedDay + 1);
  var lastDay = Math.min(range.endDay, lastSettled);
  var expected = lastDay >= firstDay ? lastDay - firstDay + 1 : 0;
  var seenDays = {};
  var fieldsOk = entries.every(function (e) {
    if (seenDays[e.day]) return false;
    seenDays[e.day] = true;
    return ['revenueFx', 'totalCostFx', 'netFx', 'revenueCny', 'costCny',
      'netCny', 'cashDeltaCny'].every(function (k) { return _ovNum(e[k]) != null; });
  });
  if (!fieldsOk || entries.length !== expected) {
    base.notes.push(label + '本月的逐日账不全（应有 ' + expected + ' 天、眼下 ' +
      entries.length + ' 天），本月单列暂无，不拿半截月顶替。');
    return base;
  }
  var sum = function (k) {
    return entries.reduce(function (a, e) { return a + e[k]; }, 0);
  };
  var sumOrNull = function (k) {
    return entries.every(function (e) { return _ovNum(e[k]) != null; })
      ? Math.round(sum(k)) : null;
  };
  var r2 = function (v) { return Math.round(v * 100) / 100; };
  var transfers = _ovTransfersFor(store);
  var inMonth = function (d) {
    return _ovNum(d) != null && d >= range.startDay && d <= range.endDay;
  };
  base.transferInCny = transfers.records.reduce(function (a, e) {
    return a + (e.direction === 'in' && inMonth(e.day) ? e.amountCny : 0);
  }, 0);
  base.transferOutCny = transfers.records.reduce(function (a, e) {
    return a + (e.direction === 'out' && inMonth(e.day) ? e.amountCny : 0);
  }, 0);
  /* 本月周转金预拨与收回另列：预拨出去、亲手/关店收回都真动
   * 公司现金；盈利自动归还已经含在逐日现金变化里，只单列看。 */
  var advRecords = Array.isArray(store.advanceRecords) ? store.advanceRecords : [];
  base.advanceGivenCny = advRecords.reduce(function (a, e) {
    return a + (e && e.kind === 'advance' && inMonth(e.day) && _ovNum(e.amountCny) != null
      ? Math.round(e.amountCny) : 0);
  }, 0);
  base.advanceRecalledCny = advRecords.reduce(function (a, e) {
    return a + (e && (e.kind === 'recall' ||
      (e.kind === 'close-return' && e.cashMoved !== false)) &&
      inMonth(e.day) && _ovNum(e.amountCny) != null ? Math.round(e.amountCny) : 0);
  }, 0);
  var prep = _ovPrepFor(o, store), region = _ovRegionAllocFor(o, store);
  if (prep.available && _ovNum(store.openCost) != null && region.available &&
      (!prep.stages || prep.stages.every(function (e) {
        return _ovNum(e.cost) != null && _ovNum(e.startedDay) != null;
      }))) {
    base.setupPaidCny = (prep.stages || []).reduce(function (a, e) {
        return a + (inMonth(e.startedDay) ? Math.round(e.cost) : 0);
      }, 0) +
      (inMonth(openedDay) ? Math.round(store.openCost) : 0) +
      region.allocations.reduce(function (a, e) {
        return a + (inMonth(e.day) ? e.amountCny : 0);
      }, 0);
  } else {
    base.notes.push('本月筹备、开业与区域办公室设立费的旧记录不全，这笔暂无。');
  }
  base.available = true;
  base.complete = true;
  base.days = expected;
  base.revenueFx = r2(sum('revenueFx'));
  base.revenueCny = Math.round(sum('revenueCny'));
  base.costFx = r2(sum('totalCostFx'));
  base.costCny = Math.round(sum('costCny'));
  base.netFx = r2(sum('netFx'));
  base.netCny = Math.round(sum('netCny'));
  base.cashDeltaCny = Math.round(sum('cashDeltaCny'));
  base.debtAddedCny = sumOrNull('debtAddedCny');
  base.debtRepaidCny = sumOrNull('debtRepaidCny');
  base.receivableAddedCny = sumOrNull('receivableAddedCny');
  base.advanceAutoRepaidCny = entries.reduce(function (a, e) {
    return a + (_ovNum(e.advanceRepaidCny) != null ? Math.round(e.advanceRepaidCny) : 0);
  }, 0);
  base.pocketUsedCny = entries.reduce(function (a, e) {
    return a + (_ovNum(e.pocketUsedCny) != null ? Math.round(e.pocketUsedCny) : 0);
  }, 0);
  /* 本月欠账罚息（逐日账里记的，没记的日子就是没添）与谈判费
   * （催收记录里记的，真出公司现金）另列；注资补欠已经含在
   * 本月母公司下拨里，不再另算一遍。 */
  base.debtPenaltyCny = entries.reduce(function (a, e) {
    return a + (_ovNum(e.debtPenaltyCny) != null ? Math.round(e.debtPenaltyCny) : 0);
  }, 0);
  var debtRecords = Array.isArray(store.debtRecords) ? store.debtRecords : [];
  base.debtNegotiationFeesCny = debtRecords.reduce(function (a, e) {
    return a + (e && e.kind === 'extension' && inMonth(e.day) &&
      _ovNum(e.amountCny) != null ? Math.round(e.amountCny) : 0);
  }, 0);
  /* 本月信誉加速恢复花费（v2.63）另列：真出公司现金，
   * 与谈判费一样从本月现金变化里扣，不混进经营数。 */
  base.reputationBoostCny = _ovReputationBoostState(store).records
    .reduce(function (a, e) {
      return a + (inMonth(e.day) ? e.amountCny : 0);
    }, 0);
  base.cashChangeWithTransfersCny =
    base.cashDeltaCny - base.transferInCny + base.transferOutCny
    - base.advanceGivenCny + base.advanceRecalledCny
    - base.debtNegotiationFeesCny - base.reputationBoostCny;
  return base;
}
function overseasStoreMonth(storeId, ym) {
  var o = _ovPeek();
  var store = o ? _ovFindAnyStore(o, storeId) : null;
  var useYm = ym || _ovYmOfDay(_ovDay());
  if (!store) {
    return { available: false, complete: false, storeId: storeId || null,
      label: null, ym: useYm, days: null, revenueFx: null, revenueCny: null,
      costFx: null, costCny: null, netFx: null, netCny: null,
      cashDeltaCny: null, notes: ['这家海外店本月的账暂无。'] };
  }
  return _ovMonth(o, store, useYm);
}
function overseasStoresMonth(ym) {
  var o = _ovPeek();
  if (!o) return [];
  var useYm = ym || _ovYmOfDay(_ovDay());
  return _ovAllStores(o).map(function (s) { return _ovMonth(o, s, useYm); });
}
/* 母公司往来记账（集团账那边现金已经进出后调用）：这边只记店里
 * 的欠账/盈利待收少了多少，不再动公司现金、不改逐日净额累计，
 * 免得同一笔钱算两遍。下拨（direction 'in'，也认 'down'）只补
 * 眼下欠账，上划（'out'，也认 'up'）只结眼下盈利待收——盈利
 * 本来就逐日进了公司现金，上划不能再进一遍。带 transferId 时
 * 同一单号只记一次，集团账那边重试不会重复记。 */
function overseasRecordTransfer(storeId, direction, amountCny, opts) {
  var dir = direction === 'down' ? 'in' : direction === 'up' ? 'out' : direction;
  if (dir !== 'in' && dir !== 'out') {
    return { ok: false, cashMoved: false,
      reason: '这笔往来是母公司拨下来、还是店里上划回去，先说清再记。' };
  }
  var amount = _ovNum(amountCny) == null ? null : Math.round(amountCny);
  if (amount == null || amount <= 0) {
    return { ok: false, cashMoved: false, reason: '这笔往来金额不对，先不记。' };
  }
  var o = _ovPeek();
  if (!o) return { ok: false, cashMoved: false, reason: '眼下没有海外门店，这笔往来暂无处记。' };
  _ovHeal(o);
  var store = _ovFindAnyStore(o, storeId);
  if (!store) {
    return { ok: false, cashMoved: false,
      reason: storeId ? '没有这家海外店，这笔往来先不记。' : '眼下没有海外门店，这笔往来暂无处记。' };
  }
  var label = _ovStoreLabel(store);
  var transferId = (opts && typeof opts.transferId === 'string' && opts.transferId)
    ? opts.transferId : (opts && typeof opts.refId === 'string' && opts.refId)
      ? opts.refId : null;
  if (transferId) {
    var dup = store.transfers.filter(function (e) { return e.id === transferId; })[0];
    if (dup) {
      return { ok: true, already: true, cashMoved: false, storeId: store.id,
        transferId: transferId, direction: dup.direction,
        amountCny: Math.round(dup.amountCny),
        debtCny: store.debtCny, receivableCny: store.receivableCny,
        transferInCny: store.transferInCny, transferOutCny: store.transferOutCny,
        text: '这笔往来已经记过了，不重复记。' };
    }
  }
  if (dir === 'in' && amount > store.debtCny) {
    return { ok: false, cashMoved: false,
      reason: label + '眼下欠账只有 ' + _ovMoney(store.debtCny) + '，母公司下拨 ' +
        _ovMoney(amount) + ' 超过了欠账，这笔先不记，什么都没动。' };
  }
  if (dir === 'out' && amount > store.receivableCny) {
    return { ok: false, cashMoved: false,
      reason: label + '眼下盈利待收只有 ' + _ovMoney(store.receivableCny) +
        '（其余盈利已经逐日进了公司现金），上划 ' + _ovMoney(amount) +
        ' 超过了待收，这笔先不记，什么都没动。' };
  }
  var day = _ovDay();
  if (dir === 'in') {
    _ovRepayDebt(store, amount, day);
    store.transferInCny += amount;
  } else {
    store.receivableCny -= amount;
    store.transferOutCny += amount;
  }
  var rec = { id: transferId || ('ov-transfer-' + (store.transfers.length + 1) +
      '-' + day), day: day, direction: dir, amountCny: amount,
    debtAfterCny: store.debtCny, receivableAfterCny: store.receivableCny,
    note: (opts && typeof opts.note === 'string') ? opts.note.slice(0, 120) : '' };
  store.transfers.push(rec);
  var debtAfter = _ovDebtInfo(store, day);
  _ovLog(o, day, dir === 'in'
    ? '母公司往' + label + '拨了 ' + _ovMoney(amount) + ' 补欠账，店里还欠 ' +
      _ovMoney(store.debtCny) + '。现金在集团账那边已经出去，这边只记店里的账，不重复扣。' +
      (debtAfter.recoveryActive && !(store.debtCny > 0)
        ? '欠账还清了，本地信誉不会马上全回来：' + debtAfter.recoveryText : '')
    : label + '把盈利待收 ' + _ovMoney(amount) + ' 上划母公司，还剩待收 ' +
      _ovMoney(store.receivableCny) + '。现金在集团账那边已经进来，这边只记店里的账，不重复进。',
    0);
  _ovBump();
  return { ok: true, cashMoved: false, storeId: store.id, label: label,
    transferId: rec.id, direction: dir, amountCny: amount, day: day,
    debtCny: store.debtCny, receivableCny: store.receivableCny,
    transferInCny: store.transferInCny, transferOutCny: store.transferOutCny,
    trafficFactor: debtAfter.trafficFactor,
    reputationBand: debtAfter.reputationBand,
    recoveryActive: debtAfter.recoveryActive,
    recoveryDaysRemaining: debtAfter.recoveryDaysRemaining,
    recoveryFullDay: debtAfter.recoveryFullDay,
    text: dir === 'in'
      ? '母公司下拨 ' + _ovMoney(amount) + ' 已记在' + label + '账上，欠账还剩 ' +
        _ovMoney(store.debtCny) + '。' +
        (debtAfter.recoveryActive && !(store.debtCny > 0)
          ? '本地信誉每 ' + debtAfter.recoveryDaysPerBand + ' 天缓一档，还差 ' +
            debtAfter.recoveryDaysRemaining + ' 天完全回到平常。' : '')
      : label + '上划 ' + _ovMoney(amount) + ' 已记账，盈利待收还剩 ' +
        _ovMoney(store.receivableCny) + '。' };
}

/* ================= 海外店周转金预拨（v2.59） =================
 * 母公司预拨周转金到海外店：真扣公司现金、进店里口袋，店账记
 * 欠母公司一笔往来。每家店欠着的预拨上限是它三个月租金工资。
 * 抵扣顺序：亏损先花口袋、不够公司现金付、还不够记欠账；盈利
 * 先还欠账、再自动归还预拨、余下进公司现金。老板亲手收回的
 * 只能是口袋里还没花掉的；已经花掉的那截等盈利自动归还。
 * 现金不够、超上限、金额不对，整笔拒绝、什么都不改。 */
function _ovAdvanceCapCny(store) {
  var m = store ? _ovMarket(store.marketId) : null;
  var rent = store && _ovNum(store.rentMonth) != null && store.rentMonth >= 0
    ? store.rentMonth : (m ? m.rentMonth : 0);
  var labor = store && _ovNum(store.laborMonth) != null && store.laborMonth >= 0
    ? store.laborMonth : (m ? m.laborMonth : 0);
  return Math.round((rent + labor) * OVERSEAS_WORKING_CAP_MONTHS);
}
function _ovWorkingOf(store) {
  var cap = _ovAdvanceCapCny(store);
  var outstanding = Math.max(0, Math.round(_ovNum(store.advanceOutstandingCny) || 0));
  return {
    capCny: cap,
    headroomCny: Math.max(0, cap - outstanding),
    outstandingCny: outstanding,
    cashCny: Math.max(0, Math.round(_ovNum(store.workingCashCny) || 0)),
    givenCny: Math.max(0, Math.round(_ovNum(store.advanceGivenCny) || 0)),
    recalledCny: Math.max(0, Math.round(_ovNum(store.advanceRecalledCny) || 0)),
    autoRepaidCny: Math.max(0, Math.round(_ovNum(store.advanceAutoRepaidCny) || 0)),
    records: Array.isArray(store.advanceRecords) ? store.advanceRecords.slice() : []
  };
}
/* 只读出口：不落键、不动现金；没有这家店标暂无。 */
function overseasWorkingCapital(storeId) {
  var o = _ovPeek();
  var store = o ? _ovFindAnyStore(o, storeId) : null;
  if (!store) {
    return { available: false, storeId: storeId || null, label: null,
      capCny: null, headroomCny: null, outstandingCny: null, cashCny: null,
      presetCny: OVERSEAS_WORKING_PRESET,
      notes: ['这家海外店的周转金账暂无。'] };
  }
  var w = _ovWorkingOf(store);
  return { available: true, storeId: store.id || null, label: _ovStoreLabel(store),
    status: store.status || null, presetCny: OVERSEAS_WORKING_PRESET,
    capCny: w.capCny, headroomCny: w.headroomCny,
    outstandingCny: w.outstandingCny, cashCny: w.cashCny,
    givenCny: w.givenCny, recalledCny: w.recalledCny,
    autoRepaidCny: w.autoRepaidCny, records: w.records,
    note: '母公司预拨的周转金放在店里口袋，店里欠母公司这笔往来。' +
      '亏损先花口袋里的钱；盈利先还欠账，再自动归还预拨，余下才进公司现金。' };
}
function _ovAdvanceAmountArg(amount, preset) {
  if (amount == null) return preset;
  var n = Math.round(+amount);
  return (isFinite(n) && n > 0) ? n : null;
}
function overseasAdvanceWorkingCapital(storeId, amount) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有开业的海外门店，先把店开起来再预拨周转金。' };
  var store = _ovFindAnyStore(o, storeId);
  if (!store) {
    return { ok: false, reason: storeId ? '没有这家海外店。' : '眼下没有开业的海外门店。' };
  }
  var label = _ovStoreLabel(store);
  if (store.status === 'closed') {
    return { ok: false, reason: label + '已经关了，不再预拨周转金。' };
  }
  var w = _ovWorkingOf(store);
  var amt = _ovAdvanceAmountArg(amount,
    Math.min(OVERSEAS_WORKING_PRESET, w.headroomCny));
  if (amt == null || amt <= 0) {
    return { ok: false, reason: w.headroomCny <= 0
      ? label + '欠母公司的周转金已经到上限 ' + _ovMoney(w.capCny) +
        '（三个月租金工资），先等它盈利归还或亲手收回再预拨。'
      : '预拨金额要填一个正数，这回什么都没动。' };
  }
  if (amt > w.headroomCny) {
    return { ok: false, reason: label + '最多还能预拨 ' + _ovMoney(w.headroomCny) +
      '（欠着的预拨上限是三个月租金工资 ' + _ovMoney(w.capCny) + '，眼下欠着 ' +
      _ovMoney(w.outstandingCny) + '），填的 ' + _ovMoney(amt) +
      ' 超了，整笔先不拨，什么都没动。' };
  }
  if (!_ovCanPay(amt)) return _ovNoCash(amt, '预拨给' + label + '的周转金');
  if (!_ovSpend(amt, '预拨周转金给' + label)) {
    return { ok: false, reason: '周转金没拨成，钱没动。' };
  }
  _ovHeal(o);
  var day = _ovDay();
  store.workingCashCny += amt;
  store.advanceOutstandingCny += amt;
  store.advanceGivenCny += amt;
  store.advanceRecords.push({ id: 'ov-advance-' + day + '-' + store.advanceRecords.length,
    day: day, kind: 'advance', amountCny: amt, cashMoved: true,
    workingCashAfterCny: store.workingCashCny,
    outstandingAfterCny: store.advanceOutstandingCny });
  if (store.advanceRecords.length > OVERSEAS_WORKING_RECORD_CAP) {
    store.advanceRecords.splice(0, store.advanceRecords.length - OVERSEAS_WORKING_RECORD_CAP);
  }
  _ovLog(o, day, '母公司预拨周转金 ' + _ovMoney(amt) + ' 给' + label +
    '，钱进了店里口袋（口袋里现在 ' + _ovMoney(store.workingCashCny) +
    '），店里欠母公司预拨一共 ' + _ovMoney(store.advanceOutstandingCny) +
    '。往后店里亏损先花这笔钱，盈利先还欠账、再自动归还预拨。', amt);
  _ovBump();
  return { ok: true, storeId: store.id, label: label, amountCny: amt,
    workingCashCny: store.workingCashCny,
    advanceOutstandingCny: store.advanceOutstandingCny,
    capCny: w.capCny, headroomCny: w.headroomCny - amt,
    text: '已预拨周转金 ' + _ovMoney(amt) + ' 给' + label +
      '，店里欠母公司预拨一共 ' + _ovMoney(store.advanceOutstandingCny) + '。' };
}
function overseasRecallWorkingCapital(storeId, amount) {
  var o = _ovPeek();
  if (!o) return { ok: false, reason: '眼下没有海外门店，没有周转金可收回。' };
  var store = _ovFindAnyStore(o, storeId);
  if (!store) {
    return { ok: false, reason: storeId ? '没有这家海外店。' : '眼下没有海外门店。' };
  }
  var label = _ovStoreLabel(store);
  var w = _ovWorkingOf(store);
  if (w.cashCny <= 0) {
    return { ok: false, reason: label + '口袋里眼下没有周转金可收回' +
      (w.outstandingCny > 0 ? '，欠母公司的预拨 ' + _ovMoney(w.outstandingCny) +
        ' 已经花在店里，等它盈利了自动归还。' : '。') };
  }
  var amt = _ovAdvanceAmountArg(amount, w.cashCny);
  if (amt == null) return { ok: false, reason: '收回金额要填一个正数，这回什么都没动。' };
  if (amt > w.cashCny) {
    return { ok: false, reason: label + '口袋里只有 ' + _ovMoney(w.cashCny) +
      ' 周转金，收回 ' + _ovMoney(amt) + ' 不够，整笔先不收，什么都没动。' +
      (w.outstandingCny > w.cashCny ? '欠着的预拨里已经花掉的那截，等店里盈利自动归还。' : '') };
  }
  if (!_ovEarn(amt, '收回' + label + '的周转金')) {
    return { ok: false, reason: '周转金没收成，钱没动。' };
  }
  _ovHeal(o);
  var day = _ovDay();
  store.workingCashCny -= amt;
  store.advanceOutstandingCny = Math.max(0, store.advanceOutstandingCny - amt);
  store.advanceRecalledCny += amt;
  store.advanceRecords.push({ id: 'ov-advance-' + day + '-recall-' + store.advanceRecords.length,
    day: day, kind: 'recall', amountCny: amt, cashMoved: true,
    workingCashAfterCny: store.workingCashCny,
    outstandingAfterCny: store.advanceOutstandingCny });
  if (store.advanceRecords.length > OVERSEAS_WORKING_RECORD_CAP) {
    store.advanceRecords.splice(0, store.advanceRecords.length - OVERSEAS_WORKING_RECORD_CAP);
  }
  _ovLog(o, day, '母公司收回' + label + '的周转金 ' + _ovMoney(amt) +
    '，已经进公司现金；店里口袋还剩 ' + _ovMoney(store.workingCashCny) +
    '，欠母公司的预拨还剩 ' + _ovMoney(store.advanceOutstandingCny) + '。', 0);
  _ovBump();
  return { ok: true, storeId: store.id, label: label, amountCny: amt,
    workingCashCny: store.workingCashCny,
    advanceOutstandingCny: store.advanceOutstandingCny,
    text: '已收回' + label + '的周转金 ' + _ovMoney(amt) + '，进了公司现金。' };
}

/* ================= 只读总览（不落键、不动现金） ================= */
function _ovStoreOverview(o, st3, day) {
  var stm = _ovMarket(st3.marketId);
  var cc = _ovCloseCost(st3);
  var at = _ovLocalizationAt(st3, day);
  var ls = st3.localSupply || null;
  var lk = ls ? _ovLocalKind(ls.kind) : null;
  var debtInfo = _ovDebtInfo(st3, day);
  return {
    id: st3.id || ('ov-store-' + (st3.storeNo || 1)),
    storeNo: st3.storeNo || 1, label: _ovStoreLabel(st3),
    marketId: st3.marketId, marketName: stm ? stm.name : '', status: st3.status,
    openedDay: st3.openedDay, pausedDay: st3.pausedDay, closedDay: st3.closedDay,
    currency: st3.currency, currencyLabel: st3.currencyLabel,
    todayRate: overseasFxRate(st3.marketId, day),
    rentMonth: st3.rentMonth, laborMonth: st3.laborMonth,
    teamSize: st3.teamSize, wageMonth: st3.wageMonth,
    openCost: st3.openCost, debtCny: st3.debtCny || 0,
    debt: debtInfo,
    reputationBoostTotalCny: _ovReputationBoostState(st3).totalCny,
    standingScore: debtInfo.standingScore,
    standingTrend: debtInfo.standingTrend,
    standingHistoryArchive: debtInfo.standingHistoryArchive,
    guestFactor: debtInfo.guestFactor,
    reputationReview: debtInfo.reputationReview,
    monthlyFeesCny: Math.max(0, Math.round(_ovNum(st3.monthlyFeesCny) || 0)),
    receivableCny: st3.receivableCny || 0,
    workingCapital: (function () {
      var w = _ovWorkingOf(st3);
      return { capCny: w.capCny, headroomCny: w.headroomCny,
        outstandingCny: w.outstandingCny, cashCny: w.cashCny,
        givenCny: w.givenCny, recalledCny: w.recalledCny,
        autoRepaidCny: w.autoRepaidCny, presetCny: OVERSEAS_WORKING_PRESET };
    })(),
    lastSettledDay: st3.lastSettledDay,
    closeCost: st3.status === 'closed' ? st3.closeCost : cc.total,
    closeSeverance: cc.severance, closeLeaseExit: cc.leaseExit,
    closePaidCny: st3.closePaidCny || 0, closeDebtCny: st3.closeDebtCny || 0,
    supplyLive: !!_ovActiveSupplyFor(o, st3.marketId),
    localPremiumRate: (ls && ls.status === 'active' && lk)
      ? lk.premiumRate : OVERSEAS_LOCAL_PREMIUM,
    localization: {
      tier: at.tier, tierLabel: at.tierLabel,
      pendingTier: at.pendingTier, pendingLabel: at.pendingLabel,
      transitioning: at.transitioning, effectiveDay: at.effectiveDay,
      guestFactor: Math.round(at.guestFactor * 10000) / 10000,
      localShare: Math.round(at.localShare * 10000) / 10000
    },
    localSupply: ls ? {
      kind: ls.kind, kindLabel: lk ? lk.label : '', status: ls.status,
      builtDay: ls.builtDay, buildCost: ls.buildCost, monthlyFee: ls.monthlyFee,
      nextChargeDay: ls.nextChargeDay, totalPaid: ls.totalPaid,
      stoppedReason: ls.stoppedReason || '',
      localShareFloor: lk ? lk.localShareFloor : null,
      premiumRate: lk ? lk.premiumRate : null
    } : null,
    totals: { days: (st3.totals && st3.totals.days) || 0,
      revenueCny: (st3.totals && st3.totals.revenueCny) || 0,
      costCny: (st3.totals && st3.totals.costCny) || 0,
      netCny: (st3.totals && st3.totals.netCny) || 0,
      cashDeltaCny: (st3.totals && st3.totals.cashDeltaCny) || 0,
      revenueFx: st3.totals && _ovNum(st3.totals.revenueFx) != null
        ? st3.totals.revenueFx : null,
      costFx: st3.totals && _ovNum(st3.totals.costFx) != null
        ? st3.totals.costFx : null,
      netFx: st3.totals && _ovNum(st3.totals.netFx) != null
        ? st3.totals.netFx : null },
    /* 集团账逐家对平与本月单列（只读现算，缺旧记录标暂无）。 */
    contribution: _ovContribution(o, st3),
    month: _ovMonth(o, st3, _ovYmOfDay(day)),
    ledger: Array.isArray(st3.ledger) ? st3.ledger.slice() : []
  };
}
function overseasOverview() {
  var o = _ovPeek();
  var day = _ovDay();
  var markets = OVERSEAS_MARKETS.map(function (m) {
    var r = o && o.research ? o.research[m.id] : null;
    var status = !r ? 'none' : r.status;
    return {
      id: m.id, name: m.name, status: status,
      currency: m.currency, currencyLabel: m.currencyLabel,
      todayRate: overseasFxRate(m.id, day), teamSize: m.teamSize,
      researchCost: OVERSEAS_RESEARCH_COST, researchDays: OVERSEAS_RESEARCH_DAYS,
      startedDay: r ? r.startedDay : null,
      doneDay: r ? r.doneDay : null,
      lastDoneDay: r ? r.lastDoneDay : null,
      canResearch: status === 'none' ||
        (status === 'done' && r.lastDoneDay != null && day >= r.lastDoneDay + OVERSEAS_RESEARCH_COOLDOWN),
      refreshDay: (status === 'done' && r.lastDoneDay != null)
        ? r.lastDoneDay + OVERSEAS_RESEARCH_COOLDOWN : null,
      report: r && r.report ? {
        sizeYi: r.report.sizeYi, rentMonth: r.report.rentMonth,
        competition: r.report.competition, competitionLabel: r.report.competitionLabel,
        tasteFit: r.report.tasteFit, laborMonth: r.report.laborMonth,
        note: r.report.note, cycle: r.report.cycle, doneDay: r.report.doneDay
      } : null
    };
  });
  var rawStores = o ? (Array.isArray(o.stores) && o.stores.length
    ? o.stores : (o.store ? [o.store] : [])) : [];
  var stores = rawStores.filter(function (st) {
    return st && typeof st === 'object' && _ovMarket(st.marketId);
  }).map(function (st) { return _ovStoreOverview(o, st, day); });
  var liveStores = stores.filter(function (st) {
    return st.status === 'open' || st.status === 'paused';
  });
  var prep = null;
  if (o && o.prep && _ovMarket(o.prep.marketId)) {
    var p = o.prep, pm = _ovMarket(p.marketId);
    var pHistory = Array.isArray(p.history) ? p.history : [];
    prep = {
      marketId: p.marketId, marketName: pm.name, status: p.status,
      ordinal: p.ordinal || 1, label: _ovPrepLabel(p),
      openedStoreId: p.openedStoreId || null,
      active: _ovPrepActive(o),
      stageIndex: p.stageIndex, startedDay: p.startedDay, spent: p.spent,
      stageStartedDay: p.stageStartedDay, stageDoneDay: p.stageDoneDay,
      remainingDays: p.remainingDays, readyDay: p.readyDay,
      stages: OVERSEAS_STAGES.map(function (st, idx) {
        var rec = null;
        for (var i = 0; i < pHistory.length; i++) {
          if (pHistory[i].stageId === st.id) rec = pHistory[i];
        }
        return { id: st.id, label: st.label, cost: st.cost, days: st.days, desc: st.desc,
          state: p.status === 'ready' || idx < p.stageIndex ? 'done'
            : idx === p.stageIndex && p.status === 'doing' ? 'doing'
            : idx === p.stageIndex && p.status === 'paused' ? 'paused' : 'waiting',
          startedDay: rec ? rec.startedDay : null, doneDay: rec ? rec.doneDay : null };
      }),
      nextStage: (p.status === 'between' && p.stageIndex < OVERSEAS_STAGES.length)
        ? { id: OVERSEAS_STAGES[p.stageIndex].id, label: OVERSEAS_STAGES[p.stageIndex].label,
            cost: OVERSEAS_STAGES[p.stageIndex].cost, days: OVERSEAS_STAGES[p.stageIndex].days }
        : null,
      canOpen: p.status === 'ready' && !p.openedStoreId &&
        liveStores.length < OVERSEAS_MAX_STORES,
      openCost: OVERSEAS_OPEN_COST,
      currency: pm.currency, currencyLabel: pm.currencyLabel,
      todayRate: overseasFxRate(pm.id, day),
      teamSize: pm.teamSize
    };
  }
  var rawSupplies = o ? (Array.isArray(o.supplies) && o.supplies.length
    ? o.supplies : (o.supply ? [o.supply] : [])) : [];
  var supplies = rawSupplies.filter(function (s) {
    return s && typeof s === 'object' && _ovMarket(s.marketId) && _ovMode(s.mode);
  }).map(function (s) {
    var sm = _ovMarket(s.marketId), smode = _ovMode(s.mode);
    return {
      marketId: s.marketId, marketName: sm.name, mode: s.mode,
      modeLabel: smode.label, status: s.status,
      builtDay: s.builtDay, buildCost: s.buildCost, monthlyFee: s.monthlyFee,
      nextChargeDay: s.nextChargeDay, totalPaid: s.totalPaid,
      feeDebtCny: Math.max(0, Math.round(_ovNum(s.feeDebtCny) || 0)),
      stoppedReason: s.stoppedReason || '',
      estimate: _ovSupplyEstimate(sm, smode)
    };
  });
  var supply = supplies.length
    ? (supplies.filter(function (s) { return s.status !== 'stopped'; })[0] || supplies[0])
    : null;
  var gate = o ? _ovNextStoreGate(
    { stores: rawStores, storeHistory: o.storeHistory, regionOffice: o.regionOffice }, day)
    : { eligible: true, liveCount: 0, targetOrdinal: 1, checks: [], reason: '' };
  var ro = o && o.regionOffice && typeof o.regionOffice === 'object' ? o.regionOffice : null;
  var regionOffice = ro ? {
    status: ro.status, openedDay: ro.openedDay, closedDay: ro.closedDay || null,
    setupCost: ro.setupCost, monthlyFee: ro.monthlyFee,
    nextChargeDay: ro.nextChargeDay, totalPaid: ro.totalPaid,
    debtCny: ro.debtCny || 0,
    allocations: Array.isArray(ro.allocations) ? ro.allocations.slice() : null,
    savingActive: ro.status === 'active' && !(ro.debtCny > 0) && liveStores.length >= 2
  } : null;
  return {
    started: !!o, day: day, markets: markets, prep: prep,
    supply: supply, supplies: supplies,
    store: stores.length ? stores[0] : null, stores: stores,
    /* 早先关了的店（v2.75）：整家留档几家、合起来留底
     * 那一本什么样，只读现算，没有留底时为 null。 */
    storeHistoryCount: o && Array.isArray(o.storeHistory)
      ? o.storeHistory.length : 0,
    storeHistoryCap: _ovStoreHistoryCap(),
    storeHistoryTotalCount: _ovStoreHistoryTotalCount(o),
    storeHistorySummary: o
      ? _ovStoreHistorySummaryView(o.storeHistorySummary) : null,
    liveStoreCount: liveStores.length, maxStores: OVERSEAS_MAX_STORES,
    nextStoreGate: gate,
    thirdStoreMinDays: OVERSEAS_THIRD_STORE_MIN_DAYS,
    thirdStoreMinNetCny: OVERSEAS_THIRD_STORE_MIN_NET_CNY,
    regionOffice: regionOffice,
    regionSetupCost: OVERSEAS_REGION_SETUP_COST,
    regionMonthlyFee: OVERSEAS_REGION_MONTHLY_FEE,
    regionSavingRate: OVERSEAS_REGION_SAVING_RATE,
    regionSavingCapDay: OVERSEAS_REGION_SAVING_CAP_DAY,
    canSetupRegion: liveStores.length >= 2 &&
      !(regionOffice && regionOffice.status === 'active'),
    localizationTiers: OVERSEAS_LOCALIZATION_TIERS.map(function (t) {
      return { id: t.id, label: t.label, guestFactor: t.guestFactor,
        localShare: t.localShare, adjustCost: t.adjustCost, desc: t.desc };
    }),
    localizationTransitionDays: OVERSEAS_LOCALIZATION_TRANSITION_DAYS,
    localSupplyKinds: OVERSEAS_LOCAL_SUPPLY_KINDS.map(function (k) {
      return { id: k.id, label: k.label, buildCost: k.buildCost,
        monthlyFee: k.monthlyFee, localShareFloor: k.localShareFloor,
        premiumRate: k.premiumRate, desc: k.desc };
    }),
    openCost: OVERSEAS_OPEN_COST,
    supplyModes: OVERSEAS_SUPPLY_MODES.map(function (md) {
      return { id: md.id, label: md.label, buildCost: md.buildCost,
        monthlyFee: md.monthlyFee, transitDays: md.transitDays, desc: md.desc };
    }),
    stages: OVERSEAS_STAGES.map(function (st) {
      return { id: st.id, label: st.label, cost: st.cost, days: st.days, desc: st.desc };
    }),
    log: o && Array.isArray(o.log) ? o.log.slice() : []
  };
}

/* ================= 界面 ================= */
/* 下一家门槛逐项明示：哪样达标、哪样还没达标、还差多少。 */
function _ovGateChecksHTML(gate, heading) {
  if (!gate || !gate.checks || !gate.checks.length) return '';
  var h = '<p>' + _ovEsc(heading) + '</p><ul>';
  gate.checks.forEach(function (c) {
    h += '<li>' + (c.ok ? '达标' : '还没达标') + '：' + _ovEsc(c.label) +
      '——' + _ovEsc(c.detail) + '</li>';
  });
  return h + '</ul>';
}
function overseasHTML() {
  var ov = overseasOverview();
  var live = ov.stores.filter(function (st) {
    return st.status === 'open' || st.status === 'paused';
  });
  var h = '<div class="overseas-card">';
  h += '<h3>品牌出海预备</h3>';
  if (live.length >= 2) {
    h += '<p>海外已经有' + _ovCountWord(live.length) + '家店在开着：' +
      live.map(function (st) { return _ovEsc(st.label); }).join('、') +
      '。每家店收当地的钱、单独记一本账，每日的账按当日汇率折成人民币进出公司现金。</p>';
  } else if (live.length === 1) {
    h += '<p>' + _ovEsc(live[0].label) + '已经开业，店里收' +
      _ovEsc(live[0].currencyLabel) + '，每日的账按当日汇率折成人民币进出公司现金，' +
      '逐日记在下面。' + (ov.nextStoreGate.eligible
        ? '这一家经营达标了，可以筹备第二家——开在同一市场或已经调研完的新市场都行。'
        : '') + '</p>';
  } else if (ov.stores.length) {
    h += '<p>海外的店已经关了，账留档在下面。想再往海外走，重新调研、重新筹备一家。</p>';
  } else {
    h += '<p>先把海外市场摸清楚，再一步步筹备首店。筹备完成也只是待择日开业，' +
      '不会自己开门，也不会有海外进账——开业的日子由你来定。</p>';
  }

  h += '<h4>海外市场调研</h4>';
  h += '<p>调研一家市场花 ' + _ovMoney(OVERSEAS_RESEARCH_COST) + '、约 ' +
    OVERSEAS_RESEARCH_DAYS + ' 天出报告。报告里的数都是调研估算，给你拿主意用，' +
    '不是当地的真实统计。</p>';
  ov.markets.forEach(function (m) {
    h += '<div><strong>' + _ovEsc(m.name) + '</strong>';
    if (m.status === 'doing') {
      h += ' 正在调研，' + _ovDateTxt(m.doneDay) + '出报告。';
    } else if (m.status === 'done' && m.report) {
      var r = m.report;
      h += ' 调研估算：当地餐饮一年约 ' + r.sizeYi + ' 亿元，铺面月租约 ' +
        _ovMoney(r.rentMonth) + '，竞争' + _ovEsc(r.competitionLabel) +
        '（' + r.competition + ' 分），口味适配 ' + r.tasteFit +
        ' 分，本地团队月工资一共约 ' + _ovMoney(r.laborMonth) + '。' + _ovEsc(r.note);
      if (m.canResearch) {
        h += ' <button onclick="GAME.mut.overseas.startResearch(\'' + m.id + '\')">再调研一轮刷新（' +
          _ovMoney(OVERSEAS_RESEARCH_COST) + '）</button>';
      } else {
        h += ' ' + _ovDateTxt(m.refreshDay) + '之后可以再调研刷新。';
      }
    } else {
      h += ' 还没调研。 <button onclick="GAME.mut.overseas.startResearch(\'' + m.id +
        '\')">开始调研（' + _ovMoney(OVERSEAS_RESEARCH_COST) + '，约 ' +
        OVERSEAS_RESEARCH_DAYS + ' 天）</button>';
    }
    h += '</div>';
  });

  h += '<h4>海外门店筹备</h4>';
  var prep = ov.prep;
  if (prep && prep.active) {
    h += '<p>' + _ovEsc(prep.label) + '已经花了 ' + _ovMoney(prep.spent) + '。</p>';
    h += '<ul>';
    prep.stages.forEach(function (st) {
      var mark = st.state === 'done' ? '（办完了）'
        : st.state === 'doing' ? '（正在办，' + _ovDateTxt(prep.stageDoneDay) + '办完）'
        : st.state === 'paused' ? '（暂停着，还剩 ' + prep.remainingDays + ' 天）' : '（还没开）';
      h += '<li>' + _ovEsc(st.label) + mark + '：' + _ovEsc(st.desc) +
        ' 花 ' + _ovMoney(st.cost) + '、约 ' + st.days + ' 天。</li>';
    });
    h += '</ul>';
    if (prep.status === 'ready') {
      var pmk = _ovMarket(prep.marketId);
      var supplyLive = ov.supplies.some(function (x) {
        return x.marketId === prep.marketId && x.status === 'active';
      });
      h += '<p>筹备完成，待择日开业。眼下还没开门，不在门店名单里，也没有这家店的进账，' +
        '等你定开业的日子。开业费 ' + _ovMoney(OVERSEAS_OPEN_COST) + '，点开业当天真扣，' +
        '现金不够就先不开。开业后店里收' + _ovEsc(prep.currencyLabel) + '（' +
        _ovEsc(prep.currency) + '），今日汇率 ' + _ovRateText(pmk, prep.todayRate) +
        '，每日净额按当日汇率折人民币进出公司现金；本地团队 ' + prep.teamSize +
        ' 人，工资逐日扣。' + (supplyLive
          ? '跨境线路走着，食材关税运费按实际货量进每日账。'
          : '眼下没有走着的跨境线路，食材先在当地采购，价钱高 ' +
            Math.round(OVERSEAS_LOCAL_PREMIUM * 100) + '%，差价进每日账；' +
            '也可以先在下面把线路搭好再开业。') + '</p>';
      h += '<p><button onclick="GAME.mut.overseas.openStore()">择日开业：今天开' +
        _ovEsc(prep.label) + '（开业费 ' + _ovMoney(OVERSEAS_OPEN_COST) +
        '）</button></p>';
    } else if (prep.status === 'between' && prep.nextStage) {
      h += '<p><button onclick="GAME.mut.overseas.startNextStage()">开始下一步「' +
        _ovEsc(prep.nextStage.label) + '」（' + _ovMoney(prep.nextStage.cost) + '，约 ' +
        prep.nextStage.days + ' 天）</button> ' +
        '<button onclick="GAME.mut.overseas.abandonPrep()">放弃筹备（已花的 ' +
        _ovMoney(prep.spent) + ' 不退）</button></p>';
    } else if (prep.status === 'doing') {
      h += '<p><button onclick="GAME.mut.overseas.pausePrep()">暂停这一步</button> ' +
        '<button onclick="GAME.mut.overseas.abandonPrep()">放弃筹备（已花的 ' +
        _ovMoney(prep.spent) + ' 不退）</button></p>';
    } else if (prep.status === 'paused') {
      h += '<p><button onclick="GAME.mut.overseas.resumePrep()">恢复筹备</button> ' +
        '<button onclick="GAME.mut.overseas.abandonPrep()">放弃筹备（已花的 ' +
        _ovMoney(prep.spent) + ' 不退）</button></p>';
    }
  } else {
    if (prep && prep.status === 'abandoned') {
      h += '<p>' + _ovEsc(prep.label) + '的筹备已经放弃，花掉的 ' +
        _ovMoney(prep.spent) + ' 不退。想再来，重新选一个调研完的市场开始。</p>';
    }
    if (!live.length && ov.stores.length) {
      var closedNames = ov.stores.map(function (st) { return st.label; }).join('、');
      h += '<p>' + _ovEsc(closedNames) + '已经关了，遣散与退租的账留档在下面。' +
        '想再来，重新选一个调研完的市场筹备新店，筹备的钱重新花。</p>';
    }
    var ready = ov.markets.filter(function (m) { return m.status === 'done'; });
    if (live.length >= OVERSEAS_MAX_STORES) {
      h += '<p>海外三家店都在开着，先把这三家安顿好，眼下不再筹备第四家；' +
        '真想再开，得先关掉一家。</p>';
    } else if (live.length === 2 && !ov.nextStoreGate.eligible) {
      h += _ovGateChecksHTML(ov.nextStoreGate,
        '筹备第三家店的门槛比第二家更严，先看看这几样够不够：');
      h += '<p>还没全达标，眼下先不筹备第三家，把上面还没达标的补齐再说。</p>';
    } else if (live.length === 1 && !ov.nextStoreGate.eligible) {
      h += '<p>' + _ovEsc(ov.nextStoreGate.reason) + '</p>';
      h += _ovGateChecksHTML(ov.nextStoreGate, '筹备第二家店，先看看这几样够不够：');
    } else if (!ready.length) {
      if (live.length === 2) {
        h += _ovGateChecksHTML(ov.nextStoreGate,
          '筹备第三家店的门槛比第二家更严，先看看这几样够不够：');
      }
      h += '<p>还没有调研完的市场。先完成一家调研，再谈筹备开店。</p>';
    } else {
      var isSecond = live.length === 1;
      var isThird = live.length === 2;
      if (isThird) {
        h += _ovGateChecksHTML(ov.nextStoreGate,
          '筹备第三家店的门槛比第二家更严，这几样都达标了：');
      }
      h += '<p>' + (isThird
        ? '选一个已经调研完的市场，筹备第三家店——开在已经有店的市场也行，开到新市场也行。'
        : isSecond
          ? '选一个已经调研完的市场，筹备第二家店——开在' + _ovEsc(live[0].marketName) +
            '也行，开到新市场也行。'
          : '选一个已经调研完的市场，开始筹备首店。') +
        '第一步「' + _ovEsc(OVERSEAS_STAGES[0].label) + '」花 ' +
        _ovMoney(OVERSEAS_STAGES[0].cost) + '、约 ' + OVERSEAS_STAGES[0].days +
        ' 天；四步一共约 ' +
        _ovMoney(OVERSEAS_STAGES.reduce(function (a, s) { return a + s.cost; }, 0)) +
        '，每一步都由你亲手点开才扣费。中途可以暂停，也可以放弃，放弃后已经花掉的钱不退。</p>';
      ready.forEach(function (m) {
        h += '<p><button onclick="GAME.mut.overseas.' +
          (isThird ? 'startThirdPrep' : isSecond ? 'startSecondPrep' : 'startPrep') +
          '(\'' + m.id + '\')">在' + _ovEsc(m.name) + '筹备' +
          (isThird ? '第三家店' : isSecond ? '第二家店' : '首店') + '</button></p>';
      });
    }
  }

  /* 几家店的归档明细合起来带走（v2.72，v2.73 扩围）：
   * 两家以上（含正在筹备还没开业的那家、早先关了留
   * 档的那几家）才摆这一段；只剩早先留档的一家时也
   * 摆，免得那家的明细没处带走。逐家分开列，还没收
   * 进累计的、还没开业的也逐家列明。存文件不花钱、
   * 记录本身不动，存不了明说整段复制。 */
  var _segAll = _ovStoresArchiveSegments(_ovPeek());
  var _segHistory = 0, _segStores = 0, _segSummary = 0;
  var _segSummaryOlder = 0, _segStandingIssue = 0;
  _segAll.forEach(function (seg) {
    var segStores = seg.summary ? seg.summaryStoreCount : 1;
    _segStores += segStores;
    if (seg.history) _segHistory += segStores;
    if (seg.summary) {
      _segSummary += segStores;
      if (seg.summaryStoreCount > 1) {
        _segSummaryOlder += seg.summaryStoreCount;
      }
    }
    _segStandingIssue += seg.standingIssueCount || 0;
  });
  if (_segAll.length >= 2 || _segHistory >= 1) {
    var _segRows = 0, _segEmpty = 0, _segUnopened = 0;
    _segAll.forEach(function (seg) {
      _segRows += seg.data.rows.length;
      if (seg.empty) _segEmpty += 1;
      if (seg.unopened) _segUnopened += 1;
    });
    h += '<h4>' + (_segStores >= 2
      ? _ovCountWord(_segStores) +
        '家海外店的归档明细合起来带走'
      : '早先关了的海外店归档明细带走') + '</h4>';
    h += '<p>' + _segAll.map(function (seg) {
        return _ovEsc(seg.label) + '（' +
          _ovEsc(seg.marketName || '市场暂无') + '，' +
          _ovEsc(seg.statusText) + '）';
      }).join('、') +
      (_segRows
        ? '收进累计的赶信誉明细可以合起来存成一份文件，' +
          '逐家分开列，数与逐家下载的那份对得上。'
        : '眼下都还没有收进累计的赶信誉轮次，合起来存出来' +
          '会逐家列明哪家还空着' +
          (_segUnopened ? '、哪家还没开业' : '') + '。') +
      (_segHistory
        ? '早先关了留档的 ' + _segHistory +
          ' 家也算在里面，已关店的逐家写明。'
        : '') +
      (_segRows && _segEmpty
        ? '其中还没有收进累计的、还没开业的也逐家列明，不会漏掉。'
        : '') +
      '存文件不花钱，记录本身不动，存不了会明说请整段复制。</p>';
    if (_segSummary) {
      h += '<p>整家账只留最近 ' + _ovStoreHistoryCap() +
        ' 家；更早关了的 ' + _segSummary +
        ' 家整家账没再逐家留着，已经合起来留底，店名、市场、' +
        '关店日子和关键数都在这份明细里逐家列着，不会悄悄没掉' +
        (_segSummaryOlder
          ? '；其中最早的 ' + _segSummaryOlder +
            ' 家逐家店名没再留，只剩合起来的关键数，也列明了'
          : '') + '。</p>';
    }
    if (_segStandingIssue) {
      h += '<p>有 ' + _segStandingIssue +
        ' 家早先留档的店，本地口碑分记下的对不上：能修正的' +
        '已经修正，实在对不上的标暂无，不拿编的分数顶替。</p>';
    }
    h += '<p><button onclick="GAME.mut.overseas.' +
      'downloadStoresArchive(\'csv\')">下载几家店归档明细（表格）</button> ' +
      '<button onclick="GAME.mut.overseas.' +
      'downloadStoresArchive(\'text\')">下载几家店归档明细（文字）</button> ' +
      '<button onclick="GAME.mut.overseas.' +
      'showStoresArchiveExport(\'csv\')">导出几家店归档明细（表格）</button> ' +
      '<button onclick="GAME.mut.overseas.' +
      'showStoresArchiveExport(\'text\')">导出几家店归档明细（文字）</button></p>';
    if (_ovStoresArchiveExportShown) {
      var _segExp = overseasStoresArchiveExport(
        _ovStoresArchiveExportShown.format);
      if (_segExp.ok) {
        h += '<p>' + _ovEsc(_segExp.note) +
          '下面这份整段复制就能留底。</p>' +
          '<textarea readonly rows="8" style="width:100%;' +
          'box-sizing:border-box;padding:6px;font-size:13px">' +
          _ovEsc(_segExp.content) + '</textarea>' +
          '<p><button onclick="GAME.mut.overseas.' +
          'showStoresArchiveExport(\'hide\')">收起这一份</button></p>';
      }
    }
  }

  ov.stores.forEach(function (so) {
    var smk = _ovMarket(so.marketId);
    var isFirstLive = live.length && live[0].id === so.id;
    var idArg = isFirstLive ? '' : '\'' + so.id + '\'';
    h += '<h4>' + _ovEsc(so.label) + '经营账</h4>';
    if (so.status === 'closed') {
      h += '<p>这家店' + _ovDateTxt(so.openedDay) + '开业、' + _ovDateTxt(so.closedDay) + '关店。遣散本地团队 ' + so.teamSize + ' 人花了 ' + _ovMoney(so.closeSeverance) +
        '，退租花了 ' + _ovMoney(so.closeLeaseExit) + '，现金付了 ' +
        _ovMoney(so.closePaidCny) +
        (so.closeDebtCny > 0 ? '，还欠 ' + _ovMoney(so.closeDebtCny) + ' 记在账上。' : '，全付清了。') +
        '关店后不再结算，下面的账是留档。</p>';
    } else {
      h += '<p>' + (so.status === 'paused'
          ? '眼下暂停营业：没有营收，团队工资和食材不花，铺面租金照付逐日扣。'
          : '正在营业，明日起的每一天都逐日结算。') +
        _ovDateTxt(so.openedDay) + '开业，开业费 ' + _ovMoney(so.openCost) +
        ' 已付。店里收' + _ovEsc(so.currencyLabel) + '（' + _ovEsc(so.currency) +
        '），今日汇率 ' + _ovRateText(smk, so.todayRate) +
        '。铺面月租 ' + _ovMoney(so.rentMonth) + '，本地团队 ' + so.teamSize +
        ' 人、每人月薪约 ' + _ovMoney(so.wageMonth) + '，工资一共每月 ' +
        _ovMoney(so.laborMonth) + '，租金工资都逐日扣。' +
        (so.supplyLive
          ? '食材一部分走跨境线路送、一部分在当地买，关税运费只算跨境那部分，逐日进账。'
          : '眼下没走跨境线路，食材全在当地采购，价钱高 ' +
            Math.round(so.localPremiumRate * 100) + '%，差价进每日账。') + '</p>';
    }
    if (so.debtCny > 0) {
      var di = so.debt || {};
      var bk = di.buckets || {};
      h += '<p><b>欠账催收：</b>这家店还欠着 ' + _ovMoney(so.debtCny) +
        '（亏损、月费口袋不够或关店时现金不够付的部分），记在账上不藏；' +
        '往后盈利先还这笔，余下才进公司现金。最久一笔' + _ovDateTxt(di.sinceDay) + '欠下，已经欠了 ' + di.ageDays + ' 天（' + _ovEsc(di.bandLabel) + '档）。' +
        '按账龄分：还没满 30 天 ' + _ovMoney(bk.under30Cny || 0) +
        '，欠满 30 天 ' + _ovMoney(bk.d30Cny || 0) +
        '，欠满 60 天 ' + _ovMoney(bk.d60Cny || 0) +
        '，欠满 90 天 ' + _ovMoney(bk.d90Cny || 0) + '。' +
        (di.penaltyTotalCny > 0
          ? '拖久了已经添过罚息一共 ' + _ovMoney(di.penaltyTotalCny) + '。' : '') +
        (di.negotiationFeesTotalCny > 0
          ? '谈展期的谈判费一共花过 ' + _ovMoney(di.negotiationFeesTotalCny) + '。' : '') +
        '</p>';
      h += '<p>' + _ovEsc(di.reminder) + '</p>';
      if (di.pauseHint) h += '<p>' + _ovEsc(di.pauseHint) + '</p>';
      h += '<p><button onclick="GAME.mut.overseas.injectDebtCapital(\'' + so.id +
        '\')">母公司注资补欠 ' + _ovMoney(so.debtCny) + '（全清）</button> ' +
        '真扣公司现金补上欠账，记母公司往来，不算这家店的营收。' +
        (so.debtCny > OVERSEAS_WORKING_PRESET
          ? ' <button onclick="GAME.mut.overseas.injectDebtCapital(\'' + so.id +
            '\',' + OVERSEAS_WORKING_PRESET + ')">先注资 ' +
            _ovMoney(OVERSEAS_WORKING_PRESET) + '</button> 先清一截，最久的那笔先还。'
          : '') + '</p>';
      if (!di.extensionActive) {
        h += '<p>这回谈判费按欠账多少算：' +
          _ovEsc(di.negotiationFeeBasis) + '</p>';
        h += '<p><button onclick="GAME.mut.overseas.negotiateDebtExtension(\'' + so.id +
          '\')">跟本地供应商和房东谈展期（谈判费 ' + _ovMoney(di.negotiationFeeCny) +
          '）</button> 谈妥后 ' + di.extensionDays +
          ' 天不添罚息、本地人先不催，本地信誉每 ' +
          di.recoveryDaysPerBand +
          ' 天缓一档慢慢回来；欠账一分不少，谈得越多谈判费越贵。</p>';
      }
      h += '<p>还欠着账时，做本地公益、品控投入或本地口碑活动' +
        '也不能把信誉提前缓回来，先把欠账还清，信誉恢复期里再做才管用。</p>';
    } else if (so.debt && so.debt.recoveryActive) {
      var rdi = so.debt;
      h += '<p><b>本地信誉还在慢慢缓过来：</b>这家店欠账已经还清了，' +
        '但本地供应商和房东还盯着。眼下' + _ovEsc(rdi.reputationLabel) +
        '，来客约少 ' + Math.round((1 - rdi.trafficFactor) * 100) +
        '%，当地采购差价还高约 ' +
        (Math.round(rdi.premiumUpliftRate * 1000) / 10) +
        ' 个百分点；每 ' + rdi.recoveryDaysPerBand +
        ' 天缓一档，还差 ' + rdi.recoveryDaysRemaining +
        ' 天，到' + _ovDateTxt(rdi.recoveryFullDay) + '完全回到平常。这段日子再欠上新账，就按新欠账的账龄' +
        '重新收紧，不跟这回叠着算。</p>';
      h += '<p>想让信誉早点缓回来，可以亲手做下面三类事，' +
        '钱从公司现金出，不动店里口袋；不同类同一天可各做一回，' +
        '同类要隔些日子再做。' +
        (rdi.reputationBoostTotalCny > 0
          ? '这家店赶信誉已经一共花过 ' +
            _ovMoney(rdi.reputationBoostTotalCny) + '。' : '') + '</p>';
      (rdi.reputationBoostOptions || []).forEach(function (b) {
        if (b.coolingDown) {
          h += '<p>' + _ovEsc(b.label) + _ovDateTxt(b.lastDay) + '刚做过，同类要隔 ' + b.cooldownDays + ' 天，' + _ovDateTxt(b.nextAvailableDay) + '之后再做。</p>';
          return;
        }
        h += '<p><button onclick="GAME.mut.overseas.boostReputation(\'' +
          so.id + '\',\'' + b.id + '\')">做' + _ovEsc(b.label) +
          '（花 ' + _ovMoney(b.costCny) + '，公司现金）</button> ' +
          _ovEsc(b.desc) + '预计完全恢复提前 ' + b.effectiveAdvanceDays +
          ' 天' +
          (b.effectiveAdvanceDays < b.advanceDays
            ? '（本来能提前 ' + b.advanceDays + ' 天，眼下只差 ' +
              rdi.recoveryDaysRemaining + ' 天，提前到平常为止）' : '') +
          (b.completesRecovery
            ? '，做完本地信誉就回到平常，来客与采购差价不受影响。'
            : '，做完' + _ovEsc(b.reputationLabelAfter) + '，来客约少 ' +
              Math.round((1 - b.trafficFactorAfter) * 100) +
              '%，还差 ' + b.recoveryDaysRemainingAfter +
              ' 天，到' + _ovDateTxt(b.recoveryFullDayAfter) + '完全回到平常。') +
          '做完本地口碑分涨到 ' + b.standingScoreAfter + ' 分。' +
          '同类要隔 ' + b.cooldownDays + ' 天再做。</p>';
      });
    } else if (so.debt && so.debt.reputationBoostTotalCny > 0) {
      h += '<p>这家店的本地信誉已经回到平常，来客与当地采购差价' +
        '不受影响，眼下无需再做本地公益、品控投入或本地口碑活动' +
        '赶信誉。这家店赶信誉一共花过 ' +
        _ovMoney(so.debt.reputationBoostTotalCny) + '。</p>';
    }
    /* 本地口碑长期分与赶信誉回头看（v2.64，v2.65 历轮与
     * 走势）：分数、离中性多远、近来涨跌打哪来、眼下对
     * 来客的影响明示，分数这些日子怎么走的收起来点开看；
     * 赶信誉最近一轮直接展开，往轮收起来点开看，每一轮
     * 只报记下的起止日子、花费、提前天数与来客对照，读
     * 不到的标暂无。关了的店只留有记录的那部分。 */
    if (so.debt && (so.status !== 'closed' || so.debt.standingTracked)) {
      h += '<p>' + _ovEsc(so.debt.standingText) + '</p>';
      var _trend = so.debt.standingTrend;
      if (so.debt.standingTracked && _trend) {
        h += '<p>眼下' + _ovEsc(_trend.distanceText) + '。' +
          _ovEsc(_trend.recentText) +
          (_trend.decaySinceLastEvent
            ? _ovEsc(_trend.decaySinceLastEvent.text) : '') + '</p>';
        if (_trend.points.length || _trend.historyArchive) {
          h += '<details style="margin-top:6px">' +
            '<summary style="cursor:pointer;font-weight:800;' +
            'padding:10px 0;min-height:44px">本地口碑分这些日子' +
            '怎么走的，点开看（共 ' + _trend.points.length +
            ' 笔' + (_trend.historyArchive &&
                _trend.historyArchive.count > 0
              ? '，更早 ' + _trend.historyArchive.count +
                ' 笔收在累计里' : '') +
            '）</summary><ul>';
          _trend.points.slice().reverse().forEach(function (pt) {
            h += '<li>' + _ovEsc(pt.text) + '</li>';
          });
          if (_trend.historyArchive) {
            h += '<li>' + _ovEsc(_trend.historyArchive.text) + '</li>';
          }
          h += '</ul></details>';
        }
      }
    }
    if (so.debt && so.debt.reputationReview) {
      var _rev = so.debt.reputationReview;
      if (_rev.latest) {
        h += '<p><b>回头看这回赶信誉：</b>' +
          _ovEsc(_rev.latest.text) + '</p>';
        if ((_rev.earlier && _rev.earlier.length) || _rev.legacy ||
            _rev.episodeArchive) {
          h += '<details style="margin-top:6px">' +
            '<summary style="cursor:pointer;font-weight:800;' +
            'padding:10px 0;min-height:44px">前面几轮赶信誉，' +
            '点开回头看（这家店赶信誉一共花过 ' +
            _ovMoney(_rev.totalCny) + '）</summary><ul>';
          (_rev.earlier || []).forEach(function (ep) {
            h += '<li>' + _ovEsc(ep.summaryText) + '</li>';
          });
          if (_rev.episodeArchive) {
            h += '<li>' + _ovEsc(_rev.episodeArchive.text) + '</li>';
          }
          if (_rev.legacy) {
            h += '<li>' + _ovEsc(_rev.legacy.summaryText) + '</li>';
          }
          h += '</ul></details>';
        }
      } else if (_rev.episodeArchive || _rev.legacy) {
        if (_rev.episodeArchive) {
          h += '<p>' + _ovEsc(_rev.episodeArchive.text) + '</p>';
        }
        if (_rev.legacy) {
          h += '<p>' + _ovEsc(_rev.legacy.text) + '</p>';
        }
      }
      /* 收进累计的明细存成文件带走（v2.71）：表格与
       * 文字两种，也可以先摆出来整段复制留底；还没收
       * 进累计时明说存出来只有表头。都不花钱、记录
       * 本身不动，存不了会明说。 */
      h += '<p>' + (_rev.episodeArchive
        ? '这家店收进累计的赶信誉明细可以存成一份文件带走，' +
          '也可以先摆出来整段复制留底，还可以逐段核对一遍' +
          '对不对得平。'
        : '这家店还没有收进累计的赶信誉轮次，眼下存出来只有' +
          '表头；往后收进累计的轮次都在这份明细里。') +
        '存文件与核对都不花钱，记录本身不动。</p>';
      h += '<p><button onclick="GAME.mut.overseas.' +
        'downloadStoreArchive(\'' + so.id +
        '\',\'csv\')">下载归档明细（表格）</button> ' +
        '<button onclick="GAME.mut.overseas.' +
        'downloadStoreArchive(\'' + so.id +
        '\',\'text\')">下载归档明细（文字）</button> ' +
        '<button onclick="GAME.mut.overseas.' +
        'showStoreArchiveExport(\'' + so.id +
        '\',\'csv\')">导出归档明细（表格）</button> ' +
        '<button onclick="GAME.mut.overseas.' +
        'showStoreArchiveExport(\'' + so.id +
        '\',\'text\')">导出归档明细（文字）</button> ' +
        '<button onclick="GAME.mut.overseas.' +
        'showStoreArchiveCheck(\'' + so.id +
        '\',\'show\')">核对归档明细</button></p>';
      /* 归档核对（v2.76）：逐轮、更早合起来的一段与全部
       * 轮次总数逐项对一遍，导出行数一并对平；只看不动，
       * 没记下的标暂无。 */
      if (_ovArchiveCheckShown &&
          _ovArchiveCheckShown.storeId === so.id) {
        var _chk = overseasStoreArchiveCheck(so.id);
        if (_chk.ok) {
          h += '<p>' + _ovEsc(_chk.text) + '</p>' +
            '<p><button onclick="GAME.mut.overseas.' +
            'showStoreArchiveCheck(\'' + so.id +
            '\',\'hide\')">收起核对</button></p>';
        }
      }
      if (_ovArchiveExportShown &&
          _ovArchiveExportShown.storeId === so.id) {
        var _exp = overseasStoreArchiveExport(so.id,
          _ovArchiveExportShown.format);
        if (_exp.ok) {
          h += '<p>' + _ovEsc(_exp.note) +
            '下面这份整段复制就能留底。</p>' +
            '<textarea readonly rows="8" style="width:100%;' +
            'box-sizing:border-box;padding:6px;font-size:13px">' +
            _ovEsc(_exp.content) + '</textarea>' +
            '<p><button onclick="GAME.mut.overseas.' +
            'showStoreArchiveExport(\'' + so.id +
            '\',\'hide\')">收起这一份</button></p>';
        }
      }
    }
    if (so.receivableCny > 0) {
      h += '<p>还有 ' + _ovMoney(so.receivableCny) + ' 盈利没能进到公司现金，记在账上等着收。</p>';
    }
    var wc = so.workingCapital;
    if (wc) {
      h += '<p>周转金：母公司可以预拨一笔钱放在店里口袋，店里欠母公司这笔往来，' +
        '欠着的最多是三个月租金工资 ' + _ovMoney(wc.capCny) +
        '。店里亏损先花口袋里的钱，不够再从公司现金付；本地供应链与' +
        '跨境线路的月维护费也从口袋付，口袋不够记这家店欠账，不直接扣' +
        '公司现金；盈利先还欠账，再自动归还预拨，余下才进公司现金。' +
        (so.monthlyFeesCny > 0
          ? '这家店供应链月费一共花了 ' + _ovMoney(so.monthlyFeesCny) + '。' : '') +
        '眼下口袋里 ' + _ovMoney(wc.cashCny) +
        '，欠母公司预拨 ' + _ovMoney(wc.outstandingCny) +
        (wc.autoRepaidCny > 0 ? '，盈利已经自动归还过 ' + _ovMoney(wc.autoRepaidCny) : '') +
        '。</p>';
      if (so.status !== 'closed' && wc.headroomCny > 0) {
        var advAmt = Math.min(wc.presetCny, wc.headroomCny);
        h += '<p><button onclick="GAME.mut.overseas.advanceWorkingCapital(\'' + so.id +
          '\',' + advAmt + ')">预拨周转金 ' + _ovMoney(advAmt) + '</button> ' +
          '真扣公司现金、进店里口袋，还能预拨 ' + _ovMoney(wc.headroomCny) + '。</p>';
      }
      if (wc.cashCny > 0) {
        var recAmt = Math.min(wc.presetCny, wc.cashCny);
        h += '<p><button onclick="GAME.mut.overseas.recallWorkingCapital(\'' + so.id +
          '\',' + recAmt + ')">收回周转金 ' + _ovMoney(recAmt) + '</button> ' +
          '口袋里还没花掉的钱收回母公司，已经花掉的那截等盈利自动归还。</p>';
      }
    }
    var contrib = so.contribution, month = so.month;
    if (contrib && contrib.complete) {
      h += '<p>这家店开业前筹备花了 ' + _ovMoney(contrib.prep.spentCny) +
        '，开业费 ' + _ovMoney(contrib.openCostCny) +
        '，区域办公室设立费分到这家 ' + _ovMoney(contrib.regionSetup.allocCny) +
        '，一共投入 ' + _ovMoney(contrib.investedCny) +
        (contrib.monthlyFeesCny > 0
          ? '，供应链月费一共 ' + _ovMoney(contrib.monthlyFeesCny) +
            '（从店里口袋付、口袋不够记欠账的都在里面）' : '') +
        (contrib.reputationBoostTotalCny > 0
          ? '，赶本地信誉一共花了 ' +
            _ovMoney(contrib.reputationBoostTotalCny) + '（公司现金）' : '') +
        '；经营净额累计 ' + _ovMoney(contrib.operating.netCny) +
        (contrib.close.closed ? '，关店花了 ' + _ovMoney(contrib.close.closeCostCny) : '') +
        '，扣掉投入后这家店一共' +
        (contrib.contributionCny >= 0
          ? '给公司添了 ' + _ovMoney(contrib.contributionCny)
          : '还差 ' + _ovMoney(-contrib.contributionCny) + ' 没赚回来') +
        '。其中已经进出公司现金 ' + _ovMoney(contrib.settledCashCny) +
        '，还没结清 ' + _ovMoney(contrib.unsettledCny) + '。</p>';
    } else if (contrib) {
      h += '<p>这家店一共投入多少眼下算不全：' +
        _ovEsc(contrib.notes.join('')) + '</p>';
    }
    if (contrib && (contrib.transfers.inCny > 0 || contrib.transfers.outCny > 0)) {
      h += '<p>母公司往这家店拨过 ' + _ovMoney(contrib.transfers.inCny) +
        ' 补欠账，这家店上划过盈利待收 ' + _ovMoney(contrib.transfers.outCny) +
        '，这两笔与逐日净额分开记，没有算两遍。</p>';
    }
    if (month && month.available) {
      h += '<p>本月（' + _ovEsc(month.ym) + '）到眼下结算了 ' + month.days +
        ' 天：营收 ' + _ovFxText(smk, month.revenueFx) + '（折人民币 ' +
        _ovMoney(month.revenueCny) + '），花费 ' + _ovFxText(smk, month.costFx) +
        '（折人民币 ' + _ovMoney(month.costCny) + '），净额 ' +
        _ovFxText(smk, month.netFx) + '（折人民币 ' + _ovMoney(month.netCny) +
        '），现金' + (month.cashDeltaCny > 0 ? '进了 ' + _ovMoney(month.cashDeltaCny)
          : month.cashDeltaCny < 0 ? '付了 ' + _ovMoney(-month.cashDeltaCny)
            : '没进没出') + '。</p>';
    } else if (month) {
      h += '<p>这家店本月的账暂无：' + _ovEsc(month.notes.join('')) + '</p>';
    }
    if (!so.totals.days) {
      h += '<p>还没有结算过的日子，明日起逐日记账：外币营收、租金、工资、食材、' +
        '关税运费一笔笔列清，再按当日汇率折人民币。</p>';
    } else {
      h += '<p>开业以来结算了 ' + so.totals.days + ' 天：营收折人民币一共 ' +
        _ovMoney(so.totals.revenueCny) + '，各项花费一共 ' + _ovMoney(so.totals.costCny) +
        '，净额 ' + _ovMoney(so.totals.netCny) + '，实际进出公司现金 ' +
        _ovMoney(so.totals.cashDeltaCny) + '。</p>';
      h += '<ul>';
      so.ledger.slice(-7).reverse().forEach(function (e) {
        if (e.kind === 'paused') {
          h += '<li>' + _ovDateTxt(e.day) + '（暂停营业）：租金 ' + _ovFxText(smk, e.rentFx) +
            (e.regionSavingFx > 0
              ? '，区域办公室统筹省了 ' + _ovFxText(smk, e.regionSavingFx) : '') +
            '，当日汇率 ' + _ovRateText(smk, e.rate) + '，折人民币亏 ' +
            _ovMoney(-e.netCny) + '，现金' +
            (e.cashDeltaCny < 0 ? '付了 ' + _ovMoney(-e.cashDeltaCny) : '没付') +
            (e.pocketUsedCny > 0 ? '，店里周转金先抵了 ' + _ovMoney(e.pocketUsedCny) : '') +
            (e.debtAddedCny > 0 ? '，欠账添了 ' + _ovMoney(e.debtAddedCny) : '') + '。</li>';
        } else {
          h += '<li>' + _ovDateTxt(e.day) + '：营收 ' + _ovFxText(smk, e.revenueFx) +
            '，租金 ' + _ovFxText(smk, e.rentFx) + '，工资 ' + _ovFxText(smk, e.laborFx) +
            '，食材 ' + _ovFxText(smk, e.foodFx + e.localPremiumFx) +
            (e.localShare > 0
              ? '（约 ' + Math.round(e.localShare * 100) + '% 在当地买，差价 ' +
                _ovFxText(smk, e.localPremiumFx) + '）' : '') +
            (e.crossBorderShare > 0
              ? '，关税 ' + _ovFxText(smk, e.tariffFx) + '，运费 ' + _ovFxText(smk, e.freightFx)
              : '') +
            (e.regionSavingFx > 0
              ? '，区域办公室统筹省了 ' + _ovFxText(smk, e.regionSavingFx) : '') +
            '，净额 ' + _ovFxText(smk, e.netFx) + '，当日汇率 ' + _ovRateText(smk, e.rate) +
            '，折人民币' + (e.netCny >= 0 ? '赚 ' + _ovMoney(e.netCny) : '亏 ' + _ovMoney(-e.netCny)) +
            '，现金' + (e.cashDeltaCny > 0 ? '进了 ' + _ovMoney(e.cashDeltaCny)
              : e.cashDeltaCny < 0 ? '付了 ' + _ovMoney(-e.cashDeltaCny) : '没进没出') +
            (e.debtRepaidCny > 0 ? '，先还了欠账 ' + _ovMoney(e.debtRepaidCny) : '') +
            (e.advanceRepaidCny > 0 ? '，自动归还了周转金预拨 ' + _ovMoney(e.advanceRepaidCny) : '') +
            (e.pocketUsedCny > 0 ? '，店里周转金先抵了 ' + _ovMoney(e.pocketUsedCny) : '') +
            (e.debtAddedCny > 0 ? '，欠账添了 ' + _ovMoney(e.debtAddedCny) : '') + '。</li>';
        }
      });
      h += '</ul>';
      if (so.ledger.length > 7) {
        h += '<p>逐日账留了最近 ' + so.ledger.length + ' 天，更早的收进累计里了。</p>';
      }
    }
    if (so.status !== 'closed') {
      var loc = so.localization;
      h += '<p>这家店的菜单眼下是「' + _ovEsc(loc.tierLabel) + '」档' +
        (loc.transitioning
          ? '，正往「' + _ovEsc(loc.pendingLabel) + '」档过渡，' + _ovDateTxt(loc.effectiveDay) + '完全按新档走，过渡中先不再改。'
          : '。') +
        '客人多少和食材在当地买的占比都是估算，改档要真扣调整费，' +
        ov.localizationTransitionDays + ' 天慢慢过渡。</p>';
      if (!loc.transitioning) {
        ov.localizationTiers.forEach(function (t) {
          if (t.id === loc.tier) return;
          h += '<p><button onclick="GAME.mut.overseas.setLocalization(\'' + t.id +
            '\',\'' + so.id + '\')">菜单改成「' + _ovEsc(t.label) + '」（调整费 ' +
            _ovMoney(t.adjustCost) + '）</button> ' + _ovEsc(t.desc) + '</p>';
        });
      }
      var ls = so.localSupply;
      if (!ls || ls.status === 'stopped') {
        if (ls && ls.status === 'stopped') {
          h += '<p>这家店的' + _ovEsc(ls.kindLabel) + '停用着，往后不扣维护费，' +
            '当地买的食材价钱回到贵 ' + Math.round(OVERSEAS_LOCAL_PREMIUM * 100) +
            '%。恢复要先付一个月维护费 ' + _ovMoney(ls.monthlyFee) +
            '，从这家店口袋付、口袋不够记欠账。</p>';
          h += '<p><button onclick="GAME.mut.overseas.resumeLocalSupply(\'' + so.id +
            '\')">恢复' + _ovEsc(ls.kindLabel) + '（先付 ' + _ovMoney(ls.monthlyFee) +
            '，走店里口袋）</button></p>';
        }
        ov.localSupplyKinds.forEach(function (k) {
          h += '<p><button onclick="GAME.mut.overseas.buildLocalSupply(\'' + k.id +
            '\',\'' + so.id + '\')">搭' + _ovEsc(k.label) + '（搭建 ' +
            _ovMoney(k.buildCost) + '）</button> ' + _ovEsc(k.desc) +
            ' 维护费每 30 天 ' + _ovMoney(k.monthlyFee) +
            '，从这家店口袋付、口袋不够记欠账。</p>';
        });
      } else {
        h += '<p>这家店的' + _ovEsc(ls.kindLabel) +
          (ls.status === 'active'
            ? '正在走着，维护费每 30 天 ' + _ovMoney(ls.monthlyFee) +
              '，从这家店口袋付、口袋不够记欠账，不直接扣公司现金，下回' + _ovDateTxt(ls.nextChargeDay) + '扣。至少 ' +
              Math.round(ls.localShareFloor * 100) + '% 的食材在当地买，' +
              '当地买的那部分价钱只比国内送贵约 ' + Math.round(ls.premiumRate * 100) +
              '%；跨境送的那部分才算关税运费，两边分开记。'
            : '停下了：' + _ovEsc(ls.stoppedReason) + '。恢复要先付一个月维护费 ' +
              _ovMoney(ls.monthlyFee) + '，从这家店口袋付、口袋不够记欠账。') +
          '这条本地供应链一共花了 ' + _ovMoney(ls.totalPaid) + '。</p>';
        if (ls.status === 'active') {
          h += '<p><button onclick="GAME.mut.overseas.stopLocalSupply(\'' + so.id +
            '\')">停用' + _ovEsc(ls.kindLabel) + '（往后不扣维护费）</button></p>';
        } else {
          h += '<p><button onclick="GAME.mut.overseas.resumeLocalSupply(\'' + so.id +
            '\')">恢复' + _ovEsc(ls.kindLabel) + '（先付 ' + _ovMoney(ls.monthlyFee) +
            '，走店里口袋）</button></p>';
        }
      }
    }
    if (so.status === 'open') {
      h += '<p><button onclick="GAME.mut.overseas.pauseStore(' + idArg +
        ')">暂停营业（租金照付）</button> ' +
        '<button onclick="GAME.mut.overseas.closeStore(' + idArg +
        ')">关店（遣散与退租一共 ' + _ovMoney(so.closeCost) + '）</button></p>';
    } else if (so.status === 'paused') {
      h += '<p><button onclick="GAME.mut.overseas.resumeStore(' + idArg +
        ')">恢复营业</button> ' +
        '<button onclick="GAME.mut.overseas.closeStore(' + idArg +
        ')">关店（遣散与退租一共 ' + _ovMoney(so.closeCost) + '）</button></p>';
    }
  });

  if (live.length >= 2 || ov.regionOffice) {
    h += '<h4>海外区域办公室</h4>';
    var ro = ov.regionOffice;
    if (ro && ro.status === 'active') {
      h += '<p>区域办公室' + _ovDateTxt(ro.openedDay) + '设立，设立费 ' +
        _ovMoney(ro.setupCost) + ' 已付，运营费每 30 天 ' + _ovMoney(ro.monthlyFee) +
        '，下回' + _ovDateTxt(ro.nextChargeDay) + '扣，一共花了 ' + _ovMoney(ro.totalPaid) + '。' +
        (ro.savingActive
          ? _ovCountWord(live.length) + '家店的采买、排班和账目由它统筹，每天省下' +
            _ovCountWord(live.length) + '家租金工资的约 ' +
            Math.round(ov.regionSavingRate * 100) + '%，' + _ovCountWord(live.length) +
            '家合计封顶 ' +
            _ovMoney(ov.regionSavingCapDay) + '，逐日进各店的账。'
          : live.length < 2
            ? '海外只剩一家店，协同先停了，运营费照扣；不想留着可以撤销。'
            : '欠账没还清，协同先停了。') + '</p>';
      if (ro.debtCny > 0) {
        h += '<p>区域办公室还欠着运营费 ' + _ovMoney(ro.debtCny) +
          '（到日子时现金不够付的部分），记在账上不藏。</p>';
        h += '<p><button onclick="GAME.mut.overseas.repayRegionDebt()">还区域办公室欠账（欠 ' +
          _ovMoney(ro.debtCny) + '）</button></p>';
      }
      h += '<p><button onclick="GAME.mut.overseas.closeRegionOffice()">撤销区域办公室（往后不扣运营费，已花的钱不退）</button></p>';
    } else {
      if (ro && ro.status === 'closed') {
        h += '<p>区域办公室已经撤销，往后不扣运营费。' +
          (ro.debtCny > 0 ? '还欠着运营费 ' + _ovMoney(ro.debtCny) + '，记在账上，撤销了也得还。' : '') +
          '</p>';
        if (ro.debtCny > 0) {
          h += '<p><button onclick="GAME.mut.overseas.repayRegionDebt()">还区域办公室欠账（欠 ' +
            _ovMoney(ro.debtCny) + '）</button></p>';
        }
      }
      if (ov.canSetupRegion) {
        h += '<p>海外' + _ovCountWord(live.length) +
          '家店都在开着，可以设立区域办公室统筹' + _ovCountWord(live.length) +
          '家的采买、排班和账目：设立费 ' + _ovMoney(ov.regionSetupCost) +
          '，运营费每 30 天 ' + _ovMoney(ov.regionMonthlyFee) +
          '，都真从账上扣；每天省下' + _ovCountWord(live.length) +
          '家租金工资的约 ' + Math.round(ov.regionSavingRate * 100) + '%，' +
          _ovCountWord(live.length) + '家合计封顶 ' +
          _ovMoney(ov.regionSavingCapDay) + '，逐日进各店的账。设立后可以撤销，撤销不退费。</p>';
        h += '<p><button onclick="GAME.mut.overseas.setupRegionOffice()">设立海外区域办公室（设立费 ' +
          _ovMoney(ov.regionSetupCost) + '）</button></p>';
      }
    }
  }

  h += '<h4>跨境供应链</h4>';
  var targetIds = [];
  if (prep && prep.active) targetIds.push(prep.marketId);
  live.forEach(function (st) {
    if (targetIds.indexOf(st.marketId) < 0) targetIds.push(st.marketId);
  });
  if (!targetIds.length) {
    h += ov.stores.length
      ? '<p>海外的店已经关了，给它送货的线路也停了，往后不再扣维护费。重新筹备新店后再搭新线路。</p>'
      : '<p>先把海外首店的筹备开起来，再给它搭送货的线路。</p>';
  }
  targetIds.forEach(function (marketId) {
    var mk = _ovMarket(marketId);
    var line = null;
    ov.supplies.forEach(function (x) { if (x.marketId === marketId) line = x; });
    var storesHere = live.filter(function (st) { return st.marketId === marketId; });
    var singleTarget = targetIds.length === 1;
    var marketArg = singleTarget ? '' : ',\'' + marketId + '\'';
    var marketArgOnly = singleTarget ? '' : '\'' + marketId + '\'';
    if (!line || line.status === 'stopped') {
      if (line && line.status === 'stopped') {
        h += '<p>' + _ovEsc(mk.name) + '的' + _ovEsc(line.modeLabel) +
          '线路停用着，往后不扣维护费。恢复要先付一个月维护费 ' +
          _ovMoney(line.monthlyFee) + '，从店里口袋付、口袋不够记欠账。' +
          (line.feeDebtCny > 0
            ? '线路账上还欠着月费 ' + _ovMoney(line.feeDebtCny) + '，记在账上不藏。' : '') +
          '</p>';
        h += '<p><button onclick="GAME.mut.overseas.resumeSupply(' + marketArgOnly +
          ')">恢复这条线路（先付 ' + _ovMoney(line.monthlyFee) + '，走店里口袋）</button></p>';
      }
      h += '<p>给' + _ovEsc(mk.name) + '的店搭一条线路，往后国内的料往那边送。' +
        '搭建费真从公司账上扣，月维护费从店里口袋付、口袋不够记欠账；' +
        '搭好后跨境送的那部分食材算关税运费，' +
        '当地买的那部分付本地采购差价，两边分开记。下面各档的关税运费是按每月约 ' +
        _ovMoney(OVERSEAS_SUPPLY_GOODS_MONTH) + ' 货值估的估算，实际按当日货量算。</p>';
      ov.supplyModes.forEach(function (md) {
        var est = _ovSupplyEstimate(mk, _ovMode(md.id));
        h += '<p><button onclick="GAME.mut.overseas.buildSupply(\'' + md.id + '\'' +
          marketArg + ')">搭' + _ovEsc(mk.name) + _ovEsc(md.label) + '线路（搭建 ' +
          _ovMoney(md.buildCost) + '）</button> ' + _ovEsc(md.desc) +
          ' 维护费每 30 天 ' + _ovMoney(md.monthlyFee) +
          '（从店里口袋付、口袋不够记欠账）；关税估算每月约 ' +
          _ovMoney(est.tariffMonth) + '，运费估算每月约 ' +
          _ovMoney(est.freightMonth) + '，路上约 ' + est.transitDays + ' 天。</p>';
      });
    } else {
      h += '<p>' + _ovEsc(mk.name) + '的' + _ovEsc(line.modeLabel) + '线路' +
        (line.status === 'active'
          ? '正在走着，维护费每 30 天 ' + _ovMoney(line.monthlyFee) +
            '，从店里口袋付、口袋不够记欠账，不直接扣公司现金，下回' + _ovDateTxt(line.nextChargeDay) + '扣。'
          : '停下了：' + _ovEsc(line.stoppedReason) + '。恢复要先付一个月维护费 ' +
            _ovMoney(line.monthlyFee) + '，从店里口袋付、口袋不够记欠账。') +
        '这条线路一共花了 ' + _ovMoney(line.totalPaid) + '。' +
        (line.feeDebtCny > 0
          ? '线路账上还欠着月费 ' + _ovMoney(line.feeDebtCny) +
            '（店没开业时记下的，店开业时转到店里欠账）。' : '') +
        (storesHere.length > 1
          ? '这条线路' + _ovCountWord(storesHere.length) +
            '家店共用，维护费只扣一次，关税运费按各店自己的货量进各店的账。'
          : '') + '</p>';
      if (line.estimate) {
        h += '<p>路上约 ' + line.estimate.transitDays + ' 天。' +
          (line.status === 'active' && storesHere.length
            ? '店里的食材跨境那部分正走这条线路，关税与运费按当日实际货量进每日经营账，逐日列在上面。'
            : '关税与运费估算：按每月约 ' + _ovMoney(line.estimate.goodsMonth) +
              ' 货值估，关税每月约 ' + _ovMoney(line.estimate.tariffMonth) +
              '，运费每月约 ' + _ovMoney(line.estimate.freightMonth) +
              '。眼下没有真货在走，这两笔不从账上扣，开业后按实际货量另算。') + '</p>';
      }
      if (line.status === 'active') {
        h += '<p><button onclick="GAME.mut.overseas.stopSupply(' + marketArgOnly +
          ')">停用这条线路（往后不扣维护费）</button></p>';
      } else {
        h += '<p><button onclick="GAME.mut.overseas.resumeSupply(' + marketArgOnly +
          ')">恢复这条线路（先付 ' + _ovMoney(line.monthlyFee) + '，走店里口袋）</button></p>';
      }
    }
  });

  h += '<h4>出海记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有出海的记录。调研、筹备、搭线路花掉的钱和办完的事，都会一笔笔记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (e) {
      h += '<li>' + _ovDateTxt(e.day) + '：' + _ovEsc(e.text) +
        (e.cost ? '（花了 ' + _ovMoney(e.cost) + '）' : '') + '</li>';
    });
    h += '</ul>';
    if (ov.log.length > 10) h += '<p>更早的还有 ' + (ov.log.length - 10) + ' 条，先收着。</p>';
  }
  h += '</div>';
  return h;
}

/* ---------------- sel / mut 薄注册（同 pace.js 手法） ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel) {
      if (!GAME.sel.overseasOverview) GAME.sel.overseasOverview = overseasOverview;
      if (!GAME.sel.overseasStoreContribution) {
        GAME.sel.overseasStoreContribution = overseasStoreContribution;
      }
      if (!GAME.sel.overseasStoresContribution) {
        GAME.sel.overseasStoresContribution = overseasStoresContribution;
      }
      if (!GAME.sel.overseasStoreMonth) GAME.sel.overseasStoreMonth = overseasStoreMonth;
      if (!GAME.sel.overseasStoresMonth) GAME.sel.overseasStoresMonth = overseasStoresMonth;
      if (!GAME.sel.overseasWorkingCapital) {
        GAME.sel.overseasWorkingCapital = overseasWorkingCapital;
      }
      if (!GAME.sel.overseasStoreDebt) GAME.sel.overseasStoreDebt = overseasStoreDebt;
      if (!GAME.sel.overseasDebtTrafficFactor) {
        GAME.sel.overseasDebtTrafficFactor = overseasDebtTrafficFactor;
      }
      if (!GAME.sel.overseasStoreReputation) {
        GAME.sel.overseasStoreReputation = overseasStoreReputation;
      }
      if (!GAME.sel.overseasStoreStanding) {
        GAME.sel.overseasStoreStanding = overseasStoreStanding;
      }
      if (!GAME.sel.overseasStoreGuestFactor) {
        GAME.sel.overseasStoreGuestFactor = overseasStoreGuestFactor;
      }
      if (!GAME.sel.overseasStoreReputationReview) {
        GAME.sel.overseasStoreReputationReview =
          overseasStoreReputationReview;
      }
      if (!GAME.sel.overseasStoreArchiveExport) {
        GAME.sel.overseasStoreArchiveExport =
          overseasStoreArchiveExport;
      }
      if (!GAME.sel.overseasStoreArchiveCheck) {
        GAME.sel.overseasStoreArchiveCheck =
          overseasStoreArchiveCheck;
      }
      if (!GAME.sel.overseasStoreArchiveDownloadFile) {
        GAME.sel.overseasStoreArchiveDownloadFile =
          overseasStoreArchiveDownloadFile;
      }
      if (!GAME.sel.overseasDownloadStoreArchive) {
        GAME.sel.overseasDownloadStoreArchive =
          overseasDownloadStoreArchive;
      }
      if (!GAME.sel.overseasStoresArchiveExport) {
        GAME.sel.overseasStoresArchiveExport =
          overseasStoresArchiveExport;
      }
      if (!GAME.sel.overseasStoresArchiveDownloadFile) {
        GAME.sel.overseasStoresArchiveDownloadFile =
          overseasStoresArchiveDownloadFile;
      }
      if (!GAME.sel.overseasDownloadStoresArchive) {
        GAME.sel.overseasDownloadStoresArchive =
          overseasDownloadStoresArchive;
      }
    }
    if (GAME.mut) {
      if (!GAME.mut.overseas) GAME.mut.overseas = {};
      var _ovMut = { startResearch: overseasStartResearch, startPrep: overseasStartPrep,
        startSecondPrep: overseasStartSecondPrep,
        startThirdPrep: overseasStartThirdPrep,
        startNextStage: overseasStartNextStage, pausePrep: overseasPausePrep,
        resumePrep: overseasResumePrep, abandonPrep: overseasAbandonPrep,
        buildSupply: overseasBuildSupply, stopSupply: overseasStopSupply,
        resumeSupply: overseasResumeSupply, openStore: overseasOpenStore,
        pauseStore: overseasPauseStore, resumeStore: overseasResumeStore,
        closeStore: overseasCloseStore,
        setupRegionOffice: overseasSetupRegionOffice,
        closeRegionOffice: overseasCloseRegionOffice,
        repayRegionDebt: overseasRepayRegionDebt,
        setLocalization: overseasSetLocalization,
        buildLocalSupply: overseasBuildLocalSupply,
        stopLocalSupply: overseasStopLocalSupply,
        resumeLocalSupply: overseasResumeLocalSupply,
        recordTransfer: overseasRecordTransfer,
        advanceWorkingCapital: overseasAdvanceWorkingCapital,
        recallWorkingCapital: overseasRecallWorkingCapital,
        injectDebtCapital: overseasInjectDebtCapital,
        negotiateDebtExtension: overseasNegotiateDebtExtension,
        boostReputation: overseasBoostReputation,
        /* 归档明细导出与存文件只读、不动账，挂在这里
         * 是为了店卡按钮直调后宿主照旧重渲染、失败时
         * 把明说的话显示给老板。 */
        showStoreArchiveExport: overseasShowStoreArchiveExport,
        showStoreArchiveCheck: overseasShowStoreArchiveCheck,
        downloadStoreArchive: overseasDownloadStoreArchive,
        showStoresArchiveExport: overseasShowStoresArchiveExport,
        downloadStoresArchive: overseasDownloadStoresArchive,
        tick: overseasV256Tick };
      Object.keys(_ovMut).forEach(function (k) {
        if (typeof GAME.mut.overseas[k] !== 'function') GAME.mut.overseas[k] = _ovMut[k];
      });
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 已有区块 sandbox/overseas.js，store.js 之后即可
 *    （全守卫）。全局名：OVERSEAS_* 常量 / overseas* 函数（含
 *    overseasStartSecondPrep / overseasStartThirdPrep /
 *    overseasOpenStore / overseasPauseStore /
 *    overseasResumeStore / overseasCloseStore（均可带 storeId 逐店操作，
 *    不带默认第一家未关的店）/ overseasSetupRegionOffice /
 *    overseasCloseRegionOffice / overseasRepayRegionDebt /
 *    overseasSetLocalization / overseasBuildLocalSupply /
 *    overseasStopLocalSupply / overseasResumeLocalSupply /
 *    overseasFxRate / overseasStoreContribution(storeId) /
 *    overseasStoresContribution() / overseasStoreMonth(storeId, ym?) /
 *    overseasStoresMonth(ym?) /
 *    overseasRecordTransfer(storeId, 'in'|'out', amountCny, {transferId})
 *    ——往来记账只记店账不动现金，现金由集团账那边进出后调用，
 *    同一 transferId 只记一次）/ overseasAdvanceWorkingCapital(storeId, 金额?)
 *    与 overseasRecallWorkingCapital(storeId, 金额?)（周转金预拨与
 *    亲手收回，真动公司现金；不填金额预拨一键五万、收回口袋全部）
 *    / overseasWorkingCapital(storeId) 只读 / overseasV256Tick
 *    （别名 overseasV259Tick）/ overseasRestore /
 *    overseasHTML / overseasOverview（每家店带 contribution 与
 *    month 本月单列）；GAME.mut.overseas.*（含 recordTransfer，含
 *    startSecondPrep / startThirdPrep / setupRegionOffice /
 *    closeRegionOffice /
 *    repayRegionDebt / setLocalization / buildLocalSupply /
 *    stopLocalSupply / resumeLocalSupply，tick 指向
 *    overseasV256Tick）与 GAME.sel.overseasOverview 已薄注册，
 *    按钮 onclick 直调 GAME.mut.overseas.*。
 * 2) 日界 tick：请把日界推进处改调 overseasV256Tick(day)（幂等；
 *    玩家没动过时零变化）。调研出报告、筹备步办完、跨境与本地
 *    供应链月维护费、区域办公室月运营费、各家海外店逐日结算都
 *    在里面；筹备下一步与开业不会自动开、不会自动扣，等老板亲手
 *    点。旧名 overseasV255Tick / overseasV254Tick 是同一函数的
 *    兼容别名（sim.js 现挂旧名也能跑通），两个都挂也幂等。
 * 3) save.js 恢复段维持 v2.54 那一行（format 仍为 1）：
 *      if (g && g.overseas) { try { GAME.state.overseas = _saveClone(g.overseas);
 *        if (typeof overseasRestore === 'function') overseasRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.overseas 一个（多店、区域
 *    办公室、本地化、本地供应链都在里面）；overseasRestore 会
 *    自愈旧档缺的新字段，并把 store/supply 与 stores/supplies
 *    数组重新对齐（存档读回时是两份拷贝，以数组为准）。
 * 4) 界面挂载：总部或战略相关页面拼 overseasHTML()；宿主在调用
 *    GAME.mut.overseas.* 后重渲染本卡片，失败时把返回的 reason
 *    显示给老板。
 * 5) 铁律提醒：没开业就零营收零结算；开业后每家海外店在本文件
 *    里单独记账，不往国内门店名单里加店（国内经营账不被它污染，
 *    海外净额只以人民币真进/真出公司现金，各家汇总不双计）。
 *    跨境供应链是往外送货的账，与进口原料分开，不双计；当地买
 *    的食材付本地采购差价、跨境送的才算关税运费，两边分开记。
 *    开业前关税运费只是估算展示不扣账，开业后按实际货量进账。
 * 6) 月费走店里口袋（v2.60）：本地供应链与跨境线路月维护费
 *    （含恢复先付的一个月）从店里周转金口袋付、口袋不够记
 *    店欠账，不再直接扣公司现金、不再因付不起停下；跨境共用
 *    只收一次平摊各店，店没开业先记线路 feeDebtCny、开业时
 *    转店欠账。tick 返回 charged 只含真扣公司现金的区域办公
 *    室运营费，月费口袋/欠账另报 monthlyFeePocketUsed /
 *    monthlyFeeDebtAdded；resumeSupply / resumeLocalSupply
 *    返回 pocketUsed / debtAdded。逐店月费累计 monthlyFeesCny
 *    在贡献里扣，旧档补零不回改。集成组无需新增接线。
 * 7) 欠账催收（v2.61）：新增全局 overseasInjectDebtCapital
 *    (storeId, 金额?) / overseasNegotiateDebtExtension(storeId)
 *    （亦挂 GAME.mut.overseas.injectDebtCapital /
 *    negotiateDebtExtension，店卡按钮已接）、只读
 *    overseasStoreDebt(storeId, day?) 与单一出口
 *    overseasDebtTrafficFactor(storeId, day?)（亦挂
 *    GAME.sel.overseasStoreDebt / overseasDebtTrafficFactor；
 *    来客演算处若要消费乘这个出口，本文件逐日结算已乘，
 *    别处再乘会双计）。overview 每家店带 debt（账龄分档、
 *    罚息、展期、提醒），contribution 带 debtPenaltyCny /
 *    debtNegotiationFeesCny 并已扣进贡献，month 带本月
 *    debtPenaltyCny / debtNegotiationFeesCny。tick 返回新增
 *    debtPenaltyCny。状态仍只有 GAME.state.overseas 一键
 *    （店账内 debtTranches / debtRecords 等懒补齐），
 *    save.js 不用改，存档格式仍为 1。
 * 8) 信誉恢复与谈判费分档（v2.62）：还清/谈妥展期后信誉
 *    每 7 天缓一档（店账内 debtReputationRecovery 懒落键，
 *    没欠账没在恢复不落键，旧档缺键即没在恢复），单一出口
 *    overseasDebtTrafficFactor 已含恢复进度，逐日结算来客
 *    与采购差价同步；新增只读 overseasStoreReputation
 *    (storeId, day?)（亦挂 GAME.sel.overseasStoreReputation），
 *    overseasStoreDebt / overview 每家店 debt 带 reputationBand /
 *    recoveryActive / recoveryDaysRemaining / recoveryFullDay 与
 *    negotiationFeeTierLabel / negotiationFeeBasis /
 *    negotiationFeeBreakdown。谈判费改低底数加分段比例封顶，
 *    集成组无需新增接线，save.js 不用改。
 * 9) 信誉加速恢复（v2.63）：新增全局 overseasBoostReputation
 *    (storeId, 'charity'|'quality'|'community')（亦挂
 *    GAME.mut.overseas.boostReputation，店卡按钮已接）；
 *    只读 overseasStoreDebt / overseasStoreReputation /
 *    overview 每家店 debt 带 reputationBoostEligible /
 *    reputationBoostTotalCny / reputationBoostCount /
 *    reputationBoostOptions（三类花费、冷却、预计提前与
 *    做完后的档位/天数），contribution 带
 *    reputationBoostTotalCny 并已扣进贡献，month 带本月
 *    reputationBoostCny。状态仍只有 GAME.state.overseas
 *    一键（店账内 debtReputationBoosts 懒落键、随档保存），
 *    save.js 不用改，存档格式仍为 1，集成组无需新增接线。
 * 10) 信誉活动效果追踪（v2.64）：无新增 mut，活动仍走
 *    boostReputation，动手时逐笔记下当时档位、按轮留小账
 *    （debtReputationBoosts.records 增 bandBefore/bandAfter
 *    等、episodes 按轮记花费/提前/起止），并给本地口碑
 *    长期分涨分（店账内 localStanding 懒落键，没做过活动
 *    不落键、恒中性 50 分；欠账拖进档位后还清/谈妥展期
 *    按档位跌分，恢复期再欠新账跌分，久不维护只读现算
 *    回落到中性；旧档早先活动不回头补分、对照标暂无）。
 *    新增只读 overseasStoreStanding(storeId, day?) /
 *    overseasStoreGuestFactor(storeId, day?) /
 *    overseasStoreReputationReview(storeId, day?)（亦挂
 *    GAME.sel 同名）；overseasStoreDebt /
 *    overseasStoreReputation / overview 每家店 debt 与顶层
 *    带 standingScore / guestFactor / reputationReview，
 *    店卡已明示分数、来历与回头看。来客合并出口改走
 *    guestFactor（收紧/恢复期只按档位不叠加、平常后长期
 *    分封顶约 ±3%），逐日结算已乘 guestFactor、账里另记
 *    guestFactor 与 standingScore；overseasDebtTrafficFactor
 *    仍是档位本身，别处消费来客请乘 guestFactor 一处，
 *    两边都乘会双计。状态仍只有 GAME.state.overseas 一键
 *    （save.js 整包克隆），save.js 不用改，存档格式仍为 1，
 *    集成组无需新增接线，拼版带上本文件即可。
 * 11) 海外口碑历轮复盘（v2.65）：无新增 mut、无新增落键
 *    字段，纯读 v2.64 已记下的 episodes / localStanding
 *    .history 现算，不扣钱、不改存档。只读出口字段增补：
 *    overseasStoreReputationReview 与各处 reputationReview
 *    带 rounds（最近一轮排最前）/ earlier（往轮）/
 *    episodeCount / completedCount / interruptedCount /
 *    recoveringCount / totalAdvancedDays，每一轮带 roundNo /
 *    isLatest / startDay / endDay / totalCny / advancedDays /
 *    comparisonKnown / actualShortfallPct /
 *    counterfactualShortfallPct（没记下当时档位或还没走完
 *    的为 null、文案标暂无）/ summaryText，legacy 带
 *    startDay / endDay / comparisonKnown=false；
 *    overseasStoreStanding 带 distanceFromNeutral /
 *    distanceText / trend（points 逐点含活动涨分、欠账跌
 *    分与久不维护回落，recentEvents / recentNetDelta /
 *    recentText / decaySinceLastEvent / peakScore /
 *    troughScore），overseasStoreDebt / overseasStoreReputation
 *    带 standingTrend 等同名字段，overview 每家店顶层带
 *    standingTrend。店卡已明示：最近一轮赶信誉展开、往轮
 *    与口碑分走势折叠点开看，眼下分数离中性多远与近来
 *    涨跌来历直接念。来客口径不变（guestFactor 单一出口，
 *    收紧/恢复期只按档位、平常后长期分封顶约 ±3%），
 *    没做过活动的店恒中性、走势为空、不落键。集成组无需
 *    新增接线，save.js 不用改，存档格式仍为 1。
 * 12) 海外历轮扩容（v2.66）：reputationEpisodeCap 12→24、
 *    standing.historyCap 30→60。被挤出去的轮次折进店账
 *    debtReputationBoosts.episodeArchive（count/totalCny/
 *    advancedDays/boostCount/completedCount/
 *    interruptedCount/unfinishedCount/firstStartDay/
 *    lastStartDay，另 coveredBoosts 只留还对得上逐笔记录
 *    的对子防重复算），来历折进 localStanding
 *    .historyArchive（count/netDelta/gainPoints/dropPoints/
 *    firstDay/lastDay/lastScoreAfter/peakScore/troughScore）；
 *    两处都只在真挤出去时落键，旧档已有累计照旧保留、
 *    早先挤掉的不反推。只读出口增补：reputationReview 带
 *    retainedEpisodeCount/archivedEpisodeCount/
 *    episodeArchive（无归档为 null），episodeCount 与
 *    completed/interruptedCount、totalAdvancedDays 含归档，
 *    roundNo 接着归档编号；standing/trend 带
 *    historyArchive/archivedHistoryCount/
 *    retainedHistoryCount，peak/trough 含归档。店卡往轮与
 *    走势折叠区末尾明示归档累计。来客口径与现金账不变，
 *    集成组无需新增接线，save.js 不用改，存档格式仍为 1。
 * 13) 海外归档明细（v2.67）：无新增 mut，折进归档时多记
 *    来客对照汇总（episodeArchive 增 comparisonCount/
 *    comparisonActualDays/comparisonCounterfactualDays/
 *    comparisonActualGuestDaysLostX100/
 *    comparisonCounterfactualGuestDaysLostX100 与各轮成数
 *    最低最高四项，固定九个累计数、体积有界，不逐轮留）。
 *    口径按天加权：平均约少几成 = 少丢总天数 ÷ 总天数，
 *    不是各轮成数简单平均。只读出口 episodeArchive 增
 *    comparison（无对照为 null）/ comparisonCount /
 *    comparisonUnknownCompletedCount / comparisonKnown 与
 *    摊平的 comparisonActualShortfallPct 等，text 在店卡
 *    归档折叠区明示对照、区间与暂无。旧档归档没有这几
 *    项即当时没记下，标暂无不反推；没记下当时档位、作
 *    罢与没走完的轮次照旧暂无。没挤出过的店不落归档键、
 *    零变化。来客口径与现金账不变，集成组无需新增接线，
 *    save.js 不用改，存档格式仍为 1。
 * 14) 海外归档逐轮日子（v2.68）：无新增 mut，折进归档
 *    时多记逐轮起止（episodeArchive 增 ranges：最近归
 *    档至多 24 轮的 [开始日, 结束日, 状态码]，0 走完
 *    1 作罢 2 没走完——没走完那格是原定回到平常的日
 *    子；超出的更早轮次折进 olderRangeCount/
 *    olderFirstStartDay/olderLastEndDay 总区间；另
 *    lastEndDay 记已记下日子的轮次最晚结束日，体积有
 *    界）。只读出口 episodeArchive 增 earliestStartDay/
 *    latestEndDay（有没记下日子的轮次时为 null）/
 *    latestKnownEndDay/ranges（逐轮 startDay/endDay/
 *    expectedEndDay/status/text）/knownRangeCount/
 *    unknownRangeCount/daysKnown/olderRange/daysText，
 *    text 在店卡归档折叠区明示最早开始、最晚结束、逐
 *    轮起止与更早总区间。旧档归档没有 ranges 即当时没
 *    记下结束日子，标暂无不反推，接着折新轮次旧的那
 *    几轮仍暂无。没挤出过的店不落归档键、零变化。来
 *    客口径与现金账不变，集成组无需新增接线，save.js
 *    不用改，存档格式仍为 1。
 * 15) 海外归档扩容（v2.69）：无新增 mut、无新增落键
 *    字段，reputationArchiveRangeCap 24→48（历轮小账
 *    reputationEpisodeCap 仍为 24 不动）。归档 ranges
 *    逐轮留最近 48 轮紧凑起止，状态码与走完/作罢/没
 *    走完标注口径不变；超过 48 轮的更早轮次仍折进
 *    olderRangeCount/olderFirstStartDay/
 *    olderLastEndDay 总区间，累计数与来客对照汇总口径
 *    不变，归档键数不变、体积仍有界。只读出口与店卡
 *    归档折叠区照实际记下的轮数列示（满 48 轮念最近
 *    48 轮，更早明示总区间）。旧档已有归档读档不丢、
 *    不重号：早先已折进总区间的轮次不展开反推、早先
 *    没记下日子的仍标暂无，接着折新轮次时 ranges 先
 *    长到 48 轮才再往总区间折。没挤出过的店不落归档
 *    键、零变化。来客口径与现金账不变，集成组无需新
 *    增接线，save.js 不用改，存档格式仍为 1。
 * 16) 海外归档总区间明细（v2.70）：无新增 mut，归档
 *    ranges 逐轮条目由 [开始, 结束, 状态码] 扩为顺带
 *    记花费/提前/对照的 11 格（没对照恢复天数 -1），
 *    归档增 olderDetail 一本小累计（known/totalCny/
 *    advancedDays/走完作罢没走完各几轮/对照汇总九项，
 *    口径同 v2.67 按天加权），逐轮至多 48 条、体积仍
 *    有界。只读出口 episodeArchive.olderRange 增
 *    detailKnown/totalCny/advancedDays/三态轮数/
 *    comparisonCount/comparison（没记下为 null）与
 *    archiveCount/archiveTotalCny/archiveAdvancedDays/
 *    archiveComparisonCount/archiveComparison（全部归
 *    档总数，读现有累计字段）、text，另 olderRangeText；
 *    店卡归档折叠区 text 明示总区间轮数、起止、这一段
 *    总花费/总提前/对照汇总。旧档总区间已有轮次却没
 *    olderDetail、或旧条目只有起止三格折进来，整段明
 *    细标暂无不反推，那段话另明示全部归档总数；旧档
 *    读档不丢不重号。没挤出过的店不落归档键、零变化。
 *    来客口径与现金账不变，集成组无需新增接线，
 *    save.js 不用改，存档格式仍为 1。注意 v269 体积/
 *    键数/条目形状断言需按新口径同步（归档键 24→25、
 *    ranges 条目 3 格→11 格、体积界放宽）。
 * 17) 海外归档明细存成文件（v2.71）：按店抄、只读，
 *    新增全局 overseasStoreArchiveExport(storeId,
 *    'csv'|'text') / overseasStoreArchiveDownloadFile
 *    (storeId, format, dateStr?) /
 *    overseasDownloadStoreArchive(storeId, format,
 *    opts?)（亦挂 GAME.sel 同名；店卡按钮走
 *    GAME.mut.overseas.downloadStoreArchive /
 *    showStoreArchiveExport，只读不动账，挂 mut 是为
 *    了宿主照旧重渲染并显示失败明说）。逐轮（最近
 *    至多 48 轮）起止/走完作罢没走完/花费/提前/来
 *    客对照、更早合起来的一段（olderRange 明细）、
 *    早先没记下日子的几轮、全部轮次总数各列一行，
 *    数与 episodeArchive 只读出口对平；旧档没记下
 *    的标暂无不反推；没收进累计的店表格只有表头、
 *    文字明说空着。表格带防乱码头、逗号引号换行转
 *    义，文件名带店名与游戏内日子；存不了明说请整
 *    段复制（店卡导出按钮摆出来复制），记录不动。
 *    无新增落键字段、不扣钱、不改档，集成组无需新
 *    增接线，save.js 不用改，存档格式仍为 1。
 * 18) 海外归档导出扩围（v2.72）：几家店合起来抄一
 *    份、只读，新增全局 overseasStoresArchiveExport
 *    (format) / overseasStoresArchiveDownloadFile
 *    (format, dateStr?) / overseasDownloadStoresArchive
 *    (format, opts?)（亦挂 GAME.sel 同名；界面按钮走
 *    GAME.mut.overseas.downloadStoresArchive /
 *    showStoresArchiveExport，只读不动账）。现有海外
 *    店（至多三家在开着，关了留档的也在里面）加正在
 *    筹备还没开业的那家，逐家分段、带店名与市场，
 *    每家行与话走单店同一支、数逐行对平，表格只多
 *    一列市场；还没收进累计的店与还没开业的那家占
 *    一行/一段明说空着，旧档没记下的标暂无不反推；
 *    一家都没有时表格只有表头、文字明说空着。文件
 *    名带游戏内日子，表格带防乱码头，存不了明说请
 *    整段复制。无新增落键字段、不扣钱、不改档，集
 *    成组无需新增接线，save.js 不用改，存档格式仍
 *    为 1。
 * 19) 海外合并导出扩围（v2.73）：早先关了、已经移
 *    入 storeHistory 留档的那几家纳入几家合起来抄
 *    的那一份，排在现有几家前面，逐家分段带店名、
 *    市场与状态（已关店明示，关店日子记下的写明、
 *    没记下的标暂无不反推）；留档的是整家店对象，
 *    debtReputationBoosts.episodeArchive 明细完整
 *    还在（旧档小账超上限还没折的，_ovHeal 照现有
 *    店口径只折这一项），每家行与话走单店同一支逐
 *    行对平，单店抄
 *    按店号也能抄到留档那家（只读，关店/暂停等动
 *    作仍只认现有几家）。还没收进累计的留档店占一
 *    行/一段明说空着；同店号与现有几家重了的只抄
 *    现有那家，不双计。合并出口增 historyCount 与
 *    每家 history/closedDay。界面入口：两家以上或
 *    有留档店时摆，文案明示留档的算在里面。无新增
 *    落键字段、不扣钱、不改档，集成组无需新增接
 *    线，save.js 不用改，存档格式仍为 1。
 * 20) 海外留档上限与历史店口碑自愈（v2.75）：整家
 *    留档只留最近 12 家（OVERSEAS_STORE_HISTORY_
 *    CAP），超了最早的合起来留底进新增落键字段
 *    overseas.storeHistorySummary（逐家一行最近
 *    48 家：店名/市场/开业关店日子/关键数；再早
 *    的进 older 合计数），_ovHeal 与重新筹备移入
 *    留档时折叠，店号把留底家数算在内不重号。合
 *    并/单店归档导出把留底的算在里面逐家对平，
 *    界面明示合起来留底几家；overseasOverview 增
 *    storeHistoryCount/Cap/TotalCount/Summary 只
 *    读出口，databoard 海外累计把留底关键数算进
 *    去。历史店 localStanding 对不上的自愈标注：
 *    越界收回界内标已修正（healed:'corrected'），
 *    分数本身对不上标暂无按中性收（healed:
 *    'unknown'），没记下的不补键标暂无；导出/列
 *    表/overseasStoreStanding 照判定标注。没超上
 *    限、口碑没毛病时不落新键，开局零变化；集成
 *    组无需新增接线，save.js 不用改（新字段随
 *    overseas 整体进档），存档格式仍为 1。
 * 21) 海外归档核对（v2.76）：只读新增全局
 *    overseasStoreArchiveCheck(storeId)（亦挂
 *    GAME.sel 同名；店卡「核对归档明细」按钮走
 *    GAME.mut.overseas.showStoreArchiveCheck(storeId,
 *    'show'|'hide')，只换这一页摆不摆结果）。逐轮
 *    最近至多 48 轮、更早合起来的一段、早先没记
 *    下日子的几轮，三段轮数/三态/花费/提前/对照
 *    轮数与全部轮次总数逐项对，导出行数一并对
 *    平；返回 rows 逐项 status（balanced/unknown/
 *    mismatch）与 text，balanced/complete 汇总。
 *    没记下的标暂无不对不全反推，真对不上的标
 *    mismatch；还没收进累计的明说空着，合起来留
 *    底的那家逐轮暂无只核关键数与行数，没这家店
 *    ok:false 明说拒绝。无新增落键字段、不扣钱、
 *    不改档，集成组无需新增接线，save.js 不用改，
 *    存档格式仍为 1。 */
