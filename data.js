// 72 道具体到流口水的干饭菜品（3种方式 × 3种口味 × 每格8道 = 72道）
// 32 条情侣整活买单彩蛋签
// 12 条二次反悔搞笑吐槽

const DISHES = [
  // ================= 外卖 delivery × 想吃辣 spicy (8) =================
  { id: 1, name: "毛血旺 + 红糖冰粉", desc: "鸭血毛肚配红油花椒，再嗦一口冰粉解辣绝了", mode: "delivery", flavor: "spicy", emoji: "🌶️", tag: "川渝硬菜" },
  { id: 2, name: "麻辣小龙虾配冰镇可乐", desc: "两盒十三香/麻辣小龙虾，边剥虾边追剧太快乐", mode: "delivery", flavor: "spicy", emoji: "🦞", tag: "宵夜顶流" },
  { id: 3, name: "烤鱼（香辣味）加魔芋千页豆腐", desc: "外焦里嫩的烤鱼泡满红汤，配菜比鱼还抢手", mode: "delivery", flavor: "spicy", emoji: "🐟", tag: "下饭神器" },
  { id: 4, name: "重辣螺蛳粉加双份炸蛋", desc: "臭香上头！吸饱红油汤汁的炸蛋咬下去会爆汁", mode: "delivery", flavor: "spicy", emoji: "🍜", tag: "上头警告" },
  { id: 5, name: "辣子鸡丁配手撕包菜饭", desc: "干辣椒里找鸡丁的快乐，鸡块酥脆越嚼越香", mode: "delivery", flavor: "spicy", emoji: "🍗", tag: "焦香酥脆" },
  { id: 6, name: "麻辣香锅（牛蛙+肥牛+响铃卷）", desc: "全是大爱配菜的干香重口味，米饭直接干两碗", mode: "delivery", flavor: "spicy", emoji: "🥘", tag: "干饭王者" },
  { id: 7, name: "钵钵鸡（红油藤椒双拼）", desc: "泡得入味的鸡爪郡肝藕片，冷吃超爽不油腻", mode: "delivery", flavor: "spicy", emoji: "🍢", tag: "追剧伴侣" },
  { id: 8, name: "酸菜鱼加脆油条配米饭", desc: "金汤酸辣开胃，油条泡汤两秒咬下去嘎吱响", mode: "delivery", flavor: "spicy", emoji: "🍲", tag: "酸辣开胃" },

  // ================= 外卖 delivery × 清淡 light (8) =================
  { id: 9, name: "鲜虾蟹籽云吞面", desc: "整颗大虾仁脆弹鲜甜，清汤暖胃毫无负担", mode: "delivery", flavor: "light", emoji: "🥟", tag: "暖胃优选" },
  { id: 10, name: "潮汕砂锅海鲜粥配普宁炸豆腐", desc: "米粒开花、虾蟹鲜甜，配外酥里嫩的炸豆腐", mode: "delivery", flavor: "light", emoji: "🥣", tag: "温柔夜宵" },
  { id: 11, name: "海南鸡饭配冬瓜老鸭汤", desc: "嫩滑白切鸡蘸姜蓉酱，米饭油润却清爽不腻", mode: "delivery", flavor: "light", emoji: "🍚", tag: "清爽招牌" },
  { id: 12, name: "日式照烧三文鱼波奇饭", desc: "牛油果+温泉蛋+脆海苔，低脂又高颜值的满足", mode: "delivery", flavor: "light", emoji: "🥗", tag: "轻盈不胖" },
  { id: 13, name: "清炖萝卜牛腩饭配烫青菜", desc: "白萝卜吸满牛腩清甜汤汁，冬天吃一口从头暖到脚", mode: "delivery", flavor: "light", emoji: "🥕", tag: "家常安心" },
  { id: 14, name: "越南火车头河粉配青柠", desc: "生烫牛肉配九层塔和鲜挤青柠，汤头清澈鲜美", mode: "delivery", flavor: "light", emoji: "🍜", tag: "清鲜汤粉" },
  { id: 15, name: "菌菇土鸡汤面配煎蛋", desc: "多种野生菌熬出金黄鲜汤，简单却超治愈", mode: "delivery", flavor: "light", emoji: "🍄", tag: "鲜掉眉毛" },
  { id: 16, name: "台式古早味葱油鸡便当", desc: "去骨鸡腿淋满香葱油，配卤蛋和高丽菜超稳", mode: "delivery", flavor: "light", emoji: "🍱", tag: "台湾味道" },

  // ================= 外卖 delivery × 放纵餐 indulgent (8) =================
  { id: 17, name: "双层安格斯牛肉芝士汉堡 + 摇摇薯条", desc: "肉汁和芝士一起爆出来，热量是什么今天不管了", mode: "delivery", flavor: "indulgent", emoji: "🍔", tag: "碳水炸弹" },
  { id: 18, name: "韩式蜂蜜芥末炸鸡 + 年糕", desc: "脆壳裹满甜咸酱汁，配冰啤酒简直快乐老家", mode: "delivery", flavor: "indulgent", emoji: "🍗", tag: "炸鸡自由" },
  { id: 19, name: "广式脆皮烧鸭双拼叉烧饭 + 冻柠茶", desc: "焦糖蜜汁叉烧配脆皮烧鸭，再猛吸一口冻柠茶", mode: "delivery", flavor: "indulgent", emoji: "🦆", tag: "港式满足" },
  { id: 20, name: "拉丝意式腊肠厚底披萨 + 蒜香鸡翅", desc: "趁热拉出半米长芝士丝，碳水快乐直接拉满", mode: "delivery", flavor: "indulgent", emoji: "🍕", tag: "芝士拉丝" },
  { id: 21, name: "盐酥鸡 + 甜不辣 + 珍珠奶茶全糖", desc: "九层塔炸到酥香，今晚把夜市直接搬进客厅", mode: "delivery", flavor: "indulgent", emoji: "🧋", tag: "台式夜宵" },
  { id: 22, name: "慢炖台湾卤肉饭加双倍卤蛋大肠", desc: "肥而不腻的胶质卤肉汁拌满热米饭，香迷糊了", mode: "delivery", flavor: "indulgent", emoji: "🍛", tag: "米饭杀手" },
  { id: 23, name: "黑松露奶油培根意面配蒜蓉法棍", desc: "浓稠奶香挂满每根意面，法棍蘸酱吃到舔盘", mode: "delivery", flavor: "indulgent", emoji: "🍝", tag: "浓郁奶香" },
  { id: 24, name: "日式厚切炸猪排滑蛋盖饭", desc: "咔嚓脆猪排遇上半熟滑蛋和甜口酱油，绝配", mode: "delivery", flavor: "indulgent", emoji: "🍤", tag: "酥脆爆表" },

  // ================= 出去吃 dineout × 想吃辣 spicy (8) =================
  { id: 25, name: "重庆九宫格牛油老火锅配冰汤圆", desc: "鲜鸭肠黄喉七上八下，辣到嘶哈再来一碗冰汤圆", mode: "dineout", flavor: "spicy", emoji: "🍲", tag: "氛围天花板" },
  { id: 26, name: "炭火现烤牛蛙锅 + 焦糖豆花", desc: "蒜瓣肉牛蛙外酥里嫩，越煮越入味停不下来", mode: "dineout", flavor: "spicy", emoji: "🐸", tag: "聚餐必点" },
  { id: 27, name: "湘菜小炒黄牛肉 + 擂辣椒皮蛋", desc: "30秒猛火爆炒嫩牛肉，配剁椒鱼头香到跺脚", mode: "dineout", flavor: "spicy", emoji: "🥩", tag: "锅气十足" },
  { id: 28, name: "贵阳酸汤鱼火锅配折耳根蘸水", desc: "红酸汤咕嘟冒泡，鱼片嫩滑开胃到连喝三碗汤", mode: "dineout", flavor: "spicy", emoji: "🐟", tag: "酸辣上瘾" },
  { id: 29, name: "韩式辣炖鸡爪 + 芝士玉米粒", desc: "一抿脱骨的糯叽叽辣鸡爪，配甜玉米完美中和", mode: "dineout", flavor: "spicy", emoji: "🔥", tag: "糯叽叽" },
  { id: 30, name: "东北锦州烧烤 + 拍黄瓜配冰啤", desc: "羊肉串滋滋冒油配烤鸡脆骨，烟火气拉满", mode: "dineout", flavor: "spicy", emoji: "🍢", tag: "夜宵灵魂" },
  { id: 31, name: "泰式冬阴功海鲜锅配芒果糯米饭", desc: "酸辣椰香大虾配青口贝，甜品收尾刚好解辣", mode: "dineout", flavor: "spicy", emoji: "🦐", tag: "东南亚风" },
  { id: 32, name: "云南铜锅焖饭配辣炒见手青（安全版）", desc: "锅巴焦香配酸辣舂鸡脚，一秒魂穿彩云之南", mode: "dineout", flavor: "spicy", emoji: "🌶️", tag: "风味独特" },

  // ================= 出去吃 dineout × 清淡 light (8) =================
  { id: 33, name: "潮汕鲜切吊龙牛肉火锅", desc: "三吊水嫩牛肉蘸沙茶酱，最后喝一碗芹菜牛肉汤", mode: "dineout", flavor: "light", emoji: "🥩", tag: "鲜嫩本味" },
  { id: 34, name: "椰子鸡火锅配马蹄竹荪", desc: "三个现开青椰不加一滴水，鸡肉鲜甜蘸小青橘酱油", mode: "dineout", flavor: "light", emoji: "🥥", tag: "清甜治愈" },
  { id: 35, name: "顺德粥底火锅烫海鲜", desc: "米汤锁住鱼片花甲全部鲜味，吃完整个人都舒服", mode: "dineout", flavor: "light", emoji: "🍲", tag: "养胃首选" },
  { id: 36, name: "精致手握寿司 + 茶碗蒸", desc: "坐在吧台看师傅现捏三文鱼甜虾，清淡又浪漫", mode: "dineout", flavor: "light", emoji: "🍣", tag: "约会感拉满" },
  { id: 37, name: "江南本帮菜（清蒸鲥鱼+响油鳝丝）", desc: "细水长流的江南鲜甜，适合慢慢聊天慢慢吃", mode: "dineout", flavor: "light", emoji: "🐟", tag: "温柔约会" },
  { id: 38, name: "粤式早茶晚市（虾饺+红米肠+艇仔粥）", desc: "点一桌精致点心慢慢聊，虾饺晶莹剔透超满足", mode: "dineout", flavor: "light", emoji: "🥟", tag: "慢生活" },
  { id: 39, name: "老北京铜锅涮羊肉配麻酱糖蒜", desc: "清汤涮手切鲜羊肉，蘸满韭菜花麻酱香而不腻", mode: "dineout", flavor: "light", emoji: "🐑", tag: "传统美味" },
  { id: 40, name: "地中海烤春鸡配烤时蔬沙拉", desc: "迷迭香烤鸡外皮微脆，搭配烤南瓜和油醋汁", mode: "dineout", flavor: "light", emoji: "🥗", tag: "轻食约会" },

  // ================= 出去吃 dineout × 放纵餐 indulgent (8) =================
  { id: 41, name: "M9和牛寿喜锅配无菌蛋", desc: "大片和牛裹满金黄蛋液滑进嘴里，幸福感直接爆棚", mode: "dineout", flavor: "indulgent", emoji: "🥩", tag: "约会王炸" },
  { id: 42, name: "日式炭火烤肉（厚切牛舌+横膈膜）", desc: "自己动手烤到焦香冒油，配蒜片生菜一口闷", mode: "dineout", flavor: "indulgent", emoji: "🍖", tag: "大口吃肉" },
  { id: 43, name: "夜市蚵仔煎 + 卤味拼盘 + 芋圆冰", desc: "两个人从街头吃到巷尾，每样分着吃快乐翻倍", mode: "dineout", flavor: "indulgent", emoji: "🦪", tag: "逛吃模式" },
  { id: 44, name: "现烤蒜蓉生蚝 + 精酿啤酒", desc: "肥美生蚝铺满金银蒜蓉，碰个杯聊聊最近的心事", mode: "dineout", flavor: "indulgent", emoji: "🍺", tag: "微醺浪漫" },
  { id: 45, name: "美式干式熟成牛排 + 松露薯条", desc: "切开粉嫩多汁的肉眼牛排，仪式感直接拉满", mode: "dineout", flavor: "indulgent", emoji: "🥩", tag: "纪念日级" },
  { id: 46, name: "港式冰室（西多士+漏奶华+干炒牛河）", desc: "切开漏奶华爆出阿华田奶浆，甜咸碳水双重暴击", mode: "dineout", flavor: "indulgent", emoji: "🧈", tag: "罪恶但爽" },
  { id: 47, name: "韩国烤五花肉配泡菜冷面", desc: "五花肉烤到滋滋金黄，包进苏子叶加蒜片绝了", mode: "dineout", flavor: "indulgent", emoji: "🥓", tag: "韩剧同款" },
  { id: 48, name: "芝士肋排锅 + 飞鱼籽拌饭", desc: "滚烫拉丝马苏里拉卷着软烂猪肋排，热量狂欢", mode: "dineout", flavor: "indulgent", emoji: "🧀", tag: "芝士控必冲" },

  // ================= 自己做 cook × 想吃辣 spicy (8) =================
  { id: 49, name: "芝士瀑布火鸡面加溏心蛋", desc: "10分钟搞定！奶香芝士压住辣味，再加两根脆皮肠", mode: "cook", flavor: "spicy", emoji: "🍜", tag: "10分钟快手" },
  { id: 50, name: "青椒肉丝炒饭配酸辣汤", desc: "冰箱剩米饭的巅峰吃法，锅气十足香到邻居敲门", mode: "cook", flavor: "spicy", emoji: "🍳", tag: "零失败" },
  { id: 51, name: "家庭版香辣干锅虾配土豆条", desc: "大虾剪须煎香，配外脆内糯的土豆条超有成就感", mode: "cook", flavor: "spicy", emoji: "🦐", tag: "大厨时刻" },
  { id: 52, name: "泡菜肥牛豆腐汤配热米饭", desc: "一锅炖出红亮酸辣汤，肥牛卷和嫩豆腐拌饭无敌", mode: "cook", flavor: "spicy", emoji: "🍲", tag: "一锅端" },
  { id: 53, name: "蒜蓉辣酱拌面加煎荷包蛋", desc: "自制热油泼葱蒜辣椒面，拌开瞬间香迷糊", mode: "cook", flavor: "spicy", emoji: "🌶️", tag: "懒人神面" },
  { id: 54, name: "小炒鸡胗配蒜苔米饭", desc: "鸡胗脆爽香辣，两个人边炒边偷吃超快乐", mode: "cook", flavor: "spicy", emoji: "🍚", tag: "下饭小炒" },
  { id: 55, name: "川香麻婆豆腐拌米饭", desc: "嫩豆腐裹满肉沫红油，花椒一撒香到连吃两碗", mode: "cook", flavor: "spicy", emoji: "🥢", tag: "经典家常" },
  { id: 56, name: "空气炸锅奥尔良烤鸡翅配蘸水", desc: "不用开火不溅油，撒满辣椒粉和孜然20分钟出锅", mode: "cook", flavor: "spicy", emoji: "🍗", tag: "懒人神器" },

  // ================= 自己做 cook × 清淡 light (8) =================
  { id: 57, name: "番茄肥牛响铃卷锅", desc: "番茄炒出沙做汤底，响铃卷吸满酸甜汤汁超鲜", mode: "cook", flavor: "light", emoji: "🍅", tag: "酸甜暖心" },
  { id: 58, name: "娃娃菜粉丝蒜蓉蒸扇贝/虾", desc: "粉丝垫底吸满海鲜和蒜蓉鲜汁，零油烟超级简单", mode: "cook", flavor: "light", emoji: "🦐", tag: "高颜值快手" },
  { id: 59, name: "西红柿鸡蛋手擀面", desc: "永远吃不腻的家的味道，一个人做饭一个人打下手", mode: "cook", flavor: "light", emoji: "🍜", tag: "温柔烟火" },
  { id: 60, name: "丝瓜蛤蜊鸡蛋汤配白米饭", desc: "清甜丝瓜遇上开口花蛤，汤鲜到不需要放鸡精", mode: "cook", flavor: "light", emoji: "🥣", tag: "鲜甜清口" },
  { id: 61, name: "日式玉子烧 + 味增汤 + 三文鱼饭团", desc: "像深夜食堂一样，一起捏两个三角饭团吧", mode: "cook", flavor: "light", emoji: "🍙", tag: "治愈日常" },
  { id: 62, name: "香菇滑鸡焖饭（电饭煲一锅出）", desc: "全部丢进电饭煲按煮饭键，开盖瞬间满屋飘香", mode: "cook", flavor: "light", emoji: "🍚", tag: "电饭煲魔法" },
  { id: 63, name: "清炒芦笋虾仁配杂粮饭", desc: "翠绿芦笋配大虾仁，清爽高蛋白看着就健康", mode: "cook", flavor: "light", emoji: "🍤", tag: "减脂友好" },
  { id: 64, name: "山药排骨玉米汤", desc: "甜玉米胡萝卜炖排骨，两个人各自盛一大碗暖暖的", mode: "cook", flavor: "light", emoji: "🌽", tag: "养生慢炖" },

  // ================= 自己做 cook × 放纵餐 indulgent (8) =================
  { id: 65, name: "老上海葱油拌面配酥炸大猪排", desc: "熬一锅焦香葱油拌面，再炸块比脸还大的猪排", mode: "cook", flavor: "indulgent", emoji: "🥩", tag: "本帮王牌" },
  { id: 66, name: "可乐鸡翅 + 虎皮蛋焖饭", desc: "甜香浓稠的可乐酱汁裹满鸡翅，连骨头都要嗦干净", mode: "cook", flavor: "indulgent", emoji: "🍗", tag: "甜蜜暴击" },
  { id: 67, name: "芝士培根焗土豆泥", desc: "绵密黄油土豆泥铺满厚芝士烤到拉丝，挖一勺超爽", mode: "cook", flavor: "indulgent", emoji: "🥔", tag: "烤箱快乐" },
  { id: 68, name: "照烧鸡腿盖饭配半熟太阳蛋", desc: "鸡腿煎出脆皮淋照烧汁，戳破蛋黄拌进米饭里", mode: "cook", flavor: "indulgent", emoji: "🍳", tag: "颜值天花板" },
  { id: 69, name: "奶油蘑菇培根意面", desc: "用淡奶油小火收汁，在家也能做出西餐厅高级感", mode: "cook", flavor: "indulgent", emoji: "🍝", tag: "居家西餐" },
  { id: 70, name: "红烧肉炖鹌鹑蛋配大米饭", desc: "冰糖炒糖色炖到软烂入口即化，肥而不腻超香", mode: "cook", flavor: "indulgent", emoji: "🍖", tag: "硬核大菜" },
  { id: 71, name: "酥脆手抓饼卷牛排煎蛋芝士", desc: "在家复刻豪华版早餐/宵夜手抓饼，咬一口全是肉", mode: "cook", flavor: "indulgent", emoji: "🌮", tag: "神仙卷饼" },
  { id: 72, name: "部队火锅（泡面+午餐肉+年糕+芝士）", desc: "把最爱的速食和肉全煮进一锅，抱着锅吃才够爽", mode: "cook", flavor: "indulgent", emoji: "🍲", tag: "快乐大杂烩" }
];

