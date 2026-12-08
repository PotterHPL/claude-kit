# Plan: Cuadrilla fluida (las escenas a 8 cuadros por segundo)

Cambio de `plugins/savvy-progress` en el fork `PotterHPL/claude-kit` (rama `conaltura`, marketplace
`claude-kit-conaltura`). Ficha: `50-conocimiento/proyectos/savvy-progress-conaltura.md` en el repo TI. Regla de mods:
ADR-0026. Maqueta: `docs/diseno/cuadrilla-en-escena.html` (v4 aprobada; la v5 suma el vs) ·
https://claude.ai/artifact/FHLwdtSgYk7C8bKyTTNkwQ. Planes anteriores de este repo: `docs/plan-cuadrilla-en-escena.md`
(entradas y escenas de trabajo), `docs/plan-cuadrilla-neon.md` (estilos y cuadrillas), `docs/plan-savvy-progress.md`
(mascotas) y `docs/plan-avance-rebanadas.md` (barra de avance).

Tres términos de este plan:
- **Cuadro clave:** uno de los 12 dibujos aprobados de cada entrada y de cada escena de trabajo (maqueta v4). No cambia.
- **Cuadro intermedio:** el dibujo nuevo que va entre dos cuadros clave. Intercalar es dibujarlo.
- **Vs:** la comparación cara a cara de 4 contra 8 cuadros por segundo, con la que JD decide si el cambio sigue.

## Relevo
- Avance: 3 de 3 rebanadas aceptadas (100 %): plan cerrado. R1 (el vs) aceptada por JD el 2026-12-08: el cambio sigue
  (D22). R2 (el clásico completo) y R3 (el cyberpunk completo y la versión 1.5.0) aceptadas el mismo día.
- Al aceptar la R3, JD pidió un cambio a un dibujo aprobado (excepción a D21, pedida por él): el juez parpadea solo su
  ojo rojo. La cuenta gris (`S` en x 7, fila 3) ya no se vuelve roja en el cuadro 4 del traje ni blanca en el cuadro
  10 del trabajo. Va en el PR #29, en el mod y en la maqueta, con una prueba que lo vigila.
- R1 y R2 entraron juntas a `conaltura` con el PR #27 (el #28 se fusionó antes en la rama de la R1).
- R3 construida el 2026-12-08: los otros nueve del cyberpunk tienen cuadros intermedios. Los que dibujan algo nuevo, de
  24: netrunner 6, brazo 4, cromo 8, fixer 2, camuflaje 9, guía 5, oráculo 9, juez 4, ojo Maelstrom 5. Versión
  `1.5.0-conaltura.1` en `plugin.json` y en el marketplace (que seguía en 1.2.1). Maqueta v7: el vs no traía la lista
  del cyberpunk y se corrigió.
- R2 construida el 2026-12-08: los otros nueve del clásico tienen cuadros intermedios. Los que dibujan algo nuevo, de
  24: pirata 7, robot 9, superhéroe 8, capitán 0, safari 7, farero 5, mago 8, juez 3, vikingo 6. La maqueta pasa a v6.
- R1 construida el 2026-12-08: motor a 24 cuadros, reloj de 125 ms, `blit` solo cuando cambia el cuadro, tope de 12
  agentes y los cuadros intermedios de los cuatro del vs. Maqueta v5 con la sección «4 contra 8».
- Reloj medido antes de dibujar (2026-12-08, sesión aparte con una sonda): `$.clock.every(125)` da 127 ms de media y
  pierde 1 tic cada 4 s; pedir cada tic en el siguiente múltiplo de 125 ms (+4 ms) da 8 tics en cada segundo (p50
  125 ms, p99 130 ms). El mod usa el segundo. El arranque de cada agente se redondea a ese múltiplo, para que sus
  cuadros cambien al compás del tic. El motor documenta el `blit` hasta 120 por segundo, unos 60 mostrados.
