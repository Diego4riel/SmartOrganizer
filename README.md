<!-- Banner -->
<div align="center">
  <img src="assets/images/SmartOrganizerLogo_Readme.png" alt="SmartOrganizer Banner" width="70%"/>
  
  <h1>SmartOrganizer</h1>
  
  <p>App móvil que optimiza tu tiempo productivo con una organización inteligente</p>

  ![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
  ![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white)
  ![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
  ![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
  
</div>

---

## Tabla de Contenidos
- [Sobre el Proyecto](#sobre-el-proyecto)
- [Funcionalidades](#funcionalidades)
- [Stack Tecnológico](#stack-tecnolgico)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Instalación](#instalacin)
- [Capturas de Pantalla](#capturas-de-pantalla)
- [Autores](#autores)

---

## Sobre el Proyecto

> Una deficiente gestión del tiempo y la dificultad para establecer prioridades en las tareas es una situación común que afecta tanto a profesionales como a estudiantes, llevándolos a tener agotamiento mental, estrés, sucesivamente una acumulación de tareas y lo que en muchos casos conlleva la procrastinación.
>
> Bajo este contexto, se hace evidente la necesidad de una herramienta que vaya más allá de las típicas planificaciones en formato de lista de tareas, por lo que, con un instrumento flexible y adaptativo, que respalde la toma de decisiones en la organización diaria y según prioridad, se podría lograr un aumento en la productividad de la persona.
>
> Para abordar esta necesidad, se desarrolla **SmartOrganizer**, una herramienta digital móvil diseñada no sólo para registrar tareas, sino también para impulsar la productividad del usuario mediante inteligencia artificial. Esta tecnología permitirá identificar sus fortalezas y organizar las actividades de forma más eficiente, ofreciendo una experiencia de gestión personalizada y práctica.

**Objetivo:** Reducir el estrés por mala gestión del tiempo mediante sugerencias inteligentes personalizadas

---

## Funcionalidades

- Sugerencia automática de la siguiente tarea según prioridad inteligente
- Visualización de tareas en calendario
- Notificaciones inteligentes
- Dashboard con métricas de productividad

---

## Stack Tecnológico

| Categoría | Tecnología |
|-----------|-----------|
| Framework | React Native + Expo |
| Lenguaje | TypeScript |
| Backend/DB | Firebase |
| Navegación | Expo Router |
| Estado | Context API |
| Notificaciones | Expo Notifications |

---

## Estructura del Proyecto

SmartOrganizer/
├── app/              # Rutas y pantallas principales (Expo Router)
├── assets/           # Imágenes, íconos, sonidos
├── components/       # Componentes reutilizables
├── constants/        # Colores, textos, configuraciones
├── contexts/         # Context API (estado global)
├── hooks/            # Custom hooks
├── scripts/          # Scripts de utilidad
├── src/              # Lógica de negocio / servicios
└── utils/            # Funciones helper

---

## Instalación

### Prerrequisitos
- Node.js >= 18
- Expo CLI

### Pasos

```bash
# 1. Clonar el repositorio
git clone https://github.com/Diego4riel/SmartOrganizer.git

# 2. Instalar dependencias
cd SmartOrganizer
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# → Completar con tus credenciales de Firebase

# 4. Iniciar el proyecto
npx expo start
```

---

## Capturas de Pantalla

<div align="center">

| Pantalla 1 | Pantalla 2 | Pantalla 3 |
|-----------|-----------|-----------|
| <img src="assets/screenshots/screen1.png" width="200"/> | <img src="assets/screenshots/screen2.png" width="200"/> | <img src="assets/screenshots/screen3.png" width="200"/> |
| Creación de tareas | Módulo de calendario | Pantalla de recomendaciones |

</div>

---

## Autores

<div align="center">

| [Diego4riel](https://github.com/Diego4riel) | [ErikondaG](https://github.com/ErikondaG) |
|---|---|
| [![Diego](https://github.com/Diego4riel.png?size=80)](https://github.com/Diego4riel) | [![Erikonda](https://github.com/ErikondaG.png?size=80)](https://github.com/ErikondaG) |
| Desarrollador | Desarrollador |

[LinkedIn](https://linkedin.com/in/TU-USUARIO) · 📧 tu@email.com

</div>

---

## Licencia

Este proyecto está bajo la licencia MIT. Ver [LICENSE](LICENSE) para más detalles.

---

<div align="center">
  Desarrollado como proyecto de Tesis — 2025 · Universidad Bernardo O'Higgins
</div>
