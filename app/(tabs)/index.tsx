import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import ParallaxScrollView from '@/components/parallax-scroll-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function HomeScreen() {
  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#2d2d2dff', dark: '#1D3D47' }}
      headerImage={
        <Image
          source={require('@/assets/images/partial-react-logo.png')}
          style={styles.reactLogo}
        />
      }>
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">Hola mundo</ThemedText>
      </ThemedView>
      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Esto es un subtítulo</ThemedText>
      </ThemedView>
      <ThemedView style={styles.stepContainer}>
        <ThemedText>{`Aquí puedes colocar texto`}</ThemedText>
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: 'row', // dirección de los elementos en fila
    alignItems: 'center', // alinear elementos al centro vertical
    gap: 8, // espacio entre elementos
  },
  stepContainer: {
    gap: 8, // espacio entre elementos
    marginBottom: 8, // margen inferior
  },
  reactLogo: {
    height: 178, // alto
    width: 290,  // ancho
    bottom: 0,   // posición inferior
    left: 0,     // posición izquierda
    position: 'absolute', // posición absoluta
  },
});
