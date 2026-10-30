# Dirección de diseño: Alien Ice Cocktails

## v2: "Discoteca neón inmersiva" (aprobada por el cliente el 30-oct-2026)
La v1 (negro plano y minimal) se descartó: "se ve vacío / plano" y "no se parece a la marca".
La v2 recrea **el local**: oscuridad con neón verde, letreros de neón encendidos, la mesa
iluminada desde abajo y el vaso real con su etiqueta lima.

### Elementos de marca (de la foto del local y del producto)
- **Letrero de neón**: tubo verde y un acento rosado/morado (el alien de neón de la pared).
  Los titulares principales son letreros encendidos: texto con brillo de tubo y un encendido
  con parpadeo **una sola vez** al cargar.
- **Vaso real**: el vaso 3D (y sus renders por sabor en `public/cups`) es el protagonista de la
  carta. Nada de íconos tipo emoticón para productos con vaso.
- **Luz de mesa**: cada vaso descansa sobre un halo de luz del color de su sabor, como sobre la
  mesa iluminada.
- **Neblina**: fondo con brillos verdes difusos y grano fino, nunca negro plano.

### Color
| Token | Hex | Uso |
|---|---|---|
| `void` | `#000A14` | Fondo base |
| `neon` | `#00E600` | Tubo de neón, acción principal (texto encima `void`) |
| `alien` | `#32DC6E` | Brillos, estados activos |
| `lime` | `#B9EC5C` | Etiqueta del vaso, detalles de marca |
| `pink` | `#FF4FD8` | Segundo neón (letrero del alien), promos |
| `ink` | `#FAFAFA` | Texto |
| Sabores | ver seed | Halos y acentos por producto |

Contraste: el texto de lectura siempre es `ink`/`ink-muted` sobre fondo oscuro. El brillo de
neón es decoración: el carácter debajo mantiene el contraste AA.

### Tipografía
- **Unbounded 900** en letreros (como "ALIEN" del logo) · **Kaushan Script** en el acento de
  neón rosado (como "Cocktails") · **Manrope** para leer.

### Movimiento
- Un momento orquestado: el letrero se enciende al cargar y el rayo abduce el vaso.
- El resto responde a acciones (elegir sabor, agregar). Con movimiento reducido: sin parpadeo
  ni giros automáticos; el 3D se ve quieto.

### Voz
Cercana, paisa suave, humor espacial con medida. Botones que dicen qué pasa.

---
## v1 (archivada)
Negro plano, tipografía gigante y el verde solo para acciones. Descartada por el cliente.