const EGGS = [
  { id: 1, text: "对象买单，你负责全程狂夸三分钟（词穷重来）", rarity: "SSR", badge: "✨ SSR 霸总签" },
  { id: 2, text: "今晚谁先看手机超过 10 秒，谁负责洗碗/收拾垃圾", rarity: "CHAOS", badge: "😈 整活签" },
  { id: 3, text: "猜拳三局两胜，输的人负责下楼拿外卖 / 去点餐排队", rarity: "NORMAL", badge: "🎟️ 互动签" },
  { id: 4, text: "今天这顿的「第一口」和「最后一口」必须喂给对方", rarity: "SSR", badge: "✨ SSR 甜蜜签" },
  { id: 5, text: "AA 制取消！今天由抽盲盒手气更好（石头剪刀布赢）的人请客", rarity: "NORMAL", badge: "🎟️ 互动签" },
  { id: 6, text: "吃饭期间必须互相夸对方今天的一个优点，夸不出就罚喝半杯饮料", rarity: "CHAOS", badge: "😈 整活签" },
  { id: 7, text: "奶茶/饮料加料权归对象，今晚不许吐槽对方点的甜度", rarity: "NORMAL", badge: "🎟️ 互动签" },
  { id: 8, text: "由「刚才反悔次数更少」的那个人决定今晚谁剥虾/夹菜", rarity: "CHAOS", badge: "😈 整活签" },
  { id: 9, text: "饭后牵手散步 20 分钟，路过便利店一人挑一支雪糕", rarity: "SSR", badge: "✨ SSR 浪漫签" },
  { id: 10, text: "今晚谁先喊「好饱」，谁负责明天早上的早饭/咖啡", rarity: "CHAOS", badge: "😈 整活签" },
  { id: 11, text: "给这顿饭拍一张双人干杯照发朋友圈/小红书，文案由对方写", rarity: "NORMAL", badge: "🎟️ 互动签" },
  { id: 12, text: "吃第一口前必须对视 5 秒不准笑，先笑场的人主动买单", rarity: "SSR", badge: "✨ SSR 挑战签" },
  { id: 13, text: "今天拥有「免洗碗/免刷锅金牌」1 枚，归上一次主动抱抱的人", rarity: "SSR", badge: "✨ SSR 特权签" },
  { id: 14, text: "一边吃一边看一集两人选的搞笑综艺，禁止一边刷短视频", rarity: "NORMAL", badge: "🎟️ 互动签" },
  { id: 15, text: "今天餐桌唯一规矩：不许提工作、不许叹气，违者罚亲脸颊一口", rarity: "SSR", badge: "✨ SSR 治愈签" },
  { id: 16, text: "谁最后放下筷子，谁负责把餐桌擦得亮晶晶", rarity: "NORMAL", badge: "🎟️ 互动签" },
  { id: 17, text: "各自用 3 个词形容今天的对方，然后截图留作今日份纪念", rarity: "NORMAL", badge: "🎟️ 互动签" },
  { id: 18, text: "如果这顿总价尾数是单数，你请客；双数，对象请客！", rarity: "CHAOS", badge: "😈 玄学买单签" },
  { id: 19, text: "吃完后给对方捏肩按摩 5 分钟，偷懒少 1 分钟补 1 个抱抱", rarity: "SSR", badge: "✨ SSR 宠爱签" },
  { id: 20, text: "今晚加点一份平时舍不得点的贵价小配菜/甜品，庆祝又好好过了一天", rarity: "SSR", badge: "✨ SSR 放纵签" },
  { id: 21, text: "手机开飞行模式 30 分钟，专心把这顿饭吃成约会", rarity: "NORMAL", badge: "🎟️ 互动签" },
  { id: 22, text: "输掉「30秒不眨眼挑战」的人，负责承包今晚所有跑腿小事", rarity: "CHAOS", badge: "😈 整活签" },
  { id: 23, text: "今天允许偷偷把不爱吃的香菜/葱挑给对方，而且对方必须笑着收下", rarity: "NORMAL", badge: "🎟️ 互动签" },
  { id: 24, text: "异地恋限定加码：各自点同一道菜，开着视频同步干杯碰屏幕！", rarity: "SSR", badge: "✨ SSR 异地签" },
  { id: 25, text: "今天谁的微信步数更少，谁负责给对方倒水/拿纸巾", rarity: "CHAOS", badge: "😈 整活签" },
  { id: 26, text: "吃完必须说一句「和你一起吃饭真幸福」，少一个字都不行", rarity: "NORMAL", badge: "🎟️ 互动签" },
  { id: 27, text: "今天账单四舍五入：对象付整百，你付零头（或者反过来猜拳）", rarity: "CHAOS", badge: "😈 整活签" },
  { id: 28, text: "用对方手机的备忘录偷偷写一句小情话，吃完才准看", rarity: "SSR", badge: "✨ SSR 心动签" },
  { id: 29, text: "谁先吐槽这顿饭不好吃，谁负责明天亲自下厨补偿一顿", rarity: "CHAOS", badge: "😈 整活签" },
  { id: 30, text: "吃完顺手买一张刮刮乐，中了平分，没中就当给对象攒好运", rarity: "NORMAL", badge: "🎟️ 互动签" },
  { id: 31, text: "给对象剥好/夹好最精华的那一块肉，今天你就是全宇宙最贴心的人", rarity: "SSR", badge: "✨ SSR 宠妻/宠夫签" },
  { id: 32, text: "今晚睡前互相给对方点播一首晚安歌，现在先好好干饭！", rarity: "NORMAL", badge: "🎟️ 互动签" }
];

