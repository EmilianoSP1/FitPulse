# FitPulse

FitPulse es una app sencilla para wearables creada con React Native y Expo. Permite iniciar un entrenamiento de gimnasio, agregar ejercicios con series y repeticiones, guardar la sesión en AsyncStorage, consultar historial y revisar estadísticas.

## Requisitos

- Node.js 20.19.x o superior recomendado para Expo SDK 54
- Expo CLI por medio de `npx`
- Cuenta de Expo para generar APK con EAS Build
- Android Studio o Expo Go si se quiere probar en emulador o celular

## Instalar dependencias

```bash
npm install
npx expo install --fix
```

## Ejecutar con Expo

```bash
npm start
```

Al ejecutar `npm start`, Expo muestra un menu interactivo. Las opciones mas importantes son:

- Presiona `a` para abrir en Android.
- Presiona `w` para abrir en Web.
- Presiona `r` para recargar.
- Escanea el codigo QR con Expo Go si quieres verlo en celular.
- Para telefono se recomienda `npm run start:phone`, que usa tunnel y limpia cache.

Tambien puedes abrir una plataforma directamente:

```bash
npm run android
npm run web
```

Si el QR no conecta en la misma red, usa:

```bash
npm run start:tunnel
```

Si Expo se queda con cache anterior, usa:

```bash
npm run start:clear
```

## Generar APK

Expo recomienda usar EAS Build para generar APK. Este proyecto ya incluye el perfil `preview` en `eas.json` con `android.buildType` en `apk`.

```bash
npm install
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build -p android --profile preview
```

Al terminar, EAS entregara un enlace para descargar el archivo `.apk`. Para instalarlo en un emulador:

```bash
npx eas-cli build:run -p android --latest
```

## Funciones principales

- `iniciarEntrenamiento()`: inicia una sesión nueva, limpia ejercicios anteriores y marca el entrenamiento como activo.
- `agregarEjercicio()`: valida nombre, series y repeticiones; si todo es correcto agrega el ejercicio a la sesión.
- `guardarEntrenamiento()`: guarda fecha y lista de ejercicios en AsyncStorage; muestra error si no hay ejercicios o falla el guardado.
- `mostrarHistorial()`: carga datos locales y navega a la vista de historial.
- `mostrarEstadisticas()`: abre la pantalla de métricas calculadas.
- `cargarHistorial()`: lee AsyncStorage al iniciar la app y cuando se consulta historial.
- `calcularEstadisticas()`: calcula total de entrenamientos, total de ejercicios, promedio de repeticiones y total de series.

## Evidencias recomendadas

1. Pantalla principal de FitPulse.
2. Entrenamiento activo sin ejercicios.
3. Validacion de nombre vacio.
4. Validación de series o repeticiones inválidas.
5. Ejercicio agregado correctamente.
6. Historial con al menos un entrenamiento guardado.
7. Pantalla de estadísticas con barra visual.
8. Consola o pagina de EAS Build mostrando el APK generado.

## Flujo actualizado de rutinas

1. En la pantalla principal pulsa `Crear entrenamiento`.
2. Agrega los ejercicios de la rutina del dia actual.
3. Pulsa `Guardar rutina de [dia]`.
4. Regresa al inicio y pulsa `Iniciar entrenamiento`.
5. La app detecta automaticamente el dia actual y carga la rutina guardada para ese dia.
6. Al finalizar, pulsa `Finalizar y guardar` para mandar la sesion al historial.
