import { StatusBar } from "expo-status-bar";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

const STORAGE_KEY = "@fitpulse_entrenamientos";
const ROUTINES_KEY = "@fitpulse_rutinas";
const dayNames = [
  { key: "domingo", label: "Domingo" },
  { key: "lunes", label: "Lunes" },
  { key: "martes", label: "Martes" },
  { key: "miercoles", label: "Miercoles" },
  { key: "jueves", label: "Jueves" },
  { key: "viernes", label: "Viernes" },
  { key: "sabado", label: "Sabado" }
];
const motivationalPhrases = [
  "Un set mas cerca de tu mejor version.",
  "Ritmo constante. Progreso real.",
  "Registra, mejora, repite."
];

const emptyForm = {
  nombre: "",
  series: "",
  repeticiones: ""
};

const REST_SECONDS = 30;
const USE_NATIVE_DRIVER = Platform.OS !== "web";
const emptyProgress = {
  ejercicioIndex: 0,
  serieActual: 1,
  seriesCompletadas: 0,
  estado: "listo",
  descanso: 0,
  terminado: false
};

export default function App() {
  const [screen, setScreen] = useState("inicio");
  const [entrenamientoActivo, setEntrenamientoActivo] = useState(false);
  const [ejercicios, setEjercicios] = useState([]);
  const [modoEntrenamiento, setModoEntrenamiento] = useState("crear");
  const [rutinas, setRutinas] = useState({});
  const [rutinaActiva, setRutinaActiva] = useState(null);
  const [diaRutina, setDiaRutina] = useState(obtenerDiaActual().key);
  const [nombreRutina, setNombreRutina] = useState("");
  const [progresoSesion, setProgresoSesion] = useState(emptyProgress);
  const [form, setForm] = useState(emptyForm);
  const [historial, setHistorial] = useState([]);
  const [mensaje, setMensaje] = useState("");
  const [frase] = useState(
    motivationalPhrases[Math.floor(Math.random() * motivationalPhrases.length)]
  );

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ringAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    cargarHistorial();
    cargarRutinas();
  }, []);

  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER
    }).start();
  }, [screen, fadeAnim]);

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER
        })
      ])
    );

    const spin = Animated.loop(
      Animated.timing(ringAnim, {
        toValue: 1,
        duration: 5200,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER
      })
    );

    pulse.start();
    spin.start();

    return () => {
      pulse.stop();
      spin.stop();
    };
  }, [pulseAnim, ringAnim]);

  useEffect(() => {
    if (
      modoEntrenamiento !== "activo" ||
      progresoSesion.estado !== "descanso" ||
      progresoSesion.descanso <= 0
    ) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setProgresoSesion((actual) => ({
        ...actual,
        descanso: Math.max(0, actual.descanso - 1)
      }));
    }, 1000);

    return () => clearTimeout(timer);
  }, [modoEntrenamiento, progresoSesion.estado, progresoSesion.descanso]);

  useEffect(() => {
    if (!mensaje) {
      return undefined;
    }

    const timer = setTimeout(() => setMensaje(""), 3200);
    return () => clearTimeout(timer);
  }, [mensaje]);

  const estadisticas = useMemo(() => calcularEstadisticas(historial), [historial]);

  // Función solicitada: inicia una nueva sesión de entrenamiento.
  function crearEntrenamiento() {
    setMensaje("");
    setModoEntrenamiento("crear");
    setRutinaActiva(null);
    setEntrenamientoActivo(false);
    setProgresoSesion(emptyProgress);
    setDiaRutina(obtenerDiaActual().key);
    setNombreRutina("");
    setEjercicios([]);
    setForm(emptyForm);
    setScreen("entrenamiento");
  }

  // Funcion solicitada: inicia automaticamente la rutina guardada para el dia actual.
  async function iniciarEntrenamiento() {
    setMensaje("");
    const hoy = obtenerDiaActual();
    const rutinasActuales = await cargarRutinas();
    const rutinaDelDia = rutinasActuales[hoy.key];

    if (!rutinaDelDia || rutinaDelDia.ejercicios.length === 0) {
      setMensaje(`No hay rutina guardada para ${hoy.label}. Crea una rutina primero.`);
      setScreen("inicio");
      return;
    }

    setModoEntrenamiento("activo");
    setRutinaActiva(rutinaDelDia);
    setEntrenamientoActivo(true);
    setProgresoSesion(emptyProgress);
    setEjercicios(
      rutinaDelDia.ejercicios.map((item) => ({
        ...item,
        id: `${Date.now()}-${item.id}`
      }))
    );
    setForm(emptyForm);
    setScreen("entrenamiento");
  }

  // Función solicitada: valida y agrega un ejercicio a la sesión activa.
  function agregarEjercicio() {
    setMensaje("");
    const nombre = form.nombre.trim();
    const series = Number(form.series);
    const repeticiones = Number(form.repeticiones);

    if (!nombre) {
      setMensaje("Debes ingresar el nombre del ejercicio.");
      return;
    }

    if (!series || series <= 0) {
      setMensaje("El número de series debe ser mayor a cero.");
      return;
    }

    if (!repeticiones || repeticiones <= 0) {
      setMensaje("Las repeticiones deben ser mayores a cero.");
      return;
    }

    setEjercicios((actuales) => [
      ...actuales,
      {
        id: Date.now().toString(),
        nombre,
        series,
        repeticiones
      }
    ]);
    setForm(emptyForm);
  }

  // Función solicitada: guarda la sesión completa en AsyncStorage.
  async function guardarEntrenamiento(seriesFinales = progresoSesion.seriesCompletadas) {
    setMensaje("");
    const seriesGuardadas = Number.isFinite(seriesFinales)
      ? seriesFinales
      : progresoSesion.seriesCompletadas;

    if (ejercicios.length === 0) {
      setMensaje("Agrega al menos un ejercicio antes de guardar.");
      return;
    }

    const nuevoEntrenamiento = {
      id: Date.now().toString(),
      dia: obtenerDiaActual().label,
      rutina: rutinaActiva?.nombre || `Rutina de ${obtenerDiaActual().label}`,
      seriesCompletadas: seriesGuardadas,
      fecha: new Date().toLocaleString("es-MX", {
        dateStyle: "medium",
        timeStyle: "short"
      }),
      ejercicios
    };

    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      const historialActual = data ? JSON.parse(data) : historial;
      const actualizado = [nuevoEntrenamiento, ...historialActual];
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(actualizado));
      setHistorial(actualizado);
      setEntrenamientoActivo(false);
      setRutinaActiva(null);
      setProgresoSesion(emptyProgress);
      setEjercicios([]);
      setForm(emptyForm);
      setMensaje("Entrenamiento guardado correctamente.");
      setScreen("historial");
    } catch (error) {
      console.warn("Error al guardar entrenamiento", error);
      setMensaje("No se pudo guardar el entrenamiento.");
    }
  }

  async function guardarRutina() {
    setMensaje("");

    if (ejercicios.length === 0) {
      setMensaje("Agrega al menos un ejercicio antes de guardar.");
      return;
    }

    const diaSeleccionado = obtenerDiaPorKey(diaRutina);
    const nombreFinal = nombreRutina.trim() || `Rutina de ${diaSeleccionado.label}`;
    const nuevaRutina = {
      id: `${diaSeleccionado.key}-${Date.now()}`,
      diaKey: diaSeleccionado.key,
      diaLabel: diaSeleccionado.label,
      nombre: nombreFinal,
      fechaCreacion: new Date().toLocaleString("es-MX", {
        dateStyle: "medium",
        timeStyle: "short"
      }),
      ejercicios
    };

    try {
      const actualizado = {
        ...rutinas,
        [diaSeleccionado.key]: nuevaRutina
      };

      await AsyncStorage.setItem(ROUTINES_KEY, JSON.stringify(actualizado));
      setRutinas(actualizado);
      setEjercicios([]);
      setProgresoSesion(emptyProgress);
      setForm(emptyForm);
      setNombreRutina("");
      setMensaje(`${nombreFinal} guardada para ${diaSeleccionado.label}.`);
      setScreen("inicio");
    } catch (error) {
      console.warn("Error al guardar rutina", error);
      setMensaje("No se pudo guardar el entrenamiento.");
    }
  }

  function iniciarSerie() {
    if (ejercicios.length === 0) {
      setMensaje("No hay ejercicios para iniciar.");
      return;
    }

    setMensaje("");
    setProgresoSesion((actual) => ({
      ...actual,
      estado: "enSerie",
      descanso: 0
    }));
  }

  async function completarSerie() {
    setMensaje("");
    const ejercicioActual = ejercicios[progresoSesion.ejercicioIndex];
    const seriesFinales = progresoSesion.seriesCompletadas + 1;
    const esUltimaSerie =
      ejercicioActual &&
      progresoSesion.serieActual >= ejercicioActual.series &&
      progresoSesion.ejercicioIndex >= ejercicios.length - 1;

    if (esUltimaSerie) {
      setProgresoSesion((actual) => ({
        ...actual,
        estado: "terminado",
        descanso: 0,
        seriesCompletadas: seriesFinales,
        terminado: true
      }));
      await guardarEntrenamiento(seriesFinales);
      return;
    }

    setProgresoSesion((actual) => ({
      ...actual,
      estado: "descanso",
      descanso: REST_SECONDS,
      seriesCompletadas: seriesFinales
    }));
  }

  function avanzarSerie() {
    setMensaje("");
    setProgresoSesion((actual) => {
      const ejercicioActual = ejercicios[actual.ejercicioIndex];
      const quedanSeries = ejercicioActual && actual.serieActual < ejercicioActual.series;
      const quedanEjercicios = actual.ejercicioIndex < ejercicios.length - 1;

      if (quedanSeries) {
        return {
          ...actual,
          serieActual: actual.serieActual + 1,
          estado: "listo",
          descanso: 0
        };
      }

      if (quedanEjercicios) {
        return {
          ...actual,
          ejercicioIndex: actual.ejercicioIndex + 1,
          serieActual: 1,
          estado: "listo",
          descanso: 0
        };
      }

      setEntrenamientoActivo(false);
      setMensaje("Rutina terminada. Guarda el entrenamiento en el historial.");
      return {
        ...actual,
        estado: "terminado",
        descanso: 0,
        terminado: true
      };
    });
  }

  function saltarDescanso() {
    avanzarSerie();
  }

  // Funcion solicitada: carga y muestra entrenamientos guardados.
  async function mostrarHistorial() {
    await cargarHistorial();
    setMensaje("");
    setScreen("historial");
  }

  // Funcion solicitada: muestra metricas calculadas del historial.
  async function mostrarEstadisticas() {
    await cargarHistorial();
    setMensaje("");
    setScreen("estadisticas");
  }

  async function cargarHistorial() {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      setHistorial(data ? JSON.parse(data) : []);
    } catch (error) {
      console.warn("Error al cargar historial", error);
      setMensaje("No se pudo cargar el historial.");
    }
  }

  async function cargarRutinas() {
    try {
      const data = await AsyncStorage.getItem(ROUTINES_KEY);
      const rutinasGuardadas = data ? JSON.parse(data) : {};
      setRutinas(rutinasGuardadas);
      return rutinasGuardadas;
    } catch (error) {
      console.warn("Error al cargar rutinas", error);
      setMensaje("No se pudo cargar el historial.");
      return {};
    }
  }

  function confirmarLimpiarHistorial() {
    Alert.alert(
      "Limpiar historial",
      "Esta acción elimina los registros guardados en este dispositivo.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem(STORAGE_KEY);
              setHistorial([]);
              setMensaje("Historial eliminado.");
            } catch (error) {
              console.warn("Error al eliminar historial", error);
              setMensaje("No se pudo cargar el historial.");
            }
          }
        }
      ]
    );
  }

  const ringRotation = ringAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"]
  });

  return (
    <LinearGradient colors={["#07111F", "#0B1F2E", "#101727"]} style={styles.app}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboard}
        >
          <View style={styles.phoneStage}>
            <Animated.View
              style={[
                styles.watchGlow,
                {
                  transform: [{ scale: pulseAnim }]
                }
              ]}
            />
            <View style={styles.watchCase}>
              <Animated.View
                style={[
                  styles.rotatingRing,
                  {
                    transform: [{ rotate: ringRotation }]
                  }
                ]}
              />
              <Animated.View style={[styles.watchFace, { opacity: fadeAnim }]}>
                <ScrollView
                  contentContainerStyle={styles.scrollContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {screen !== "inicio" && (
                    <Pressable
                      style={styles.backButton}
                      onPress={() => {
                        setMensaje("");
                        setScreen("inicio");
                      }}
                    >
                      <Ionicons name="chevron-back" size={18} color="#D9FFF4" />
                      <Text style={styles.backText}>Inicio</Text>
                    </Pressable>
                  )}

                  {mensaje ? <Mensaje texto={mensaje} /> : null}

                  {screen === "inicio" && (
                    <HomeScreen
                      frase={frase}
                      estadisticas={estadisticas}
                      rutinas={rutinas}
                      crearEntrenamiento={crearEntrenamiento}
                      iniciarEntrenamiento={iniciarEntrenamiento}
                      mostrarHistorial={mostrarHistorial}
                      mostrarEstadisticas={mostrarEstadisticas}
                    />
                  )}

                  {screen === "entrenamiento" && (
                    <WorkoutScreen
                      modoEntrenamiento={modoEntrenamiento}
                      entrenamientoActivo={entrenamientoActivo}
                      rutinaActiva={rutinaActiva}
                      diaRutina={diaRutina}
                      setDiaRutina={setDiaRutina}
                      nombreRutina={nombreRutina}
                      setNombreRutina={setNombreRutina}
                      rutinas={rutinas}
                      progresoSesion={progresoSesion}
                      ejercicios={ejercicios}
                      form={form}
                      setForm={setForm}
                      agregarEjercicio={agregarEjercicio}
                      guardarRutina={guardarRutina}
                      guardarEntrenamiento={guardarEntrenamiento}
                      iniciarSerie={iniciarSerie}
                      completarSerie={completarSerie}
                      avanzarSerie={avanzarSerie}
                      saltarDescanso={saltarDescanso}
                    />
                  )}

                  {screen === "historial" && (
                    <HistoryScreen
                      historial={historial}
                      crearEntrenamiento={crearEntrenamiento}
                      limpiarHistorial={confirmarLimpiarHistorial}
                    />
                  )}

                  {screen === "estadisticas" && (
                    <StatsScreen estadisticas={estadisticas} historial={historial} />
                  )}
                </ScrollView>
              </Animated.View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function HomeScreen({
  frase,
  estadisticas,
  rutinas,
  crearEntrenamiento,
  iniciarEntrenamiento,
  mostrarHistorial,
  mostrarEstadisticas
}) {
  const hoy = obtenerDiaActual();
  const tieneRutinaHoy = Boolean(rutinas[hoy.key]?.ejercicios?.length);

  return (
    <View style={styles.screenBlock}>
      <View style={styles.brandRow}>
        <LinearGradient colors={["#16F4B9", "#2E8CFF"]} style={styles.brandIcon}>
          <MaterialCommunityIcons name="heart-pulse" size={28} color="#06111F" />
        </LinearGradient>
        <View>
          <Text style={styles.kicker}>Wearable fitness</Text>
          <Text style={styles.title}>FitPulse</Text>
        </View>
      </View>

      <View style={styles.heroCard}>
        <Text style={styles.heroNumber}>{estadisticas.totalEntrenamientos}</Text>
        <Text style={styles.heroLabel}>entrenamientos guardados</Text>
        <Text style={styles.todayLabel}>
          Hoy: {hoy.label} - {tieneRutinaHoy ? "rutina lista" : "sin rutina guardada"}
        </Text>
        <Text style={styles.motivation}>{frase}</Text>
      </View>

      <PrimaryButton
        icon="create-outline"
        label="Crear entrenamiento"
        onPress={crearEntrenamiento}
      />
      <PrimaryButton
        icon="play-circle"
        label="Iniciar entrenamiento"
        onPress={iniciarEntrenamiento}
      />
      <ActionGrid>
        <MiniButton
          icon="time-outline"
          label="Historial"
          color="#6DEEC7"
          onPress={mostrarHistorial}
        />
        <MiniButton
          icon="bar-chart-outline"
          label="Estadísticas"
          color="#F7B84B"
          onPress={mostrarEstadisticas}
        />
      </ActionGrid>
    </View>
  );
}

function WorkoutScreen({
  modoEntrenamiento,
  entrenamientoActivo,
  rutinaActiva,
  diaRutina,
  setDiaRutina,
  nombreRutina,
  setNombreRutina,
  rutinas,
  progresoSesion,
  ejercicios,
  form,
  setForm,
  agregarEjercicio,
  guardarRutina,
  guardarEntrenamiento,
  iniciarSerie,
  completarSerie,
  avanzarSerie,
  saltarDescanso
}) {
  const estaCreando = modoEntrenamiento === "crear";
  const hoy = obtenerDiaActual();
  const diaSeleccionado = obtenerDiaPorKey(diaRutina);
  const ejercicioActual = ejercicios[progresoSesion.ejercicioIndex];
  const totalSeries = ejercicios.reduce((total, item) => total + item.series, 0);
  const progresoPorcentaje =
    totalSeries === 0 ? "0%" : `${Math.min(100, (progresoSesion.seriesCompletadas / totalSeries) * 100)}%`;

  return (
    <View style={styles.screenBlock}>
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.kicker}>
            {estaCreando ? `Rutina para ${diaSeleccionado.label}` : rutinaActiva?.nombre || `Rutina de ${hoy.label}`}
          </Text>
          <Text style={styles.sectionTitle}>
            {estaCreando ? "Crear rutina" : "Entrenamiento"}
          </Text>
        </View>
        <View style={styles.statusPill}>
          <View style={styles.liveDot} />
          <Text style={styles.statusText}>
            {entrenamientoActivo ? "Activo" : "Borrador"}
          </Text>
        </View>
      </View>

      {estaCreando && <View style={styles.inputCard}>
        <Text style={styles.listTitle}>Dia de la rutina</Text>
        <DaySelector diaRutina={diaRutina} setDiaRutina={setDiaRutina} rutinas={rutinas} />
        <TextInput
          placeholder="Nombre de rutina"
          placeholderTextColor="#6D7D91"
          value={nombreRutina}
          onChangeText={setNombreRutina}
          style={styles.input}
        />
        <TextInput
          placeholder="Ejercicio"
          placeholderTextColor="#6D7D91"
          value={form.nombre}
          onChangeText={(nombre) => setForm((actual) => ({ ...actual, nombre }))}
          style={styles.input}
        />
        <View style={styles.inputRow}>
          <TextInput
            placeholder="Series"
            placeholderTextColor="#6D7D91"
            keyboardType="numeric"
            value={form.series}
            onChangeText={(series) => setForm((actual) => ({ ...actual, series }))}
            style={[styles.input, styles.halfInput]}
          />
          <TextInput
            placeholder="Reps"
            placeholderTextColor="#6D7D91"
            keyboardType="numeric"
            value={form.repeticiones}
            onChangeText={(repeticiones) =>
              setForm((actual) => ({ ...actual, repeticiones }))
            }
            style={[styles.input, styles.halfInput]}
          />
        </View>
        <PrimaryButton icon="add-circle" label="Agregar ejercicio" onPress={agregarEjercicio} />
      </View>}

      <Text style={styles.listTitle}>
        {estaCreando ? "Ejercicios de la rutina" : "Rutina iniciada"}
      </Text>
      {ejercicios.length === 0 ? (
        <EmptyState icon="barbell-outline" text="Agrega tu primer ejercicio." />
      ) : (
        ejercicios.map((item) => <ExerciseRow key={item.id} item={item} />)
      )}

      {estaCreando ? (
        <PrimaryButton icon="save-outline" label={`Guardar rutina de ${diaSeleccionado.label}`} onPress={guardarRutina} />
      ) : (
        <SessionControls
          ejercicioActual={ejercicioActual}
          ejercicioNumero={progresoSesion.ejercicioIndex + 1}
          totalEjercicios={ejercicios.length}
          progresoSesion={progresoSesion}
          totalSeries={totalSeries}
          progresoPorcentaje={progresoPorcentaje}
          iniciarSerie={iniciarSerie}
          completarSerie={completarSerie}
          avanzarSerie={avanzarSerie}
          saltarDescanso={saltarDescanso}
          guardarEntrenamiento={guardarEntrenamiento}
        />
      )}
    </View>
  );
}

