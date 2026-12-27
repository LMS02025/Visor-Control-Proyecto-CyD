# Visor Control Proyecto CyD

Panel de control del **Libro de Obra Digital, etapa de Construcción**, del Contrato de Concesión *Planta Desaladora para la Región de Coquimbo* (D.S. de Adjudicación N° 15/2026).

El visor consolida los folios intercambiados entre la Sociedad Concesionaria Desaladora de Panul S.A. (SC) y la Inspección Fiscal (IF). Los clasifica por materia contractual y artículo de las BALI, e identifica en cada materia qué parte debe actuar y cuántos días han transcurrido.

## Funcionalidades

| Elemento | Descripción |
|---|---|
| **Pestañas** | Bajo el encabezado, *Libro de Obra* (panel principal), *Metodología ITTO* y *Jefatura de Asesoría*. La pestaña elegida se recuerda en el navegador y `#itto` abre directamente la segunda. |
| **Metodología PMI** | Pestaña con tres vistas (selector en su encabezado; `#itto`, `#itto/edt` y `#itto/cronograma` abren cada una). **Cadena ITTO**: etapas del pipeline con estado real del Libro de Obra, aprobaciones manuales de la IF, carril de control, áreas de enfoque y dominios del PMBOK® 8.ª ed., proceso de referencia y criterio de aceptación por eslabón. **EDT por USCI**: matriz de paquetes de trabajo (USCI × fase) con estado, último folio, parte que debe responder, vencimiento según el art. 1.10.1.2.1 y desvío frente a la línea base. **Cronograma e indicadores**: Gantt programado (línea base PEPID) vs. real (folios), con marcadores de ingreso, observación y vencimiento, hitos contractuales y seis indicadores de desempeño del cronograma (cumplimiento de entregas, ingresos a tiempo, desvío medio, aprobaciones obtenidas vs. programadas, ciclo medio de pronunciamiento de la IF y versiones por paquete). |
| **Visualizar** | Menú integrado en la pestaña **Libro de Obra**: con la pestaña activa, al pulsarla de nuevo se despliega (la pestaña muestra la vista actual y una flecha). Menú de vistas: panel completo, acciones pendientes, estado de materias, registro de folios y modo presentación (rotación automática cada 12 s). |
| **Especialidad** | Botón propio, separado de Visualizar, que filtra indicadores, tablas y registro por la especialidad de la Asesoría según el TDR AIF. Con un filtro activo, el botón cambia de color y muestra la especialidad elegida. |
| **Profundidad** | Los indicadores y los botones se inclinan en 3D según la posición del cursor y se hunden al pulsarlos. Las opciones del menú Visualizar sobresalen levemente al recorrerlas. Se desactiva si el sistema pide reducir el movimiento. |
| **Modo documentación** | Abre en claude.ai el panel documental de la carpeta `DOCUMENTACION`, con árbol, búsqueda y filtros. |
| **Jefatura de Asesoría** | Tercera pestaña (`#jefatura`). Muestra dentro del visor el registro de instrucciones, convocatorias, respuestas a la IF y gestiones del Jefe de Asesoría (`data/jefatura.json`), con indicadores por estado, filtros por estado, tipo y responsable, búsqueda, dos formas de visualización (tarjetas o **lista desplegable**, que se recuerda en el navegador), plazos con días restantes o vencidos, alertas y la secuencia de respuestas con enlace a los folios del Libro de Obra. El registro se edita en claude.ai (botón *Editar en claude.ai*, misma ventana) y la tarea horaria lo exporta con `scripts/exportar_jefatura.py`. **El contenido es público**, como el resto del visor y de este repositorio. |
| **Actualizar** | Vuelve a leer `data/*.json`, recalcula los indicadores y anuncia con aviso visual y sonoro los folios nuevos. |
| **Barra de actualización** | Recarga de toda la aplicación cada hora, de lunes a viernes, de 08:20 a 19:20 (hora de Chile), con cuenta regresiva; en pausa sábado y domingo. Cada apertura o recarga trae los datos vigentes. |
| **Tema** | Un toque en el botón **Tema** cambia al tema siguiente (Mayús + clic, al anterior); la flecha contigua abre la lista completa. Cada tema cambia todos los colores de la aplicación y su base clara u oscura. Temas claros: Institucional, Claro, HMI verde, Arena, Salvia, Pizarra, Niebla y Arcilla. Temas oscuros: Oscuro, Analizador oscuro, Azul marino y Grafito. Claro, HMI verde, Arena, Oscuro, Analizador oscuro, Azul marino y Grafito replican los temas de la Calculadora (CalculadoraV1). La elección se recuerda en el navegador. |
| **Sonido** | Señales generadas con Web Audio (sin archivos externos), con botón para silenciarlas. El navegador habilita el audio después del primer clic en la página. |
| **Animación** | Entrada escalonada de tarjetas, contadores progresivos, barras con crecimiento animado y resaltado de folios nuevos. Se desactiva si el sistema operativo pide reducir el movimiento. |
| **Fondo** | Textura de nervadura de hoja silvestre, clara y de bajo contraste (mosaico continuo de 1024 px), con un velo del color del tema. |

