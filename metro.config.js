const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Windows can run out of file handles ("EMFILE") while Metro reads many cache files at once. That is temporary,
// so wait and try again instead of failing the bundle.
for (const store of config.cacheStores) {
  for (const method of ['get', 'set']) {
    const original = store[method].bind(store);
    store[method] = async (...args) => {
      for (let attempt = 1; ; attempt += 1) {
        try {
          return await original(...args);
        } catch (error) {
          if (error.code !== 'EMFILE' || attempt >= 20) throw error;
          await new Promise((resolve) => setTimeout(resolve, attempt * 50));
        }
      }
    };
  }
}

module.exports = withNativeWind(config, { input: './src/global.css' });
