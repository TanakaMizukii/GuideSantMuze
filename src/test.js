import * as THREE from 'three';
import * as GaussianSplats3D from '@mkkellogg/gaussian-splats-3d';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { makeDetailInfo } from './ui';
const root = document.getElementById('viewer');
// 自前の renderer / camera
const renderer = new THREE.WebGLRenderer({
    canvas: document.getElementById('three-canvas'),
    // antialias: true,  // つけてもいいけどめっちゃ重くなる
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

// 通常のThree.jsシーン
const scene = new THREE.Scene();
// 半透明UI用シーン
const overlayScene = new THREE.Scene();

// 背景を淡色に
scene.background = new THREE.Color(0xf6f8fb);

export const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
camera.position.set(9, 107, -124);
scene.add(camera);

// const canvas = document.querySelector('#viewer canvas');
export const controls = new OrbitControls(camera, renderer.domElement);

// OrbitControlsオプション（好みで調整）
controls.enabled = true;
controls.enableDamping = true;
controls.dampingFactor = 0.1;
controls.minDistance = 30;
controls.maxDistance = 300;
controls.minPolarAngle = THREE.MathUtils.degToRad(0); // 視線の俯角/仰角の下限
controls.maxPolarAngle = THREE.MathUtils.degToRad(80); // 視線の上限
controls.maxAzimuthAngle = 300;           // 水平回転の制限が必要なら
controls.enablePan = true;              // 平行移動の許可/禁止

// enableDamping を使う場合は1フレームに1回だけ update しておく
(function tickControls(){
    controls.update();
    requestAnimationFrame(tickControls);
})();

const light = new THREE.DirectionalLight(0xffffff, 1.0);
light.position.set(5,5,5);
// light.intensity = 1.2;  // 既存の DirectionalLight
scene.add(light, new THREE.AmbientLight(0xffffff, 0.2));

// ライトを明るめに
const hemisphereLight = new THREE.HemisphereLight(0xffffff, 0xdde6ff, 0.9);
scene.add(hemisphereLight);

// --- ガイド専用レイヤー（ここにだけガイドを入れる） ---
const guideLayer = new THREE.Group();
guideLayer.name = 'GuideLayer';
overlayScene.add(guideLayer);
let lastGuide = null;

// 既存の renderer / camera / scene を流用して統合
const viewer = new GaussianSplats3D.Viewer({
    'rootElement': document.getElementById('viewer'),
    'threeScene': scene,                // 既存の scene と合成
    'renderer': renderer,
    'camera': camera,
    selfDrivenMode: false,       // 自前のrendererを使用
    useBuiltInControls: false,   // ← コントロール競合回避
    sharedMemoryForWorkers: false,   // ← SAB を使わない
    // 他の最適化は任意で
    enableSIMDInSort: true
});

// これが正しい読み込み API
await viewer.addSplatScene('/models/santomyuze.compressed.SH0.ply', {
    showLoadingUI: true,          // 内蔵ローディングUIはON（自作UIを使うならOFF）
    progressiveLoad: true,        // 必要ならプログレッシブ表示
    rotation: [1, 0, -0.35, 0],        // ← X軸に180°
});

// ループ：スプラッツ→オーバーレイの順で描画
function animate(){
    requestAnimationFrame(animate);
    controls.update();
    viewer.update();
    viewer.render();            // まず 3DGS（＋threeScene）を描く

    renderer.autoClear = false; // 背景はクリアしない
    renderer.clearDepth();      // ★ 深度だけ消して、上から重ね描き
    renderer.render(overlayScene, camera);
}
animate();

const applyCameraAspect = () => {
    const w = root.clientWidth || 1;
    const h = root.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);          // ← 内部解像度を実サイズに
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    };

    // ResizeObserver で中央領域の変化を検知して反映
    const ro = new ResizeObserver(() => {
    applyCameraAspect();
    // Viewer側にも従来どおり知らせる（内部レンダラーのサイズ調整）
    window.dispatchEvent(new Event('resize'));
});
ro.observe(root);
// アスペクト比調整初期一回
applyCameraAspect();

// カメラを目的地へ（cameraLookAtも同時に変更）
export function flyToRig({ position, lookAt }, { ms = 600, camera, controls }) {
    const p0 = camera.position.clone();
    const t0 = controls ? controls.target.clone() : new THREE.Vector3().copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()));

    const p1 = new THREE.Vector3().fromArray(position);
    const t1 = new THREE.Vector3().fromArray(lookAt);

    const tStart = performance.now();
    const ease = k => 1 - Math.pow(1 - k, 2); // イージング（お好みで）

    let raf;
    const step = now => {
        const k = Math.min(1, (now - tStart) / ms);
        const e = ease(k);

        const p = new THREE.Vector3().lerpVectors(p0, p1, e);
        const t = new THREE.Vector3().lerpVectors(t0, t1, e);

        camera.position.copy(p);
        if (controls) {
        controls.target.copy(t);
        controls.update(); // enableDamping=true のとき必須
        } else {
        camera.lookAt(t);
        }
        if (k < 1) raf = requestAnimationFrame(step);
    };

    if (controls) controls.enabled = false; // 移動中のユーザー操作を一時無効（任意）
    raf = requestAnimationFrame(step);
    setTimeout(() => { if (controls) controls.enabled = true; }, ms + 16);
}


