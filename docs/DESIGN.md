# Dirección de diseño — Alien Ice Cocktails

## Idea central: "el rayo de abducción"

El mundo de la marca es un local oscuro iluminado con neón verde, un ovni y un vaso de icopor con granizado de color. El elemento memorable es **el rayo del ovni**, un cono de luz que "abduce" el vaso. Aparece en tres momentos y en ningún otro lugar:

1. el hero (el vaso flota dentro del rayo),
2. al agregar al carrito (el producto sube por el rayo hacia el ícono del carrito),
3. la confirmación del pedido (el ovni se lleva el pedido).

Todo lo demás es callado y disciplinado: negro azulado, tipografía fuerte y el **color de cada sabor** como único acento variable.

## Revisión contra el brief (qué cambié y por qué)

- _Riesgo:_ negro + un solo verde ácido es una plantilla muy vista. El brief lo exige, así que se mantiene, pero **el verde neón queda para acciones y marca**. La variedad cromática la ponen los sabores (fresa, uva, mora azul, maracuyá…): la carta se ve como un espectro de líquidos sobre la noche, no como una web monocromática.
- _Riesgo:_ las tarjetas idénticas tipo SaaS. Cambio: la carta en móvil es una **lista de filas**, con el vaso teñido del color del sabor, nombre y precio. La tarjeta grande se reserva para el Granizado Galáctico.
- _Riesgo:_ etiquetas en mayúsculas sobre cada título, separadores "·", flechas "→" en botones. **Prohibidos.** Las mayúsculas solo viven en el titular display (como "ALIEN" en el logo).
- _Riesgo:_ el script como acento de una palabra en el titular. Kaushan Script **solo en el lockup de marca** ("Cocktails") y en una frase firma por pantalla, nunca dentro de un titular.

## Color

| Token    | Hex       | Rol                                                                           |
| -------- | --------- | ----------------------------------------------------------------------------- |
| `void`   | `#000A14` | Fondo. Negro azulado del logo (no `#111`)                                     |
| `carbon` | `#2A2A2A` | Superficies secundarias (carta impresa)                                       |
| `neon`   | `#00E600` | Acción principal y marca. Texto encima siempre `void`                         |
| `alien`  | `#32DC6E` | Hover/estado activo, rayo                                                     |
| `lilac`  | `#E8A6E6` | Promos (2x1 miércoles) y "sabor del mes". Viene del vaso del alien en el logo |
| `ink`    | `#FAFAFA` | Texto                                                                         |
| Sabores  | ver seed  | Acento por producto (vaso, borde activo, brillo)                              |

Contraste: `neon` sobre `void` ≈ 11:1 (ok cualquier tamaño). `ink-muted #B8C7BF` sobre `void` ≥ 7:1. Nunca texto blanco sobre `neon`.

## Tipografía

- **Unbounded 900**: titulares, en mayúsculas, interletrado −2 %, interlineado 0,9. El tipo es la imagen: titulares grandes y apilados.
- **Kaushan Script**: lockup de marca y una frase firma.
- **Manrope 400/600/800**: texto, precios (cifras tabulares), UI.
- Escala (móvil → escritorio): 14 · 16 · 20 · 28 · 40 · 64/96. Líneas de texto de 60–70 caracteres como máximo.

## Layout

Móvil primero, columna única, alineado a la izquierda. El centro se reserva para el vaso del hero.

```
┌──────────────────────────┐
│ logo        Mesa 12  🛒 2 │  header fijo, translúcido
├──────────────────────────┤
│ ABDUCE                   │
│ TU GRA-                  │  titular apilado gigante
│ NIZADO     ╱▔▔╲  (ovni)  │
│           ╱ ▓▓ ╲  rayo   │
│          ╱  🥤  ╲ + vaso │
│ [ Pedir ahora ] Ver carta │
├──────────────────────────┤
│ 2x1 todos los miércoles  │  franja lilac
├──────────────────────────┤
│ Elige tu sabor           │
│ ● ● ● ● ● ● ● ● ●  ⟶     │  espectro deslizable de 9 sabores
├──────────────────────────┤
│ ¿Cómo lo quieres?        │
│ Domicilio | Recoger | Mesa│  segmentado, no pasos numerados
├──────────────────────────┤
│ Visítanos · horario hoy  │
└──────────────────────────┘
          [🛒 Ver pedido $27.000]  barra inferior fija cuando hay carrito
                         (WhatsApp)  burbuja flotante, encima de la barra
```

## Movimiento

- Un único momento orquestado: la entrada del hero (el rayo se enciende y el vaso sube).
- El resto del movimiento responde a acciones: agregar, abrir la hoja de opciones, cambiar de sabor.
- Sin fade-up por sección ni hover animado en cada tarjeta.
- `prefers-reduced-motion`: todo pasa a cambios instantáneos y el rayo queda estático.

## Voz

Cercana, paisa suave, humor espacial con medida. Los botones dicen qué pasa: "Agregar al pedido", "Confirmar pedido". Los errores explican qué pasó y cómo arreglarlo, sin disculparse.
