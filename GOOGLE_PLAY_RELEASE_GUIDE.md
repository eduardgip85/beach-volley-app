# Guia de publicacion y actualizaciones de Sandset en Google Play

Esta guia sirve como referencia para preparar Sandset para Google Play y para
publicar futuras versiones despues de modificar la aplicacion.

## Estado actual del proyecto Android

- Nombre: `Sandset`
- Package Android: `app.sandset.mobile`
- Configuracion Capacitor: `capacitor.config.ts`
- Configuracion de version Android: `android/app/build.gradle`
- `versionCode` actual: `1`
- `versionName` actual: `1.0`
- API objetivo: `36`
- Firebase y notificaciones push configuradas
- Iconos y splash Android preparados
- Eliminacion de cuenta disponible dentro de la app y mediante pagina publica

El package `app.sandset.mobile` debe considerarse definitivo. Google Play no
permite cambiar el package de una aplicacion publicada.

## Plan futuro: contenido generado por usuarios

Sandset contiene contenido generado por usuarios:

- Perfiles publicos.
- Eventos.
- Ideas.
- Mensajes del chat de eventos.

Actualmente existen terminos de uso, moderacion administrativa de ideas,
capacidad administrativa para eliminar eventos y chats privados temporales.
Antes de solicitar una publicacion abierta en produccion, conviene completar
las siguientes herramientas.

### 1. Sistema de denuncias

Anadir una accion `Denunciar` en:

- Perfil publico de un jugador.
- Detalle de un evento.
- Cada idea.
- Cada mensaje del chat.

Motivos recomendados:

- Spam o contenido enganoso.
- Acoso o comportamiento ofensivo.
- Contenido inapropiado.
- Evento peligroso o fraudulento.
- Otro motivo, con explicacion opcional.

Tabla central recomendada:

```text
content_reports
- id
- reporter_id
- reported_user_id
- target_type: user | event | idea | chat_message
- target_id
- reason
- details
- content_snapshot
- status: pending | reviewing | resolved | dismissed
- admin_notes
- created_at
- resolved_at
```

`content_snapshot` permite que administracion revise el contenido denunciado
aunque el mensaje o contenido original se elimine posteriormente.

### 2. Bloqueo de usuarios

Anadir `Bloquear jugador` desde el perfil publico y mensajes del chat.

Al bloquear:

- Cancelar o eliminar la relacion de amistad.
- Impedir nuevas solicitudes, invitaciones y notificaciones entre ambos.
- Ocultar al usuario bloqueado de busquedas y recomendaciones.
- Ocultar sus mensajes para quien lo bloqueo.
- Ocultar sus eventos del descubrimiento personal cuando sea posible.

El bloqueo no debe modificar resultados competitivos, historial ni
responsabilidades ya existentes en eventos compartidos.

Anadir tambien:

```text
Ajustes > Privacidad > Usuarios bloqueados
```

Desde esa pantalla se podran consultar y desbloquear usuarios.

### 3. Moderacion para administradores

Anadir una seccion:

```text
Admin > Reports
```

Debe incluir:

- Buscador.
- Filtros por estado, motivo y tipo de contenido.
- Contador de denuncias pendientes.
- Informacion del denunciante, usuario denunciado y contenido.
- Acciones para descartar, resolver, ocultar o eliminar contenido.
- Notas internas.
- Historial de decisiones.

Para mensajes del chat, administracion deberia revisar solamente el snapshot
del mensaje denunciado, no conversaciones privadas completas.

### 4. Aceptacion explicita de terminos

Anadir al registro:

```text
[ ] Acepto los Terminos de uso y la Politica de privacidad
```

Guardar en el perfil:

```text
terms_accepted_at
terms_version
```

Actualizar los terminos explicando denuncias, bloqueos y medidas de
moderacion.

### Orden recomendado de implementacion UGC

1. Tabla y flujo de denuncias.
2. Bloqueo de usuarios.
3. Seccion `Admin Reports`.
4. Aceptacion explicita de terminos.
5. Actualizacion de terminos y politica de privacidad.
6. Pruebas completas de denuncia, bloqueo y moderacion.

## Primera publicacion en Google Play

