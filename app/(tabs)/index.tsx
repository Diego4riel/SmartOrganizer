import { ThemedText } from '@/components/themed-text';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';


export default function HomeScreen() {
  return (
    <LinearGradient
      colors={['#294cfbff', '#04c4ffff']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={styles.safearea}>
        <ThemedText type='title' style={{ textAlign: 'center', width: '100%', color: 'white' }}>
          Hola, Bienvenido a SmartOrganizer!
        </ThemedText>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safearea: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 120
  },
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
