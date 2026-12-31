# Alma 18 Kilates

[Tienda](https://alma-18-kilates.vercel.app) · [Panel de la dueña](https://alma-18-kilates-admin.vercel.app) · [Supabase](https://supabase.com/dashboard/project/ftlvziihzdgvunqumcwe) · [Vercel](https://vercel.com/camilol1099s-projects/alma-18-kilates)

## Administrar la tienda desde el celular

1. Abre el panel e ingresa como **Admin** con la clave inicial acordada. En el botón de la llave, elige una contraseña nueva y única. Guárdala en tu gestor de contraseñas.
2. Abre una joya y revisa nombre, descripción y disponibilidad. Introduce el precio en pesos colombianos, sin puntos ni comas. Con el precio vacío, el cliente puede pedir una cotización.
3. En **Nuevo producto**, elige la categoría, escribe los datos y añade al menos una foto. Puedes cargar hasta ocho fotos en JPG, PNG o WebP. Usa las flechas para cambiar el orden. La primera imagen es la portada.
4. Para variantes escribe, por ejemplo, `Rojo, Negro`. Cuando hay una foto por opción, coloca las imágenes en el mismo orden que las opciones.
5. Activa **Publicado en la tienda** cuando la ficha esté lista. Usa **Destacar** para colocarla al inicio y **Agotado** para suspender pedidos. Para retirar una ficha sin perderla, desmarca **Publicado**. Guarda los cambios y actualiza la tienda.
6. Utiliza **Salir** al terminar en equipos compartidos. Si olvidas la contraseña, un responsable del proyecto puede restablecerla en Supabase Auth. El identificador de acceso es interno y no recibe correo.

Las fotos que se suben a Storage son públicas. Sube únicamente material comercial. Retirar una foto de la ficha no borra el archivo del almacenamiento. Los originales optimizados de Facebook viven en `public/alma`. Las nuevas imágenes se convierten en el navegador y se guardan en el bucket `alma-fotos`. Las portadas de categorías y las campañas se administran en `src/Store.jsx`.

## Pedidos

La bolsa y los favoritos se guardan en el navegador. El enlace a WhatsApp prepara la lista de piezas, variantes, cantidades, nota y enlaces individuales para el número +57 316 317 3950. El cliente revisa y envía el mensaje. La tienda acuerda disponibilidad, pago y entrega en el chat. No hay pasarela de pago, reserva de stock ni registro de pedidos en la base de datos.

Los nombres y textos iniciales se redactaron a partir de las imágenes y publicaciones. Verifica las combinaciones y la disponibilidad con la dueña. El catálogo inicial no asigna precios aproximados.

## Desarrollo

Se usaron Node 24, Vite y React. Ejecuta `npm ci`, `npm run dev` y abre la ruta `/admin` para el panel local. Conecta a la base real. Evita pruebas con datos de clientes y utiliza borradores. Las pruebas unitarias de `npm test` son locales. `npm run build` genera la versión optimizada en `dist`. Cada push a la rama `main` de [GitHub](https://github.com/camilol1099/Alma) publica el sitio automáticamente en Vercel.

La migración `supabase/001_alma.sql` ya está aplicada. La tabla `alma_productos` exige políticas RLS. La lectura pública solo muestra filas publicadas y la escritura requiere el UID de la dueña. Para cambiar de cuenta hay que actualizar las políticas, el UID y el identificador del panel. No guardes claves privadas en el código. El valor de `publicKey` de `lib/config.js` es la clave publicable.

## Comprobaciones del catálogo

### GitHub Actions

El workflow [Latido de Supabase](.github/workflows/latido.yml) programa tres lecturas diarias a las 02:17, 10:17 y 18:17 UTC. Cada ejecución consulta directamente a Supabase con `GET /rest/v1/alma_productos?select=id&limit=1`. La política de lectura pública limita el resultado a productos publicados. Una lista vacía también es válida. El workflow no imprime la respuesta.

1. En **Settings → Secrets and variables → Actions**, crea los secretos de repositorio `SUPABASE_URL` (URL HTTPS del proyecto en `supabase.co`) y `SUPABASE_PUBLISHABLE_KEY` (clave publicable del mismo proyecto). No uses una clave de servidor ni `service_role`.
2. Incorpora el workflow a la rama predeterminada y comprueba que GitHub Actions esté habilitado.
3. En **Actions → Latido de Supabase → Run workflow**, ejecuta una prueba manual. Esta prueba añade una lectura. Busca el mensaje «Lectura del catálogo correcta.» y comprueba después que aparezcan ejecuciones programadas.

Si el cron de Vercel también está activo, habrá seis lecturas programadas al día entre ambos servicios. Una lectura correcta no garantiza que Supabase la cuente como actividad ni que evite una pausa.

### Vercel Cron

Vercel Cron ejecuta `/api/latido` tres veces al día, a las 06:15, 14:15 y 22:15 UTC, equivalentes a la 1:15 a. m., 9:15 a. m. y 5:15 p. m. en Colombia. El plan Hobby permite una ejecución diaria por tarea, por eso hay tres tareas. La ejecución puede desplazarse dentro de la hora según el plan. Consulta como máximo un identificador de producto y devuelve 503 si la base de datos no responde. La variable secreta `CRON_SECRET` debe existir en producción. Para rotarla, configura un nuevo valor aleatorio en Vercel y publica de nuevo. Revisa las ejecuciones en Cron Jobs y los registros del proyecto. La comprobación reduce el riesgo de inactividad y no garantiza que el plan gratuito nunca se pause.

Consulta la [política de inactividad de Supabase](https://supabase.com/docs/guides/platform/going-into-prod) y la [gestión de tareas de Vercel](https://vercel.com/docs/cron-jobs/manage-cron-jobs).