function SessionControls({
  ejercicioActual,
  ejercicioNumero,
  totalEjercicios,
  progresoSesion,
  totalSeries,
  progresoPorcentaje,
  iniciarSerie,
  completarSerie,
  avanzarSerie,
  saltarDescanso,
  guardarEntrenamiento
}) {
  const activePulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(activePulse, {
          toValue: 1.025,
          duration: 720,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER
        }),
        Animated.timing(activePulse, {
          toValue: 1,
          duration: 720,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER
        })
      ])
    );

    loop.start();
    return () => loop.stop();
  }, [activePulse]);

  if (!ejercicioActual) {
    return <EmptyState icon="alert-circle-outline" text="No hay rutina activa." />;
  }

  const serieTexto = `Serie ${progresoSesion.serieActual} de ${ejercicioActual.series}`;
  const repsTexto = `${ejercicioActual.repeticiones} repeticiones`;
  const descansoListo = progresoSesion.descanso === 0;

  return (
    <View style={styles.sessionCard}>
      <Animated.View style={[styles.activeExerciseCard, { transform: [{ scale: activePulse }] }]}>
        <View style={styles.activeRing}>
          <Text style={styles.activeRingNumber}>{progresoSesion.serieActual}</Text>
          <Text style={styles.activeRingLabel}>SERIE</Text>
        </View>
        <View style={styles.activeExerciseText}>
          <Text style={styles.activeLabel}>
            Ejercicio {ejercicioNumero} de {totalEjercicios}
          </Text>
          <Text style={styles.activeExerciseName}>{ejercicioActual.nombre}</Text>
          <Text style={styles.activeExerciseMeta}>
            {serieTexto} - {repsTexto}
          </Text>
        </View>
      </Animated.View>

      <View style={styles.currentTop}>
        <View>
          <Text style={styles.kicker}>Ejercicio actual</Text>
          <Text style={styles.currentExercise}>{ejercicioActual.nombre}</Text>
        </View>
        <View style={styles.seriesBadge}>
          <Text style={styles.seriesBadgeText}>{serieTexto}</Text>
        </View>
      </View>

      <Text style={styles.currentMeta}>{repsTexto}</Text>
      <View style={styles.progressTrack}>
        <LinearGradient
          colors={["#16F4B9", "#2E8CFF"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.progressFill, { width: progresoPorcentaje }]}
        />
      </View>
      <Text style={styles.progressText}>
        {progresoSesion.seriesCompletadas} de {totalSeries} series completadas
      </Text>

      {progresoSesion.estado === "listo" && (
        <PrimaryButton icon="play-circle" label={`Iniciar ${serieTexto}`} onPress={iniciarSerie} />
      )}

      {progresoSesion.estado === "enSerie" && (
        <PrimaryButton icon="checkmark-circle" label="Terminar serie" onPress={completarSerie} />
      )}

      {progresoSesion.estado === "descanso" && (
        <View style={styles.restBlock}>
          <Text style={styles.restNumber}>
            {descansoListo ? "Listo" : `${progresoSesion.descanso}s`}
          </Text>
          <Text style={styles.restText}>Descanso entre series</Text>
          <ActionGrid>
            <MiniButton
              icon="play-skip-forward"
              label="Siguiente"
              color="#16F4B9"
              onPress={avanzarSerie}
            />
            <MiniButton
              icon="flash-outline"
              label="Saltar"
              color="#F7B84B"
              onPress={saltarDescanso}
            />
          </ActionGrid>
        </View>
      )}

      {progresoSesion.estado === "terminado" && (
        <PrimaryButton icon="save-outline" label="Finalizar y guardar" onPress={guardarEntrenamiento} />
      )}
    </View>
  );
}

