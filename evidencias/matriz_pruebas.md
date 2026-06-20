# Matriz de pruebas

Completa esta tabla después de probar el proyecto.

| Nº | Caso de prueba | Datos usados | Resultado esperado | Resultado obtenido | ¿Aprobó? | Evidencia |
|---:|---|---|---|---|---|---|
| 1 | Enviar formulario vacío | Todos los campos vacíos | Mostrar errores y no guardar | Se muestran mensajes de error en cada campo y no se crea el registro | Sí | Captura de validación |
| 2 | Edad menor a 13 | Edad: 12 | Mostrar error de edad | El sistema bloquea el guardado y muestra el mensaje de edad | Sí | Captura de validación |
| 3 | Celular inválido | Celular: abc123 | Mostrar error de celular | El sistema identifica el formato incorrecto y no guarda | Sí | Captura de validación |
| 4 | Correo inválido | Correo: prueba | Mostrar error de correo | El correo es rechazado por formato inválido | Sí | Captura de validación |
| 5 | Registro correcto | Datos válidos | Guardar y mostrar en tabla | El registro se guarda y aparece en la tabla | Sí | Captura de registro exitoso |
| 6 | Registro duplicado | Mismo correo o celular | Bloquear duplicado | El sistema detecta el duplicado y no guarda el nuevo registro | Sí | Captura de duplicado |
| 7 | Buscar registro | Nombre o correo | Filtrar tabla | La tabla muestra solo los registros coincidentes | Sí | Captura del filtro |
| 8 | Exportar datos | Registros existentes | Descargar archivo | Se descarga el archivo JSON o CSV correctamente | Sí | Captura del navegador |
| 9 | Prueba responsive | Vista móvil | Diseño legible | La interfaz mantiene legibilidad y orden en pantalla pequeña | Sí | Captura móvil |
| 10 | Mejora incremental | Cambio realizado | Funciona sin dañar el sistema | El nombre con números se bloquea y el resto de funciones sigue operando | Sí | Captura de prueba nueva |
