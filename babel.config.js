module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Asegúrate de que este plugin sea el último de la lista
      'react-native-reanimated/plugin',
    ],
  };
};