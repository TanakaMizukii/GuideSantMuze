// ガイド用の制御点（CatmullRomCurve3に流し込む）
export const cameraTour = {
    id: 'tour-main',
    name: 'メイン見学ルート',
    closed: false,  // ループしない
    stops: [
        { id: 'gate',   at: [-8, 3,  9], lookAt: [0, 2.5, 0], dwellSec: 2 },
        { id: 'lobby',  at: [-2, 2,  3], lookAt: [1, 2,   0] },
        { id: 'stair1', at: [ 3.5, 2, -1], lookAt: [4.2, 2.5, -1.5] },
        { id: 'hall2f', at: [ 1, 5.2, -2], lookAt: [0.5, 4,  -2] }
    ]
};