## Estructura

```
index.html                  Visor (HTML + CSS + JS, sin dependencias de red)
assets/style.css, app.js    Estilos y lógica
assets/profundidad.js       Efecto de profundidad 3D en indicadores y botones
assets/itto.css, itto.js    Pestañas y vista Cadena ITTO de la pestaña Metodología PMI (cadena tipo pipeline, estado real, ficha, ciclo de revisión)
assets/pmi.css, pmi.js      Vistas EDT por USCI y Cronograma e indicadores de la pestaña Metodología PMI
assets/teclas.css           Relieve 3D de los botones (cara abombada, brillo, canto escalonado, elevación y pulsación)
assets/jefatura.css, .js     Botones con volumen y pestaña Jefatura de Asesoría
assets/modo.js, tema.js     Aplicación temprana del tema guardado y menú Tema
assets/temas.css            Definición de los doce temas de color (claros y oscuros) y del fondo de hoja
explorador/index.html       Explorador documental (código fuente, sin identificadores de Drive)
explorador/fondos/          Fotografías de fondo del explorador documental
assets/hoja-silvestre.jpg   Textura de nervadura de hoja silvestre del fondo (mosaico continuo de 1024 px)
assets/fondos.js            Revelado progresivo de las tarjetas al desplazarse
vendor/d3.min.js            d3 v7
data/folios.json            Un registro por folio
data/materias.json          Materias contractuales, estado y parte que debe responder
data/meta.json              Fecha de la última sincronización
data/plazos.json            Plazos de respuesta de las BALI y regla aplicable a cada materia
data/especialidades.json    Especialidades según los cargos del TDR de la AIF (filtro Especialidad)
data/ds15.json              Disposiciones del D.S. MOP N° 15/2026 (adjudicación) por materia, con hitos
data/itto.json              Eslabones ITTO de la ingeniería de detalle (BALI y PEPID), grupos PMI y ciclo de revisión
data/pmi.json               USCI, fases y línea base del PEPID para la EDT y el cronograma
data/jefatura.json          Registro de Jefatura de Asesoría exportado desde claude.ai (público)
scripts/sync_drive.py       Sincronización Drive → data/
scripts/config.json         ID de la carpeta de Drive y firmantes de cada parte
.github/workflows/          Ejecución programada de la sincronización
```

## Plazos contractuales de respuesta

`data/plazos.json` recoge los plazos que las BALI (versión refundida al 21-11-2025) fijan a cada parte para pronunciarse o responder, y asigna a cada materia la regla aplicable. Con ello, el visor calcula el vencimiento de cada materia pendiente desde la fecha de su último folio y lo muestra en la tabla de acciones pendientes, en dos indicadores (plazos vencidos y plazos que vencen en 7 días o menos).

- **Cómputo (art. 1.2.2 vi).** Los plazos se cuentan en días corridos, salvo que la BALI diga «días hábiles». Si el último día es inhábil, el plazo se prorroga al primer día hábil siguiente. Los festivos se registran en `festivos`.
- **Regla general (art. 1.10.1.2.1).** Rige para ingeniería, planes, programas y documentos que se remiten a este artículo (PGS, PGHC, Topografía y Exploración Geotécnica). La IF tiene 42 días desde la primera presentación y 21 días desde cada reingreso. La SC tiene hasta 21 días para responder las observaciones.
- **Reglas especiales.** PEPID: 30/30 días (art. 1.10.1.2). PEB: 20/20 días (art. 1.10.1.4.4). Gestor BIM: 10 días (art. 1.10.1.4.1). Revisor Estructural: 15 días (art. 1.10.1.3). Peritos Tasadores: 30 días para la IF (art. 1.10.2.1.3 c). Reposición: 5 días hábiles (art. 1.15.8).
- **Materias sin plazo propio.** Para M20 y M21 se aplica como referencia el art. 1.10.1.2.1, y el visor las rotula *(referencial)*. Para M06, M07 y M17 las BALI no fijan plazo de respuesta.
- **Materias nuevas.** Al crear una materia, agréguela en `materias` de `plazos.json` con su regla. Si falta, el visor muestra *Sin regla asignada*.

## Decreto Supremo de adjudicación (DS 15)

`data/ds15.json` registra, por materia, lo que el D.S. MOP N° 15 de 2026 (Diario Oficial de 11-04-2026) agrega o precisa respecto de las BALI. Para cada materia incluye los numerales citados, un resumen y el texto de la disposición, más un hito con fecha cuando corresponde. Las tablas de acciones pendientes y de estado de materias lo muestran en la columna **DS 15**. Cuando el decreto no contiene disposición propia, la columna indica que la materia se rige por las BALI.

