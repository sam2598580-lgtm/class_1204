// 店家尚未提供可核對的完整菜單時，提供可操作的選餐參考項目。
// 價格為體驗參考價；網站不宣稱這些是店家現行售價。
const referenceItems = (storeId, category, entries) => entries.map(([slug, name, priceNtd]) => ({
  id: `${storeId}-${slug}`,
  name,
  category,
  priceNtd,
  available: true,
  tag: "參考價",
}));

export const NEARBY_MENU_DATA = {
  "alley-noodle": referenceItems("alley-noodle", "飯麵主食", [
    ["pork-rice", "招牌滷肉飯", 65], ["dry-noodle", "香菇肉燥乾麵", 75], ["fried-noodle", "沙茶豬肉炒麵", 95],
  ]),
  "corner-tea": referenceItems("corner-tea", "披薩・輕食", [
    ["margherita", "瑪格麗特披薩", 220], ["corn-pizza", "玉米起司披薩", 240], ["snack-platter", "炸物分享拼盤", 180],
  ]),
  "curry-teacher": referenceItems("curry-teacher", "咖哩飯", [
    ["chicken-katsu", "日式雞排咖哩飯", 150], ["pork-katsu", "厚切豬排咖哩飯", 170], ["karaage", "唐揚雞咖哩飯", 155],
  ]),
  "manny-kitchen": referenceItems("manny-kitchen", "飯食・麵食", [
    ["pork-katsu-curry", "咖哩厚切豬排飯", 150], ["meat-sauce-pasta", "茄汁肉醬義大利麵", 120], ["beef-don", "牛丼", 130],
  ]),
  "one-pot": referenceItems("one-pot", "個人鍋物", [
    ["shacha-pot", "沙茶豬肉鍋", 170], ["seafood-pot", "海鮮鍋", 210], ["kimchi-pot", "韓式泡菜鍋", 190],
  ]),
  "cantonese-rice-roll": referenceItems("cantonese-rice-roll", "腸粉・湯品", [
    ["pork-roll", "鮮肉腸粉", 85], ["beef-roll", "牛肉腸粉", 95], ["egg-roll", "雞蛋腸粉", 75], ["soup", "紫菜蛋花湯", 35],
  ]),
  "tianjia-beef": referenceItems("tianjia-beef", "牛肉麵・小菜", [
    ["braised-noodle", "紅燒牛肉麵", 160], ["beef-soup-dumpling", "牛肉湯餃", 130], ["beef-soup", "牛肉湯", 110],
  ]),
  "yuanxing": referenceItems("yuanxing", "粥品・飯麵", [
    ["preserved-egg-congee", "皮蛋瘦肉粥", 95], ["seafood-congee", "海鮮粥", 125], ["pork-fried-rice", "肉絲蛋炒飯", 100],
  ]),
  "laodie-tofu": referenceItems("laodie-tofu", "豆花・甜品", [
    ["classic-tofu", "傳統豆花", 50], ["peanut-tofu", "花生豆花", 55], ["taro-tofu", "芋圓豆花", 65],
  ]),
  "bi-daye": referenceItems("bi-daye", "蔬果滷味", [
    ["veggie-combo", "招牌蔬菜滷味拼盤", 100], ["tofu-seaweed", "豆干海帶拼盤", 65], ["veg-noodle", "蔬菜滷味加王子麵", 115],
  ]),
  "sha-shifu": referenceItems("sha-shifu", "湯包・湯品", [
    ["pork-soup-bun", "鮮肉湯包 8 顆", 110], ["shrimp-soup-bun", "蝦仁湯包 8 顆", 140], ["hot-sour-soup", "酸辣湯", 40],
  ]),
  "lost-italian": referenceItems("lost-italian", "義大利麵", [
    ["meat-sauce", "番茄肉醬義大利麵", 150], ["cream-bacon", "奶油培根義大利麵", 160], ["green-chicken", "青醬雞肉義大利麵", 170],
  ]),
  "mido": referenceItems("mido", "簡餐・涼麵", [
    ["braised-pork-rice", "招牌滷肉飯", 70], ["chicken-curry", "咖哩雞肉飯", 120], ["sesame-cold-noodle", "麻醬涼麵", 75],
  ]),
  "shipang": referenceItems("shipang", "炭烤三明治", [
    ["chicken-sandwich", "炭烤雞腿三明治", 95], ["pork-egg-sandwich", "豬排蛋三明治", 85], ["club-sandwich", "招牌總匯三明治", 105],
  ]),
  "shijian": referenceItems("shijian", "平價簡餐", [
    ["chicken-leg-meal", "香煎雞腿排飯", 145], ["pork-cutlet-meal", "日式炸豬排飯", 130], ["curry-meal", "咖哩雞肉飯", 120],
  ]),
  "daddys": referenceItems("daddys", "美式餐點", [
    ["beef-burger", "美式牛肉起司堡", 180], ["chicken-burger", "香酥雞腿堡", 165], ["fries", "脆薯條", 70],
  ]),
  "bafang-central": referenceItems("bafang-central", "鍋貼・水餃・湯品", [
    ["pork-potsticker", "招牌鍋貼 10 顆", 75], ["cabbage-dumpling", "高麗菜水餃 10 顆", 75], ["sour-spicy-soup", "酸辣湯", 35],
  ]),
  "wangzhexiang": referenceItems("wangzhexiang", "茶飲・奶茶", [
    ["jinxuan", "金萱青茶", 35], ["oolong", "炭焙烏龍茶", 35], ["pearl-milk-tea", "珍珠奶茶", 55],
  ]),
  "tea-painting": referenceItems("tea-painting", "茶飲・奶茶", [
    ["osmanthus-oolong", "桂花烏龍茶", 45], ["four-season", "四季春青茶", 35], ["pearl-milk-tea", "珍珠奶茶", 55],
  ]),
  "licheng-drink": referenceItems("licheng-drink", "茶飲・果茶", [
    ["pearl-milk-tea", "珍珠奶茶", 55], ["lemon-winter-melon", "檸檬冬瓜茶", 50], ["passion-green", "百香綠茶", 50],
  ]),
  "shack-tea": referenceItems("shack-tea", "茶飲・奶蓋", [
    ["green-tea", "四季春青茶", 35], ["passion-fruit", "百香果綠茶", 50], ["cream-top", "奶蓋紅茶", 60],
  ]),
};