// ガイド用ボックスの作成
export function makeGuideCube(boxSize, boxPos, boxRotate) {
    clearGuide();
    const [w, h, d] = boxSize;
    const [ax, ay, az] = boxPos;
    const [dx, dy, dz ] = boxRotate;
    const geometry = new THREE.BoxGeometry(w, h, d);
    const material = new THREE.MeshBasicMaterial({
        color: 0xffffff * Math.random(),
        opacity: 0.25,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,   // 中身を透けさせるため深度バッファをオフに
    });
    const roomBox = new THREE.Mesh(geometry, material);
    roomBox.position.set(ax, ay, az);
    roomBox.rotation.x = dx * (Math.PI / 180);
    roomBox.rotation.y = dy * (Math.PI / 180);
    roomBox.rotation.z = dz * (Math.PI / 180);
    roomBox.renderOrder = 100;
    guideLayer.add(roomBox);
    lastGuide = roomBox;
}

export function clearGuide(){
    if (!lastGuide) return;
    guideLayer.remove(lastGuide);
    // メモリ解放
    lastGuide.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material){
        if (Array.isArray(o.material)) o.material.forEach(m=>m.dispose());
        else o.material.dispose();
        }
    });
    lastGuide = null;
};

// test.js の末尾あたりに追記
const app = document.getElementById('app');
let resizeRAF = null;

function applyAll() {
    cancelAnimationFrame(resizeRAF);
    resizeRAF = requestAnimationFrame(() => {
        applyCameraAspect();               // renderer.setSize + camera.aspect 更新（既存）
        window.dispatchEvent(new Event('resize')); // Viewer 内部にも通知（既存のやり方でOK）
        controls.update();                 // 慣性ONの場合の最終同期
    });
}

// グリッドのトランジションが終わった“最後の一回”で再適用
app.addEventListener('transitionend', (e) => {
        if (e.propertyName.startsWith('grid-template')) {
        applyAll();
    }
});

const boxList = [];
// レイキャスト用ボックス
const b_geometry = new THREE.BoxGeometry(50, 2, 50);
const b_material = new THREE.MeshBasicMaterial({opacity: 0});
const initBox = new THREE.Mesh(b_geometry, b_material);
initBox.position.set(-30, 1, -30);
scene.add(initBox);
boxList.push(initBox);

const mouse = new THREE.Vector2();
// レイキャストを作成
const raycaster = new THREE.Raycaster();
// renderer.domElement.addEventListener('mousedown', onClick);
renderer.domElement.addEventListener("mousemove", handleMouseMove);
// マウスを動かしたときのイベント
function handleMouseMove(event) {
    const element = event.currentTarget;
    // canvas要素上のXY座標
    const x = event.clientX - element.offsetLeft;
    const y = event.clientY - element.offsetTop;
    // canvas要素の幅・高さ
    const w = element.offsetWidth;
    const h = element.offsetHeight;

    // -1~+1の範囲で現在のマウス座標を登録する
    mouse.x = (x / w) * 2 - 1;
    mouse.y = -(y / h) * 2 + 1;
}

function onClick(event) {
    raycaster.setFromCamera(mouse, camera);
    // オブジェクトとの交差を判定
    const intersects = raycaster.intersectObjects(boxList);

    if (intersects[0] = initBox) {
        makeDetailInfo({
        id: 117, name: '交流芝生広場', thumb: '/assets/thumbs/交流芝生広場.png',
        desc: '直径約 100 mの交流芝生広場は、市民の憩いや交流の場としての役割を果たします。交流プロムナードと併せて、誰もが気軽に安心して建物に入りやすいつくりになっています。',
        camPos: [-40, 67, -100],
        camAt: [-34, 3, -39],
        boxSize: [50, 2, 50],
        boxPos: [-30, 1, -30],
        boxRotate: [0, 0, 0],
        category: ['広場'],
        area: '約1000m<sup>2</sup>',
        },);
        flyToRig(
            { position: [-40, 67, -100], lookAt: [-34, 3, -39]},
            { ms: 1500, camera, controls },
        );
    };
};