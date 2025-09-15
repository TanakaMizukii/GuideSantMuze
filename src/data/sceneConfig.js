// 3DGSとThree.jsの整合＆初期カメラ
export const sceneConfig = {
    id: 'campus-a',
    unit: 'meter',
    splat: {
        src: '/models/campusA.ksplat', // .ksplat/.splat/.ply いずれでもOK
        format: 'ksplat',
        scale: [1, 1, 1],
        rotationQ: [0, 0, 0, 1],   // [x,y,z,w]（必要なら修正）
        translation: [0, 0, 0],
        alphaRemovalThreshold: 5
    },
    cameraDefaults: {
        fov: 65,
        position: [-6, 3, 8],
        lookAt: [0, 2.5, 0],
        up: [0, 1, 0]
    },
    viewer: {
        // GS3D Viewerへ渡す想定のフラグ（必要に応じて拾う）
        selfDrivenMode: false,
        useBuiltInControls: true,
        performance: { gpuAcceleratedSort: true, enableSIMDInSort: true, sharedMemoryForWorkers: true }
    },
    paths: { assetsRoot: '/assets', modelsRoot: '/models', navmeshRoot: '/navmesh' }
};