- `medir-saltos.ts` cuenta 156 de 528 saltos que ganan (no cuenta lo que entra por el borde); por personaje del vs,
  los intermedios que dibujan algo nuevo: astronauta 2, árbitro 12, motorista 11, blade runner 19 (de 24).
- Si JD no acepta el vs, el PR de la R1 se cierra sin fusionar, `conaltura` queda como está y el plan termina (D22). La
  ficha del repo TI anota la decisión.
- Medición previa (2026-12-08, sobre la maqueta v4, estimada): de 528 saltos entre cuadros clave de las 22 escenas,
  189 (36 %) ganan con un cuadro intermedio: 44 % en las entradas y 28 % en el trabajo. El resto es de 1 pixel y se
  repite. Por rebanada: R1, 38; R2, 62; R3, 89. El astronauta gana 2 de 24 (baja de a 1 pixel) y el capitán, 0. La
  R1 deja el medidor en `docs/diseno/medir-saltos.ts`.
- Mapa de rebanadas: https://claude.ai/artifact/KtZc2Sg2DrrMJxLbEsndTk. Video del plan (175 s), en el repo TI:
  `60-explicaciones/savvy-progress-conaltura/plan-cuadrilla-fluida/`.
- Versión: `1.5.0-conaltura.1` desde la R3.
- Línea base (2026-12-08): `claude plugin test plugins/savvy-progress` → 96 pasan, 0 fallan.

## Decisiones (JD, 2026-12-08)
- **D21** · Los dibujos aprobados no cambian. Los 12 cuadros clave de la maqueta v4 quedan en los cuadros pares; entre
  cada par va un cuadro intermedio.
- **D22** · Primero un vs, 4 contra 8. Si a JD le gusta, el cambio sigue a los otros 18 personajes. Si no, se conserva
  lo que hay y no se cambia nada más.
- Siguen vigentes D16 a D20 (`docs/plan-cuadrilla-en-escena.md`). D19: solo la terminal.

## Contexto
- Reloj de hoy: `FRAME_MS = 250` (`hooks/escenas.ts:110`); `cuadroDe` da 12 cuadros por fase, en 3 s. El `blit` corre
  cada 250 ms (`hooks/register.tsx:1516`) y el redibujo, cada 1 s (`:1506`). Los dos piden el cuadro a `crabFrame`
  (`:1262`).
- El `blit` repinta en cada tic la mascota de la barra, la ruleta y a cada agente en curso, haya cambio o no
  (`:1516-1536`).
- Límites del motor de mods (documentación vigente, 2026-12-08): `$.clock.every` acepta desde 1 ms, sin precisión
  documentada; `$.ui.blit` no tiene tope documentado. El plan de 2026-10 anotó «hasta 120 por segundo»
  (`docs/plan-savvy-progress.md:11`), sin fuente vigente. A 8 por segundo, 11 agentes y la barra pedirían unos 100.
- El parpadeo dura un cuadro de 250 ms: el último del trabajo (`register.tsx:1205`).
- Lo que no tiene escena anima con `frameAt`, a 250 ms: la ruleta, la mascota de la barra, la calavera, los trajes de
  nivel y el cangrejo grande del modo `stage`.
- El juez de copia (`docs/diseno/comparar-escenas.ts`) da 22 de 22 escenas idénticas a la maqueta v4.
- Frecuencia real de agentes: general-purpose 44 %, revisor 33 %. En el clásico visten de astronauta y árbitro; en el
  cyberpunk, de motorista y blade runner (`register.tsx:1141-1147`).
- El estilo activo de JD es el clásico (`~/.claude/estilo-cierre.txt`).
- Pruebas que leen cuadros por número y cambian cuando su traje pasa a 24: `escenas.test.ts` (motorista y blade runner),
  `escenas-clasico.test.ts` (astronauta, vikingo) y `escenas-cyber.test.ts` (camuflaje).

## Rebanadas (plan aprobado por JD el 2026-12-08, `ti-plan`)

