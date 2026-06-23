# Documento técnico: FitPulse

## 1. Portada

**Actividad:** Actividad 5: Programación de Aplicaciones Wearables  
**Nombre de la app:** FitPulse  
**Tema:** Registro de entrenamientos de gimnasio desde una interfaz tipo smartwatch  
**Tecnologias:** React Native, Expo, JavaScript, AsyncStorage y EAS Build  

## 2. Objetivo de la aplicación

FitPulse tiene como objetivo ayudar al usuario a registrar entrenamientos de gimnasio de forma rápida y sencilla desde una pantalla simulada de reloj inteligente. La app permite iniciar una sesión, agregar ejercicios, guardar series y repeticiones, consultar entrenamientos anteriores y visualizar estadísticas básicas del progreso.

## 3. Descripcion general

La aplicación fue desarrollada con React Native y Expo. Su interfaz simula una pantalla wearable con fondo oscuro, tarjetas redondeadas, botones grandes, iconos de gimnasio, animaciones suaves y colores asociados al fitness. Los datos se guardan localmente con AsyncStorage, por lo que el historial permanece disponible en el dispositivo aunque se cierre la aplicación.

## 4. Requisitos técnicos aplicados

- React Native como framework principal.
- Expo para ejecutar y compilar el proyecto.
- JavaScript para la lógica de la aplicación.
- AsyncStorage para almacenamiento local persistente.
- Interfaz responsive adaptada a pantalla pequena.
- Codigo comentado en las funciones principales.
- Manejo de errores visible mediante mensajes en pantalla.
- Animaciones con `Animated` para entrada de pantallas, pulso y aro en movimiento.
- Diseno moderno con gradiente, tarjetas, iconos, sombras y botones grandes.

## 5. Funcionalidades implementadas

### Pantalla principal

Muestra el nombre de la app FitPulse, una frase motivacional, el total de entrenamientos guardados y tres accesos principales: iniciar entrenamiento, historial y estadísticas.

### Iniciar entrenamiento

La función `iniciarEntrenamiento()` crea una sesión nueva, marca el entrenamiento como activo, limpia el formulario y cambia a la pantalla de registro.

### Agregar ejercicio

La función `agregarEjercicio()` permite capturar nombre del ejercicio, número de series y número de repeticiones. Antes de agregarlo, valida que los campos sean correctos.

### Guardar entrenamiento

La función `guardarEntrenamiento()` guarda la fecha y todos los ejercicios de la sesión en AsyncStorage. Si el entrenamiento no tiene ejercicios, muestra un mensaje de error.

### Ver historial

La función `mostrarHistorial()` carga los datos guardados y muestra cada entrenamiento con fecha, ejercicios, series y repeticiones.

### Ver estadísticas

La función `mostrarEstadisticas()` abre la pantalla de métricas. Las estadísticas se calculan con `calcularEstadisticas()` y muestran total de entrenamientos, total de ejercicios, promedio de repeticiones y total de series realizadas. También incluye una barra visual de carga reciente.

## 6. Manejo de errores y validaciones

La app muestra mensajes visibles cuando ocurre alguno de los siguientes casos:

- Si el nombre del ejercicio está vacío: "Debes ingresar el nombre del ejercicio."
- Si las series son cero, negativas o están vacías: "El número de series debe ser mayor a cero."
- Si las repeticiones son cero, negativas o están vacías: "Las repeticiones deben ser mayores a cero."
- Si se intenta guardar sin ejercicios: "Agrega al menos un ejercicio antes de guardar."
- Si ocurre un error al guardar en AsyncStorage: "No se pudo guardar el entrenamiento."
- Si ocurre un error al cargar historial: "No se pudo cargar el historial."

## 7. Explicacion de metodos principales

`iniciarEntrenamiento()`  
Prepara una nueva sesión de entrenamiento. Cambia el estado `entrenamientoActivo` a verdadero, limpia la lista de ejercicios y abre la vista de entrenamiento.

`agregarEjercicio()`  
Lee los campos del formulario, convierte series y repeticiones a número, valida los datos y agrega un objeto con `id`, `nombre`, `series` y `repeticiones` a la lista temporal de ejercicios.

`guardarEntrenamiento()`  
Verifica que exista al menos un ejercicio. Despues crea un registro con `id`, `fecha` y `ejercicios`, lo guarda en AsyncStorage con `JSON.stringify()` y actualiza el historial de la app.

`mostrarHistorial()`  
Ejecuta la carga del historial local y cambia a la pantalla de historial.

`mostrarEstadisticas()`  
Cambia a la pantalla de estadísticas, donde se muestran los cálculos del progreso.

`cargarHistorial()`  
Lee la clave `@fitpulse_entrenamientos` desde AsyncStorage, convierte el texto JSON a arreglo y actualiza el estado `historial`.

`calcularEstadisticas()`  
Recorre todos los entrenamientos guardados para obtener total de entrenamientos, total de ejercicios, total de series y promedio de repeticiones.

## 8. Instrucciones de instalacion

Abrir una terminal dentro de la carpeta del proyecto y ejecutar:

```bash
npm install
npx expo install --fix
```

## 9. Comandos para ejecutar la app

```bash
npm start
```

Al ejecutar `npm start`, Expo muestra opciones interactivas:

- `a`: abrir en Android.
- `w`: abrir en Web.
- `r`: recargar la aplicacion.
- Codigo QR: abrir en un celular con Expo Go.

Para Android directamente:

```bash
npm run android
```

Para Web directamente:

```bash
npm run web
```

Para probar en un celular con Expo Go:

```bash
npm run start:tunnel
```

## 10. Comandos para generar APK

Este proyecto incluye `eas.json` con el perfil `preview` configurado para generar APK:

```bash
npm install
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build -p android --profile preview
```

Cuando EAS Build termine, se mostrara un enlace para descargar el archivo `.apk`.

## 11. Evidencias o capturas recomendadas

1. Pantalla principal con nombre FitPulse y botones principales.
2. Pantalla de entrenamiento activo.
3. Validacion al intentar agregar ejercicio sin nombre.
4. Validacion al ingresar series invalidas.
5. Validación al ingresar repeticiones inválidas.
6. Ejercicio agregado, por ejemplo: Press banca, 4 series, 10 repeticiones.
7. Mensaje o vista posterior a guardar entrenamiento.
8. Historial mostrando fecha, ejercicios, series y repeticiones.
9. Pantalla de estadísticas con totales y barra visual.
10. Terminal o panel de EAS Build mostrando la generacion del APK.

## 12. Conclusion

FitPulse cumple con los requisitos de una aplicación wearable sencilla y funcional. Usa React Native con Expo, almacenamiento local mediante AsyncStorage, validaciones visibles, animaciones y una interfaz moderna adaptada a pantallas pequeñas. La app permite registrar entrenamientos, conservar historial y consultar estadísticas básicas para observar el progreso del usuario.
