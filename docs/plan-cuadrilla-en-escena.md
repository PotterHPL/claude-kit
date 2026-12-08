# Plan: Cuadrilla en escena (cada personaje entra a su manera y trabaja en su escena)

Cambio de `plugins/savvy-progress` en el fork `PotterHPL/claude-kit` (rama `conaltura`, marketplace
`claude-kit-conaltura`). Ficha: `50-conocimiento/proyectos/savvy-progress-conaltura.md` en el repo TI. Regla de mods:
ADR-0026. Maqueta aprobada: `docs/diseno/cuadrilla-en-escena.html` (v4) · https://claude.ai/artifact/FHLwdtSgYk7C8bKyTTNkwQ.
Planes anteriores de este repo: `docs/plan-cuadrilla-neon.md` (estilos y cuadrillas), `docs/plan-savvy-progress.md`
(mascotas) y `docs/plan-avance-rebanadas.md` (barra de avance).

Dos términos de este plan:
- **Entrada:** la animación de 12 cuadros (3 s) con la que un personaje aparece cuando su agente arranca. Sale una vez.
- **Escena de trabajo:** la animación de 12 cuadros (3 s) que el personaje repite mientras su agente trabaja. Reemplaza
  el ciclo de 4 cuadros de hoy.

## Relevo
- Avance: 3 de 3 rebanadas aceptadas (100 %). Plan cerrado el 2026-12-08.
- Plan aprobado por JD el 2026-12-08. R1 aceptada por JD el 2026-12-08 en su terminal (PR #24, fusionado).
  R2 aceptada por JD el 2026-12-08 en su terminal (PR #25, fusionado). R3 aceptada el 2026-12-08 con un ajuste
  (D20, PR #26). No queda nada del alcance; lo que sigue está en «Fuera del alcance».
- JD, al aceptar R2: «se ve bien, aunque siento que es poco fluido». Los 4 cuadros por segundo son los de la maqueta
  (12 cuadros en 3 s). Más fluidez pide 8 cuadros por segundo: redibujar las 22 escenas a 24 cuadros. Queda como idea
  fuera del alcance, no como pendiente.
- R3: los 22 personajes tienen escena; el juez de copia da 22 de 22 idénticos a la maqueta. `CUADROS` pasó a
  `CUADROS_POR_ESCENA`. El astronauta y el pirata llevan los 4 cuadros de la maqueta y la paleta `SCENE_MINI_PALETTE`;
  el pirata ya no parpadea (el parche se queda). Versión `1.4.0-conaltura.1`.
- R2: los 11 del cyberpunk tienen escena. El juez de copia vive en
  `docs/diseno/comparar-escenas.ts` (desde la raíz: `bun docs/diseno/comparar-escenas.ts [id,id,...]` → `fallos: 0`).
  R2 dio 11 de 11 personajes idénticos a la maqueta y R3, 22 de 22. Sirve para el próximo personaje con escena.
- R1 dejó el motor en `hooks/escenas.ts` (`cuadroDe`, `armarEscenas`, las ayudas de la maqueta) y el enganche en
  `register.tsx` (`crabFrame`, `miniCrab` con `Cuadro`). Para sumar un traje: su entrada y su trabajo en
  `escenas-cyber.ts` o `escenas-clasico.ts`; `ESCENAS` lo recoge solo, y `escenas.test.ts` revisa tamaño y paleta.
- `parpadear` apaga los ojos en las columnas 2 y 6, como la maqueta. Revisado: los 11 trajes que parpadean tienen ahí
  sus ojos. Un traje nuevo con escena que parpadee tiene que cumplirlo.
- Mapa de rebanadas: https://claude.ai/artifact/REsvTKtgJn6dV24akNyqBh. Video del plan (195 s), en el repo TI:
  `60-explicaciones/savvy-progress-conaltura/plan-cuadrilla-en-escena/`.
- Versión: `1.4.0-conaltura.1` con R3 (antes `1.3.0-conaltura.2`). Con R3, 96 pruebas pasan.
- Maqueta aprobada: `docs/diseno/cuadrilla-en-escena.html` v4. Es la especificación: las funciones `ENTRADAS` y
  `TRABAJO` de su `<script>` se portan tal cual. Nada de lo aprobado se recorta.

## Decisiones (JD, 2026-12-07 y 2026-12-08)
- **D14** · `juez`: juez de peluca en clásico y juez aristócrata en cyberpunk (ya en `conaltura`, PR #23).
- **D15** · `rompedor`: vikingo en clásico y ojo central en cyberpunk (ya en `conaltura`, PR #23).
- **D16** · Cyberpunk: el motorista de Neo-Tokio reemplaza al samurái neón en `general-purpose`.
- **D17** · Cyberpunk: el blade runner reemplaza al cazador de glitches en `revisor`.
- **D18** · Los 22 personajes de las dos cuadrillas llevan entrada y escena de trabajo, como en la maqueta v4. Con tres
  ajustes de JD: el vikingo termina con el hacha en alto (sin la boca negra); el brazo ciborg no ilumina la cresta; el
  camuflaje óptico se vuelve invisible y sus ojos buscan.
- **D20** · El capitán no levanta el sombrero en su escena de trabajo: el saludo de los cuadros 7 y 8 se leía como
  un parpadeo del sombrero (JD, al aceptar R3). Cambió también en la maqueta.
- **D19** · Alcance: solo la terminal. El escritorio y el modo `stage` siguen quietos (puerta del plan, 2026-12-08).

## Contexto
- Reloj del mod: `FRAME_MS = 250` y `FRAME_LOOP = 12` (`hooks/register.tsx:894`). Hoy el cuadro sale de
  `frameAt(ms)`, el mismo para todos los agentes. `miniCrab` (`:1164`) aplica los cambios del cuadro, camina si
  `walks` no es false y parpadea en el cuadro 11.
- Dos caminos pintan el cangrejo de la terminal: el redibujo del panel cada 1 s (`:1756`, `frameAt(at)`) y el `blit`
  cada 250 ms (`:1463`). Tienen que dar el mismo cuadro.
- `AgentRun` trae `startedAt`, tomado del mismo reloj (`:1565`).
- El escritorio dibuja la cuadrilla quieta: `COSTUMES[id]` se arma con las filas, sin cuadros, y solo las patas
  caminan con CSS (`:1129`). El modo `stage` de la terminal usa ese mismo dibujo grande.
- Frecuencia real de agentes (333): general-purpose 44 %, revisor 33 %, explorador 9 %, ejecutor 5 %, fork 4 %, Plan
  2 %, Explore 1 %, claude-code-guide 1 %, consejero 1 %. R1 cubre al 77 %.
- El simulador de pruebas no deja ver los `blit` (ficha, § Notas técnicas): lo animado se prueba sobre funciones puras
  y sobre el redibujo.
- Línea base (2026-12-08): `claude plugin test plugins/savvy-progress` → 79 pasan, 0 fallan.

## Rebanadas (plan aprobado por JD el 2026-12-08, `ti-plan`)

| # | Qué verás | Rama | Quién | Depende de | Estado |
|---|---|---|---|---|---|
| R1 | El motorista y el blade runner entran y trabajan | `feat/cuadrilla-en-escena-r1` | Claude | — | aceptada (PR #24) |
| R2 | Los otros nueve del cyberpunk entran y trabajan | `feat/cuadrilla-en-escena-r2` | ejecutor y Claude | R1 | aceptada (PR #25) |
| R3 | Los once del clásico entran y trabajan | `feat/cuadrilla-en-escena-r3` | ejecutor y Claude | R1 | aceptada (PR #26) |

**Archivos compartidos y su dueño.**
- `hooks/escenas.ts` (el motor de cuadros: tipos y ayudas): R1.
- `hooks/escenas-cyber.ts`: lo crea R1 con sus dos personajes; R2 suma los nueve que faltan.
- `hooks/escenas-clasico.ts`: lo crea R1 vacío; R3 lo llena.
- `hooks/register.tsx`: R1 (motor, trajes nuevos, `CREWS`). R3 toca solo las paletas del clásico. R2 no lo toca.
- `hooks/escenas.test.ts` (pruebas de todo traje con escena): R1.
- `README.md` del plugin: R1 escribe el mecanismo y la tabla; R2 y R3 suman sus filas, en orden.
- `.claude-plugin/plugin.json` (versión): R3. Este plan y la maqueta: R1.

R2 y R3 son independientes en código: cada una tiene su archivo de escenas. Van en serie, R2 antes que R3, porque las
dos suman al `README.md` y JD revisa una a la vez.

### R1 · El motor de escenas, con el motorista y el blade runner
- **Qué verás:** con `/estilo cyberpunk`, al lanzar un agente general, el motorista de Neo-Tokio entra derrapando, con
  humo y chispas, y después acelera en su sitio. Un revisor llega caminando bajo la lluvia y mira su aguja, que pasa de
  verde a rojo. Los demás personajes siguen como hoy.
- **Qué falta:** la entrada y la escena de los otros 20 personajes (R2 y R3).
- **Archivos:**
  - Crea `hooks/escenas.ts`: el tipo `Grid` y las ayudas portadas de la maqueta (`cuadro`, `mover`, `filtrar`, `teñir`,
    `poner`, `encima`, `disolver`, `contorno`, `polvo`, `mirar`, `estela`, `lluvia`), más `cuadroDe`.
  - Crea `hooks/escenas-cyber.ts` (entrada y escena de `cyber-motorista` y `cyber-blade-runner`),
    `hooks/escenas-clasico.ts` (vacío) y `hooks/escenas.test.ts`.
  - Modifica `hooks/register.tsx`: los dos trajes nuevos con su paleta; `CREWS.cyberpunk`; salen `cyber-samurai` y
    `cyber-cazador`; `miniCrab` dibuja el cuadro de la escena cuando el traje la tiene; el redibujo y el `blit` piden
    el cuadro a `cuadroDe`.
  - Modifica `hooks/crews.test.ts` y `README.md`. Mueve el plan anterior a `docs/plan-cuadrilla-neon.md`.
  - No toca el escritorio, el modo `stage`, la barra ni su mascota.
- **Contratos:**
  - `type Grid = string[]`: 8 filas de 9 letras; `.` es transparente. `type Escena = { entrada: Grid[]; trabajo: Grid[] }`,
    con 12 cuadros cada una.
  - `ESCENAS: Record<string, Escena>`, por id de traje. Se arma al cargar el módulo con las funciones de la maqueta v4,
    copiadas sin cambios de dibujo.
  - `cuadroDe(a: AgentRun, ms: number)`: con `n = floor(max(0, ms − a.startedAt) / FRAME_MS)`, devuelve
    `{ fase: 'entrada', n }` si `n < 12`, y si no `{ fase: 'trabajo', n: (n − 12) % 12 }`. El redibujo y el `blit` la
    usan los dos. Un agente terminado o fallido queda quieto, como hoy.
  - Un traje con escena no camina encima de ella: las patas son las de cada cuadro. Parpadea en el cuadro 11 del trabajo
    si `blinks` no es false; en la entrada no parpadea.
  - Un traje sin escena (detective, ingeniero, chef, piloto, cangrejo sin traje) camina y anima como hoy.
  - D16: `CREWS.cyberpunk['general-purpose'] = 'cyber-motorista'`. D17: `CREWS.cyberpunk.revisor = 'cyber-blade-runner'`.
  - Paletas: los colores de la maqueta. El motorista suma `R` y `W` a `CYBER_PALETTE`; el blade runner, `E` y `R`.
- **Escenarios:** ninguno (no hay regla delicada).
- **Pruebas:**
  - `hooks/escenas.test.ts`: `cada traje con escena trae 12 cuadros de entrada y 12 de trabajo, de 9 × 8`;
    `cada letra de cada cuadro tiene color en la paleta de su traje`;
    `cuadroDe: a los 0 s empieza la entrada, a los 3 s empieza el trabajo y da la vuelta cada 3 s`;
    `cuadroDe: un agente que corre hace más de 3 s no repite la entrada`.
  - `hooks/crews.test.ts`: `cyberpunk: general-purpose viste de motorista y revisor de blade runner`;
    `terminal: un agente recién lanzado dibuja su entrada, y a los 3 s su escena`;
    `un traje sin escena camina como hoy`.
  - Terminado: `claude plugin test plugins/savvy-progress` → 0 fallan (unas 86 pasan);
    `claude plugin validate plugins/savvy-progress` → pasa, y sus líneas `error TS` son solo las 3 de `isCollapsed`.
- **Riesgos:**
  - Que el redibujo (cada 1 s) y el `blit` (cada 250 ms) pinten cuadros distintos y la animación dé tirones. Se evita
    con una sola función, `cuadroDe`, y se mira en la primera hora, en la terminal de JD, con 3 agentes.
  - Que la caché de celdas (`cellCache`) devuelva cuadros viejos: su clave lleva la fase y el número de cuadro.
  - Si el motor falla dos veces, se para y se vuelve a `ti-plan`.
- **Rama y PR:** `feat/cuadrilla-en-escena-r1` → PR a `conaltura`. Lleva este plan y la maqueta en `docs/diseno/`.
- **Quién:** Claude.
- **Revisión:** `ti-revisar`. Portar las ayudas de la maqueta es mecánico; el motor (`cuadroDe`, `miniCrab`, el
  redibujo y el `blit`) no.
- **Adversarial:** no. Es animación: no toca login, permisos, secretos, dinero, fechas ni cálculos de negocio.

### R2 · Los otros nueve del cyberpunk
- **Qué verás:** con `/estilo cyberpunk`, los 11 personajes entran y trabajan con su escena, como en la maqueta. El
  camuflaje óptico se vuelve invisible y sus ojos se mueven buscando. El brazo ciborg golpea tres veces sin iluminar la
  cresta. El juez aristócrata enciende su ojo en la oscuridad.
- **Qué falta:** el estilo clásico (R3).
- **Archivos:** modifica `hooks/escenas-cyber.ts` (entrada y escena de `cyber-netrunner`, `cyber-brazo`, `cyber-cromo`,
  `cyber-fixer`, `cyber-camuflaje`, `cyber-guia`, `cyber-oraculo`, `cyber-juez` y `cyber-maelstrom-ojo`) y
  `README.md` (tabla del cyberpunk). Crea `hooks/escenas-cyber.test.ts`. No toca `register.tsx`: las paletas del
  cyberpunk ya traen todas las letras.
- **Contratos:** los de R1. Los cuadros son los de la maqueta v4, sin recortes.
- **Escenarios:** ninguno.
- **Pruebas:** `cyberpunk: los 11 trajes tienen entrada y escena`;
  `cyberpunk: el camuflaje se vuelve invisible en su escena (solo quedan los ojos)`;
  `cyberpunk: el brazo no ilumina la cresta`. Terminado: los dos comandos de R1 → 0 fallan.
- **Riesgos:** un error de copia que cambie un cuadro. La prueba de paletas atrapa una letra sin color; lo demás se ve
  en la vista previa, junto a la maqueta.
- **Rama y PR:** `feat/cuadrilla-en-escena-r2` → PR a `conaltura`.
- **Quién:** el agente `ejecutor` copia, con la lista cerrada de archivos y la maqueta como especificación. Claude
  revisa y abre el PR.
- **Revisión:** `ti-revisar`.
- **Adversarial:** no. Es copia de dibujos.

### R3 · Los once del clásico
- **Qué verás:** con `/estilo clásico`, los 11 personajes entran y trabajan con su escena. El astronauta baja con el
  propulsor encendido, el árbitro entra corriendo, el mago se teletransporta y el vikingo cae de un salto y termina con
  el hacha en alto.
- **Qué falta:** nada del alcance.
- **Archivos:** modifica `hooks/escenas-clasico.ts` (los 11), `hooks/register.tsx` (solo paletas: `SAVVY_PALETTE` suma
  `G`, `g` y `P`; el astronauta y el pirata llevan una paleta propia sobre `MINI_PALETTE`, con `o`, `W`, `E` y `e`),
  `README.md` (párrafo del clásico) y `.claude-plugin/plugin.json` (versión `1.4.0-conaltura.1`). Crea
  `hooks/escenas-clasico.test.ts`.
- **Contratos:** los de R1. La escena va con el traje: donde salga el astronauta, también en un agente de nivel fable
  fuera de la cuadrilla, entra y trabaja igual.
- **Escenarios:** ninguno.
- **Pruebas:** `clásico: los 11 trajes tienen entrada y escena`;
  `clásico: el vikingo termina con el hacha en alto, sin negro en la cara`;
  `clásico: el astronauta flota en su escena, no camina`. Terminado: los dos comandos → 0 fallan.
- **Riesgos:** la letra `b` es café en `MINI_PALETTE` y azul en la maqueta. El astronauta y el pirata usan su paleta
  propia, y se comparan con la maqueta en la vista previa.
- **Rama y PR:** `feat/cuadrilla-en-escena-r3` → PR a `conaltura`.
- **Quién:** el agente `ejecutor` copia; Claude revisa, sube la versión y abre el PR.
- **Revisión:** `ti-revisar`.
- **Adversarial:** no. Es copia de dibujos.

## Requisitos
| Requisito | Rebanada |
|---|---|
| Entrada de 12 cuadros cuando arranca cada agente | R1 (motor y 2 personajes), R2 (9), R3 (11) |
| Escena de trabajo de 12 cuadros, en lugar del ciclo de 4 | R1, R2, R3 |
| D16: motorista en `general-purpose` | R1 |
| D17: blade runner en `revisor` | R1 |
| Un agente que ya corría no repite la entrada | R1 |
| Los trajes sin escena siguen como hoy | R1 |
| D18: el brazo no ilumina la cresta; el camuflaje se vuelve invisible | R2 |
| D18: el vikingo alza el hacha al final | R3 |

## Fuera del alcance
- **El escritorio y el modo `stage`:** siguen con la cuadrilla quieta y las patas que caminan. Sumarlos sería una
  rebanada más: animar los cuadros con CSS y calcular la entrada en cada redibujo de 1 s.
- **La mascota de la barra** (mago o calavera, opción `bandMascot`) sigue como hoy.
- **Más fluidez** (pedido de JD al aceptar R2): pasar de 4 a 8 cuadros por segundo. Cuesta redibujar las 22 escenas
  a 24 cuadros cada una y volver a aprobarlas en una maqueta nueva.

## Plan de pruebas
- En cada rebanada: `claude plugin test plugins/savvy-progress` → 0 fallan. `claude plugin validate
  plugins/savvy-progress` → hay que leer sus líneas `error TS`: solo quedan las 3 de `isCollapsed`.
- Vista previa: JD corre `/reload-plugins` con la rama de la rebanada, lanza un par de agentes en el estilo de la
  rebanada y mira la entrada y unos segundos de trabajo, junto a la maqueta.
- Pre-mortem: si R1 tarda tres días, es por los dos relojes (redibujo y `blit`) o por probar lo animado sin ver los
  `blit`. Por eso `cuadroDe` es pura y se prueba primero. Si R2 o R3 tardan, es por errores de copia: la prueba de
  paletas y la vista previa los atrapan.
