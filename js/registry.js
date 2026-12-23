import {
  buildHouseCream, buildHouseApricot, buildHouseCoral, buildHousePeach, buildKeeperHouse,
  buildBoathouse, buildLighthouse, buildWindmill, buildFishStallBlue, buildFishStallRed,
  buildWoodDock, buildRamp, buildStairs
} from './assets/buildings.js';
import {
  buildTruck, buildSailboat, buildTugboat, buildRowboat, buildIceCreamCart, buildCrane
} from './assets/vehicles.js';
import {
  buildWalrusCaptain, buildPenguinClerk, buildOtterDockworker, buildPelicanPostman
} from './assets/characters.js';
import {
  buildLamppost, buildCrateProp, buildPostbox, buildSunUmbrella, buildBarrelProp, buildLifeRing,
  buildGull, buildCloud, buildTree, buildBush, buildPlanter, buildRock, buildFence
} from './assets/props.js';

/* ============================================================
 * ASSET_CATALOG — 全部单品资产的唯一注册表
 * 每项字段：
 *   id            唯一标识（lab 用、localStorage 验收键）
 *   name          中文展示名
 *   category      buildings | vehicles | characters | props
 *   builder       (args, entry) => { group, update?, ... } 统一工厂
 *   hasAnimation  是否含 update 动画回调
 *   defaultFacing 默认正面朝向（统一 +Z）
 *   notes         验收关注点 / 备注
 *   sceneType     主岛 WORLD_CONFIG 中对应的 type（可选）
 * ============================================================ */
