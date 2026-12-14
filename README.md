# Vértice 3D · Fundamentos de modelado en Blender

## Descripción
Sitio web educativo, visual e interactivo para principiantes sin conocimientos previos. Pertenece a la asignatura de **Dibujo Técnico (Tercero de Bachillerato)** y se organiza en tres etapas: **Aprender, Practicar y Evaluar**.

## Objetivo
Que el estudiante reconozca la interfaz de Blender, navegue en el espacio 3D, comprenda los ejes X, Y y Z, aplique las transformaciones básicas y modele un objeto sencillo, relacionándolo con las vistas de alzado, planta y perfil.

## Tecnologías utilizadas
- HTML5 semántico
- CSS3 (variables, Grid, Flexbox y media queries)
- JavaScript sin librerías ni frameworks
- SVG para el logotipo y las figuras 3D (proyección ortográfica calculada en JavaScript)
- Google Fonts: Space Grotesk y Atkinson Hyperlegible

## Funcionalidades implementadas
- 14 secciones de contenido
- Diseño adaptable a PC, tablet y celular
- Modo claro y oscuro (recuerda la elección)
- Barra de progreso de lectura y sección actual resaltada en el menú
- Buscador de atajos con filtro por categoría
- Tarjetas desplegables
- Esquema interactivo de la interfaz
- Visor de práctica de navegación (rotar, desplazar, zoom y vistas)
- Explorador de ejes, modos de trabajo y componentes de malla
- Simulador de transformaciones con tres retos y botón de reinicio
- Evaluación de 10 preguntas con validación, nota sobre 10, retroalimentación y reinicio

## Estructura
```
blender-basico/
├── index.html
├── css/estilos.css
├── js/script.js
├── img/          (capturas del tutorial: paso-1.png … paso-6.png)
├── assets/       (logotipo y otros recursos)
└── README.md
```

## Cómo usarlo
Abre `index.html` en un navegador actualizado. No necesita instalación ni servidor.

## Publicación en GitHub Pages
1. Crea un repositorio público en GitHub, por ejemplo `blender-basico`.
2. Sube el **contenido** de esta carpeta, de modo que `index.html` quede en la raíz del repositorio.
3. Entra en **Settings › Pages**.
4. En *Source* elige **Deploy from a branch**; selecciona la rama `main` y la carpeta `/ (root)`. Guarda.
5. Espera unos minutos y copia el enlace publicado.

**Enlace del sitio:** `https://TU-USUARIO.github.io/blender-basico/` *(reemplazar)*

## Personalización
- Datos del autor: sección 14 de `index.html` (comentario `EDITA AQUÍ`).
- Preguntas: lista `PREGUNTAS` en `js/script.js`.
- Atajos: lista `ATAJOS` en `js/script.js`.
- Colores: variables al inicio de `css/estilos.css`.

## Autor
[Tu nombre] · [Curso y paralelo]
