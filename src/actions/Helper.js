import * as THREE from 'three';

/**
 * 部屋データ1件から「半透明のボックス + エッジ線」のグループを作る
 * @param {Object} r - rooms配列の要素
 * @param {Object} opts
 * @param {'center'|'base'|'corner'} [opts.anchorMode='center']
 *   center: anchorをボックス中心として扱う
 *   base  : anchorをボックス底面中心として扱う（床に置く用途に便利）
 *   corner: anchorをボックス最小隅(最小x,y,z)として扱う
 * @param {number} [opts.color=0x3b82f6]
 * @param {number} [opts.restrictedColor=0xef4444]
 * @param {number} [opts.opacity=0.25]
 * @param {number} [opts.edgeColor=0x222222]
 * @param {number} [opts.edgeOpacity=1.0]
 * @returns {THREE.Group}
 */
export function makeRoomBox(r, opts = {}) {
  const {
    anchorMode = 'center',
    color = 0x3b82f6,
    restrictedColor = 0xef4444,
    opacity = 0.25,
    edgeColor = 0x222222,
    edgeOpacity = 1.0,
  } = opts;

  // 入力チェック & デフォルト
  const size = Array.isArray(r.entry) && r.entry.length === 3 ? r.entry : [1, 1, 1];
  const anchor = Array.isArray(r.anchor) && r.anchor.length === 3 ? r.anchor : [0, 0, 0];

  const [w, h, d] = size;
  const [ax, ay, az] = anchor;

  // ボックス本体
  const geo = new THREE.BoxGeometry(w, h, d);

  const fillMat = new THREE.MeshBasicMaterial({
    color: r.restricted ? restrictedColor : color,
    transparent: true,
    opacity,
    depthWrite: false,   // 半透明の重なりで濁りにくくする
  });
  const fill = new THREE.Mesh(geo, fillMat);
  fill.renderOrder = 1; // スプラッツの手前に出したいときは調整

  // エッジ線
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color: edgeColor, transparent: edgeOpacity < 1, opacity: edgeOpacity })
  );
  edges.renderOrder = 2;

  // まとまり
  const g = new THREE.Group();
  g.name = `Room:${r.id}`;
  g.add(fill, edges);

  // 配置（anchorModeに合わせて位置を決める）
  switch (anchorMode) {
    case 'center':
      g.position.set(ax, ay, az);
      break;
    case 'base':
      g.position.set(ax, ay + h / 2, az);
      break;
    case 'corner':
      g.position.set(ax + w / 2, ay + h / 2, az + d / 2);
      break;
    default:
      g.position.set(ax, ay, az);
  }

  // ピッキングや後処理用のメタデータ
  g.userData.room = r;          // 元データ
  g.userData.size = { w, h, d };
  g.userData.anchorMode = anchorMode;

  // クリックしやすいように「当たり判定」を fill に集約
  fill.userData.isPickable = true;

  return g;
}

/**
 * rooms配列からまとめてボックスを作成して親に追加
 * @param {Array<Object>} rooms
 * @param {Object} opts - makeRoomBox と同じ + parent 指定
 * @param {THREE.Object3D} [opts.parent]
 * @returns {{group:THREE.Group, byId:Map<string,THREE.Group>}}
 */
export function buildRoomMarkers(rooms, opts = {}) {
  const group = new THREE.Group();
  group.name = 'RoomMarkers';

  const byId = new Map();
  for (const r of rooms) {
    const g = makeRoomBox(r, opts);
    group.add(g);
    if (r.id) byId.set(r.id, g);
  }
  if (opts.parent) opts.parent.add(group);
  return { group, byId };
}
