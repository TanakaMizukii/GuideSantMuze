// three-pathfinding 側の使い分け（NavMesh差し替え or 経路候補のフィルタに利用）
export const routing = {
    profiles: [
        { id: 'default',    name: '通常ルート' },
        { id: 'accessible', name: 'バリアフリー', avoidConnectors: ['stair'], preferConnectors: ['ramp', 'elevator'] }
    ],
    defaultProfileId: 'default',
    smoothing: { enabled: true, samples: 200 } // CatmullRomCurve3のポイント密度など
};