### 1. Preparar la aplicacion

Desde la carpeta `beach-volley-app`:

```powershell
npm install
npm run build
npx cap sync android
npx cap open android
```

Probar en un dispositivo o emulador:

- Registro, login, logout y recuperacion de contrasena.
- Onboarding.
- Crear, editar, descubrir y unirse a eventos.
- Amigos.
- Ideas.
- Chat.
- Ranking y resultados competitivos.
- Notificaciones dentro de la app y push.
- Ajustes, privacidad y eliminacion de cuenta.
- Navegacion atras de Android.
- Diseno responsive.

### 2. Crear la clave de subida

En Android Studio:

1. Abrir `Build > Generate Signed Bundle / APK`.
2. Seleccionar `Android App Bundle`.
3. Seleccionar el modulo `app`.
4. Pulsar `Create new`.
5. Guardar la clave fuera del repositorio.
6. Usar un alias como `sandset-upload`.
7. Guardar las contrasenas en un gestor de contrasenas.
8. Seleccionar la variante `release`.
9. Generar el bundle.

Ejemplo de ubicacion segura:

```text
C:\Users\eduar\SandsetKeys\sandset-upload-key.jks
```

No perder nunca:

- Archivo `.jks`.
- Alias.
- Contrasena del keystore.
- Contrasena de la clave.

No subir estos datos a GitHub ni guardarlos dentro del proyecto.

El bundle normalmente se genera en:

```text
android/app/release/app-release.aab
```

### 3. Crear la aplicacion en Play Console

En <https://play.google.com/console>:

1. Crear una aplicacion llamada `Sandset`.
2. Elegir idioma predeterminado.
3. Indicar que es una aplicacion gratuita.
4. Configurar un email real de soporte.
5. Activar Play App Signing.
6. Subir primero el `.aab` a una prueba interna.

### 4. Completar la ficha

Preparar:

- Icono de Play Store de `512 x 512`.
- Grafico destacado de `1024 x 500`.
- Capturas reales de movil.
- Descripcion corta.
- Descripcion completa.
- Email de soporte.
- URL publica de privacidad.
- URL publica para solicitar eliminacion de cuenta.

Completar tambien:

- Seguridad de datos.
- Clasificacion de contenido.
- Publico objetivo.
- Declaracion de anuncios.
- Acceso de la aplicacion y cuenta de prueba para el revisor.
- Declaracion de contenido generado por usuarios.

### 5. Publicar primero en pruebas

Orden recomendado:

1. Prueba interna.
2. Prueba cerrada con jugadores reales.
3. Produccion cuando los flujos criticos esten validados.

Si Google exige una prueba cerrada para la cuenta de desarrollador, mantener
el numero de testers y dias consecutivos indicados por Play Console antes de
solicitar acceso a produccion.

## Como publicar una actualizacion despues de modificar Sandset

### 1. Identificar que tipo de cambio se ha realizado

#### Cambio solamente de Supabase

Ejemplos:

- Politicas RLS.
- Funciones SQL.
- Triggers.
- Edge Functions.
- Correcciones de datos.

Normalmente no requiere publicar un nuevo `.aab` si la aplicacion instalada ya
sabe utilizar ese comportamiento. Se debe:

1. Ejecutar la migracion SQL correspondiente.
2. Desplegar las Edge Functions modificadas.
3. Probar la app instalada desde Google Play.

#### Cambio web, React, Capacitor o Android

Ejemplos:

- Cambios visuales.
- Nuevas pantallas.
- Cambios de logica del frontend.
- Nuevos plugins Capacitor.
- Cambios de permisos Android.
- Cambios de iconos, splash o Firebase.

Requiere generar y subir un nuevo `.aab`.

### 2. Ejecutar migraciones y backend

Si la version incluye SQL o Edge Functions, desplegarlos antes o de forma
coordinada con la nueva version movil.

Ejemplo de despliegue de Edge Function:

```powershell
npx supabase functions deploy NOMBRE_FUNCION --no-verify-jwt
```

Evitar eliminar columnas, tablas o comportamientos que todavia utilicen
versiones antiguas instaladas por usuarios. Primero publicar codigo compatible
y retirar lo antiguo en una version posterior.