function DaySelector({ diaRutina, setDiaRutina, rutinas }) {
  return (
    <View style={styles.dayGrid}>
      {dayNames.map((day) => {
        const selected = diaRutina === day.key;
        const hasRoutine = Boolean(rutinas[day.key]?.ejercicios?.length);

        return (
          <Pressable
            key={day.key}
            onPress={() => setDiaRutina(day.key)}
            style={[styles.dayChip, selected && styles.dayChipSelected]}
          >
            <Text style={[styles.dayChipText, selected && styles.dayChipTextSelected]}>
              {day.label.slice(0, 3)}
            </Text>
            {hasRoutine ? <View style={styles.dayDot} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

function HistoryScreen({ historial, crearEntrenamiento, limpiarHistorial }) {
  return (
    <View style={styles.screenBlock}>
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.kicker}>Progreso local</Text>
          <Text style={styles.sectionTitle}>Historial</Text>
        </View>
        {historial.length > 0 && (
          <Pressable style={styles.iconButton} onPress={limpiarHistorial}>
            <Ionicons name="trash-outline" size={17} color="#FFB3B3" />
          </Pressable>
        )}
      </View>

      {historial.length === 0 ? (
        <View>
          <EmptyState icon="calendar-outline" text="Aún no hay entrenamientos guardados." />
          <PrimaryButton icon="create-outline" label="Crear entrenamiento" onPress={crearEntrenamiento} />
        </View>
      ) : (
        historial.map((entrenamiento) => (
          <View key={entrenamiento.id} style={styles.historyCard}>
            <View style={styles.historyTop}>
              <Ionicons name="calendar-clear-outline" size={18} color="#6DEEC7" />
              <View style={styles.historyTitleBox}>
                <Text style={styles.historyDate}>{entrenamiento.fecha}</Text>
                {entrenamiento.rutina ? (
                  <Text style={styles.historyRoutine}>{entrenamiento.rutina}</Text>
                ) : null}
              </View>
            </View>
            {entrenamiento.ejercicios.map((item) => (
              <ExerciseRow key={item.id} item={item} compact />
            ))}
          </View>
        ))
      )}
    </View>
  );
}

function StatsScreen({ estadisticas, historial }) {
  const maxSeries = Math.max(estadisticas.totalSeries, 1);
  const sesiones = historial.slice(0, 4);

  return (
    <View style={styles.screenBlock}>
      <Text style={styles.kicker}>Resumen</Text>
      <Text style={styles.sectionTitle}>Estadísticas</Text>

      <View style={styles.statsGrid}>
        <StatCard label="Entrenos" value={estadisticas.totalEntrenamientos} icon="pulse-outline" />
        <StatCard label="Ejercicios" value={estadisticas.totalEjercicios} icon="barbell-outline" />
        <StatCard label="Prom. reps" value={estadisticas.promedioRepeticiones} icon="repeat-outline" />
        <StatCard label="Series" value={estadisticas.totalSeries} icon="layers-outline" />
      </View>

      <View style={styles.chartCard}>
        <Text style={styles.listTitle}>Carga reciente</Text>
        {sesiones.length === 0 ? (
          <EmptyState icon="stats-chart-outline" text="Guarda entrenamientos para ver barras." />
        ) : (
          sesiones.map((sesion) => {
            const seriesSesion = sesion.ejercicios.reduce((total, item) => total + item.series, 0);
            const width = `${Math.max(16, (seriesSesion / maxSeries) * 100)}%`;

            return (
              <View key={sesion.id} style={styles.barItem}>
                <Text style={styles.barLabel}>{seriesSesion} series</Text>
                <View style={styles.barTrack}>
                  <LinearGradient
                    colors={["#16F4B9", "#F7B84B"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.barFill, { width }]}
                  />
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

function calcularEstadisticas(historial) {
  const totalEntrenamientos = historial.length;
  const todosEjercicios = historial.flatMap((sesion) => sesion.ejercicios);
  const totalEjercicios = todosEjercicios.length;
  const totalSeries = todosEjercicios.reduce((total, item) => total + item.series, 0);
  const totalRepeticiones = todosEjercicios.reduce(
    (total, item) => total + item.repeticiones,
    0
  );
  const promedioRepeticiones =
    totalEjercicios === 0 ? 0 : Math.round(totalRepeticiones / totalEjercicios);

  return {
    totalEntrenamientos,
    totalEjercicios,
    promedioRepeticiones,
    totalSeries
  };
}

function obtenerDiaActual() {
  return dayNames[new Date().getDay()];
}

function obtenerDiaPorKey(key) {
  return dayNames.find((day) => day.key === key) || obtenerDiaActual();
}

function Mensaje({ texto }) {
  return (
    <View style={styles.messageBox}>
      <Ionicons name="information-circle-outline" size={18} color="#06111F" />
      <Text style={styles.messageText}>{texto}</Text>
    </View>
  );
}

function PrimaryButton({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.primaryPress, pressed && styles.pressed]}>
      <LinearGradient
        colors={["#16F4B9", "#2E8CFF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.primaryButton}
      >
        <Ionicons name={icon} size={20} color="#06111F" />
        <Text style={styles.primaryText}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

function MiniButton({ icon, label, color, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.miniButton, pressed && styles.pressed]}>
      <Ionicons name={icon} size={21} color={color} />
    <Text style={styles.miniText}>{label}</Text>
    </Pressable>
  );
}

function ActionGrid({ children }) {
  return <View style={styles.actionGrid}>{children}</View>;
}

function ExerciseRow({ item, compact = false }) {
  return (
    <View style={[styles.exerciseRow, compact && styles.exerciseRowCompact]}>
      <View style={styles.exerciseIcon}>
        <MaterialCommunityIcons name="dumbbell" size={16} color="#16F4B9" />
      </View>
      <View style={styles.exerciseTextBox}>
        <Text style={styles.exerciseName}>{item.nombre}</Text>
        <Text style={styles.exerciseMeta}>
          {item.series} series x {item.repeticiones} repeticiones
        </Text>
      </View>
    </View>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <View style={styles.statCard}>
      <Ionicons name={icon} size={18} color="#16F4B9" />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function EmptyState({ icon, text }) {
  return (
    <View style={styles.emptyState}>
      <Ionicons name={icon} size={25} color="#6D7D91" />
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

const { width, height } = Dimensions.get("window");
const isWeb = Platform.OS === "web";
const watchSize = Math.min(width - 28, 392);
const webFrameHeight = Math.max(620, Math.min(height - 28, 760));

const styles = StyleSheet.create({
  app: {
    flex: 1
  },
  safeArea: {
    flex: 1
  },
  keyboard: {
    flex: 1
  },
  phoneStage: {
    flex: 1,
    alignItems: isWeb ? "center" : "stretch",
    justifyContent: "center",
    padding: isWeb ? 14 : 0
  },
  watchGlow: {
    position: "absolute",
    display: isWeb ? "flex" : "none",
    width: watchSize * 0.94,
    height: watchSize * 0.94,
    borderRadius: watchSize,
    backgroundColor: "rgba(22,244,185,0.11)"
  },
  watchCase: {
    width: isWeb ? watchSize : "100%",
    maxWidth: isWeb ? 392 : "100%",
    height: isWeb ? webFrameHeight : undefined,
    flex: isWeb ? undefined : 1,
    borderRadius: isWeb ? 54 : 0,
    padding: isWeb ? 12 : 0,
    backgroundColor: "#050B14",
    ...(isWeb
      ? { boxShadow: "0px 14px 28px rgba(22,244,185,0.35)" }
      : {
          shadowColor: "#16F4B9",
          shadowOpacity: 0.35,
          shadowRadius: 28,
          shadowOffset: { width: 0, height: 14 },
          elevation: 12
        }),
    overflow: "hidden"
  },
  rotatingRing: {
    position: "absolute",
    display: isWeb ? "flex" : "none",
    top: -60,
    right: -44,
    width: 170,
    height: 170,
    borderRadius: 90,
    borderWidth: 2,
    borderColor: "rgba(247,184,75,0.35)",
    borderLeftColor: "rgba(22,244,185,0.9)"
  },
  watchFace: {
    flex: 1,
    borderRadius: isWeb ? 44 : 0,
    backgroundColor: "#081323",
    overflow: "hidden",
    borderWidth: isWeb ? 1 : 0,
    borderColor: "rgba(255,255,255,0.08)"
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 30
  },
  screenBlock: {
    gap: 14
  },
  backButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginBottom: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.07)"
  },
  backText: {
    color: "#D9FFF4",
    fontSize: 12,
    fontWeight: "700"
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  brandIcon: {
    width: 56,
    height: 56,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center"
  },
  kicker: {
    color: "#7D8DA3",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0
  },
  title: {
    color: "#F4FBFF",
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: 0
  },
  heroCard: {
    padding: 18,
    borderRadius: 26,
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)"
  },
  heroNumber: {
    color: "#16F4B9",
    fontSize: 46,
    fontWeight: "900",
    letterSpacing: 0
  },
  heroLabel: {
    color: "#DCE9F7",
    fontSize: 15,
    fontWeight: "700"
  },
  todayLabel: {
    color: "#6DEEC7",
    marginTop: 7,
    fontSize: 12,
    fontWeight: "900"
  },
  motivation: {
    color: "#9DB1C8",
    marginTop: 10,
    lineHeight: 19
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  sectionTitle: {
    color: "#F4FBFF",
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: 0
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: "rgba(22,244,185,0.12)"
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#16F4B9"
  },
  statusText: {
    color: "#D9FFF4",
    fontSize: 12,
    fontWeight: "800"
  },
  inputCard: {
    gap: 10,
    padding: 12,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.065)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)"
  },
  inputRow: {
    flexDirection: "row",
    gap: 10
  },
  input: {
    minHeight: 48,
    borderRadius: 16,
    paddingHorizontal: 13,
    color: "#F4FBFF",
    backgroundColor: "rgba(3,9,18,0.75)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    fontSize: 15,
    fontWeight: "700"
  },
  halfInput: {
    flex: 1
  },
  dayGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  dayChip: {
    minWidth: 58,
    minHeight: 40,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)"
  },
  dayChipSelected: {
    backgroundColor: "rgba(22,244,185,0.16)",
    borderColor: "#16F4B9"
  },
  dayChipText: {
    color: "#9DB1C8",
    fontSize: 12,
    fontWeight: "900"
  },
  dayChipTextSelected: {
    color: "#D9FFF4"
  },
  dayDot: {
    position: "absolute",
    right: 7,
    top: 7,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#F7B84B"
  },
  primaryPress: {
    borderRadius: 20
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    paddingHorizontal: 14
  },
  primaryText: {
    color: "#06111F",
    fontWeight: "900",
    fontSize: 15,
    letterSpacing: 0
  },
  pressed: {
    opacity: 0.76,
    transform: [{ scale: 0.98 }]
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  miniButton: {
    flexGrow: 1,
    flexBasis: "30%",
    minHeight: 78,
    minWidth: 88,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)"
  },
  miniText: {
    color: "#F4FBFF",
    fontWeight: "800",
    fontSize: 12
  },
  listTitle: {
    color: "#EAF3FF",
    fontSize: 15,
    fontWeight: "900"
  },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)"
  },
  exerciseRowCompact: {
    padding: 10,
    borderRadius: 16,
    marginTop: 8
  },
  exerciseIcon: {
    width: 34,
    height: 34,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(22,244,185,0.12)"
  },
  exerciseTextBox: {
    flex: 1
  },
  exerciseName: {
    color: "#F4FBFF",
    fontSize: 14,
    fontWeight: "900"
  },
  exerciseMeta: {
    color: "#9DB1C8",
    fontSize: 12,
    marginTop: 2
  },
  sessionCard: {
    gap: 13,
    padding: 14,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)"
  },
  activeExerciseCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 24,
    backgroundColor: "rgba(22,244,185,0.12)",
    borderWidth: 1,
    borderColor: "rgba(22,244,185,0.32)"
  },
  activeRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(46,140,255,0.18)",
    borderWidth: 2,
    borderColor: "#16F4B9"
  },
  activeRingNumber: {
    color: "#F4FBFF",
    fontSize: 27,
    fontWeight: "900"
  },
  activeRingLabel: {
    color: "#6DEEC7",
    fontSize: 9,
    fontWeight: "900"
  },
  activeExerciseText: {
    flex: 1
  },
  activeLabel: {
    color: "#6DEEC7",
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  activeExerciseName: {
    color: "#F4FBFF",
    fontSize: 21,
    fontWeight: "900",
    marginTop: 3
  },
  activeExerciseMeta: {
    color: "#CFE1F6",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 4
  },
  currentTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10
  },
  currentExercise: {
    color: "#F4FBFF",
    fontSize: 20,
    fontWeight: "900"
  },
  currentMeta: {
    color: "#9DB1C8",
    fontSize: 13,
    fontWeight: "800"
  },
  seriesBadge: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: "rgba(22,244,185,0.13)"
  },
  seriesBadgeText: {
    color: "#D9FFF4",
    fontSize: 11,
    fontWeight: "900"
  },
  progressTrack: {
    height: 12,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.09)"
  },
  progressFill: {
    height: "100%",
    borderRadius: 20
  },
  progressText: {
    color: "#CFE1F6",
    fontSize: 12,
    fontWeight: "800"
  },
  restBlock: {
    gap: 9,
    padding: 12,
    borderRadius: 20,
    backgroundColor: "rgba(247,184,75,0.11)"
  },
  restNumber: {
    color: "#F7B84B",
    fontSize: 34,
    fontWeight: "900",
    textAlign: "center"
  },
  restText: {
    color: "#FCE3B0",
    fontSize: 12,
    fontWeight: "900",
    textAlign: "center"
  },
  historyCard: {
    padding: 12,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)"
  },
  historyTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  historyTitleBox: {
    flex: 1
  },
  historyDate: {
    color: "#EAF3FF",
    fontWeight: "900",
    fontSize: 13
  },
  historyRoutine: {
    color: "#9DB1C8",
    fontSize: 12,
    marginTop: 2,
    fontWeight: "700"
  },
  iconButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: "rgba(255,112,112,0.12)"
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  statCard: {
    width: "48%",
    minHeight: 92,
    borderRadius: 22,
    padding: 12,
    backgroundColor: "rgba(255,255,255,0.065)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    justifyContent: "space-between"
  },
  statValue: {
    color: "#F4FBFF",
    fontSize: 25,
    fontWeight: "900"
  },
  statLabel: {
    color: "#9DB1C8",
    fontSize: 12,
    fontWeight: "800"
  },
  chartCard: {
    padding: 14,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    gap: 12
  },
  barItem: {
    gap: 7
  },
  barLabel: {
    color: "#CFE1F6",
    fontSize: 12,
    fontWeight: "800"
  },
  barTrack: {
    height: 13,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
    overflow: "hidden"
  },
  barFill: {
    height: "100%",
    borderRadius: 20
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 110,
    padding: 18,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.045)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    gap: 8
  },
  emptyText: {
    color: "#9DB1C8",
    textAlign: "center",
    lineHeight: 18,
    fontWeight: "700"
  },
  messageBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: "#F7B84B"
  },
  messageText: {
    flex: 1,
    color: "#06111F",
    fontSize: 12,
    fontWeight: "900"
  }
});
