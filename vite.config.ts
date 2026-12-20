import { defineConfig, type Plugin } from 'vite';

function adsenseFiles(): Plugin {
  let client = '';
  return {
    name: 'adsense-files',
    apply: 'build',
    configResolved({ env }) {
      const id = env.VITE_ADSENSE_CLIENT?.trim();
      if (env.VITE_AD_PREVIEW !== 'true' && /^ca-pub-\d{16}$/.test(id ?? '')) {
        client = id;
      }
    },
    transformIndexHtml() {
      if (!client) return;
      return [
        {
          tag: 'meta',
          attrs: { name: 'google-adsense-account', content: client },
          injectTo: 'head',
        },
      ];
    },
    generateBundle() {
      if (!client) return;
      this.emitFile({
        type: 'asset',
        fileName: 'ads.txt',
        source: `google.com, ${client.slice(3)}, DIRECT, f08c47fec0942fa0\n`,
      });
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [adsenseFiles()],
  build: {
    outDir: 'out',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
});
