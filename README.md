# Estimador Pro

Aplicación para planificar y dar seguimiento a proyectos de software mediante tareas, sprints y un cronograma de días hábiles.

## Funcionalidades

- Cronograma editable con festivos de Colombia y fechas programadas y reales.
- Seguimiento del avance de tareas y sprints, con filtro de pendientes.
- Dashboard operativo con indicadores y diagrama de Gantt por tarea.
- Informe de Avance con indicadores ejecutivos, ruta por sprint, módulos y detalle de trabajo.
- Exportación del informe de Avance a un HTML autónomo, listo para abrir o compartir sin instalar la aplicación.
- Guardado local, recuperación de datos e importación y exportación de respaldos JSON.
- Exportación del cronograma y su seguimiento a PDF.
- Conexión OAuth con GitLab, importación de issues y milestones, vista previa de cambios y comentarios en el informe de Avance.

## Entrega 1 · Escenario 3 con Docker

`app/` contiene el Dockerfile que compila el frontend con Node.js y arranca el servidor de Estimador Pro. `storage/` contiene una API en Python que guarda y lee respaldos en SQLite. Los dos servicios comparten la red `lab` de Docker Compose.

```mermaid
flowchart LR
  Browser["Navegador o PowerShell"] -->|"127.0.0.1:18082"| App["app:8080 · Estimador Pro"]
  App -->|"HTTP a storage:8081 por la red lab"| Storage["storage:8081 · API de respaldos"]
  Storage --> Data[("Volumen storage_data · SQLite")]
```

### 1. Configurar y construir

Abre Docker Desktop y ejecuta estos comandos en PowerShell desde la raíz del repositorio.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Completa `STORAGE_API_TOKEN` con un valor aleatorio. Puedes generar uno en PowerShell con `[guid]::NewGuid().ToString('N')`. Ambos servidores lo reciben como variable de entorno. `.env` queda excluido de Git y del contexto de compilación.

```powershell
docker build -f app/Dockerfile -t estimador-pro-app:escenario3 .
docker compose build
docker compose up -d --wait
docker ps --filter 'label=com.docker.compose.project=estimador-pro-escenario3'
docker network inspect estimador-pro-escenario3_lab
```

Abre `http://127.0.0.1:18082`. Si el puerto está ocupado, cambia `APP_PORT` en `.env`. Compose comprueba primero la salud de `storage` y después arranca `app`.

Si la compilación falla con `SELF_SIGNED_CERT_IN_CHAIN` y tu red usa una CA corporativa, usa el certificado público de la CA que ya confía tu equipo. Guárdalo en `.docker-local/npm-ca.pem` y pásalo a `docker build` con `--secret id=npm_ca,src=.docker-local/npm-ca.pem`. Para Compose, crea este `docker-compose.override.yml` local:

```yaml
services:
  app:
    build:
      secrets: [npm_ca]
secrets:
  npm_ca:
    file: ./.docker-local/npm-ca.pem
```

Docker monta la CA únicamente al instalar paquetes. Ambos archivos locales están excluidos de Git. Este ajuste depende de la red del equipo.

### 2. Guardar y leer un respaldo

1. En Estimador Pro, abre **Respaldos en SQLite** y pulsa **Guardar respaldo**.
2. Consulta el ID que devuelve la aplicación. Comprueba el nombre, los sprints y la descarga del JSON.
3. Ejecuta la prueba con datos ficticios y observa que el mismo ID aparece en la escritura y en la lectura.

```powershell
docker compose exec -T app node -e "require('node:dns').lookup('storage', (e, ip) => { if (e) throw e; console.log('storage ->', ip) })"
node scripts/verify-docker.mjs
```

El script necesita Node.js en el equipo. Si cambiaste `APP_PORT`, pásale la URL, por ejemplo `node scripts/verify-docker.mjs http://127.0.0.1:18083`. El `POST` debe devolver 201 y el `GET` debe devolver 200 con el mismo JSON. La aplicación usa `http://storage:8081` para ambos intercambios.

