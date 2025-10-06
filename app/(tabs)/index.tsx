import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

/* Pantalla principal */
export default function HomeScreen() {
  const [selectedDay, setSelectedDay] = useState('Lu');
  const [selectedSection, setSelectedSection] = useState('todo');
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={['#3b6cff', '#7a5cff']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView
        style={[
          styles.safe,
          {
            paddingTop: insets.top,
          },
        ]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: insets.bottom + 90,
          }}
        >
          {/* HEADER */}
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <Ionicons name="stats-chart" size={30} color="#fff" />
              <Text style={styles.hoy}>Hoy</Text>
              <Ionicons name="calendar-outline" size={30} color="#fff" />
            </View>
            <Text style={styles.date}>17 de septiembre</Text>
            <Text style={styles.notice}>¡Te quedan 2 tareas urgentes!</Text>

            {/* BURBUJAS */}
            <View style={styles.bubblesRow}>
              {[
                { key: 'todo', label: 'Por hacer', count: 2 },
                { key: 'progress', label: 'En curso', count: 1 },
                { key: 'done', label: 'Finalizado', count: 3 },
              ].map((item) => {
                const isActive = selectedSection === item.key;

                return (
                  <TouchableOpacity
                    key={item.key}
                    activeOpacity={0.9}
                    onPress={() => {
                      // Forzamos re-render explícito del bloque
                      requestAnimationFrame(() => setSelectedSection(item.key));
                    }}
                    style={[
                      styles.bubble,
                      {
                        backgroundColor: isActive ? '#ffffff' : 'rgba(255,255,255,0.12)',
                        borderColor: isActive ? '#ffffff' : 'rgba(255,255,255,0.45)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.bubbleNumber,
                        {
                          color: isActive ? '#3b6cff' : '#ffffff',
                        },
                      ]}
                    >
                      {item.count}
                    </Text>
                    <Text
                      style={[
                        styles.bubbleLabel,
                        {
                          color: isActive ? '#3b6cff' : '#ffffff',
                          fontWeight: isActive ? '700' : '500',
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {/* PESTAÑAS */}
            <View style={styles.tabsContainer}>
              {[
                { key: 'todo', label: 'Por hacer' },
                { key: 'progress', label: 'En curso' },
                { key: 'done', label: 'Finalizado' },
              ].map((tab) => {
                const active = tab.key === selectedSection;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.tabsItem, active && styles.tabsSelected]}
                    onPress={() => setSelectedSection(tab.key)}
                  >
                    {active ? (
                      <LinearGradient
                        colors={['#4f7dff', '#a55cff']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.tabsFill}
                      >
                        <Text style={styles.tabsTextActive}>{tab.label}</Text>
                      </LinearGradient>
                    ) : (
                      <Text style={styles.tabsText}>{tab.label}</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* DÍAS */}
            <View style={styles.daysRow}>
              {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'].map((d) => {
                const active = d === selectedDay;
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() => setSelectedDay(d)}
                    activeOpacity={0.8}
                    style={[styles.dayPill, active && styles.dayPillActive]}
                  >
                    <Text style={[styles.dayText, active && styles.dayTextActive]}>{d}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* PRIORIDADES */}
          <Animatable.View key={selectedDay} animation="fadeIn" duration={250}>
            <PriorityGroup
              title="Prioridad alta"
              barColor="#d94e46ff"
              cardBullets={[
                '• Terminar el informe para mañana.',
                '• Reunión con el equipo de desarrollo a las 15:00.',
              ]}
              chevron="up"
            />

            <PriorityGroup
              title="Prioridad media"
              barColor="#e4d071"
              cardBullets={['• Revisar avances del diseño de interfaz.', '• Actualizar documentación.']}
              chevron="down"
            />

            <PriorityGroup
              title="Prioridad baja"
              barColor="#8fd194"
              cardBullets={['• Leer artículo sobre productividad.']}
              chevron="down"
              collapsed
            />
          </Animatable.View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

/** Componente reutilizable */
type PGProps = {
  title: string;
  barColor: string;
  cardBullets: string[];
  chevron: 'up' | 'down';
  collapsed?: boolean;
};

const PriorityGroup: React.FC<PGProps> = ({ title, barColor, cardBullets, chevron, collapsed }) => {
  const [open, setOpen] = useState(!collapsed);

  return (
    <View style={styles.pgWrapper}>
      <TouchableOpacity onPress={() => setOpen((v) => !v)} activeOpacity={0.85} style={[styles.pgBar, { backgroundColor: barColor }]}>
        <Text style={styles.pgTitle}>{title}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="rgba(0,0,0,0.7)" />
      </TouchableOpacity>

      {open && (
        <View style={styles.pgCard}>
          {cardBullets.map((t, i) => (
            <Text key={i} style={styles.pgItem}>
              {t}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
};

/* Estilos */
const WHITE = '#ffffff';

const styles = StyleSheet.create({
  safe: { flex: 1 },

  /* Header */
  header: {
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 50,
  },
  hoy: { color: WHITE, fontSize: 50, fontWeight: '800' },
  date: { color: WHITE, marginTop: 4, fontSize: 15, opacity: 0.95 },
  notice: { color: WHITE, marginTop: 6, fontSize: 14, opacity: 0.9 },

  /* Burbujas */
  bubblesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '84%',
    marginTop: 18,
  },
  bubble: {
    width: 96,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  bubbleNumber: {
    color: WHITE,
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 24,
  },
  bubbleLabel: { color: WHITE, fontSize: 12, marginTop: 4, opacity: 0.95 },

  /* Tabs */
  tabsContainer: {
    flexDirection: 'row',
    marginTop: 18,
    backgroundColor: WHITE,
    borderRadius: 24,
    padding: 4,
    width: '88%',
    alignSelf: 'center',
  },
  tabsItem: {
    flex: 1,
    height: 36,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsSelected: { overflow: 'hidden' },
  tabsFill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsText: { 
    color: '#9aa1ad', 
    fontWeight: '600' 
  },
  tabsTextActive: { 
    color: WHITE, 
    fontWeight: '700' 
  },

  /* Días */
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '88%',
    alignSelf: 'center',
    marginTop: 12,
  },
  dayPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  dayPillActive: { backgroundColor: WHITE },
  dayText: { color: WHITE, fontWeight: '600' },
  dayTextActive: { color: '#3b6cff' },

  /* Priority groups */
  pgWrapper: { marginTop: 18, paddingHorizontal: 16 },
  pgBar: {
    height: 36,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  pgTitle: { fontWeight: '700', color: 'rgba(0,0,0,0.75)' },
  pgCard: {
    backgroundColor: WHITE,
    borderRadius: 16,
    padding: 14,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 14,
  },
  pgItem: {
    fontSize: 14,
    lineHeight: 20,
    color: '#2b2b2b',
    marginBottom: 6,
  },
});