### 3. Incrementar la version Android

Editar `android/app/build.gradle`:

```gradle
defaultConfig {
    versionCode 2
    versionName "1.1.0"
}
```

Reglas:

- `versionCode` debe aumentar en cada subida a Google Play.
- Nunca reutilizar un `versionCode`.
- `versionName` es el nombre visible para usuarios.

Ejemplos:

```text
Primera publicacion: versionCode 1, versionName 1.0.0
Correccion pequena:   versionCode 2, versionName 1.0.1
Nueva funcionalidad:  versionCode 3, versionName 1.1.0
Cambio grande:        versionCode 4, versionName 2.0.0
```

### 4. Validar antes del build

```powershell
npm install
npx tsc -b --pretty false
npm run lint
npm test -- --run
npm run build
```

Si alguna prueba no puede ejecutarse por un problema local, documentar el
motivo y comprobar manualmente los flujos afectados.

### 5. Sincronizar Android

Despues de cada build web que se vaya a publicar:

```powershell
npx cap sync android
```

`cap sync` copia el build web a Android y sincroniza plugins nativos.

### 6. Probar la version release

Antes de subir el bundle:

1. Abrir Android Studio:

```powershell
npx cap open android
```

2. Probar en dispositivo o emulador.
3. Comprobar inicio de sesion, navegacion, enlaces, push y flujos modificados.
4. Revisar que no haya errores relevantes en Logcat.

La compilacion `release` puede comportarse de forma distinta a `debug`, por lo
que conviene instalar una build release antes de subirla.

### 7. Generar el nuevo `.aab`

En Android Studio:

1. `Build > Generate Signed Bundle / APK`.
2. `Android App Bundle`.
3. Elegir el keystore de Sandset ya existente.
4. Usar el mismo alias y contrasenas.
5. Seleccionar `release`.
6. Generar el bundle.

No crear un keystore distinto para cada version.

### 8. Subir la nueva version

En Play Console:

1. Abrir el canal correspondiente: prueba interna, cerrada o produccion.
2. Crear una nueva version.
3. Subir el nuevo `.aab`.
4. Escribir notas de version ES/EN.
5. Revisar avisos y errores de Play Console.
6. Publicar primero a testers.
7. Promover a produccion tras validar.

Ejemplo de notas:

```text
ES:
- Nuevo centro de notificaciones.
- Mejoras visuales y de rendimiento.
- Correcciones de estabilidad.

EN:
- New notification center.
- Visual and performance improvements.
- Stability fixes.
```

### 9. Verificar despues de publicar

Instalar o actualizar Sandset desde Google Play y comprobar:

- La version visible es la esperada.
- Login y sesion funcionan.
- Push funciona.
- Deep links abren la pantalla correcta.
- Los cambios de Supabase son compatibles.
- No aparecen errores nuevos.

## Checklist rapida para cada version

- [ ] Cambios revisados.
- [ ] SQL y Edge Functions preparados.
- [ ] `versionCode` incrementado.
- [ ] `versionName` actualizado.
- [ ] TypeScript, lint y tests ejecutados.
- [ ] Build web generado.
- [ ] `npx cap sync android` ejecutado.
- [ ] Version probada en Android.
- [ ] `.aab` firmado con el keystore original.
- [ ] Notas ES/EN preparadas.
- [ ] `.aab` subido primero a testing.
- [ ] Actualizacion instalada desde Google Play y verificada.

## Archivos y secretos que nunca deben subirse

- Keystore `.jks` o `.keystore`.
- Contrasenas del keystore.
- `android/app/google-services.json`.
- JSON de cuenta de servicio Firebase.
- Secretos de Supabase.
- Claves de firma.

Antes de cada commit:

```powershell
git status
```

## Documentacion relacionada

- Configuracion Android, Firebase y push:
  `MOBILE_ANDROID_SETUP.md`
- Firma de aplicaciones Android:
  <https://developer.android.com/studio/publish/app-signing>
- Politica de contenido generado por usuarios:
  <https://support.google.com/googleplay/android-developer/answer/9876937>
- Seguridad de datos:
  <https://support.google.com/googleplay/android-developer/answer/10787469>