## Explorador documental

`explorador/index.html` contiene el código fuente del explorador de la carpeta `DOCUMENTACION`: árbol de series, búsqueda por nombre, ruta y contenido, filtros por tipo, fecha y propietario, y ficha de cada documento.

La página operativa está en [claude.ai](https://claude.ai/artifact/MFFk47NGSvPQMffjYbyyE7) y consulta Google Drive en modo lectura con el conector de quien la abre. La copia de este repositorio no accede a Drive y excluye deliberadamente los identificadores de carpeta, porque el repositorio es público. El marcador `__ID_CARPETA_DRIVE__` reemplaza al identificador real.

## Publicación (GitHub Pages)

*Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)`*.

El visor queda disponible en `https://<usuario>.github.io/Visor-Control-Proyecto-CyD/`. No funciona abierto como archivo local (`file://`): el navegador bloquea la lectura de los JSON. Para verlo en local, ejecute `python -m http.server` en la raíz.

## Sincronización automática con Google Drive

**Método vigente: tarea programada de Claude, cada hora de lunes a viernes, de 07:55 a 18:55 (hora de Chile); en pausa sábado y domingo.** La tarea lee la carpeta `A_LIBRO_CONSTRUCCION` con el conector de Google Drive y detecta las carpetas `FOLIO N` posteriores al último folio cargado. Lee cada `folio-N.pdf`, clasifica el folio por materia y artículo según su contenido y fija el estado de la materia según el pronunciamiento. Luego carga el lote con `scripts/cargar_folios.py`, verifica el visor y publica en `main`; Vercel republica el sitio.

- Cuando no hay folios nuevos, la primera ejecución del día registra un testigo en `data/meta.json`. El visor advierte en rojo si, pasadas 2 h desde la última ejecución programada de un día hábil, no consta ese testigo; la advertencia indica que la tarea dejó de ejecutarse. El fin de semana no genera advertencia.
- Los folios cuya clasificación sea dudosa quedan marcados *Por revisar*.

**Método alternativo (inactivo): GitHub Actions + cuenta de servicio.** El flujo `sync-drive.yml` (`scripts/sync_drive.py`) solo puede ejecutarse a mano. Para reactivarlo, la cuenta dueña de la carpeta debe compartirla con una cuenta de servicio, la clave JSON debe cargarse en el secret `GDRIVE_SA_KEY` y la línea `schedule` debe descomentarse.

### Criterio de clasificación de folios nuevos

- El folio nuevo hereda la materia del folio más reciente que cita. Si no cita ninguno, queda en **M00 · Sin clasificar**.
- La materia afectada pasa a estado **Por revisar** y se invierte la parte que debe responder.
- El folio se marca con la etiqueta *Por revisar* en el registro.
- El estado definitivo (Aprobado, Observado, etc.) se fija editando `data/materias.json`, porque exige leer el pronunciamiento.

> La clasificación inicial de los folios 1 a 88 se hizo por lectura de su asunto, sus referencias y el texto del pronunciamiento, con corte al 03/11/2026. El extractor se validó sin diferencias contra el texto de 83 de esos folios. La primera ejecución con `pypdf` debe revisarse, porque la extracción de texto puede variar entre bibliotecas.

## Metodología PMI

`data/itto.json` define los eslabones de la cadena de ingeniería: grupo de procesos PMI, entradas, herramientas y técnicas, salidas, responsable y plazo, base contractual y multas. Las referencias contractuales provienen de las BALI refundidas (arts. 1.10.1.2, 1.10.1.2.1, 1.10.1.2.3, 1.15.6, 2.2.4 y 2.2.5). Cada eslabón declara en `materias` las materias del Libro de Obra que lo representan y en `habilitantes` las que condicionan su ejecución; el estado se recalcula con cada sincronización y con el botón Actualizar. Si un eslabón no tiene materias, se muestra *Por iniciar* con el texto de `sin_registro`. Al crear en `materias.json` una materia que corresponda a un eslabón (por ejemplo, Fase 2 o PID aprobados), agregue su identificador al eslabón. Las fechas programadas provienen del PEPID Versión B y son referenciales; la Rev. C aprobada (F58) debe usarse para contrastarlas.

La EDT y el cronograma leen `data/pmi.json`: cada USCI declara su línea base por fase (`inicio`, `ingreso` de la versión A y `aprobacion`) o `null` si la fase no aplica, y cada fase declara en `materias` las materias del Libro de Obra que la representan. El número de USCI y la versión se leen del asunto de cada folio, o de los folios que éste referencia. Cuando el Libro de Obra abra materias para la Fase 2 o la Fase 3, agregue su identificador a la fase correspondiente; cuando se disponga del Gantt del PEPID Rev. C (exportado en XML desde MS Project), reemplace las fechas de línea base.
