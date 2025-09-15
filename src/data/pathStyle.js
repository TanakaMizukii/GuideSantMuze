// 経路の描画プリセット（Line or Tube）
export const pathStyle = {
    mode: 'tube', // 'line' | 'tube'
    line: {
        material: { linewidth: 2, transparent: true, opacity: 0.9 } // LineBasicMaterial想定（WebGL1はlinewidth無視）
    },
    tube: {
        radius: 0.12, tubularSegments: 160, radialSegments: 8, closed: false,
        material: { transparent: true, opacity: 0.95 } // MeshBasic/Phong/Standard等、実装側で選択
    },
    elevationOffset: 0.03 // 床から少し浮かせてZファイティング防止
};
