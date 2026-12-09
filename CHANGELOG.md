# Historial de cambios

Todos los cambios relevantes de la plataforma de integración continua de Estimador Pro.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa
[versionado semántico](https://semver.org/lang/es/): cada entrega del curso es una versión con su
tag en GitHub.

- **MAYOR**: cambios que rompen cómo se construye o se ejecuta la plataforma.
- **MENOR**: capacidades nuevas compatibles (un servicio, un pipeline, un servicio de CI).
- **PARCHE**: correcciones que no agregan funcionalidad.

## [1.2.0] - 2026-12-08 · Entrega final (Escenario 7)

### Agregado
- CircleCI como primer servicio de CI en la nube (`.circleci/config.yml`, en lugar de Travis CI):
  construye las dos imágenes, ejecuta las pruebas unitarias y la prueba de comunicación entre
  contenedores en cada push y pull request. Publica el reporte JUnit en la pestaña *Tests*.
- GitHub Actions como segundo servicio (en lugar de Codeship): el mismo flujo y, en `main` y en los
  tags `vX.Y.Z`, publica `estimador-pro-app` y `estimador-pro-storage` en GitHub Container Registry.
- Etapa `unit-report` en `app/Dockerfile`: deja las pruebas unitarias en formato JUnit para los tres
  servidores de CI.
- `CHANGELOG.md`, tags de versión por entrega y `.mailmap` para unificar la autoría de los commits.

### Cambiado
- Jenkins publica los resultados de las pruebas unitarias en *Test Result* (plugin JUnit) y ya no
  crea una imagen temporal para las pruebas.

### Corregido
- Build fallido controlado en la nube y su corrección (ver el historial de CircleCI y GitHub Actions).

## [1.1.0] - 2026-11-24 · Entrega 2 (Escenario 5)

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

[1.2.0]: https://github.com/elesAlexis/estimador-pro/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/elesAlexis/estimador-pro/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/elesAlexis/estimador-pro/releases/tag/v1.0.0