export const ASSET_CATALOG = [
  /* ---------------- 建筑 ---------------- */
  {
    id: 'house-cream', name: '奶油黄小屋', category: 'buildings', builder: buildHouseCream,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'house',
    notes: '暖白墙面 + 赤陶双坡瓦顶，带烟囱炊烟与门廊雨棚；检查烟囱与屋脊接缝、花箱不穿墙。'
  },
  {
    id: 'house-apricot', name: '杏黄小屋', category: 'buildings', builder: buildHouseApricot,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'house',
    notes: '杏黄墙面、珊瑚色雨棚，二层体量略高；检查雨棚与正门间距、阁楼圆窗同心。'
  },
  {
    id: 'house-coral', name: '珊瑚色小屋', category: 'buildings', builder: buildHouseCoral,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'house',
    notes: '珊瑚红墙面配米白百叶窗；检查百叶窗与窗框对齐、爬藤叶片不悬空。'
  },
  {
    id: 'house-peach', name: '蜜桃小屋', category: 'buildings', builder: buildHousePeach,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'house',
    notes: '蜜桃色墙面 + 橙色雨棚；检查门廊雨棚波浪边与台阶落地。'
  },
  {
    id: 'keeper-house', name: '灯塔看守屋', category: 'buildings', builder: buildKeeperHouse,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'house',
    notes: '简化版小屋：无烟囱、单窗；原入口依赖 simple 标志，注意不要带出花箱与雨棚。'
  },
  {
    id: 'boathouse', name: '红船屋', category: 'buildings', builder: buildBoathouse,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'boathouse',
    notes: '红墙绿顶，敞开双扇绿门内可见木桶与绳圈；检查门扇开合角度与门槛高度。'
  },
  {
    id: 'lighthouse', name: '红白灯塔', category: 'buildings', builder: buildLighthouse,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'lighthouse',
    notes: '六段红白塔身 + 环形观景廊 + 旋转光束；检查灯室竖棂、光锥与光晕不穿模。光锥只做视觉效果，不计入包围盒尺寸与镜头适配。'
  },
  {
    id: 'windmill', name: '风车', category: 'buildings', builder: buildWindmill,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'windmill',
    notes: '草丘 + 木塔 + 四片格栅叶片；检查叶片离地高度、草丘花丛贴合坡面。'
  },
  {
    id: 'fish-stall-blue', name: '蓝白鱼市棚', category: 'buildings', builder: buildFishStallBlue,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'fish-stall',
    notes: '蓝白条纹斜顶与垂边，柜台上有冰床鱼获；检查条纹垂边与吊牌悬空合理。'
  },
  {
    id: 'fish-stall-red', name: '红白鱼市棚', category: 'buildings', builder: buildFishStallRed,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'fish-stall',
    notes: '红白条纹版本，货品配色偏青绿；检查货框与冰床接触、后架篮子不穿棚顶。'
  },
  {
    id: 'wood-dock', name: '码头木栈道', category: 'buildings', builder: buildWoodDock,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'wood-dock',
    notes: '三段拼木甲板 + 木桩 + 系缆桩 + 跳板；检查木桩底部落地、救生圈挂点贴合。'
  },
  {
    id: 'stone-ramp', name: '石坡道', category: 'buildings', builder: buildRamp,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'ramp',
    notes: '主岛地形组件（弧形上坡 + 石护栏）；管理台按自身包围盒居中展示。'
  },
  {
    id: 'stone-stairs', name: '石阶', category: 'buildings', builder: buildStairs,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'stairs',
    notes: '七级石阶 + 斜扶手 + 两侧花盆；检查台阶与扶手坡度一致。'
  },

  /* ---------------- 载具 ---------------- */
  {
    id: 'yellow-truck', name: '黄货卡', category: 'vehicles', builder: buildTruck,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'truck',
    notes: '黄色小货车，车头已归一到 +Z；检查轮胎落地、货斗菜箱不悬空。'
  },
  {
    id: 'sailboat', name: '白帆船', category: 'vehicles', builder: buildSailboat,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'sailboat',
    notes: '白色船体 + 红色水线带 + 鼓风主帆/前帆；检查桅杆与帆面连接、泡沫圈贴水。船体水线以下部分使 min.y 为负，属水面载具预期。'
  },
  {
    id: 'tugboat', name: '吐烟圈拖船', category: 'vehicles', builder: buildTugboat,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'tugboat',
    notes: '红白小拖船，播放动画时烟囱持续吐出上升烟圈；检查烟囱与驾驶舱穿插。船体水线以下部分使 min.y 为负，属水面载具预期。'
  },
  {
    id: 'rowboat', name: '小木艇', category: 'vehicles', builder: buildRowboat,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'rowboat',
    notes: '敞口小木艇，播放时随波轻微摇晃；检查船舷压条、船桨与船体贴合。船底略低于基准线，属浮水姿态预期。'
  },
  {
    id: 'gelato-cart', name: 'GELATO 冰淇淋推车', category: 'vehicles', builder: buildIceCreamCart,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'ice-cream',
    notes: '粉白推车 + 三支甜筒 + 条纹遮阳伞；检查 GELATO 招牌正对 +Z、伞沿垂球均匀。'
  },
  {
    id: 'crane', name: '黄色港口吊机', category: 'vehicles', builder: buildCrane,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'crane',
    notes: '履带式黄色吊机，吊臂已归一到 +Z；播放时吊钩与木箱轻微摆动，检查拉索与臂架交点。'
  },

  /* ---------------- 角色 ---------------- */
  {
    id: 'walrus-captain', name: '海象船长', category: 'characters', builder: buildWalrusCaptain,
    hasAnimation: true, defaultFacing: '+Z',
    notes: ' Navy 双排扣船长外套 + 象牙 + 船长帽；检查象牙与吻部衔接、帽檐不遮眼。'
  },
  {
    id: 'penguin-clerk', name: '企鹅店员', category: 'characters', builder: buildPenguinClerk,
    hasAnimation: true, defaultFacing: '+Z',
    notes: '黑白企鹅 + 绿围裙胸牌 + 店员帽；检查围裙贴腹、领结居中。'
  },
  {
    id: 'otter-dockworker', name: '水獭码头工', category: 'characters', builder: buildOtterDockworker,
    hasAnimation: true, defaultFacing: '+Z',
    notes: '棕色水獭 + 橙色救生衣 + 黄色安全帽 + 缆绳圈；检查尾巴不穿地、靴子落地。'
  },
  {
    id: 'pelican-postman', name: '鹈鹕邮差', category: 'characters', builder: buildPelicanPostman,
    hasAnimation: true, defaultFacing: '+Z',
    notes: '白色鹈鹕 + 橙色大喙喉囊 + 蓝帽邮差包；检查喉囊比例、背带贴合身体。'
  },

  /* ---------------- 道具 ---------------- */
  {
    id: 'lamppost', name: '街灯', category: 'props', builder: buildLamppost,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'lamppost',
    notes: '六角玻璃灯罩 + 深蓝金属灯杆；检查灯罩与四根灯条对齐、底座落地。'
  },
  {
    id: 'crate', name: '木箱', category: 'props', builder: buildCrateProp,
    hasAnimation: false, defaultFacing: '+Z',
    notes: '标准商用木箱，带角柱、横档与斜撑；检查斜撑不超出箱体边框。'
  },
  {
    id: 'postbox', name: '邮筒', category: 'props', builder: buildPostbox,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'postbox',
    notes: '蓝色圆顶邮筒，投信口朝 +Z；检查投信口盖板与前铭牌贴合。'
  },
  {
    id: 'sun-umbrella', name: '太阳伞', category: 'props', builder: buildSunUmbrella,
    hasAnimation: false, defaultFacing: '+Z',
    notes: '八片粉白条纹伞面 + 垂边 + 底座小圆桌；检查伞骨垂球均匀、伞杆居中。'
  },
  {
    id: 'barrel', name: '木桶', category: 'props', builder: buildBarrelProp,
    hasAnimation: false, defaultFacing: '+Z',
    notes: '鼓形木桶 + 两道铁箍 + 桶盖；检查桶箍环径与桶身贴合。'
  },
  {
    id: 'life-ring', name: '救生圈', category: 'props', builder: buildLifeRing,
    hasAnimation: false, defaultFacing: '+Z',
    notes: '红白相间救生圈，竖直朝向 +Z；检查四段红色条纹均匀分布、挂绳环位置。'
  },
  {
    id: 'gull', name: '海鸥', category: 'props', builder: buildGull,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'gull',
    notes: '展翅海鸥，播放时振翅并上下浮动；主岛中沿椭圆路径巡飞。飞行姿态无落地基准，min.y 为负属预期。'
  },
  {
    id: 'cloud', name: '云团', category: 'props', builder: buildCloud,
    hasAnimation: true, defaultFacing: '+Z', sceneType: 'cloud',
    notes: '程序化积云（固定随机种子），颜色随色板切换；检查云底扁球与主体衔接。云团无实体落地基准，min.y 为负属预期。'
  },
  {
    id: 'tree', name: '绿树', category: 'props', builder: buildTree,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'tree',
    notes: '主岛环境道具：低多边形树冠 + 树下花草。'
  },
  {
    id: 'bush', name: '灌木', category: 'props', builder: buildBush,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'bush',
    notes: '主岛环境道具：多球体灌木，可带小花。'
  },
  {
    id: 'planter', name: '花坛', category: 'props', builder: buildPlanter,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'planter',
    notes: '主岛环境道具：石质花槽 + 五株花叶。'
  },
  {
    id: 'rock', name: '礁石', category: 'props', builder: buildRock,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'rock',
    notes: '主岛环境道具：两块十二面体礁石组合。'
  },
  {
    id: 'fence', name: '木围栏', category: 'props', builder: buildFence,
    hasAnimation: false, defaultFacing: '+Z', sceneType: 'fence',
    notes: '沿折线生成的木立柱与双层横杆；主岛实例自带世界坐标路径。'
  }
];

export const CATEGORY_ORDER = ['buildings', 'vehicles', 'characters', 'props'];
export const CATEGORY_META = {
  buildings: { label: '建筑', icon: '🏠' },
  vehicles: { label: '载具', icon: '🚤' },
  characters: { label: '角色', icon: '🐾' },
  props: { label: '道具', icon: '🪑' }
};

const byId = new Map(ASSET_CATALOG.map(item => [item.id, item]));

export function getCatalogItem(id) {
  return byId.get(id) || null;
}

/** 主岛 WORLD_CONFIG 的 type → 资产目录项（按注册顺序取第一个匹配的 sceneType） */
export function findCatalogItemBySceneType(type) {
  return ASSET_CATALOG.find(item => item.sceneType === type) || null;
}

export default ASSET_CATALOG;