Para verificar el volumen, conserva el ID del respaldo ficticio, ejecuta `docker compose down` y vuelve a iniciar con `docker compose up -d --wait`. Consulta el mismo ID desde la página o con el siguiente comando.

```powershell
node scripts/verify-docker.mjs http://127.0.0.1:18082 <ID_DEL_RESPALDO>
```

Sustituye `<ID_DEL_RESPALDO>` por el UUID que devolvió la prueba. `docker compose down` conserva el volumen `storage_data`. `docker compose down -v` elimina los respaldos del volumen.

### 3. Verificar la integración continua

GitHub Actions construye las dos imágenes, levanta los servicios y ejecuta la prueba en cada push y pull request. El token se genera para cada ejecución. El resultado está en [Actions](https://github.com/elesAlexis/estimador-pro/actions).

## Entrega 2 · Integración continua con Jenkins

El servidor Jenkins está en `jenkins/`, separado de la aplicación. Su `docker-compose.yml` construye una imagen de `jenkins/jenkins:lts-jdk21` con el cliente de Docker y los plugins de `jenkins/plugins.txt` (Git, GitHub, Pipeline, Docker Pipeline, Credentials Binding y Timestamper). Guarda su configuración en el volumen `jenkins_home` y usa el Docker del host a través de `/var/run/docker.sock`.

```powershell
cd jenkins
docker compose up -d --build
docker compose exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

Abre `http://127.0.0.1:8080` (o el puerto definido en `JENKINS_PORT`), pega la contraseña inicial y crea tu usuario administrador. Si tu red inspecciona TLS, primero copia la CA en `jenkins/certs/` (ver `jenkins/certs/README.md`).

En **Manage Jenkins › Credentials › System › Global** crea la credencial `estimador-storage-token` de tipo *Secret text*, con un valor aleatorio como `[guid]::NewGuid().ToString('N')`. Después crea un ítem **Pipeline** con *Pipeline script from SCM* › Git, el repositorio `https://github.com/elesAlexis/estimador-pro.git`, la rama `*/main` y el *Script Path* `Jenkinsfile`.

El disparo automático está definido en el propio `Jenkinsfile` con `triggers { pollSCM('H/2 * * * *') }`: Jenkins consulta GitHub cada dos minutos aproximadamente y construye cuando encuentra un commit nuevo. Se usa Poll SCM y no un webhook porque Jenkins corre en `127.0.0.1` y GitHub no puede alcanzarlo. Jenkins solo conoce el disparador después de leer el `Jenkinsfile`, así que el primer build se lanza una vez con **Build Now**. Desde entonces, cada `git push` a `main` inicia un build solo, y su consola empieza con *Started by an SCM change*.

El `Jenkinsfile` tiene estas etapas:

| Etapa | Qué hace |
|---|---|
| Checkout | Clona el commit del build. |
| Build | `docker compose build` de `app` y `storage`, con etiquetas `jenkins-<número de build>`. |
| Test › Pruebas unitarias | `docker build --target unit-test` ejecuta `npm test` dentro de la imagen. |
| Test › Comunicación entre contenedores | Levanta los servicios con `--wait`. Desde `app` resuelve `storage` y llama a `http://storage:8081/health`. Luego un tercer contenedor en la red `lab` ejecuta `scripts/verify-docker.mjs` contra `http://app:8080`. |
| post | `always` muestra los registros si algo falló y retira contenedores, red, volumen e imágenes del build. `success`, `failure` y `aborted` informan el resultado. |

`docker-compose.ci.yml` solo lo usa Jenkins: cambia las etiquetas de las imágenes, no publica puertos en el host y entrega la CA opcional a `npm ci`. Cada build usa su propio proyecto de Compose (`estimador-ci-<número de build>`), así que no interfiere con la aplicación que tengas levantada en `18082`.

## Entrega final · Jenkins y dos servicios de CI en la nube

Cada `git push` a GitHub dispara tres pipelines que ejecutan el mismo flujo: construir las imágenes `app` y `storage`, correr las 212 pruebas unitarias con reporte JUnit y comprobar la comunicación cliente → `app` → `storage` → SQLite.

| Servidor | Archivo | Disparo | Resultado |
|---|---|---|---|
| Jenkins (local) | `Jenkinsfile` | Poll SCM cada ~2 min | Pestaña *Test Result* y vista por etapas |
| GitHub Actions (en lugar de Travis CI) | `.github/workflows/docker.yml` | Push y pull request | [Actions](https://github.com/elesAlexis/estimador-pro/actions) |
| CircleCI (en lugar de Codeship) | `.circleci/config.yml` | Push y pull request | [Pipelines](https://app.circleci.com/pipelines/github/elesAlexis/estimador-pro), pestaña *Tests* y publicación de imágenes |

```mermaid
flowchart LR
  Dev["git push"] --> GH["GitHub · elesAlexis/estimador-pro"]
  GH -->|"Poll SCM"| J["Jenkins local"]
  GH -->|"evento push / PR"| A["GitHub Actions"]
  GH -->|"webhook"| C["CircleCI"]
  J & A & C --> S["Build de app y storage → pruebas unitarias → prueba de comunicación"]
  C -->|"solo main, si todo pasa"| R["ghcr.io/elesalexis/estimador-pro-app y -storage"]
```

En `main`, y solo si construir y probar pasó, el job `publicar` de CircleCI sube las imágenes a GitHub Container Registry con las etiquetas `latest` y el SHA corto del commit. Usa dos variables de entorno del proyecto en CircleCI (**Project Settings › Environment Variables**), nunca guardadas en el repositorio: `GHCR_USER` (usuario de GitHub) y `GHCR_TOKEN` (token personal con el permiso `write:packages`).

```powershell
docker pull ghcr.io/elesalexis/estimador-pro-app:latest
docker pull ghcr.io/elesalexis/estimador-pro-storage:latest
```

Para CircleCI basta con iniciar sesión con GitHub en circleci.com, pulsar **Set Up Project** sobre `estimador-pro` y crear las dos variables. Las versiones de cada entrega están en [CHANGELOG.md](CHANGELOG.md) y en los tags `v1.0.0`, `v2.0.0` y `v3.0.0`.

## Desarrollo local

Requiere Node.js y npm.

```sh
npm install
npm run dev
```

## Verificación

```sh
npm test
npm run build
```

La aplicación utiliza React y Vite. Los datos del proyecto se guardan en el navegador. Para trasladarlos a otro equipo, utiliza un respaldo JSON.

El HTML se genera desde la vista **Avance**. Incluye los datos visibles en el informe y los comentarios públicos de GitLab que se hayan cargado. Las notas marcadas como internas no se incluyen en el archivo compartible.

## Configuración de GitLab

Copia `.env.example` como `.env` y completa únicamente valores públicos:

```env
VITE_GITLAB_URL=https://gitlab.miempresa.com
VITE_GITLAB_PROJECT=grupo/proyecto
VITE_GITLAB_CLIENT_ID=application_id_oauth
VITE_BASE_PATH=/ruta-pages/
```

Registra como URI de retorno la raíz exacta de desarrollo o de Pages. La aplicación OAuth debe ser pública/no confidencial, usar PKCE y tener alcance `api`. No agregues un Client Secret: las variables `VITE_` quedan incluidas en los archivos publicados. Los tokens se mantienen únicamente en memoria y se solicita conectar otra vez después de recargar.

La canalización `.gitlab-ci.yml` prueba y compila antes de ofrecer el despliegue manual de Pages. En un servidor propio deben estar habilitados Runner, Pages, HTTPS y el control de acceso correspondiente. La visibilidad privada del repositorio no garantiza por sí sola que Pages sea privado.

El repositorio contiene la aplicación y su documentación. Los datos de proyectos empresariales, respaldos y credenciales deben mantenerse fuera del repositorio público.