| # | Qué verás | Rama | Quién | Depende de | Estado |
|---|---|---|---|---|---|
| R1 | Vs: los cuatro que más salen, a 8 por segundo | `feat/cuadrilla-fluida-r1` | Claude | — | aceptada (PR #27) |
| R2 | Los otros nueve del clásico, a 8 por segundo | `feat/cuadrilla-fluida-r2` | Claude | R1 aceptada | aceptada (PR #28) |
| R3 | Los otros nueve del cyberpunk, a 8 por segundo | `feat/cuadrilla-fluida-r3` | Claude | R1 aceptada | aceptada (PR #29) |

**Archivos compartidos y su dueño.**
- `hooks/escenas.ts` (el motor de cuadros): R1.
- `hooks/register.tsx`: R1. R2 y R3 no lo tocan: sus cuadros intermedios usan letras que ya tienen color.
- `hooks/intermedios-clasico.ts`: lo crea R1 con el astronauta y el árbitro; R2 suma los nueve que faltan.
- `hooks/intermedios-cyber.ts`: lo crea R1 con el motorista y el blade runner; R3 suma los nueve que faltan.
- `hooks/escenas.test.ts` (pruebas de todo traje con escena): R1.
- `docs/diseno/cuadrilla-en-escena.html`: R1 arma el vs y el bloque generado; R2 y R3 solo regeneran el bloque con
  `exportar-escenas.ts`.
- `README.md` del plugin: R1. `.claude-plugin/plugin.json` (versión): R3. Este plan: R1.

R2 y R3 son independientes en código: cada una tiene su archivo de cuadros intermedios. Van en serie, R2 antes que R3,
porque las dos regeneran el bloque de la maqueta y JD revisa una a la vez. El clásico va primero porque es el estilo
activo de JD.

### R1 · El vs: los cuatro que más salen, a 8 cuadros por segundo
- **Qué verás:** en la maqueta, una sección nueva, «4 contra 8», pone lado a lado al astronauta, al árbitro, al
  motorista y al blade runner: a la izquierda a 4 cuadros por segundo, como hoy, y a la derecha a 8, con cámara lenta.
  En tu terminal, con la rama de la R1, esos cuatro entran y trabajan a 8 cuadros por segundo y los otros 18 siguen
  a 4. El motorista llega deslizando en pasos más cortos, el blade runner camina y la lluvia cae de a 1 pixel, y el
  árbitro corre más parejo. El astronauta casi no cambia: baja de a 1 pixel (gana 2 de sus 24 saltos). Si te gusta, la
  aceptas; si no, se cierra sin fusionar.
- **Qué falta:** los otros 18 personajes (R2 y R3).
- **Archivos:**
  - Modifica `hooks/escenas.ts`: `ESCENA_MS`, el tipo `Medio`, `intercalar`, `clave`, `armarEscenas` con cuadros
    intermedios, `cuadroDe` con el largo de la escena y `parpadeaEn`.
  - Crea `hooks/intermedios-cyber.ts` (motorista y blade runner), `hooks/intermedios-clasico.ts` (astronauta y árbitro)
    y `hooks/intermedios.test.ts`.
  - Modifica `hooks/register.tsx`: tic de 125 ms para las escenas, `blit` solo cuando cambia el cuadro, repintado después
    de cada redibujo, tope de 12 agentes, `crabFrame` y `miniCrab` con el largo de la escena.
  - Modifica `hooks/escenas.test.ts` y `hooks/escenas-clasico.test.ts` (leen el cuadro clave con `clave`), `README.md` y
    la maqueta (v5: el vs y el bloque generado).
  - Crea `docs/diseno/exportar-escenas.ts` (escribe el bloque de la maqueta) y `docs/diseno/medir-saltos.ts` (dice qué
    saltos de un personaje piden cuadro intermedio). Modifica `docs/diseno/comparar-escenas.ts`.
  - Mueve el plan anterior a `docs/plan-cuadrilla-en-escena.md`.
  - No toca `escenas-cyber.ts` ni `escenas-clasico.ts` (los cuadros clave), el escritorio, el modo `stage`, la barra ni
    su mascota.
- **Contratos:**
  - `ESCENA_MS = 3000`: cada entrada y cada escena de trabajo dura 3 s, con 12 o con 24 cuadros.
  - `type Medio = (s: Traje, i: number) => Rejilla | null`: el cuadro intermedio entre el cuadro clave `i` y el
    siguiente. En la entrada, el siguiente del 11 es el cuadro clave 0 del trabajo; en el trabajo, el 0. `null` repite
    el cuadro clave.
  - Cómo se dibuja un cuadro intermedio: lo que viaja 2 pixeles o más queda a medio camino; lo que aparece o se
    disuelve por partes va por la mitad; un cambio de color pasa por un color de la paleta del traje que quede en medio
    (la aguja verde pasa por amarillo antes del rojo); en una caminata, las dos patas quedan abajo. Lo demás repite.
  - `INTERMEDIOS_CYBER` e `INTERMEDIOS_CLASICO: Record<string, { entrada: Medio; trabajo: Medio }>`.
  - `armarEscenas(costumes, entradas, trabajo, intermedios = {})`: un traje con cuadros intermedios trae 24 cuadros por
    fase, y su cuadro `2i` es el cuadro clave `i`; sin ellos, 12, como hoy. `clave(cuadros, i)` da el cuadro clave `i`
    con 12 o con 24.
  - `cuadroDe(a, ms, cuadros: 12 | 24 = 12, soloClaves = false)`: un cuadro dura `ESCENA_MS / cuadros` (125 ms con 24).
    Con `soloClaves`, a 24 da solo cuadros pares: 4 por segundo.
  - `parpadeaEn(n, cuadros)`: el parpadeo sigue durando 250 ms: el cuadro 11 de 12, o el 22 y el 23 de 24.
  - `register.tsx`: `ESCENA_TIC_MS = 125`. En cada tic, un agente se repinta solo si su cuadro cambió; la ruleta y la
    mascota de la barra, solo cuando cambia el suyo, que sigue a 250 ms. Cada redibujo (1 s) deja a todos para repintar
    en el tic siguiente. Con más de `MAX_FLUIDOS = 12` agentes en curso, las escenas pasan a `soloClaves`. Es un resguardo:
    el motor no documenta cuántos `blit` por segundo aguanta la terminal.
  - Maqueta v5: `bun docs/diseno/exportar-escenas.ts` escribe los cuadros intermedios entre dos marcas de la maqueta. El
    vs muestra a cada traje que los tiene. Lo de la v4 queda igual.
- **Escenarios:** ninguno (no hay regla delicada).
- **Pruebas:**
  - `hooks/escenas.test.ts`:
    - `cada traje con escena trae 12 o 24 cuadros por fase, de 9 × 8` (reemplaza la de 12);
    - `a 24 cuadros, los cuadros pares son los 12 aprobados`;
    - `cuadroDe a 24 cuadros: uno cada 125 ms, y cada fase sigue durando 3 s`;
    - `cuadroDe con soloClaves: a 24 cuadros da solo cuadros pares`;
    - `el parpadeo dura 250 ms con 12 y con 24 cuadros`.
  - `hooks/intermedios.test.ts`:
    - `los cuatro del vs tienen 24 cuadros: astronauta, árbitro, motorista y blade runner`;
    - `el motorista entra deslizando de a 1 o 2 pixeles, no de a 3`;
    - `el blade runner entra de a 1 pixel y la lluvia cae de a 1 pixel por cuadro`;
    - `el árbitro entra corriendo sin pasos de más de 1 pixel`.
  - Juez: `bun docs/diseno/comparar-escenas.ts` → `fallos: 0` (los cuadros pares son los de la v4, y el bloque de la
    maqueta coincide con el mod).
  - Terminado: `claude plugin test plugins/savvy-progress` → 0 fallan (unas 104 pasan);
    `claude plugin validate plugins/savvy-progress` → sus líneas `error TS` son solo las 3 de `isCollapsed`.
- **Riesgos:**
  - Que el reloj de 125 ms no dé 8 tics parejos: `$.clock.every` acepta desde 1 ms, pero su precisión no está
    documentada. Es lo primero que se mide, antes de dibujar: si no da 8 tics por segundo parejos, se para y se vuelve a
    `ti-plan`.
  - Que la terminal no aguante el doble de repintados: el motor no documenta un tope para `blit`. Con el `blit` solo
    cuando cambia el cuadro, un agente pide unos 5 por segundo, porque buena parte de los cuadros intermedios repiten.
    Con más de 12 agentes, 4 por segundo. Se mira en el vs: JD lanza los 11 tipos, uno cada 5 s, y busca tirones.
  - Que el redibujo de cada segundo pinte un cuadro viejo después de un `blit` nuevo: un salto atrás, una vez por
    segundo. El repintado del tic siguiente lo corrige en 125 ms. Se mira en el vs, siguiendo a un personaje 10 s.
  - Que la terminal no muestre 8 cuadros por segundo parejos. Lo dice el vs: si no se ve más suave, JD no la acepta y no
    cambia nada.
  - Si el motor falla dos veces, se para y se vuelve a `ti-plan`.
- **Rama y PR:** `feat/cuadrilla-fluida-r1` → PR a `conaltura`. Lleva este plan. Si JD no acepta el vs, el PR se cierra
  sin fusionar.
- **Quién:** Claude: los cuadros intermedios son dibujo.
- **Revisión:** `ti-revisar`. El motor (`cuadroDe`, el tic, el `blit` solo con cambio y el tope) va con cuidado: un
  error ahí congela o hace temblar a todos los personajes.
- **Adversarial:** no. Es animación: no toca login, permisos, secretos, dinero, fechas ni cálculos de negocio.

### R2 · Los otros nueve del clásico, a 8 cuadros por segundo
- **Qué verás:** con `/estilo clásico`, los 11 personajes se mueven a 8 cuadros por segundo. El juez de peluca entra
  caminando de a 1 pixel, el vikingo cae de su salto en pasos más cortos y el mago se materializa en más pasos. La
  escena de trabajo del robot, la del capitán y la del vikingo se ven igual: sus cambios son de 1 pixel. En la maqueta,
  el vs suma a los nueve.
- **Qué falta:** los otros nueve del cyberpunk (R3).
- **Archivos:** modifica `hooks/intermedios-clasico.ts` (los cuadros intermedios de `explore`, `savvy-robot`,
  `savvy-heroe`, `savvy-capitan`, `savvy-safari`, `savvy-farero`, `savvy-mago`, `savvy-juez` y `savvy-vikingo`),
  `hooks/escenas-clasico.test.ts` (la prueba del vikingo lee el cuadro clave) y la maqueta (regenera el bloque). No toca
  `register.tsx` ni `escenas-clasico.ts`.
- **Contratos:** los de R1.
- **Escenarios:** ninguno.
- **Pruebas:** `clásico: los 11 trajes tienen 24 cuadros por fase`;
  `clásico: el juez de peluca entra sin pasos de más de 1 pixel`;
  `clásico: el capitán sigue sin levantar el sombrero en los 24 cuadros (D20)`. Terminado: los dos comandos de R1 → 0
  fallan, y el juez → `fallos: 0`.
- **Riesgos:** un cuadro intermedio que toque lo aprobado. La prueba de cuadros pares y el juez lo atrapan; lo demás se
  ve en el vs.
- **Rama y PR:** `feat/cuadrilla-fluida-r2` → PR a `conaltura`.
- **Quién:** Claude. `medir-saltos.ts` lista los saltos de cada personaje que piden cuadro intermedio.
- **Revisión:** `ti-revisar`.
- **Adversarial:** no. Es dibujo.

### R3 · Los otros nueve del cyberpunk, a 8 cuadros por segundo
- **Qué verás:** con `/estilo cyberpunk`, los 11 personajes se mueven a 8 cuadros por segundo. El brazo ciborg cae en
  pasos más cortos, la lluvia de código del netrunner baja de a 1 pixel y la guía de neón se materializa en más pasos.
  La escena de trabajo del fixer, la de la guía y la del ojo central se ven casi igual. El mod pasa a la versión 1.5.0.
- **Qué falta:** nada del alcance.
- **Archivos:** modifica `hooks/intermedios-cyber.ts` (los cuadros intermedios de `cyber-netrunner`, `cyber-brazo`,
  `cyber-cromo`, `cyber-fixer`, `cyber-camuflaje`, `cyber-guia`, `cyber-oraculo`, `cyber-juez` y
  `cyber-maelstrom-ojo`), `hooks/escenas-cyber.test.ts` (la prueba del camuflaje lee el cuadro clave), la maqueta
  (regenera el bloque) y `.claude-plugin/plugin.json` (`1.5.0-conaltura.1`). No toca `register.tsx` ni
  `escenas-cyber.ts`.
- **Contratos:** los de R1.
- **Escenarios:** ninguno.
- **Pruebas:** `cyberpunk: los 11 trajes tienen 24 cuadros por fase`;
  `cyberpunk: el brazo cae de a 1 o 2 pixeles por cuadro`;
  `cyberpunk: el camuflaje sigue invisible también en sus cuadros intermedios (D18)`. Terminado: los dos comandos de R1
  → 0 fallan, y el juez → `fallos: 0`.
- **Riesgos:** los de R2.
- **Rama y PR:** `feat/cuadrilla-fluida-r3` → PR a `conaltura`.
- **Quién:** Claude.
- **Revisión:** `ti-revisar`.
- **Adversarial:** no. Es dibujo.

## Requisitos
| Requisito | Rebanada |
|---|---|
| Las escenas de la terminal a 8 cuadros por segundo | R1 (motor y 4), R2 (9), R3 (9) |
| D21: los cuadros clave no cambian (cuadros pares) | R1, R2, R3 (prueba de cuadros pares y juez) |
| D22: el vs antes de seguir; si no gusta, no cambia nada | R1 (puerta) |
| Cada fase sigue durando 3 s y el parpadeo, 250 ms | R1 |
| Sin cargar la terminal: solo se repinta lo que cambia; con más de 12 agentes, 4 por segundo | R1 |
| Lo que no tiene escena sigue a 4 por segundo (barra, calavera, trajes de nivel) | R1 |
| D18 y D20 siguen en pie a 24 cuadros (camuflaje, capitán) | R2, R3 |

## Fuera del alcance
- **El escritorio y el modo `stage`:** siguen con la cuadrilla quieta (D19).
- **La mascota de la barra** y la ruleta siguen a 4 cuadros por segundo.
- **Redibujar los cuadros clave** o darles otro ritmo (D21).
- **Lo de 1 pixel:** un brillo, un parpadeo o un paso de 1 pixel no tiene cuadro intermedio. Suavizarlo pediría
  personajes más grandes que 9 × 8.

## Plan de pruebas
- En cada rebanada: `claude plugin test plugins/savvy-progress` → 0 fallan. `claude plugin validate
  plugins/savvy-progress` → hay que leer sus líneas `error TS`: solo quedan las 3 de `isCollapsed`. Y
  `bun docs/diseno/comparar-escenas.ts` → `fallos: 0`.
- Vista previa: la maqueta (sección «4 contra 8», con cámara lenta) y la terminal de JD: `/reload-plugins` con la rama
  de la rebanada y los 11 tipos de agente, uno cada 5 s. Para ver el de hoy junto al nuevo: `git switch conaltura` y
  `/reload-plugins`.
- Pre-mortem: si R1 tarda tres días, es por el reloj de 125 ms, por la carga de repintados o por el salto del redibujo
  de cada segundo. Por eso el reloj se prueba primero y `cuadroDe` es pura. Si R2 o R3 tardan, es por dibujar a mano
  sus cuadros intermedios (unos 62 y 89): `medir-saltos.ts` dice cuáles son, el resto repite, y casi todos salen de
  las mismas ayudas de los cuadros clave (`mover`, `disolver`, `poner`) con la mitad del paso.
