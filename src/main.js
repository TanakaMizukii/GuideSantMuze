import * as THREE from 'three';
import * as GaussianSplats3D from '@mkkellogg/gaussian-splats-3d';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const scene = new THREE.Scene();
// 背景を淡色に
scene.background = new THREE.Color(0xf6f8fb);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
camera.position.set(9, 107, -124);
scene.add(camera);

const canvas = document.querySelector('#viewer canvas');
const controls = new OrbitControls(camera, canvas);

// OrbitControlsオプション（好みで調整）
controls.enabled = false;
controls.enableDamping = true;
controls.dampingFactor = 0.1;
controls.minDistance = 30;
// controls.maxDistance = 300;
// controls.minPolarAngle = THREE.MathUtils.degToRad(0); // 視線の俯角/仰角の下限
// controls.maxPolarAngle = THREE.MathUtils.degToRad(70); // 視線の上限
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
scene.add(guideLayer);
let lastGuide = null;

// 既存の renderer / camera / scene を流用して統合
const viewer = new GaussianSplats3D.Viewer({
    'rootElement': document.getElementById('viewer'),
    'threeScene': scene,                // 既存の scene と合成
    'camera': camera,
    useBuiltInControls: true,   // ← コントロール競合回避
});

// これが正しい読み込み API
await viewer.addSplatScene('/models/santomyuze.compressed.SH0.ply', {
    showLoadingUI: true,          // 内蔵ローディングUIはON（自作UIを使うならOFF）
    progressiveLoad: true,        // 必要ならプログレッシブ表示
    rotation: [1, 0, -0.35, 0]        // ← X軸に180°
})
.then(() => {
    viewer.start();
});

const root = document.getElementById('viewer');
const applyCameraAspect = () => {
    const w = root.clientWidth || 1;
    const h = root.clientHeight || 1;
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

// カメラを目的地へ（超簡易版）
export function moveCameraTo([x,y,z]){
    const t = 18; // ステップ数（簡易イージング）
    const sx=camera.position.x, sy=camera.position.y, sz=camera.position.z;
    let i=0;
    const id = setInterval(()=>{
        i++;
        const k = i/t;
        camera.position.set(
        sx + (x - sx)*k,
        sy + (y - sy)*k,
        sz + (z - sz)*k
        );
        if(i>=t) clearInterval(id);
    }, 15);
}

// ガイド用ボックスの作成
export function makeGuideCube(boxSize, boxPos, boxRotate) {
    clearGuide();
    const [w, h, d] = boxSize;
    const [ax, ay, az] = boxPos;
    const [dx, dy, dz ] = boxRotate;
    const geometry = new THREE.BoxGeometry(w, h, d);
    const material = new THREE.MeshStandardMaterial({
        color: 0xffffff * Math.random(),
        opacity: 0.25,
        transparent: true,
        side: THREE.DoubleSide,
        // depthWrite: false,   // 中身を透けさせるため深度バッファをオフに
    });
    const roomBox = new THREE.Mesh(geometry, material);
    roomBox.position.set(ax, ay, az);
    roomBox.rotation.x = dx * (Math.PI / 180);
    roomBox.rotation.y = dy * (Math.PI / 180);
    roomBox.rotation.z = dz * (Math.PI / 180);
    roomBox.renderOrder = 100;
    scene.add(roomBox);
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
}