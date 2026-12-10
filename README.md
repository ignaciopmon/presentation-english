# presentation-english

Web del equipo **Los Frikis** para el proyecto *Brexit: Promises and Machines* (2º GS DAM, inglés).
Una portada común y una página por persona, cada una en su carpeta.

## Estructura

```
presentation-english/
├── index.html        portada con enlace a las 5 páginas
├── shared/           estilos comunes de la portada
├── ignacio/          página de Ignacio
├── guille/           página de Guille
├── alvaro/           página de Álvaro
├── javi/             página de Javi
└── juan/             página de Juan
```

Cada carpeta personal tiene:

- `index.html` — la página de esa persona
- `assets/` — sus imágenes y archivos
- `skills/` — sus skills y prompts de IA
- `README.md`

## Reglas del equipo

1. Cada uno trabaja **solo dentro de su carpeta**. Así no hay conflictos al subir.
2. La raíz (`index.html`, `shared/`, este README) solo se cambia avisando al grupo.
3. Antes de empezar: `git pull`. Al terminar: `git add tu-carpeta`, `git commit`, `git push`.
4. Es una web estática: sin instalación. Abre `index.html` o publica con GitHub Pages
   (Settings → Pages → rama `main`, carpeta `/`).

## Primera subida

```
cd presentation-english
git init -b main
git add .
git commit -m "Estructura inicial del proyecto"
git remote add origin https://github.com/ignaciopmon/presentation-english.git
git push -u origin main
```
