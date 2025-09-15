// 複数階の高さ＆NavMeshファイル。NavMeshは単一GLBでもOK
export const floors = [
    { id: '1F', name: '1階', elevation: 0.0, navmesh: { src: '/navmesh/building.glb', zoneName: 'scene' } },
    { id: '2F', name: '2階', elevation: 3.5, navmesh: { src: '/navmesh/building.glb', zoneName: 'scene' } }
];

// 階段/スロープ/エレベータ等の連結（経路方針で使う）
export const connectors = [
    {
        id: 'stair-1F-2F-a',
        type: 'stair',              // 'stair' | 'ramp' | 'elevator'
        fromFloorId: '1F',
        toFloorId: '2F',
        endpoints: {                // NavMesh上にクランプできる近傍座標
            from: [4.2, 0.05, -1.8],
            to:   [4.3, 3.55, -1.6]
        },
        accessible: false,
        widthMeters: 1.2
    }
];
