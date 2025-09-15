import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
    server: {
        headers: {
            'Cross-Origin-Opener-Policy': 'same-origin',
            'Cross-Origin-Embedder-Policy': 'require-corp'
        },
        host: true,
        port: 5173,
        allowedHosts: [
            '.loca.lt',
            '.ngrok-free.app'
        ], // localtunnelのURLを許可
    }
});