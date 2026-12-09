# Historial de cambios

Todos los cambios relevantes de la plataforma de integración continua de Estimador Pro.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa
[versionado semántico](https://semver.org/lang/es/): cada entrega del curso es una versión con su
tag en GitHub.

- **MAYOR**: cambia cómo se construye, se prueba o se entrega la plataforma (cada entrega del
  curso agrega un requisito nuevo para ejecutarla: Docker, luego un servidor Jenkins con su
  credencial, luego servicios en la nube y un registro de imágenes).
- **MENOR**: capacidades nuevas compatibles con la forma de ejecutarla.
- **PARCHE**: correcciones que no agregan funcionalidad.

## [3.0.0] - 2026-12-08 · Entrega final (Escenario 7)

### Agregado
- GitHub Actions como primer servicio de CI en la nube (en lugar de Travis CI): construye `app` y
  `storage`, ejecuta las 212 pruebas unitarias y la prueba de comunicación `app` -> `storage` en cada
  push y pull request, sin la CA local (`npm_ca`).
- CircleCI como segundo servicio (`.circleci/config.yml`, en lugar de Codeship), con ejecutor
  `machine` Ubuntu: el mismo flujo y, solo en `main` y si las pruebas pasan, publica
  `ghcr.io/elesalexis/estimador-pro-app` y `ghcr.io/elesalexis/estimador-pro-storage` con las
  etiquetas `latest` y el SHA corto del commit (credenciales `GHCR_USER` y `GHCR_TOKEN`).
- Etapa `unit-report` en `app/Dockerfile` y `scripts/junit-suites.mjs`: dejan las pruebas en formato
  JUnit válido para Jenkins (*Test Result*) y CircleCI (*Tests*).
- `CHANGELOG.md`, tags de versión por entrega y `.mailmap` para unificar la autoría de los commits.

### Cambiado
- Jenkins publica los resultados de las pruebas unitarias en *Test Result* (plugin JUnit) y ya no
  crea una imagen temporal para las pruebas.

### Corregido
- Build fallido controlado: `41b3f37` cambió `getNextSprintName` para contar sprints y las pruebas
  unitarias fallaron en GitHub Actions (#17), CircleCI (job #4) y Jenkins (#7), sin publicar imágenes.
  `43a224a` lo revirtió y los tres volvieron a verde (#18, jobs #6 y #7, build #8).
- CircleCI rechazaba el reporte JUnit de `node:test` (`invalid testsuites element: testcase`).

## [2.0.0] - 2026-11-24 · Entrega 2 (Escenario 5)

### Agregado
- Servidor Jenkins en contenedor (`jenkins/`) con el cliente de Docker y los plugins de Git, GitHub,
  Pipeline, Docker Pipeline, Credentials Binding y Timestamper.
- `Jenkinsfile` declarativo: Checkout, Build, pruebas unitarias y comunicación entre contenedores, con
  limpieza garantizada en `post`.
- `docker-compose.ci.yml`: etiquetas por build, sin puertos publicados y CA opcional para `npm ci`.
- Disparo automático con Poll SCM cada ~2 minutos.

### Corregido
- Build fallido controlado: `app` apuntaba a un servicio inexistente (`a43bcb0`) y se revirtió
  (`14de5e8`).

## [1.0.0] - 2026-11-10 · Entrega 1 (Escenario 3)

### Agregado
- Contenedor `app`: compila el frontend con Node.js y sirve Estimador Pro.
- Contenedor `storage`: API en Python que guarda y lee respaldos en SQLite sobre un volumen.
- Red `lab` de Docker Compose y healthchecks: `app` arranca cuando `storage` está sano.
- Prueba de comunicación `scripts/verify-docker.mjs` (POST y GET del mismo respaldo).
- Primer flujo de GitHub Actions que construye y prueba los dos servicios.

[3.0.0]: https://github.com/elesAlexis/estimador-pro/compare/v2.0.0...v3.0.0
[2.0.0]: https://github.com/elesAlexis/estimador-pro/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/elesAlexis/estimador-pro/releases/tag/v1.0.0
