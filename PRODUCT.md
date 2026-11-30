# Product

<!-- impeccable:product-schema 1 -->

> Todo lo de este archivo sale de la guía de producto «Altair Health · Consultorio digital para Venezuela», de AGENTS.md y de CONTEXTO-DGP.md. No hubo ronda de preguntas (el dueño pidió decidir sin preguntar); lo inferido está marcado como *(inferido)*.

## Platform

web

## Stack

Sitio estático (HTML, CSS y JS sin framework) publicado con GitHub Pages en altairhealth.dgp-link.com. La Etapa 0 es un prototipo navegable con datos ficticios en el navegador (sin servidor). Las etapas 1 en adelante necesitarán base de datos relacional, autenticación, almacenamiento privado y PDFs en servidor: esa arquitectura queda por decidir.

## Users

- **Médico independiente** de medicina general o interna en Venezuela, con una asistente. Paga la suscripción mensual. Atiende en consultorio propio, revisa todo desde el teléfono entre pacientes y desde la laptop al cierre del día.
- **Asistente** del consultorio: da de alta pacientes, carga resultados para revisión, maneja la agenda. No aprueba ni publica documentos clínicos.
- **Paciente**: entra con su cédula y una contraseña propia para descargar informes, resultados y récipes publicados para él. Usa sobre todo el teléfono.
- **Visitante**: abre la página pública del médico y reserva un turno con un contacto verificado, sin cuenta clínica.
- **Administrador de plataforma**: verifica médicos, gestiona planes y atiende soporte con acceso clínico excepcional y auditado.

## Product Purpose

Altair Health es un consultorio digital por suscripción: página pública del médico con agenda, historia clínica privada, documentos en PDF (récipe, órdenes, informes, constancias) y un portal donde el paciente descarga lo que el médico publica. Éxito de la primera entrega: un médico publica su página, un paciente reserva, el médico registra la visita, genera el récipe para imprimir, publica un resultado y el paciente lo descarga desde su teléfono con su cédula.

## Positioning

Hecho para Venezuela: habla español venezolano («récipe», cédula V/E), muestra horas en America/Caracas, piensa en impresión con firma física primero y deja la receta electrónica apagada hasta validarla legalmente. Nada se publica al paciente sin la aprobación explícita del médico.

## Operating Context

Consultas presenciales; el médico documenta durante o después de la visita. Los resultados de laboratorio llegan tarde y se vinculan a la visita original. Los récipes se imprimen y se firman a mano. Conectividad irregular *(inferido)*: pantallas livianas y borradores que se guardan solos.

## Capabilities and Constraints

- Cuatro perfiles: médico, asistente, paciente, administrador. Cada recurso pertenece a un consultorio; el servidor verifica rol, vínculo y permiso en cada operación.
- La cédula identifica al paciente; un identificador interno se conserva si la cédula se corrige.
- Estados de documento: borrador, listo para imprimir, publicado, anulado, sustituido.
- Récipe electrónico desactivado. Catálogo de medicamentos con datos de muestra hasta tener fuente revisada (referencia: INHRR).
- Datos ficticios en desarrollo, pruebas y demos. Los botones de prueba no registran pacientes reales ni cobran.
- Plan piloto: USD 15 al mes por médico (cambiado el 30 nov 2026), más USD 70 de instalación y creación de la instancia (pago único). Se cobra en bolívares a la tasa oficial del BCV del día (Pago Móvil o transferencia) o en Binance (USDT). Confirmado por el dueño.
- Pendiente: proveedor de pagos, documentos de verificación profesional, políticas de conservación.

## Brand Commitments

- Nombre: Altair Health. Logo en `assets/logo/` (estrella de cuatro puntas de Altair; azul noche, verde petróleo, menta, blanco frío; Plus Jakarta Sans).
- Estilo pedido: corporativo. Sin emojis, solo iconos SVG. Pie con «Diseñado por DGP Global Group».
- Solo español.

## Evidence on Hand

No hay clientes, testimonios ni cifras reales. El único precio real es el del plan piloto. No inventarlos. Contacto (correo, WhatsApp, redes) sin definir: ocultar hasta tenerlo.

## Product Principles

1. El médico aprueba; nada clínico llega al paciente sin su confirmación.
2. Mostrar siempre qué se guarda, quién lo ve y cuándo se publica.
3. Primero el teléfono: las tres acciones del médico (Buscar paciente, Nueva consulta, Documentos pendientes) y las dos del paciente (Mis documentos, Descargar PDF) a un toque.
4. Conservar el historial: corregir, anular o retirar deja rastro; nunca borra.
5. Mínima exposición en lo público: la página del médico no revela pacientes ni turnos ajenos.

## Accessibility & Inclusion

Pacientes de todas las edades con teléfonos modestos *(inferido)*: texto legible (16 px mínimo), botones grandes, contraste AA, funciona sin animaciones.