const VETO_ROASTS = [
  "再挑今晚就喝西北风！💨",
  "反悔卡已经碎成渣了，再挑直接给对象买单双份！💸",
  "嘴上说不要，等会儿真香的时候别抢着吃 😏",
  "达咩失败！系统已自动锁死这顿饭，不吃就啃空气吧 🫧",
  "你已经用掉唯一一次娇气额度了，乖乖张嘴！🥢",
  "再换下去外卖小哥都要下班了，就决定是它了！🛵",
  "警报！检测到重度选择困难症患者，强制锁定当前菜品 🚨",
  "对象正在屏幕外看着你呢，再挑小心被罚洗一个星期碗 🧽",
  "反悔卡余额：0。现在唯一能换的只有「喝白开水配白米饭」🍚",
  "盲盒之神拒绝了你的无理请求，并向你扔了一双筷子 🥢",
  "刚才那张达咩卡已经是本世纪最后一张后悔药啦 💊",
  "别挑啦！世界上最好吃的饭，就是和眼前这个人一起吃的那顿 💗"
];

const HIGH_BUDGET_IDS = new Set([2, 25, 26, 28, 31, 33, 34, 35, 36, 37, 39, 41, 42, 44, 45, 48]);
const LOW_BUDGET_IDS = new Set([4, 5, 7, 9, 11, 13, 14, 15, 16, 17, 19, 21, 22, 43, 46, 49, 50, 52, 53, 54, 55, 56, 57, 59, 60, 61, 62, 64, 65, 66, 67, 68, 71]);
const SEAFOOD_TABOO_IDS = new Set([2, 3, 8, 9, 10, 12, 28, 31, 35, 36, 37, 38, 43, 44, 51, 58, 60, 61, 63]);
const BEEF_MUTTON_TABOO_IDS = new Set([6, 13, 14, 17, 27, 30, 33, 39, 41, 42, 45, 46, 52, 57, 71]);
const OFFAL_EXOTIC_TABOO_IDS = new Set([1, 4, 6, 7, 22, 25, 26, 28, 29, 32, 37, 54]);

DISHES.forEach((d) => {
  d.budget = HIGH_BUDGET_IDS.has(d.id) ? "high" : (LOW_BUDGET_IDS.has(d.id) ? "low" : "mid");
  const taboos = [];
  if (SEAFOOD_TABOO_IDS.has(d.id)) taboos.push("seafood");
  if (BEEF_MUTTON_TABOO_IDS.has(d.id)) taboos.push("beef_mutton");
  if (OFFAL_EXOTIC_TABOO_IDS.has(d.id)) taboos.push("offal_exotic");
  d.taboos = taboos;
});

const TABOO_OPTIONS = [
  { key: "seafood", label: "🦐 不吃海鲜鱼虾" },
  { key: "beef_mutton", label: "🥩 不吃牛羊肉" },
  { key: "offal_exotic", label: "🐸 不吃内脏/蛙/螺蛳" }
];

const BUDGET_LABELS = {
  all: "不限预算",
  low: "💸 平价 ≤40",
  mid: "🍽️ 改善 40-100",
  high: "🥂 大餐 100+"
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = { DISHES, EGGS, VETO_ROASTS, TABOO_OPTIONS, BUDGET_LABELS };
}
