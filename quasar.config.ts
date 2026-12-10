// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file

import { defineConfig } from '#q-app/wrappers';

export default defineConfig((/* ctx */) => {
  return {
    boot: [],

    css: ['app.scss'],

    extras: ['roboto-font', 'material-icons'],

    build: {
      target: {
        browser: 'baseline-widely-available',
        node: 'node22',
      },

      typescript: {
        strict: true,
        vueShim: true,
      },

      vueRouterMode: 'hash',
      publicPath: './',
      polyfillModulePreload: true,

      extendViteConf(viteConf) {
        viteConf.base = './';
      },

      vitePlugins: [
        [
          'vite-plugin-checker',
          {
            vueTsc: true,
          },
          { server: false },
        ],
        {
          name: 'gamealia-relative-icons',
          transformIndexHtml(html: string) {
            return html
              .replace(/href=(["']?)\/icons\//g, 'href=$1./icons/')
              .replace(/href=(["']?)\/LogoMine\.ico/g, 'href=$1./LogoMine.ico');
          },
        },
      ],
    },

    devServer: {
      open: true,
    },

    framework: {
      config: {},
      plugins: [],
    },

    animations: [],

    ssr: {
      prodPort: 3000,
      middlewares: ['render'],
      pwa: false,
    },

    pwa: {
      workboxMode: 'GenerateSW',
    },

    cordova: {},

    capacitor: {
      hideSplashscreen: true,
    },

    electron: {
      preloadScripts: ['electron-preload'],
      inspectPort: 5858,
      bundler: 'packager',
      packager: {},
      builder: {
        appId: 'minerushgame',
      },
    },

    bex: {
      extraScripts: [],
    },
  };
});
